import { describe, expect, it } from "vitest";

import { deriveTemporalRelations } from "../../src/calculators/bazi/temporal-relations.js";
import { baziStaticTables } from "../../src/calculators/bazi/static-tables.js";
import type { BaziTemporalOccurrence } from "../../src/calculators/bazi/temporal-types.js";
import { parseCanonicalId, type CanonicalId } from "../../src/standards/canonical-id.js";
import { omdsCatalog } from "../../src/standards/catalog.js";

const stem = (label: string): CanonicalId => parseCanonicalId(`common.stem.${label}`);
const branch = (label: string): CanonicalId => parseCanonicalId(`common.branch.${label}`);

function occurrence(input: {
  occurrenceKey: string;
  layer: BaziTemporalOccurrence["layer"];
  stemId: CanonicalId;
  branchId: CanonicalId;
}): BaziTemporalOccurrence {
  return {
    occurrenceKey: input.occurrenceKey,
    layer: input.layer,
    stemId: input.stemId,
    branchId: input.branchId,
    // Instant bounds are irrelevant to relation derivation, which reads only layer/stemId/branchId/occurrenceKey.
    startInstant: "2026-01-01T00:00:00Z",
    endInstant: "2026-12-31T00:00:00Z",
  };
}

/**
 * A small occurrence set spanning every non-natal layer, deliberately arranged so at least one
 * relation activates at each of long-cycle, annual, monthly, and daily (branch clash zi/wu
 * between natal:year and annual:2026 guarantees a real annual match, not a vacuous one).
 */
function fixtureOccurrences(): BaziTemporalOccurrence[] {
  return [
    occurrence({ occurrenceKey: "natal:year", layer: "natal", stemId: stem("jia"), branchId: branch("zi") }),
    occurrence({ occurrenceKey: "long-cycle:1", layer: "long-cycle", stemId: stem("geng"), branchId: branch("shen") }),
    occurrence({ occurrenceKey: "annual:2026", layer: "annual", stemId: stem("bing"), branchId: branch("wu") }),
    occurrence({ occurrenceKey: "monthly:2026-03", layer: "monthly", stemId: stem("yi"), branchId: branch("hai") }),
    occurrence({ occurrenceKey: "daily:2026-03-15", layer: "daily", stemId: stem("ren"), branchId: branch("yin") }),
  ];
}

/** Two occurrences carrying the identical Chen branch at different layers, and identical stems so no control fact is also produced. */
function repeatedChenOccurrences(): BaziTemporalOccurrence[] {
  return [
    occurrence({ occurrenceKey: "natal:year", layer: "natal", stemId: stem("jia"), branchId: branch("chen") }),
    occurrence({ occurrenceKey: "annual:2026", layer: "annual", stemId: stem("jia"), branchId: branch("chen") }),
  ];
}

describe("deriveTemporalRelations", () => {
  it("emits an annual relation only when the annual occurrence participates", () => {
    const relations = deriveTemporalRelations(fixtureOccurrences());
    expect(relations.filter(({ activationLayer }) => activationLayer === "annual")
      .every(({ occurrenceKeys }) => occurrenceKeys.some((key) => key.startsWith("annual:"))))
      .toBe(true);
    // Non-vacuous: at least one annual-layer relation actually exists in this fixture.
    expect(relations.some(({ activationLayer }) => activationLayer === "annual")).toBe(true);
  });

  it("does not collapse equal branches from different layers", () => {
    expect(deriveTemporalRelations(repeatedChenOccurrences()).map(({ occurrenceKeys }) => occurrenceKeys))
      .toContainEqual(["natal:year", "annual:2026"]);
  });

  it("never emits a relation composed only of natal occurrences", () => {
    const onlyNatal: BaziTemporalOccurrence[] = [
      occurrence({ occurrenceKey: "natal:year", layer: "natal", stemId: stem("jia"), branchId: branch("zi") }),
      occurrence({ occurrenceKey: "natal:month", layer: "natal", stemId: stem("ji"), branchId: branch("chou") }),
    ];
    // zi+chou is a combination pattern and jia+ji is a stem-combination pattern; both would
    // match structurally, but neither occurrence carries a non-natal layer to activate at.
    expect(deriveTemporalRelations(onlyNatal)).toEqual([]);
  });

  it("never emits destruction (Xiang Po), which remains a proposed, unreviewed family", () => {
    const relations = deriveTemporalRelations(fixtureOccurrences());
    const destructionId = parseCanonicalId("bazi.relation.destruction");
    expect(relations.some(({ relationId }) => relationId === destructionId)).toBe(false);
  });

  it("always emits transformedElementId as literally null, never a computed value", () => {
    for (const relation of deriveTemporalRelations(fixtureOccurrences())) {
      expect(relation.transformedElementId).toBeNull();
    }
  });

  it("sorts the result by activation layer, then relation ID, then occurrence-key tuple", () => {
    const relations = deriveTemporalRelations(fixtureOccurrences());
    const layerRank: Record<string, number> = { "long-cycle": 0, annual: 1, monthly: 2, daily: 3 };
    for (let index = 1; index < relations.length; index += 1) {
      const previous = relations[index - 1]!;
      const current = relations[index]!;
      const layerDiff = layerRank[previous.activationLayer]! - layerRank[current.activationLayer]!;
      if (layerDiff !== 0) {
        expect(layerDiff).toBeLessThan(0);
        continue;
      }
      if (previous.relationId !== current.relationId) {
        expect(previous.relationId < current.relationId).toBe(true);
        continue;
      }
      const previousKey = previous.occurrenceKeys.join(" ");
      const currentKey = current.occurrenceKeys.join(" ");
      expect(previousKey <= currentKey).toBe(true);
    }
  });

  it("emits a directional stem-control fact only when the mapped elements land on the control cycle", () => {
    const positive: BaziTemporalOccurrence[] = [
      occurrence({ occurrenceKey: "natal:year", layer: "natal", stemId: stem("jia"), branchId: branch("zi") }),
      occurrence({ occurrenceKey: "long-cycle:1", layer: "long-cycle", stemId: stem("wu"), branchId: branch("chou") }),
    ];
    const controlId = baziStaticTables.controlRelationId;
    const positiveRelations = deriveTemporalRelations(positive);
    // Jia (wood) controls Wu (earth): CASE_LUCK_STEM_CONTROL_POSITIVE from timing-v1.yaml.
    expect(positiveRelations).toContainEqual(expect.objectContaining({
      relationId: controlId,
      occurrenceKeys: ["natal:year", "long-cycle:1"],
      participantIds: [stem("jia"), stem("wu")],
      activationLayer: "long-cycle",
      associatedElementId: null,
      transformedElementId: null,
    }));

    const negative: BaziTemporalOccurrence[] = [
      occurrence({ occurrenceKey: "natal:year", layer: "natal", stemId: stem("jia"), branchId: branch("zi") }),
      occurrence({ occurrenceKey: "long-cycle:1", layer: "long-cycle", stemId: stem("yi"), branchId: branch("chou") }),
    ];
    // Jia and Yi are both Wood: CASE_LUCK_STEM_CONTROL_UNRELATED_NEGATIVE from timing-v1.yaml.
    expect(deriveTemporalRelations(negative).some(({ relationId }) => relationId === controlId)).toBe(false);
  });

  it("enumerates every combination of two distinct sources when a branch occurs three or more times", () => {
    const threeYou: BaziTemporalOccurrence[] = [
      occurrence({ occurrenceKey: "natal:year", layer: "natal", stemId: stem("jia"), branchId: branch("you") }),
      occurrence({ occurrenceKey: "long-cycle:1", layer: "long-cycle", stemId: stem("bing"), branchId: branch("you") }),
      occurrence({ occurrenceKey: "annual:2026", layer: "annual", stemId: stem("wu"), branchId: branch("you") }),
    ];
    const punishmentId = parseCanonicalId("bazi.relation.punishment");
    const selfPunishments = deriveTemporalRelations(threeYou).filter(({ relationId }) => relationId === punishmentId);
    expect(selfPunishments.map(({ occurrenceKeys }) => occurrenceKeys)).toEqual(
      expect.arrayContaining([
        ["natal:year", "long-cycle:1"],
        ["natal:year", "annual:2026"],
        ["long-cycle:1", "annual:2026"],
      ]),
    );
    expect(selfPunishments).toHaveLength(3);
  });

  it("resolves every emitted relationId, participantId, and associatedElementId in the OMDS registry", () => {
    for (const relation of deriveTemporalRelations(fixtureOccurrences())) {
      expect(omdsCatalog.getDefinition(relation.relationId).id).toBe(relation.relationId);
      for (const participantId of relation.participantIds) {
        expect(omdsCatalog.getDefinition(participantId).id).toBe(participantId);
      }
      if (relation.associatedElementId !== null) {
        expect(omdsCatalog.getDefinition(relation.associatedElementId).id).toBe(relation.associatedElementId);
      }
    }
  });
});

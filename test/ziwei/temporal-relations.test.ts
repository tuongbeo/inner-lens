import { describe, expect, it } from "vitest";

import {
  buildTransformationOwnershipFacts,
  deriveZiweiTemporalRelations,
  type ZiweiTemporalTransformationFact,
} from "../../src/calculators/ziwei/temporal-adapter.js";
import { calculateZiweiTemporalProfile } from "../../src/calculators/ziwei/temporal-calculator.js";
import type { ZiweiTemporalOccurrence } from "../../src/calculators/ziwei/temporal-types.js";
import type { ZiweiProfile } from "../../src/calculators/ziwei/types.js";
import { ZiweiCalculator } from "../../src/calculators/ziwei-calculator.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";
import { resolveBirthCivilDateTime } from "../../src/time/birth-civil-time.js";
import { correctedInstant, normalizeSolarTime } from "../../src/time/solar-time-normalizer.js";

/**
 * Task 4 Step 4: pure structural-relation derivation over hand-built occurrence fixtures (no
 * calculator round trip needed). Only palace co-location, opposition, three-directions/
 * four-rectifications (trine) membership, transformation ownership, and temporal-to-natal
 * activation may ever be emitted -- never a favorable/unfavorable label, never an inferred
 * transformation.
 */

const NATAL_SENTINEL_START = "0001-01-01T00:00:00Z";
const NATAL_SENTINEL_END = "9999-01-01T00:00:00Z";

function natalPalace(palaceId: string): ZiweiTemporalOccurrence {
  return {
    occurrenceKey: `natal-palace-${palaceId.split(".").pop()}`,
    layer: "natal",
    startInstant: NATAL_SENTINEL_START,
    endInstant: NATAL_SENTINEL_END,
    palaceId: parseCanonicalId(palaceId),
    scopeIds: [parseCanonicalId("ziwei.star-scope.natal")],
  };
}

function natalTransformation(palaceId: string, starId: string, transformationId: string): ZiweiTemporalOccurrence {
  return {
    occurrenceKey: `natal-transformation-${transformationId.split(".").pop()}`,
    layer: "natal",
    startInstant: NATAL_SENTINEL_START,
    endInstant: NATAL_SENTINEL_END,
    palaceId: parseCanonicalId(palaceId),
    starId: parseCanonicalId(starId),
    transformationId: parseCanonicalId(transformationId),
    scopeIds: [parseCanonicalId("ziwei.star-scope.natal")],
  };
}

function annualSelf(palaceId: string): ZiweiTemporalOccurrence {
  return {
    occurrenceKey: "annual-self",
    layer: "annual",
    startInstant: "2026-02-17T00:00:00Z",
    endInstant: "2027-02-05T00:00:00Z",
    palaceId: parseCanonicalId(palaceId),
    scopeIds: [parseCanonicalId("ziwei.star-scope.yearly")],
  };
}

function transformationFact(palaceId: string, starId: string, transformationId: string): ZiweiTemporalTransformationFact {
  return { palaceId: parseCanonicalId(palaceId), starId: parseCanonicalId(starId), transformationId: parseCanonicalId(transformationId) };
}

function longCycleSelf(palaceId: string): ZiweiTemporalOccurrence {
  return {
    occurrenceKey: "long-cycle-3",
    layer: "long-cycle",
    startInstant: "2020-01-22T00:00:00Z",
    endInstant: "2030-02-02T00:00:00Z",
    palaceId: parseCanonicalId(palaceId),
    scopeIds: [parseCanonicalId("ziwei.star-scope.decadal")],
  };
}

describe("deriveZiweiTemporalRelations", () => {
  it("emits no relations from natal-only occurrences (no valid non-natal activation layer)", () => {
    const facts = deriveZiweiTemporalRelations([
      natalPalace("ziwei.palace.life"),
      natalPalace("ziwei.palace.travel"),
      natalTransformation("ziwei.palace.wealth", "ziwei.star.tai-yang", "ziwei.transformation.lu"),
    ]);
    expect(facts).toHaveLength(0);
  });

  it("emits an opposition relation for a natal-opposite palace pair activated by an annual self", () => {
    const facts = deriveZiweiTemporalRelations([
      natalPalace("ziwei.palace.life"),
      natalPalace("ziwei.palace.travel"),
      annualSelf("ziwei.palace.life"),
    ]);
    const opposition = facts.filter((fact) => fact.relationId === "ziwei.palace-relation.opposite");
    expect(opposition).toHaveLength(1);
    expect(opposition[0]!.occurrenceKeys.sort()).toEqual(["annual-self", "natal-palace-travel"].sort());
    expect(opposition[0]!.activationLayer).toBe("annual");
    expect(opposition[0]!.transformationId).toBeNull();
  });

  it("emits a trine relation for both natal trine-partner palaces of an annual self", () => {
    const facts = deriveZiweiTemporalRelations([
      natalPalace("ziwei.palace.life"),
      natalPalace("ziwei.palace.wealth"),
      natalPalace("ziwei.palace.career"),
      annualSelf("ziwei.palace.life"),
    ]);
    const trines = facts.filter((fact) => fact.relationId === "ziwei.palace-relation.trine");
    expect(trines).toHaveLength(2);
    const partners = trines.flatMap((fact) => fact.occurrenceKeys).filter((key) => key !== "annual-self");
    expect(partners.sort()).toEqual(["natal-palace-career", "natal-palace-wealth"].sort());
  });

  it("emits temporal-to-natal-activation for a bare annual-self/natal-palace pair sharing a palaceId", () => {
    const facts = deriveZiweiTemporalRelations([
      natalPalace("ziwei.palace.property"),
      annualSelf("ziwei.palace.property"),
    ]);
    expect(facts).toHaveLength(1);
    expect(facts[0]).toMatchObject({
      relationId: "ziwei.relation.temporal-to-natal-activation",
      activationLayer: "annual",
      transformationId: null,
    });
    expect(facts[0]!.occurrenceKeys.sort()).toEqual(["annual-self", "natal-palace-property"].sort());
  });

  it("emits temporal-to-natal-activation for a long-cycle self at the same palace as a natal palace", () => {
    const facts = deriveZiweiTemporalRelations([
      natalPalace("ziwei.palace.career"),
      longCycleSelf("ziwei.palace.career"),
    ]);
    expect(facts).toHaveLength(1);
    expect(facts[0]!.relationId).toBe("ziwei.relation.temporal-to-natal-activation");
    expect(facts[0]!.activationLayer).toBe("long-cycle");
  });

  it("emits palace-co-location (not activation) when a natal transformed star shares a palace with the annual self", () => {
    const facts = deriveZiweiTemporalRelations([
      natalTransformation("ziwei.palace.property", "ziwei.star.lian-zhen", "ziwei.transformation.ji"),
      annualSelf("ziwei.palace.property"),
    ]);
    expect(facts).toHaveLength(1);
    expect(facts[0]).toMatchObject({
      relationId: "ziwei.relation.palace-co-location",
      activationLayer: "annual",
      transformationId: null,
    });
    expect(facts[0]!.participantIds).toEqual(["ziwei.star.lian-zhen", "ziwei.palace.property"]);
  });

  it("emits transformation-ownership binding the annual self to each of its own layer's transformations", () => {
    const facts = buildTransformationOwnershipFacts({
      layer: "annual",
      selfOccurrenceKey: "annual-self",
      natalOccurrenceKey: "natal-life-palace",
      transformations: [
        transformationFact("ziwei.palace.travel", "ziwei.star.tian-tong", "ziwei.transformation.lu"),
        transformationFact("ziwei.palace.spouse", "ziwei.star.tian-ji", "ziwei.transformation.quan"),
      ],
    });
    expect(facts).toHaveLength(2);
    for (const fact of facts) {
      expect(fact.relationId).toBe("ziwei.relation.transformation-ownership");
      expect(fact.occurrenceKeys).toEqual(["annual-self", "natal-life-palace"]);
      expect(fact.activationLayer).toBe("annual");
      expect(fact.transformationId).not.toBeNull();
    }
    expect(facts.map((fact) => fact.participantIds)).toEqual([
      ["ziwei.palace.travel", "ziwei.star.tian-tong"],
      ["ziwei.palace.spouse", "ziwei.star.tian-ji"],
    ]);
  });

  it("never emits transformation-ownership from deriveZiweiTemporalRelations itself (it is built separately)", () => {
    const facts = deriveZiweiTemporalRelations([
      natalPalace("ziwei.palace.life"),
      natalTransformation("ziwei.palace.wealth", "ziwei.star.tai-yang", "ziwei.transformation.lu"),
      annualSelf("ziwei.palace.travel"),
    ]);
    expect(facts.some((fact) => fact.relationId === "ziwei.relation.transformation-ownership")).toBe(false);
  });

  it("binds every relation to at least two distinct occurrence keys, per the plan's Step 1 contract", () => {
    const facts = [
      ...deriveZiweiTemporalRelations([
        natalPalace("ziwei.palace.property"),
        longCycleSelf("ziwei.palace.property"),
        annualSelf("ziwei.palace.life"),
      ]),
      ...buildTransformationOwnershipFacts({
        layer: "annual",
        selfOccurrenceKey: "annual-self",
        natalOccurrenceKey: "natal-palace-property",
        transformations: [transformationFact("ziwei.palace.travel", "ziwei.star.tian-tong", "ziwei.transformation.lu")],
      }),
    ];
    expect(facts.length).toBeGreaterThan(0);
    expect(facts.every(({ occurrenceKeys }) => occurrenceKeys.length >= 2)).toBe(true);
    expect(facts.every(({ occurrenceKeys }) => new Set(occurrenceKeys).size === occurrenceKeys.length)).toBe(true);
  });

  it("never assigns favorable/unfavorable meaning: every relation is one of the five approved kinds", () => {
    const approved = new Set([
      "ziwei.palace-relation.opposite",
      "ziwei.palace-relation.trine",
      "ziwei.relation.palace-co-location",
      "ziwei.relation.transformation-ownership",
      "ziwei.relation.temporal-to-natal-activation",
    ]);
    const facts = [
      ...deriveZiweiTemporalRelations([
        natalPalace("ziwei.palace.life"),
        natalPalace("ziwei.palace.wealth"),
        natalPalace("ziwei.palace.career"),
        natalPalace("ziwei.palace.travel"),
        natalTransformation("ziwei.palace.property", "ziwei.star.lian-zhen", "ziwei.transformation.ji"),
        longCycleSelf("ziwei.palace.property"),
        annualSelf("ziwei.palace.life"),
      ]),
      ...buildTransformationOwnershipFacts({
        layer: "annual",
        selfOccurrenceKey: "annual-self",
        natalOccurrenceKey: "natal-palace-life",
        transformations: [
          transformationFact("ziwei.palace.travel", "ziwei.star.tian-tong", "ziwei.transformation.lu"),
          transformationFact("ziwei.palace.spouse", "ziwei.star.tian-ji", "ziwei.transformation.quan"),
        ],
      }),
    ];
    for (const fact of facts) expect(approved.has(fact.relationId)).toBe(true);
  });

  it("stays small-bounded: a realistic full occurrence set (natal 1 + long-cycle 2 + target 1) derives quickly", () => {
    const occurrences: ZiweiTemporalOccurrence[] = [
      natalPalace("ziwei.palace.life"),
      longCycleSelf("ziwei.palace.property"),
      { ...longCycleSelf("ziwei.palace.parents"), occurrenceKey: "long-cycle-4" },
      annualSelf("ziwei.palace.property"),
    ];
    const start = performance.now();
    const structuralFacts = deriveZiweiTemporalRelations(occurrences);
    const ownershipFacts = buildTransformationOwnershipFacts({
      layer: "annual",
      selfOccurrenceKey: "annual-self",
      natalOccurrenceKey: "natal-life-palace",
      transformations: [
        transformationFact("ziwei.palace.travel", "ziwei.star.tian-tong", "ziwei.transformation.lu"),
        transformationFact("ziwei.palace.spouse", "ziwei.star.tian-ji", "ziwei.transformation.quan"),
        transformationFact("ziwei.palace.children", "ziwei.star.wen-chang", "ziwei.transformation.ke"),
        transformationFact("ziwei.palace.property", "ziwei.star.lian-zhen", "ziwei.transformation.ji"),
      ],
    });
    expect(performance.now() - start).toBeLessThan(200);
    expect(structuralFacts.length).toBeLessThan(occurrences.length * occurrences.length);
    expect(ownershipFacts).toHaveLength(4);
  });

  /**
   * Important 2 (fix round): the tests above all exercise `deriveZiweiTemporalRelations`/
   * `buildTransformationOwnershipFacts` directly against hand-built occurrence fixtures the real
   * calculator can never actually produce (multiple simultaneous natal palaces, natal occurrences
   * carrying a `starId` -- neither of which `buildNatalOccurrences` emits, per Task 2's
   * one-occurrence-per-layer schema constraint). This test instead runs the real
   * `calculateZiweiTemporalProfile` against the plan's 1991 acceptance chart and asserts its
   * actual `relationFacts`, so a future regression in what relations the real pipeline produces is
   * caught here, not just in hand-built unit fixtures. (See also
   * `temporal-calculator.test.ts`'s own "emits the exact relationFacts" test, which asserts the
   * same shape from the calculator-module side.)
   */
  it("asserts the exact relationFacts calculateZiweiTemporalProfile emits for a real chart (end to end)", async () => {
    const timezone = "Asia/Ho_Chi_Minh";
    const birth = { birthDate: "1991-02-01", birthTime: "19:45", gender: "M" as const, timezone };
    const natal = (await new ZiweiCalculator().calculate({ system: "ziwei", birth })) as ZiweiProfile;
    const civil = resolveBirthCivilDateTime(birth);
    const audit = normalizeSolarTime({ civilDateTime: civil, timezone, timeBasis: "civil" });
    const birthInstant = correctedInstant(audit, timezone);

    const result = await calculateZiweiTemporalProfile({
      natal,
      birthInstant,
      gender: "M",
      timezone,
      dayBoundaryConvention: "civil-midnight",
      timeBasis: "civil",
      fiveElementBureau: 5,
      longCycleDirection: "forward",
      target: { start: "2026", end: "2026", granularity: "annual" },
    });

    expect(result.relationFacts.map((fact) => fact.relationId).sort()).toEqual([
      "ziwei.relation.palace-co-location",
      "ziwei.relation.transformation-ownership",
      "ziwei.relation.transformation-ownership",
      "ziwei.relation.transformation-ownership",
      "ziwei.relation.transformation-ownership",
    ]);
    expect(result.relationFacts.every(({ occurrenceKeys }) => occurrenceKeys.length >= 2)).toBe(true);
  });
});

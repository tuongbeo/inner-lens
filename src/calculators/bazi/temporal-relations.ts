import type { CanonicalId } from "../../standards/canonical-id.js";
import { baziStaticTables, type BaziRelationPattern } from "./static-tables.js";
import type {
  BaziTemporalActivationLayer,
  BaziTemporalLayer,
  BaziTemporalOccurrence,
  BaziTemporalRelationFact,
} from "./temporal-types.js";

/**
 * Task 4: occurrence-aware Bazi temporal relations (combinations, clashes, punishments, harm,
 * trines, stem combinations, and the five-element stem-control cycle) derived purely from
 * `BaziTemporalOccurrence[]` -- natal, long-cycle (luck pillar), annual, monthly, and daily
 * stem/branch occupancies produced by `calculateBaziTemporalProfile` (Task 3).
 *
 * This module is pure structural relation derivation: it reports which occurrences participate
 * in which named classical combination, never what that combination means. It never infers a
 * transformation (`transformedElementId` is always literally `null`), never labels a relation
 * favorable/adverse, and never activates any method card. Only the mechanical pair/triple
 * membership tables and the control-cycle table already carried in `bazi/static-tables.ts` --
 * themselves ported from the same source-locked Jinchenma tables the natal
 * `deriveBaziRelations` (`canonical-adapter.ts`) already consumes -- are used here. 相破
 * (destruction) stays out of scope: `baziStaticTables.relations.branchDestructions` is marked
 * `reviewStatus: "proposed"` (no owner-attested claim-rule review exists for
 * `bazi.method.timing.v1` yet; see `standards/reviews/bazi/*.yaml`), so it is never read here.
 * 三会 (branch meetings) is `separate-school` in the Jinchenma normalization register and has no
 * static table at all, so it is likewise never matched.
 *
 * Distinct occurrence records are never collapsed by their stem/branch label: two occurrences
 * that happen to carry the same branch (e.g. a natal branch equal to an annual branch) remain
 * two separate candidate participants, exactly as `timing-v1.yaml`'s workflow requires
 * ("preserving equal stem or branch IDs at different sources rather than deduplicating them").
 */

const ACTIVATION_LAYER_RANK: Record<BaziTemporalActivationLayer, number> = {
  "long-cycle": 0,
  annual: 1,
  monthly: 2,
  daily: 3,
};

/**
 * The activation layer a relation fact is reported at: the finest (most specific) non-natal
 * layer among its participating occurrences. A relation composed entirely of `natal` occurrences
 * has no non-natal layer to activate at and is never emitted -- consistent with
 * `BaziTemporalRelationFact.activationLayer` excluding `"natal"` from its type.
 */
function finestActivationLayer(layers: readonly BaziTemporalLayer[]): BaziTemporalActivationLayer | null {
  let best: BaziTemporalActivationLayer | null = null;
  for (const layer of layers) {
    if (layer === "natal") continue;
    const candidate = layer;
    if (best === null || ACTIVATION_LAYER_RANK[candidate] > ACTIVATION_LAYER_RANK[best]) best = candidate;
  }
  return best;
}

/** Every k-combination of occurrence indices, in ascending order, preserving input order within each combination. */
function combinationsOfIndices(count: number, size: number): number[][] {
  const combinations: number[][] = [];
  function visit(start: number, chosen: number[]): void {
    if (chosen.length === size) {
      combinations.push([...chosen]);
      return;
    }
    for (let index = start; index <= count - (size - chosen.length); index += 1) {
      visit(index + 1, [...chosen, index]);
    }
  }
  visit(0, []);
  return combinations;
}

/**
 * Matches one source-locked mechanical pair/triple pattern (a fixed multiset of stem or branch
 * canonical IDs) against every distinct combination of occurrence records, allowing a branch or
 * stem to occur three or more times across occurrences (each combination of two or three
 * distinct occurrence records is a separate candidate, per `timing-v1.yaml`'s multiplicity
 * rule). Order within `occurrenceKeys`/`participantIds` follows the occurrences' input order,
 * not the pattern's declared order.
 */
function matchPattern(
  pattern: BaziRelationPattern,
  occurrences: readonly BaziTemporalOccurrence[],
  domain: "stem" | "branch",
): BaziTemporalRelationFact[] {
  const wantedSize = pattern.participantIds.length;
  const facts: BaziTemporalRelationFact[] = [];

  for (const indices of combinationsOfIndices(occurrences.length, wantedSize)) {
    const remaining = [...pattern.participantIds];
    let matched = true;
    for (const index of indices) {
      const occurrence = occurrences[index]!;
      const candidateId = domain === "stem" ? occurrence.stemId : occurrence.branchId;
      const position = remaining.indexOf(candidateId);
      if (position === -1) {
        matched = false;
        break;
      }
      remaining.splice(position, 1);
    }
    if (!matched || remaining.length !== 0) continue;

    const selected = indices.map((index) => occurrences[index]!);
    const activationLayer = finestActivationLayer(selected.map((occurrence) => occurrence.layer));
    if (activationLayer === null) continue;

    facts.push({
      relationId: pattern.relationId,
      occurrenceKeys: selected.map((occurrence) => occurrence.occurrenceKey),
      participantIds: selected.map((occurrence) => (domain === "stem" ? occurrence.stemId : occurrence.branchId)),
      activationLayer,
      associatedElementId: pattern.associatedElementId,
      transformedElementId: null,
    });
  }

  return facts;
}

/**
 * The 五行生克 directional stem-control lookup: for every *ordered* pair of distinct occurrence
 * records, emits one controller/controlled control fact only when the controller's mapped
 * element controls the controlled's mapped element per `baziStaticTables.elementControlCycle`.
 * Unlike the pair/triple patterns above, this is not a closed enumerated stem-pair table -- the
 * source rule applies to every stem pair whose mapped elements land on the cycle -- so it is
 * derived here from `stemElementId` + `elementControlCycle` rather than from a fixed pattern.
 * At most one direction of any unordered occurrence pair can match, since the five-element
 * control cycle is a strict directed cycle (never both A controls B and B controls A).
 */
function deriveControlFacts(occurrences: readonly BaziTemporalOccurrence[]): BaziTemporalRelationFact[] {
  const stemElementId = baziStaticTables.stemElementId as Readonly<Record<string, CanonicalId>>;
  const controlCycle = baziStaticTables.elementControlCycle;
  const facts: BaziTemporalRelationFact[] = [];

  for (let controllerIndex = 0; controllerIndex < occurrences.length; controllerIndex += 1) {
    for (let controlledIndex = 0; controlledIndex < occurrences.length; controlledIndex += 1) {
      if (controllerIndex === controlledIndex) continue;
      const controller = occurrences[controllerIndex]!;
      const controlled = occurrences[controlledIndex]!;
      const controllerElementId = stemElementId[controller.stemId];
      const controlledElementId = stemElementId[controlled.stemId];
      if (controllerElementId === undefined || controlledElementId === undefined) continue;

      const controls = controlCycle.some(
        (step) => step.controllerElementId === controllerElementId && step.controlledElementId === controlledElementId,
      );
      if (!controls) continue;

      const activationLayer = finestActivationLayer([controller.layer, controlled.layer]);
      if (activationLayer === null) continue;

      facts.push({
        relationId: baziStaticTables.controlRelationId,
        occurrenceKeys: [controller.occurrenceKey, controlled.occurrenceKey],
        participantIds: [controller.stemId, controlled.stemId],
        activationLayer,
        associatedElementId: null,
        transformedElementId: null,
      });
    }
  }

  return facts;
}

function compareStrings(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function compareOccurrenceKeyTuples(left: readonly string[], right: readonly string[]): number {
  const length = Math.min(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    const comparison = compareStrings(left[index]!, right[index]!);
    if (comparison !== 0) return comparison;
  }
  return left.length - right.length;
}

/** Stable sort by activation layer, then relation ID, then the occurrence-key tuple. */
function sortRelationFacts(facts: readonly BaziTemporalRelationFact[]): BaziTemporalRelationFact[] {
  return [...facts].sort((left, right) => {
    const layerDiff = ACTIVATION_LAYER_RANK[left.activationLayer] - ACTIVATION_LAYER_RANK[right.activationLayer];
    if (layerDiff !== 0) return layerDiff;
    const relationDiff = compareStrings(left.relationId, right.relationId);
    if (relationDiff !== 0) return relationDiff;
    return compareOccurrenceKeyTuples(left.occurrenceKeys, right.occurrenceKeys);
  });
}

/**
 * Derives every occurrence-aware Bazi temporal relation fact from `occurrences`: branch
 * combinations, clashes, punishments (triples, the Zi-Mao pair, and self-punishments), harm,
 * branch trines, stem combinations, and the five-element stem-control cycle. Every distinct
 * occurrence combination that matches a source-locked pattern is enumerated (never
 * deduplicated by stem/branch label), and the result is sorted by activation layer, relation
 * ID, and occurrence-key tuple.
 */
export function deriveTemporalRelations(occurrences: readonly BaziTemporalOccurrence[]): BaziTemporalRelationFact[] {
  const relationTables = baziStaticTables.relations;
  const branchPatterns: readonly BaziRelationPattern[] = [
    ...relationTables.branchCombinations,
    ...relationTables.branchClashes,
    ...relationTables.branchPunishments,
    ...relationTables.branchHarms,
    ...relationTables.branchTrines,
  ];

  const facts: BaziTemporalRelationFact[] = [
    ...branchPatterns.flatMap((pattern) => matchPattern(pattern, occurrences, "branch")),
    ...relationTables.stemCombinations.flatMap((pattern) => matchPattern(pattern, occurrences, "stem")),
    ...deriveControlFacts(occurrences),
  ];

  return sortRelationFacts(facts);
}

import { canonicalPalace, canonicalStar } from "./canonical-adapter.js";
import { ziweiStaticTables } from "./static-tables.js";
import type {
  ZiweiTemporalActivationLayer,
  ZiweiTemporalLayer,
  ZiweiTemporalOccurrence,
  ZiweiTemporalRelationFact,
} from "./temporal-types.js";
import type { ZiweiProfile } from "./types.js";
import { parseCanonicalId, type CanonicalId } from "../../standards/canonical-id.js";

/**
 * Task 4 adapter boundary: converts raw `iztro` chart/horoscope output (Chinese display labels,
 * array positions) into canonical `ZiweiTemporalOccurrence`/`ZiweiTemporalRelationFact` records,
 * and derives the approved structural relations between them. Never exposes a library object,
 * display label, or library prose as evidence -- every value that leaves this module is either a
 * `CanonicalId` (via `canonical-adapter.ts`'s already-reviewed label maps) or a plain ISO instant
 * string. No meaning, favorable/unfavorable polarity, or event claim is assigned here.
 */

/** Fixed palace-*type* sequence, index 0 = Life -- reused verbatim from `ziweiStaticTables.palaces`
 *  so opposite/trine lookups never depend on which physical branch a chart's Life palace occupies
 *  (see `canonical-adapter.ts`'s `oppositePalaceId`/`trinePalaceIds`, which this mirrors exactly). */
const PALACE_ORDER: readonly CanonicalId[] = ziweiStaticTables.palaces.map((palace) => palace.id);
const PALACE_INDEX = new Map<CanonicalId, number>(PALACE_ORDER.map((id, index) => [id, index]));

function oppositePalaceId(palaceId: CanonicalId): CanonicalId {
  const index = PALACE_INDEX.get(palaceId);
  if (index === undefined) throw new Error(`Unknown Ziwei palace identity: ${palaceId}`);
  return PALACE_ORDER[(index + 6) % 12]!;
}

function trinePalaceIds(palaceId: CanonicalId): readonly [CanonicalId, CanonicalId] {
  const index = PALACE_INDEX.get(palaceId);
  if (index === undefined) throw new Error(`Unknown Ziwei palace identity: ${palaceId}`);
  return [PALACE_ORDER[(index + 4) % 12]!, PALACE_ORDER[(index + 8) % 12]!];
}

/** The four transformation canonical IDs, in the fixed Sihua order [Lu, Quan, Ke, Ji] --
 *  `ziweiStaticTables.transformations` is already declared in exactly this order. */
const TRANSFORMATIONS = ziweiStaticTables.transformations.map((transformation) => transformation.id);

const NATAL_SCOPE_ID = ziweiStaticTables.scopes.find((scope) => scope.id === "ziwei.star-scope.natal")!.id;

const LAYER_SCOPE_ID: Readonly<Record<"annual" | "monthly" | "daily", CanonicalId>> = {
  annual: ziweiStaticTables.scopes.find((scope) => scope.id === "ziwei.star-scope.yearly")!.id,
  monthly: ziweiStaticTables.scopes.find((scope) => scope.id === "ziwei.star-scope.monthly")!.id,
  daily: ziweiStaticTables.scopes.find((scope) => scope.id === "ziwei.star-scope.daily")!.id,
};

/** Sentinel "effectively forever" end bound for natal occurrences, mirroring Bazi's identical
 *  constant (`bazi/temporal-calculator.ts`) -- natal facts are exempt from the requested target
 *  period's overlap check (`temporal-types.ts`'s `assertOccurrencesWithinTarget`). */
const NATAL_OCCURRENCE_SENTINEL_START = "0001-01-01T00:00:00Z";
const NATAL_OCCURRENCE_SENTINEL_END = "9999-01-01T00:00:00Z";

/**
 * The one natal occurrence: the bare Life-palace occupancy, mirroring Bazi's identical single-
 * anchor natal design (`bazi/temporal-calculator.ts`'s one `natal-day-pillar` occurrence) and
 * Task 2's own contract fixture (`test/ziwei/temporal-contract.test.ts`'s `baseProfile()`, which
 * likewise carries exactly one `natal` occurrence). This is a hard schema constraint, not a design
 * preference: every natal fact is simultaneously true for the same eternal `[sentinel, sentinel)`
 * window, and `parseZiweiTemporalProfile`'s `assertNoSameLayerOverlap` forbids two occurrences in
 * the *same* layer from overlapping in time -- so at most one eternal-window occurrence can ever
 * exist per layer. The full natal chart (all 12 palaces, all 4 birth-year Sihua transformations)
 * remains fully available via `ZiweiProfile` itself and via this profile's `natalCalculationDigest`
 * cross-reference; this occurrence exists only to give relation derivation one natal anchor to
 * bind long-cycle/annual/monthly/daily "self" designations back to when they coincide.
 */
export function buildNatalOccurrences(natal: ZiweiProfile): ZiweiTemporalOccurrence[] {
  const life = natal.palaces.find((palace) => palace.isLifePalace);
  if (!life) throw new Error("Ziwei natal profile is missing its Life palace.");
  return [{
    occurrenceKey: "natal-life-palace",
    layer: "natal",
    startInstant: NATAL_OCCURRENCE_SENTINEL_START,
    endInstant: NATAL_OCCURRENCE_SENTINEL_END,
    palaceId: life.palaceId,
    scopeIds: [NATAL_SCOPE_ID],
  }];
}

/** The subset of an `iztro` `HoroscopeItem` this adapter reads -- a raw chart/horoscope fact,
 *  never re-exported past this boundary. `selfPalaceName` is `chart.palaces[item.index].name`
 *  (the fixed natal palace-array position that layer's own life-equivalent occupies);
 *  `mutagenStarNames` is `item.mutagen`, the exact four Sihua star display names for that layer's
 *  own active stem, in the fixed [Lu, Quan, Ke, Ji] order. */
export interface RawZiweiHoroscopeLayer {
  readonly selfPalaceName: string;
  readonly mutagenStarNames: readonly string[];
}

export type ZiweiTemporalTargetLayer = "annual" | "monthly" | "daily";

/**
 * One target layer's single occurrence: its own life-equivalent "self" palace occupancy, bare (no
 * star). Exactly one occurrence per layer -- the same hard schema constraint `buildNatalOccurrences`
 * documents applies here too: a layer's four simultaneous Sihua transformations cannot each be a
 * separate same-layer occurrence sharing this identical window, so they are carried instead as
 * `ZiweiTemporalRelationFact`s (see `buildTransformationOwnershipFacts`) whose `participantIds`/
 * `transformationId` fields name the affected star/palace/transformation directly.
 */
export function buildTargetLayerSelfOccurrence(params: {
  readonly layer: ZiweiTemporalTargetLayer;
  readonly selfPalaceName: string;
  readonly startInstant: string;
  readonly endInstant: string;
}): ZiweiTemporalOccurrence {
  return {
    occurrenceKey: `${params.layer}-self`,
    layer: params.layer,
    startInstant: params.startInstant,
    endInstant: params.endInstant,
    palaceId: canonicalPalace(params.selfPalaceName),
    scopeIds: [LAYER_SCOPE_ID[params.layer]],
  };
}

/** One resolved Sihua transformation: which natal palace/star it affects (looked up from
 *  `natal.palaces` -- stars never move between layers, only which transformation label currently
 *  applies to them does) and which transformation (Lu/Quan/Ke/Ji) it is. */
export interface ZiweiTemporalTransformationFact {
  readonly palaceId: CanonicalId;
  readonly starId: CanonicalId;
  readonly transformationId: CanonicalId;
}

/**
 * Resolves one target layer's four Sihua transformations (`horoscope.mutagenStarNames`, in the
 * fixed [Lu, Quan, Ke, Ji] order) against the already-canonical natal chart. Pure adapter-boundary
 * conversion: every raw display star name is converted to a `CanonicalId` and matched against
 * `natal.palaces` before this function returns anything.
 */
export function resolveHoroscopeTransformations(
  horoscope: RawZiweiHoroscopeLayer,
  natal: ZiweiProfile,
): ZiweiTemporalTransformationFact[] {
  if (horoscope.mutagenStarNames.length !== 4) {
    throw new Error(
      `Ziwei horoscope must carry exactly four Sihua mutagen stars, got ${horoscope.mutagenStarNames.length}`,
    );
  }
  return horoscope.mutagenStarNames.map((starName, index) => {
    const starId = canonicalStar(starName);
    const hostingPalace = natal.palaces.find((palace) => palace.stars.some((star) => star.starId === starId));
    if (!hostingPalace) throw new Error(`Ziwei Sihua star ${starName} does not occupy any natal palace.`);
    return { palaceId: hostingPalace.palaceId, starId, transformationId: TRANSFORMATIONS[index]! };
  });
}

const ACTIVATION_LAYER_RANK: Record<ZiweiTemporalActivationLayer, number> = {
  "long-cycle": 0, annual: 1, monthly: 2, daily: 3,
};

/** The finest (most specific) non-natal layer among `layers`, or `null` when every layer is
 *  `natal` -- a relation entirely within natal facts has no valid `activationLayer` to report
 *  (`ZiweiTemporalRelationFact.activationLayer` excludes `"natal"` by construction) and must never
 *  be emitted. Mirrors Bazi's identical `finestActivationLayer` (`bazi/temporal-relations.ts`). */
function finestActivationLayer(layers: readonly ZiweiTemporalLayer[]): ZiweiTemporalActivationLayer | null {
  let best: ZiweiTemporalActivationLayer | null = null;
  for (const layer of layers) {
    if (layer === "natal") continue;
    if (best === null || ACTIVATION_LAYER_RANK[layer] > ACTIVATION_LAYER_RANK[best]) best = layer;
  }
  return best;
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

function sortRelationFacts(facts: readonly ZiweiTemporalRelationFact[]): ZiweiTemporalRelationFact[] {
  return [...facts].sort((left, right) => {
    const layerDiff = ACTIVATION_LAYER_RANK[left.activationLayer] - ACTIVATION_LAYER_RANK[right.activationLayer];
    if (layerDiff !== 0) return layerDiff;
    const relationDiff = compareStrings(left.relationId, right.relationId);
    if (relationDiff !== 0) return relationDiff;
    return compareOccurrenceKeyTuples(left.occurrenceKeys, right.occurrenceKeys);
  });
}

const RELATION_IDS = {
  opposite: ziweiStaticTables.palaceRelations.find((relation) => relation.id === "ziwei.palace-relation.opposite")!.id,
  trine: ziweiStaticTables.palaceRelations.find((relation) => relation.id === "ziwei.palace-relation.trine")!.id,
};

/** Canonical relation IDs Task 4 introduces (`standards/registry/ziwei/temporal-relations.yaml`),
 *  kept as plain constants here since they are not part of `ziweiStaticTables` (a Task 1-3 file
 *  this task does not otherwise need to touch). */
const PALACE_CO_LOCATION_RELATION_ID = parseCanonicalId("ziwei.relation.palace-co-location");
const TRANSFORMATION_OWNERSHIP_RELATION_ID = parseCanonicalId("ziwei.relation.transformation-ownership");
const TEMPORAL_TO_NATAL_ACTIVATION_RELATION_ID = parseCanonicalId("ziwei.relation.temporal-to-natal-activation");

/**
 * Derives every occurrence-aware Ziwei *palace-identity* structural relation from `occurrences`:
 * palace co-location, opposition, three-directions/four-rectifications (trine) membership, and
 * temporal-to-natal activation (see `buildTransformationOwnershipFacts` for the fifth approved
 * relation kind, transformation ownership, which is built separately since it is not derived from
 * pairwise occurrence comparison). Pure structural derivation -- participant occurrence keys, a
 * relation rule ID, an activation layer, and a `null` transformation ID (none of these four kinds
 * ever carries a transformation); no favorable/adverse meaning, no event claim.
 *
 * Complexity is quadratic in the number of occurrences supplied, which is always a small, fixed
 * count per call (natal's 1 + long-cycle's 1-2 + one target layer's 1 -- see
 * `calculateZiweiTemporalProfile`, which only ever resolves one user-supplied target), never
 * unbounded: this module takes a plain occurrence list, not a target period, so it cannot itself
 * be handed an open-ended range.
 */
export function deriveZiweiTemporalRelations(
  occurrences: readonly ZiweiTemporalOccurrence[],
): ZiweiTemporalRelationFact[] {
  const facts: ZiweiTemporalRelationFact[] = [];

  for (let i = 0; i < occurrences.length; i += 1) {
    for (let j = i + 1; j < occurrences.length; j += 1) {
      const left = occurrences[i]!;
      const right = occurrences[j]!;
      const activationLayer = finestActivationLayer([left.layer, right.layer]);
      if (activationLayer === null) continue; // both natal: no valid activation layer to report

      if (left.palaceId === right.palaceId) {
        const bothBare = left.starId === undefined && right.starId === undefined;
        const oneNatalOneNot = (left.layer === "natal") !== (right.layer === "natal");
        if (bothBare && oneNatalOneNot) {
          facts.push({
            relationId: TEMPORAL_TO_NATAL_ACTIVATION_RELATION_ID,
            occurrenceKeys: [left.occurrenceKey, right.occurrenceKey],
            participantIds: [left.palaceId, right.palaceId],
            activationLayer,
            transformationId: null,
          });
        } else {
          facts.push({
            relationId: PALACE_CO_LOCATION_RELATION_ID,
            occurrenceKeys: [left.occurrenceKey, right.occurrenceKey],
            participantIds: [left.starId ?? left.palaceId, right.starId ?? right.palaceId],
            activationLayer,
            transformationId: null,
          });
        }
        continue;
      }

      if (oppositePalaceId(left.palaceId) === right.palaceId) {
        facts.push({
          relationId: RELATION_IDS.opposite,
          occurrenceKeys: [left.occurrenceKey, right.occurrenceKey],
          participantIds: [left.palaceId, right.palaceId],
          activationLayer,
          transformationId: null,
        });
        continue;
      }

      if (trinePalaceIds(left.palaceId).includes(right.palaceId)) {
        facts.push({
          relationId: RELATION_IDS.trine,
          occurrenceKeys: [left.occurrenceKey, right.occurrenceKey],
          participantIds: [left.palaceId, right.palaceId],
          activationLayer,
          transformationId: null,
        });
      }
    }
  }

  return sortRelationFacts(facts);
}

/**
 * Builds the four "transformation ownership" relation facts for one target layer's own Sihua
 * transformations -- the natal-star-scoped structural fact that this layer's active stem
 * transforms these four (palace, star) pairs into Lu/Quan/Ke/Ji. Each fact's `occurrenceKeys`
 * bind the layer's own "self" occurrence to `natalOccurrenceKey` (the one available natal anchor,
 * `buildNatalOccurrences`'s `natal-life-palace`); the *specific* affected palace/star is carried
 * by `participantIds`, not by inventing a dedicated same-layer occurrence for each transformation
 * (which the schema's same-layer, no-overlap invariant forbids -- see `buildTargetLayerSelfOccurrence`'s
 * docstring). Natal's own birth-year (本命) Sihua transformations have no natal "self" occurrence
 * to bind to and no valid non-natal `activationLayer`, so they are never represented here; they
 * remain fully available via `ZiweiProfile.palaces[i].stars` directly.
 */
export function buildTransformationOwnershipFacts(params: {
  readonly layer: ZiweiTemporalTargetLayer;
  readonly selfOccurrenceKey: string;
  readonly natalOccurrenceKey: string;
  readonly transformations: readonly ZiweiTemporalTransformationFact[];
}): ZiweiTemporalRelationFact[] {
  return params.transformations.map((transformation) => ({
    relationId: TRANSFORMATION_OWNERSHIP_RELATION_ID,
    occurrenceKeys: [params.selfOccurrenceKey, params.natalOccurrenceKey],
    participantIds: [transformation.palaceId, transformation.starId],
    activationLayer: params.layer,
    transformationId: transformation.transformationId,
  }));
}

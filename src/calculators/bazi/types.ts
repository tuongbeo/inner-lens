import type { CalculationResult } from "../../core/contracts.js";
import type { CanonicalId } from "../../standards/canonical-id.js";
import type { SourceRef } from "../../standards/types.js";

/** Canonical schema emitted by the deterministic Bazi calculator. */
export const BAZI_CALCULATION_SCHEMA_VERSION = "omds.bazi-profile.v1";

/** A bare stem/branch identity, without the natal-only ten-gods/hidden-stems/nayin detail `BaziPillarFact` carries. Used by the temporal calculator's per-window pillar derivation. */
export interface PillarIdentity {
  stemId: CanonicalId;
  branchId: CanonicalId;
}

export interface BaziPillarFact {
  position: "year" | "month" | "day" | "hour";
  stemId: CanonicalId;
  branchId: CanonicalId;
  hiddenStemIds: CanonicalId[];
  /**
   * Occurrence-aligned Ten Gods. For a non-day pillar, index 0 is the visible-stem
   * Ten God and index i + 1 aligns with hiddenStemIds[i]. The day pillar has no
   * visible day-master entry, so index i aligns directly with hiddenStemIds[i].
   * Equal IDs at visible and hidden positions are separate occurrences and remain duplicated.
   */
  tenGodIds: CanonicalId[];
  nayinId: CanonicalId;
}

export interface BaziRelationFact {
  relationId: CanonicalId;
  participantIds: CanonicalId[];
  pillarPositions: Array<"year" | "month" | "day" | "hour">;
  /** Non-null only after every applicable transformation condition is evaluated and satisfied. */
  transformedElementId: CanonicalId | null;
}

export interface BaziProfile extends CalculationResult {
  system: "bazi";
  schemaVersion: typeof BAZI_CALCULATION_SCHEMA_VERSION;
  schoolProfileId: CanonicalId;
  pillars: [BaziPillarFact, BaziPillarFact, BaziPillarFact, BaziPillarFact];
  dayMasterId: CanonicalId;
  relationFacts: BaziRelationFact[];
  luckPillars: Array<{
    step: number;
    stemId: CanonicalId;
    branchId: CanonicalId;
    startYear: number;
    endYear: number;
  }>;
  provenance: SourceRef[];
}

/**
 * The canonical temporal (long-cycle/annual/monthly/daily luck-period)
 * profile contract is a separate, downstream artifact from this natal
 * `BaziProfile` envelope — see `./temporal-types.js` for
 * `BaziTemporalProfileV1`, `BaziTemporalOccurrence`,
 * `BaziTemporalRelationFact`, and `parseBaziTemporalProfile`. Re-exported
 * here so consumers of Bazi's calculator types can reach both from one
 * module.
 */
export type {
  BaziTemporalActivationLayer,
  BaziTemporalLayer,
  BaziTemporalOccurrence,
  BaziTemporalProfileV1,
  BaziTemporalRelationFact,
} from "./temporal-types.js";
export { BAZI_TEMPORAL_PROFILE_SCHEMA_VERSION, parseBaziTemporalProfile } from "./temporal-types.js";

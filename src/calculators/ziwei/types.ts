import type { CalculationResult } from "../../core/contracts.js";
import type { CanonicalId } from "../../standards/canonical-id.js";
import type { SourceRef } from "../../standards/types.js";

/** Canonical schema emitted by the deterministic Ziwei calculator. */
export const ZIWEI_CALCULATION_SCHEMA_VERSION = "omds.ziwei-profile.v1";

export interface ZiweiStarFact {
  starId: CanonicalId;
  typeId: CanonicalId;
  scopeId: CanonicalId;
  brightnessId: CanonicalId | null;
  transformationId: CanonicalId | null;
}

export interface ZiweiPalaceFact {
  palaceId: CanonicalId;
  branchId: CanonicalId;
  stemId: CanonicalId;
  isBodyPalace: boolean;
  isLifePalace: boolean;
  stars: ZiweiStarFact[];
  oppositePalaceId: CanonicalId;
  trinePalaceIds: [CanonicalId, CanonicalId];
}

export interface ZiweiProfile extends CalculationResult {
  system: "ziwei";
  schemaVersion: typeof ZIWEI_CALCULATION_SCHEMA_VERSION;
  schoolProfileId: CanonicalId;
  lifePalaceId: CanonicalId;
  bodyPalaceId: CanonicalId;
  palaces: ZiweiPalaceFact[];
  provenance: SourceRef[];
}

/**
 * The canonical temporal (long-cycle/annual/monthly/daily) profile contract is a separate,
 * downstream artifact from this natal `ZiweiProfile` envelope — see `./temporal-types.js` for
 * `ZiweiTemporalProfileV1`, `ZiweiTemporalOccurrence`, `ZiweiTemporalRelationFact`, and
 * `parseZiweiTemporalProfile`. Re-exported here so consumers of Ziwei's calculator types can
 * reach both from one module. Mirrors `bazi/types.ts`'s equivalent re-export.
 */
export type {
  ZiweiTemporalActivationLayer,
  ZiweiTemporalLayer,
  ZiweiTemporalOccurrence,
  ZiweiTemporalProfileV1,
  ZiweiTemporalRelationFact,
} from "./temporal-types.js";
export {
  ZIWEI_TEMPORAL_PROFILE_SCHEMA_VERSION,
  ZIWEI_TEMPORAL_SCHOOL_PROFILE_ID,
  parseZiweiTemporalProfile,
} from "./temporal-types.js";

import type { CalculationResult } from "../../core/contracts.js";
import type { CanonicalId } from "../../standards/canonical-id.js";
import type { SourceRef } from "../../standards/types.js";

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
  schemaVersion: "omds.ziwei-profile.v1";
  schoolProfileId: CanonicalId;
  lifePalaceId: CanonicalId;
  bodyPalaceId: CanonicalId;
  palaces: ZiweiPalaceFact[];
  provenance: SourceRef[];
}

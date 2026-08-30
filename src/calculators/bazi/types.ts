import type { CalculationResult } from "../../core/contracts.js";
import type { CanonicalId } from "../../standards/canonical-id.js";
import type { SourceRef } from "../../standards/types.js";

export interface BaziPillarFact {
  position: "year" | "month" | "day" | "hour";
  stemId: CanonicalId;
  branchId: CanonicalId;
  hiddenStemIds: CanonicalId[];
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
  schemaVersion: "omds.bazi-profile.v1";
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

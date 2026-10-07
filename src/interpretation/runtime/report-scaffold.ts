import type { InsightSystem } from "../../core/contracts.js";
import type { InputConfidence } from "../../reports/types.js";
import type { InterpretationReportScaffoldV2, ReadingContractV2 } from "../../reports/v2-types.js";
import type { CanonicalId } from "../../standards/canonical-id.js";
import { attributionCatalogData } from "../../standards/generated/attribution-catalog.js";

import type { MethodPlanEntry, TemporalAvailability } from "./contracts.js";

export interface ReportScaffoldContextHeader {
  calculationDigest: string;
  calculationSchemaVersion: string;
  system: InsightSystem;
  schoolProfileId: CanonicalId;
  inputConfidence: InputConfidence;
  readingContract: ReadingContractV2;
  temporalAvailability: TemporalAvailability;
}

export const ATTRIBUTION_REVIEW_LIMITATION = "Mapping được trích từ văn bản cổ, đối chiếu và review bằng AI, chưa có chuyên gia con người thẩm định.";

const catalogAttributionCardIds: ReadonlySet<string> = new Set(
  attributionCatalogData.records.map(({ methodCardId }) => methodCardId),
);

function temporalLimitations(availability: TemporalAvailability): string[] {
  return Object.entries(availability)
    .filter(([, value]) => !value.available)
    .map(([, value]) => value.reason ?? "The temporal layer is unavailable.");
}

/** Produces a prose-free report-v2 shape for a substantive Skill to fill later. */
export function buildReportScaffold(
  header: ReportScaffoldContextHeader,
  methodPlan: readonly MethodPlanEntry[],
  attributionCardIds: ReadonlySet<string> = catalogAttributionCardIds,
): InterpretationReportScaffoldV2 {
  const methodLimitations = methodPlan
    .filter(({ status }) => status !== "active")
    .map(({ methodCardId, status }) => `Method ${methodCardId} is ${status}.`);
  const limitations = [
    "Input confidence cannot be derived from the canonical result alone.",
    ...methodLimitations,
    ...temporalLimitations(header.temporalAvailability),
  ];
  if (methodPlan.some(({ status, methodCardId }) => status === "active" && attributionCardIds.has(methodCardId))) {
    limitations.push(ATTRIBUTION_REVIEW_LIMITATION);
  }

  return {
    schemaVersion: "inner-lens.interpretation-report.v2",
    calculationDigest: header.calculationDigest,
    calculationSchemaVersion: header.calculationSchemaVersion,
    system: header.system,
    schoolProfileIds: [header.schoolProfileId],
    inputConfidence: header.inputConfidence,
    readingContract: structuredClone(header.readingContract),
    structuralDiagnosis: [],
    domainAnalysis: [],
    timeline: [],
    scenarios: [],
    recommendations: [],
    limitations: limitations as [string, ...string[]],
  };
}

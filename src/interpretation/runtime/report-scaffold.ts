import type { InsightSystem } from "../../core/contracts.js";
import type { InputConfidence } from "../../reports/types.js";
import type { InterpretationReportScaffoldV2, ReadingContractV2 } from "../../reports/v2-types.js";
import type { CanonicalId } from "../../standards/canonical-id.js";
import { runtimeValidationManifest } from "../../standards/generated/runtime-validation-manifest.js";

import { domainLimitations } from "./domain-limitations.js";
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

/**
 * The mandatory AI-review line (spec §4.3), keyed by `readingContract.language`. `vi` is the spec's
 * sentence verbatim; `en` states the same quality ceiling in English.
 */
export const ATTRIBUTION_REVIEW_LIMITATION = Object.freeze({
  vi: "Mapping trích từ văn bản cổ, đối chiếu và review bằng AI, chưa có chuyên gia con người thẩm định.",
  en: "Attribution mappings are extracted from classical texts, cross-checked and reviewed by AI only; no human expert has reviewed them.",
} as const satisfies Record<ReadingContractV2["language"], string>);

/**
 * The label a block must carry in its `centralFinding` or `mechanism` when it cites a `single-source`
 * attribution (matched case-insensitively), keyed by `readingContract.language`. The validator checks
 * the vocabulary only; it never judges the prose.
 */
export const ATTRIBUTION_SINGLE_SOURCE_LABEL = Object.freeze({
  vi: "chỉ một nguồn",
  en: "single source",
} as const satisfies Record<ReadingContractV2["language"], string>);

/** The label must never stand alone: it is read with this scope phrase in the same block (lexical, like the label). */
export const ATTRIBUTION_SINGLE_SOURCE_SCOPE = Object.freeze({
  vi: "trong phạm vi đã tra",
  en: "within the searched scope",
} as const satisfies Record<ReadingContractV2["language"], string>);

/** Method cards flagged `attributionCatalog` in the runtime manifest (decision D3). */
const flaggedAttributionCardIds: ReadonlySet<string> = new Set(
  runtimeValidationManifest.methods.filter(({ attributionCatalog }) => attributionCatalog).map(({ id }) => id),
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
  attributionCardIds: ReadonlySet<string> = flaggedAttributionCardIds,
): InterpretationReportScaffoldV2 {
  const methodLimitations = methodPlan
    .filter(({ status }) => status !== "active")
    .map(({ methodCardId, status }) => `Method ${methodCardId} is ${status}.`);
  const limitations = [
    "Input confidence cannot be derived from the canonical result alone.",
    ...methodLimitations,
    ...temporalLimitations(header.temporalAvailability),
  ];
  // Final review I4: present whenever an ACTIVE flagged card is planned, whatever the catalog holds.
  if (methodPlan.some(({ status, methodCardId }) => status === "active" && attributionCardIds.has(methodCardId))) {
    limitations.push(ATTRIBUTION_REVIEW_LIMITATION[header.readingContract.language]);
  }
  limitations.push(...domainLimitations(header.system, header.readingContract));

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

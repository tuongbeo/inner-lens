import type { InsightSystem } from "../../core/contracts.js";
import type { InputConfidence } from "../../reports/types.js";
import type { InterpretationReportScaffoldV2, ReadingContractV2 } from "../../reports/v2-types.js";
import type { CanonicalId } from "../../standards/canonical-id.js";
import { runtimeValidationManifest } from "../../standards/generated/runtime-validation-manifest.js";
import type { CommonDomain } from "../domain-taxonomy.js";

import { domainLimitations } from "./domain-limitations.js";
import type { AttributionMatch, MethodPlanEntry, TemporalAvailability } from "./contracts.js";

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

/**
 * Flagged cards whose AI-review limitation is added only when an attribution is matched (decisions
 * D8/D12). The manifest carries `attributionLimitation` only for `"when-matched"`; absent is `"always"`.
 */
export const whenMatchedAttributionCardIds: ReadonlySet<string> = new Set(
  runtimeValidationManifest.methods
    .filter(({ attributionCatalog, attributionLimitation }) => attributionCatalog && attributionLimitation === "when-matched")
    .map(({ id }) => id),
);

export interface AttributionReviewLimitationInput {
  commonDomain: CommonDomain | undefined;
  /** Flagged (`attributionCatalog`) cards that are active in the method plan. */
  activeFlaggedCardIds: ReadonlySet<string>;
  whenMatchedCardIds: ReadonlySet<string>;
  matches: readonly AttributionMatch[];
}

/**
 * Decisions D8/D12. A relationship reading carries the AI-review line only when at least one
 * attribution (any card, any concordance) is matched: an active "always" card alone (the career
 * card) does not add it there. Every other domain, including none, carries it when an active
 * flagged card is in "always" mode, or when any attribution is matched.
 */
export function shouldAddAttributionReviewLimitation(input: AttributionReviewLimitationInput): boolean {
  const matched = input.matches.length > 0;
  if (input.commonDomain === "relationship_partnership") return matched;
  if (matched) return true;
  for (const cardId of input.activeFlaggedCardIds) {
    if (!input.whenMatchedCardIds.has(cardId)) return true;
  }
  return false;
}

function temporalLimitations(availability: TemporalAvailability): string[] {
  return Object.entries(availability)
    .filter(([, value]) => !value.available)
    .map(([, value]) => value.reason ?? "The temporal layer is unavailable.");
}

/**
 * Produces a prose-free report-v2 shape for a substantive Skill to fill later.
 *
 * Without `attribution` (the three-argument form) the AI-review line is added whenever an ACTIVE
 * flagged card is planned (final review I4). With it, the line follows
 * `shouldAddAttributionReviewLimitation` (decisions D8/D12), counting only matches of flagged cards;
 * `whenMatchedCardIds` defaults to the manifest's `"when-matched"` cards.
 */
export function buildReportScaffold(
  header: ReportScaffoldContextHeader,
  methodPlan: readonly MethodPlanEntry[],
  attributionCardIds: ReadonlySet<string> = flaggedAttributionCardIds,
  attribution?: { matches: readonly AttributionMatch[]; whenMatchedCardIds?: ReadonlySet<string> },
): InterpretationReportScaffoldV2 {
  const methodLimitations = methodPlan
    .filter(({ status }) => status !== "active")
    .map(({ methodCardId, status }) => `Method ${methodCardId} is ${status}.`);
  const limitations = [
    "Input confidence cannot be derived from the canonical result alone.",
    ...methodLimitations,
    ...temporalLimitations(header.temporalAvailability),
  ];
  const activeFlaggedCardIds = new Set(
    methodPlan
      .filter(({ status, methodCardId }) => status === "active" && attributionCardIds.has(methodCardId))
      .map(({ methodCardId }) => methodCardId),
  );
  // Final review I4 (three-argument form): present whenever an ACTIVE flagged card is planned.
  const addReviewLine = attribution === undefined
    ? activeFlaggedCardIds.size > 0
    : shouldAddAttributionReviewLimitation({
      commonDomain: header.readingContract.commonDomain,
      activeFlaggedCardIds,
      whenMatchedCardIds: attribution.whenMatchedCardIds ?? whenMatchedAttributionCardIds,
      // Only a match of a flagged attribution card counts (catalog records always belong to one).
      matches: attribution.matches.filter(({ methodCardId }) => attributionCardIds.has(methodCardId)),
    });
  if (addReviewLine) limitations.push(ATTRIBUTION_REVIEW_LIMITATION[header.readingContract.language]);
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

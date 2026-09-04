import { z } from "zod";

import { computeCrossMethodOverlap, type CrossMethodOverlapInput } from "../interpretation/cross-method-overlap.js";
import {
  buildCrossMethodEvidenceView,
  type CrossMethodSourceV1,
} from "../interpretation/runtime/cross-method-report.js";
import type { InterpretationReportV2 } from "../reports/v2-types.js";

const overviewSectionSchema = z.object({
  domain: z.string(),
  evidence: z.array(z.object({ id: z.string() }).passthrough()),
}).passthrough();

export const crossMethodOverlapInputSchema = {
  inputs: z.array(z.object({
    method: z.enum(["bazi", "ziwei", "liuyao"]),
    overview: z.object({ sections: z.array(overviewSectionSchema) }).passthrough(),
  })).min(1).describe("Metadata-only overview inputs from current-conversation tool results. This taxonomy helper does not authorize interpretation, synthesis, or judgment."),
};

export const crossMethodOverlapOutputSchema = {
  overlap: z.array(z.object({
    commonDomain: z.string(),
    contributingMethods: z.array(z.enum(["bazi", "ziwei", "liuyao"])),
    evidenceRefs: z.array(z.object({
      method: z.enum(["bazi", "ziwei", "liuyao"]),
      evidenceIds: z.array(z.string()),
    })),
  })).describe("Metadata-only common-domain taxonomy overlap. It never includes a resultType, interpretation, synthesis, or judgment."),
};

export async function getCrossMethodOverlap(input: { inputs: CrossMethodOverlapInput[] }) {
  try {
    const overlap = computeCrossMethodOverlap(input.inputs);
    return { content: [{ type: "text" as const, text: JSON.stringify({ overlap }) }], structuredContent: { overlap } };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to compute cross-method overlap.";
    return { content: [{ type: "text" as const, text: message }], isError: true };
  }
}

const crossMethodClaimSchema = z.object({
  system: z.enum(["liuyao", "bazi", "ziwei"]),
  schoolProfileIds: z.array(z.string()),
  claimId: z.string(),
  claimRuleId: z.string(),
  domain: z.string(),
  targetPeriod: z.object({
    start: z.string(),
    end: z.string(),
    granularity: z.enum(["long-cycle", "annual", "monthly", "daily", "casting-moment"]),
  }).nullable(),
  centralFinding: z.string(),
  supportLevel: z.enum(["strong-support", "moderate-support", "exploratory"]),
  supportingEvidence: z.array(z.record(z.unknown())),
  counterEvidence: z.array(z.record(z.unknown())),
  limitations: z.array(z.string()),
}).describe("One source system's claim, preserved verbatim -- never merged, reworded, or re-scored.");

/**
 * Plan 5's validated-only synthesis path, distinct from the metadata-only taxonomy helper above.
 * `get_cross_method_overlap` only ever flags which taxonomy domain two or three current-conversation
 * overview payloads structurally share, before any report exists -- it never authorizes
 * interpretation, synthesis, or judgment. This tool wraps `buildCrossMethodEvidenceView` for the
 * opposite, later stage: two or three per-system `InterpretationReportV2` reports that have already
 * passed `validate_interpretation_report`, each paired with the exact release bundle it was
 * validated under. It never runs before that validation exists, and it refuses -- with a
 * `release bundle` error rather than a silent skip -- to compare reports validated under different,
 * malformed, or stale release bundles (compared by their complete content, never a hand-picked
 * subset of fields). Its result is a bounded `overlap`/`divergence`/`limitation` evidence view,
 * never a compatibility verdict, score, prediction, or new divination conclusion.
 */
export const validatedCrossMethodEvidenceInputSchema = {
  sources: z.array(z.object({
    report: z.record(z.unknown()).describe(
      "A per-system inner-lens.interpretation-report.v2 report exactly as validate_interpretation_report "
        + "returned it as validatedReport in this current conversation. Never a repair-once result, a "
        + "facts-only fallback, an unvalidated draft, or raw model prose.",
    ),
    releaseBundle: z.record(z.unknown()).describe(
      "The exact release bundle that report was validated under. Compared across sources by complete "
        + "content, not by name or version alone.",
    ),
  })).min(2).max(3).describe(
    "Two or three already-validated per-system reports, each paired with the release bundle it was "
      + "validated under. Every source must represent a distinct system among liuyao, bazi, and ziwei, "
      + "and every source's release bundle must be content-identical to every other source's.",
  ),
};

export const validatedCrossMethodEvidenceOutputSchema = {
  schemaVersion: z.literal("inner-lens.cross-method-evidence-view.v1"),
  releaseBundleFingerprint: z.string().describe(
    "Non-cryptographic fingerprint of the shared release bundle's complete content, for traceability only.",
  ),
  systems: z.array(z.enum(["liuyao", "bazi", "ziwei"])),
  sections: z.array(z.object({
    kind: z.enum(["overlap", "divergence", "limitation"]),
    domain: z.string().nullable(),
    summary: z.string(),
    systems: z.array(z.enum(["liuyao", "bazi", "ziwei"])),
    claims: z.array(crossMethodClaimSchema),
    limitations: z.array(z.string()),
  })).describe(
    "Bounded sections over already validated reports: `overlap` when two or three systems report the "
      + "same central finding for a shared requested domain, `divergence` when they differ, and one "
      + "standing `limitation` section. Overlap is shared wording only -- never proof, independent "
      + "confirmation, a compatibility verdict, a score, a prediction, or a combined conclusion.",
  ),
  limitations: z.array(z.string()),
};

/**
 * `buildCrossMethodEvidenceView`'s return type is declared via `interface` (deliberately: TS only
 * grants an implicit index signature to object types declared via `type`/object-literal, never to
 * `interface`), so its value cannot itself satisfy `registerTool`'s `structuredContent` target type,
 * which requires one. Parsing the concrete value through this schema -- exactly the pattern
 * `prepare-interpretation.ts` already uses for its own report-shaped output -- sidesteps that by
 * re-deriving the returned object's static type from the schema itself, and adds a real runtime
 * check that this tool's output actually matches what it declares.
 */
const validatedCrossMethodEvidenceOutputParser = z.object(validatedCrossMethodEvidenceOutputSchema);

export async function getValidatedCrossMethodEvidence(input: {
  sources: Array<{ report: Record<string, unknown>; releaseBundle: unknown }>;
}) {
  try {
    const sources: CrossMethodSourceV1[] = input.sources.map((source) => ({
      report: source.report as unknown as InterpretationReportV2,
      releaseBundle: source.releaseBundle,
    }));
    const view = buildCrossMethodEvidenceView({ sources });
    return {
      content: [{ type: "text" as const, text: JSON.stringify(view) }],
      structuredContent: validatedCrossMethodEvidenceOutputParser.parse(view),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to build the cross-method evidence view.";
    return { content: [{ type: "text" as const, text: message }], isError: true };
  }
}

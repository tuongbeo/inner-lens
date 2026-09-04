import { z } from "zod";

import { computeCrossMethodOverlap, type CrossMethodOverlapInput } from "../interpretation/cross-method-overlap.js";
import {
  buildCrossMethodEvidenceView,
  type BuildCrossMethodEvidenceViewInputV1,
  type CrossMethodEvidenceViewV1,
} from "../interpretation/runtime/cross-method-report.js";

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

/**
 * Plan 5's validated-only synthesis path, distinct from the metadata-only taxonomy helper above.
 * `getCrossMethodOverlap` only ever flags which taxonomy domain two or three current-conversation
 * overview payloads structurally share, before any report exists -- it never authorizes
 * interpretation, synthesis, or judgment. This wraps `buildCrossMethodEvidenceView` for the
 * opposite, later stage: two or three per-system `InterpretationReportV2` reports that have already
 * passed `validate_interpretation_report`, each paired with the exact `InnerLensReleaseBundleV1` it
 * was validated under. It never runs before that validation exists, and it refuses -- with a
 * `release bundle` error rather than a silent skip -- to compare reports validated under different
 * or stale release bundles. Its result is a bounded `overlap`/`divergence`/`limitation` evidence
 * view, never a compatibility verdict, score, prediction, or new divination conclusion.
 */
export async function getValidatedCrossMethodEvidence(input: BuildCrossMethodEvidenceViewInputV1): Promise<
  | { content: [{ type: "text"; text: string }]; structuredContent: CrossMethodEvidenceViewV1 }
  | { content: [{ type: "text"; text: string }]; isError: true }
> {
  try {
    const view = buildCrossMethodEvidenceView(input);
    return { content: [{ type: "text" as const, text: JSON.stringify(view) }], structuredContent: view };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to build the cross-method evidence view.";
    return { content: [{ type: "text" as const, text: message }], isError: true };
  }
}

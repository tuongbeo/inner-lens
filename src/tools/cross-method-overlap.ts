import { z } from "zod";

import { computeCrossMethodOverlap, type CrossMethodOverlapInput } from "../interpretation/cross-method-overlap.js";
import {
  buildCrossMethodEvidenceView,
  type CrossMethodSourceV1,
} from "../interpretation/runtime/cross-method-report.js";
import { isForbiddenEvidencePath } from "../interpretation/runtime/report-evidence.js";
// `isRuntimeReportV2` is the shared report-v2 structural boundary re-exported by
// `validate-runtime-report.ts` precisely so a second caller does not import a second validator.
// `test/plugin/report-schema.test.ts` enforces that only that module may import a report
// validator directly, so this tool re-uses its guard rather than adding a parallel import.
import { isRuntimeReportV2 } from "../interpretation/runtime/validate-runtime-report.js";
import type { InterpretationReportV2, MaterialBlockV2 } from "../reports/v2-types.js";
import { runtimeValidationManifest } from "../standards/generated/runtime-validation-manifest.js";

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

/**
 * Task 6 finding M-6. This boundary used to accept each source `report` as
 * `z.record(z.unknown())` and cast it straight through to `buildCrossMethodEvidenceView`, whose
 * own docstring states it "never re-derives or re-validates the report's own schema, evidence
 * paths, or claim ownership -- that already happened upstream." But "upstream" is the *caller's*
 * claim: the MCP tool receives whatever is passed. A well-formed but fabricated report -- invented
 * `centralFinding` prose, arbitrary `claimRuleId` strings -- was synthesised into a cross-method
 * evidence view labelled with those claim-rule IDs, which is the most authoritative-looking
 * artifact this server produces ("these systems agree"). Every other boundary here fails closed;
 * this one trusted the caller.
 *
 * What is enforced now, before any source reaches the builder:
 *
 * 1. **Schema**: each `report` must satisfy the shared `inner-lens.interpretation-report.v2`
 *    schema, checked through `isRuntimeReportV2` -- the same single structural boundary
 *    `validate_interpretation_report` itself uses, never a second validator.
 * 2. **Claim ownership against the generated runtime manifest**: every material block's
 *    `claimRuleId` must be a real activated claim rule, owned by a method card that is `state:
 *    active` and belongs to the report's own declared system and school; every evidence reference
 *    in that block must cite that same claim rule and that same owning card, at a temporal layer
 *    the claim rule actually declares, on a non-display fact path.
 * 3. **Citation**: a material block with no evidence reference at all is refused, mirroring
 *    `EVIDENCE_MATERIAL_BLOCK_UNCITED`.
 *
 * What it deliberately does *not* claim to do: it cannot re-derive the canonical evidence index or
 * the calculation digest, because this tool receives no canonical result to re-prepare from — so
 * it cannot prove a source really passed `validate_interpretation_report`. Digest-binding to
 * `validateRuntimeReport`'s own output was considered and is not implementable without either a
 * server-side secret (none exists — see the confirmation-token decision in
 * `docs/production-controls.md`) or making the caller re-supply all three canonical results and
 * reading contracts, which is a materially different tool. What it does close is the gap the
 * review identified: an arbitrary claim-rule ID and a fabricated claim shape no longer pass.
 *
 * Error messages interpolate no caller-supplied value (only the source's ordinal), so a rejection
 * cannot echo fabricated prose or an unbounded string back out.
 */
function assertReportIsValidatedShape(report: Record<string, unknown>, ordinal: number): InterpretationReportV2 {
  if (!isRuntimeReportV2(report)) {
    throw new Error(`Cross-method source ${ordinal} is not a well-formed inner-lens.interpretation-report.v2 payload.`);
  }
  const typed = report as unknown as InterpretationReportV2;
  const methods = new Map(runtimeValidationManifest.methods.map((method) => [method.id, method]));
  const schoolProfileId = typed.schoolProfileIds[0];
  const blocks: MaterialBlockV2[] = [...typed.structuralDiagnosis, ...typed.domainAnalysis];

  for (const block of blocks) {
    const claim = runtimeValidationManifest.claimRules[block.claimRuleId];
    const owner = claim === undefined ? undefined : methods.get(claim.owner);
    if (claim === undefined || owner === undefined
      || runtimeValidationManifest.claimRuleOwner[claim.id] !== owner.id
      || !owner.claimRuleIds.includes(claim.id)
      || owner.state !== "active"
      || owner.system !== typed.system
      || owner.schoolProfileId !== schoolProfileId) {
      throw new Error(
        `Cross-method source ${ordinal} cites a claim rule that is not owned by an active method card in this release's own school.`,
      );
    }
    const references = [...block.supportingEvidence, ...block.counterEvidence];
    if (references.length === 0) {
      throw new Error(`Cross-method source ${ordinal} carries a material claim with no canonical evidence reference.`);
    }
    for (const reference of references) {
      if (reference.claimRuleId !== block.claimRuleId
        || reference.methodCardId !== owner.id
        || !claim.temporalLayers.includes(reference.temporalLayer)
        || isForbiddenEvidencePath(reference.factPath)) {
        throw new Error(
          `Cross-method source ${ordinal} carries an evidence reference that does not bind to its own claim rule, method card, and temporal layer.`,
        );
      }
    }
  }
  return typed;
}

export async function getValidatedCrossMethodEvidence(input: {
  sources: Array<{ report: Record<string, unknown>; releaseBundle: unknown }>;
}) {
  try {
    const sources: CrossMethodSourceV1[] = input.sources.map((source, index) => ({
      report: assertReportIsValidatedShape(source.report, index + 1),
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

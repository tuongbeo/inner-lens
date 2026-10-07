import { describe, expect, it } from "vitest";

import { BaziCalculator } from "../../src/calculators/bazi-calculator.js";
import { ZiweiCalculator } from "../../src/calculators/ziwei-calculator.js";
import { prepareInterpretation } from "../../src/interpretation/runtime/prepare-interpretation.js";
import { validateRuntimeReport } from "../../src/interpretation/runtime/validate-runtime-report.js";
import { loadReleaseBundle } from "../../src/release/release-bundle.js";
import type { InterpretationReportV2 } from "../../src/reports/v2-types.js";
import { runtimeValidationManifest } from "../../src/standards/generated/runtime-validation-manifest.js";
import { getValidatedCrossMethodEvidence } from "../../src/tools/cross-method-overlap.js";

/**
 * Task 6 finding M-6. `get_cross_method_evidence` accepted each source `report` as
 * `z.record(z.unknown())` and cast it straight into `buildCrossMethodEvidenceView` with no
 * re-validation whatsoever, so a well-formed but fabricated report -- invented `centralFinding`
 * prose, arbitrary `claimRuleId` -- was synthesised into a cross-method evidence view as if it had
 * genuinely passed `validate_interpretation_report`. The only control was prose in the tool
 * description.
 *
 * These cases prove the boundary now fails closed, and -- just as important -- that a *genuinely*
 * validated pair still passes, so the hardening did not simply break the tool. Both source reports
 * below are built by driving real content-bearing material blocks through the real
 * `prepare_interpretation` -> `validate_interpretation_report` pipeline and taking its own
 * `validatedReport` output; nothing here hand-writes a report.
 */

type JsonRecord = Record<string, unknown>;

const releaseBundle = loadReleaseBundle();

async function validatedBaziReport(): Promise<InterpretationReportV2> {
  const canonicalResult = await new BaziCalculator().calculate({
    system: "bazi",
    birth: { birthDate: "1964-07-07", birthTime: "15:40", gender: "M" },
  }) as unknown as JsonRecord;
  const readingContract = {
    requestType: "natal" as const,
    domains: ["career"],
    targetPeriod: null,
    language: "en" as const,
    schoolProfileId: "bazi.school.strength-balancing.v1" as const,
  };
  const context = await prepareInterpretation({ system: "bazi", canonicalResult, readingContract });
  const supporting = context.evidenceIndex.find(({ factPath }) => factPath === "pillars[1].tenGodIds[0]")!;
  const counter = context.evidenceIndex.find(({ factPath }) => factPath === "pillars[3].tenGodIds[0]")!;
  const reference = (source: typeof supporting) => ({
    evidenceId: source.evidenceId,
    factPath: source.factPath,
    canonicalIds: [...source.canonicalIds],
    methodCardId: "bazi.method.strength-balancing.v1",
    claimRuleId: "bazi.claim.strength-balancing-evidence.v1",
    temporalLayer: source.temporalLayer,
    provenanceRef: source.provenanceRef,
  });
  const report = structuredClone(context.reportScaffold) as JsonRecord;
  report.structuralDiagnosis = [{
    claimId: "bazi-cross-method-1",
    claimRuleId: "bazi.claim.strength-balancing-evidence.v1",
    domain: "career",
    centralFinding: "The visible Ten God occurrences are recorded as an inventory only, with no strength verdict available.",
    supportingEvidence: [reference(supporting)],
    counterEvidence: [reference(counter)],
    mechanism: "The two cited visible occurrences point in different directions and are retained separately.",
    favorableExpression: "While both remain present, the inventory stays complete for a later reviewed condition.",
    adverseExpression: "Because they oppose each other, no ordinary strength candidate is available.",
    activationConditions: ["Both cited occurrences remain present on this exact chart."],
    observableSignals: ["Both cited fact paths resolve to their stated canonical IDs."],
    supportLevel: "moderate-support",
    limitations: ["Counter-evidence here is limited to the single opposing visible occurrence cited above."],
  }];

  const validation = await validateRuntimeReport({
    canonicalResult,
    readingContract,
    preparedContextDigest: context.preparedContextDigest,
    report,
    attempt: 1,
  });
  expect(validation.errors).toEqual([]);
  expect(validation.valid).toBe(true);
  return validation.validatedReport!;
}

async function validatedZiweiReport(): Promise<InterpretationReportV2> {
  const canonicalResult = await new ZiweiCalculator().calculate({
    system: "ziwei",
    birth: { birthDate: "1991-02-01", birthTime: "19:45", gender: "M" },
  }) as unknown as JsonRecord;
  const readingContract = {
    requestType: "natal" as const,
    domains: ["career"],
    targetPeriod: null,
    language: "en" as const,
    schoolProfileId: "ziwei.school.zhongzhou.v1" as const,
  };
  const context = await prepareInterpretation({ system: "ziwei", canonicalResult, readingContract });
  const supporting = context.evidenceIndex.find(({ factPath }) => factPath === "lifePalaceId")!;
  const counter = context.evidenceIndex.find(({ factPath }) => factPath === "bodyPalaceId")!;
  const reference = (source: typeof supporting) => ({
    evidenceId: source.evidenceId,
    factPath: source.factPath,
    canonicalIds: [...source.canonicalIds],
    methodCardId: "ziwei.method.life-body-axis.v1",
    claimRuleId: "ziwei.claim.life-body-axis.v1",
    temporalLayer: source.temporalLayer,
    provenanceRef: source.provenanceRef,
  });
  const report = structuredClone(context.reportScaffold) as JsonRecord;
  report.domainAnalysis = [{
    claimId: "ziwei-cross-method-1",
    claimRuleId: "ziwei.claim.life-body-axis.v1",
    domain: "career",
    centralFinding: "The life palace and the body palace fall in different palaces, so the axis is split for this domain.",
    supportingEvidence: [reference(supporting)],
    counterEvidence: [reference(counter)],
    mechanism: "The axis is read from the two canonical palace identities only, kept separate rather than merged.",
    favorableExpression: "While the anchors stay distinct, the reflection can be framed against either separately.",
    adverseExpression: "Because the anchors are split, a single emphasis is not available from the axis alone.",
    activationConditions: ["Both cited palace identities remain as recorded on this exact chart."],
    observableSignals: ["Both cited fact paths resolve to their stated canonical IDs."],
    supportLevel: "moderate-support",
    limitations: ["Counter-evidence here is limited to the single competing palace anchor cited above."],
  }];

  const validation = await validateRuntimeReport({
    canonicalResult,
    readingContract,
    preparedContextDigest: context.preparedContextDigest,
    report,
    attempt: 1,
  });
  expect(validation.errors).toEqual([]);
  expect(validation.valid).toBe(true);
  return validation.validatedReport!;
}

function source(report: InterpretationReportV2) {
  return { report: report as unknown as JsonRecord, releaseBundle: structuredClone(releaseBundle) };
}

describe("get_cross_method_evidence source re-validation (M-6)", () => {
  it("accepts two genuinely validated per-system reports", async () => {
    const [bazi, ziwei] = await Promise.all([validatedBaziReport(), validatedZiweiReport()]);
    const result = await getValidatedCrossMethodEvidence({ sources: [source(bazi), source(ziwei)] });
    expect(result.isError).toBeUndefined();
    expect(result.structuredContent?.systems).toEqual(expect.arrayContaining(["bazi", "ziwei"]));
  });

  it("rejects a well-formed report carrying a fabricated claim-rule ID", async () => {
    const [bazi, ziwei] = await Promise.all([validatedBaziReport(), validatedZiweiReport()]);
    const fabricated = structuredClone(bazi) as unknown as JsonRecord;
    const block = (fabricated.structuralDiagnosis as JsonRecord[])[0]!;
    block.claimRuleId = "bazi.claim.invented-by-the-caller.v1";
    (block.supportingEvidence as JsonRecord[])[0]!.claimRuleId = "bazi.claim.invented-by-the-caller.v1";
    (block.counterEvidence as JsonRecord[])[0]!.claimRuleId = "bazi.claim.invented-by-the-caller.v1";
    block.centralFinding = "A confident conclusion the caller invented and never validated.";

    const result = await getValidatedCrossMethodEvidence({
      sources: [{ report: fabricated, releaseBundle: structuredClone(releaseBundle) }, source(ziwei)],
    });
    expect(result.isError).toBe(true);
    expect(result.content[0]!.text).toContain("not owned by an active method card");
    // The rejection must not echo the fabricated prose or the invented ID back out.
    expect(result.content[0]!.text).not.toContain("invented-by-the-caller");
    expect(result.content[0]!.text).not.toContain("A confident conclusion");
  });

  it("rejects a claim borrowed from another system's active method card", async () => {
    const [bazi, ziwei] = await Promise.all([validatedBaziReport(), validatedZiweiReport()]);
    const borrowed = structuredClone(bazi) as unknown as JsonRecord;
    const block = (borrowed.structuralDiagnosis as JsonRecord[])[0]!;
    block.claimRuleId = "ziwei.claim.life-body-axis.v1";
    for (const role of ["supportingEvidence", "counterEvidence"] as const) {
      (block[role] as JsonRecord[])[0]!.claimRuleId = "ziwei.claim.life-body-axis.v1";
      (block[role] as JsonRecord[])[0]!.methodCardId = "ziwei.method.life-body-axis.v1";
    }

    const result = await getValidatedCrossMethodEvidence({
      sources: [{ report: borrowed, releaseBundle: structuredClone(releaseBundle) }, source(ziwei)],
    });
    expect(result.isError).toBe(true);
    expect(result.content[0]!.text).toContain("not owned by an active method card");
  });

  it("rejects a display-only fact path (caught by the report-v2 schema's own factPath pattern)", async () => {
    const [bazi, ziwei] = await Promise.all([validatedBaziReport(), validatedZiweiReport()]);
    const displayed = structuredClone(bazi) as unknown as JsonRecord;
    const block = (displayed.structuralDiagnosis as JsonRecord[])[0]!;
    (block.supportingEvidence as JsonRecord[])[0]!.factPath = "display.fourPillars.year";

    const result = await getValidatedCrossMethodEvidence({
      sources: [{ report: displayed, releaseBundle: structuredClone(releaseBundle) }, source(ziwei)],
    });
    expect(result.isError).toBe(true);
    expect(result.content[0]!.text).toContain("not a well-formed inner-lens.interpretation-report.v2 payload");
  });

  it("rejects an evidence reference at a temporal layer its claim rule never declares", async () => {
    const [bazi, ziwei] = await Promise.all([validatedBaziReport(), validatedZiweiReport()]);
    const drifted = structuredClone(bazi) as unknown as JsonRecord;
    const block = (drifted.structuralDiagnosis as JsonRecord[])[0]!;
    (block.supportingEvidence as JsonRecord[])[0]!.temporalLayer = "annual";

    const result = await getValidatedCrossMethodEvidence({
      sources: [{ report: drifted, releaseBundle: structuredClone(releaseBundle) }, source(ziwei)],
    });
    expect(result.isError).toBe(true);
    expect(result.content[0]!.text).toContain("does not bind to its own claim rule");
  });

  it("rejects a claim with no canonical evidence at all", async () => {
    const [bazi, ziwei] = await Promise.all([validatedBaziReport(), validatedZiweiReport()]);
    const uncited = structuredClone(bazi) as unknown as JsonRecord;
    const block = (uncited.structuralDiagnosis as JsonRecord[])[0]!;
    block.supportingEvidence = [];
    block.counterEvidence = [];
    block.supportLevel = "exploratory";

    const result = await getValidatedCrossMethodEvidence({
      sources: [{ report: uncited, releaseBundle: structuredClone(releaseBundle) }, source(ziwei)],
    });
    expect(result.isError).toBe(true);
    expect(result.content[0]!.text).toContain("no canonical evidence reference");
  });

  /**
   * Plan 5 final-review finding I-5. The full-release matrix's two cross-method cases used to
   * hand-write their sources and cite a real, reviewed Bazi card that Task 6 had reverted to
   * `state: unavailable` -- while calling the internal builder directly, so nothing ever checked
   * it. This proves what the real boundary does with such a citation, and therefore what those
   * matrix cases were bypassing. `bazi.method.ziping-structure.v1` was the original example; Task 9
   * re-activated it, so the premise is now pinned on `bazi.method.climate-adjustment.v1`, which
   * is still reviewed-but-unavailable and owns no claim rule in the runtime manifest.
   */
  it("rejects a claim citing a reverted, now-unavailable method card", async () => {
    const unavailableCardId = "bazi.method.climate-adjustment.v1";
    const unavailableClaimRuleId = "bazi.claim.climate-adjustment-evidence.v1";
    expect(runtimeValidationManifest.methods.find(({ id }) => id === unavailableCardId)?.state)
      .toBe("unavailable");
    expect(runtimeValidationManifest.claimRules[unavailableClaimRuleId]).toBeUndefined();
    const [bazi, ziwei] = await Promise.all([validatedBaziReport(), validatedZiweiReport()]);
    const reverted = structuredClone(bazi) as unknown as JsonRecord;
    const block = (reverted.structuralDiagnosis as JsonRecord[])[0]!;
    block.claimRuleId = unavailableClaimRuleId;
    for (const role of ["supportingEvidence", "counterEvidence"] as const) {
      (block[role] as JsonRecord[])[0]!.claimRuleId = unavailableClaimRuleId;
      (block[role] as JsonRecord[])[0]!.methodCardId = unavailableCardId;
    }

    const result = await getValidatedCrossMethodEvidence({
      sources: [{ report: reverted, releaseBundle: structuredClone(releaseBundle) }, source(ziwei)],
    });
    expect(result.isError).toBe(true);
    expect(result.content[0]!.text).toContain("not owned by an active method card");
  });

  it("rejects raw model prose in place of a report", async () => {
    const ziwei = await validatedZiweiReport();
    const result = await getValidatedCrossMethodEvidence({
      sources: [
        { report: { note: "Both systems clearly agree that this is a strong year." }, releaseBundle: structuredClone(releaseBundle) },
        source(ziwei),
      ],
    });
    expect(result.isError).toBe(true);
    expect(result.content[0]!.text).toContain("not a well-formed inner-lens.interpretation-report.v2 payload");
  });
});

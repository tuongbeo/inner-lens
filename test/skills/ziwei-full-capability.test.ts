import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import ziweiFullCapabilityValid from "../../conformance/reports/ziwei-full-capability.valid.json";
import ziweiUnsupportedClaimInvalid from "../../conformance/reports/ziwei-unsupported-claim.invalid.json";
import { ZiweiCalculator } from "../../src/calculators/ziwei-calculator.js";
import {
  assertCanonicalConformanceV2,
  evidenceRefsV2,
  materialBlocksV2,
} from "../../src/interpretation/runtime/report-conformance-v2.js";
import { validateInterpretationReportV2 } from "../../src/reports/validate-report-v2.js";

/**
 * Plan 4 Task 7: activates the reviewed Zhongzhou Ziwei claim rules into the
 * generated Skill and report-v2 path, per the same Task-7 scope ruling Plan
 * 3's Task 8 established for Bazi/Liuyao: every Ziwei method card stays
 * `state: unavailable` in `standards/activation/method-activation.yaml` (the
 * `foundation-private-beta` release-channel flip in
 * `compatibility/inner-lens-compatibility.yaml` is Plan 5's job, not this
 * plan's).
 *
 * The review fix round for this task extracted `assertCanonicalConformanceV2`
 * (originally a Ziwei-only, weaker local copy here) into
 * `src/interpretation/runtime/report-conformance-v2.ts`, the same hardened
 * checker `test/plugin/report-conformance.test.ts` now uses for Bazi, Liuyao,
 * and Ziwei alike -- real fact-path resolution against actually-computed
 * calculator output, real evidence-index `provenanceRef` matching, claim-rule
 * ownership/temporal-layer coverage, and `EVIDENCE_OCCURRENCE_DUPLICATE`-class
 * detection. This file reuses that shared checker rather than re-implementing
 * a separate, weaker one -- closing the exact gap that let a real occurrence-
 * duplicate bug in this task's own "valid" fixture ship undetected.
 */

type JsonRecord = Record<string, unknown>;

async function ziweiNatalFacts(): Promise<Record<string, unknown>> {
  const ziwei = await new ZiweiCalculator().calculate({
    system: "ziwei",
    birth: { birthDate: "1991-02-01", birthTime: "19:45", gender: "M" },
  });
  return { ziwei };
}

describe("Ziwei full-capability Skill workflow", () => {
  const skillMarkdown = readFileSync(
    join("skills", "interpret-ziwei", "SKILL.md"),
    "utf8",
  );

  function extractWorkflow(markdown: string): string[] {
    return [...markdown.matchAll(/^\d+\.\s+\*\*([a-z0-9_]+)\*\*/gm)].map((match) => match[1]!);
  }

  it("requires prepare, reason, validate, then render, in that fixed order", () => {
    const workflow = extractWorkflow(skillMarkdown);
    expect(workflow).toEqual([
      "confirm",
      "calculate",
      "prepare_interpretation",
      "read_complete_method_pack",
      "draft_report_v2",
      "validate_interpretation_report",
      "render_widget",
    ]);
    const prepareIndex = workflow.indexOf("prepare_interpretation");
    const reasonIndex = workflow.indexOf("read_complete_method_pack");
    const draftIndex = workflow.indexOf("draft_report_v2");
    const validateIndex = workflow.indexOf("validate_interpretation_report");
    const renderIndex = workflow.indexOf("render_widget");
    expect(prepareIndex).toBeGreaterThanOrEqual(0);
    expect(reasonIndex).toBeGreaterThan(prepareIndex);
    expect(draftIndex).toBeGreaterThan(reasonIndex);
    expect(validateIndex).toBeGreaterThan(draftIndex);
    expect(renderIndex).toBeGreaterThan(validateIndex);
  });

  it("draft_report_v2 step names the report-v2 schema and prepared calculation digest", () => {
    expect(skillMarkdown).toMatch(/inner-lens\.interpretation-report\.v2/);
    expect(skillMarkdown).toMatch(/calculationDigest/);
  });
});

describe("Ziwei full-capability report-v2 fixtures", () => {
  it("accepts the valid natal-plus-annual-target structural demonstration fixture", async () => {
    expect(validateInterpretationReportV2(ziweiFullCapabilityValid)).toEqual({ valid: true, errors: [] });
    const facts = await ziweiNatalFacts();
    expect(() => assertCanonicalConformanceV2(ziweiFullCapabilityValid as JsonRecord, facts)).not.toThrow();
  });

  it("every evidence claim rule in the valid fixture is one of Task 1's five approved Ziwei claim rules", () => {
    const approvedClaimRuleIds = new Set([
      "ziwei.claim.global-star-system.v1",
      "ziwei.claim.life-body-axis.v1",
      "ziwei.claim.palace-network.v1",
      "ziwei.claim.four-transformations.v1",
      "ziwei.claim.domain-analysis.v1",
    ]);
    for (const evidence of evidenceRefsV2(ziweiFullCapabilityValid as JsonRecord)) {
      expect(approvedClaimRuleIds.has(evidence.claimRuleId as string)).toBe(true);
    }
  });

  it("the valid fixture declares one annual target period alongside natal-only structural evidence", () => {
    const readingContract = (ziweiFullCapabilityValid as JsonRecord).readingContract as JsonRecord;
    expect(readingContract.targetPeriod).toMatchObject({ granularity: "annual" });
    const structuralEvidence = materialBlocksV2({
      structuralDiagnosis: (ziweiFullCapabilityValid as JsonRecord).structuralDiagnosis,
      domainAnalysis: [],
    } as JsonRecord).flatMap((block) => [...(block.supportingEvidence as JsonRecord[]), ...(block.counterEvidence as JsonRecord[])]);
    expect(structuralEvidence.length).toBeGreaterThan(0);
    expect(structuralEvidence.every((evidence) => evidence.temporalLayer === "natal")).toBe(true);
  });

  it.each([
    ["an unapproved/uncited claim rule (Step 1's illustrative case)", (report: JsonRecord) => {
      const block = (report.structuralDiagnosis as JsonRecord[])[0]!;
      block.claimRuleId = "ziwei.claim.palace-domain-unsourced.v1";
      (block.supportingEvidence as JsonRecord[])[0]!.claimRuleId = "ziwei.claim.palace-domain-unsourced.v1";
    }, /is not owned by/],
    ["unsupported cross-system/cross-school mixing (a Bazi method card cited inside a Ziwei report)", (report: JsonRecord) => {
      const block = (report.structuralDiagnosis as JsonRecord[])[0]!;
      block.claimRuleId = "bazi.claim.ziping-structure-candidates.v1";
      (block.supportingEvidence as JsonRecord[])[0] = {
        evidenceId: "bazi:pillars[1].tenGodIds[3]:bazi.ten-god.direct-resource",
        factPath: "pillars[1].tenGodIds[3]",
        canonicalIds: ["bazi.ten-god.direct-resource"],
        methodCardId: "bazi.method.ziping-structure.v1",
        claimRuleId: "bazi.claim.ziping-structure-candidates.v1",
        temporalLayer: "natal",
        provenanceRef: "provenance[1]",
      };
    }, /Method\/system mismatch/],
    ["a duplicate canonical occurrence cited as two independent facts", (report: JsonRecord) => {
      const block = (report.structuralDiagnosis as JsonRecord[])[0]!;
      const supporting = (block.supportingEvidence as JsonRecord[])[0]!;
      (block.counterEvidence as JsonRecord[])[0] = { ...supporting };
    }, /cited more than once|EVIDENCE_OCCURRENCE_DUPLICATE/],
  ])("rejects %s beyond JSON Schema", async (_name, mutate, expected) => {
    const report = structuredClone(ziweiFullCapabilityValid) as JsonRecord;
    mutate(report);
    const facts = await ziweiNatalFacts();
    expect(() => assertCanonicalConformanceV2(report, facts)).toThrow(expected);
  });

  it("rejects a display-path evidence reference beyond JSON Schema", () => {
    const report = structuredClone(ziweiFullCapabilityValid) as JsonRecord;
    (evidenceRefsV2(report)[0] as JsonRecord).factPath = "display.palaces[1].starName";
    expect(validateInterpretationReportV2(report).valid).toBe(false);
  });

  it("rejects the bundled adversarial fixture at the schema level (display-path evidence + a diagnosis-like top-level field)", () => {
    expect(validateInterpretationReportV2(ziweiUnsupportedClaimInvalid).valid).toBe(false);
    expect((ziweiUnsupportedClaimInvalid as JsonRecord).diagnosisConclusion).toBeDefined();
  });

  it("independently catches the bundled adversarial fixture's uncited claim rule, isolated from its other defects", async () => {
    const report = {
      ...structuredClone(ziweiUnsupportedClaimInvalid) as JsonRecord,
      structuralDiagnosis: [(ziweiUnsupportedClaimInvalid as JsonRecord & { structuralDiagnosis: JsonRecord[] }).structuralDiagnosis[0]!],
      domainAnalysis: [],
    };
    delete report.diagnosisConclusion;
    const facts = await ziweiNatalFacts();
    expect(() => assertCanonicalConformanceV2(report, facts)).toThrow(/is not owned by/);
  });

  it("independently catches the bundled adversarial fixture's cross-system school mixing, isolated from its other defects", async () => {
    const report = {
      ...structuredClone(ziweiUnsupportedClaimInvalid) as JsonRecord,
      structuralDiagnosis: [],
      domainAnalysis: (ziweiUnsupportedClaimInvalid as JsonRecord & { domainAnalysis: JsonRecord[] }).domainAnalysis,
    };
    delete report.diagnosisConclusion;
    const facts = await ziweiNatalFacts();
    expect(() => assertCanonicalConformanceV2(report, facts)).toThrow(/Method\/system mismatch/);
  });
});

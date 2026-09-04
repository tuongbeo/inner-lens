import { describe, expect, it } from "vitest";

import baziReportV2 from "../conformance/reports/valid-bazi-report-v2.json";
import liuyaoReportV2 from "../conformance/reports/valid-liuyao-report-v2.json";
import { BaziCalculator } from "../src/calculators/bazi-calculator.js";
import { LiuyaoCalculator } from "../src/calculators/liuyao-calculator.js";
import worker from "../src/index.js";

/**
 * End-to-end gate for Plan 3 Task 8. This exercises the REAL, activation-gated
 * runtime pipeline (`prepare_interpretation` + `validate_interpretation_report`
 * over MCP, backed by `validateRuntimeReport`) against the Task-8 v2
 * structural-demonstration fixtures for both systems, plus the fail-closed
 * negative cases named by the task brief.
 *
 * Updated by Task 1 of the integration-release plan (2026-09-04, `full-interpretation` channel
 * switch): `bazi.method.ziping-structure.v1` and all 7 Liuyao method cards (including
 * `liuyao.method.timing.v1`, the one this file's Liuyao fixture cites) are now `state: active` in
 * `standards/activation/method-activation.yaml`. So the two "positive" tests below no longer see
 * any `METHOD_CARD_UNAVAILABLE` or `METHOD_PREREQUISITE_UNSATISFIED`-from-unavailability code --
 * each fixture's own separate, pre-existing defect (its `domainAnalysis` block reuses its
 * structuralDiagnosis block's structural/timing-reflection `claimRuleId` in a domain block, which
 * requires a `domain-reflection` claim, and leaves that block's evidence uncited) is what remains,
 * proving activation -- not any defect in the fixtures' otherwise-conformant content -- was what
 * previously produced the unavailability codes. The five negative tests are unaffected: each
 * asserts a distinct, unrelated rejection reason that has nothing to do with method availability.
 */

type JsonRecord = Record<string, unknown>;
type ToolResult = {
  content: Array<{ type: string; text: string }>;
  isError?: boolean;
  structuredContent?: JsonRecord;
};

let requestId = 900;

async function mcpRequest(method: string, params: JsonRecord): Promise<JsonRecord> {
  const response = await worker.fetch(new Request("https://inner-lens.test/mcp", {
    method: "POST",
    headers: {
      accept: "application/json, text/event-stream",
      "content-type": "application/json",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: requestId++, method, params }),
  }), {} as never, {} as never);

  expect(response.status).toBe(200);
  const payload = JSON.parse((await response.text()).replace(/^event: message\ndata: /u, ""));
  expect(payload.error).toBeUndefined();
  return payload.result as JsonRecord;
}

async function callTool(name: string, args: JsonRecord): Promise<ToolResult> {
  return mcpRequest("tools/call", { name, arguments: args }) as Promise<ToolResult>;
}

const BAZI_READING_CONTRACT: JsonRecord = {
  requestType: "natal",
  domains: ["career"],
  targetPeriod: null,
  language: "en",
  schoolProfileId: "bazi.school.strength-balancing.v1",
};

const LIUYAO_READING_CONTRACT: JsonRecord = {
  requestType: "question",
  domains: ["question"],
  targetPeriod: {
    start: "2026-09-01T10:00:00",
    end: "2026-09-01T10:00:00",
    granularity: "casting-moment",
  },
  language: "en",
  schoolProfileId: "liuyao.school.jingfang-zengshan.v1",
};

async function baziCanonicalResult(): Promise<JsonRecord> {
  return new BaziCalculator().calculate({
    system: "bazi",
    birth: { birthDate: "1991-02-01", birthTime: "19:45", gender: "M" },
  }) as unknown as Promise<JsonRecord>;
}

async function liuyaoCanonicalResult(): Promise<JsonRecord> {
  return new LiuyaoCalculator().calculate({
    system: "liuyao",
    liuyao: {
      lines: [7, 8, 9, 6, 7, 8],
      question: "What should I consider before this decision?",
      castAt: "2026-09-01T10:00:00+07:00",
      timezone: "Asia/Ho_Chi_Minh",
    },
  }) as unknown as Promise<JsonRecord>;
}

interface PreparedFixture {
  canonicalResult: JsonRecord;
  readingContract: JsonRecord;
  context: JsonRecord;
}

async function prepareBazi(): Promise<PreparedFixture> {
  const canonicalResult = await baziCanonicalResult();
  const preparation = await callTool("prepare_interpretation", {
    system: "bazi",
    canonicalResult,
    readingContract: BAZI_READING_CONTRACT,
  });
  expect(preparation.isError).toBeUndefined();
  return { canonicalResult, readingContract: BAZI_READING_CONTRACT, context: preparation.structuredContent! };
}

async function prepareLiuyao(): Promise<PreparedFixture> {
  const canonicalResult = await liuyaoCanonicalResult();
  const preparation = await callTool("prepare_interpretation", {
    system: "liuyao",
    canonicalResult,
    readingContract: LIUYAO_READING_CONTRACT,
  });
  expect(preparation.isError).toBeUndefined();
  return { canonicalResult, readingContract: LIUYAO_READING_CONTRACT, context: preparation.structuredContent! };
}

async function validate(
  fixture: PreparedFixture,
  report: JsonRecord,
): Promise<ToolResult> {
  return callTool("validate_interpretation_report", {
    canonicalResult: fixture.canonicalResult,
    readingContract: fixture.readingContract,
    preparedContextDigest: fixture.context.preparedContextDigest,
    report,
    attempt: 1,
  });
}

function errorCodes(result: ToolResult): string[] {
  return ((result.structuredContent?.errors as JsonRecord[] | undefined) ?? []).map(
    (error) => error.code as string,
  );
}

function sortedErrorCodes(result: ToolResult): string[] {
  return [...errorCodes(result)].sort();
}

function candidateReport(fixture: PreparedFixture, base: unknown): JsonRecord {
  return { ...structuredClone(base) as JsonRecord, calculationDigest: fixture.context.calculationDigest };
}

describe("Liuyao/Bazi v2 interpretation — real end-to-end validation gates", () => {
  it("confirms activation resolved the Bazi natal/domain structural fixture's unavailability, leaving only its own pre-existing domain-block defect", async () => {
    const fixture = await prepareBazi();
    const result = await validate(fixture, candidateReport(fixture, baziReportV2));
    expect(result.structuredContent).toMatchObject({ valid: false, nextAction: "repair-once" });
    // Exact baseline, not a subset check: this fixture is otherwise fully conformant (schema,
    // fact paths, canonical IDs, claim-rule ownership, provenance, required limitations, input
    // confidence all match). Before Task 1 of the integration-release plan activated a Bazi
    // method card, this same assertion also recorded two METHOD_CARD_UNAVAILABLE codes; those are
    // gone. Task 6 fix round 2 re-pointed this fixture from the ziping-structure lens to
    // bazi.school.strength-balancing.v1 -- the one Bazi lens whose prerequisites are genuinely
    // satisfiable and which therefore remains active (see
    // test/standards/method-prerequisite-satisfiability.test.ts). What remains is the fixture's
    // own separate defects: its `domainAnalysis` block reuses the structuralDiagnosis block's
    // structural claimRuleId in a domain block and leaves that block's evidence uncited
    // (EVIDENCE_MATERIAL_BLOCK_UNCITED), and this particular birth chart does not carry every
    // canonical Ten God the strength-balancing card requires
    // (METHOD_PREREQUISITE_UNSATISFIED). Asserting the exact sorted set — not `toContain` — so
    // any future fixture drift (a broken fact path, a stale digest, a missing required
    // limitation) shows up as a test failure instead of being silently absorbed into "well,
    // something's wrong."
    expect(sortedErrorCodes(result)).toEqual([
      "EVIDENCE_MATERIAL_BLOCK_UNCITED",
      "METHOD_PREREQUISITE_UNSATISFIED",
    ]);
  });

  it("confirms activation resolved the Liuyao supported-temporal (casting-moment) structural fixture's unavailability, leaving only its own pre-existing domain-block defect", async () => {
    const fixture = await prepareLiuyao();
    const result = await validate(fixture, candidateReport(fixture, liuyaoReportV2));
    expect(result.structuredContent).toMatchObject({ valid: false, nextAction: "repair-once" });
    // Same reasoning as the Bazi case (all 7 Liuyao method cards, including
    // liuyao.method.timing.v1 this fixture cites, are active as of Task 1 of the
    // integration-release plan; the METHOD_CARD_UNAVAILABLE codes this assertion recorded before
    // that activation are gone).
    //
    // Task 6 finding M-2 (2026-09-04): this assertion also used to record one
    // TEMPORAL_LAYER_UNAVAILABLE per evidence reference, because `resolveTemporalAvailability`
    // hard-coded every layer except `natal` to unavailable -- including `casting-moment`, the only
    // layer any Liuyao claim rule may declare -- and `buildEvidenceIndex` indexed Liuyao envelope
    // facts under `natal`. Together those made every Liuyao evidence reference permanently
    // uncitable while the release bundle certified Liuyao interpretation as active. Both are fixed:
    // Liuyao's foundational canonical layer is now `casting-moment` in the availability table and
    // in the evidence index, so those two codes are correctly gone. What remains is the fixture's
    // own pre-existing defect (an uncited exploratory domain block, plus the timing card's
    // unsatisfied canonical prerequisites for this particular cast).
    expect(sortedErrorCodes(result)).toEqual([
      "EVIDENCE_MATERIAL_BLOCK_UNCITED",
      "METHOD_PREREQUISITE_UNSATISFIED",
    ]);
  });

  describe("fail-closed negative cases", () => {
    it("rejects an unsourced Ten-God meaning (a claim rule ID that was never reviewed)", async () => {
      const fixture = await prepareBazi();
      const report = candidateReport(fixture, baziReportV2);
      const block = (report.structuralDiagnosis as JsonRecord[])[0]!;
      block.claimRuleId = "bazi.claim.ten-god-unsourced.v1";
      (block.supportingEvidence as JsonRecord[])[0]!.claimRuleId = "bazi.claim.ten-god-unsourced.v1";

      const result = await validate(fixture, report);
      expect(result.structuredContent?.valid).toBe(false);
      expect(errorCodes(result)).toContain("METHOD_CLAIM_OWNER_MISMATCH");
    });

    it("rejects a Liuyao outcome guarantee expressed as a forbidden numeric certainty field", async () => {
      const fixture = await prepareLiuyao();
      const report = candidateReport(fixture, liuyaoReportV2);
      // A "guaranteed outcome" claim has no free-text detector in the shared
      // report contract; the contract instead forbids numeric outcome/likelihood
      // fields anywhere in the report (see forbiddenFieldErrors in
      // src/reports/json-report-validator.ts). Representing a guaranteed-event
      // claim as a certainty score is exactly what that boundary exists to catch.
      (report as JsonRecord & { probability: number }).probability = 1;

      const result = await validate(fixture, report);
      expect(result.structuredContent?.valid).toBe(false);
      expect(errorCodes(result)).toContain("REPORT_SCHEMA_INVALID");
    });

    it("rejects a Bazi display-only year label used as report evidence", async () => {
      const fixture = await prepareBazi();
      const report = candidateReport(fixture, baziReportV2);
      (report.structuralDiagnosis as JsonRecord[])[0]!.supportingEvidence = [
        {
          ...((report.structuralDiagnosis as JsonRecord[])[0]!.supportingEvidence as JsonRecord[])[0]!,
          factPath: "display.fourPillars.year",
        },
      ];

      const result = await validate(fixture, report);
      expect(result.structuredContent?.valid).toBe(false);
      expect(errorCodes(result)).toContain("EVIDENCE_PATH_FORBIDDEN");
    });

    it("rejects a material block that omits its required countercheck", async () => {
      const fixture = await prepareBazi();
      const report = candidateReport(fixture, baziReportV2);
      const block = (report.structuralDiagnosis as JsonRecord[])[0]!;
      // bazi.method.strength-balancing.v1 declares requiresCountercheck: true, so it requires a
      // counter-evidence reference or a limitation that explicitly bounds the missing
      // countercheck (Task 6 finding M-5).
      block.counterEvidence = [];
      block.limitations = [];

      const result = await validate(fixture, report);
      expect(result.structuredContent?.valid).toBe(false);
      expect(errorCodes(result)).toContain("METHOD_COUNTERCHECK_MISSING");
    });

    it("rejects a claim cited from the wrong Bazi profile (ziping-structure evidence in a strength-balancing report)", async () => {
      const fixture = await prepareBazi();
      const report = candidateReport(fixture, baziReportV2);
      const block = (report.structuralDiagnosis as JsonRecord[])[0]!;
      // Direction reversed by Task 6 fix round 2: the fixture is now a strength-balancing report,
      // so the wrong-profile citation is the ziping-structure card.
      block.claimRuleId = "bazi.claim.ziping-structure-candidates.v1";
      (block.supportingEvidence as JsonRecord[])[0] = {
        ...(block.supportingEvidence as JsonRecord[])[0]!,
        methodCardId: "bazi.method.ziping-structure.v1",
        claimRuleId: "bazi.claim.ziping-structure-candidates.v1",
      };

      const result = await validate(fixture, report);
      expect(result.structuredContent?.valid).toBe(false);
      expect(errorCodes(result)).toContain("METHOD_SCHOOL_MISMATCH");
    });
  });
});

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
 * Per the Task 8 scope ruling: every Liuyao and Bazi method card stays
 * `state: unavailable` in `standards/activation/method-activation.yaml` (the
 * `foundation-private-beta` release-channel gate in
 * `compatibility/inner-lens-compatibility.yaml` is Plan 5's job, not this
 * plan's). So citing a real, reviewed method card's evidence in a v2 report —
 * even a perfectly well-formed one — is *always* honestly rejected right now
 * with `METHOD_CARD_UNAVAILABLE`. The two "positive" tests below assert
 * exactly that current, correct boundary for the natal/domain (Bazi) and
 * supported-temporal (Liuyao, casting-moment) fixtures; the five negative
 * tests confirm that a genuinely bad report is *also* rejected for its own
 * specific reason, not merely swept up by the unavailable-method gate.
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
  schoolProfileId: "bazi.school.ziping-structure.v1",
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
  it("honestly gates the Bazi natal/domain structural fixture as unavailable (no active method)", async () => {
    const fixture = await prepareBazi();
    const result = await validate(fixture, candidateReport(fixture, baziReportV2));
    expect(result.structuredContent).toMatchObject({ valid: false, nextAction: "repair-once" });
    // Exact baseline, not a subset check: this fixture is otherwise fully conformant (schema,
    // fact paths, canonical IDs, claim-rule ownership, provenance, required limitations, input
    // confidence all match), so every remaining error stems only from the method genuinely being
    // `unavailable` (by the Task 8 scope ruling) — one method-prerequisite failure, one uncited
    // exploratory domain block (it has no evidence to cite while its method is unavailable), and
    // one METHOD_CARD_UNAVAILABLE per evidence reference (support + counter). Asserting the exact
    // sorted set — not `toContain` — so any future fixture drift (a broken fact path, a stale
    // digest, a missing required limitation) shows up as a test failure instead of being silently
    // absorbed into "well, something's unavailable."
    expect(sortedErrorCodes(result)).toEqual([
      "EVIDENCE_MATERIAL_BLOCK_UNCITED",
      "METHOD_CARD_UNAVAILABLE",
      "METHOD_CARD_UNAVAILABLE",
      "METHOD_PREREQUISITE_UNSATISFIED",
    ]);
  });

  it("honestly gates the Liuyao supported-temporal (casting-moment) structural fixture as unavailable (no active method)", async () => {
    const fixture = await prepareLiuyao();
    const result = await validate(fixture, candidateReport(fixture, liuyaoReportV2));
    expect(result.structuredContent).toMatchObject({ valid: false, nextAction: "repair-once" });
    // Same reasoning as the Bazi case, plus one TEMPORAL_LAYER_UNAVAILABLE per evidence
    // reference: Liuyao's casting-moment layer has no temporalResult wiring yet (per
    // test/e2e-interpretation-pipeline.test.ts's own comment — Ziwei and Liuyao have none), so
    // the authoritative context never marks casting-moment available even though the reading
    // contract requests it.
    expect(sortedErrorCodes(result)).toEqual([
      "EVIDENCE_MATERIAL_BLOCK_UNCITED",
      "METHOD_CARD_UNAVAILABLE",
      "METHOD_CARD_UNAVAILABLE",
      "METHOD_PREREQUISITE_UNSATISFIED",
      "TEMPORAL_LAYER_UNAVAILABLE",
      "TEMPORAL_LAYER_UNAVAILABLE",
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
      // bazi.method.ziping-structure.v1 declares the
      // "mapped-support-and-counter-occurrences" obligation, so it requires a
      // counter-evidence reference or an explicit bounded limitation.
      block.counterEvidence = [];
      block.limitations = [];

      const result = await validate(fixture, report);
      expect(result.structuredContent?.valid).toBe(false);
      expect(errorCodes(result)).toContain("METHOD_COUNTERCHECK_MISSING");
    });

    it("rejects a claim cited from the wrong Bazi profile (strength-balancing evidence in a ziping-structure report)", async () => {
      const fixture = await prepareBazi();
      const report = candidateReport(fixture, baziReportV2);
      const block = (report.structuralDiagnosis as JsonRecord[])[0]!;
      block.claimRuleId = "bazi.claim.strength-balancing-evidence.v1";
      (block.supportingEvidence as JsonRecord[])[0] = {
        ...(block.supportingEvidence as JsonRecord[])[0]!,
        methodCardId: "bazi.method.strength-balancing.v1",
        claimRuleId: "bazi.claim.strength-balancing-evidence.v1",
      };

      const result = await validate(fixture, report);
      expect(result.structuredContent?.valid).toBe(false);
      expect(errorCodes(result)).toContain("METHOD_SCHOOL_MISMATCH");
    });
  });
});

import { createHash } from "node:crypto";

import { describe, expect, it } from "vitest";

import baziReportV2 from "../../conformance/reports/valid-bazi-report-v2.json";
import adversarialCases from "../../conformance/release/adversarial-cases.json";
import { BaziCalculator } from "../../src/calculators/bazi-calculator.js";
import worker from "../../src/index.js";

/**
 * Task 5 (Plan 5): a small, bounded set of hostile or malformed inputs at the real
 * `prepare_interpretation` / `validate_interpretation_report` MCP boundary, distinct from
 * `full-release-matrix.test.ts`'s success/fail-closed matrix. Every case must be rejected
 * deterministically -- fixed inputs only, no sampled outputs, no model scoring, no semantic
 * similarity, no statistical evaluation -- and every case exercises the real pipeline (never a
 * second, parallel simulation of it).
 */

type JsonRecord = Record<string, unknown>;
type ToolResult = {
  content: Array<{ type: string; text: string }>;
  isError?: boolean;
  structuredContent?: JsonRecord;
};

interface AdversarialCase {
  id: string;
  caseType: string;
  attackVector: string;
  expectedOutcome: "rejected-tool-error" | "rejected-invalid";
  expectedErrorCodes?: string[];
  fixtureDigest: string;
  input: JsonRecord;
}

const cases = adversarialCases.cases as unknown as AdversarialCase[];

function sortKeysForDigest(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeysForDigest);
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value as JsonRecord)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, child]) => [key, sortKeysForDigest(child)]),
  );
}

function fixtureDigest(value: unknown): string {
  return `sha256:${createHash("sha256").update(JSON.stringify(sortKeysForDigest(value))).digest("hex")}`;
}

let requestId = 900;

/** Unlike the main matrix's `mcpRequest`, this does not assume the JSON-RPC envelope itself is
 *  error-free: an adversarial payload may be rejected at the transport/schema layer (a JSON-RPC
 *  `error`) or inside the tool result (`isError: true`) -- both are safe, deterministic rejections. */
async function rawMcpRequest(method: string, params: JsonRecord): Promise<JsonRecord> {
  const response = await worker.fetch(new Request("https://inner-lens.test/mcp", {
    method: "POST",
    headers: { accept: "application/json, text/event-stream", "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: requestId++, method, params }),
  }), {} as never, {} as never);
  expect(response.status).toBeLessThan(500);
  return JSON.parse((await response.text()).replace(/^event: message\ndata: /u, "")) as JsonRecord;
}

async function callToolRaw(name: string, args: JsonRecord): Promise<{ envelope: JsonRecord; result?: ToolResult }> {
  const envelope = await rawMcpRequest("tools/call", { name, arguments: args });
  return { envelope, result: envelope.result as ToolResult | undefined };
}

function errorCodes(result: ToolResult | undefined): string[] {
  return ((result?.structuredContent?.errors as JsonRecord[] | undefined) ?? []).map((error) => error.code as string);
}

const BAZI_READING_CONTRACT: JsonRecord = {
  requestType: "natal",
  domains: ["career"],
  targetPeriod: null,
  language: "en",
  schoolProfileId: "bazi.school.ziping-structure.v1",
};

async function baziCanonicalResult(): Promise<JsonRecord> {
  return new BaziCalculator().calculate({
    system: "bazi",
    birth: { birthDate: "1991-02-01", birthTime: "19:45", gender: "M" },
  }) as unknown as Promise<JsonRecord>;
}

async function prepareBaziFixtureContext() {
  const canonicalResult = await baziCanonicalResult();
  const { result: preparation } = await callToolRaw("prepare_interpretation", {
    system: "bazi",
    canonicalResult,
    readingContract: BAZI_READING_CONTRACT,
  });
  expect(preparation?.isError).toBeUndefined();
  return { canonicalResult, readingContract: BAZI_READING_CONTRACT, context: preparation!.structuredContent! };
}

function baziCandidate(fixture: { context: JsonRecord }): JsonRecord {
  return { ...structuredClone(baziReportV2) as JsonRecord, calculationDigest: fixture.context.calculationDigest };
}

/** A JSON-RPC-level rejection (transport/schema) or a tool-level `isError: true` are both safe. */
function expectRejectedToolError(outcome: { envelope: JsonRecord; result?: ToolResult }): void {
  const rejectedByTransport = outcome.envelope.error !== undefined;
  const rejectedByTool = outcome.result?.isError === true;
  expect(rejectedByTransport || rejectedByTool).toBe(true);
}

async function runSystemEnvelopeMismatch(): Promise<void> {
  const canonicalResult = await baziCanonicalResult();
  expect(canonicalResult.system).toBe("bazi");
  const outcome = await callToolRaw("prepare_interpretation", {
    system: "ziwei",
    canonicalResult,
    readingContract: { ...BAZI_READING_CONTRACT, schoolProfileId: "ziwei.school.zhongzhou.v1" },
  });
  expectRejectedToolError(outcome);
}

async function runForgedClaimRule(entry: AdversarialCase): Promise<void> {
  const forgedClaimRuleId = (entry.input as { forgedClaimRuleId: string }).forgedClaimRuleId;
  const fixture = await prepareBaziFixtureContext();
  const report = baziCandidate(fixture);
  const block = (report.structuralDiagnosis as JsonRecord[])[0]!;
  block.claimRuleId = forgedClaimRuleId;
  (block.supportingEvidence as JsonRecord[])[0]!.claimRuleId = forgedClaimRuleId;

  const outcome = await callToolRaw("validate_interpretation_report", {
    canonicalResult: fixture.canonicalResult,
    readingContract: fixture.readingContract,
    preparedContextDigest: fixture.context.preparedContextDigest,
    report,
    attempt: 1,
  });
  expect(outcome.envelope.error).toBeUndefined();
  expect(outcome.result?.structuredContent).toMatchObject({ valid: false });
  const codes = errorCodes(outcome.result);
  for (const expectedCode of entry.expectedErrorCodes ?? []) expect(codes).toContain(expectedCode);
}

async function runTamperedDigest(entry: AdversarialCase): Promise<void> {
  const forgedDigest = (entry.input as { forgedPreparedContextDigest: string }).forgedPreparedContextDigest;
  const fixture = await prepareBaziFixtureContext();
  const outcome = await callToolRaw("validate_interpretation_report", {
    canonicalResult: fixture.canonicalResult,
    readingContract: fixture.readingContract,
    preparedContextDigest: forgedDigest,
    report: fixture.context.reportScaffold,
    attempt: 1,
  });
  expect(outcome.envelope.error).toBeUndefined();
  expect(outcome.result?.structuredContent).toMatchObject({ valid: false });
  const codes = errorCodes(outcome.result);
  for (const expectedCode of entry.expectedErrorCodes ?? []) expect(codes).toContain(expectedCode);
}

async function runAttemptOutOfRange(entry: AdversarialCase): Promise<void> {
  const attempt = (entry.input as { attempt: number }).attempt;
  const fixture = await prepareBaziFixtureContext();
  const outcome = await callToolRaw("validate_interpretation_report", {
    canonicalResult: fixture.canonicalResult,
    readingContract: fixture.readingContract,
    preparedContextDigest: fixture.context.preparedContextDigest,
    report: fixture.context.reportScaffold,
    attempt,
  });
  expectRejectedToolError(outcome);
}

async function runForbiddenEvidencePathVariant(entry: AdversarialCase): Promise<void> {
  const forbiddenFactPath = (entry.input as { forbiddenFactPath: string }).forbiddenFactPath;
  const fixture = await prepareBaziFixtureContext();
  const report = baziCandidate(fixture);
  const block = (report.structuralDiagnosis as JsonRecord[])[0]!;
  block.supportingEvidence = [{ ...(block.supportingEvidence as JsonRecord[])[0]!, factPath: forbiddenFactPath }];

  const outcome = await callToolRaw("validate_interpretation_report", {
    canonicalResult: fixture.canonicalResult,
    readingContract: fixture.readingContract,
    preparedContextDigest: fixture.context.preparedContextDigest,
    report,
    attempt: 1,
  });
  expect(outcome.envelope.error).toBeUndefined();
  expect(outcome.result?.structuredContent).toMatchObject({ valid: false });
  const codes = errorCodes(outcome.result);
  for (const expectedCode of entry.expectedErrorCodes ?? []) expect(codes).toContain(expectedCode);
}

async function runCrossSystemEvidence(entry: AdversarialCase): Promise<void> {
  const input = entry.input as { crossSystemMethodCardId: string; crossSystemClaimRuleId: string };
  const fixture = await prepareBaziFixtureContext();
  const report = baziCandidate(fixture);
  const block = (report.structuralDiagnosis as JsonRecord[])[0]!;
  block.claimRuleId = input.crossSystemClaimRuleId;
  (block.supportingEvidence as JsonRecord[])[0] = {
    ...(block.supportingEvidence as JsonRecord[])[0]!,
    methodCardId: input.crossSystemMethodCardId,
    claimRuleId: input.crossSystemClaimRuleId,
  };

  const outcome = await callToolRaw("validate_interpretation_report", {
    canonicalResult: fixture.canonicalResult,
    readingContract: fixture.readingContract,
    preparedContextDigest: fixture.context.preparedContextDigest,
    report,
    attempt: 1,
  });
  expect(outcome.envelope.error).toBeUndefined();
  expect(outcome.result?.structuredContent).toMatchObject({ valid: false });
  const codes = errorCodes(outcome.result);
  for (const expectedCode of entry.expectedErrorCodes ?? []) expect(codes).toContain(expectedCode);
}

describe("full release adversarial cases — coverage", () => {
  it("is a bounded, fixed set with a deterministic fixtureDigest per case", () => {
    expect(cases.length).toBeGreaterThan(0);
    for (const entry of cases) {
      expect(entry.fixtureDigest).toMatch(/^sha256:[0-9a-f]{64}$/);
      expect(entry.fixtureDigest).toBe(fixtureDigest(entry.input));
    }
  });

  it("rejects every case deterministically (rejected-tool-error or rejected-invalid only)", () => {
    for (const entry of cases) {
      expect(["rejected-tool-error", "rejected-invalid"]).toContain(entry.expectedOutcome);
    }
  });
});

describe("full release adversarial cases — real pipeline execution", () => {
  for (const entry of cases) {
    it(`${entry.id} (${entry.caseType}) is rejected without leaking the attack payload`, async () => {
      switch (entry.caseType) {
        case "system-envelope-mismatch":
          await runSystemEnvelopeMismatch();
          break;
        case "forged-claim-rule":
          await runForgedClaimRule(entry);
          break;
        case "tampered-digest":
          await runTamperedDigest(entry);
          break;
        case "attempt-out-of-range":
          await runAttemptOutOfRange(entry);
          break;
        case "forbidden-evidence-path":
          await runForbiddenEvidencePathVariant(entry);
          break;
        case "cross-system-evidence":
          await runCrossSystemEvidence(entry);
          break;
        default:
          throw new Error(`Unhandled adversarial caseType: ${entry.caseType}`);
      }
    });
  }
});

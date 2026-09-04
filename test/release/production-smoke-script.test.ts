import { afterEach, describe, expect, it } from "vitest";

import {
  DEFAULT_PRODUCTION_ENDPOINT,
  plannedProductionSmoke,
  redactedEndpointOrigin,
  redactErrorCodes,
  redactSmokeArtifact,
  runProductionSmoke,
  type FetchImplementation,
} from "../../scripts/smoke-production-mcp.js";
import worker from "../../src/index.js";

/**
 * Task 5 (Plan 5, Inner Lens integration and production release): unit-level proof of the
 * production smoke script's logic. This file NEVER dials any real network target, including
 * `https://inner.lens.io.vn/mcp` -- every `runProductionSmoke` call below supplies an explicit,
 * fully in-process `fetchImpl` (the Worker's own `fetch` handler invoked as a plain function,
 * exactly the pattern every other end-to-end test in this repository already uses -- see
 * `test/e2e-liuyao-bazi-interpretation.test.ts`), and the final test in this file actively proves
 * that by making the platform `fetch` throw if it is ever reached.
 */

const inProcessFetch: FetchImplementation = (input, init) => (
  worker.fetch(new Request(input, init), {} as never, {} as never)
);

describe("plannedProductionSmoke — pure, side-effect-free plan", () => {
  it("defines the complete privacy-safe production smoke sequence", async () => {
    expect((await plannedProductionSmoke()).map(({ operation }) => operation)).toEqual([
      "health",
      "initialize",
      "tools/list",
      "resources/list",
      "calculator-smoke",
      "prepare-smoke",
      "invalid-report-smoke",
    ]);
  });

  it("gives every planned step a non-empty description and no duplicate operations", async () => {
    const plan = await plannedProductionSmoke();
    expect(plan.every(({ description }) => description.length > 0)).toBe(true);
    expect(new Set(plan.map(({ operation }) => operation)).size).toBe(plan.length);
  });
});

describe("DEFAULT_PRODUCTION_ENDPOINT", () => {
  it("is exactly the pinned production MCP endpoint", () => {
    expect(DEFAULT_PRODUCTION_ENDPOINT).toBe("https://inner.lens.io.vn/mcp");
  });
});

describe("redaction — concrete privacy boundary", () => {
  it("redactSmokeArtifact keeps only allowlisted scalar top-level fields and drops every nested value", () => {
    const hostileResponse = {
      schemaVersion: "omds.interpretation-validation.v1",
      valid: true,
      attempt: 1,
      nextAction: "render-validated",
      // Every one of these is where real birth data or candidate prose would actually live in a
      // genuine response -- all must be dropped, regardless of key name or nesting depth.
      validatedReport: { subjectLabel: "Real Person Name", readingContract: { language: "en" } },
      canonicalResult: { display: { input: { birthDate: "1990-05-17", birthTime: "03:14" } } },
      fallback: { subjectLabel: "Real Person Name", canonicalFactGroups: [] },
      report: { structuralDiagnosis: [{ centralFinding: "Some candidate prose." }] },
      // An adversarial response could also try stuffing prose into an allowlisted-*looking* key --
      // still dropped, because only string/number/boolean primitives ever pass through.
      status: { message: "should be dropped: not a primitive" },
    };
    const redacted = redactSmokeArtifact(hostileResponse);
    expect(redacted).toEqual({
      schemaVersion: "omds.interpretation-validation.v1",
      valid: true,
      attempt: 1,
      nextAction: "render-validated",
    });
    const serialized = JSON.stringify(redacted);
    expect(serialized).not.toContain("Real Person Name");
    expect(serialized).not.toContain("1990-05-17");
    expect(serialized).not.toContain("Some candidate prose");
  });

  it("redactSmokeArtifact returns an empty object for a non-object, null, or array input", () => {
    expect(redactSmokeArtifact(null)).toEqual({});
    expect(redactSmokeArtifact(undefined)).toEqual({});
    expect(redactSmokeArtifact("a string")).toEqual({});
    expect(redactSmokeArtifact([{ schemaVersion: "x" }])).toEqual({});
  });

  it("redactErrorCodes keeps only distinct, sorted codes and drops message/path entirely", () => {
    const errors = [
      { code: "EVIDENCE_PATH_FORBIDDEN", path: "/report/structuralDiagnosis/0", message: "Display paths cannot be used as report evidence." },
      { code: "METHOD_CARD_UNKNOWN", path: "/report/structuralDiagnosis/0/supportingEvidence/0", message: "Evidence method card is not in the runtime manifest." },
      { code: "EVIDENCE_PATH_FORBIDDEN", path: "/report/structuralDiagnosis/0", message: "Display paths cannot be used as report evidence." },
    ];
    const codes = redactErrorCodes(errors);
    expect(codes).toEqual(["EVIDENCE_PATH_FORBIDDEN", "METHOD_CARD_UNKNOWN"]);
    expect(JSON.stringify(codes)).not.toContain("message");
    expect(JSON.stringify(codes)).not.toContain("Display paths");
  });

  it("redactErrorCodes returns an empty array for a non-array input", () => {
    expect(redactErrorCodes(undefined)).toEqual([]);
    expect(redactErrorCodes({ code: "not-an-array" })).toEqual([]);
  });

  it("redactedEndpointOrigin keeps only scheme and host, dropping path, query, and hash", () => {
    expect(redactedEndpointOrigin("https://inner.lens.io.vn/mcp")).toBe("https://inner.lens.io.vn");
    expect(redactedEndpointOrigin("https://preview.inner-lens.workers.dev/mcp?token=secret#frag")).toBe(
      "https://preview.inner-lens.workers.dev",
    );
  });

  it("redactedEndpointOrigin fails closed on a malformed endpoint rather than throwing", () => {
    expect(redactedEndpointOrigin("not-a-url")).toBe("invalid-endpoint");
  });
});

describe("runProductionSmoke — real logic, in-process fixture endpoint only", () => {
  it("passes every step of the sequence against the real Worker, driven entirely in-process", async () => {
    const result = await runProductionSmoke({ endpoint: "https://inner-lens.test/mcp", fetchImpl: inProcessFetch });
    expect(result.calls.map(({ operation }) => operation)).toEqual([
      "health",
      "initialize",
      "tools/list",
      "resources/list",
      "calculator-smoke",
      "prepare-smoke",
      "invalid-report-smoke",
    ]);
    for (const call of result.calls) {
      expect(call.passed, `${call.operation} should have passed`).toBe(true);
    }
  });

  it("emits only the redacted origin, never the full endpoint with any path/query/hash", async () => {
    const result = await runProductionSmoke({
      endpoint: "https://inner-lens.test/mcp?should=be-dropped#also-dropped",
      fetchImpl: inProcessFetch,
    });
    expect(result.endpointOrigin).toBe("https://inner-lens.test");
  });

  it("never emits birth data or candidate-report prose in its result, even though its own synthetic fixtures carry them internally", async () => {
    const result = await runProductionSmoke({ endpoint: "https://inner-lens.test/mcp", fetchImpl: inProcessFetch });
    const serialized = JSON.stringify(result);
    // The synthetic fixture's own birth date/time (deterministic, non-personal, never a real
    // subject) must still never leak into the emitted result -- proving the redaction boundary
    // holds regardless of whether the underlying content happens to be sensitive.
    expect(serialized).not.toContain("2000-01-01");
    expect(serialized).not.toContain("12:00");
    // Nested structured payloads that carry real content in production must never appear as keys.
    for (const forbiddenKey of ["canonicalResult", "validatedReport", "reportScaffold", "structuralDiagnosis", "domainAnalysis", "fallback", "subjectLabel"]) {
      expect(serialized).not.toContain(forbiddenKey);
    }
  });

  it("fails the invalid-report-smoke step deterministically closed if preparation never produced a candidate context", async () => {
    const brokenFetch: FetchImplementation = async (input, init) => {
      const request = new Request(input, init);
      const body = init?.body ? JSON.parse(init.body as string) as { method?: string } : undefined;
      if (body?.method === "tools/call") {
        const args = JSON.parse(init!.body as string) as { params: { name: string } };
        if (args.params.name === "prepare_interpretation") {
          return Response.json({ jsonrpc: "2.0", id: "x", error: { code: -32000, message: "forced failure" } });
        }
      }
      return worker.fetch(request, {} as never, {} as never);
    };
    const result = await runProductionSmoke({ endpoint: "https://inner-lens.test/mcp", fetchImpl: brokenFetch });
    const invalidReportStep = result.calls.find((call) => call.operation === "invalid-report-smoke");
    expect(invalidReportStep?.passed).toBe(false);
  });
});

describe("safety boundary — this test file never dials any real network target", () => {
  afterEach(() => {
    // Nothing to restore when the guard below was never installed (most tests in this file never
    // touch globalThis.fetch at all); this only matters for the one test that does.
  });

  it("proves runProductionSmoke never reaches the platform fetch when an explicit fetchImpl is supplied", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (() => {
      throw new Error("SAFETY VIOLATION: the platform fetch must never be reached by this test suite.");
    }) as typeof fetch;
    try {
      const result = await runProductionSmoke({ endpoint: "https://inner-lens.test/mcp", fetchImpl: inProcessFetch });
      expect(result.calls).toHaveLength(7);
      expect(result.calls.every(({ passed }) => passed)).toBe(true);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

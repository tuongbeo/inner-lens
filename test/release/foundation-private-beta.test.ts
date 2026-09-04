import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import expectedTools from "../../conformance/mcp/expected-tools.json";

import {
  assertFoundationReleaseRecord,
  checkFoundationRelease,
  isFoundationReleaseChannelRetired,
  loadFoundationReleaseRecord,
  type FoundationReleaseRecordV1,
} from "../../scripts/check-foundation-release.js";
import { runFoundationSmoke } from "../../scripts/smoke-foundation-release.js";

const COMMIT = "0123456789abcdef0123456789abcdef01234567";
const DIGEST = `sha256:${"a".repeat(64)}`;
const PREVIEW_SMOKE_REF = `transport-smoke:preview:sha256:${"b".repeat(64)}`;
const PRODUCTION_SMOKE_REF = `transport-smoke:production:sha256:${"c".repeat(64)}`;
const CONVERSATION_REF_DIGESTS = {
  liuyao: "d".repeat(64),
  bazi: "e".repeat(64),
  ziwei: "f".repeat(64),
} as const;

function candidateRecord(): FoundationReleaseRecordV1 {
  return {
    schemaVersion: "inner-lens.foundation-release-record.v1",
    releaseVersion: "0.3.0",
    channel: "foundation-private-beta",
    candidateCommit: "pending",
    compatibilityDigest: DIGEST,
    preview: { status: "pending" },
    production: { status: "pending" },
    selectedApp: { status: "pending", results: [] },
  };
}

function previewTransportRecord(): FoundationReleaseRecordV1 {
  return {
    ...candidateRecord(),
    candidateCommit: COMMIT,
    preview: {
      status: "passed",
      versionId: "11111111-1111-4111-8111-111111111111",
      endpoint: "https://preview.example.test",
      verifiedAt: "2026-09-02T10:00:00.000Z",
      transportSmokeEvidenceRef: PREVIEW_SMOKE_REF,
    },
  };
}

function productionRecord(
  overrides: { selectedApp?: FoundationReleaseRecordV1["selectedApp"]["results"] } = {},
): FoundationReleaseRecordV1 {
  return {
    ...previewTransportRecord(),
    production: {
      status: "passed",
      versionId: "11111111-1111-4111-8111-111111111111",
      endpoint: "https://inner.lens.io.vn/mcp",
      promotedAt: "2026-09-02T11:00:00.000Z",
      rollbackVersionId: "33333333-3333-4333-8333-333333333333",
      verifiedAt: "2026-09-02T11:05:00.000Z",
      transportSmokeEvidenceRef: PRODUCTION_SMOKE_REF,
    },
    selectedApp: {
      status: "passed",
      results: overrides.selectedApp ?? (["liuyao", "bazi", "ziwei"] as const).map((system) => ({
        system,
        conversationEvidenceRef: `chatgpt:new-chat:${system}:sha256:${CONVERSATION_REF_DIGESTS[system]}`,
        toolName: system === "liuyao" ? "calculate_liuyao_chart" : "generate_personal_profile",
        observedResultKind: "limitations-only",
        verifiedAt: "2026-09-02T11:30:00.000Z",
      })),
    },
  };
}

describe("foundation private beta release record", () => {
  it("accepts a candidate with external gates pending", () => {
    expect(() => assertFoundationReleaseRecord(candidateRecord(), "candidate")).not.toThrow();
  });

  it("keeps every external gate pending in the checked-in candidate record", () => {
    const record = loadFoundationReleaseRecord(process.cwd());
    expect(record).toMatchObject({
      releaseVersion: "0.3.0",
      channel: "foundation-private-beta",
      candidateCommit: "pending",
      preview: { status: "pending" },
      production: { status: "pending" },
      selectedApp: { status: "pending", results: [] },
    });
    expect(() => assertFoundationReleaseRecord(record, "candidate")).not.toThrow();
  });

  it("lets the composed checker select candidate, preview, and production records while direct phases stay explicit", async () => {
    const releaseModule = await import("../../scripts/check-foundation-release.js");
    expect(releaseModule).toHaveProperty("resolveFoundationReleasePhase");
    const resolveFoundationReleasePhase = (
      releaseModule as unknown as {
        resolveFoundationReleasePhase: (record: FoundationReleaseRecordV1) => "candidate" | "preview" | "production";
      }
    ).resolveFoundationReleasePhase;

    expect(resolveFoundationReleasePhase(candidateRecord())).toBe("candidate");
    expect(resolveFoundationReleasePhase(previewTransportRecord())).toBe("preview");
    expect(resolveFoundationReleasePhase(productionRecord())).toBe("production");
    expect(() => assertFoundationReleaseRecord(previewTransportRecord(), "candidate")).toThrow();

    const pkg = JSON.parse(readFileSync("package.json", "utf8")) as { scripts: Record<string, string> };
    expect(pkg.scripts["check:foundation-release"])
      .toBe("tsx scripts/check-foundation-release.ts --phase current");
  });

  it("exposes the Git-connected production deploy and retains explicit version promotion", () => {
    const pkg = JSON.parse(readFileSync("package.json", "utf8")) as { scripts: Record<string, string> };
    expect(pkg.scripts.deploy).toBe("wrangler deploy");
    expect(pkg.scripts["promote:foundation"]).toBe("wrangler versions deploy");
  });

  it("requires three real selected-App results before production acceptance", () => {
    expect(() => assertFoundationReleaseRecord(productionRecord({ selectedApp: [] }), "production"))
      .toThrow(/liuyao.*bazi.*ziwei/i);
  });

  it("rejects a duplicate selected-App result instead of treating it as a fourth proof", () => {
    const record = productionRecord();
    record.selectedApp.results.push({ ...record.selectedApp.results[0]! });
    expect(() => assertFoundationReleaseRecord(record, "production"))
      .toThrow(/schema.*3|liuyao.*bazi.*ziwei/i);
  });

  it("accepts preview transport evidence without claiming App acceptance", () => {
    expect(() => assertFoundationReleaseRecord(previewTransportRecord(), "preview")).not.toThrow();
  });

  it("accepts production only after transport and three selected-App results pass", () => {
    expect(() => assertFoundationReleaseRecord(productionRecord(), "production")).not.toThrow();
  });

  it("rejects production evidence for a version other than the accepted preview", () => {
    const record = productionRecord();
    record.production.versionId = "22222222-2222-4222-8222-222222222222";
    expect(() => assertFoundationReleaseRecord(record, "production"))
      .toThrow(/production.*version.*accepted preview/i);
  });

  it("rejects the production version as its own rollback target", () => {
    const record = productionRecord();
    record.production.rollbackVersionId = record.production.versionId;
    expect(() => assertFoundationReleaseRecord(record, "production"))
      .toThrow(/rollback.*different.*production/i);
  });

  it.each([
    ["preview URL", "https://preview.example.test/mcp"],
    ["third-party URL", "https://third-party.example.test/mcp"],
  ])("rejects a %s as production transport evidence", (_label, endpoint) => {
    const record = productionRecord();
    record.production.endpoint = endpoint;
    expect(() => assertFoundationReleaseRecord(record, "production"))
      .toThrow(/production.*https:\/\/inner\.lens\.io\.vn\/mcp/i);
  });

  it("rejects transcript bodies and personal data", () => {
    const prohibitedFields = [
      "transcriptBody",
      "prompt",
      "response",
      "name",
      "birthDate",
      "question",
      "toolArguments",
      "credentials",
      "token",
      "privateEvidencePath",
    ];
    for (const field of prohibitedFields) {
      const record = { ...candidateRecord(), [field]: "must-not-be-committed" };
      expect(
        () => assertFoundationReleaseRecord(record as FoundationReleaseRecordV1, "candidate"),
        field,
      ).toThrow(/metadata only/i);
    }
  });

  it("rejects a private filesystem path used as selected-App evidence", () => {
    const record = productionRecord();
    record.selectedApp.results[0]!.conversationEvidenceRef = "/Users/example/private/transcript.json";
    expect(() => assertFoundationReleaseRecord(record, "production")).toThrow(/metadata only/i);
  });

  it.each([
    ["transcript text", "Transcript body: the user said hello"],
    ["birth data and casting question", "birthDate=1998-08-05;question=Will this happen?"],
    ["private path", "/Users/example/private/transcript.json"],
    ["private conversation URL", "https://chatgpt.com/c/private-conversation"],
    ["credential-like content", "sk-proj-abcdefghijklmnopqrstuvwx"],
  ])("rejects %s embedded in an allowed selected-App reference", (_label, reference) => {
    const record = productionRecord();
    record.selectedApp.results[0]!.conversationEvidenceRef = reference;
    expect(() => assertFoundationReleaseRecord(record, "production")).toThrow(/metadata only.*opaque/i);
  });

  it("rejects non-opaque preview and production transport evidence references", () => {
    const preview = previewTransportRecord();
    preview.preview.transportSmokeEvidenceRef = "Full response body from preview transport";
    expect(() => assertFoundationReleaseRecord(preview, "preview")).toThrow(/metadata only.*opaque/i);

    const production = productionRecord();
    production.production.transportSmokeEvidenceRef = "https://private.example/evidence/transcript";
    expect(() => assertFoundationReleaseRecord(production, "production")).toThrow(/metadata only.*opaque/i);
  });

  it("rejects transcript-like material hidden in the preview endpoint URL", () => {
    const record = previewTransportRecord();
    record.preview.endpoint = "https://preview.example.test/mcp?transcript=birth-1998-08-05";
    expect(() => assertFoundationReleaseRecord(record, "preview"))
      .toThrow(/metadata only.*preview endpoint/i);
  });

  it("rejects a malformed selected-App results shape through the public assertion", () => {
    const record = candidateRecord() as unknown as Record<string, unknown>;
    (record.selectedApp as Record<string, unknown>).results = "";
    expect(() => assertFoundationReleaseRecord(record as unknown as FoundationReleaseRecordV1, "candidate"))
      .toThrow(/schema.*results.*array/i);
  });
});

/**
 * Task 1 review fix round 1, finding 3: the checked-in `foundation-private-beta-0.3.0` release
 * record is pinned (by literal schema `const`s) to a channel the live compatibility manifest has
 * since moved past (`full-interpretation`). `checkFoundationRelease`'s `--phase current` path
 * treats that mismatch as the record being *retired* -- it returns the record without asserting
 * its local version/plugin/compatibility pins at all, rather than failing on a stale comparison
 * against a channel that is no longer current. This must trigger ONLY on that specific mismatch:
 * a matching channel must still run full, real validation, and an explicit `--phase
 * candidate|preview|production` invocation (auditing the record's own historical evidence
 * directly) must never be short-circuited by it, even when the live channel has moved on.
 */
describe("foundation release channel retirement", () => {
  const temporaryDirectories: string[] = [];

  afterEach(() => {
    for (const directory of temporaryDirectories.splice(0)) {
      rmSync(directory, { force: true, recursive: true });
    }
  });

  function compatibilityFixture(channel: string): string {
    const rootDir = mkdtempSync(join(tmpdir(), "inner-lens-foundation-retirement-"));
    temporaryDirectories.push(rootDir);
    mkdirSync(join(rootDir, "compatibility"), { recursive: true });
    writeFileSync(
      join(rootDir, "compatibility", "inner-lens-compatibility.yaml"),
      `releasePolicy:\n  channel: ${channel}\n`,
      "utf8",
    );
    return rootDir;
  }

  it("is not retired when the live compatibility channel matches the record's own channel", () => {
    const rootDir = compatibilityFixture("foundation-private-beta");
    expect(isFoundationReleaseChannelRetired(rootDir, candidateRecord())).toBe(false);
  });

  it("is retired only when the live compatibility channel differs from the record's own channel", () => {
    const rootDir = compatibilityFixture("full-interpretation");
    expect(isFoundationReleaseChannelRetired(rootDir, candidateRecord())).toBe(true);
  });

  it("--phase current short-circuits (skips local pin validation) against the real repository, which is retired", () => {
    // The real checked-in state: the live channel (full-interpretation, as of Task 1 of the
    // integration-release plan) already differs from the checked-in record's own channel
    // (foundation-private-beta), and package.json's version (1.0.0) would fail
    // assertLocalReleasePins if that check ran. Confirms `current` recognizes the retirement and
    // does not fail on that stale comparison.
    expect(() => checkFoundationRelease(process.cwd(), "current")).not.toThrow();
  });

  it("still validates --phase candidate|preview|production in full against the real repository, unaffected by channel retirement", () => {
    // Same real repository state as above, but an explicit phase must never be short-circuited by
    // channel retirement -- it must reach assertLocalReleasePins and fail on the genuine
    // version-pin mismatch (package.json is 1.0.0; the checked-in record still says 0.3.0).
    expect(() => checkFoundationRelease(process.cwd(), "candidate")).toThrow(
      /version is not pinned across package, Plugin, and compatibility/i,
    );
  });
});

describe("foundation transport smoke", () => {
  type SmokeFault = "stale-server" | "mismatched-id" | "malformed-jsonrpc" | "incomplete-tools" | "tool-error"
    | "method-capability-drift" | "temporal-capability-drift" | "validator-boundary-drift";
  type SmokeSystem = "liuyao" | "bazi" | "ziwei";

  function createSmokeFetch(fault?: SmokeFault) {
    const responseMarker = "response-body-must-not-be-retained";
    const requests: Array<{
      headers: Headers;
      method?: string;
      id?: string;
      toolName?: string;
      arguments?: Record<string, unknown>;
    }> = [];
    const canonicalResults: Partial<Record<SmokeSystem, Record<string, unknown>>> = {};
    const reportScaffolds: Partial<Record<SmokeSystem, Record<string, unknown>>> = {};
    const fetchImpl = async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/health")) {
        return Response.json({ status: "ok", service: "inner-lens", persistence: "none", marker: responseMarker });
      }
      const request = JSON.parse(String(init?.body)) as {
        id?: string;
        method: string;
        params?: { name?: string; arguments?: Record<string, unknown> };
      };
      requests.push({
        headers: new Headers(init?.headers),
        method: request.method,
        ...(request.id === undefined ? {} : { id: request.id }),
        ...(request.params?.name === undefined ? {} : { toolName: request.params.name }),
        ...(request.params?.arguments === undefined ? {} : { arguments: request.params.arguments }),
      });
      if (request.method === "notifications/initialized") {
        return new Response(null, { status: 202 });
      }
      if (request.method === "initialize") {
        return Response.json({
          jsonrpc: "2.0",
          id: request.id,
          result: {
            protocolVersion: "2025-06-18",
            serverInfo: { name: "inner-lens", version: fault === "stale-server" ? "0.2.1" : "0.3.0" },
            marker: responseMarker,
          },
        });
      }
      if (request.method === "tools/list") {
        return Response.json({
          jsonrpc: fault === "malformed-jsonrpc" ? "1.0" : "2.0",
          id: fault === "mismatched-id" ? "wrong-id" : request.id,
          result: {
            tools: (fault === "incomplete-tools"
              ? ["calculate_liuyao_chart", "generate_personal_profile"]
              : expectedTools).map((name) => ({ name })),
            marker: responseMarker,
          },
        });
      }
      const toolName = request.params?.name;
      const args = request.params?.arguments ?? {};
      const system = (toolName === "calculate_liuyao_chart"
        ? "liuyao"
        : args.system ?? (args.canonicalResult as Record<string, unknown> | undefined)?.system) as SmokeSystem;
      if (toolName === "prepare_interpretation") {
        const calculationDigest = `calculation-${system}`;
        const reportScaffold = {
          schemaVersion: "inner-lens.interpretation-report.v2",
          calculationDigest,
          calculationSchemaVersion: canonicalResults[system]!.schemaVersion,
          system,
          schoolProfileIds: [(args.readingContract as Record<string, unknown>).schoolProfileId],
          inputConfidence: "D",
          readingContract: args.readingContract,
          structuralDiagnosis: [],
          domainAnalysis: [],
          timeline: [],
          scenarios: [],
          recommendations: [],
          limitations: [`All ${system} interpretation methods are unavailable.`],
        };
        reportScaffolds[system] = reportScaffold;
        return Response.json({
          jsonrpc: "2.0",
          id: request.id,
          result: {
            content: [{ type: "text", text: responseMarker }],
            structuredContent: {
              schemaVersion: "omds.interpretation-context.v1",
              system,
              calculationDigest,
              preparedContextDigest: `prepared-${system}`,
              methodPlan: [{
                methodCardId: `${system}.method.fixture.v1`,
                status: fault === "method-capability-drift" && system === "bazi" ? "active" : "unavailable",
              }],
              temporalAvailability: {
                natal: { available: true, reason: null },
                "long-cycle": { available: false, reason: "Unavailable." },
                annual: fault === "temporal-capability-drift" && system === "ziwei"
                  ? { available: true, reason: null }
                  : { available: false, reason: "Unavailable." },
                monthly: { available: false, reason: "Unavailable." },
                daily: { available: false, reason: "Unavailable." },
                "casting-moment": { available: false, reason: "Unavailable." },
              },
              reportScaffold,
            },
            marker: responseMarker,
          },
        });
      }
      if (toolName === "validate_interpretation_report") {
        const validatedReport = fault === "validator-boundary-drift" && system === "liuyao"
          ? { ...args.report as Record<string, unknown>, domainAnalysis: [{ claimId: "unexpected-material-claim" }] }
          : args.report;
        return Response.json({
          jsonrpc: "2.0",
          id: request.id,
          result: {
            content: [{ type: "text", text: responseMarker }],
            structuredContent: {
              schemaVersion: "omds.interpretation-validation.v1",
              calculationDigest: `calculation-${system}`,
              valid: true,
              attempt: 1,
              errors: [],
              validatedReport,
              nextAction: "render-validated",
            },
            marker: responseMarker,
          },
        });
      }
      const canonicalResult = {
        system,
        schemaVersion: system === "liuyao"
          ? "omds.liuyao-reading.v1"
          : `omds.${system}-profile.v1`,
        fixture: `${system}-canonical-result`,
      };
      canonicalResults[system] = canonicalResult;
      return Response.json({
        jsonrpc: "2.0",
        id: request.id,
        result: {
          content: [{ type: "text", text: responseMarker }],
          structuredContent: { system, canonicalResult },
          ...(fault === "tool-error" && system === "bazi" ? { isError: true } : {}),
          marker: responseMarker,
        },
      });
    };
    return { fetchImpl, requests, responseMarker, canonicalResults, reportScaffolds };
  }

  it("performs a negotiated MCP sequence and retains only body-free call metadata", async () => {
    const { fetchImpl, requests, responseMarker, canonicalResults, reportScaffolds } = createSmokeFetch();

    const result = await runFoundationSmoke({
      endpoint: "https://preview.example.test",
      fetchImpl,
    });

    expect(result.calls.map(({ id }) => id)).toEqual([
      "health",
      "initialize",
      "initialized",
      "tools-list",
      "liuyao",
      "liuyao-prepare",
      "liuyao-validate",
      "bazi",
      "bazi-prepare",
      "bazi-validate",
      "ziwei",
      "ziwei-prepare",
      "ziwei-validate",
    ]);
    expect(result.calls.every(({ passed }) => passed)).toBe(true);
    expect(JSON.stringify(result)).not.toContain(responseMarker);
    expect(requests.map(({ method }) => method)).toEqual([
      "initialize",
      "notifications/initialized",
      "tools/list",
      "tools/call",
      "tools/call",
      "tools/call",
      "tools/call",
      "tools/call",
      "tools/call",
      "tools/call",
      "tools/call",
      "tools/call",
    ]);
    expect(requests[1]).not.toHaveProperty("id");
    expect(requests.every(({ headers }) => headers.get("mcp-protocol-version") === "2025-06-18"))
      .toBe(true);
    const toolRequests = requests.filter(({ method }) => method === "tools/call");
    for (const [index, system] of (["liuyao", "bazi", "ziwei"] as const).entries()) {
      const [calculation, preparation, validation] = toolRequests.slice(index * 3, index * 3 + 3);
      expect(calculation?.toolName).toBe(system === "liuyao"
        ? "calculate_liuyao_chart"
        : "generate_personal_profile");
      expect(preparation).toMatchObject({
        toolName: "prepare_interpretation",
        arguments: { system, canonicalResult: canonicalResults[system] },
      });
      expect(preparation?.arguments).not.toHaveProperty("structuredContent");
      expect(validation).toMatchObject({
        toolName: "validate_interpretation_report",
        arguments: {
          canonicalResult: canonicalResults[system],
          preparedContextDigest: `prepared-${system}`,
          report: reportScaffolds[system],
          attempt: 1,
        },
      });
    }
  });

  it.each([
    ["stale-server", "initialize"],
    ["mismatched-id", "tools-list"],
    ["malformed-jsonrpc", "tools-list"],
    ["incomplete-tools", "tools-list"],
    ["tool-error", "bazi"],
  ] as const)("rejects %s MCP evidence", async (fault, failedCall) => {
    const result = await runFoundationSmoke({
      endpoint: "https://preview.example.test",
      fetchImpl: createSmokeFetch(fault).fetchImpl,
    });
    expect(result.calls.find(({ id }) => id === failedCall)?.passed).toBe(false);
  });

  it("rejects preparation when any production method capability becomes active", async () => {
    const result = await runFoundationSmoke({
      endpoint: "https://preview.example.test",
      fetchImpl: createSmokeFetch("method-capability-drift").fetchImpl,
    });
    expect(result.calls.find(({ id }) => id === "bazi-prepare")?.passed).toBe(false);
  });

  it("rejects preparation when any system-specific temporal capability becomes available", async () => {
    const result = await runFoundationSmoke({
      endpoint: "https://preview.example.test",
      fetchImpl: createSmokeFetch("temporal-capability-drift").fetchImpl,
    });
    expect(result.calls.find(({ id }) => id === "ziwei-prepare")?.passed).toBe(false);
  });

  it("rejects validator success that crosses the limitations-only report boundary", async () => {
    const result = await runFoundationSmoke({
      endpoint: "https://preview.example.test",
      fetchImpl: createSmokeFetch("validator-boundary-drift").fetchImpl,
    });
    expect(result.calls.find(({ id }) => id === "liuyao-validate")?.passed).toBe(false);
  });

  it("bounds a never-resolving request and applies an abort signal to every external call", async () => {
    vi.useFakeTimers();
    try {
      const fixture = createSmokeFetch();
      const observedSignals: Array<AbortSignal | null | undefined> = [];
      const fetchImpl = (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
        observedSignals.push(init?.signal);
        if (String(input).endsWith("/health")) return new Promise<Response>(() => {});
        return fixture.fetchImpl(input, init);
      };
      let settled = false;
      const smoke = runFoundationSmoke({
        endpoint: "https://preview.example.test",
        fetchImpl,
      }).then((result) => {
        settled = true;
        return result;
      });

      await vi.advanceTimersByTimeAsync(10_000);

      expect(settled).toBe(true);
      const result = await smoke;
      expect(result.calls.find(({ id }) => id === "health")).toEqual({ id: "health", status: 0, passed: false });
      expect(observedSignals).toHaveLength(13);
      expect(observedSignals.every((signal) => signal instanceof AbortSignal)).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});

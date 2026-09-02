import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import expectedTools from "../../conformance/mcp/expected-tools.json";

import {
  assertFoundationReleaseRecord,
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
      versionId: "22222222-2222-4222-8222-222222222222",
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

describe("foundation transport smoke", () => {
  type SmokeFault = "stale-server" | "mismatched-id" | "malformed-jsonrpc" | "incomplete-tools" | "tool-error";

  function createSmokeFetch(fault?: SmokeFault) {
    const responseMarker = "response-body-must-not-be-retained";
    const requests: Array<{ headers: Headers; method?: string; id?: string }> = [];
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
      const system = request.params?.name === "calculate_liuyao_chart"
        ? "liuyao"
        : request.params?.arguments?.system;
      return Response.json({
        jsonrpc: "2.0",
        id: request.id,
        result: {
          content: [{ type: "text", text: responseMarker }],
          structuredContent: { system },
          ...(fault === "tool-error" && system === "bazi" ? { isError: true } : {}),
          marker: responseMarker,
        },
      });
    };
    return { fetchImpl, requests, responseMarker };
  }

  it("performs a negotiated MCP sequence and retains only body-free call metadata", async () => {
    const { fetchImpl, requests, responseMarker } = createSmokeFetch();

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
      "bazi",
      "ziwei",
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
    ]);
    expect(requests[1]).not.toHaveProperty("id");
    expect(requests.every(({ headers }) => headers.get("mcp-protocol-version") === "2025-06-18"))
      .toBe(true);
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
});

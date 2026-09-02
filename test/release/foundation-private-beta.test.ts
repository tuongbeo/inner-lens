import { describe, expect, it, vi } from "vitest";

import {
  assertFoundationReleaseRecord,
  loadFoundationReleaseRecord,
  type FoundationReleaseRecordV1,
} from "../../scripts/check-foundation-release.js";
import { runFoundationSmoke } from "../../scripts/smoke-foundation-release.js";

const COMMIT = "0123456789abcdef0123456789abcdef01234567";
const DIGEST = `sha256:${"a".repeat(64)}`;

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
      versionId: "preview-version-0.3.0",
      endpoint: "https://preview.example.test",
      verifiedAt: "2026-09-02T10:00:00.000Z",
      transportSmokeEvidenceRef: "ci:preview-smoke:0.3.0",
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
      versionId: "production-version-0.3.0",
      endpoint: "https://inner.lens.io.vn",
      promotedAt: "2026-09-02T11:00:00.000Z",
      rollbackVersionId: "production-version-0.2.1",
      verifiedAt: "2026-09-02T11:05:00.000Z",
      transportSmokeEvidenceRef: "ci:production-smoke:0.3.0",
    },
    selectedApp: {
      status: "passed",
      results: overrides.selectedApp ?? (["liuyao", "bazi", "ziwei"] as const).map((system) => ({
        system,
        conversationEvidenceRef: `chatgpt:new-chat:${system}:2026-09-02`,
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

  it("requires three real selected-App results before production acceptance", () => {
    expect(() => assertFoundationReleaseRecord(productionRecord({ selectedApp: [] }), "production"))
      .toThrow(/liuyao.*bazi.*ziwei/i);
  });

  it("rejects a duplicate selected-App result instead of treating it as a fourth proof", () => {
    const record = productionRecord();
    record.selectedApp.results.push({ ...record.selectedApp.results[0]! });
    expect(() => assertFoundationReleaseRecord(record, "production"))
      .toThrow(/liuyao.*bazi.*ziwei/i);
  });

  it("accepts preview transport evidence without claiming App acceptance", () => {
    expect(() => assertFoundationReleaseRecord(previewTransportRecord(), "preview")).not.toThrow();
  });

  it("accepts production only after transport and three selected-App results pass", () => {
    expect(() => assertFoundationReleaseRecord(productionRecord(), "production")).not.toThrow();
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
});

describe("foundation transport smoke", () => {
  it("calls health, initialize, tools/list, and all three calculators without retaining bodies", async () => {
    const responseMarker = "response-body-must-not-be-retained";
    const fetchImpl = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/health")) {
        return Response.json({ status: "ok", marker: responseMarker });
      }
      const request = JSON.parse(String(init?.body)) as {
        id: string;
        method: string;
        params?: { name?: string; arguments?: Record<string, unknown> };
      };
      if (request.method === "initialize") {
        return Response.json({ jsonrpc: "2.0", id: request.id, result: { serverInfo: { name: "inner-lens" }, marker: responseMarker } });
      }
      if (request.method === "tools/list") {
        return Response.json({
          jsonrpc: "2.0",
          id: request.id,
          result: { tools: ["calculate_liuyao_chart", "generate_personal_profile"].map((name) => ({ name })), marker: responseMarker },
        });
      }
      const system = request.params?.name === "calculate_liuyao_chart"
        ? "liuyao"
        : request.params?.arguments?.system;
      return Response.json({
        jsonrpc: "2.0",
        id: request.id,
        result: { structuredContent: { system }, marker: responseMarker },
      });
    });

    const result = await runFoundationSmoke({
      endpoint: "https://preview.example.test",
      fetchImpl,
    });

    expect(result.calls.map(({ id }) => id)).toEqual([
      "health",
      "initialize",
      "tools-list",
      "liuyao",
      "bazi",
      "ziwei",
    ]);
    expect(result.calls.every(({ passed }) => passed)).toBe(true);
    expect(JSON.stringify(result)).not.toContain(responseMarker);
    expect(fetchImpl).toHaveBeenCalledTimes(6);
  });
});

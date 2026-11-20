import { describe, expect, it } from "vitest";

import worker from "../src/index.js";

type ToolResult = {
  content: Array<{ type: string; text: string }>;
  isError?: boolean;
  structuredContent?: unknown;
};

let requestId = 100;

async function callTool(name: string, args: Record<string, unknown>): Promise<ToolResult> {
  const response = await worker.fetch(new Request("https://inner-lens.test/mcp", {
    method: "POST",
    headers: {
      accept: "application/json, text/event-stream",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: requestId++,
      method: "tools/call",
      params: { name, arguments: args },
    }),
  }), {} as never, {} as never);

  expect(response.status).toBe(200);
  const payload = JSON.parse((await response.text()).replace("event: message\ndata: ", ""));
  expect(payload.error).toBeUndefined();
  return payload.result as ToolResult;
}

function parseText(result: ToolResult): Record<string, any> {
  expect(result.isError).toBeUndefined();
  expect(result.content[0]?.type).toBe("text");
  return JSON.parse(result.content[0].text) as Record<string, any>;
}

function assertCanonicalProjection(result: ToolResult, system: "bazi" | "ziwei" | "liuyao") {
  const enriched = result.structuredContent as Record<string, any>;
  const canonicalResult = enriched.canonicalResult as Record<string, any>;

  expect(canonicalResult).toMatchObject({ system });
  expect(canonicalResult).not.toHaveProperty("overview");
  expect(canonicalResult).not.toHaveProperty("viewModel");
  expect(canonicalResult).not.toHaveProperty("interpretationPolicy");
  expect(canonicalResult).not.toHaveProperty("inputConfidence");
  expect(enriched).not.toEqual(canonicalResult);
  return canonicalResult;
}

describe("three-system MCP journeys", () => {
  it("calculates a confirmed Bazi profile and returns interpretation guardrails", async () => {
    const confirmation = await callTool("confirm_birth_details", {
      system: "bazi", subjectName: "An", birthDate: "1991-02-01", birthTime: "19:45",
      timezone: "Asia/Ho_Chi_Minh", place: "Ho Chi Minh City", gender: "M",
    });
    const confirmationToken = (confirmation.structuredContent as { confirmationToken: string }).confirmationToken;
    // "Ho Chi Minh City" now resolves against the bundled place table, so confirm_birth_details'
    // token is bound to the resolved longitude; the calculation call must relay it verbatim (per
    // conversation-policy's resolvedFields-relay rule) for the token to validate.
    const { longitude } = (confirmation.structuredContent as { resolvedFields: { longitude?: number } }).resolvedFields;

    const result = await callTool("generate_personal_profile", {
      system: "bazi", subjectName: "An", birthDate: "1991-02-01", birthTime: "19:45",
      timezone: "Asia/Ho_Chi_Minh", place: "Ho Chi Minh City", gender: "M", longitude, confirmationToken,
    });
    const profile = parseText(result);

    expect(profile).toMatchObject({
      system: "bazi",
      schemaVersion: "omds.bazi-profile.v1",
      display: { input: { subjectName: "An", localDateTime: "1991-02-01 19:45" } },
      interpretationPolicy: { contextScope: "current-conversation-only" },
    });
    expect(profile).not.toHaveProperty("rawProfile");
    expect(Object.keys(profile.display.fourPillars)).toEqual(["year", "month", "day", "hour"]);
    expect(profile.overview.requiredDomains).toEqual(["character", "career", "wealth", "relationship", "wellbeing"]);
    expect(result.structuredContent).toEqual(profile);
    expect(assertCanonicalProjection(result, "bazi").schemaVersion).toBe("omds.bazi-profile.v1");
    // "Ho Chi Minh City" resolves a longitude, and no timeBasis was supplied, so this call now
    // runs under the apparent-solar default (Decision 1 of the 2026-08-30 apparent-solar-default spec).
    expect(profile.assumptions).toContain("Time basis apparent-solar was applied with the confirmed IANA timezone.");
  });

  it("calculates Ziwei, then exports the exact returned profile as accessible SVG and text", async () => {
    const confirmation = await callTool("confirm_birth_details", {
      system: "ziwei", subjectName: "Bình", birthDate: "1991-02-01", birthTime: "19:45",
      timezone: "Asia/Ho_Chi_Minh", place: "Ho Chi Minh City", gender: "M",
    });
    const confirmationToken = (confirmation.structuredContent as { confirmationToken: string }).confirmationToken;
    // "Ho Chi Minh City" now resolves against the bundled place table, so confirm_birth_details'
    // token is bound to the resolved longitude; the calculation call must relay it verbatim (per
    // conversation-policy's resolvedFields-relay rule) for the token to validate.
    const { longitude } = (confirmation.structuredContent as { resolvedFields: { longitude?: number } }).resolvedFields;

    const calculation = await callTool("generate_personal_profile", {
      system: "ziwei", subjectName: "Bình", birthDate: "1991-02-01", birthTime: "19:45",
      timezone: "Asia/Ho_Chi_Minh", place: "Ho Chi Minh City", gender: "M", longitude, confirmationToken,
    });
    const profile = parseText(calculation);

    expect(profile.system).toBe("ziwei");
    expect(profile.schemaVersion).toBe("omds.ziwei-profile.v1");
    expect(profile.canonicalResult.palaces).toHaveLength(12);
    expect(profile).not.toHaveProperty("rawProfile");
    expect(profile.overview.requiredDomains).toHaveLength(5);
    expect(assertCanonicalProjection(calculation, "ziwei").schemaVersion).toBe("omds.ziwei-profile.v1");
    // Same default as above — "Ho Chi Minh City" resolves a longitude and no timeBasis was supplied.
    expect(profile.assumptions).toContain("Time basis apparent-solar was applied with the confirmed IANA timezone.");

    const chartResult = await callTool("export_ziwei_chart", { rawProfile: profile });
    expect(chartResult.isError).toBeUndefined();
    const chart = chartResult.structuredContent as Record<string, any>;
    expect(chart.viewModel.palaces).toHaveLength(12);
    expect(chart.svg).toContain('<svg xmlns="http://www.w3.org/2000/svg"');
    expect(chart.svg).toContain("role=\"img\"");
    expect(chart.plainText).toContain("Bình");
    expect(chartResult.content[0].text).toBe(chart.svg);
    expect(chartResult.content[1].text).toBe(chart.plainText);
  });

  it("calculates a confirmed manual Liuyao cast and preserves line order", async () => {
    const lines = [7, 8, 9, 6, 7, 8];
    const result = await callTool("calculate_liuyao_chart", {
      lines,
      question: "Tôi nên cân nhắc điều gì trước quyết định này?",
      subjectName: "Chi",
      confirmedQuestion: true,
    });
    const chart = parseText(result);

    expect(chart).toMatchObject({
      system: "liuyao",
      schemaVersion: "omds.liuyao-reading.v1",
      lineOrder: "bottom-to-top",
      context: { subjectName: "Chi" },
      interpretationPolicy: { contextScope: "current-conversation-only" },
    });
    expect(chart).not.toHaveProperty("rawProfile");
    expect(chart.lines.map((line: { value: number }) => line.value)).toEqual(lines);
    expect(chart.lines).toHaveLength(6);
    expect(chart.changed).not.toBeNull();
    expect(chart.overview.requiredDomains).toEqual(["world-response", "changing-lines", "hexagram-transformation", "application-line"]);
    expect(result.structuredContent).toEqual(chart);
    const canonicalResult = assertCanonicalProjection(result, "liuyao");
    expect(canonicalResult.lines.map((line: { value: number }) => line.value)).toEqual(lines);
  });

  it.each([
    ["Liuyao", "calculate_liuyao_chart", {
      lines: [7, 7, 7, 7, 7, 7], question: "Một câu hỏi", confirmedQuestion: false,
    }, "Clarify the Liuyao subject"],
  ])("rejects an unconfirmed %s journey", async (_system, tool, args, message) => {
    const result = await callTool(tool, args);
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain(message);
  });

  it("rejects a Bazi/Ziwei profile call with a missing confirmationToken", async () => {
    // An empty string fails the tool's own required-field schema before reaching the confirmation
    // check itself, so this uses an unmistakably invalid (never obtained from confirm_birth_details)
    // token to exercise the actual "Confirmation invalid" rejection through the full MCP transport.
    const result = await callTool("generate_personal_profile", {
      system: "bazi", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh", gender: "M",
      confirmationToken: "not-a-real-confirmation-token",
    });
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("Confirmation invalid");
  });
});

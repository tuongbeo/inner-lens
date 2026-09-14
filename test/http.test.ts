import { describe, expect, it } from "vitest";

import expectedTools from "../conformance/mcp/expected-tools.json";
import worker from "../src/index.js";
import { encodeConfirmationToken, type BirthConfirmationPayload } from "../src/time/confirmation-token.js";
import { SERVICE_VERSION } from "../src/version.js";

const fetchWorker = (request: Request) => worker.fetch(request, {} as never, {} as never);

type McpToolResult = {
  content: Array<{ type: string; text: string }>;
  isError?: boolean;
  structuredContent?: unknown;
};

async function callMcpTool(id: number, name: string, args: Record<string, unknown>): Promise<McpToolResult> {
  const response = await fetchWorker(new Request("https://inner-lens.test/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id, method: "tools/call", params: { name, arguments: args } }),
  }));
  expect(response.status).toBe(200);
  const body = await response.text();
  return (JSON.parse(body.replace("event: message\ndata: ", "")) as { result: McpToolResult }).result;
}

async function confirmedProfileArgs(id: number, args: Record<string, unknown>): Promise<Record<string, unknown>> {
  const { confirmationToken: _dropped, ...confirmArgs } = args as Record<string, unknown> & { confirmationToken?: unknown };
  const confirmation = await callMcpTool(id, "confirm_birth_details", confirmArgs);
  const { confirmationToken, resolvedFields } = confirmation.structuredContent as {
    confirmationToken: string;
    resolvedFields: { timezone?: string; longitude?: number };
  };
  // confirm_birth_details may resolve timezone/longitude from a Vietnamese `place` even when a
  // timezone was already supplied (e.g. "Hà Nội" also resolves a longitude); the confirmationToken
  // is bound to those resolved values, so they must be threaded into the confirmed call too.
  return { ...args, timezone: resolvedFields.timezone, longitude: resolvedFields.longitude, confirmationToken };
}

async function confirmedCastingArgs(id: number, args: Record<string, unknown>): Promise<Record<string, unknown>> {
  const { question: _q, subjectName: _s, confirmedQuestion: _c, confirmationToken: _dropped, ...confirmArgs } = args as Record<string, unknown>;
  const confirmation = await callMcpTool(id, "confirm_casting_details", confirmArgs);
  const { confirmationToken, resolvedFields } = confirmation.structuredContent as {
    confirmationToken: string;
    resolvedFields: { timezone?: string; longitude?: number };
  };
  return { ...args, timezone: resolvedFields.timezone, longitude: resolvedFields.longitude, confirmationToken };
}

function parseCanonicalToolContent(result: McpToolResult): Record<string, any> {
  expect(result.isError).toBeUndefined();
  const parsed = JSON.parse(result.content[0]!.text) as Record<string, any>;
  expect(parsed).not.toHaveProperty("rawProfile");
  return parsed;
}

describe("HTTP worker", () => {
  it("serves the OpenAI Apps domain verification challenge as plaintext", async () => {
    const response = await fetchWorker(new Request("https://inner-lens.test/.well-known/openai-apps-challenge"));
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(await response.text()).toBe("8QeiMVV_w3-pdDJgSCFSVJYwdBPCtv33gFrXEMRB0sQ");
  });

  it("ignores query parameters on the OpenAI Apps challenge path", async () => {
    const response = await fetchWorker(new Request("https://inner-lens.test/.well-known/openai-apps-challenge?test=1"));
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("8QeiMVV_w3-pdDJgSCFSVJYwdBPCtv33gFrXEMRB0sQ");
  });

  it("serves health, preflight, and not-found responses", async () => {
    const health = await fetchWorker(new Request("https://inner-lens.test/health"));
    expect(health.status).toBe(200);
    expect(await health.json()).toEqual({ status: "ok", service: "inner-lens", persistence: "none" });
    expect(health.headers.get("access-control-allow-origin")).toBe("*");

    const preflight = await fetchWorker(new Request("https://inner-lens.test/mcp", { method: "OPTIONS" }));
    expect(preflight.status).toBe(204);

    const missing = await fetchWorker(new Request("https://inner-lens.test/missing"));
    expect(missing.status).toBe(404);
  });

  it("initializes the stateless MCP endpoint and advertises the service version", async () => {
    const response = await fetchWorker(new Request("https://inner-lens.test/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } } }),
    }));
    expect(response.status).toBe(200);
    const body = await response.text();
    expect(body).toContain('"name":"inner-lens"');
    expect(body).toContain(`"version":"${SERVICE_VERSION}"`);
    expect(body).toContain("SUBJECT AND CONTEXT ISOLATION");
    expect(body).toContain("Never use saved memory, prior chats, project history");
    expect(body).toContain("civil-vs-apparent-solar choice");
    expect(body).toContain("do not silently choose a Zi-hour convention");
  });

  it("calls the Liuyao tool through the MCP transport", async () => {
    const response = await fetchWorker(new Request("https://inner-lens.test/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "calculate_liuyao_chart", arguments: { lines: [7, 7, 7, 7, 7, 7], question: "How should I approach this decision?", confirmedQuestion: true } } }),
    }));
    expect(response.status).toBe(200);
    const body = JSON.parse((await response.text()).replace("event: message\ndata: ", "")) as { result: McpToolResult };
    const chart = parseCanonicalToolContent(body.result);
    expect(chart.primary).toMatchObject({ kingWenNumber: 1, id: "liuyao.hexagram.01" });
    expect(chart.display.primary).toMatchObject({ kingWenNumber: 1, name: "Heaven" });
    expect(body.result.structuredContent).toEqual(chart);
  });

  it("routes a valid lunar-only date through the profile tool before calendar-specific conversion", async () => {
    const args = await confirmedProfileArgs(1005, {
      system: "bazi", calendar: "lunar", birthDate: "2023-02-30", birthTime: "12:34:56",
      timezone: "Asia/Ho_Chi_Minh", gender: "M",
    });
    const profile = parseCanonicalToolContent(await callMcpTool(5, "generate_personal_profile", args));
    expect(profile).toMatchObject({
      system: "bazi",
      schemaVersion: "omds.bazi-profile.v1",
      display: { input: { calendar: "lunar", civilGregorianDateTime: "2023-03-21T12:34:56" } },
    });
  });

  it("returns civil and apparent Bazi calculations through MCP", async () => {
    const civil = await callMcpTool(6, "generate_personal_profile", await confirmedProfileArgs(1006, {
      system: "bazi", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai",
      gender: "M",
    }));
    const apparent = await callMcpTool(7, "generate_personal_profile", await confirmedProfileArgs(1007, {
      system: "bazi", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai",
      gender: "M", longitude: 104.0668, timeBasis: "apparent-solar",
    }));

    const civilProfile = parseCanonicalToolContent(civil);
    const apparentProfile = parseCanonicalToolContent(apparent);
    expect(civilProfile).toMatchObject({
      system: "bazi",
      schemaVersion: "omds.bazi-profile.v1",
      display: { input: { timeAudit: { correctedLocalDateTime: "2000-08-01T16:54:00" } } },
    });
    expect(apparentProfile).toMatchObject({
      system: "bazi",
      schemaVersion: "omds.bazi-profile.v1",
      display: { input: { timeAudit: { correctedLocalDateTime: "2000-08-01T15:43:48", changedHourBranch: false } } },
    });
    expect(civil.structuredContent).toEqual(civilProfile);
    expect(apparent.structuredContent).toEqual(apparentProfile);
  });

  it("returns valid lunar and leap-month Bazi calculations through MCP", async () => {
    const lunar = await callMcpTool(8, "generate_personal_profile", await confirmedProfileArgs(1008, {
      system: "bazi", calendar: "lunar", birthDate: "2023-02-30", birthTime: "12:34:56",
      timezone: "Asia/Ho_Chi_Minh", gender: "M",
    }));
    const leapMonth = await callMcpTool(9, "generate_personal_profile", await confirmedProfileArgs(1009, {
      system: "bazi", calendar: "lunar", isLeapMonth: true, birthDate: "2023-02-29", birthTime: "12:34:56",
      timezone: "Asia/Ho_Chi_Minh", gender: "M",
    }));

    expect(parseCanonicalToolContent(lunar)).toMatchObject({
      system: "bazi",
      display: { input: { calendar: "lunar", civilGregorianDateTime: "2023-03-21T12:34:56" } },
    });
    expect(parseCanonicalToolContent(leapMonth)).toMatchObject({
      system: "bazi",
      display: { input: { calendar: "lunar", civilGregorianDateTime: "2023-04-19T12:34:56" } },
    });
  });

  it("returns the corrected Ziwei rollover chart through MCP", async () => {
    const result = await callMcpTool(10, "generate_personal_profile", await confirmedProfileArgs(1010, {
      system: "ziwei", birthDate: "2026-11-03", birthTime: "23:45", timezone: "Asia/Ho_Chi_Minh",
      longitude: 105.8342, timeBasis: "apparent-solar", dayBoundaryConvention: "civil-midnight",
      gender: "F",
    }));

    expect(parseCanonicalToolContent(result)).toMatchObject({
      system: "ziwei",
      schemaVersion: "omds.ziwei-profile.v1",
      display: { input: { chartSolarDate: "2026-11-04", timeIndex: 0, timeAudit: { correctedLocalDateTime: "2026-11-04T00:04:41" } } },
    });
  });

  it("returns a confirmed randomized Liuyao casting audit through MCP", async () => {
    const result = await callMcpTool(11, "cast_liuyao", {
      question: "How should I approach this decision?", confirmedQuestion: true,
      ...(await confirmedCastingArgs(1110, {
        castAtLocal: "2026-11-03T23:45:00", timezone: "Asia/Ho_Chi_Minh", longitude: 105.8342,
        timeBasis: "apparent-solar", dayBoundaryConvention: "zi-hour-start",
      })),
    });

    const chart = parseCanonicalToolContent(result);
    expect(chart).toMatchObject({
      system: "liuyao",
      schemaVersion: "omds.liuyao-reading.v1",
      context: { castAt: "2026-11-04T00:04:41+07:00", timezone: "Asia/Ho_Chi_Minh" },
      viewModel: { castingSummary: expect.stringContaining("2026-11-04 00:04:41") },
    });
    expect(chart.ganzhi).not.toBeNull();
    expect(chart.lines.every((line: { spiritId: unknown }) => typeof line.spiritId === "string")).toBe(true);
    expect(result.structuredContent).toMatchObject({ ...chart, castingMethod: "three-coins:web-crypto" });
  });

  it.each([
    ["invalid timezone", { timezone: "Mars/Olympus", birthDate: "2026-01-01", birthTime: "12:00" }, "unrecognized IANA timezone: Mars/Olympus"],
    ["DST gap", { timezone: "America/New_York", birthDate: "2024-03-10", birthTime: "02:30" }, "local datetime does not exist in timezone"],
    ["ambiguous DST time", { timezone: "America/New_York", birthDate: "2024-11-03", birthTime: "01:30" }, "local datetime is ambiguous in timezone; specify repeatedTimeDisambiguation as earlier or later"],
    ["invalid Gregorian date", { timezone: "Asia/Ho_Chi_Minh", birthDate: "2023-02-30", birthTime: "12:00" }, "local datetime must use YYYY-MM-DDTHH:MM[:SS] without a UTC offset"],
    ["invalid lunar date", { timezone: "Asia/Ho_Chi_Minh", calendar: "lunar", birthDate: "2023-02-31", birthTime: "12:00" }, "only 30 days in lunar year 2023 month 2"],
  ])("returns a deterministic profile error for %s", async (_caseName, birth, expectedError) => {
    // These malformed birth details are rejected by generate_personal_profile's own date/timezone
    // validation, but confirm_birth_details would reject the exact same malformed input before ever
    // issuing a token — so the token is built directly here (matching the payload fields exactly)
    // rather than obtained through a confirm-first transport call.
    const details = birth as { timezone: string; birthDate: string; birthTime: string; calendar?: "gregorian" | "lunar" };
    const payload: BirthConfirmationPayload = {
      kind: "birth", system: "bazi", subjectName: undefined,
      birthDate: details.birthDate, birthTime: details.birthTime,
      calendar: details.calendar ?? "gregorian", isLeapMonth: false, gender: "M", timezone: details.timezone,
      longitude: undefined, timeBasis: "civil", dayBoundaryConvention: "civil-midnight",
      repeatedTimeDisambiguation: undefined, place: undefined,
    };
    const result = await callMcpTool(12, "generate_personal_profile", {
      system: "bazi", gender: "M", confirmationToken: encodeConfirmationToken(payload, Date.now()), ...birth,
    });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain(expectedError);
  });

  it("reports supported time normalization and Liuyao calendrical boundaries", async () => {
    const response = await fetchWorker(new Request("https://inner-lens.test/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "get_service_capabilities", arguments: {} } }),
    }));
    const body = await response.text();
    const rpcResponse = JSON.parse(body.replace("event: message\ndata: ", ""));
    const capabilities = JSON.parse(rpcResponse.result.content[0].text);
    expect(capabilities.timeNormalization).toEqual({
      supportedBases: ["civil", "local-mean-solar", "apparent-solar"],
      dayBoundaryConventions: ["civil-midnight", "zi-hour-start"],
      algorithm: "noaa-gmd-fractional-year-v1",
    });
    expect(capabilities.liuyaoCalendricalFeatures).toEqual({
      lucThu: "calculated-when-casting-time-supplied",
      monthDayStrength: "calculated-when-casting-time-supplied",
      voidBranches: "calculated-when-casting-time-supplied",
    });
  });

  it("exposes domain taxonomy and method router in service capabilities", async () => {
    const response = await callMcpTool(40, "get_service_capabilities", {});
    const capabilities = JSON.parse(response.content[0].text);
    expect(Array.isArray(capabilities.domainTaxonomy)).toBe(true);
    expect(capabilities.domainTaxonomy.some((entry: { commonDomain: string }) => entry.commonDomain === "career_authority")).toBe(true);
    expect(Array.isArray(capabilities.methodRouter)).toBe(true);
    expect(capabilities.methodRouter.length).toBeGreaterThan(0);
  });

  it("exposes the current full tool inventory and confirmation-aware descriptions", async () => {
    const response = await fetchWorker(new Request("https://inner-lens.test/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 3, method: "tools/list", params: {} }),
    }));
    const rpcResponse = JSON.parse((await response.text()).replace("event: message\ndata: ", ""));
    const tools = rpcResponse.result.tools as Array<{ name: string; description: string; inputSchema: any }>;
    expect(tools.map(({ name }) => name).sort()).toEqual(expectedTools);
    expect(tools).toHaveLength(expectedTools.length);

    const byName = Object.fromEntries(tools.map((tool) => [tool.name, tool]));
    expect(byName.cast_liuyao.description).toContain("Call confirm_casting_details first");
    expect(byName.cast_liuyao.description).toContain("prepare_interpretation");
    expect(byName.cast_liuyao.description).toContain("matching generated Skill");
    // Task 6 findings M-3/I1: this used to require "limitations-only" in the tool description,
    // which became false once seven Liuyao method cards were activated. The description now
    // states the real posture; `test/policies/instruction-accuracy.test.ts` is the standing gate.
    expect(byName.cast_liuyao.description).toContain("reviewed method cards are active at casting-moment");
    expect(byName.cast_liuyao.description).toContain("No forecast layer or rich temporal schema is available");
    expect(byName.calculate_liuyao_chart.description).toContain("existing six-line Liuyao cast");
    expect(byName.generate_personal_profile.description).toContain("Call confirm_birth_details");
    expect(byName.generate_personal_profile.description).toContain("prepare_interpretation");
    expect(byName.generate_personal_profile.description).toContain("matching generated Skill");
    // Task 6 findings M-3/I1, same correction as cast_liuyao above.
    expect(byName.generate_personal_profile.description).toContain("Active reviewed natal cards");
    expect(byName.generate_personal_profile.description).toContain("No forecast layer or rich temporal schema is available");
    expect(byName.export_ziwei_chart.description).toContain("complete twelve-palace SVG and text alternative");
    expect(byName.confirm_birth_details.description).toContain("confirmationToken");
    expect(byName.confirm_casting_details.description).toContain("confirmationToken");
    expect(byName.get_cross_method_overlap.description).toMatch(/metadata-only/i);
    expect(byName.get_cross_method_overlap.description).toContain("does not authorize interpretation");
    expect(byName.get_cross_method_overlap.description).not.toContain("state that judgment yourself");
    expect(byName.prepare_interpretation.description).toContain("exact canonical result from this current conversation");
    expect(byName.prepare_interpretation.description).toContain("matching generated Inner Lens Skill");
    expect(byName.prepare_interpretation.description).toContain("validate_interpretation_report");
    expect(byName.validate_interpretation_report.description).toContain("literal attempt");
    expect(byName.validate_interpretation_report.description).toContain("generated Skills enforce at most one repair");
    expect(byName.calculate_ziwei_temporal_profile.description).toContain("exact canonical Ziwei profile");
    expect(byName.calculate_ziwei_temporal_profile.description).toContain("prepare_interpretation");
    expect(byName.calculate_ziwei_temporal_profile.description).toContain("Reviewed Ziwei interpretation methods are active on this release channel at the natal layer only");
    for (const name of ["cast_liuyao", "calculate_liuyao_chart", "generate_personal_profile", "prepare_interpretation", "validate_interpretation_report", "calculate_ziwei_temporal_profile"]) {
      expect(byName[name].description).not.toMatch(/future|later validator|when .* released/i);
    }
    for (const name of ["export_ziwei_chart", "get_bazi_life_cycle_context", "get_bazi_compatibility_context", "calculate_ziwei_temporal_profile"]) {
      expect(byName[name].description).toContain("exact");
      expect(byName[name].description).not.toContain("rawProfile");
    }
    expect(byName.cast_liuyao.inputSchema.properties).toHaveProperty("confirmationToken");
    expect(byName.calculate_liuyao_chart.inputSchema.properties).toHaveProperty("confirmedQuestion");
    expect(JSON.stringify(tools)).not.toContain('"standardLongitude"');
  });

  it("publishes ChatGPT-compatible Liuyao array and confirmation schemas", async () => {
    const response = await fetchWorker(new Request("https://inner-lens.test/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 15, method: "tools/list", params: {} }),
    }));
    const body = await response.text();
    const rpcResponse = JSON.parse(body.replace("event: message\ndata: ", ""));
    const tools = rpcResponse.result.tools as Array<{ name: string; inputSchema: any }>;
    const manual = tools.find((tool) => tool.name === "calculate_liuyao_chart")!;
    const randomized = tools.find((tool) => tool.name === "cast_liuyao")!;

    expect(manual.inputSchema.properties.lines).toMatchObject({ type: "array", minItems: 6, maxItems: 6 });
    expect(Array.isArray(manual.inputSchema.properties.lines.items)).toBe(false);
    expect(manual.inputSchema.properties.lines.items).toMatchObject({ type: "number", enum: [6, 7, 8, 9] });
    expect(manual.inputSchema.properties.confirmedQuestion).toMatchObject({ type: "boolean" });
    expect(manual.inputSchema.properties.confirmedQuestion).not.toHaveProperty("const");
    expect(randomized.inputSchema.properties.confirmationToken).toMatchObject({ type: "string" });
  });
  it("accepts the confirmed Tuấn Ziwei request through MCP", async () => {
    const result = await callMcpTool(14, "generate_personal_profile", await confirmedProfileArgs(1014, {
      system: "ziwei", subjectName: "Tuấn", gender: "M", birthDate: "1998-08-05", birthTime: "07:45",
      calendar: "gregorian", place: "Hà Nội", timezone: "Asia/Ho_Chi_Minh",
    }));

    expect(result.isError).toBeUndefined();
    const parsed = parseCanonicalToolContent(result);
    expect(parsed).toMatchObject({
      system: "ziwei",
      schemaVersion: "omds.ziwei-profile.v1",
      display: { input: { subjectName: "Tuấn", localDate: "1998-08-05" } },
    });
    // "Hà Nội" resolves a longitude, and no timeBasis was supplied, so this call now runs under
    // the apparent-solar default (Decision 1 of the 2026-08-30 apparent-solar-default spec).
    expect(parsed.assumptions).toContain("Time basis apparent-solar was applied with the confirmed IANA timezone.");
  });

  it("places a requested year in the Bazi life-cycle context through MCP", async () => {
    const profile = await callMcpTool(16, "generate_personal_profile", await confirmedProfileArgs(1016, {
      system: "bazi", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Ho_Chi_Minh",
      gender: "M",
    }));
    const canonicalProfile = parseCanonicalToolContent(profile);

    const result = await callMcpTool(17, "get_bazi_life_cycle_context", { baziProfile: canonicalProfile, year: 2026 });

    expect(result.isError).toBeUndefined();
    expect(JSON.parse(result.content[0].text)).toMatchObject({ annualPillar: "丙午" });
  });

  it("compares two confirmed Bazi profiles through MCP without a compatibility score", async () => {
    const first = await callMcpTool(18, "generate_personal_profile", await confirmedProfileArgs(1018, {
      system: "bazi", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Ho_Chi_Minh",
      gender: "M",
    }));
    const second = await callMcpTool(19, "generate_personal_profile", await confirmedProfileArgs(1019, {
      system: "bazi", birthDate: "1991-09-01", birthTime: "21:00", timezone: "Asia/Ho_Chi_Minh",
      gender: "F",
    }));

    const firstCanonicalProfile = parseCanonicalToolContent(first);
    const secondCanonicalProfile = parseCanonicalToolContent(second);
    const result = await callMcpTool(20, "get_bazi_compatibility_context", {
      firstBaziProfile: firstCanonicalProfile,
      secondBaziProfile: secondCanonicalProfile,
    });

    expect(result.isError).toBeUndefined();
    const context = JSON.parse(result.content[0].text);
    expect(context).toMatchObject({ dayPillars: ["辛卯", expect.any(String)] });
    expect(context).not.toHaveProperty("score");
  });

  it("exports a generic chart through the export_chart_widget MCP tool", async () => {
    const result = await callMcpTool(21, "export_chart_widget", {
      title: "Sample", chart: { system: "bazi", pillars: ["甲子", "乙丑"] },
    });

    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toMatchObject({ format: "image/svg+xml" });
    expect(result.content[0].text).toContain("<svg");
  });

  it("exports the twelve-palace Ziwei SVG through the export_ziwei_chart MCP tool", async () => {
    const profile = await callMcpTool(22, "generate_personal_profile", await confirmedProfileArgs(1022, {
      system: "ziwei", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh",
      gender: "M",
    }));
    const canonicalProfile = parseCanonicalToolContent(profile);

    const result = await callMcpTool(23, "export_ziwei_chart", { rawProfile: canonicalProfile });

    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toMatchObject({ format: "image/svg+xml" });
    expect(result.content[0].text.match(/data-palace-index=/g)).toHaveLength(12);
  });

  it("computes cross-method overlap from two confirmed profiles", async () => {
    const bazi = await callMcpTool(41, "generate_personal_profile", await confirmedProfileArgs(41, {
      system: "bazi", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Ho_Chi_Minh", gender: "M",
    }));
    const ziwei = await callMcpTool(42, "generate_personal_profile", await confirmedProfileArgs(42, {
      system: "ziwei", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh", gender: "M",
    }));
    const baziOverview = (bazi.structuredContent as { overview: unknown }).overview;
    const ziweiOverview = (ziwei.structuredContent as { overview: unknown }).overview;

    const result = await callMcpTool(43, "get_cross_method_overlap", {
      inputs: [{ method: "bazi", overview: baziOverview }, { method: "ziwei", overview: ziweiOverview }],
    });
    expect(result.isError).toBeUndefined();
    const { overlap } = JSON.parse(result.content[0].text) as { overlap: Array<{ commonDomain: string }> };
    expect(overlap.map((entry) => entry.commonDomain)).toContain("career_authority");
    expect(overlap.every((entry: Record<string, unknown>) => !("resultType" in entry))).toBe(true);
  });

  it("exposes get_cross_method_overlap in service capabilities' callableTools", async () => {
    const response = await callMcpTool(44, "get_service_capabilities", {});
    const capabilities = JSON.parse(response.content[0].text);
    expect(capabilities.callableTools).toContain("get_cross_method_overlap");
  });

  it("exposes prepare_interpretation in service capabilities' callableTools", async () => {
    const response = await callMcpTool(45, "get_service_capabilities", {});
    const capabilities = JSON.parse(response.content[0].text);
    expect(capabilities.callableTools).toContain("prepare_interpretation");
    expect(capabilities.callableTools).toContain("validate_interpretation_report");
  });

  it("validates and falls back through the registered MCP transport without widget metadata", async () => {
    const calculation = await callMcpTool(69, "calculate_liuyao_chart", {
      lines: [7, 8, 9, 7, 8, 6], question: "How should I approach this decision?", confirmedQuestion: true,
    });
    const canonicalResult = (calculation.structuredContent as Record<string, unknown>).canonicalResult;
    const readingContract = {
      requestType: "question", domains: ["question"], targetPeriod: null, language: "en",
      schoolProfileId: "liuyao.school.jingfang-zengshan.v1",
    };
    const prepared = await callMcpTool(70, "prepare_interpretation", {
      system: "liuyao", canonicalResult, readingContract,
    });
    const context = prepared.structuredContent as Record<string, any>;
    const base = {
      canonicalResult,
      readingContract,
      preparedContextDigest: context.preparedContextDigest,
    };

    const valid = await callMcpTool(71, "validate_interpretation_report", {
      ...base, report: context.reportScaffold, attempt: 1,
    });
    expect(valid).toMatchObject({
      structuredContent: { valid: true, nextAction: "render-validated", validatedReport: context.reportScaffold },
    });
    const repair = await callMcpTool(72, "validate_interpretation_report", {
      ...base, report: { schemaVersion: "invalid" }, attempt: 1,
    });
    expect(repair).toMatchObject({
      structuredContent: { valid: false, nextAction: "repair-once" },
    });
    expect(repair.structuredContent).not.toHaveProperty("fallback");
    const fallback = await callMcpTool(73, "validate_interpretation_report", {
      ...base, report: { schemaVersion: "invalid", candidateText: "MCP-CANDIDATE-MARKER" }, attempt: 2,
    });
    expect(fallback).toMatchObject({
      structuredContent: {
        valid: false,
        nextAction: "render-facts-only",
        fallback: { schemaVersion: "inner-lens.facts-only-report.v1", system: "liuyao" },
      },
    });
    expect(JSON.stringify(fallback)).not.toContain("MCP-CANDIDATE-MARKER");
  });

  it("returns only the fixed validation envelope for malformed validation calls before SDK validation", async () => {
    const marker = "validation-preflight-marker";
    const cases = [
      {
        canonicalResult: {}, readingContract: {}, preparedContextDigest: marker,
        report: {}, attempt: 1, unexpectedPersonName: marker,
      },
      {
        canonicalResult: {}, readingContract: {}, preparedContextDigest: marker,
        report: {}, attempt: 3,
      },
      {
        canonicalResult: [marker], readingContract: {}, preparedContextDigest: marker,
        report: {}, attempt: 2,
      },
    ];

    for (const args of cases) {
      const result = await callMcpTool(74, "validate_interpretation_report", args);
      expect(result).toEqual({
        isError: true,
        content: [{ type: "text", text: "VALIDATION_UNAVAILABLE: Interpretation report validation is unavailable for this input." }],
      });
      expect(JSON.stringify(result)).not.toContain(marker);
    }
  });

  it("feeds only public calculation canonicalResult projections into preparation through MCP", async () => {
    const bazi = await callMcpTool(46, "generate_personal_profile", await confirmedProfileArgs(1046, {
      system: "bazi", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Ho_Chi_Minh", gender: "M",
    }));
    const ziwei = await callMcpTool(47, "generate_personal_profile", await confirmedProfileArgs(1047, {
      system: "ziwei", birthDate: "1991-09-01", birthTime: "21:00", timezone: "Asia/Ho_Chi_Minh", gender: "M",
    }));
    const liuyao = await callMcpTool(48, "calculate_liuyao_chart", {
      lines: [7, 8, 9, 7, 8, 6], question: "How should I approach this decision?", confirmedQuestion: true,
    });

    for (const [system, calculation, readingContract] of [
      ["bazi", bazi, { requestType: "natal", domains: ["career"], targetPeriod: null, language: "en", schoolProfileId: "bazi.school.ziping-structure.v1" }],
      ["ziwei", ziwei, { requestType: "natal", domains: ["career"], targetPeriod: null, language: "en", schoolProfileId: "ziwei.school.zhongzhou.v1" }],
      ["liuyao", liuyao, { requestType: "question", domains: ["question"], targetPeriod: null, language: "en", schoolProfileId: "liuyao.school.jingfang-zengshan.v1" }],
    ] as const) {
      const enriched = calculation.structuredContent as Record<string, unknown>;
      const nested = enriched.canonicalResult as Record<string, unknown>;
      expect(nested).toMatchObject({ system });
      for (const field of ["overview", "viewModel", "interpretationPolicy", "inputConfidence", "questionQualityWarnings", "castingMethod"]) {
        expect(nested).not.toHaveProperty(field);
      }
      const prepared = await callMcpTool(49, "prepare_interpretation", { system, canonicalResult: nested, readingContract });
      expect(prepared.isError).toBeUndefined();
      expect(prepared.structuredContent).toMatchObject({ system, schemaVersion: "omds.interpretation-context.v1" });
      const rejected = await callMcpTool(50, "prepare_interpretation", { system, canonicalResult: enriched, readingContract });
      expect(rejected).toEqual({
        isError: true,
        content: [{ type: "text", text: "PREPARATION_UNAVAILABLE: Interpretation preparation is unavailable for this result." }],
      });
    }
  });

  it("fails closed through real MCP when a Ziwei star occurrence is duplicated", async () => {
    const calculation = await callMcpTool(51, "generate_personal_profile", await confirmedProfileArgs(1051, {
      system: "ziwei", birthDate: "1991-09-01", birthTime: "21:00", timezone: "Asia/Ho_Chi_Minh", gender: "M",
    }));
    const canonicalResult = structuredClone(
      (calculation.structuredContent as Record<string, any>).canonicalResult,
    );
    const palace = canonicalResult.palaces.find(({ stars }: any) =>
      stars.some((star: any) => star.starId === "ziwei.star.tan-lang"));
    const star = palace?.stars.find((candidate: any) => candidate.starId === "ziwei.star.tan-lang");
    if (palace === undefined || star === undefined) throw new Error("Missing Tan Lang fixture star");
    palace.stars.push(structuredClone(star));

    const rejected = await callMcpTool(52, "prepare_interpretation", {
      system: "ziwei",
      canonicalResult,
      readingContract: {
        requestType: "natal", domains: ["career"], targetPeriod: null, language: "en",
        schoolProfileId: "ziwei.school.zhongzhou.v1",
      },
    });

    expect(rejected).toEqual({
      isError: true,
      content: [{ type: "text", text: "PREPARATION_UNAVAILABLE: Interpretation preparation is unavailable for this result." }],
    });
    expect(rejected).not.toHaveProperty("structuredContent");
  });

  it("returns only the fixed preparation envelope for malformed preparation calls before SDK validation", async () => {
    const cases = [
      ["unknown PII key", {
        system: "liuyao",
        canonicalResult: {},
        readingContract: { requestType: "question", domains: ["question"], targetPeriod: null, language: "en", schoolProfileId: "liuyao.school.jingfang-zengshan.v1" },
        unexpectedPersonName: "prepare-preflight-pii-marker",
      }, "prepare-preflight-pii-marker"],
      ["invalid enum", {
        system: "prepare-preflight-enum-marker",
        canonicalResult: {},
        readingContract: { requestType: "question", domains: ["question"], targetPeriod: null, language: "en", schoolProfileId: "liuyao.school.jingfang-zengshan.v1" },
      }, "prepare-preflight-enum-marker"],
      ["array canonical result", {
        system: "liuyao",
        canonicalResult: ["prepare-preflight-array-marker"],
        readingContract: { requestType: "question", domains: ["question"], targetPeriod: null, language: "en", schoolProfileId: "liuyao.school.jingfang-zengshan.v1" },
      }, "prepare-preflight-array-marker"],
    ] as const;

    for (const [_label, args, marker] of cases) {
      const result = await callMcpTool(60, "prepare_interpretation", args);
      expect(result).toEqual({
        isError: true,
        content: [{ type: "text", text: "PREPARATION_UNAVAILABLE: Interpretation preparation is unavailable for this result." }],
      });
      expect(JSON.stringify(result)).not.toContain(marker);
    }
  });

  it("keeps malformed or ambiguous JSON-RPC shapes on the SDK path", async () => {
    const marker = "prepare-preflight-ambiguous-marker";
    const response = await fetchWorker(new Request("https://inner-lens.test/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 61, method: "tools/call", params: [marker] }),
    }));
    expect(response.status).toBe(400);
    const body = await response.text();
    expect(body).not.toContain("PREPARATION_UNAVAILABLE");
    expect(body).not.toContain(marker);
  });

  it("enforces system/target compatibility consistently through MCP while keeping valid targets routable", async () => {
    const bazi = await callMcpTool(62, "generate_personal_profile", await confirmedProfileArgs(1062, {
      system: "bazi", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Ho_Chi_Minh", gender: "M",
    }));
    const ziwei = await callMcpTool(63, "generate_personal_profile", await confirmedProfileArgs(1063, {
      system: "ziwei", birthDate: "1991-09-01", birthTime: "21:00", timezone: "Asia/Ho_Chi_Minh", gender: "M",
    }));
    const liuyao = await callMcpTool(64, "calculate_liuyao_chart", {
      lines: [7, 8, 9, 7, 8, 6], question: "How should I approach this decision?", confirmedQuestion: true,
    });
    const castingMoment = { start: "2026-09-01T10:00:00", end: "2026-09-01T10:00:00", granularity: "casting-moment" };
    const unavailable = { isError: true, content: [{ type: "text", text: "PREPARATION_UNAVAILABLE: Interpretation preparation is unavailable for this result." }] };

    for (const [id, system, calculation, readingContract] of [
      [65, "bazi", bazi, { requestType: "natal", domains: ["career"], targetPeriod: castingMoment, language: "en", schoolProfileId: "bazi.school.ziping-structure.v1" }],
      [66, "ziwei", ziwei, { requestType: "natal", domains: ["career"], targetPeriod: castingMoment, language: "en", schoolProfileId: "ziwei.school.zhongzhou.v1" }],
      [67, "liuyao", liuyao, { requestType: "question", domains: ["question"], targetPeriod: { start: "2026", end: "2026", granularity: "annual" }, language: "en", schoolProfileId: "liuyao.school.jingfang-zengshan.v1" }],
    ] as const) {
      const rejected = await callMcpTool(id, "prepare_interpretation", {
        system,
        canonicalResult: (calculation.structuredContent as Record<string, unknown>).canonicalResult,
        readingContract,
      });
      expect(rejected).toEqual(unavailable);
    }

    const accepted = await callMcpTool(68, "prepare_interpretation", {
      system: "liuyao",
      canonicalResult: (liuyao.structuredContent as Record<string, unknown>).canonicalResult,
      readingContract: { requestType: "question", domains: ["question"], targetPeriod: castingMoment, language: "en", schoolProfileId: "liuyao.school.jingfang-zengshan.v1" },
    });
    expect(accepted.isError).toBeUndefined();
    expect(accepted.structuredContent).toMatchObject({ system: "liuyao" });
  });
});

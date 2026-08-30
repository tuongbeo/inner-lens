import { describe, expect, it } from "vitest";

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
    const body = await response.text();
    expect(body).toContain('\"kingWenNumber\":1');
    expect(body).toContain('\"name\":\"The Creative\"');
  });

  it("routes a valid lunar-only date through the profile tool before calendar-specific conversion", async () => {
    const args = await confirmedProfileArgs(1005, {
      system: "bazi", calendar: "lunar", birthDate: "2023-02-30", birthTime: "12:34:56",
      timezone: "Asia/Ho_Chi_Minh", gender: "M",
    });
    const response = await fetchWorker(new Request("https://inner-lens.test/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({
        jsonrpc: "2.0", id: 5, method: "tools/call", params: {
          name: "generate_personal_profile",
          arguments: args,
        },
      }),
    }));
    const body = await response.text();

    expect(body).toContain('\"civilGregorianDateTime\":\"2023-03-21T12:34:56\"');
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

    expect(JSON.parse(civil.content[0].text)).toMatchObject({
      system: "bazi", rawProfile: { input: { timeAudit: { correctedLocalDateTime: "2000-08-01T16:54:00" } } },
    });
    expect(JSON.parse(apparent.content[0].text)).toMatchObject({
      system: "bazi", rawProfile: { input: { timeAudit: { correctedLocalDateTime: "2000-08-01T15:43:48", changedHourBranch: false } } },
    });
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

    expect(JSON.parse(lunar.content[0].text)).toMatchObject({
      rawProfile: { input: { calendar: "lunar", civilGregorianDateTime: "2023-03-21T12:34:56" } },
    });
    expect(JSON.parse(leapMonth.content[0].text)).toMatchObject({
      rawProfile: { input: { calendar: "lunar", civilGregorianDateTime: "2023-04-19T12:34:56" } },
    });
  });

  it("returns the corrected Ziwei rollover chart through MCP", async () => {
    const result = await callMcpTool(10, "generate_personal_profile", await confirmedProfileArgs(1010, {
      system: "ziwei", birthDate: "2026-11-03", birthTime: "23:45", timezone: "Asia/Ho_Chi_Minh",
      longitude: 105.8342, timeBasis: "apparent-solar", dayBoundaryConvention: "civil-midnight",
      gender: "F",
    }));

    expect(JSON.parse(result.content[0].text)).toMatchObject({
      system: "ziwei",
      rawProfile: { input: { chartSolarDate: "2026-11-04", timeIndex: 0, timeAudit: { correctedLocalDateTime: "2026-11-04T00:04:41" } } },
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

    expect(JSON.parse(result.content[0].text)).toMatchObject({
      system: "liuyao",
      rawProfile: { castingTime: { timeAudit: { correctedLocalDateTime: "2026-11-04T00:04:41" }, calendricalFeaturesApplied: true } },
    });
    expect(result.structuredContent).toMatchObject({ castingMethod: "three-coins:web-crypto" });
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
      monthDayStrength: "not-yet-calculated",
      voidBranches: "not-yet-calculated",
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

  it("exposes both casting and manual Liuyao tools to connected clients", async () => {
    const response = await fetchWorker(new Request("https://inner-lens.test/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 3, method: "tools/list", params: {} }),
    }));
    const body = await response.text();
    expect(body).toContain('"name":"cast_liuyao"');
    expect(body).toContain('"name":"calculate_liuyao_chart"');
    expect(body).toContain('"name":"generate_personal_profile"');
    expect(body).toContain('"name":"export_ziwei_chart"');
    expect(body).toContain("complete twelve-palace SVG and text alternative");
    expect(body).toContain('"confirmationToken"');
    expect(body).toContain('"confirmedQuestion"');
    expect(body).toContain('"timeBasis"');
    expect(body).toContain('"dayBoundaryConvention"');
    expect(body).toContain('"castAtLocal"');
    expect(body).toContain("casting time and casting location");
    expect(body).toContain("casting location");
    expect(body).not.toContain('"standardLongitude"');
    expect(body).toContain("automatically provide a basic multi-aspect interpretation");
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
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toMatchObject({
      system: "ziwei", rawProfile: { input: { subjectName: "Tuấn", localDate: "1998-08-05" } },
    });
    // "Hà Nội" resolves a longitude, and no timeBasis was supplied, so this call now runs under
    // the apparent-solar default (Decision 1 of the 2026-08-30 apparent-solar-default spec).
    expect(parsed.assumptions).toContain("Time basis apparent-solar was applied with civil-midnight.");
  });

  it("places a requested year in the Bazi life-cycle context through MCP", async () => {
    const profile = await callMcpTool(16, "generate_personal_profile", await confirmedProfileArgs(1016, {
      system: "bazi", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Ho_Chi_Minh",
      gender: "M",
    }));
    const rawProfile = JSON.parse(profile.content[0].text).rawProfile;

    const result = await callMcpTool(17, "get_bazi_life_cycle_context", { baziProfile: rawProfile, year: 2026 });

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

    const result = await callMcpTool(20, "get_bazi_compatibility_context", {
      firstBaziProfile: JSON.parse(first.content[0].text).rawProfile,
      secondBaziProfile: JSON.parse(second.content[0].text).rawProfile,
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
    const rawProfile = JSON.parse(profile.content[0].text).rawProfile;

    const result = await callMcpTool(23, "export_ziwei_chart", { rawProfile });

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
});

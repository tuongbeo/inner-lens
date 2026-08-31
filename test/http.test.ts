import { describe, expect, it } from "vitest";

import worker from "../src/index.js";
import { InnerLensCalculator } from "../src/calculators/inner-lens-calculator.js";
import { validateLiuyaoToolResult } from "../src/calculators/liuyao/runtime-contract.js";
import { InsightService } from "../src/core/insight-service.js";
import { generateProfile } from "../src/tools/profile.js";

const fetchWorker = (request: Request) => worker.fetch(request, {} as never, {} as never);

const invalidInputPayload = {
  error: {
    code: "LIUYAO_INVALID_INPUT",
    message: "The Liuyao request is invalid.",
  },
} as const;

const invalidInputResult = {
  content: [{ type: "text", text: JSON.stringify(invalidInputPayload) }],
  structuredContent: invalidInputPayload,
  isError: true,
} as const;

function mcpPost(body: unknown, raw = false): Promise<Response> {
  return fetchWorker(new Request("https://inner-lens.test/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: raw ? String(body) : JSON.stringify(body),
  }));
}

async function readMcpMessages(response: Response): Promise<Array<Record<string, unknown>>> {
  const text = await response.text();
  if (response.headers.get("content-type")?.includes("text/event-stream")) {
    return text
      .split("\n\n")
      .flatMap((event) => event.split("\n"))
      .filter((line) => line.startsWith("data: "))
      .map((line) => JSON.parse(line.slice("data: ".length)) as Record<string, unknown>);
  }
  const parsed = JSON.parse(text) as Record<string, unknown> | Array<Record<string, unknown>>;
  return Array.isArray(parsed) ? parsed : [parsed];
}

function expectStrictInvalidInputResponse(message: Record<string, unknown>, id: string | number): void {
  expect(message).toEqual({
    jsonrpc: "2.0",
    id,
    result: invalidInputResult,
  });
  expect(() => validateLiuyaoToolResult(message.result)).not.toThrow();
  const serialized = JSON.stringify(message);
  expect(serialized).not.toContain("Invalid arguments");
  expect(serialized).not.toContain("-32602");
  expect(serialized).not.toContain("You will win");
  expect(serialized).not.toContain("Recommendation:");
  expect(serialized).not.toContain("liuyao.method.");
}

describe("HTTP worker", () => {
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

  it("initializes the stateless MCP endpoint and advertises version 0.2.1", async () => {
    const response = await fetchWorker(new Request("https://inner-lens.test/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } } }),
    }));
    expect(response.status).toBe(200);
    const body = await response.text();
    expect(body).toContain('"name":"inner-lens"');
    expect(body).toContain('"version":"0.2.1"');
  });

  it("serializes canonical natal profiles unchanged through the existing MCP tool", async () => {
    const cases = [
      {
        id: "profile-bazi",
        arguments: {
          system: "bazi", birthDate: "2000-08-01", birthTime: "16:54",
          timezone: "Asia/Ho_Chi_Minh", gender: "M",
        },
      },
      {
        id: "profile-ziwei",
        arguments: {
          system: "ziwei", birthDate: "1991-09-01", birthTime: "21:00",
          timezone: "Asia/Ho_Chi_Minh", gender: "M",
        },
      },
    ] as const;
    const service = new InsightService(new InnerLensCalculator());

    for (const testCase of cases) {
      const direct = await generateProfile(service, testCase.arguments);
      const response = await mcpPost({
        jsonrpc: "2.0",
        id: testCase.id,
        method: "tools/call",
        params: { name: "generate_personal_profile", arguments: testCase.arguments },
      });
      const [message] = await readMcpMessages(response);

      expect(response.status).toBe(200);
      expect(message).toEqual({
        jsonrpc: "2.0",
        id: testCase.id,
        result: direct,
      });
      expect(message).toMatchObject({
        result: {
          structuredContent: {
            system: testCase.arguments.system,
            schemaVersion: testCase.arguments.system === "bazi"
              ? "omds.bazi-profile.v1"
              : "omds.ziwei-profile.v1",
            display: { nonCanonical: true },
          },
        },
      });
      const output = JSON.stringify(message).toLowerCase();
      for (const forbidden of ["methodcards", "omdscatalog", "schoolprocedures", "vendoredsource", "disputes"]) {
        expect(output).not.toContain(forbidden);
      }
    }
  });

  it("keeps the personal-profile name and public input schema compatible", async () => {
    const response = await mcpPost({ jsonrpc: "2.0", id: "profile-list", method: "tools/list", params: {} });
    const [message] = await readMcpMessages(response);
    const tools = (message.result as { tools: Array<Record<string, unknown>> }).tools;
    const profile = tools.find((tool) => tool.name === "generate_personal_profile");

    expect(tools.filter((tool) => tool.name === "generate_personal_profile")).toHaveLength(1);
    expect(profile?.inputSchema).toEqual({
      type: "object",
      properties: {
        system: {
          type: "string", enum: ["bazi", "ziwei"],
          description: "Traditional system to calculate: bazi or ziwei.",
        },
        birthDate: {
          type: "string", format: "date",
          description: "Birth date in ISO-8601 format: YYYY-MM-DD.",
        },
        birthTime: {
          type: "string", format: "time",
          description: "Local birth time in 24-hour HH:MM format, if known.",
        },
        timezone: {
          type: "string",
          description: "IANA timezone, for example Asia/Ho_Chi_Minh. Required when birthTime is supplied.",
        },
        place: {
          type: "string", minLength: 1, maxLength: 120,
          description: "Birthplace, only when it materially affects the calculator.",
        },
        calendar: {
          type: "string", enum: ["gregorian", "lunar"], default: "gregorian",
          description: "Calendar used for the supplied date.",
        },
        isLeapMonth: {
          type: "boolean", default: false,
          description: "Set true only for a leap lunar month.",
        },
        gender: {
          type: "string", enum: ["M", "F"],
          description: "Gender used by the traditional Bazi life-cycle convention.",
        },
        longitude: {
          type: "number", minimum: -180, maximum: 180,
          description: "Birthplace longitude for optional true-solar-time correction.",
        },
        standardLongitude: {
          type: "number", minimum: -180, maximum: 180,
          description: "Standard longitude of the birth timezone, for example 105 for UTC+7.",
        },
      },
      required: ["system", "birthDate", "gender"],
      additionalProperties: false,
      $schema: "http://json-schema.org/draft-07/schema#",
    });
  });

  it("preserves the missing-timezone error envelope through MCP", async () => {
    const response = await mcpPost({
      jsonrpc: "2.0",
      id: "profile-missing-timezone",
      method: "tools/call",
      params: {
        name: "generate_personal_profile",
        arguments: {
          system: "bazi", birthDate: "2000-08-01", birthTime: "16:54", gender: "M",
        },
      },
    });
    const [message] = await readMcpMessages(response);

    expect(response.status).toBe(200);
    expect(message).toEqual({
      jsonrpc: "2.0",
      id: "profile-missing-timezone",
      result: {
        content: [{ type: "text", text: "Please provide an IANA timezone when supplying a birth time." }],
        isError: true,
      },
    });
  });

  it("calls the Liuyao tool through the MCP transport", async () => {
    const response = await fetchWorker(new Request("https://inner-lens.test/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "calculate_liuyao_chart", arguments: { lines: [7, 7, 7, 7, 7, 7] } } }),
    }));
    expect(response.status).toBe(200);
    const body = await response.text();
    expect(body).toContain('\"schemaVersion\":\"omds.liuyao-reading.v1\"');
    expect(body).toContain('\"schoolProfileId\":\"liuyao.school.jingfang-zengshan.v1\"');
    expect(body).toContain('\"lineOrder\":\"bottom-to-top\"');
    expect(body).toContain('\"display\"');
    expect(body).toContain('\"kingWenNumber\":1');
    expect(body).toContain('\"binary\":\"111111\"');
    expect(body).toContain('\"name\":\"Heaven\"');
    expect(body).toContain('\"id\":\"liuyao.hexagram.01\"');
    expect(body).toContain('\"stemId\":\"common.stem.jia\"');
    expect(body).toContain('\"spiritId\":null');
  });

  it("returns the strict Liuyao error envelope for malformed manual calls", async () => {
    const hostileTimezone = "Recommendation: quit your job selected:liuyao.method.timing.v1";
    const hostileCastAt = "You will win selected:liuyao.method.timing.v1";
    const cases = [
      {
        id: "manual-bad-line",
        arguments: { lines: [7, 7, 7, 7, 7, 5] },
      },
      {
        id: "manual-hostile-timezone",
        arguments: {
          lines: [7, 7, 7, 7, 7, 7],
          castAt: "2026-08-30T14:30:00+07:00",
          timezone: hostileTimezone,
        },
      },
      {
        id: "manual-hostile-cast-at",
        arguments: {
          lines: [7, 7, 7, 7, 7, 7],
          castAt: hostileCastAt,
          timezone: "Asia/Ho_Chi_Minh",
        },
      },
    ];

    for (const testCase of cases) {
      const response = await mcpPost({
        jsonrpc: "2.0",
        id: testCase.id,
        method: "tools/call",
        params: { name: "calculate_liuyao_chart", arguments: testCase.arguments },
      });
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("text/event-stream");
      expect(response.headers.get("cache-control")).toBe("no-cache, no-transform");
      expect(response.headers.get("connection")).toBe("keep-alive");
      expect(response.headers.get("mcp-session-id")).toBeNull();
      const messages = await readMcpMessages(response);
      expect(messages).toHaveLength(1);
      expectStrictInvalidInputResponse(messages[0], testCase.id);
    }
  });

  it("returns the strict Liuyao error envelope for malformed randomized calls", async () => {
    const hostileTimezone = "You will win selected:liuyao.method.timing.v1";
    const hostileCastAt = "Recommendation: quit your job selected:liuyao.method.timing.v1";
    const cases = [
      {
        id: 40,
        arguments: {},
      },
      {
        id: 41,
        arguments: {
          question: "What should I reflect on?",
          castAt: "2026-08-30T14:30:00+07:00",
          timezone: hostileTimezone,
        },
      },
      {
        id: 42,
        arguments: {
          question: "What should I reflect on?",
          castAt: hostileCastAt,
          timezone: "Asia/Ho_Chi_Minh",
        },
      },
    ];

    for (const testCase of cases) {
      const response = await mcpPost({
        jsonrpc: "2.0",
        id: testCase.id,
        method: "tools/call",
        params: { name: "cast_liuyao", arguments: testCase.arguments },
      });
      expect(response.status).toBe(200);
      const messages = await readMcpMessages(response);
      expect(messages).toHaveLength(1);
      expectStrictInvalidInputResponse(messages[0], testCase.id);
    }
  });

  it.each(["calculate_liuyao_chart", "cast_liuyao"] as const)(
    "normalizes non-object %s arguments before the SDK request schema",
    async (name) => {
      const cases: Array<{ id: string | number; label: string; argumentsPresent: boolean; arguments?: unknown }> = [
        { id: "missing", label: "missing", argumentsPresent: false },
        { id: 51, label: "undefined-on-wire", argumentsPresent: true, arguments: undefined },
        { id: "null", label: "null", argumentsPresent: true, arguments: null },
        { id: 52, label: "string", argumentsPresent: true, arguments: "hostile You will win" },
        { id: "number", label: "number", argumentsPresent: true, arguments: 42 },
        { id: 53, label: "boolean", argumentsPresent: true, arguments: false },
        { id: "array", label: "array", argumentsPresent: true, arguments: [] },
      ];

      for (const testCase of cases) {
        const params: Record<string, unknown> = { name };
        if (testCase.argumentsPresent) params.arguments = testCase.arguments;
        const response = await mcpPost({
          jsonrpc: "2.0",
          id: testCase.id,
          method: "tools/call",
          params,
        });
        expect(response.status, testCase.label).toBe(200);
        const messages = await readMcpMessages(response);
        expect(messages, testCase.label).toHaveLength(1);
        expectStrictInvalidInputResponse(messages[0]!, testCase.id);
      }
    },
  );

  it.each(["calculate_liuyao_chart", "cast_liuyao"] as const)(
    "normalizes prototype-like own keys for invalid %s arguments",
    async (name) => {
      const response = await mcpPost(JSON.parse(
        `{"jsonrpc":"2.0","id":"prototype-like","method":"tools/call","params":{"name":"${name}","arguments":{"__proto__":{"polluted":true},"constructor":"hostile","prototype":[]}}}`,
      ));
      const [message] = await readMcpMessages(response);
      expect(response.status).toBe(200);
      expectStrictInvalidInputResponse(message!, "prototype-like");
      expect(({} as { polluted?: unknown }).polluted).toBeUndefined();
    },
  );

  it("preserves IDs and mixed batch dispatch for valid and non-object Liuyao calls", async () => {
    const response = await mcpPost([
      {
        jsonrpc: "2.0",
        id: 61,
        method: "tools/call",
        params: { name: "calculate_liuyao_chart", arguments: null },
      },
      {
        jsonrpc: "2.0",
        id: "batch-valid-liuyao",
        method: "tools/call",
        params: { name: "calculate_liuyao_chart", arguments: { lines: [7, 7, 7, 7, 7, 7] } },
      },
      {
        jsonrpc: "2.0",
        id: 62,
        method: "tools/list",
        params: {},
      },
    ]);
    const messages = await readMcpMessages(response);
    expect(response.status).toBe(200);
    expect(messages).toHaveLength(3);
    expect(messages.map(({ id }) => id)).toEqual(expect.arrayContaining([61, "batch-valid-liuyao", 62]));
    expectStrictInvalidInputResponse(messages.find(({ id }) => id === 61)!, 61);
    expect(messages.find(({ id }) => id === "batch-valid-liuyao")).toMatchObject({
      result: { structuredContent: { schemaVersion: "omds.liuyao-reading.v1" } },
    });
    expect(messages.find(({ id }) => id === 62)).toMatchObject({ result: { tools: expect.any(Array) } });
  });

  it("keeps valid manual and randomized calls on their successful SDK path", async () => {
    const manualResponse = await mcpPost({
      jsonrpc: "2.0",
      id: "manual-valid",
      method: "tools/call",
      params: {
        name: "calculate_liuyao_chart",
        arguments: { lines: [7, 7, 7, 7, 7, 7] },
      },
    });
    const [manualMessage] = await readMcpMessages(manualResponse);
    expect(manualMessage).toMatchObject({
      jsonrpc: "2.0",
      id: "manual-valid",
      result: {
        structuredContent: {
          schemaVersion: "omds.liuyao-reading.v1",
          primary: { id: "liuyao.hexagram.01" },
        },
      },
    });
    expect(manualMessage.result).not.toHaveProperty("isError");

    const randomResponse = await mcpPost({
      jsonrpc: "2.0",
      id: "random-valid",
      method: "tools/call",
      params: {
        name: "cast_liuyao",
        arguments: { question: "What should I reflect on?" },
      },
    });
    const [randomMessage] = await readMcpMessages(randomResponse);
    expect(randomMessage).toMatchObject({
      jsonrpc: "2.0",
      id: "random-valid",
      result: {
        structuredContent: {
          schemaVersion: "omds.liuyao-reading.v1",
          metadata: { castingMethod: "three-coins:web-crypto" },
        },
      },
    });
    expect(randomMessage.result).not.toHaveProperty("isError");
  });

  it("preserves mixed batch dispatch while preflighting only malformed Liuyao calls", async () => {
    const response = await mcpPost([
      {
        jsonrpc: "2.0",
        id: "batch-invalid",
        method: "tools/call",
        params: { name: "calculate_liuyao_chart", arguments: { lines: [7, 7, 7, 7, 7, 0] } },
      },
      {
        jsonrpc: "2.0",
        method: "notifications/initialized",
        params: {},
      },
      {
        jsonrpc: "2.0",
        id: "batch-list",
        method: "tools/list",
        params: {},
      },
    ]);
    expect(response.status).toBe(200);
    const messages = await readMcpMessages(response);
    expect(messages).toHaveLength(2);
    expect(new Set(messages.map((message) => message.id))).toEqual(new Set(["batch-invalid", "batch-list"]));
    const invalidMessage = messages.find((message) => message.id === "batch-invalid");
    const listMessage = messages.find((message) => message.id === "batch-list");
    expectStrictInvalidInputResponse(invalidMessage ?? {}, "batch-invalid");
    expect(listMessage).toMatchObject({
      jsonrpc: "2.0",
      id: "batch-list",
      result: { tools: expect.any(Array) },
    });
  });

  it("leaves malformed JSON and unknown tools in the SDK error scope", async () => {
    const malformedResponse = await mcpPost('{"jsonrpc":', true);
    expect(malformedResponse.status).toBe(400);
    expect(malformedResponse.headers.get("content-type")).toContain("application/json");
    expect(await malformedResponse.json()).toEqual({
      jsonrpc: "2.0",
      error: { code: -32700, message: "Parse error: Invalid JSON" },
      id: null,
    });

    const unknownResponse = await mcpPost({
      jsonrpc: "2.0",
      id: "unknown-tool",
      method: "tools/call",
      params: { name: "not_a_liuyao_tool", arguments: {} },
    });
    const [unknownMessage] = await readMcpMessages(unknownResponse);
    expect(unknownMessage).toMatchObject({
      jsonrpc: "2.0",
      id: "unknown-tool",
      result: { isError: true },
    });
    expect(JSON.stringify(unknownMessage)).toContain("Tool not_a_liuyao_tool not found");
    expect(unknownMessage.result).not.toEqual(invalidInputResult);

    const malformedUnknownResponse = await mcpPost({
      jsonrpc: "2.0",
      id: "unknown-tool-scalar",
      method: "tools/call",
      params: { name: "not_a_liuyao_tool", arguments: null },
    });
    const [malformedUnknownMessage] = await readMcpMessages(malformedUnknownResponse);
    expect(malformedUnknownMessage).toMatchObject({
      jsonrpc: "2.0",
      id: "unknown-tool-scalar",
      error: { code: -32603 },
    });
    expect(malformedUnknownMessage.result).not.toEqual(invalidInputResult);
  });

  it("keeps MCP header validation and notification-only responses in the transport", async () => {
    const invalidCall = JSON.stringify({
      jsonrpc: "2.0",
      id: "header-invalid",
      method: "tools/call",
      params: { name: "calculate_liuyao_chart", arguments: { lines: [7, 7, 7, 7, 7, 0] } },
    });
    const unacceptable = await fetchWorker(new Request("https://inner-lens.test/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: invalidCall,
    }));
    expect(unacceptable.status).toBe(406);
    expect(await unacceptable.json()).toMatchObject({ error: { code: -32000 } });

    const wrongContentType = await fetchWorker(new Request("https://inner-lens.test/mcp", {
      method: "POST",
      headers: { "content-type": "text/plain", accept: "application/json, text/event-stream" },
      body: invalidCall,
    }));
    expect(wrongContentType.status).toBe(415);
    expect(await wrongContentType.json()).toMatchObject({ error: { code: -32000 } });

    const unsupportedProtocol = await fetchWorker(new Request("https://inner-lens.test/mcp", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
        "mcp-protocol-version": "1900-01-01",
      },
      body: invalidCall,
    }));
    expect(unsupportedProtocol.status).toBe(400);
    expect(await unsupportedProtocol.json()).toMatchObject({ error: { code: -32000 } });

    const notification = await mcpPost({
      jsonrpc: "2.0",
      method: "tools/call",
      params: { name: "calculate_liuyao_chart", arguments: { lines: [7, 7, 7, 7, 7, 0] } },
    });
    expect(notification.status).toBe(202);
    expect(await notification.text()).toBe("");
  });

  it("exposes both casting and manual Liuyao tools to connected clients", async () => {
    const response = await fetchWorker(new Request("https://inner-lens.test/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 3, method: "tools/list", params: {} }),
    }));
    const [message] = await readMcpMessages(response);
    const tools = (message.result as { tools: Array<Record<string, unknown>> }).tools;
    const castTool = tools.find((tool) => tool.name === "cast_liuyao");
    const manualTool = tools.find((tool) => tool.name === "calculate_liuyao_chart");
    expect(castTool?.inputSchema).toMatchObject({
      required: ["question"],
      additionalProperties: false,
      properties: {
        question: { type: "string", minLength: 1, maxLength: 500 },
        castAt: { type: "string", format: "date-time" },
        timezone: { type: "string", minLength: 1 },
      },
    });
    expect(manualTool?.inputSchema).toMatchObject({
      required: ["lines"],
      additionalProperties: false,
      properties: {
        lines: {
          type: "array",
          minItems: 6,
          maxItems: 6,
          items: [
            { type: "number", enum: [6, 7, 8, 9] },
            { $ref: "#/properties/lines/items/0" },
            { $ref: "#/properties/lines/items/0" },
            { $ref: "#/properties/lines/items/0" },
            { $ref: "#/properties/lines/items/0" },
            { $ref: "#/properties/lines/items/0" },
          ],
        },
        question: { type: "string", minLength: 1, maxLength: 500 },
        castAt: { type: "string", format: "date-time" },
        timezone: { type: "string", minLength: 1 },
      },
    });
  });
});

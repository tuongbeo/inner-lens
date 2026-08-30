import { describe, expect, it } from "vitest";

import worker from "../src/index.js";
import { validateLiuyaoToolResult } from "../src/calculators/liuyao/runtime-contract.js";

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

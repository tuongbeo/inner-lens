import { describe, expect, it } from "vitest";

import expectedTools from "../../conformance/mcp/expected-tools.json";
import worker from "../../src/index.js";

type JsonRpcMessage = {
  jsonrpc: "2.0";
  id?: string | number | null;
  result?: Record<string, unknown>;
  error?: Record<string, unknown>;
};

const protocolVersion = "2025-06-18";
let requestId = 0;

const fetchWorker = (request: Request) => worker.fetch(request, {} as never, {} as never);

async function readMcpMessages(response: Response): Promise<JsonRpcMessage[]> {
  const text = await response.text();
  if (response.headers.get("content-type")?.includes("text/event-stream")) {
    return text
      .split("\n\n")
      .flatMap((event) => event.split("\n"))
      .filter((line) => line.startsWith("data: "))
      .map((line) => JSON.parse(line.slice("data: ".length)) as JsonRpcMessage);
  }
  const parsed = JSON.parse(text) as JsonRpcMessage | JsonRpcMessage[];
  return Array.isArray(parsed) ? parsed : [parsed];
}

async function postMcp(body: unknown): Promise<{ response: Response; messages: JsonRpcMessage[] }> {
  const response = await fetchWorker(new Request("https://inner-lens.test/mcp", {
    method: "POST",
    headers: {
      accept: "application/json, text/event-stream",
      "content-type": "application/json",
      "mcp-protocol-version": protocolVersion,
    },
    body: JSON.stringify(body),
  }));
  return { response, messages: await readMcpMessages(response) };
}

async function initializeMcp(): Promise<{ response: Response; message: JsonRpcMessage }> {
  const { response, messages } = await postMcp({
    jsonrpc: "2.0",
    id: `initialize-${++requestId}`,
    method: "initialize",
    params: {
      protocolVersion,
      capabilities: {},
      clientInfo: { name: "inner-lens-conformance", version: "1" },
    },
  });
  expect(messages).toHaveLength(1);
  return { response, message: messages[0]! };
}

async function listMcpTools(): Promise<{ response: Response; message: JsonRpcMessage }> {
  const { response, messages } = await postMcp({
    jsonrpc: "2.0",
    id: `tools-list-${++requestId}`,
    method: "tools/list",
    params: {},
  });
  expect(messages).toHaveLength(1);
  return { response, message: messages[0]! };
}

async function callMcpTool(name: string, args: Record<string, unknown>) {
  const id = `tools-call-${++requestId}`;
  const { response, messages } = await postMcp({
    jsonrpc: "2.0",
    id,
    method: "tools/call",
    params: { name, arguments: args },
  });
  expect(messages).toHaveLength(1);
  expect(messages[0]).toMatchObject({ jsonrpc: "2.0", id });
  return { response, message: messages[0]! };
}

function successfulToolResult(message: JsonRpcMessage): Record<string, unknown> {
  expect(message.error).toBeUndefined();
  expect(message.result).toEqual(expect.objectContaining({
    content: expect.any(Array),
    structuredContent: expect.any(Object),
  }));
  expect(message.result).not.toHaveProperty("isError");
  return message.result!;
}

async function confirmedProfileArgs(args: Record<string, unknown>): Promise<Record<string, unknown>> {
  const confirmation = successfulToolResult((await callMcpTool("confirm_birth_details", args)).message);
  const { confirmationToken, resolvedFields } = confirmation.structuredContent as {
    confirmationToken: string;
    resolvedFields: { timezone: string; longitude?: number };
  };
  return {
    ...args,
    timezone: resolvedFields.timezone,
    longitude: resolvedFields.longitude,
    confirmationToken,
  };
}

async function confirmedCastingArgs(args: Record<string, unknown>): Promise<Record<string, unknown>> {
  const {
    question: _question,
    subjectName: _subjectName,
    confirmedQuestion: _confirmedQuestion,
    ...confirmationArgs
  } = args;
  const confirmation = successfulToolResult((await callMcpTool("confirm_casting_details", confirmationArgs)).message);
  const { confirmationToken, resolvedFields } = confirmation.structuredContent as {
    confirmationToken: string;
    resolvedFields: { timezone: string; longitude?: number };
  };
  return {
    ...args,
    timezone: resolvedFields.timezone,
    longitude: resolvedFields.longitude,
    confirmationToken,
  };
}

async function confirmedToolArgs(name: string, args: Record<string, unknown>): Promise<Record<string, unknown>> {
  return name === "generate_personal_profile" ? confirmedProfileArgs(args) : args;
}

const prohibitedRuntimeKeys = [
  "methodCards",
  "workflow",
  "vendoredSource",
  "referenceText",
  "reportGeneration",
  "omdsCatalog",
] as const;

describe("MCP transport conformance", () => {
  it("initializes through the exported stateless Worker", async () => {
    const { response, message } = await initializeMcp();
    expect(response.status).toBe(200);
    expect(message.result).toMatchObject({
      protocolVersion,
      serverInfo: { name: "inner-lens", version: "1.0.0" },
    });
  });

  it("publishes exactly the pinned sorted thirteen-tool inventory", async () => {
    const { response, message } = await listMcpTools();
    expect(response.status).toBe(200);
    const tools = (message.result as { tools: Array<{ name: string }> }).tools;
    expect(tools.map(({ name }) => name).sort()).toEqual(expectedTools);
    expect(expectedTools).toEqual([...expectedTools].sort());
  });

  it.each([
    [
      "calculate_liuyao_chart",
      {
        lines: [7, 7, 7, 7, 7, 7],
        question: "How should I approach this decision?",
        confirmedQuestion: true,
      },
      "liuyao",
      "omds.liuyao-reading.v1",
      "liuyao.school.jingfang-zengshan.v1",
    ],
    [
      "generate_personal_profile",
      { system: "bazi", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Ho_Chi_Minh", gender: "M" },
      "bazi",
      "omds.bazi-profile.v1",
      "bazi.school.ziping-structure.v1",
    ],
    [
      "generate_personal_profile",
      { system: "ziwei", birthDate: "1991-09-01", birthTime: "21:00", timezone: "Asia/Ho_Chi_Minh", gender: "M" },
      "ziwei",
      "omds.ziwei-profile.v1",
      "ziwei.school.zhongzhou.v1",
    ],
  ] as const)("calls %s for %s and returns a canonical transport result", async (
    name,
    args,
    system,
    schemaVersion,
    schoolProfileId,
  ) => {
    const { response, message } = await callMcpTool(name, await confirmedToolArgs(name, args));
    expect(response.status).toBe(200);
    const result = successfulToolResult(message);
    const structuredContent = result.structuredContent as Record<string, unknown>;
    expect(structuredContent).toMatchObject({
      system,
      schemaVersion,
      schoolProfileId,
      provenance: expect.arrayContaining([
        expect.objectContaining({
          sourceId: expect.any(String),
          locator: expect.any(String),
          revision: expect.any(String),
          note: expect.any(String),
        }),
      ]),
    });
    expect(result.content).toEqual([{ type: "text", text: JSON.stringify(structuredContent) }]);
    const serialized = JSON.stringify(message);
    for (const key of prohibitedRuntimeKeys) expect(serialized).not.toContain(`\"${key}\"`);
  });

  it.each([
    ["calculate_liuyao_chart", {
      lines: [7, 7, 7, 7, 7, 7],
      question: "How should I approach this decision?",
      confirmedQuestion: true,
    }],
    ["generate_personal_profile", { system: "bazi", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Ho_Chi_Minh", gender: "M" }],
    ["generate_personal_profile", { system: "ziwei", birthDate: "1991-09-01", birthTime: "21:00", timezone: "Asia/Ho_Chi_Minh", gender: "M" }],
  ] as const)("keeps repeat %s calls deterministic and mutation-isolated", async (name, args) => {
    const confirmedArgs = await confirmedToolArgs(name, args);
    const first = successfulToolResult((await callMcpTool(name, confirmedArgs)).message);
    const expected = structuredClone(first.structuredContent);
    (first.structuredContent as Record<string, unknown>).system = "mutated";

    const second = successfulToolResult((await callMcpTool(name, confirmedArgs)).message);
    expect(second.structuredContent).toEqual(expected);
    expect(second.structuredContent).not.toBe(first.structuredContent);
  });

  it("preserves cast_liuyao batch IDs and suppresses cast_liuyao notifications", async () => {
    const requestArgs = await confirmedCastingArgs({
      question: "What should I reflect on?",
      confirmedQuestion: true,
      castAtLocal: "2026-09-01T10:00:00",
      timezone: "Asia/Ho_Chi_Minh",
    });
    const notificationArgs = await confirmedCastingArgs({
      question: "Notification-only reflection",
      confirmedQuestion: true,
      castAtLocal: "2026-09-01T10:01:00",
      timezone: "Asia/Ho_Chi_Minh",
    });
    const { response, messages } = await postMcp([
      {
        jsonrpc: "2.0",
        id: "batch-cast-liuyao",
        method: "tools/call",
        params: { name: "cast_liuyao", arguments: requestArgs },
      },
      {
        jsonrpc: "2.0",
        method: "tools/call",
        params: { name: "cast_liuyao", arguments: notificationArgs },
      },
      {
        jsonrpc: "2.0",
        id: "batch-tools-list",
        method: "tools/list",
        params: {},
      },
    ]);

    expect(response.status).toBe(200);
    expect(messages).toHaveLength(2);
    expect(messages.find(({ id }) => id === "batch-cast-liuyao")).toMatchObject({
      jsonrpc: "2.0",
      id: "batch-cast-liuyao",
      result: {
        structuredContent: {
          system: "liuyao",
          schemaVersion: "omds.liuyao-reading.v1",
          castingMethod: "three-coins:web-crypto",
        },
      },
    });
    expect(messages.find(({ id }) => id === "batch-tools-list")).toMatchObject({
      jsonrpc: "2.0",
      id: "batch-tools-list",
      result: { tools: expect.any(Array) },
    });
  });
});

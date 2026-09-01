import type { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";

import { buildLiuyaoToolErrorResult } from "../calculators/liuyao/runtime-contract.js";
import { castLiuyaoRequestSchema, liuyaoRequestSchema } from "../tools/liuyao.js";

const requestSchemas = {
  cast_liuyao: castLiuyaoRequestSchema,
  calculate_liuyao_chart: liuyaoRequestSchema,
} as const;

type LiuyaoToolName = keyof typeof requestSchemas;

function isLiuyaoToolName(name: string): name is LiuyaoToolName {
  return Object.prototype.hasOwnProperty.call(requestSchemas, name);
}

type LiuyaoCallCandidate = {
  jsonrpc: "2.0";
  id: string | number;
  name: LiuyaoToolName;
  arguments: unknown;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function ownDataValue(value: Record<string, unknown>, key: string): { found: boolean; value?: unknown } {
  const descriptor = Object.getOwnPropertyDescriptor(value, key);
  if (descriptor === undefined) return { found: false };
  if (!("value" in descriptor)) return { found: false };
  return { found: true, value: descriptor.value };
}

/**
 * Recognize only the already parsed JSON-RPC shape that this compatibility
 * preflight owns. Accessors are never invoked; any ambiguous shape stays on
 * the SDK path.
 */
function readLiuyaoCallCandidate(message: unknown): LiuyaoCallCandidate | null {
  if (!isRecord(message)) return null;
  const jsonrpc = ownDataValue(message, "jsonrpc");
  const id = ownDataValue(message, "id");
  const method = ownDataValue(message, "method");
  const paramsProperty = ownDataValue(message, "params");
  if (
    jsonrpc.value !== "2.0"
    || !id.found
    || !(typeof id.value === "string" || (typeof id.value === "number" && Number.isInteger(id.value)))
    || method.value !== "tools/call"
    || !paramsProperty.found
    || !isRecord(paramsProperty.value)
  ) return null;

  const name = ownDataValue(paramsProperty.value, "name");
  if (typeof name.value !== "string" || !isLiuyaoToolName(name.value)) return null;
  const args = ownDataValue(paramsProperty.value, "arguments");
  return {
    jsonrpc: "2.0",
    id: id.value,
    name: name.value,
    arguments: args.found ? args.value : undefined,
  };
}

/**
 * Intercept only malformed Liuyao tool requests after HTTP/JSON-RPC parsing and
 * before McpServer's per-tool validation. Everything else keeps the SDK path.
 */
export function installLiuyaoCallPreflight(
  transport: WebStandardStreamableHTTPServerTransport,
): void {
  const sdkDispatch = transport.onmessage;

  transport.onmessage = (message, extra) => {
    const request = readLiuyaoCallCandidate(message);
    if (request === null) {
      sdkDispatch?.(message, extra);
      return;
    }

    let valid = false;
    try {
      valid = requestSchemas[request.name]
        .safeParse(request.arguments)
        .success;
    } catch {
      // A failed validator must still use the same allowlisted error envelope.
    }

    if (valid) {
      sdkDispatch?.(message, extra);
      return;
    }

    const result = buildLiuyaoToolErrorResult("LIUYAO_INVALID_INPUT");
    void transport.send({
      jsonrpc: request.jsonrpc,
      id: request.id,
      result,
    }).catch((error: unknown) => {
      transport.onerror?.(error instanceof Error ? error : new Error(String(error)));
    });
  };
}

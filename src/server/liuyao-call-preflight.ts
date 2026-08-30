import { CallToolRequestSchema, isJSONRPCRequest } from "@modelcontextprotocol/sdk/types.js";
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

/**
 * Intercept only malformed Liuyao tool requests after HTTP/JSON-RPC parsing and
 * before McpServer's per-tool validation. Everything else keeps the SDK path.
 */
export function installLiuyaoCallPreflight(
  transport: WebStandardStreamableHTTPServerTransport,
): void {
  const sdkDispatch = transport.onmessage;

  transport.onmessage = (message, extra) => {
    if (!isJSONRPCRequest(message) || message.method !== "tools/call") {
      sdkDispatch?.(message, extra);
      return;
    }

    const request = CallToolRequestSchema.safeParse(message);
    if (!request.success || !isLiuyaoToolName(request.data.params.name)) {
      sdkDispatch?.(message, extra);
      return;
    }

    let valid = false;
    try {
      valid = requestSchemas[request.data.params.name]
        .safeParse(request.data.params.arguments)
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
      jsonrpc: message.jsonrpc,
      id: message.id,
      result,
    }).catch((error: unknown) => {
      transport.onerror?.(error instanceof Error ? error : new Error(String(error)));
    });
  };
}

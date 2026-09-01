import type { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";

import {
  parsePrepareInterpretationInput,
  preparationUnavailableToolResult,
} from "../tools/prepare-interpretation.js";
import {
  parseValidateInterpretationReportInput,
  validationUnavailableToolResult,
} from "../tools/validate-interpretation-report.js";

type InterpretationToolName = "prepare_interpretation" | "validate_interpretation_report";

type PrepareCallCandidate = {
  jsonrpc: "2.0";
  id: string | number;
  name: InterpretationToolName;
  arguments: unknown;
};

type OwnDataValue =
  | { kind: "missing" }
  | { kind: "accessor" }
  | { kind: "value"; value: unknown };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function ownDataValue(value: Record<string, unknown>, key: string): OwnDataValue {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (descriptor === undefined) return { kind: "missing" };
    return "value" in descriptor ? { kind: "value", value: descriptor.value } : { kind: "accessor" };
  } catch {
    return { kind: "accessor" };
  }
}

/** Verify a parsed JSON value without invoking a getter or accepting an opaque object. */
function isPlainJsonData(value: unknown, seen = new Set<object>()): boolean {
  if (value === null || typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return true;
  }
  if (typeof value !== "object" || seen.has(value)) return false;
  try {
    const prototype = Object.getPrototypeOf(value);
    if (Array.isArray(value)) {
      if (prototype !== Array.prototype) return false;
      for (let index = 0; index < value.length; index += 1) {
        const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
        if (descriptor === undefined || !("value" in descriptor) || !descriptor.enumerable) return false;
        if (!isPlainJsonData(descriptor.value, seen)) return false;
      }
      return Reflect.ownKeys(value).every((key) => key === "length" || (
        typeof key === "string" && /^(?:0|[1-9]\d*)$/u.test(key) && Number(key) < value.length
      ));
    } else if (prototype !== Object.prototype) {
      return false;
    }
    seen.add(value);
    for (const key of Reflect.ownKeys(value)) {
      if (typeof key !== "string") return false;
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (descriptor === undefined || !("value" in descriptor) || !descriptor.enumerable) return false;
      if (!isPlainJsonData(descriptor.value, seen)) return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Recognize only an unambiguous parsed tools/call request for this tool. Any
 * accessor, proxy-like value, custom prototype, or malformed JSON-RPC shape
 * remains on the SDK path.
 */
function readPrepareCallCandidate(message: unknown): PrepareCallCandidate | null {
  if (!isRecord(message)) return null;
  const jsonrpc = ownDataValue(message, "jsonrpc");
  const id = ownDataValue(message, "id");
  const method = ownDataValue(message, "method");
  const params = ownDataValue(message, "params");
  if (
    jsonrpc.kind !== "value" || jsonrpc.value !== "2.0"
    || id.kind !== "value" || !(typeof id.value === "string" || (typeof id.value === "number" && Number.isInteger(id.value)))
    || method.kind !== "value" || method.value !== "tools/call"
    || params.kind !== "value" || !isRecord(params.value)
  ) return null;

  const name = ownDataValue(params.value, "name");
  const args = ownDataValue(params.value, "arguments");
  if (name.kind !== "value"
    || (name.value !== "prepare_interpretation" && name.value !== "validate_interpretation_report")
    || args.kind === "accessor") return null;
  if (args.kind === "value" && !isPlainJsonData(args.value)) return null;
  return {
    jsonrpc: "2.0",
    id: id.value,
    name: name.value,
    arguments: args.kind === "value" ? args.value : undefined,
  };
}

/**
 * Convert only malformed, unambiguous preparation calls into the fixed safe
 * tool result before McpServer emits a validation error containing request data.
 */
export function installPrepareInterpretationCallPreflight(
  transport: WebStandardStreamableHTTPServerTransport,
): void {
  const sdkDispatch = transport.onmessage;
  transport.onmessage = (message, extra) => {
    const request = readPrepareCallCandidate(message);
    if (request === null) {
      sdkDispatch?.(message, extra);
      return;
    }

    try {
      if (request.name === "prepare_interpretation") {
        parsePrepareInterpretationInput(request.arguments);
      } else {
        parseValidateInterpretationReportInput(request.arguments);
      }
      sdkDispatch?.(message, extra);
    } catch {
      void transport.send({
        jsonrpc: request.jsonrpc,
        id: request.id,
        result: request.name === "prepare_interpretation"
          ? preparationUnavailableToolResult()
          : validationUnavailableToolResult(),
      }).catch((error: unknown) => {
        transport.onerror?.(error instanceof Error ? error : new Error(String(error)));
      });
    }
  };
}

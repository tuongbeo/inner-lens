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
  unsafeArguments: boolean;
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

function safeRequestId(id: OwnDataValue): string | number {
  return id.kind === "value"
    && (typeof id.value === "string" || (typeof id.value === "number" && Number.isInteger(id.value)))
    ? id.value
    : 0;
}

function unsafeValidationCandidate(id: OwnDataValue): PrepareCallCandidate {
  return {
    jsonrpc: "2.0",
    id: safeRequestId(id),
    name: "validate_interpretation_report",
    arguments: undefined,
    unsafeArguments: true,
  };
}

/** Verify a parsed JSON value without invoking a getter or accepting an opaque object. */
function isPlainJsonData(value: unknown, seen = new Set<object>()): boolean {
  if (value === null || typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return true;
  }
  if (typeof value !== "object" || seen.has(value)) return false;
  try {
    const prototype = Object.getPrototypeOf(value);
    seen.add(value);
    if (Array.isArray(value)) {
      if (prototype !== Array.prototype) return false;
      const lengthDescriptor = Object.getOwnPropertyDescriptor(value, "length");
      if (lengthDescriptor === undefined || !("value" in lengthDescriptor)
        || typeof lengthDescriptor.value !== "number") return false;
      const length = lengthDescriptor.value;
      for (let index = 0; index < length; index += 1) {
        const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
        if (descriptor === undefined || !("value" in descriptor) || !descriptor.enumerable) return false;
        if (!isPlainJsonData(descriptor.value, seen)) return false;
      }
      return Reflect.ownKeys(value).every((key) => key === "length" || (
        typeof key === "string" && /^(?:0|[1-9]\d*)$/u.test(key) && Number(key) < length
      ));
    } else if (prototype !== Object.prototype) {
      return false;
    }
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

function isSafeJsonTransportEnvelope(value: unknown): boolean {
  if (!isPlainJsonData(value)) return false;
  try {
    // Accessors have already been rejected by descriptor traversal. Structured
    // clone rejects Proxy values anywhere in the otherwise JSON-shaped request.
    structuredClone(value);
    return true;
  } catch {
    return false;
  }
}

/**
 * Recognize a parsed interpretation tools/call request by own data descriptors.
 * An accessor in the envelope or tool name is an ambiguous protected call and
 * is owned here so the SDK cannot invoke it to select an interpretation tool.
 */
function readPrepareCallCandidate(message: unknown): PrepareCallCandidate | null {
  if (!isRecord(message)) return null;
  const jsonrpc = ownDataValue(message, "jsonrpc");
  const id = ownDataValue(message, "id");
  const method = ownDataValue(message, "method");
  const params = ownDataValue(message, "params");
  if (method.kind === "accessor") return unsafeValidationCandidate(id);
  if (method.kind !== "value" || method.value !== "tools/call") return null;
  if (jsonrpc.kind === "accessor" || id.kind === "accessor" || params.kind === "accessor") {
    return unsafeValidationCandidate(id);
  }
  if (
    jsonrpc.kind !== "value" || jsonrpc.value !== "2.0"
    || id.kind !== "value" || !(typeof id.value === "string" || (typeof id.value === "number" && Number.isInteger(id.value)))
    || method.kind !== "value" || method.value !== "tools/call"
    || params.kind !== "value" || !isRecord(params.value)
  ) return null;

  const name = ownDataValue(params.value, "name");
  const args = ownDataValue(params.value, "arguments");
  if (name.kind === "accessor") {
    return unsafeValidationCandidate(id);
  }
  if (name.kind !== "value"
    || (name.value !== "prepare_interpretation" && name.value !== "validate_interpretation_report")) return null;
  const unsafeArguments = args.kind === "accessor" || !isSafeJsonTransportEnvelope(message);
  return {
    jsonrpc: "2.0",
    id: id.value,
    name: name.value,
    arguments: args.kind === "value" ? args.value : undefined,
    unsafeArguments,
  };
}

/**
 * Convert malformed interpretation calls into their fixed safe tool result
 * before McpServer can inspect or echo validator argument data.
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
      if (request.unsafeArguments) throw new Error("Unsafe validator arguments.");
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

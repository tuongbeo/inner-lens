import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { parse } from "yaml";

import expectedTools from "../conformance/mcp/expected-tools.json";

type FoundationSmokeCallId = "health" | "initialize" | "initialized" | "tools-list" | "liuyao" | "bazi" | "ziwei";
type FetchImplementation = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;
type JsonObject = Record<string, unknown>;

const PROTOCOL_VERSION = "2025-06-18";
const RELEASE_VERSION = "0.3.0";

export interface FoundationSmokeResult {
  calls: Array<{
    id: FoundationSmokeCallId;
    passed: boolean;
    status: number;
  }>;
}

interface JsonRpcEnvelope {
  jsonrpc?: unknown;
  id?: unknown;
  error?: unknown;
  result?: unknown;
}

interface ReleaseEndpointRecord {
  preview?: { endpoint?: unknown };
  production?: { endpoint?: unknown };
}

function endpointUrls(endpoint: string): { health: string; mcp: string } {
  const normalized = endpoint.replace(/\/+$/, "");
  const base = normalized.endsWith("/mcp") ? normalized.slice(0, -4) : normalized;
  return { health: `${base}/health`, mcp: `${base}/mcp` };
}

function encodeConfirmationToken(system: "bazi" | "ziwei", issuedAt: number): string {
  const encoded = JSON.stringify({
    payload: {
      kind: "birth",
      system,
      birthDate: "2000-01-01",
      birthTime: "12:00",
      calendar: "gregorian",
      isLeapMonth: false,
      gender: "M",
      timezone: "UTC",
      timeBasis: "civil",
      dayBoundaryConvention: "civil-midnight",
    },
    issuedAt,
  });
  return Buffer.from(encoded, "utf8").toString("base64url");
}

async function parseJsonResponse(response: Response): Promise<unknown> {
  const text = await response.text();
  const payload = text.startsWith("event: message\ndata: ")
    ? text.slice("event: message\ndata: ".length).trim()
    : text;
  return JSON.parse(payload) as unknown;
}

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function rpcInit(body: JsonObject): RequestInit {
  return {
    method: "POST",
    headers: {
      accept: "application/json, text/event-stream",
      "content-type": "application/json",
      "mcp-protocol-version": PROTOCOL_VERSION,
    },
    body: JSON.stringify(body),
  };
}

async function rpcCall(
  fetchImpl: FetchImplementation,
  endpoint: string,
  id: FoundationSmokeCallId,
  method: string,
  params: JsonObject,
  validate: (result: JsonObject) => boolean,
): Promise<FoundationSmokeResult["calls"][number]> {
  let status = 0;
  try {
    const response = await fetchImpl(endpoint, rpcInit({ jsonrpc: "2.0", id, method, params }));
    status = response.status;
    const envelope = await parseJsonResponse(response) as JsonRpcEnvelope;
    const result = envelope.result;
    return {
      id,
      status,
      passed: response.ok
        && envelope.jsonrpc === "2.0"
        && envelope.id === id
        && envelope.error === undefined
        && isObject(result)
        && validate(result),
    };
  } catch {
    return { id, status, passed: false };
  }
}

async function initializedNotification(
  fetchImpl: FetchImplementation,
  endpoint: string,
): Promise<FoundationSmokeResult["calls"][number]> {
  let status = 0;
  try {
    const response = await fetchImpl(endpoint, rpcInit({
      jsonrpc: "2.0",
      method: "notifications/initialized",
      params: {},
    }));
    status = response.status;
    const body = await response.text();
    return { id: "initialized", status, passed: status === 202 && body.length === 0 };
  } catch {
    return { id: "initialized", status, passed: false };
  }
}

export async function runFoundationSmoke({
  endpoint,
  fetchImpl = fetch,
}: {
  endpoint: string;
  fetchImpl?: FetchImplementation;
}): Promise<FoundationSmokeResult> {
  const urls = endpointUrls(endpoint);
  const calls: FoundationSmokeResult["calls"] = [];

  try {
    const response = await fetchImpl(urls.health);
    const body = await parseJsonResponse(response) as { status?: unknown; service?: unknown; persistence?: unknown };
    calls.push({
      id: "health",
      status: response.status,
      passed: response.ok && body.status === "ok" && body.service === "inner-lens" && body.persistence === "none",
    });
  } catch {
    calls.push({ id: "health", status: 0, passed: false });
  }

  calls.push(await rpcCall(
    fetchImpl,
    urls.mcp,
    "initialize",
    "initialize",
    { protocolVersion: PROTOCOL_VERSION, capabilities: {}, clientInfo: { name: "foundation-release-smoke", version: "1" } },
    (result) => isObject(result.serverInfo)
      && result.protocolVersion === PROTOCOL_VERSION
      && result.serverInfo.name === "inner-lens"
      && result.serverInfo.version === RELEASE_VERSION,
  ));
  calls.push(await initializedNotification(fetchImpl, urls.mcp));
  calls.push(await rpcCall(
    fetchImpl,
    urls.mcp,
    "tools-list",
    "tools/list",
    {},
    (result) => {
      if (!Array.isArray(result.tools)
        || result.tools.some((tool) => !isObject(tool) || typeof tool.name !== "string")) {
        return false;
      }
      const names = result.tools.map((tool) => (tool as JsonObject).name as string).sort();
      return JSON.stringify(names) === JSON.stringify([...expectedTools].sort());
    },
  ));

  calls.push(await rpcCall(
    fetchImpl,
    urls.mcp,
    "liuyao",
    "tools/call",
    {
      name: "calculate_liuyao_chart",
      arguments: {
        lines: [7, 8, 9, 6, 7, 8],
        question: "Deterministic non-personal release smoke fixture.",
        confirmedQuestion: true,
      },
    },
    (result) => Array.isArray(result.content)
      && isObject(result.structuredContent)
      && result.structuredContent.system === "liuyao"
      && (result.isError === undefined || result.isError === false),
  ));

  const issuedAt = Date.now();
  for (const system of ["bazi", "ziwei"] as const) {
    calls.push(await rpcCall(
      fetchImpl,
      urls.mcp,
      system,
      "tools/call",
      {
        name: "generate_personal_profile",
        arguments: {
          system,
          birthDate: "2000-01-01",
          birthTime: "12:00",
          calendar: "gregorian",
          isLeapMonth: false,
          gender: "M",
          timezone: "UTC",
          timeBasis: "civil",
          dayBoundaryConvention: "civil-midnight",
          confirmationToken: encodeConfirmationToken(system, issuedAt),
        },
      },
      (result) => Array.isArray(result.content)
        && isObject(result.structuredContent)
        && result.structuredContent.system === system
        && (result.isError === undefined || result.isError === false),
    ));
  }

  return { calls };
}

async function runCli(args: string[]): Promise<void> {
  if (args.length !== 4 || args[0] !== "--release-record" || args[2] !== "--target"
    || (args[3] !== "preview" && args[3] !== "production")) {
    throw new Error("Usage: tsx scripts/smoke-foundation-release.ts --release-record <path> --target preview|production");
  }
  const releaseRecord = parse(readFileSync(resolve(args[1]!), "utf8")) as ReleaseEndpointRecord;
  const target = args[3];
  const endpoint = releaseRecord[target]?.endpoint;
  if (typeof endpoint !== "string" || !endpoint.startsWith("https://")) {
    throw new Error(`Foundation release ${target} endpoint is not recorded`);
  }
  const result = await runFoundationSmoke({ endpoint });
  console.log(JSON.stringify(result, null, 2));
  if (result.calls.some(({ passed }) => !passed)) process.exitCode = 1;
}

const isMainModule = process.argv[1] !== undefined
  && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isMainModule) {
  runCli(process.argv.slice(2)).catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}

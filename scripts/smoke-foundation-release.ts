import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { parse } from "yaml";

import expectedTools from "../conformance/mcp/expected-tools.json";

type FoundationSystem = "liuyao" | "bazi" | "ziwei";
type FoundationSmokeCallId = "health" | "initialize" | "initialized" | "tools-list"
  | FoundationSystem
  | `${FoundationSystem}-prepare`
  | `${FoundationSystem}-validate`;
type FetchImplementation = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;
type JsonObject = Record<string, unknown>;

const PROTOCOL_VERSION = "2025-06-18";
const RELEASE_VERSION = "0.3.0";
const REQUEST_TIMEOUT_MS = 10_000;

export interface FoundationSmokeResult {
  calls: FoundationSmokeCall[];
}

interface FoundationSmokeCall {
  id: FoundationSmokeCallId;
  passed: boolean;
  status: number;
}

interface RpcCallOutcome {
  call: FoundationSmokeCall;
  result?: JsonObject;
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

async function fetchWithTimeout(
  fetchImpl: FetchImplementation,
  input: string | URL | Request,
  init?: RequestInit,
): Promise<Response> {
  const controller = new AbortController();
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<Response>((_resolve, reject) => {
    timeoutId = setTimeout(() => {
      controller.abort();
      reject(new Error(`Foundation smoke request timed out after ${REQUEST_TIMEOUT_MS}ms`));
    }, REQUEST_TIMEOUT_MS);
  });
  try {
    return await Promise.race([
      fetchImpl(input, { ...init, signal: controller.signal }),
      timeout,
    ]);
  } finally {
    if (timeoutId !== undefined) clearTimeout(timeoutId);
  }
}

async function rpcCall(
  fetchImpl: FetchImplementation,
  endpoint: string,
  id: FoundationSmokeCallId,
  method: string,
  params: JsonObject,
  validate: (result: JsonObject) => boolean,
): Promise<RpcCallOutcome> {
  let status = 0;
  try {
    const response = await fetchImpl(endpoint, rpcInit({ jsonrpc: "2.0", id, method, params }));
    status = response.status;
    const envelope = await parseJsonResponse(response) as JsonRpcEnvelope;
    const result = envelope.result;
    const call = {
      id,
      status,
      passed: response.ok
        && envelope.jsonrpc === "2.0"
        && envelope.id === id
        && envelope.error === undefined
        && isObject(result)
        && validate(result),
    };
    return { call, ...(call.passed && isObject(result) ? { result } : {}) };
  } catch {
    return { call: { id, status, passed: false } };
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

function failedCall(id: FoundationSmokeCallId): FoundationSmokeCall {
  return { id, status: 0, passed: false };
}

function readingContract(system: FoundationSystem): JsonObject {
  return {
    requestType: system === "liuyao" ? "question" : "natal",
    domains: [system === "liuyao" ? "question" : "career"],
    targetPeriod: null,
    language: "en",
    schoolProfileId: system === "liuyao"
      ? "liuyao.school.jingfang-zengshan.v1"
      : system === "bazi"
        ? "bazi.school.ziping-structure.v1"
        : "ziwei.school.zhongzhou.v1",
  };
}

function calculatorCall(system: FoundationSystem, issuedAt: number): JsonObject {
  if (system === "liuyao") {
    return {
      name: "calculate_liuyao_chart",
      arguments: {
        lines: [7, 8, 9, 6, 7, 8],
        question: "Deterministic non-personal release smoke fixture.",
        confirmedQuestion: true,
      },
    };
  }
  return {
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
  };
}

function calculatorResultMatches(result: JsonObject, system: FoundationSystem): boolean {
  return Array.isArray(result.content)
    && isObject(result.structuredContent)
    && result.structuredContent.system === system
    && isObject(result.structuredContent.canonicalResult)
    && result.structuredContent.canonicalResult.system === system
    && (result.isError === undefined || result.isError === false);
}

function temporalBoundaryIsLimitationsOnly(value: unknown): boolean {
  if (!isObject(value)
    || !isObject(value.natal)
    || value.natal.available !== true
    || value.natal.reason !== null) return false;
  const requiredUnavailable = ["long-cycle", "annual", "monthly", "daily", "casting-moment"];
  return requiredUnavailable.every((layer) => {
    const capability = value[layer];
    return isObject(capability)
      && capability.available === false
      && typeof capability.reason === "string"
      && capability.reason.length > 0;
  }) && Object.entries(value).every(([layer, capability]) => layer === "natal"
    || (isObject(capability) && capability.available === false));
}

function hasExactKeys(value: JsonObject, expected: readonly string[]): boolean {
  const actual = Object.keys(value).sort();
  const wanted = [...expected].sort();
  return actual.length === wanted.length
    && actual.every((key, index) => key === wanted[index]);
}

function reportIsLimitationsOnly(
  report: unknown,
  system: FoundationSystem,
  calculationDigest: string,
): boolean {
  if (!isObject(report) || !hasExactKeys(report, [
    "schemaVersion",
    "calculationDigest",
    "calculationSchemaVersion",
    "system",
    "schoolProfileIds",
    "inputConfidence",
    "readingContract",
    "structuralDiagnosis",
    "domainAnalysis",
    "timeline",
    "scenarios",
    "recommendations",
    "limitations",
  ])) return false;
  return report.schemaVersion === "inner-lens.interpretation-report.v2"
    && report.system === system
    && report.calculationDigest === calculationDigest
    && typeof report.calculationSchemaVersion === "string"
    && Array.isArray(report.schoolProfileIds)
    && report.schoolProfileIds.length === 1
    && isObject(report.readingContract)
    && ["structuralDiagnosis", "domainAnalysis", "timeline", "scenarios", "recommendations"]
      .every((section) => Array.isArray(report[section]) && report[section].length === 0)
    && Array.isArray(report.limitations)
    && report.limitations.length > 0
    && report.limitations.every((limitation) => typeof limitation === "string" && limitation.length > 0);
}

function preparationResultMatches(result: JsonObject, system: FoundationSystem): boolean {
  const methodPlan = isObject(result.structuredContent)
    ? result.structuredContent.methodPlan
    : undefined;
  return Array.isArray(result.content)
    && isObject(result.structuredContent)
    && result.structuredContent.system === system
    && typeof result.structuredContent.preparedContextDigest === "string"
    && Array.isArray(methodPlan)
    && methodPlan.length > 0
    && methodPlan.every((method) => isObject(method) && method.status === "unavailable")
    && temporalBoundaryIsLimitationsOnly(result.structuredContent.temporalAvailability)
    && typeof result.structuredContent.calculationDigest === "string"
    && reportIsLimitationsOnly(
      result.structuredContent.reportScaffold,
      system,
      result.structuredContent.calculationDigest,
    )
    && (result.isError === undefined || result.isError === false);
}

function validationResultMatches(
  result: JsonObject,
  system: FoundationSystem,
  calculationDigest: string,
): boolean {
  const validation = result.structuredContent;
  return Array.isArray(result.content)
    && isObject(validation)
    && hasExactKeys(validation, [
      "schemaVersion",
      "calculationDigest",
      "valid",
      "attempt",
      "errors",
      "validatedReport",
      "nextAction",
    ])
    && validation.schemaVersion === "omds.interpretation-validation.v1"
    && validation.calculationDigest === calculationDigest
    && validation.valid === true
    && validation.attempt === 1
    && Array.isArray(validation.errors)
    && validation.errors.length === 0
    && validation.nextAction === "render-validated"
    && reportIsLimitationsOnly(validation.validatedReport, system, calculationDigest)
    && (result.isError === undefined || result.isError === false);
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
  const timedFetch: FetchImplementation = (input, init) => fetchWithTimeout(fetchImpl, input, init);

  try {
    const response = await timedFetch(urls.health);
    const body = await parseJsonResponse(response) as { status?: unknown; service?: unknown; persistence?: unknown };
    calls.push({
      id: "health",
      status: response.status,
      passed: response.ok && body.status === "ok" && body.service === "inner-lens" && body.persistence === "none",
    });
  } catch {
    calls.push({ id: "health", status: 0, passed: false });
  }

  const initialize = await rpcCall(
    timedFetch,
    urls.mcp,
    "initialize",
    "initialize",
    { protocolVersion: PROTOCOL_VERSION, capabilities: {}, clientInfo: { name: "foundation-release-smoke", version: "1" } },
    (result) => isObject(result.serverInfo)
      && result.protocolVersion === PROTOCOL_VERSION
      && result.serverInfo.name === "inner-lens"
      && result.serverInfo.version === RELEASE_VERSION,
  );
  calls.push(initialize.call);
  calls.push(await initializedNotification(timedFetch, urls.mcp));
  const toolsList = await rpcCall(
    timedFetch,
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
  );
  calls.push(toolsList.call);

  const issuedAt = Date.now();
  for (const system of ["liuyao", "bazi", "ziwei"] as const) {
    const calculation = await rpcCall(
      timedFetch,
      urls.mcp,
      system,
      "tools/call",
      calculatorCall(system, issuedAt),
      (result) => calculatorResultMatches(result, system),
    );
    calls.push(calculation.call);

    const calculatorStructuredContent = calculation.result?.structuredContent;
    const canonicalResult = isObject(calculatorStructuredContent)
      ? calculatorStructuredContent.canonicalResult
      : undefined;
    if (!isObject(canonicalResult)) {
      calls.push(failedCall(`${system}-prepare`), failedCall(`${system}-validate`));
      continue;
    }

    const contract = readingContract(system);
    const preparation = await rpcCall(
      timedFetch,
      urls.mcp,
      `${system}-prepare`,
      "tools/call",
      {
        name: "prepare_interpretation",
        arguments: { system, canonicalResult, readingContract: contract },
      },
      (result) => preparationResultMatches(result, system),
    );
    calls.push(preparation.call);

    const prepared = preparation.result?.structuredContent;
    if (!isObject(prepared)
      || typeof prepared.preparedContextDigest !== "string"
      || typeof prepared.calculationDigest !== "string"
      || !isObject(prepared.reportScaffold)) {
      calls.push(failedCall(`${system}-validate`));
      continue;
    }

    const validation = await rpcCall(
      timedFetch,
      urls.mcp,
      `${system}-validate`,
      "tools/call",
      {
        name: "validate_interpretation_report",
        arguments: {
          canonicalResult,
          readingContract: contract,
          preparedContextDigest: prepared.preparedContextDigest,
          report: prepared.reportScaffold,
          attempt: 1,
        },
      },
      (result) => validationResultMatches(result, system, prepared.calculationDigest as string),
    );
    calls.push(validation.call);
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

import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

import expectedTools from "../conformance/mcp/expected-tools.json";
import { SERVICE_VERSION } from "../src/version.js";

/**
 * Task 5 (Plan 5, Inner Lens integration and production release): the deterministic production
 * smoke sequence that gates promotion. This module never dials any endpoint by itself --
 * `plannedProductionSmoke()` is a pure, side-effect-free description of the exact sequence
 * (importable and testable with zero network access, per this task's authorized scope), and
 * `runProductionSmoke()` only ever performs real HTTP when a caller supplies a real `fetch` --
 * every test in this repository instead supplies an in-process `fetchImpl` (the Worker's own
 * `fetch` handler called as a plain function, matching every other end-to-end test in this
 * codebase -- see `test/e2e-liuyao-bazi-interpretation.test.ts`), never the platform `fetch`.
 *
 * Only the CLI entry point at the bottom of this file (`isMainModule`) ever uses the real `fetch`
 * default and only when a human explicitly runs `npm run smoke:production` (or `tsx
 * scripts/smoke-production-mcp.ts <endpoint>`) against a real endpoint -- this file is never
 * imported for that side effect, and `check:full-release` does not run it.
 */

export type ProductionSmokeOperation =
  | "health"
  | "initialize"
  | "tools/list"
  | "resources/list"
  | "calculator-smoke"
  | "prepare-smoke"
  | "invalid-report-smoke";

export interface ProductionSmokeStepPlan {
  operation: ProductionSmokeOperation;
  description: string;
}

export interface ProductionSmokeCallResult {
  /** Allowlisted metadata only -- see `redactSmokeArtifact` below. Never a request body, never
   *  birth data, never candidate report prose, never any nested structured payload. */
  operation: ProductionSmokeOperation;
  passed: boolean;
  status: number;
  detail: Record<string, string | number | boolean>;
}

export interface ProductionSmokeResult {
  /** The bare origin only (scheme + host), never the full endpoint with any path/query/hash --
   *  see `redactedEndpointOrigin`. */
  endpointOrigin: string;
  calls: ProductionSmokeCallResult[];
}

export type FetchImplementation = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

export const DEFAULT_PRODUCTION_ENDPOINT = "https://inner.lens.io.vn/mcp";
const PROTOCOL_VERSION = "2025-06-18";
const REQUEST_TIMEOUT_MS = 10_000;
const EXPECTED_RESOURCE_URIS = ["ui://widget/inner-lens-chart.html", "ui://widget/inner-lens-report.html"];

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * The exact, ordered, privacy-safe production smoke sequence. Pure and side-effect-free -- it
 * performs no I/O of any kind -- so it can be imported and asserted against with zero network
 * access, which is exactly how `test/release/production-smoke-script.test.ts` uses it.
 */
export async function plannedProductionSmoke(): Promise<ProductionSmokeStepPlan[]> {
  return [
    {
      operation: "health",
      description: "GET /health returns { status: \"ok\", service: \"inner-lens\", persistence: \"none\" }.",
    },
    {
      operation: "initialize",
      description: "The MCP initialize handshake returns the exact pinned protocol version and this release's server identity.",
    },
    {
      operation: "tools/list",
      description: "tools/list returns exactly this release's pinned tool-name set (conformance/mcp/expected-tools.json).",
    },
    {
      operation: "resources/list",
      description: "resources/list returns exactly this release's two published widget resources (chart, report).",
    },
    {
      operation: "calculator-smoke",
      description: "One deterministic, non-personal, synthetic-fixture calculator call per system (Liuyao, Bazi, Ziwei), verifying each returns a well-formed canonical result under its own system envelope.",
    },
    {
      operation: "prepare-smoke",
      description: "prepare_interpretation over each system's calculator result, verifying a deterministic, honestly-empty report scaffold and a real prepared-context digest.",
    },
    {
      operation: "invalid-report-smoke",
      description: "A fixed, deterministically invalid candidate report is rejected at attempt 1 into repair-once, then again at attempt 2 into render-facts-only -- never re-serving the rejected candidate's own content.",
    },
  ];
}

// -- privacy: redaction --------------------------------------------------------------------------

/**
 * Allowlisted, scalar-only, top-level keys a smoke result's own JSON-RPC result object is ever
 * allowed to contribute to a log entry. Anything not named here -- and every nested object or
 * array, unconditionally, regardless of its key name -- is dropped. This is where birth data and
 * candidate-report prose actually live in a real response (`structuredContent.canonicalResult`,
 * `structuredContent.report`, `structuredContent.validatedReport`, `structuredContent.fallback`,
 * ...), so dropping every nested value outright -- rather than trying to name every unsafe field
 * -- is what keeps this a real privacy property instead of a best-effort blocklist.
 */
const SAFE_SCALAR_KEYS = new Set([
  "schemaVersion",
  "system",
  "status",
  "service",
  "persistence",
  "protocolVersion",
  "calculationSchemaVersion",
  "calculationDigest",
  "preparedContextDigest",
  "valid",
  "attempt",
  "nextAction",
]);

/**
 * Reduces one raw JSON-RPC result object (or health-check body) to only its allowlisted scalar
 * top-level fields. This is the concrete redaction step: a request body is never passed in here at
 * all (the caller only ever redacts a *response*, and only ever a `result`, never `params`), and
 * this function itself further strips every nested value the response might still carry -- so even
 * a maximally adversarial response (one that stuffed birth data or prose into an allowlisted key
 * name) could only leak a scalar, never a nested object.
 */
export function redactSmokeArtifact(value: unknown): Record<string, string | number | boolean> {
  if (!isObject(value)) return {};
  const redacted: Record<string, string | number | boolean> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (!SAFE_SCALAR_KEYS.has(key)) continue;
    if (typeof entry !== "string" && typeof entry !== "number" && typeof entry !== "boolean") continue;
    redacted[key] = entry;
  }
  return redacted;
}

/** Distinct error codes only (never `message` or `path`, which could otherwise echo request shape). */
export function redactErrorCodes(errors: unknown): string[] {
  if (!Array.isArray(errors)) return [];
  const codes = errors
    .filter((entry): entry is JsonObject => isObject(entry) && typeof entry.code === "string")
    .map((entry) => entry.code as string);
  return [...new Set(codes)].sort();
}

/** Scheme + host only -- an endpoint's path, query, or hash never reaches a log line. */
export function redactedEndpointOrigin(endpoint: string): string {
  try {
    const url = new URL(endpoint);
    return `${url.protocol}//${url.host}`;
  } catch {
    return "invalid-endpoint";
  }
}

// -- transport plumbing ---------------------------------------------------------------------------

function endpointUrls(endpoint: string): { health: string; mcp: string } {
  const normalized = endpoint.replace(/\/+$/, "");
  const base = normalized.endsWith("/mcp") ? normalized.slice(0, -4) : normalized;
  return { health: `${base}/health`, mcp: `${base}/mcp` };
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
      reject(new Error(`Production smoke request timed out after ${REQUEST_TIMEOUT_MS}ms`));
    }, REQUEST_TIMEOUT_MS);
  });
  try {
    return await Promise.race([fetchImpl(input, { ...init, signal: controller.signal }), timeout]);
  } finally {
    if (timeoutId !== undefined) clearTimeout(timeoutId);
  }
}

async function parseJsonResponse(response: Response): Promise<unknown> {
  const text = await response.text();
  const payload = text.startsWith("event: message\ndata: ") ? text.slice("event: message\ndata: ".length).trim() : text;
  return payload.length === 0 ? {} : (JSON.parse(payload) as unknown);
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

interface RpcOutcome {
  status: number;
  passed: boolean;
  result?: JsonObject;
}

async function rpcCall(
  fetchImpl: FetchImplementation,
  mcpUrl: string,
  id: string,
  method: string,
  params: JsonObject,
  validate: (result: JsonObject) => boolean,
): Promise<RpcOutcome> {
  let status = 0;
  try {
    const response = await fetchWithTimeout(fetchImpl, mcpUrl, rpcInit({ jsonrpc: "2.0", id, method, params }));
    status = response.status;
    const envelope = await parseJsonResponse(response) as { jsonrpc?: unknown; id?: unknown; error?: unknown; result?: unknown };
    const result = envelope.result;
    const passed = response.ok && envelope.jsonrpc === "2.0" && envelope.id === id
      && envelope.error === undefined && isObject(result) && validate(result);
    return { status, passed, ...(passed && isObject(result) ? { result } : {}) };
  } catch {
    return { status, passed: false };
  }
}

// -- deterministic, non-personal synthetic fixtures ------------------------------------------------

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

const SMOKE_SYSTEMS = ["liuyao", "bazi", "ziwei"] as const;
type SmokeSystem = (typeof SMOKE_SYSTEMS)[number];

function calculatorCall(system: SmokeSystem, issuedAt: number): { name: string; arguments: JsonObject } {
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

function readingContract(system: SmokeSystem): JsonObject {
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

/** A fixed, deterministically invalid candidate: a report scaffold with a forbidden display-only
 *  evidence citation grafted on, guaranteed to fail schema validation the same way on every run. */
function deterministicallyInvalidCandidate(reportScaffold: JsonObject): JsonObject {
  return {
    ...reportScaffold,
    structuralDiagnosis: [{
      claimId: "smoke-invalid-claim",
      claimRuleId: "common.claim.smoke-fixture.v1",
      domain: "smoke",
      centralFinding: "Deterministic non-personal release smoke fixture.",
      supportingEvidence: [{
        evidenceId: "smoke-evidence",
        factPath: "display.smoke",
        canonicalIds: ["common.smoke.fixture"],
        methodCardId: "common.method.smoke-fixture.v1",
        claimRuleId: "common.claim.smoke-fixture.v1",
        temporalLayer: "natal",
        provenanceRef: "provenance[0]",
      }],
      counterEvidence: [],
      mechanism: "Deterministic non-personal release smoke fixture.",
      favorableExpression: "Deterministic non-personal release smoke fixture.",
      adverseExpression: "Deterministic non-personal release smoke fixture.",
      activationConditions: [],
      observableSignals: [],
      supportLevel: "exploratory",
      limitations: [],
    }],
  };
}

// -- the live sequence ------------------------------------------------------------------------------

export async function runProductionSmoke({
  endpoint,
  fetchImpl = fetch,
}: {
  endpoint: string;
  fetchImpl?: FetchImplementation;
}): Promise<ProductionSmokeResult> {
  const urls = endpointUrls(endpoint);
  const timedFetch: FetchImplementation = (input, init) => fetchWithTimeout(fetchImpl, input, init);
  const calls: ProductionSmokeCallResult[] = [];

  try {
    const response = await timedFetch(urls.health);
    const body = await parseJsonResponse(response);
    calls.push({
      operation: "health",
      status: response.status,
      passed: response.ok && isObject(body) && body.status === "ok" && body.service === "inner-lens" && body.persistence === "none",
      detail: redactSmokeArtifact(body),
    });
  } catch {
    calls.push({ operation: "health", status: 0, passed: false, detail: {} });
  }

  const initialize = await rpcCall(
    timedFetch,
    urls.mcp,
    "initialize",
    "initialize",
    { protocolVersion: PROTOCOL_VERSION, capabilities: {}, clientInfo: { name: "production-smoke", version: "1" } },
    (result) => isObject(result.serverInfo)
      && result.protocolVersion === PROTOCOL_VERSION
      && result.serverInfo.name === "inner-lens"
      && result.serverInfo.version === SERVICE_VERSION,
  );
  calls.push({
    operation: "initialize",
    status: initialize.status,
    passed: initialize.passed,
    detail: redactSmokeArtifact(initialize.result),
  });

  const toolsList = await rpcCall(timedFetch, urls.mcp, "tools-list", "tools/list", {}, (result) => {
    if (!Array.isArray(result.tools) || result.tools.some((tool) => !isObject(tool) || typeof tool.name !== "string")) {
      return false;
    }
    const names = result.tools.map((tool) => (tool as JsonObject).name as string).sort();
    return JSON.stringify(names) === JSON.stringify([...expectedTools].sort());
  });
  calls.push({
    operation: "tools/list",
    status: toolsList.status,
    passed: toolsList.passed,
    detail: { toolCount: Array.isArray(toolsList.result?.tools) ? toolsList.result!.tools.length : 0 },
  });

  const resourcesList = await rpcCall(timedFetch, urls.mcp, "resources-list", "resources/list", {}, (result) => {
    if (!Array.isArray(result.resources) || result.resources.some((r) => !isObject(r) || typeof r.uri !== "string")) {
      return false;
    }
    const uris = result.resources.map((r) => (r as JsonObject).uri as string).sort();
    return JSON.stringify(uris) === JSON.stringify([...EXPECTED_RESOURCE_URIS].sort());
  });
  calls.push({
    operation: "resources/list",
    status: resourcesList.status,
    passed: resourcesList.passed,
    detail: { resourceCount: Array.isArray(resourcesList.result?.resources) ? resourcesList.result!.resources.length : 0 },
  });

  const issuedAt = Date.now();
  const calculations = new Map<SmokeSystem, JsonObject>();
  let calculatorPassed = true;
  let calculatorStatus = 0;
  for (const system of SMOKE_SYSTEMS) {
    const outcome = await rpcCall(
      timedFetch,
      urls.mcp,
      `calculate-${system}`,
      "tools/call",
      calculatorCall(system, issuedAt),
      (result) => Array.isArray(result.content) && isObject(result.structuredContent)
        && result.structuredContent.system === system
        && isObject(result.structuredContent.canonicalResult)
        && result.structuredContent.canonicalResult.system === system
        && (result.isError === undefined || result.isError === false),
    );
    calculatorStatus = outcome.status;
    calculatorPassed &&= outcome.passed;
    const canonicalResult = outcome.result?.structuredContent?.canonicalResult;
    if (isObject(canonicalResult)) calculations.set(system, canonicalResult);
  }
  calls.push({
    operation: "calculator-smoke",
    status: calculatorStatus,
    passed: calculatorPassed && calculations.size === SMOKE_SYSTEMS.length,
    detail: { systemsCalculated: calculations.size },
  });

  let preparePassed = true;
  let prepareStatus = 0;
  let invalidReportCandidate: { canonicalResult: JsonObject; contract: JsonObject; preparedContextDigest: string; reportScaffold: JsonObject } | undefined;
  for (const system of SMOKE_SYSTEMS) {
    const canonicalResult = calculations.get(system);
    if (canonicalResult === undefined) {
      preparePassed = false;
      continue;
    }
    const contract = readingContract(system);
    const outcome = await rpcCall(
      timedFetch,
      urls.mcp,
      `prepare-${system}`,
      "tools/call",
      { name: "prepare_interpretation", arguments: { system, canonicalResult, readingContract: contract } },
      (result) => Array.isArray(result.content) && isObject(result.structuredContent)
        && result.structuredContent.system === system
        && typeof result.structuredContent.preparedContextDigest === "string"
        && isObject(result.structuredContent.reportScaffold)
        && (result.isError === undefined || result.isError === false),
    );
    prepareStatus = outcome.status;
    preparePassed &&= outcome.passed;
    const prepared = outcome.result?.structuredContent;
    if (system === "bazi" && isObject(prepared) && typeof prepared.preparedContextDigest === "string" && isObject(prepared.reportScaffold)) {
      invalidReportCandidate = {
        canonicalResult,
        contract,
        preparedContextDigest: prepared.preparedContextDigest,
        reportScaffold: prepared.reportScaffold,
      };
    }
  }
  calls.push({ operation: "prepare-smoke", status: prepareStatus, passed: preparePassed, detail: {} });

  if (invalidReportCandidate === undefined) {
    calls.push({ operation: "invalid-report-smoke", status: 0, passed: false, detail: {} });
  } else {
    const candidate = deterministicallyInvalidCandidate(invalidReportCandidate.reportScaffold);
    const attemptOne = await rpcCall(
      timedFetch,
      urls.mcp,
      "invalid-report-attempt-1",
      "tools/call",
      {
        name: "validate_interpretation_report",
        arguments: {
          canonicalResult: invalidReportCandidate.canonicalResult,
          readingContract: invalidReportCandidate.contract,
          preparedContextDigest: invalidReportCandidate.preparedContextDigest,
          report: candidate,
          attempt: 1,
        },
      },
      (result) => isObject(result.structuredContent)
        && result.structuredContent.valid === false
        && result.structuredContent.attempt === 1
        && result.structuredContent.nextAction === "repair-once"
        && (result.isError === undefined || result.isError === false),
    );
    const attemptTwo = await rpcCall(
      timedFetch,
      urls.mcp,
      "invalid-report-attempt-2",
      "tools/call",
      {
        name: "validate_interpretation_report",
        arguments: {
          canonicalResult: invalidReportCandidate.canonicalResult,
          readingContract: invalidReportCandidate.contract,
          preparedContextDigest: invalidReportCandidate.preparedContextDigest,
          report: candidate,
          attempt: 2,
        },
      },
      (result) => isObject(result.structuredContent)
        && result.structuredContent.valid === false
        && result.structuredContent.attempt === 2
        && result.structuredContent.nextAction === "render-facts-only"
        && (result.isError === undefined || result.isError === false),
    );
    calls.push({
      operation: "invalid-report-smoke",
      status: attemptTwo.status,
      passed: attemptOne.passed && attemptTwo.passed,
      detail: {
        attempt1ErrorCodes: redactErrorCodes((attemptOne.result?.structuredContent as JsonObject | undefined)?.errors).join(","),
        attempt2ErrorCodes: redactErrorCodes((attemptTwo.result?.structuredContent as JsonObject | undefined)?.errors).join(","),
      },
    });
  }

  return { endpointOrigin: redactedEndpointOrigin(endpoint), calls };
}

async function runCli(args: string[]): Promise<void> {
  const endpoint = args[0] ?? DEFAULT_PRODUCTION_ENDPOINT;
  if (!endpoint.startsWith("https://")) {
    throw new Error("Usage: tsx scripts/smoke-production-mcp.ts [https://endpoint/mcp] (defaults to the pinned production endpoint)");
  }
  const result = await runProductionSmoke({ endpoint });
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

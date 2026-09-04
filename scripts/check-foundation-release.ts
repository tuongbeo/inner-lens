import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { parse } from "yaml";

type ReleaseStatus = "pending" | "passed" | "failed";
export type FoundationReleasePhase = "candidate" | "preview" | "production";
type FoundationReleaseCheckPhase = FoundationReleasePhase | "current";
type FoundationSystem = "liuyao" | "bazi" | "ziwei";

export interface SelectedAppResultV1 {
  system: FoundationSystem;
  conversationEvidenceRef: string;
  toolName: "calculate_liuyao_chart" | "generate_personal_profile";
  observedResultKind: "limitations-only" | "facts-only";
  verifiedAt: string;
}

export interface FoundationReleaseRecordV1 {
  schemaVersion: "inner-lens.foundation-release-record.v1";
  releaseVersion: "0.3.0";
  channel: "foundation-private-beta";
  candidateCommit: "pending" | string;
  compatibilityDigest: string;
  preview: {
    status: ReleaseStatus;
    versionId?: string;
    endpoint?: string;
    verifiedAt?: string;
    transportSmokeEvidenceRef?: string;
  };
  production: {
    status: ReleaseStatus;
    versionId?: string;
    endpoint?: string;
    promotedAt?: string;
    rollbackVersionId?: string;
    verifiedAt?: string;
    transportSmokeEvidenceRef?: string;
  };
  selectedApp: {
    status: ReleaseStatus;
    results: SelectedAppResultV1[];
  };
}

type JsonObject = Record<string, unknown>;

const RELEASE_RECORD = join("standards", "releases", "foundation-private-beta-0.3.0.yaml");
const RELEASE_SCHEMA = join("standards", "schemas", "foundation-release-record.schema.json");
const RELEASE_SCHEMA_ID = "https://inner.lens/omds/schemas/foundation-release-record.schema.json";
const COMPATIBILITY_SOURCE = join("compatibility", "inner-lens-compatibility.yaml");
const MODULE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const MODULE_RELEASE_SCHEMA = join(MODULE_ROOT, RELEASE_SCHEMA);
const COMMIT_PATTERN = /^[0-9a-f]{40}$/;
const DIGEST_PATTERN = /^sha256:[0-9a-f]{64}$/;
const PREVIEW_SMOKE_REF_PATTERN = /^transport-smoke:preview:sha256:[0-9a-f]{64}$/;
const PRODUCTION_SMOKE_REF_PATTERN = /^transport-smoke:production:sha256:[0-9a-f]{64}$/;
const CONVERSATION_REF_PATTERN = /^chatgpt:new-chat:(liuyao|bazi|ziwei):sha256:[0-9a-f]{64}$/;
const PRODUCTION_MCP_ENDPOINT = "https://inner.lens.io.vn/mcp";
const SYSTEMS = ["liuyao", "bazi", "ziwei"] as const;
const FORBIDDEN_METADATA_KEYS = new Set([
  "accesstoken",
  "birthdate",
  "credential",
  "credentials",
  "name",
  "password",
  "privateevidencepath",
  "prompt",
  "question",
  "response",
  "secret",
  "subjectname",
  "token",
  "toolarguments",
  "transcript",
  "transcriptbody",
]);
const SECRET_VALUE = /(?:-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\bsk-(?:proj-)?[A-Za-z0-9_-]{16,}\b|\bgithub_pat_[A-Za-z0-9_]{16,}\b|\bgh[pousr]_[A-Za-z0-9]{20,}\b|\bxox[baprs]-[A-Za-z0-9-]{16,}\b|\bAKIA[A-Z0-9]{16}\b|\bBearer\s+[A-Za-z0-9._~+/=-]{8,})/i;
const PRIVATE_PATH = /^(?:file:\/\/|\.{1,2}\/|\/|[A-Za-z]:[\\/])|(?:^|[\\/])(?:Users|home|private|tmp)[\\/]/i;

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function assertMetadataOnly(value: unknown): void {
  if (Array.isArray(value)) {
    for (const entry of value) assertMetadataOnly(entry);
    return;
  }
  if (!isObject(value)) {
    if (typeof value === "string" && (SECRET_VALUE.test(value) || PRIVATE_PATH.test(value))) {
      throw new Error("Foundation release evidence must be metadata only; opaque references cannot contain secrets or private evidence paths");
    }
    return;
  }
  for (const [key, entry] of Object.entries(value)) {
    const normalizedKey = key.replace(/[^a-z0-9]/gi, "").toLowerCase();
    if (FORBIDDEN_METADATA_KEYS.has(normalizedKey)) {
      throw new Error(`Foundation release evidence must be metadata only; ${key} is forbidden`);
    }
    assertMetadataOnly(entry);
  }
}

function assertRecordSchema(
  value: unknown,
  schemaFile: string,
): asserts value is FoundationReleaseRecordV1 {
  const schema = JSON.parse(readFileSync(schemaFile, "utf8")) as JsonObject;
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  addFormats(ajv);
  ajv.addSchema(schema);
  const validate = ajv.getSchema(RELEASE_SCHEMA_ID);
  if (!validate || !validate(value)) {
    const details = validate?.errors
      ?.map((error) => `${error.instancePath || "/"} ${error.message ?? "is invalid"}`)
      .join("; ");
    throw new Error(`Foundation release record schema mismatch: ${details ?? "validator unavailable"}`);
  }
}

function assertOpaqueReference(value: unknown, pattern: RegExp, label: string): void {
  if (typeof value === "string" && !pattern.test(value)) {
    throw new Error(`Foundation release evidence must be metadata only; ${label} must be a bounded opaque reference`);
  }
}

function assertPreviewEndpointSafety(value: unknown): void {
  if (typeof value !== "string") return;
  try {
    const endpoint = new URL(value);
    if (endpoint.protocol !== "https:" || endpoint.username !== "" || endpoint.password !== ""
      || endpoint.search !== "" || endpoint.hash !== ""
      || !["/", "/mcp", "/mcp/"].includes(endpoint.pathname)) {
      throw new Error("unsafe preview endpoint");
    }
  } catch {
    throw new Error("Foundation release evidence must be metadata only; preview endpoint must be a clean HTTPS origin or /mcp URL");
  }
}

function assertEvidenceFieldSafety(record: unknown): void {
  if (!isObject(record)) return;
  if (isObject(record.preview)) {
    assertPreviewEndpointSafety(record.preview.endpoint);
    assertOpaqueReference(
      record.preview.transportSmokeEvidenceRef,
      PREVIEW_SMOKE_REF_PATTERN,
      "preview.transportSmokeEvidenceRef",
    );
  }
  if (isObject(record.production)) {
    assertOpaqueReference(
      record.production.transportSmokeEvidenceRef,
      PRODUCTION_SMOKE_REF_PATTERN,
      "production.transportSmokeEvidenceRef",
    );
    if (typeof record.production.endpoint === "string"
      && record.production.endpoint !== PRODUCTION_MCP_ENDPOINT) {
      throw new Error(`Foundation release production endpoint must be exactly ${PRODUCTION_MCP_ENDPOINT}`);
    }
  }
  if (!isObject(record.selectedApp) || !Array.isArray(record.selectedApp.results)) return;
  for (const result of record.selectedApp.results) {
    if (!isObject(result)) continue;
    assertOpaqueReference(
      result.conversationEvidenceRef,
      CONVERSATION_REF_PATTERN,
      "selectedApp.conversationEvidenceRef",
    );
  }
}

function assertExactKeys(value: unknown, expected: readonly string[], label: string): asserts value is JsonObject {
  if (!isObject(value)) {
    throw new Error(`Foundation release record ${label} must be an object`);
  }
  const actual = Object.keys(value).sort();
  const wanted = [...expected].sort();
  if (actual.length !== wanted.length || actual.some((key, index) => key !== wanted[index])) {
    throw new Error(`Foundation release evidence must be metadata only; ${label} contains unsupported fields`);
  }
}

function assertHttps(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.startsWith("https://")) {
    throw new Error(`Foundation release record ${label} must be an HTTPS URL`);
  }
}

function assertNonempty(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(`Foundation release record ${label} is required`);
  }
}

function assertTimestamp(value: unknown, label: string): asserts value is string {
  assertNonempty(value, label);
  if (!Number.isFinite(Date.parse(value))) {
    throw new Error(`Foundation release record ${label} must be an ISO timestamp`);
  }
}

function assertPendingSection(section: JsonObject, label: string, keys: readonly string[]): void {
  assertExactKeys(section, keys, label);
  if (section.status !== "pending") {
    throw new Error(`Foundation release ${label} must remain pending in this phase`);
  }
}

function assertPreviewPassed(preview: JsonObject): void {
  assertExactKeys(
    preview,
    ["status", "versionId", "endpoint", "verifiedAt", "transportSmokeEvidenceRef"],
    "preview",
  );
  if (preview.status !== "passed") throw new Error("Foundation release preview transport smoke must be passed");
  assertNonempty(preview.versionId, "preview.versionId");
  assertHttps(preview.endpoint, "preview.endpoint");
  assertTimestamp(preview.verifiedAt, "preview.verifiedAt");
  assertNonempty(preview.transportSmokeEvidenceRef, "preview.transportSmokeEvidenceRef");
}

function assertProductionPassed(production: JsonObject): void {
  assertExactKeys(
    production,
    ["status", "versionId", "endpoint", "promotedAt", "rollbackVersionId", "verifiedAt", "transportSmokeEvidenceRef"],
    "production",
  );
  if (production.status !== "passed") throw new Error("Foundation release production transport smoke must be passed");
  assertNonempty(production.versionId, "production.versionId");
  if (production.endpoint !== PRODUCTION_MCP_ENDPOINT) {
    throw new Error(`Foundation release production endpoint must be exactly ${PRODUCTION_MCP_ENDPOINT}`);
  }
  assertTimestamp(production.promotedAt, "production.promotedAt");
  assertNonempty(production.rollbackVersionId, "production.rollbackVersionId");
  assertTimestamp(production.verifiedAt, "production.verifiedAt");
  assertNonempty(production.transportSmokeEvidenceRef, "production.transportSmokeEvidenceRef");
}

function assertSelectedAppPassed(selectedApp: JsonObject): void {
  assertExactKeys(selectedApp, ["status", "results"], "selectedApp");
  const results = selectedApp.results;
  const systems = Array.isArray(results)
    ? new Set(results.flatMap((result) => isObject(result) && typeof result.system === "string" ? [result.system] : []))
    : new Set<string>();
  if (selectedApp.status !== "passed" || !Array.isArray(results) || results.length !== 3
    || !SYSTEMS.every((system) => systems.has(system)) || systems.size !== 3) {
    throw new Error("Production selected-App evidence must include real liuyao, bazi, ziwei results");
  }
  for (const result of results as unknown[]) {
    assertExactKeys(
      result,
      ["system", "conversationEvidenceRef", "toolName", "observedResultKind", "verifiedAt"],
      "selectedApp result",
    );
    const system = result.system as FoundationSystem;
    const expectedTool = system === "liuyao" ? "calculate_liuyao_chart" : "generate_personal_profile";
    if (result.toolName !== expectedTool) {
      throw new Error(`Selected-App ${system} evidence must name its real calculation tool`);
    }
    if (result.observedResultKind !== "limitations-only" && result.observedResultKind !== "facts-only") {
      throw new Error(`Selected-App ${system} evidence must record a fail-closed result kind`);
    }
    assertNonempty(result.conversationEvidenceRef, `selectedApp.${system}.conversationEvidenceRef`);
    const conversationRef = CONVERSATION_REF_PATTERN.exec(result.conversationEvidenceRef);
    if (conversationRef?.[1] !== system) {
      throw new Error(`Selected-App ${system} evidence must use its matching bounded opaque reference`);
    }
    assertTimestamp(result.verifiedAt, `selectedApp.${system}.verifiedAt`);
  }
}

export function assertFoundationReleaseRecord(
  record: FoundationReleaseRecordV1,
  phase: FoundationReleasePhase,
): void {
  assertMetadataOnly(record);
  assertEvidenceFieldSafety(record);
  assertRecordSchema(record, MODULE_RELEASE_SCHEMA);
  assertExactKeys(
    record,
    ["schemaVersion", "releaseVersion", "channel", "candidateCommit", "compatibilityDigest", "preview", "production", "selectedApp"],
    "root",
  );
  if (record.schemaVersion !== "inner-lens.foundation-release-record.v1"
    || record.releaseVersion !== "0.3.0"
    || record.channel !== "foundation-private-beta"
    || !DIGEST_PATTERN.test(record.compatibilityDigest)) {
    throw new Error("Foundation release record core identity is invalid");
  }
  if (record.candidateCommit !== "pending" && !COMMIT_PATTERN.test(record.candidateCommit)) {
    throw new Error("Foundation release candidateCommit must be pending or an exact commit");
  }

  if (phase === "candidate") {
    assertPendingSection(record.preview, "preview", ["status"]);
    assertPendingSection(record.production, "production", ["status"]);
    assertPendingSection(record.selectedApp, "selectedApp", ["status", "results"]);
    if (record.selectedApp.results.length !== 0) {
      throw new Error("Foundation release selected-App results must be empty while pending");
    }
    return;
  }

  if (record.candidateCommit === "pending") {
    throw new Error(`${phase} release evidence requires an exact candidate commit`);
  }
  assertPreviewPassed(record.preview);

  if (phase === "preview") {
    assertPendingSection(record.production, "production", ["status"]);
    assertPendingSection(record.selectedApp, "selectedApp", ["status", "results"]);
    if (record.selectedApp.results.length !== 0) {
      throw new Error("Foundation release selected-App results must be empty while pending");
    }
    return;
  }

  assertProductionPassed(record.production);
  if (record.production.versionId !== record.preview.versionId) {
    throw new Error("Foundation release production version must equal the accepted preview version");
  }
  if (record.production.rollbackVersionId === record.production.versionId) {
    throw new Error("Foundation release rollback version must be different from the production version");
  }
  assertSelectedAppPassed(record.selectedApp);
}

export function loadFoundationReleaseRecord(rootDir: string): FoundationReleaseRecordV1 {
  const source = parse(readFileSync(join(rootDir, RELEASE_RECORD), "utf8")) as unknown;
  assertRecordSchema(source, join(rootDir, RELEASE_SCHEMA));
  return source;
}

function sha256Source(rootDir: string, filename: string): string {
  return `sha256:${createHash("sha256").update(readFileSync(join(rootDir, filename))).digest("hex")}`;
}

function readJson(rootDir: string, filename: string): JsonObject {
  const value = JSON.parse(readFileSync(join(rootDir, filename), "utf8")) as unknown;
  if (!isObject(value)) throw new Error(`Foundation release local artifact ${filename} must be an object`);
  return value;
}

function assertLocalReleasePins(rootDir: string, record: FoundationReleaseRecordV1, phase: FoundationReleasePhase): void {
  const compatibility = parse(readFileSync(join(rootDir, COMPATIBILITY_SOURCE), "utf8")) as unknown;
  if (!isObject(compatibility) || !isObject(compatibility.releasePolicy)
    || !isObject(compatibility.worker) || !isObject(compatibility.plugin)) {
    throw new Error("Foundation release compatibility manifest is invalid");
  }
  const pkg = readJson(rootDir, "package.json");
  const plugin = readJson(rootDir, join(".codex-plugin", "plugin.json"));
  if (pkg.version !== record.releaseVersion || plugin.version !== record.releaseVersion
    || compatibility.worker.version !== record.releaseVersion
    || compatibility.plugin.version !== record.releaseVersion) {
    throw new Error("Foundation release version is not pinned across package, Plugin, and compatibility");
  }
  if (compatibility.releasePolicy.channel !== record.channel) {
    throw new Error("Foundation release channel differs from compatibility policy");
  }
  if (sha256Source(rootDir, COMPATIBILITY_SOURCE) !== record.compatibilityDigest) {
    throw new Error("Foundation release compatibilityDigest does not match the compatibility manifest");
  }
  if (phase !== "candidate") {
    execFileSync("git", ["cat-file", "-e", `${record.candidateCommit}^{commit}`], {
      cwd: rootDir,
      stdio: "ignore",
    });
  }
}

export function resolveFoundationReleasePhase(record: FoundationReleaseRecordV1): FoundationReleasePhase {
  if (record.production.status !== "pending" || record.selectedApp.status !== "pending"
    || record.selectedApp.results.length > 0) {
    return "production";
  }
  return record.preview.status === "pending" ? "candidate" : "preview";
}

/**
 * This checked-in record (`standards/releases/foundation-private-beta-0.3.0.yaml`) tracks exactly
 * one specific past release: its own `releaseVersion`/`channel` are pinned as literal `const`
 * values by `standards/schemas/foundation-release-record.schema.json`, and its whole point --
 * including `scripts/smoke-foundation-release.ts`'s live transport smoke test -- is to verify that
 * *that* release's `foundation-private-beta` promise (every method capability stays unavailable)
 * held. Once the live compatibility manifest's release channel has moved to a different channel
 * (as Task 1 of the integration-release plan does, to `full-interpretation`), a newer release has
 * superseded this one -- and it was superseded before ever reaching `preview` or `production`
 * (this checked-in record's own evidence stays entirely `pending`). This record's evidence remains
 * a frozen, valid historical artifact of that past (never-deployed) beta candidate, but it no
 * longer describes what "the current release" is, so `--phase current` must stop treating a
 * version/channel mismatch against it as a release regression. Explicit `--phase
 * candidate|preview|production` invocations (auditing this specific historical record directly)
 * are completely unaffected and still validate its evidence exactly as before.
 */
export function isFoundationReleaseChannelRetired(rootDir: string, record: FoundationReleaseRecordV1): boolean {
  const compatibility = parse(readFileSync(join(rootDir, COMPATIBILITY_SOURCE), "utf8")) as unknown;
  if (!isObject(compatibility) || !isObject(compatibility.releasePolicy)) {
    throw new Error("Foundation release compatibility manifest is invalid");
  }
  return compatibility.releasePolicy.channel !== record.channel;
}

export function checkFoundationRelease(rootDir: string, phase: FoundationReleaseCheckPhase): FoundationReleaseRecordV1 {
  const record = loadFoundationReleaseRecord(rootDir);
  if (phase === "current" && isFoundationReleaseChannelRetired(rootDir, record)) {
    return record;
  }
  const resolvedPhase = phase === "current" ? resolveFoundationReleasePhase(record) : phase;
  assertFoundationReleaseRecord(record, resolvedPhase);
  assertLocalReleasePins(rootDir, record, resolvedPhase);
  return record;
}

function runCli(args: string[]): void {
  if (args.length !== 2 || args[0] !== "--phase"
    || !["candidate", "preview", "production", "current"].includes(args[1]!)) {
    throw new Error("Usage: tsx scripts/check-foundation-release.ts --phase candidate|preview|production|current");
  }
  const phase = args[1] as FoundationReleaseCheckPhase;
  const record = checkFoundationRelease(process.cwd(), phase);
  if (phase === "current" && isFoundationReleaseChannelRetired(process.cwd(), record)) {
    console.log(
      `Foundation release ${record.releaseVersion} (${record.channel}) is retired; `
      + "the live compatibility manifest has moved to a different release channel.",
    );
    return;
  }
  const resolvedPhase = phase === "current" ? resolveFoundationReleasePhase(record) : phase;
  console.log(`Foundation release ${resolvedPhase} evidence: PASS`);
}

const isMainModule = process.argv[1] !== undefined
  && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isMainModule) {
  try {
    runCli(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

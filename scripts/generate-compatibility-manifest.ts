import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import Ajv2020 from "ajv/dist/2020.js";
import { parse } from "yaml";

import { omdsCatalogData } from "../src/standards/generated/omds-catalog.js";
import { loadMethodActivationRegistry } from "../src/standards/method-activation.js";
import {
  WIDGET_RENDERER_VERSION,
  WORKER_RELEASE_VERSION,
} from "../src/version.js";

type JsonObject = Record<string, unknown>;
type ImpactOwner = "shared" | "liuyao" | "bazi" | "ziwei" | "synthesis" | "widget";
type ArtifactVersion = number | string;

export interface CompatibilityArtifactRecord {
  state: "active" | "unavailable";
  version?: ArtifactVersion;
  impact: ImpactOwner;
}

export interface CompatibilityManifestV1 {
  schemaVersion: "omds.compatibility-manifest.v1";
  version: 1;
  worker: CompatibilityArtifactRecord;
  plugin: CompatibilityArtifactRecord;
  report: CompatibilityArtifactRecord;
  runtimeManifest: CompatibilityArtifactRecord;
  widget: CompatibilityArtifactRecord;
  calculators: Record<string, CompatibilityArtifactRecord>;
  schemas: Record<string, CompatibilityArtifactRecord>;
  temporalSchemas: Record<string, CompatibilityArtifactRecord>;
  schools: Record<string, CompatibilityArtifactRecord>;
  methods: Record<string, CompatibilityArtifactRecord>;
  skills: Record<string, CompatibilityArtifactRecord>;
}

const COMPATIBILITY_SOURCE = join("compatibility", "inner-lens-compatibility.yaml");
const COMPATIBILITY_SCHEMA = join("standards", "schemas", "compatibility-manifest.schema.json");
const GENERATED_MANIFEST = join("src", "standards", "generated", "compatibility-manifest.ts");
const COMPATIBILITY_SCHEMA_ID = "https://inner.lens/omds/schemas/compatibility-manifest.schema.json";
const PACKAGE_JSON = "package.json";
const PLUGIN_PACKAGE_JSON = join(".codex-plugin", "plugin.json");
const REQUIRED_SKILLS = [
  "interpret-bazi",
  "interpret-liuyao",
  "interpret-ziwei",
  "synthesize-metaphysics",
] as const;
const CALCULATION_SCHEMA_VERSIONS = {
  bazi: "omds.bazi-profile.v1",
  liuyao: "omds.liuyao-reading.v1",
  ziwei: "omds.ziwei-profile.v1",
} as const;
const SYSTEM_IMPACT: Record<string, ImpactOwner> = {
  bazi: "bazi",
  liuyao: "liuyao",
  ziwei: "ziwei",
};

function assertObject(value: unknown, label: string): asserts value is JsonObject {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`Compatibility mismatch: ${label} must be an object`);
  }
}

function parseManifestSource(rootDir: string): CompatibilityManifestV1 {
  const source = parse(readFileSync(join(rootDir, COMPATIBILITY_SOURCE), "utf8")) as unknown;
  assertObject(source, "compatibility manifest");
  return source as unknown as CompatibilityManifestV1;
}

function validateManifest(rootDir: string, manifest: CompatibilityManifestV1): void {
  const schema = JSON.parse(readFileSync(join(rootDir, COMPATIBILITY_SCHEMA), "utf8")) as JsonObject;
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  ajv.addSchema(schema);
  const validate = ajv.getSchema(COMPATIBILITY_SCHEMA_ID);
  if (!validate) throw new Error("Compatibility mismatch: compatibility schema is unavailable");
  if (!validate(manifest)) {
    const details = validate.errors
      ?.map((error) => `${error.instancePath || "/"} ${error.message ?? "is invalid"}`)
      .join("; ");
    throw new Error(`Compatibility mismatch: invalid manifest: ${details ?? "schema validation failed"}`);
  }
}

function readPackageVersion(rootDir: string, filename: string): string {
  const packageJson = JSON.parse(readFileSync(join(rootDir, filename), "utf8")) as unknown;
  assertObject(packageJson, filename);
  if (typeof packageJson.version !== "string" || packageJson.version.length === 0) {
    throw new Error(`Compatibility mismatch: ${filename} must declare a version`);
  }
  return packageJson.version;
}

function assertExactKeys(
  records: Record<string, CompatibilityArtifactRecord>,
  expected: readonly string[],
  label: string,
): void {
  const actual = Object.keys(records).sort();
  const sortedExpected = [...expected].sort();
  if (!isDeepStrictEqual(actual, sortedExpected)) {
    throw new Error(`Compatibility mismatch: ${label} entries do not match checked-in artifacts`);
  }
}

function assertPinnedRecord(
  record: CompatibilityArtifactRecord | undefined,
  expected: { state: "active" | "unavailable"; version?: ArtifactVersion; impact: ImpactOwner },
  label: string,
): void {
  if (record?.state !== expected.state || record.impact !== expected.impact
    || record.version !== expected.version) {
    throw new Error(`Compatibility mismatch: ${label} is not pinned to its checked-in artifact`);
  }
}

function assertCurrentArtifactSet(rootDir: string, manifest: CompatibilityManifestV1): void {
  const packageVersion = readPackageVersion(rootDir, PACKAGE_JSON);
  const pluginVersion = readPackageVersion(rootDir, PLUGIN_PACKAGE_JSON);
  if (packageVersion !== WORKER_RELEASE_VERSION) {
    throw new Error("Compatibility mismatch: package version differs from Worker release version");
  }
  assertPinnedRecord(manifest.worker, {
    state: "active", version: WORKER_RELEASE_VERSION, impact: "shared",
  }, "worker");
  assertPinnedRecord(manifest.plugin, {
    state: "active", version: pluginVersion, impact: "shared",
  }, "plugin");
  assertPinnedRecord(manifest.report, {
    state: "active", version: "inner-lens.interpretation-report.v2", impact: "shared",
  }, "report");
  assertPinnedRecord(manifest.runtimeManifest, {
    state: "active", version: 1, impact: "shared",
  }, "runtime manifest");
  assertPinnedRecord(manifest.widget, {
    state: "active", version: WIDGET_RENDERER_VERSION, impact: "widget",
  }, "widget renderer");

  assertExactKeys(manifest.calculators, Object.keys(CALCULATION_SCHEMA_VERSIONS), "calculator");
  for (const [system, schemaVersion] of Object.entries(CALCULATION_SCHEMA_VERSIONS)) {
    assertPinnedRecord(manifest.calculators[system], {
      state: "active", version: schemaVersion, impact: SYSTEM_IMPACT[system]!,
    }, `${system} calculator schema`);
  }
  assertExactKeys(manifest.schemas, ["temporal-envelope"], "shared schema");
  assertPinnedRecord(manifest.schemas["temporal-envelope"], {
    state: "active", version: "omds.temporal-envelope.v1", impact: "shared",
  }, "temporal envelope schema");

  const temporalSystems = ["bazi", "liuyao", "ziwei"] as const;
  assertExactKeys(manifest.temporalSchemas, temporalSystems.map((system) => `${system}.temporal`), "system temporal schema");
  for (const system of temporalSystems) {
    const record = manifest.temporalSchemas[`${system}.temporal`];
    assertPinnedRecord(record, { state: "unavailable", impact: SYSTEM_IMPACT[system] }, `${system} temporal schema`);
    if (record && Object.hasOwn(record, "version")) {
      throw new Error(`Compatibility mismatch: unavailable ${system} temporal schema cannot declare a future version`);
    }
  }

  const activeSchools = omdsCatalogData.schools.filter(({ selectionRole }) => selectionRole !== "deferred");
  assertExactKeys(manifest.schools, activeSchools.map(({ id }) => id), "active school");
  for (const school of activeSchools) {
    assertPinnedRecord(manifest.schools[school.id], {
      state: "active", version: school.version, impact: SYSTEM_IMPACT[school.system]!,
    }, `school ${school.id}`);
  }

  const activationRegistry = loadMethodActivationRegistry(rootDir);
  const activationByMethod = new Map(activationRegistry.records.map((record) => [record.methodCardId, record]));
  assertExactKeys(manifest.methods, omdsCatalogData.methodCards.map(({ id }) => id), "method");
  for (const method of omdsCatalogData.methodCards) {
    const activation = activationByMethod.get(method.id);
    if (!activation) throw new Error(`Compatibility mismatch: missing activation for ${method.id}`);
    if (activation.state === "disputed") {
      throw new Error(`Compatibility mismatch: disputed method ${method.id} requires an explicit compatibility policy`);
    }
    assertPinnedRecord(manifest.methods[method.id], {
      state: activation.state, version: method.version, impact: SYSTEM_IMPACT[method.system]!,
    }, `method ${method.id}`);
  }

  assertExactKeys(manifest.skills, REQUIRED_SKILLS, "Skill");
  for (const skill of REQUIRED_SKILLS) {
    if (!existsSync(join(rootDir, "skills", skill, "SKILL.md"))) {
      throw new Error(`Compatibility mismatch: packaged Skill ${skill} is missing`);
    }
    const impact: ImpactOwner = skill === "synthesize-metaphysics"
      ? "synthesis"
      : SYSTEM_IMPACT[skill.replace("interpret-", "")]!;
    assertPinnedRecord(manifest.skills[skill], {
      state: "active", version: packageVersion, impact,
    }, `Skill ${skill}`);
  }
}

function recursivelySortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(recursivelySortKeys);
  if (typeof value !== "object" || value === null) return value;
  return Object.fromEntries(Object.entries(value as JsonObject)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, child]) => [key, recursivelySortKeys(child)]));
}

export function generateCompatibilityManifest(rootDir: string): CompatibilityManifestV1 {
  const manifest = parseManifestSource(rootDir);
  validateManifest(rootDir, manifest);
  assertCurrentArtifactSet(rootDir, manifest);
  return manifest;
}

export function renderCompatibilityManifestModule(manifest: CompatibilityManifestV1): string {
  const stableJson = JSON.stringify(recursivelySortKeys(manifest), null, 2);
  return [
    "export type ImpactOwner = \"shared\" | \"liuyao\" | \"bazi\" | \"ziwei\" | \"synthesis\" | \"widget\";",
    "export type ArtifactVersion = number | string;",
    "",
    "export interface CompatibilityArtifactRecord {",
    "  state: \"active\" | \"unavailable\";",
    "  version?: ArtifactVersion;",
    "  impact: ImpactOwner;",
    "}",
    "",
    "export interface CompatibilityManifestV1 {",
    "  schemaVersion: \"omds.compatibility-manifest.v1\";",
    "  version: 1;",
    "  worker: CompatibilityArtifactRecord;",
    "  plugin: CompatibilityArtifactRecord;",
    "  report: CompatibilityArtifactRecord;",
    "  runtimeManifest: CompatibilityArtifactRecord;",
    "  widget: CompatibilityArtifactRecord;",
    "  calculators: Record<string, CompatibilityArtifactRecord>;",
    "  schemas: Record<string, CompatibilityArtifactRecord>;",
    "  temporalSchemas: Record<string, CompatibilityArtifactRecord>;",
    "  schools: Record<string, CompatibilityArtifactRecord>;",
    "  methods: Record<string, CompatibilityArtifactRecord>;",
    "  skills: Record<string, CompatibilityArtifactRecord>;",
    "}",
    "",
    `export const compatibilityManifest = ${stableJson} as unknown as CompatibilityManifestV1;`,
    "",
    "function stableSerialize(value: unknown): string {",
    "  if (Array.isArray(value)) return `[${value.map(stableSerialize).join(\",\")}]`;",
    "  if (typeof value !== \"object\" || value === null) return JSON.stringify(value);",
    "  const record = value as Record<string, unknown>;",
    "  return `{${Object.keys(record).sort().map((key) => `${JSON.stringify(key)}:${stableSerialize(record[key])}`).join(\",\")}}`;",
    "}",
    "",
    "export function assertCompatibleArtifactSet(actual: unknown): asserts actual is CompatibilityManifestV1 {",
    "  if (stableSerialize(actual) !== stableSerialize(compatibilityManifest)) {",
    "    throw new Error(\"compatibility mismatch: artifact set is not pinned by this release\");",
    "  }",
    "}",
    "",
  ].join("\n");
}

function runCli(args: string[]): void {
  if (args.length !== 1 || (args[0] !== "--write" && args[0] !== "--check")) {
    throw new Error("Usage: tsx scripts/generate-compatibility-manifest.ts --write|--check");
  }
  const rootDir = process.cwd();
  const outputFile = join(rootDir, GENERATED_MANIFEST);
  const rendered = renderCompatibilityManifestModule(generateCompatibilityManifest(rootDir));
  if (args[0] === "--write") {
    mkdirSync(dirname(outputFile), { recursive: true });
    writeFileSync(outputFile, rendered, "utf8");
    return;
  }
  const current = existsSync(outputFile) ? readFileSync(outputFile, "utf8") : undefined;
  if (current !== rendered) {
    throw new Error("Compatibility manifest is stale; run npm run generate:compatibility");
  }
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

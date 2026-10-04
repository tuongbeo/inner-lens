import { createHash } from "node:crypto";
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
import { zodToJsonSchema } from "zod-to-json-schema";

import { omdsCatalogData } from "../src/standards/generated/omds-catalog.js";
import {
  runtimeValidationManifest,
  type RuntimeValidationManifestV2,
} from "../src/standards/generated/runtime-validation-manifest.js";
import { loadMethodActivationRegistry } from "../src/standards/method-activation.js";
import type { OmdsCatalogData } from "../src/standards/types.js";
import { WORKER_RELEASE_VERSION } from "../src/version.js";
import {
  prepareInterpretationInputSchema,
  prepareInterpretationOutputSchema,
} from "../src/tools/prepare-interpretation.js";
import {
  interpretationValidationOutputSchema,
  validateInterpretationReportInputSchema,
} from "../src/tools/validate-interpretation-report.js";

type JsonObject = Record<string, unknown>;
type ImpactOwner = "shared" | "liuyao" | "bazi" | "ziwei" | "synthesis" | "widget";
type ArtifactVersion = number | string;

export interface CompatibilityArtifactRecord {
  state: "active" | "unavailable";
  version?: ArtifactVersion;
  impact: ImpactOwner;
}

export interface ReleasePolicyV1 {
  channel: "foundation-private-beta" | "full-interpretation";
  interpretationAvailability: "limitations-only" | "domain-rich";
  requiredSystems: readonly ["liuyao", "bazi", "ziwei"];
  requireAllMethodsUnavailable: boolean;
  activeTemporalSchemas: readonly string[];
}

export interface CompatibilityManifestV4 {
  schemaVersion: "omds.compatibility-manifest.v4";
  version: 4;
  releasePolicy: ReleasePolicyV1;
  worker: CompatibilityArtifactRecord;
  plugin: CompatibilityArtifactRecord;
  report: CompatibilityArtifactRecord;
  runtimeManifest: CompatibilityArtifactRecord;
  chartWidget: CompatibilityArtifactRecord;
  reportWidget: CompatibilityArtifactRecord;
  contractDigests: Record<string, CompatibilityArtifactRecord>;
  calculators: Record<string, CompatibilityArtifactRecord>;
  schemas: Record<string, CompatibilityArtifactRecord>;
  temporalSchemas: Record<string, CompatibilityArtifactRecord>;
  schools: Record<string, CompatibilityArtifactRecord>;
  methods: Record<string, CompatibilityArtifactRecord>;
  skills: Record<string, CompatibilityArtifactRecord>;
}

const COMPATIBILITY_SOURCE = join("compatibility", "inner-lens-compatibility.yaml");
const COMPATIBILITY_SCHEMA = join("standards", "schemas", "compatibility-manifest.schema.json");

/**
 * P3-lite hard allow-list: the only temporal schema that may be `active`, and the one method card
 * that must be active to justify it. Ziwei's decade (long-cycle) window is a calculator-computed
 * fact validated against the independent temporal oracle; no other temporal schema is allowed.
 */
export const ALLOWED_ACTIVE_TEMPORAL_SCHEMAS: Readonly<Record<string, readonly string[]>> = {
  "ziwei.temporal": ["ziwei.method.long-cycle.v1", "ziwei.method.annual-cycle.v1"],
};

function assertActiveTemporalSchemas(manifest: CompatibilityManifestV4, channel: string): void {
  const declared = [...manifest.releasePolicy.activeTemporalSchemas];
  const actual = Object.entries(manifest.temporalSchemas)
    .filter(([, record]) => record.state === "active")
    .map(([id]) => id)
    .sort();
  if (!isDeepStrictEqual([...declared].sort(), actual)) {
    throw new Error(`${channel} policy activeTemporalSchemas must equal the active temporal schemas in the manifest`);
  }
  for (const id of declared) {
    const requiredMethods = Object.hasOwn(ALLOWED_ACTIVE_TEMPORAL_SCHEMAS, id)
      ? ALLOWED_ACTIVE_TEMPORAL_SCHEMAS[id]
      : undefined;
    if (requiredMethods === undefined) {
      throw new Error(`${channel} policy does not allow temporal schema ${id} to be active`);
    }
    for (const requiredMethod of requiredMethods) {
      if (manifest.methods[requiredMethod]?.state !== "active") {
        throw new Error(`${channel} policy requires ${requiredMethod} to be active while ${id} is active`);
      }
    }
  }
}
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
const CALCULATION_CONTRACTS = {
  bazi: {
    filename: join("src", "calculators", "bazi", "types.ts"),
    exportName: "BAZI_CALCULATION_SCHEMA_VERSION",
  },
  liuyao: {
    filename: join("src", "calculators", "liuyao", "types.ts"),
    exportName: "LIUYAO_CALCULATION_SCHEMA_VERSION",
  },
  ziwei: {
    filename: join("src", "calculators", "ziwei", "types.ts"),
    exportName: "ZIWEI_CALCULATION_SCHEMA_VERSION",
  },
} as const;
const REPORT_SCHEMA = join("standards", "schemas", "interpretation-report-v2.schema.json");
const TEMPORAL_ENVELOPE_SCHEMA = join("standards", "schemas", "temporal-envelope.schema.json");
const BAZI_TEMPORAL_PROFILE_SCHEMA = join("standards", "schemas", "bazi-temporal-profile.schema.json");
const ZIWEI_TEMPORAL_PROFILE_SCHEMA = join("standards", "schemas", "ziwei-temporal-profile.schema.json");
const GENERATED_RUNTIME_MANIFEST = join("src", "standards", "generated", "runtime-validation-manifest.ts");
const CHART_WIDGET_RENDERER = {
  filename: join("src", "presentation", "chart-app.ts"),
  exportName: "CHART_WIDGET_RENDERER_VERSION",
} as const;
const REPORT_WIDGET_RENDERER = {
  filename: join("src", "presentation", "report-app.ts"),
  exportName: "REPORT_WIDGET_RENDERER_VERSION",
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

function parseManifestSource(rootDir: string): CompatibilityManifestV4 {
  const source = parse(readFileSync(join(rootDir, COMPATIBILITY_SOURCE), "utf8")) as unknown;
  assertObject(source, "compatibility manifest");
  return source as unknown as CompatibilityManifestV4;
}

function validateManifest(rootDir: string, manifest: CompatibilityManifestV4): void {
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

function readExportedStringConstant(rootDir: string, filename: string, exportName: string): string {
  const source = readFileSync(join(rootDir, filename), "utf8");
  const match = new RegExp(`export const ${exportName} = "([^"\\n]+)";`).exec(source);
  if (!match?.[1]) {
    throw new Error(`Compatibility mismatch: ${filename} must export ${exportName}`);
  }
  return match[1];
}

function readExportedIntegerConstant(rootDir: string, filename: string, exportName: string): number {
  const source = readFileSync(join(rootDir, filename), "utf8");
  const match = new RegExp(`export const ${exportName} = ([1-9]\\d*);`).exec(source);
  if (!match?.[1]) {
    throw new Error(`Compatibility mismatch: ${filename} must export ${exportName}`);
  }
  return Number(match[1]);
}

function readSchemaVersion(rootDir: string, filename: string): string {
  const schema = JSON.parse(readFileSync(join(rootDir, filename), "utf8")) as unknown;
  assertObject(schema, filename);
  assertObject(schema.properties, `${filename} properties`);
  assertObject(schema.properties.schemaVersion, `${filename} schemaVersion`);
  if (typeof schema.properties.schemaVersion.const !== "string") {
    throw new Error(`Compatibility mismatch: ${filename} must declare a schemaVersion const`);
  }
  return schema.properties.schemaVersion.const;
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

export function assertFoundationPrivateBetaPolicy(manifest: CompatibilityManifestV4): void {
  const { releasePolicy } = manifest;
  if (releasePolicy.channel !== "foundation-private-beta"
    || releasePolicy.interpretationAvailability !== "limitations-only"
    || !isDeepStrictEqual(releasePolicy.requiredSystems, ["liuyao", "bazi", "ziwei"])
    || releasePolicy.requireAllMethodsUnavailable !== true
    || releasePolicy.activeTemporalSchemas.length !== 0) {
    throw new Error("foundation-private-beta policy must declare limitations-only release requirements");
  }
  if (Object.values(manifest.calculators).some((record) => record.state !== "active")) {
    throw new Error("foundation-private-beta policy requires every calculator to be active");
  }
  if (Object.values(manifest.methods).some((record) => record.state !== "unavailable")) {
    throw new Error("foundation-private-beta policy requires every method to be unavailable");
  }
  if (Object.values(manifest.temporalSchemas).some((record) => record.state !== "unavailable")) {
    throw new Error("foundation-private-beta policy requires every temporal schema to be unavailable");
  }
  for (const skill of REQUIRED_SKILLS) {
    if (manifest.skills[skill]?.state !== "active") {
      throw new Error("foundation-private-beta policy requires all four Skills to be active");
    }
  }
}

/**
 * Validates the `full-interpretation` release channel: the first channel under which any
 * method card is genuinely allowed to be `active`. Mirrors `assertFoundationPrivateBetaPolicy`'s
 * structure and shares its unconditional invariants (every calculator active, all four Skills
 * active) but inverts the beta channel's blanket "every method unavailable" rule: instead it
 * requires only that each of the three required systems has *at least one* active method (so the
 * release genuinely delivers domain-rich interpretation everywhere it claims to, without forcing
 * every method card to be active -- a method with no reviewed, claim-rule-backed content stays
 * `unavailable` even under this channel). Temporal schemas remain required to be fully
 * `unavailable`: this task's activation batch is scoped to natal/casting-moment claim rules only,
 * and every Bazi/Ziwei temporal-interpretation gap Plans 3/4 tracked (Bazi timing's occurrence-key
 * vocabulary mismatch, Ziwei timing's absent temporal claim rules) is deliberately left exactly as
 * it was -- `bindBaziTemporalResult`/`bindZiweiTemporalResult` in
 * `src/interpretation/runtime/prepare-interpretation.ts` still call this same defense-in-depth gate
 * (via `assertReleasePolicy`) on every temporal binding attempt.
 */
export function assertFullInterpretationPolicy(manifest: CompatibilityManifestV4): void {
  const { releasePolicy } = manifest;
  if (releasePolicy.channel !== "full-interpretation"
    || releasePolicy.interpretationAvailability !== "domain-rich"
    || !isDeepStrictEqual(releasePolicy.requiredSystems, ["liuyao", "bazi", "ziwei"])
    || releasePolicy.requireAllMethodsUnavailable !== false
    || !Array.isArray(releasePolicy.activeTemporalSchemas)) {
    throw new Error("full-interpretation policy must declare domain-rich release requirements");
  }
  if (Object.values(manifest.calculators).some((record) => record.state !== "active")) {
    throw new Error("full-interpretation policy requires every calculator to be active");
  }
  assertActiveTemporalSchemas(manifest, "full-interpretation");
  for (const system of releasePolicy.requiredSystems) {
    const hasActiveMethod = Object.entries(manifest.methods).some(
      ([methodId, record]) => record.state === "active" && methodId.startsWith(`${system}.method.`),
    );
    if (!hasActiveMethod) {
      throw new Error(`full-interpretation policy requires at least one active method for ${system}`);
    }
  }
  for (const skill of REQUIRED_SKILLS) {
    if (manifest.skills[skill]?.state !== "active") {
      throw new Error("full-interpretation policy requires all four Skills to be active");
    }
  }
}

/**
 * Channel-aware dispatch used at both the generation-time call site
 * (`assertCurrentArtifactSet` below) and the generated runtime file's re-emitted copy (consumed
 * as defense-in-depth by `bindBaziTemporalResult`/`bindZiweiTemporalResult` in
 * `src/interpretation/runtime/prepare-interpretation.ts`). Replaces the old unconditional call to
 * `assertFoundationPrivateBetaPolicy`, which threw for any non-beta channel -- including a
 * legitimate `full-interpretation` release -- on its very first condition.
 */
export function assertReleasePolicy(manifest: CompatibilityManifestV4): void {
  if (manifest.releasePolicy.channel === "foundation-private-beta") {
    assertFoundationPrivateBetaPolicy(manifest);
    return;
  }
  if (manifest.releasePolicy.channel === "full-interpretation") {
    assertFullInterpretationPolicy(manifest);
    return;
  }
  throw new Error(`Unknown release channel: ${String((manifest.releasePolicy as { channel: unknown }).channel)}`);
}

function stringEnumAt(root: JsonObject, path: readonly string[]): string[] {
  let value: unknown = root;
  for (const segment of path) {
    assertObject(value, `report schema ${path.join(".")}`);
    value = value[segment];
  }
  if (!Array.isArray(value) || value.some((entry) => typeof entry !== "string")) {
    throw new Error(`Compatibility mismatch: report schema ${path.join(".")} must be a string enum`);
  }
  return [...value];
}

/** Keeps selectable profiles aligned across compatibility, report, and prose-free runtime artifacts. */
export function assertSchoolProfileCompatibility(
  manifest: Pick<CompatibilityManifestV4, "schools">,
  catalog: OmdsCatalogData,
  runtimeManifest: Pick<RuntimeValidationManifestV2, "methods">,
  reportSchema: JsonObject,
): void {
  const compatibleProfileIds = Object.keys(manifest.schools).sort();
  const catalogProfiles = catalog.schools
    .filter(({ selectionRole }) => selectionRole !== "deferred")
    .map(({ id }) => id)
    .sort();
  if (!isDeepStrictEqual(compatibleProfileIds, catalogProfiles)) {
    throw new Error("Compatibility mismatch: active school profiles differ from the OMDS selection profiles");
  }

  const reportHeaderProfiles = stringEnumAt(
    reportSchema,
    ["properties", "schoolProfileIds", "items", "enum"],
  ).sort();
  const reportContractProfiles = stringEnumAt(
    reportSchema,
    ["$defs", "readingContract", "properties", "schoolProfileId", "enum"],
  ).sort();
  if (!isDeepStrictEqual(reportHeaderProfiles, compatibleProfileIds)
    || !isDeepStrictEqual(reportContractProfiles, compatibleProfileIds)) {
    throw new Error("Compatibility mismatch: report schema school profiles differ from compatibility");
  }

  const catalogMethodOwners = new Map(catalog.methodCards.map((method) => [method.id, method] as const));
  const runtimeProfileIds = new Set<string>();
  for (const method of runtimeManifest.methods) {
    const catalogMethod = catalogMethodOwners.get(method.id);
    const school = manifest.schools[method.schoolProfileId];
    if (catalogMethod === undefined || catalogMethod.schoolProfileId !== method.schoolProfileId
      || catalogMethod.system !== method.system || school?.state !== "active" || school.impact !== method.system) {
      throw new Error(`Compatibility mismatch: runtime school profile ownership is invalid for ${method.id}`);
    }
    runtimeProfileIds.add(method.schoolProfileId);
  }
  const executableProfileIds = catalog.schools
    .filter(({ selectionRole, primaryMethods, optionalMethods }) => (
      selectionRole !== "deferred" && primaryMethods.length + optionalMethods.length > 0
    ))
    .map(({ id }) => id)
    .sort();
  if (!isDeepStrictEqual([...runtimeProfileIds].sort(), executableProfileIds)) {
    throw new Error("Compatibility mismatch: runtime school profile coverage differs from executable profiles");
  }
}

function assertCurrentArtifactSet(rootDir: string, manifest: CompatibilityManifestV4): void {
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
    state: "active", version: readSchemaVersion(rootDir, REPORT_SCHEMA), impact: "shared",
  }, "report");
  assertPinnedRecord(manifest.runtimeManifest, {
    state: "active",
    version: readExportedIntegerConstant(
      rootDir,
      GENERATED_RUNTIME_MANIFEST,
      "RUNTIME_VALIDATION_MANIFEST_VERSION",
    ),
    impact: "shared",
  }, "runtime manifest");
  assertPinnedRecord(manifest.chartWidget, {
    state: "active",
    version: readExportedIntegerConstant(
      rootDir,
      CHART_WIDGET_RENDERER.filename,
      CHART_WIDGET_RENDERER.exportName,
    ),
    impact: "widget",
  }, "chart widget renderer");
  assertPinnedRecord(manifest.reportWidget, {
    state: "active",
    version: readExportedIntegerConstant(
      rootDir,
      REPORT_WIDGET_RENDERER.filename,
      REPORT_WIDGET_RENDERER.exportName,
    ),
    impact: "widget",
  }, "report widget renderer");

  const contractDigests = currentPreparedRuntimeContractDigests(rootDir);
  assertExactKeys(manifest.contractDigests, Object.keys(contractDigests), "prepared runtime contract digest");
  for (const [contract, digest] of Object.entries(contractDigests)) {
    assertPinnedRecord(manifest.contractDigests[contract], {
      state: "active", version: digest, impact: "shared",
    }, `prepared runtime contract ${contract}`);
  }

  assertExactKeys(manifest.calculators, Object.keys(CALCULATION_CONTRACTS), "calculator");
  for (const [system, contract] of Object.entries(CALCULATION_CONTRACTS)) {
    assertPinnedRecord(manifest.calculators[system], {
      state: "active",
      version: readExportedStringConstant(rootDir, contract.filename, contract.exportName),
      impact: SYSTEM_IMPACT[system]!,
    }, `${system} calculator schema`);
  }
  assertExactKeys(manifest.schemas, ["temporal-envelope", "bazi-temporal-profile", "ziwei-temporal-profile"], "shared schema");
  assertPinnedRecord(manifest.schemas["temporal-envelope"], {
    state: "active", version: readSchemaVersion(rootDir, TEMPORAL_ENVELOPE_SCHEMA), impact: "shared",
  }, "temporal envelope schema");
  assertPinnedRecord(manifest.schemas["bazi-temporal-profile"], {
    state: "active", version: readSchemaVersion(rootDir, BAZI_TEMPORAL_PROFILE_SCHEMA), impact: "bazi",
  }, "Bazi temporal profile schema");
  assertPinnedRecord(manifest.schemas["ziwei-temporal-profile"], {
    state: "active", version: readSchemaVersion(rootDir, ZIWEI_TEMPORAL_PROFILE_SCHEMA), impact: "ziwei",
  }, "Ziwei temporal profile schema");

  const temporalSystems = ["bazi", "liuyao", "ziwei"] as const;
  assertExactKeys(manifest.temporalSchemas, temporalSystems.map((system) => `${system}.temporal`), "system temporal schema");
  for (const system of temporalSystems) {
    const record = manifest.temporalSchemas[`${system}.temporal`];
    if (manifest.releasePolicy.activeTemporalSchemas.includes(`${system}.temporal`)) {
      assertPinnedRecord(record, {
        state: "active",
        version: system === "ziwei" ? "omds.ziwei-temporal-profile.v1" : undefined,
        impact: SYSTEM_IMPACT[system]!,
      }, `${system} temporal schema`);
      continue;
    }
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

  assertSchoolProfileCompatibility(
    manifest,
    omdsCatalogData,
    runtimeValidationManifest,
    JSON.parse(readFileSync(join(rootDir, REPORT_SCHEMA), "utf8")) as JsonObject,
  );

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

  assertReleasePolicy(manifest);
}

function recursivelySortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(recursivelySortKeys);
  if (typeof value !== "object" || value === null) return value;
  return Object.fromEntries(Object.entries(value as JsonObject)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, child]) => [key, recursivelySortKeys(child)]));
}

export function generateCompatibilityManifest(rootDir: string): CompatibilityManifestV4 {
  const manifest = parseManifestSource(rootDir);
  validateManifest(rootDir, manifest);
  assertCurrentArtifactSet(rootDir, manifest);
  return manifest;
}

function stableSha256(value: unknown): string {
  return `sha256:${createHash("sha256")
    .update(JSON.stringify(recursivelySortKeys(value)))
    .digest("hex")}`;
}

function publicToolSchemaDigest(schema: Parameters<typeof zodToJsonSchema>[0]): string {
  return stableSha256(zodToJsonSchema(schema, {
    target: "jsonSchema7",
    $refStrategy: "none",
  }));
}

export function currentPreparedRuntimeContractDigests(rootDir: string): Record<string, string> {
  return {
    "interpretation-context-schema": `sha256:${createHash("sha256")
      .update(readFileSync(join(rootDir, "standards", "schemas", "interpretation-context.schema.json")))
      .digest("hex")}`,
    "prepare-interpretation-input": publicToolSchemaDigest(prepareInterpretationInputSchema),
    "prepare-interpretation-output": publicToolSchemaDigest(prepareInterpretationOutputSchema),
    "validate-interpretation-input": publicToolSchemaDigest(validateInterpretationReportInputSchema),
    "validate-interpretation-output": publicToolSchemaDigest(interpretationValidationOutputSchema),
  };
}

function reportSchemaSha256(rootDir: string): string {
  return `sha256:${createHash("sha256")
    .update(readFileSync(join(rootDir, REPORT_SCHEMA)))
    .digest("hex")}`;
}

export function renderCompatibilityManifestModule(
  manifest: CompatibilityManifestV4,
  reportSchemaDigest: string,
  activeSchoolProfileIds: readonly string[],
): string {
  const stableJson = JSON.stringify(recursivelySortKeys(manifest), null, 2);
  return [
    "export type ImpactOwner = \"shared\" | \"liuyao\" | \"bazi\" | \"ziwei\" | \"synthesis\" | \"widget\";",
    "export type ArtifactVersion = number | string;",
    "",
    "export type ActiveArtifactRecord<",
    "  Version extends ArtifactVersion = ArtifactVersion,",
    "  Impact extends ImpactOwner = ImpactOwner,",
    '> = Readonly<{ state: "active"; version: Version; impact: Impact; }>;',
    "export type UnavailableArtifactRecord<Impact extends ImpactOwner = ImpactOwner> = Readonly<{",
    "  state: \"unavailable\";",
    "  impact: Impact;",
    "}>;",
    "export type CompatibilityArtifactRecord = ActiveArtifactRecord | UnavailableArtifactRecord;",
    "",
    "export interface ReleasePolicyV1 {",
    "  channel: \"foundation-private-beta\" | \"full-interpretation\";",
    "  interpretationAvailability: \"limitations-only\" | \"domain-rich\";",
    "  requiredSystems: readonly [\"liuyao\", \"bazi\", \"ziwei\"];",
    "  requireAllMethodsUnavailable: boolean;",
    "  activeTemporalSchemas: readonly string[];",
    "}",
    `export const REPORT_SCHEMA_SHA256 = ${JSON.stringify(reportSchemaDigest)};`,
    `export const ACTIVE_SCHOOL_PROFILE_IDS = ${JSON.stringify(activeSchoolProfileIds)} as const;`,
    "",
    "export interface CompatibilityManifestV4 {",
    "  readonly schemaVersion: \"omds.compatibility-manifest.v4\";",
    "  readonly version: 4;",
    "  readonly releasePolicy: ReleasePolicyV1;",
    "  readonly worker: ActiveArtifactRecord<string, \"shared\">;",
    "  readonly plugin: ActiveArtifactRecord<string, \"shared\">;",
    "  readonly report: ActiveArtifactRecord<string, \"shared\">;",
    "  readonly runtimeManifest: ActiveArtifactRecord<number, \"shared\">;",
    "  readonly chartWidget: ActiveArtifactRecord<number, \"widget\">;",
    "  readonly reportWidget: ActiveArtifactRecord<number, \"widget\">;",
    "  readonly contractDigests: Readonly<Record<string, ActiveArtifactRecord<string, \"shared\">>>;",
    "  readonly calculators: Readonly<Record<\"bazi\" | \"liuyao\" | \"ziwei\", ActiveArtifactRecord<string>>>;",
    "  readonly schemas: Readonly<{",
    "    readonly \"temporal-envelope\": ActiveArtifactRecord<string, \"shared\">;",
    "    readonly \"bazi-temporal-profile\": ActiveArtifactRecord<string, \"bazi\">;",
    "    readonly \"ziwei-temporal-profile\": ActiveArtifactRecord<string, \"ziwei\">;",
    "  }>;",
    "  readonly temporalSchemas: Readonly<{",
    "    readonly \"bazi.temporal\": UnavailableArtifactRecord<\"bazi\">;",
    "    readonly \"liuyao.temporal\": UnavailableArtifactRecord<\"liuyao\">;",
    "    readonly \"ziwei.temporal\": ActiveArtifactRecord<string, \"ziwei\">;",
    "  }>;",
    "  readonly schools: Readonly<Record<string, ActiveArtifactRecord<number>>>;",
    "  readonly methods: Readonly<Record<string, UnavailableArtifactRecord | ActiveArtifactRecord<number>>>;",
    "  readonly skills: Readonly<Record<string, ActiveArtifactRecord<string>>>;",
    "}",
    "",
    "function deepFreeze<T>(value: T): Readonly<T> {",
    "  if (typeof value !== \"object\" || value === null) return value as Readonly<T>;",
    "  for (const child of Object.values(value as Record<string, unknown>)) deepFreeze(child);",
    "  return Object.freeze(value);",
    "}",
    "",
    "function stableSerialize(value: unknown): string {",
    "  if (Array.isArray(value)) return `[${value.map(stableSerialize).join(\",\")}]`;",
    "  if (typeof value !== \"object\" || value === null) return JSON.stringify(value);",
    "  const record = value as Record<string, unknown>;",
    "  return `{${Object.keys(record).sort().map((key) => `${JSON.stringify(key)}:${stableSerialize(record[key])}`).join(\",\")}}`;",
    "}",
    "",
    `const canonicalCompatibilityManifest = deepFreeze(${stableJson}) as CompatibilityManifestV4;`,
    "const compatibilityManifestBaseline = stableSerialize(canonicalCompatibilityManifest);",
    "",
    "export const compatibilityManifest: CompatibilityManifestV4 = canonicalCompatibilityManifest;",
    "",
    "const ALLOWED_ACTIVE_TEMPORAL_SCHEMAS: Readonly<Record<string, readonly string[]>> = { \"ziwei.temporal\": [\"ziwei.method.long-cycle.v1\", \"ziwei.method.annual-cycle.v1\"] };",
    "",
    "function assertActiveTemporalSchemas(manifest: CompatibilityManifestV4, channel: string): void {",
    "  const declared = [...manifest.releasePolicy.activeTemporalSchemas];",
    "  const actual = Object.entries(manifest.temporalSchemas)",
    "    .filter(([, record]) => record.state === \"active\")",
    "    .map(([id]) => id)",
    "    .sort();",
    "  if (JSON.stringify([...declared].sort()) !== JSON.stringify(actual)) {",
    "    throw new Error(`${channel} policy activeTemporalSchemas must equal the active temporal schemas in the manifest`);",
    "  }",
    "  for (const id of declared) {",
    "    const requiredMethods = Object.hasOwn(ALLOWED_ACTIVE_TEMPORAL_SCHEMAS, id) ? ALLOWED_ACTIVE_TEMPORAL_SCHEMAS[id] : undefined;",
    "    if (requiredMethods === undefined) {",
    "      throw new Error(`${channel} policy does not allow temporal schema ${id} to be active`);",
    "    }",
    "    for (const requiredMethod of requiredMethods) {",
    "      if (manifest.methods[requiredMethod]?.state !== \"active\") {",
    "        throw new Error(`${channel} policy requires ${requiredMethod} to be active while ${id} is active`);",
    "      }",
    "    }",
    "  }",
    "}",
    "",
    "export function assertFoundationPrivateBetaPolicy(manifest: CompatibilityManifestV4): void {",
    "  const { releasePolicy } = manifest;",
    "  if (releasePolicy.channel !== \"foundation-private-beta\"",
    "    || releasePolicy.interpretationAvailability !== \"limitations-only\"",
    "    || JSON.stringify(releasePolicy.requiredSystems) !== JSON.stringify([\"liuyao\", \"bazi\", \"ziwei\"])",
    "    || releasePolicy.requireAllMethodsUnavailable !== true",
    "    || releasePolicy.activeTemporalSchemas.length !== 0) {",
    "    throw new Error(\"foundation-private-beta policy must declare limitations-only release requirements\");",
    "  }",
    "  if (Object.values(manifest.calculators).some((record) => record.state !== \"active\")) {",
    "    throw new Error(\"foundation-private-beta policy requires every calculator to be active\");",
    "  }",
    "  if (Object.values(manifest.methods).some((record) => record.state !== \"unavailable\")) {",
    "    throw new Error(\"foundation-private-beta policy requires every method to be unavailable\");",
    "  }",
    "  if (Object.values(manifest.temporalSchemas).some((record) => record.state !== \"unavailable\")) {",
    "    throw new Error(\"foundation-private-beta policy requires every temporal schema to be unavailable\");",
    "  }",
    "  for (const skill of [\"interpret-bazi\", \"interpret-liuyao\", \"interpret-ziwei\", \"synthesize-metaphysics\"] as const) {",
    "    if (manifest.skills[skill]?.state !== \"active\") {",
    "      throw new Error(\"foundation-private-beta policy requires all four Skills to be active\");",
    "    }",
    "  }",
    "}",
    "",
    "export function assertFullInterpretationPolicy(manifest: CompatibilityManifestV4): void {",
    "  const { releasePolicy } = manifest;",
    "  if (releasePolicy.channel !== \"full-interpretation\"",
    "    || releasePolicy.interpretationAvailability !== \"domain-rich\"",
    "    || JSON.stringify(releasePolicy.requiredSystems) !== JSON.stringify([\"liuyao\", \"bazi\", \"ziwei\"])",
    "    || releasePolicy.requireAllMethodsUnavailable !== false",
    "    || !Array.isArray(releasePolicy.activeTemporalSchemas)) {",
    "    throw new Error(\"full-interpretation policy must declare domain-rich release requirements\");",
    "  }",
    "  if (Object.values(manifest.calculators).some((record) => record.state !== \"active\")) {",
    "    throw new Error(\"full-interpretation policy requires every calculator to be active\");",
    "  }",
    "  assertActiveTemporalSchemas(manifest, \"full-interpretation\");",
    "  for (const system of releasePolicy.requiredSystems) {",
    "    const hasActiveMethod = Object.entries(manifest.methods).some(",
    "      ([methodId, record]) => record.state === \"active\" && methodId.startsWith(`${system}.method.`),",
    "    );",
    "    if (!hasActiveMethod) {",
    "      throw new Error(`full-interpretation policy requires at least one active method for ${system}`);",
    "    }",
    "  }",
    "  for (const skill of [\"interpret-bazi\", \"interpret-liuyao\", \"interpret-ziwei\", \"synthesize-metaphysics\"] as const) {",
    "    if (manifest.skills[skill]?.state !== \"active\") {",
    "      throw new Error(\"full-interpretation policy requires all four Skills to be active\");",
    "    }",
    "  }",
    "}",
    "",
    "export function assertReleasePolicy(manifest: CompatibilityManifestV4): void {",
    "  if (manifest.releasePolicy.channel === \"foundation-private-beta\") {",
    "    assertFoundationPrivateBetaPolicy(manifest);",
    "    return;",
    "  }",
    "  if (manifest.releasePolicy.channel === \"full-interpretation\") {",
    "    assertFullInterpretationPolicy(manifest);",
    "    return;",
    "  }",
    "  throw new Error(`Unknown release channel: ${String((manifest.releasePolicy as { channel: unknown }).channel)}`);",
    "}",
    "",
    "export function assertCompatibleArtifactSet(actual: unknown): asserts actual is CompatibilityManifestV4 {",
    "  if (stableSerialize(actual) !== compatibilityManifestBaseline) {",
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
  const reportSchema = JSON.parse(readFileSync(join(rootDir, REPORT_SCHEMA), "utf8")) as JsonObject;
  const rendered = renderCompatibilityManifestModule(
    generateCompatibilityManifest(rootDir),
    reportSchemaSha256(rootDir),
    stringEnumAt(reportSchema, ["properties", "schoolProfileIds", "items", "enum"]),
  );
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

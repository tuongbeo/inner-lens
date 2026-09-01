import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";

import { omdsCatalogData } from "../src/standards/generated/omds-catalog.js";
import {
  assertMethodActivation,
  loadMethodActivationRegistry,
} from "../src/standards/method-activation.js";
import type { InsightSystem } from "../src/core/contracts.js";
import type { TemporalLayerV2 } from "../src/reports/v2-types.js";
import type { CanonicalId } from "../src/standards/canonical-id.js";
import type { ProhibitedPracticeCategory } from "../src/standards/types.js";

type JsonObject = Record<string, unknown>;

export interface RuntimeMethodRecord {
  id: CanonicalId;
  version: number;
  system: InsightSystem;
  schoolProfileId: CanonicalId;
  order: number;
  state: "active" | "unavailable" | "disputed";
  requires: CanonicalId[];
  claimRuleIds: CanonicalId[];
  obligationIds: string[];
  temporalLayers: TemporalLayerV2[];
  requiredSafetyCategories: ProhibitedPracticeCategory[];
}

export interface RuntimeValidationManifestV1 {
  version: 1;
  methods: RuntimeMethodRecord[];
  claimRuleOwner: Record<CanonicalId, CanonicalId>;
}

const GENERATED_MANIFEST = join("src", "standards", "generated", "runtime-validation-manifest.ts");
const MANIFEST_SCHEMA = join("standards", "schemas", "runtime-validation-manifest.schema.json");
const MANIFEST_SCHEMA_ID = "https://inner.lens/omds/schemas/runtime-validation-manifest.schema.json";
const UNSAFE_OBJECT_LITERAL_KEYS = new Set(["__proto__"]);
const FORBIDDEN_MANIFEST_KEYS = new Set(["workflow", "sources", "vendor", "references", "basis"]);
const PATH_LIKE_FORBIDDEN_VALUE = /(?:^|[/\\])(?:standards[/\\])?(?:references|vendor)(?:[/\\]|$)/i;

function recursivelySortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(recursivelySortKeys);
  if (typeof value !== "object" || value === null) return value;

  const entries = Object.entries(value as JsonObject);
  for (const [key] of entries) {
    if (UNSAFE_OBJECT_LITERAL_KEYS.has(key)) {
      throw new Error(`Unsafe object key "${key}" in runtime validation manifest`);
    }
  }
  return Object.fromEntries(
    entries
      .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
      .map(([key, child]) => [key, recursivelySortKeys(child)]),
  );
}

function addForbiddenCardContent(forbidden: Set<string>): void {
  for (const card of omdsCatalogData.methodCards) {
    for (const step of card.workflow) forbidden.add(step);
    for (const source of card.sources) forbidden.add(source.locator);
    for (const practice of card.safetyPolicy.prohibitedPractices) forbidden.add(practice.basis);
  }
}

function assertRuntimeSafeValue(value: unknown, forbidden: ReadonlySet<string>, path = "$"): void {
  if (typeof value === "string") {
    if ([...forbidden].some((prose) => value.includes(prose))) {
      throw new Error(`Runtime validation manifest contains forbidden prose at ${path}`);
    }
    if (PATH_LIKE_FORBIDDEN_VALUE.test(value)) {
      throw new Error(`Runtime validation manifest contains forbidden reference path at ${path}`);
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((child, index) => assertRuntimeSafeValue(child, forbidden, `${path}[${index}]`));
    return;
  }
  if (typeof value !== "object" || value === null) return;

  for (const [key, child] of Object.entries(value as JsonObject)) {
    if (FORBIDDEN_MANIFEST_KEYS.has(key)) {
      throw new Error(`Runtime validation manifest contains forbidden key ${key} at ${path}`);
    }
    assertRuntimeSafeValue(child, forbidden, `${path}.${key}`);
  }
}

function validateManifest(rootDir: string, manifest: RuntimeValidationManifestV1): void {
  const schemaFile = join(rootDir, MANIFEST_SCHEMA);
  const schema = JSON.parse(readFileSync(schemaFile, "utf8")) as JsonObject;
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  ajv.addSchema(schema);
  const validate = ajv.getSchema(MANIFEST_SCHEMA_ID);
  if (!validate) throw new Error(`Missing runtime validation manifest schema ${MANIFEST_SCHEMA_ID}`);
  if (!validate(manifest)) {
    const details = validate.errors
      ?.map((error) => `${error.instancePath || "/"} ${error.message ?? "is invalid"}`)
      .join("; ");
    throw new Error(`Invalid runtime validation manifest: ${details ?? "schema validation failed"}`);
  }
}

export function generateRuntimeValidationManifest(rootDir: string): RuntimeValidationManifestV1 {
  const activationRegistry = loadMethodActivationRegistry(rootDir);
  assertMethodActivation(omdsCatalogData, activationRegistry);
  const activationByMethodId = new Map(
    activationRegistry.records.map((record) => [record.methodCardId, record] as const),
  );
  const claimRuleOwner: Record<CanonicalId, CanonicalId> = {} as Record<CanonicalId, CanonicalId>;
  const methods = omdsCatalogData.methodCards.map((card, index) => {
    const activation = activationByMethodId.get(card.id);
    if (!activation) throw new Error(`Missing activation record for ${card.id}`);
    const claimRuleIds = activation.claimRules.map(({ id }) => id);
    for (const claimRuleId of claimRuleIds) {
      if (claimRuleOwner[claimRuleId] !== undefined) {
        throw new Error(`Claim-rule ID ${claimRuleId} is owned by multiple runtime methods`);
      }
      claimRuleOwner[claimRuleId] = card.id;
    }

    return {
      id: card.id,
      version: card.version,
      system: card.system,
      schoolProfileId: card.schoolProfileId,
      order: index + 1,
      state: activation.state,
      requires: [...card.requires],
      claimRuleIds,
      obligationIds: [...card.outputSections],
      temporalLayers: [...new Set(activation.claimRules.flatMap(({ temporalLayers }) => temporalLayers))],
      requiredSafetyCategories: [...card.safetyPolicy.requiredCategories],
    } satisfies RuntimeMethodRecord;
  });
  const manifest: RuntimeValidationManifestV1 = { version: 1, methods, claimRuleOwner };
  const forbidden = new Set<string>();
  addForbiddenCardContent(forbidden);
  assertRuntimeSafeValue(manifest, forbidden);
  validateManifest(rootDir, manifest);
  return manifest;
}

export function renderRuntimeValidationManifestModule(data: RuntimeValidationManifestV1): string {
  const stableJson = JSON.stringify(recursivelySortKeys(data), null, 2);
  return [
    'import type { InsightSystem } from "../../core/contracts.js";',
    'import type { TemporalLayerV2 } from "../../reports/v2-types.js";',
    'import type { CanonicalId } from "../canonical-id.js";',
    'import type { ProhibitedPracticeCategory } from "../types.js";',
    "",
    "export const RUNTIME_VALIDATION_MANIFEST_VERSION = 1;",
    "",
    "export interface RuntimeMethodRecord {",
    "  id: CanonicalId;",
    "  version: number;",
    "  system: InsightSystem;",
    "  schoolProfileId: CanonicalId;",
    "  order: number;",
    '  state: "active" | "unavailable" | "disputed";',
    "  requires: CanonicalId[];",
    "  claimRuleIds: CanonicalId[];",
    "  obligationIds: string[];",
    "  temporalLayers: TemporalLayerV2[];",
    "  requiredSafetyCategories: ProhibitedPracticeCategory[];",
    "}",
    "",
    "export interface RuntimeValidationManifestV1 {",
    "  version: typeof RUNTIME_VALIDATION_MANIFEST_VERSION;",
    "  methods: RuntimeMethodRecord[];",
    "  claimRuleOwner: Record<CanonicalId, CanonicalId>;",
    "}",
    "",
    `export const runtimeValidationManifest = ${stableJson} as unknown as RuntimeValidationManifestV1;`,
    "",
    "export function getRuntimeMethod(methodCardId: CanonicalId | string): RuntimeMethodRecord | undefined {",
    "  return runtimeValidationManifest.methods.find(({ id }) => id === methodCardId);",
    "}",
    "",
  ].join("\n");
}

function runCli(args: string[]): void {
  if (args.length !== 1 || (args[0] !== "--write" && args[0] !== "--check")) {
    throw new Error("Usage: tsx scripts/generate-runtime-validation-manifest.ts --write|--check");
  }

  const rootDir = process.cwd();
  const outputFile = join(rootDir, GENERATED_MANIFEST);
  const rendered = renderRuntimeValidationManifestModule(generateRuntimeValidationManifest(rootDir));
  if (args[0] === "--write") {
    mkdirSync(dirname(outputFile), { recursive: true });
    writeFileSync(outputFile, rendered, "utf8");
    return;
  }

  const current = existsSync(outputFile) ? readFileSync(outputFile, "utf8") : undefined;
  if (current !== rendered) {
    throw new Error("Runtime validation manifest is stale; run npm run generate:runtime-manifest");
  }
}

const isMainModule =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isMainModule) {
  try {
    runCli(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

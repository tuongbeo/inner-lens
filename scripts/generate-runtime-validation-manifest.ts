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
import type {
  ClaimRuleRecord,
  MethodActivationRecord,
  OmdsCatalogData,
  ProhibitedPracticeCategory,
  SchoolProfile,
} from "../src/standards/types.js";

type JsonObject = Record<string, unknown>;

export const RUNTIME_VALIDATION_MANIFEST_VERSION = 2;
export type RuntimeClaimCategory = ClaimRuleRecord["claimType"];

export interface RuntimeClaimRuleRecord {
  id: CanonicalId;
  owner: CanonicalId;
  claimType: RuntimeClaimCategory;
  temporalLayers: TemporalLayerV2[];
}

export interface RuntimeMethodRecord {
  id: CanonicalId;
  version: number;
  system: InsightSystem;
  schoolProfileId: CanonicalId;
  order: number;
  classification: "primary" | "optional";
  state: "active" | "unavailable" | "disputed";
  requires: CanonicalId[];
  claimRuleIds: CanonicalId[];
  allowedClaimCategories: RuntimeClaimCategory[];
  prohibitedClaimCategories: ProhibitedPracticeCategory[];
  obligationIds: string[];
  /** Declared on the method card (Task 6 finding M-5), never inferred from an obligation name. */
  requiresCountercheck: boolean;
  temporalLayers: TemporalLayerV2[];
  requiredSafetyCategories: ProhibitedPracticeCategory[];
  /**
   * Copied from the method card (decision D3, final-review finding C1). A flagged card's claims may
   * come only from the reviewed attribution catalog, so the runtime validator requires an
   * `attributionId` on every evidence reference and material block it owns.
   */
  attributionCatalog: boolean;
  /**
   * Decisions D8/D12: present (as `"when-matched"`) only when the method card declares it; the
   * AI-review limitation of such a card is added only when an attribution is matched. Absent means
   * the default `"always"`, so the entries of the career cards stay unchanged.
   */
  attributionLimitation?: "when-matched";
}

export interface RuntimeValidationManifestV2 {
  version: typeof RUNTIME_VALIDATION_MANIFEST_VERSION;
  methods: RuntimeMethodRecord[];
  claimRuleOwner: Record<CanonicalId, CanonicalId>;
  claimRules: Record<CanonicalId, RuntimeClaimRuleRecord>;
}

const GENERATED_MANIFEST = join("src", "standards", "generated", "runtime-validation-manifest.ts");
const MANIFEST_SCHEMA = join("standards", "schemas", "runtime-validation-manifest.schema.json");
const MANIFEST_SCHEMA_ID = "https://inner.lens/omds/schemas/runtime-validation-manifest.schema.json";
const UNSAFE_OBJECT_LITERAL_KEYS = new Set(["__proto__"]);
const FORBIDDEN_MANIFEST_KEYS = new Set([
  "workflow",
  "sources",
  "vendor",
  "references",
  "basis",
  // Private-owner-attestation metadata and reviewer identity (Task 3, see
  // src/standards/private-owner-attestation.ts and ReviewRecord) must never
  // reach the runtime manifest: it carries only activation state and claim
  // ownership.
  "attestationIds",
  "attestationId",
  "reviewer",
  "reviews",
  "reviewStatus",
  "evidenceCustodian",
]);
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

export function assertRuntimeValidationManifest(
  rootDir: string,
  manifest: unknown,
): asserts manifest is RuntimeValidationManifestV2 {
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

interface ProfileMembership {
  school: SchoolProfile;
  classification: RuntimeMethodRecord["classification"];
  order: number;
}

function profileMembershipByMethod(catalog: OmdsCatalogData): ReadonlyMap<CanonicalId, ProfileMembership> {
  const cardsById = new Map(catalog.methodCards.map((card) => [card.id, card] as const));
  const memberships = new Map<CanonicalId, ProfileMembership>();

  for (const school of catalog.schools) {
    const orderedMemberships = [
      ...school.primaryMethods.map((id, index) => ({ id, classification: "primary" as const, order: index + 1 })),
      ...school.optionalMethods.map((id, index) => ({
        id,
        classification: "optional" as const,
        order: school.primaryMethods.length + index + 1,
      })),
    ];
    for (const membership of orderedMemberships) {
      const card = cardsById.get(membership.id);
      if (!card) {
        throw new Error(`Runtime validation manifest has missing profile membership card ${membership.id}`);
      }
      if (card.schoolProfileId !== school.id || card.system !== school.system) {
        throw new Error(`Runtime validation manifest has foreign profile membership for ${membership.id}`);
      }
      if (memberships.has(membership.id)) {
        throw new Error(`Runtime validation manifest has duplicate profile membership for ${membership.id}`);
      }
      memberships.set(membership.id, { school, ...membership });
    }
  }
  for (const card of catalog.methodCards) {
    const membership = memberships.get(card.id);
    if (!membership) {
      throw new Error(`Runtime validation manifest has missing profile membership for ${card.id}`);
    }
    if (membership.school.id !== card.schoolProfileId || membership.school.system !== card.system) {
      throw new Error(`Runtime validation manifest has foreign profile membership for ${card.id}`);
    }
  }
  return memberships;
}

export function buildRuntimeValidationManifest(
  catalog: OmdsCatalogData,
  activationRecords: readonly MethodActivationRecord[],
): RuntimeValidationManifestV2 {
  const activationByMethodId = new Map(activationRecords.map((record) => [record.methodCardId, record] as const));
  const memberships = profileMembershipByMethod(catalog);
  const claimRuleOwner: Record<CanonicalId, CanonicalId> = {} as Record<CanonicalId, CanonicalId>;
  const claimRules: Record<CanonicalId, RuntimeClaimRuleRecord> = {} as Record<CanonicalId, RuntimeClaimRuleRecord>;
  const methods = catalog.methodCards.map((card) => {
    const activation = activationByMethodId.get(card.id);
    if (!activation) throw new Error(`Missing activation record for ${card.id}`);
    const membership = memberships.get(card.id)!;
    const claimRuleIds = activation.claimRules.map(({ id }) => id);
    for (const claimRule of activation.claimRules) {
      const claimRuleId = claimRule.id;
      if (claimRuleOwner[claimRuleId] !== undefined) {
        throw new Error(`Claim-rule ID ${claimRuleId} is owned by multiple runtime methods`);
      }
      claimRuleOwner[claimRuleId] = card.id;
      claimRules[claimRuleId] = {
        id: claimRuleId,
        owner: card.id,
        claimType: claimRule.claimType,
        temporalLayers: [...claimRule.temporalLayers],
      };
    }

    return {
      id: card.id,
      version: card.version,
      system: card.system,
      schoolProfileId: card.schoolProfileId,
      order: membership.order,
      classification: membership.classification,
      state: activation.state,
      requires: [...card.requires],
      claimRuleIds,
      allowedClaimCategories: [...new Set(activation.claimRules.map(({ claimType }) => claimType))],
      prohibitedClaimCategories: [...card.safetyPolicy.requiredCategories],
      obligationIds: [...card.outputSections],
      requiresCountercheck: card.requiresCountercheck,
      temporalLayers: [...new Set(activation.claimRules.flatMap(({ temporalLayers }) => temporalLayers))],
      requiredSafetyCategories: [...card.safetyPolicy.requiredCategories],
      attributionCatalog: card.attributionCatalog === true,
      ...(card.attributionLimitation === "when-matched" ? { attributionLimitation: "when-matched" as const } : {}),
    } satisfies RuntimeMethodRecord;
  }).sort((left, right) => (
    left.schoolProfileId < right.schoolProfileId ? -1
      : left.schoolProfileId > right.schoolProfileId ? 1
        : left.order - right.order
  ));
  return {
    version: RUNTIME_VALIDATION_MANIFEST_VERSION,
    methods,
    claimRuleOwner,
    claimRules,
  };
}

export function generateRuntimeValidationManifest(rootDir: string): RuntimeValidationManifestV2 {
  const activationRegistry = loadMethodActivationRegistry(rootDir);
  assertMethodActivation(omdsCatalogData, activationRegistry);
  const manifest = buildRuntimeValidationManifest(omdsCatalogData, activationRegistry.records);
  const forbidden = new Set<string>();
  addForbiddenCardContent(forbidden);
  assertRuntimeSafeValue(manifest, forbidden);
  assertRuntimeValidationManifest(rootDir, manifest);
  return manifest;
}

export function renderRuntimeValidationManifestModule(data: RuntimeValidationManifestV2): string {
  const stableJson = JSON.stringify(recursivelySortKeys(data), null, 2);
  return [
    'import type { InsightSystem } from "../../core/contracts.js";',
    'import type { TemporalLayerV2 } from "../../reports/v2-types.js";',
    'import type { CanonicalId } from "../canonical-id.js";',
    'import type { ClaimRuleRecord, ProhibitedPracticeCategory } from "../types.js";',
    "",
    "export const RUNTIME_VALIDATION_MANIFEST_VERSION = 2;",
    "export type RuntimeClaimCategory = ClaimRuleRecord[\"claimType\"];",
    "",
    "export interface RuntimeClaimRuleRecord {",
    "  id: CanonicalId;",
    "  owner: CanonicalId;",
    "  claimType: RuntimeClaimCategory;",
    "  temporalLayers: TemporalLayerV2[];",
    "}",
    "",
    "export interface RuntimeMethodRecord {",
    "  id: CanonicalId;",
    "  version: number;",
    "  system: InsightSystem;",
    "  schoolProfileId: CanonicalId;",
    "  order: number;",
    '  classification: "primary" | "optional";',
    '  state: "active" | "unavailable" | "disputed";',
    "  requires: CanonicalId[];",
    "  claimRuleIds: CanonicalId[];",
    "  allowedClaimCategories: RuntimeClaimCategory[];",
    "  prohibitedClaimCategories: ProhibitedPracticeCategory[];",
    "  obligationIds: string[];",
    "  /** Declared on the method card (Task 6 finding M-5), never inferred from an obligation name. */",
    "  requiresCountercheck: boolean;",
    "  temporalLayers: TemporalLayerV2[];",
    "  requiredSafetyCategories: ProhibitedPracticeCategory[];",
    "  /** Copied from the method card (D3, finding C1): claims of a flagged card require a catalog attributionId. */",
    "  attributionCatalog: boolean;",
    "  /** D8/D12: present only for a card whose AI-review limitation is added when an attribution is matched. */",
    '  attributionLimitation?: "when-matched";',
    "}",
    "",
    "export interface RuntimeValidationManifestV2 {",
    "  version: typeof RUNTIME_VALIDATION_MANIFEST_VERSION;",
    "  methods: RuntimeMethodRecord[];",
    "  claimRuleOwner: Record<CanonicalId, CanonicalId>;",
    "  claimRules: Record<CanonicalId, RuntimeClaimRuleRecord>;",
    "}",
    "",
    `export const runtimeValidationManifest = ${stableJson} as unknown as RuntimeValidationManifestV2;`,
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

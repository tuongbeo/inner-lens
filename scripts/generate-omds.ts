import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import Ajv2020, { type ValidateFunction } from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { parse } from "yaml";
import {
  assertSafeMethodCard,
  createMethodIdentityRegistry,
} from "../src/policies/method-safety.js";
import { renderMethodSafetyPolicy } from "../src/policies/method-safety-policy.js";
import {
  assertCatalogCanonicalCompleteness,
  orderMethodCardsByDependencies,
} from "../src/standards/canonical-completeness.js";
import { parseCanonicalId } from "../src/standards/canonical-id.js";
import {
  assertClaimRuleReviews,
  loadClaimRuleReviews,
} from "../src/standards/claim-rule-review.js";
import {
  assertClaimRuleActivationLinkage,
  assertMethodActivation,
  loadMethodActivationRegistry,
} from "../src/standards/method-activation.js";
import {
  assertOwnerAttestedSourcesMatchAttestations,
  assertPrivateOwnerAttestations,
  loadPrivateOwnerAttestations,
} from "../src/standards/private-owner-attestation.js";
import type {
  DefinitionRecord,
  GeneratedMethodCard,
  MethodCard,
  MethodologyDispute,
  OmdsCatalogData,
  OmdsCatalogInput,
  SchoolProfile,
  SourceRef,
} from "../src/standards/types.js";

type JsonObject = Record<string, unknown>;

interface Validators {
  definition: ValidateFunction;
  methodCard: ValidateFunction;
  methodologyDispute: ValidateFunction;
  schoolProfile: ValidateFunction;
  sourceRegister: ValidateFunction;
}

const SCHEMA_IDS = {
  definition: "https://inner.lens/omds/schemas/definition.schema.json",
  methodCard: "https://inner.lens/omds/schemas/method-card.schema.json",
  methodologyDispute: "https://inner.lens/omds/schemas/methodology-dispute.schema.json",
  schoolProfile: "https://inner.lens/omds/schemas/school-profile.schema.json",
  sourceRegister: "https://inner.lens/omds/schemas/source-register.schema.json",
} as const;

const GENERATED_CATALOG = join("src", "standards", "generated", "omds-catalog.ts");
const UNSAFE_OBJECT_LITERAL_KEYS = new Set(["__proto__"]);
function walkFiles(
  directory: string,
  accepts: (filename: string) => boolean,
  skipDirectories: ReadonlySet<string> = new Set(),
): string[] {
  if (!existsSync(directory)) return [];

  const files: string[] = [];
  const entries = readdirSync(directory, { withFileTypes: true }).sort((left, right) =>
    left.name < right.name ? -1 : left.name > right.name ? 1 : 0,
  );

  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!skipDirectories.has(path)) files.push(...walkFiles(path, accepts, skipDirectories));
    } else if (entry.isFile() && accepts(entry.name)) files.push(path);
  }

  return files;
}

function loadValidators(rootDir: string): Validators {
  const schemasDirectory = join(rootDir, "standards", "schemas");
  const schemaFiles = walkFiles(schemasDirectory, (filename) => filename.endsWith(".schema.json"));
  const schemas = schemaFiles.map((filename) => JSON.parse(readFileSync(filename, "utf8")) as JsonObject);
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  addFormats(ajv);
  for (const keyword of [
    "x-inner-lens-target-period",
    "x-inner-lens-reading-contract-equality",
    "x-inner-lens-report-scaffold-digest-binding",
  ]) {
    ajv.addKeyword({
      keyword,
      schemaType: "object",
      metaSchema: {
        type: "object",
        required: ["version"],
        properties: { version: { const: 1 } },
        additionalProperties: false,
      },
    });
  }

  for (const schema of schemas) ajv.addSchema(schema);

  for (const schema of schemas) {
    const schemaId = schema.$id;
    if (typeof schemaId !== "string") throw new Error("OMDS schema is missing $id");
    if (!ajv.getSchema(schemaId)) throw new Error(`Missing OMDS schema ${schemaId}`);
  }

  const getValidator = (schemaId: string): ValidateFunction => {
    const validator = ajv.getSchema(schemaId);
    if (!validator) throw new Error(`Missing OMDS schema ${schemaId}`);
    return validator;
  };

  return {
    definition: getValidator(SCHEMA_IDS.definition),
    methodCard: getValidator(SCHEMA_IDS.methodCard),
    methodologyDispute: getValidator(SCHEMA_IDS.methodologyDispute),
    schoolProfile: getValidator(SCHEMA_IDS.schoolProfile),
    sourceRegister: getValidator(SCHEMA_IDS.sourceRegister),
  };
}

function parseYaml(filename: string): unknown {
  return parse(readFileSync(filename, "utf8")) as unknown;
}

function assertObject(value: unknown, filename: string): asserts value is JsonObject {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`Expected object in ${filename}`);
  }
}

function validateArtifact(
  validator: ValidateFunction,
  artifact: unknown,
  filename: string,
): asserts artifact is JsonObject {
  if (!validator(artifact)) {
    const details = validator.errors
      ?.map((error) => `${error.instancePath || "/"} ${error.message ?? "is invalid"}`)
      .join("; ");
    throw new Error(`Invalid OMDS artifact ${filename}: ${details ?? "schema validation failed"}`);
  }
}

function parseDefinition(artifact: JsonObject): DefinitionRecord {
  return {
    ...artifact,
    id: parseCanonicalId(artifact.id as string),
  } as unknown as DefinitionRecord;
}

function parseSchoolProfile(artifact: JsonObject): SchoolProfile {
  return {
    ...artifact,
    id: parseCanonicalId(artifact.id as string),
    primaryMethods: (artifact.primaryMethods as string[]).map(parseCanonicalId),
    optionalMethods: (artifact.optionalMethods as string[]).map(parseCanonicalId),
    prohibitedMixing: (artifact.prohibitedMixing as string[]).map(parseCanonicalId),
    disputes: (artifact.disputes as Array<JsonObject>).map((dispute) => ({
      ...dispute,
      topic: parseCanonicalId(dispute.topic as string),
    })),
  } as unknown as SchoolProfile;
}

function parseMethodCard(artifact: JsonObject): MethodCard {
  const safetyPolicy = artifact.safetyPolicy as JsonObject;
  return {
    ...artifact,
    id: parseCanonicalId(artifact.id as string),
    schoolProfileId: parseCanonicalId(artifact.schoolProfileId as string),
    requires: (artifact.requires as string[]).map(parseCanonicalId),
    supportingIndicators: (artifact.supportingIndicators as string[]).map(parseCanonicalId),
    counterIndicators: (artifact.counterIndicators as string[]).map(parseCanonicalId),
    safetyPolicy: {
      ...safetyPolicy,
      requiredCategories: [...(safetyPolicy.requiredCategories as string[])],
      methodologyActions: (safetyPolicy.methodologyActions as JsonObject[]).map((action) => ({
        ...action,
        targetId: action.targetId === "selected-method-profile"
          ? action.targetId
          : parseCanonicalId(action.targetId as string),
      })),
    },
  } as unknown as MethodCard;
}

function parseMethodologyDispute(artifact: JsonObject): MethodologyDispute {
  return {
    ...artifact,
    id: parseCanonicalId(artifact.id as string),
    positions: (artifact.positions as JsonObject[]).map((position) => ({
      ...position,
      methodId: parseCanonicalId(position.methodId as string),
      ...(position.schoolProfileId === undefined
        ? {}
        : { schoolProfileId: parseCanonicalId(position.schoolProfileId as string) }),
    })),
  } as unknown as MethodologyDispute;
}

function compareIds(left: { id: string }, right: { id: string }): number {
  return left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
}

function assertRegisteredSourceRef(
  source: SourceRef,
  owner: string,
  registeredRevisions: ReadonlyMap<string, string>,
): void {
  for (const field of ["sourceId", "locator", "revision", "note"] as const) {
    if (source[field].trim().length === 0) {
      throw new Error(`Blank source reference field ${field} in ${owner}`);
    }
  }

  const registeredRevision = registeredRevisions.get(source.sourceId);
  if (registeredRevision === undefined) {
    throw new Error(`Unknown sourceId ${source.sourceId} in ${owner}`);
  }
  if (source.revision !== registeredRevision) {
    throw new Error(
      `Source revision mismatch for ${source.sourceId} in ${owner}: expected ${registeredRevision}, received ${source.revision}`,
    );
  }
}

function assertRegisteredSourceRefs(
  catalog: OmdsCatalogInput,
  registeredRevisions: ReadonlyMap<string, string>,
): void {
  for (const definition of catalog.definitions) {
    for (const source of definition.sources) {
      assertRegisteredSourceRef(source, definition.id, registeredRevisions);
    }
  }
  for (const school of catalog.schools) {
    for (const source of school.sources) {
      assertRegisteredSourceRef(source, school.id, registeredRevisions);
    }
  }
  for (const card of catalog.methodCards) {
    for (const source of card.sources) {
      assertRegisteredSourceRef(source, card.id, registeredRevisions);
    }
  }
  for (const dispute of catalog.disputes) {
    for (const position of dispute.positions) {
      assertRegisteredSourceRef(
        position.source,
        `${dispute.id} position ${position.methodId}`,
        registeredRevisions,
      );
    }
  }
}

function assertSchoolSelectionRoles(
  schools: readonly SchoolProfile[],
  methodCards: readonly MethodCard[],
): void {
  for (const system of ["bazi", "ziwei", "liuyao"] as const) {
    const defaultCount = schools.filter((school) =>
      school.system === system && school.selectionRole === "default").length;
    if (defaultCount !== 1) {
      throw new Error(
        `OMDS system ${system} must declare exactly one default school selection role; found ${defaultCount}`,
      );
    }
  }

  for (const school of schools) {
    if (school.selectionRole !== "deferred") continue;
    if (school.primaryMethods.length > 0 || school.optionalMethods.length > 0) {
      throw new Error(
        `Deferred OMDS school ${school.id} cannot declare primary or optional methods`,
      );
    }
    if (methodCards.some(({ schoolProfileId }) => schoolProfileId === school.id)) {
      throw new Error(`Deferred OMDS school ${school.id} cannot own method cards`);
    }
  }
}

export function generateCatalog(rootDir: string): OmdsCatalogData {
  const validators = loadValidators(rootDir);
  const standardsDirectory = join(rootDir, "standards");

  const sourceRegisterFile = join(standardsDirectory, "sources", "source-register.yaml");
  const sourceRegister = parseYaml(sourceRegisterFile);
  const sourceRegisterPath = relative(rootDir, sourceRegisterFile);
  validateArtifact(validators.sourceRegister, sourceRegister, sourceRegisterPath);

  const sourceRevisions = new Map<string, string>();
  const ownerAttestedSourceCandidates: Array<{
    sourceId: string;
    repository: string;
    revision: string;
    reviewStatus: string;
    attestationIds?: readonly string[];
  }> = [];
  for (const source of sourceRegister.sources as JsonObject[]) {
    const sourceId = source.sourceId as string;
    if (sourceRevisions.has(sourceId)) {
      throw new Error(`Duplicate sourceId ${sourceId} in ${sourceRegisterPath}`);
    }
    sourceRevisions.set(sourceId, source.revision as string);
    ownerAttestedSourceCandidates.push({
      sourceId,
      repository: source.repository as string,
      revision: source.revision as string,
      reviewStatus: source.reviewStatus as string,
      attestationIds: source.attestationIds as readonly string[] | undefined,
    });
  }

  // Fail generation immediately on upstream revision drift: every private
  // owner attestation must still name a currently-registered source pinned
  // at the exact revision it was attested against. This runs before any
  // source/method catalog generation so a stale attestation can never
  // silently carry forward into a bumped source revision.
  const privateOwnerAttestations = loadPrivateOwnerAttestations(rootDir);
  assertPrivateOwnerAttestations(
    privateOwnerAttestations,
    [...sourceRevisions.entries()].map(([sourceId, revision]) => ({ sourceId, revision })),
  );

  // Extend the same generation-time gate to every *derived* owner-attested
  // record (e.g. `*-method-authority` sources), not just the base records
  // the attestations' own `sourceId`s name above: each must still resolve
  // to a linked attestation matching both its exact revision and its
  // attested source's repository. See `assertOwnerAttestedSourcesMatchAttestations`
  // for why this is a separate check from `assertPrivateOwnerAttestations`.
  assertOwnerAttestedSourcesMatchAttestations(privateOwnerAttestations, ownerAttestedSourceCandidates);

  // standards/registry/attributions/ holds the attribution catalog (its own schema and loader,
  // src/standards/attribution-catalog.ts), not OMDS definitions.
  const definitions = walkFiles(
    join(standardsDirectory, "registry"),
    (filename) => filename.endsWith(".yaml"),
    new Set([join(standardsDirectory, "registry", "attributions")]),
  ).flatMap((filename) => {
    const registry = parseYaml(filename);
    assertObject(registry, relative(rootDir, filename));
    if (!Array.isArray(registry.definitions)) {
      throw new Error(`Expected definitions array in ${relative(rootDir, filename)}`);
    }

    return registry.definitions.map((artifact) => {
      validateArtifact(validators.definition, artifact, relative(rootDir, filename));
      return parseDefinition(artifact);
    });
  });

  const schools = walkFiles(join(standardsDirectory, "schools"), (filename) =>
    filename.endsWith(".yaml"),
  ).map((filename) => {
    const artifact = parseYaml(filename);
    validateArtifact(validators.schoolProfile, artifact, relative(rootDir, filename));
    return parseSchoolProfile(artifact);
  });

  const methodCards = walkFiles(join(standardsDirectory, "method-cards"), (filename) =>
    filename.endsWith(".yaml"),
  ).map((filename) => {
    const artifact = parseYaml(filename);
    validateArtifact(validators.methodCard, artifact, relative(rootDir, filename));
    return parseMethodCard(artifact);
  });

  const disputes = walkFiles(join(standardsDirectory, "disputes"), (filename) =>
    filename.endsWith(".yaml"),
  ).map((filename) => {
    const artifact = parseYaml(filename);
    validateArtifact(validators.methodologyDispute, artifact, relative(rootDir, filename));
    return parseMethodologyDispute(artifact);
  });

  assertSchoolSelectionRoles(schools, methodCards);

  definitions.sort(compareIds);
  schools.sort(compareIds);
  disputes.sort(compareIds);
  methodCards.sort(compareIds);

  const orderedMethodCards = orderMethodCardsByDependencies(methodCards);
  const catalog: OmdsCatalogInput = {
    definitions,
    schools,
    disputes,
    methodCards: orderedMethodCards,
  };
  assertRegisteredSourceRefs(catalog, sourceRevisions);
  const activationRegistry = loadMethodActivationRegistry(rootDir);
  assertMethodActivation(catalog, activationRegistry);
  const methodIdentityRegistry = createMethodIdentityRegistry(catalog);
  for (const card of orderedMethodCards) {
    try {
      assertSafeMethodCard(card, methodIdentityRegistry);
    } catch (error) {
      if (error instanceof Error && error.message.includes("cannot affirm") && error.message.includes("claims")) {
        throw new Error(`Unsafe method-card safety policy in ${card.id}: affirmed protected claim`, { cause: error });
      }
      throw error;
    }
  }
  assertCatalogCanonicalCompleteness(catalog);
  const claimRuleReviews = loadClaimRuleReviews(rootDir);
  assertClaimRuleReviews(
    claimRuleReviews,
    catalog,
    sourceRevisions,
    activationRegistry.sourceRecords,
    activationRegistry.attestations,
  );
  assertClaimRuleActivationLinkage(activationRegistry, claimRuleReviews);
  const generatedMethodCards: GeneratedMethodCard[] = orderedMethodCards.map((card) => ({
    ...card,
    renderedSafetyPolicy: [...renderMethodSafetyPolicy(card)],
  }));
  return { definitions, schools, disputes, methodCards: generatedMethodCards };
}

function recursivelySortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(recursivelySortKeys);
  if (typeof value !== "object" || value === null) return value;

  const entries = Object.entries(value as JsonObject);
  for (const [key] of entries) {
    if (UNSAFE_OBJECT_LITERAL_KEYS.has(key)) {
      throw new Error(`Unsafe object key "${key}" in OMDS catalog data`);
    }
  }

  return Object.fromEntries(
    entries
      .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
      .map(([key, child]) => [key, recursivelySortKeys(child)]),
  );
}

export function renderCatalogModule(data: OmdsCatalogData): string {
  const stableJson = JSON.stringify(recursivelySortKeys(data), null, 2);
  // A `sha256:` digest of the catalog's own canonical serialized content -- the same
  // `recursivelySortKeys` + stable `JSON.stringify` this generator already uses to produce
  // `stableJson`, so the digest changes exactly when the rendered module's data would. Consumed
  // by `src/release/release-bundle.ts` (`InnerLensReleaseBundleV1.omdsVersion`) to pin the exact
  // OMDS catalog content a release bundle was composed against, independent of the separate
  // runtime-validation-manifest digest.
  const omdsCatalogDigest = `sha256:${createHash("sha256").update(stableJson).digest("hex")}`;
  return [
    'import type { OmdsCatalogData } from "../types.js";',
    "",
    `export const OMDS_CATALOG_DIGEST = ${JSON.stringify(omdsCatalogDigest)};`,
    `export const omdsCatalogData = ${stableJson} as unknown as OmdsCatalogData;`,
    "",
  ].join("\n");
}

function runCli(args: string[]): void {
  if (args.length !== 1 || (args[0] !== "--write" && args[0] !== "--check")) {
    throw new Error("Usage: tsx scripts/generate-omds.ts --write|--check");
  }

  const rootDir = process.cwd();
  const outputFile = join(rootDir, GENERATED_CATALOG);
  const rendered = renderCatalogModule(generateCatalog(rootDir));

  if (args[0] === "--write") {
    mkdirSync(dirname(outputFile), { recursive: true });
    writeFileSync(outputFile, rendered, "utf8");
    return;
  }

  const current = existsSync(outputFile) ? readFileSync(outputFile, "utf8") : undefined;
  if (current !== rendered) {
    throw new Error("OMDS generated catalog is stale; run npm run generate:omds");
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

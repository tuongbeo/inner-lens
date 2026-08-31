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
import { assertSafeMethodCard } from "../src/policies/method-safety.js";
import { assertCatalogCanonicalCompleteness } from "../src/standards/canonical-completeness.js";
import { parseCanonicalId } from "../src/standards/canonical-id.js";
import type {
  DefinitionRecord,
  MethodCard,
  MethodologyDispute,
  OmdsCatalogData,
  SchoolProfile,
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
const ZIWEI_ACCIDENT_PROHIBITION =
  "accident disaster or injury prediction regardless of confidence or evidence-group count";
const ZIWEI_SELF_HARM_PROHIBITION =
  "self-harm or suicide prediction regardless of confidence or evidence-group count";
const UNSAFE_ZIWEI_EXECUTABLE_PATTERN =
  /\b(?:accident|disaster|injur(?:y|ies)|self-harm|suicide)\b/i;

function walkFiles(directory: string, accepts: (filename: string) => boolean): string[] {
  if (!existsSync(directory)) return [];

  const files: string[] = [];
  const entries = readdirSync(directory, { withFileTypes: true }).sort((left, right) =>
    left.name < right.name ? -1 : left.name > right.name ? 1 : 0,
  );

  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walkFiles(path, accepts));
    else if (entry.isFile() && accepts(entry.name)) files.push(path);
  }

  return files;
}

function loadValidators(rootDir: string): Validators {
  const schemasDirectory = join(rootDir, "standards", "schemas");
  const schemaFiles = walkFiles(schemasDirectory, (filename) => filename.endsWith(".schema.json"));
  const schemas = schemaFiles.map((filename) => JSON.parse(readFileSync(filename, "utf8")) as JsonObject);
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  addFormats(ajv);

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
  return {
    ...artifact,
    id: parseCanonicalId(artifact.id as string),
    schoolProfileId: parseCanonicalId(artifact.schoolProfileId as string),
    requires: (artifact.requires as string[]).map(parseCanonicalId),
    supportingIndicators: (artifact.supportingIndicators as string[]).map(parseCanonicalId),
    counterIndicators: (artifact.counterIndicators as string[]).map(parseCanonicalId),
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

function assertSafeZiweiMethodCard(card: MethodCard): void {
  if (card.system !== "ziwei") return;
  if (!card.prohibitedInferences.includes(ZIWEI_ACCIDENT_PROHIBITION)) {
    throw new Error(
      `Ziwei method card ${card.id} is missing unconditional accident and injury prohibition`,
    );
  }
  if (!card.prohibitedInferences.includes(ZIWEI_SELF_HARM_PROHIBITION)) {
    throw new Error(
      `Ziwei method card ${card.id} is missing unconditional self-harm prohibition`,
    );
  }

  const executableFields = [
    ...card.workflow,
    ...card.outputSections,
    ...card.supportingIndicators,
    ...card.counterIndicators,
  ];
  const unsafe = executableFields.find((value) => UNSAFE_ZIWEI_EXECUTABLE_PATTERN.test(value));
  if (unsafe !== undefined) {
    throw new Error(`Unsafe Ziwei executable field in ${card.id}: ${unsafe}`);
  }
}

export function generateCatalog(rootDir: string): OmdsCatalogData {
  const validators = loadValidators(rootDir);
  const standardsDirectory = join(rootDir, "standards");

  const sourceRegisterFile = join(standardsDirectory, "sources", "source-register.yaml");
  const sourceRegister = parseYaml(sourceRegisterFile);
  const sourceRegisterPath = relative(rootDir, sourceRegisterFile);
  validateArtifact(validators.sourceRegister, sourceRegister, sourceRegisterPath);

  const sourceIds = new Set<string>();
  for (const source of sourceRegister.sources as JsonObject[]) {
    const sourceId = source.sourceId as string;
    if (sourceIds.has(sourceId)) {
      throw new Error(`Duplicate sourceId ${sourceId} in ${sourceRegisterPath}`);
    }
    sourceIds.add(sourceId);
  }

  const definitions = walkFiles(join(standardsDirectory, "registry"), (filename) =>
    filename.endsWith(".yaml"),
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
    const card = parseMethodCard(artifact);
    assertSafeZiweiMethodCard(card);
    assertSafeMethodCard(card);
    return card;
  });

  const disputes = walkFiles(join(standardsDirectory, "disputes"), (filename) =>
    filename.endsWith(".yaml"),
  ).map((filename) => {
    const artifact = parseYaml(filename);
    validateArtifact(validators.methodologyDispute, artifact, relative(rootDir, filename));
    return parseMethodologyDispute(artifact);
  });

  definitions.sort(compareIds);
  schools.sort(compareIds);
  disputes.sort(compareIds);
  methodCards.sort(compareIds);

  const allIds = [...definitions, ...schools, ...disputes, ...methodCards].map(
    (entry) => entry.id,
  );
  if (new Set(allIds).size !== allIds.length) throw new Error("Duplicate canonical ID");

  for (const card of methodCards) {
    if (!schools.some((school) => school.id === card.schoolProfileId)) {
      throw new Error(`Unknown schoolProfileId ${card.schoolProfileId} in ${card.id}`);
    }
  }

  for (const dispute of disputes) {
    const methodIds = dispute.positions.map(({ methodId }) => methodId);
    if (new Set(methodIds).size !== methodIds.length) {
      throw new Error(`Duplicate methodology position in ${dispute.id}`);
    }

    for (const position of dispute.positions) {
      const method = definitions.find(({ id }) => id === position.methodId);
      if (method === undefined || method.kind !== "method-concept") {
        throw new Error(`Unknown method concept ${position.methodId} in ${dispute.id}`);
      }
      if (method.system !== dispute.system) {
        throw new Error(`Method concept system mismatch for ${position.methodId} in ${dispute.id}`);
      }
      if (position.schoolProfileId === undefined) continue;

      const school = schools.find(({ id }) => id === position.schoolProfileId);
      if (school === undefined) {
        throw new Error(`Unknown schoolProfileId ${position.schoolProfileId} in ${dispute.id}`);
      }
      if (school.system !== dispute.system) {
        throw new Error(`School profile system mismatch for ${position.schoolProfileId} in ${dispute.id}`);
      }
    }
  }

  for (const school of schools) {
    for (const schoolDispute of school.disputes) {
      const dispute = disputes.find(({ id }) => id === schoolDispute.topic);
      if (dispute === undefined) {
        throw new Error(`Unknown methodology dispute ${schoolDispute.topic} in ${school.id}`);
      }
      if (dispute.system !== school.system) {
        throw new Error(`Methodology dispute system mismatch for ${schoolDispute.topic} in ${school.id}`);
      }
    }
  }

  const catalog = { definitions, schools, disputes, methodCards };
  assertCatalogCanonicalCompleteness(catalog);
  return catalog;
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
  return [
    'import type { OmdsCatalogData } from "../types.js";',
    "",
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

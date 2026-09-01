/// <reference types="node" />

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Ajv2020 } from "ajv/dist/2020.js";
import { parse } from "yaml";
import { isCanonicalId, parseCanonicalId } from "./canonical-id.js";
import type {
  ClaimRuleRecord,
  MethodActivationRecord,
  OmdsCatalogInput,
  ReviewRecord,
} from "./types.js";

export type SourceRole =
  | "method-authority"
  | "calculation-library"
  | "calculation-oracle"
  | "differential-oracle"
  | "static-tables"
  | "normalization-note"
  | "dissent"
  /** Legacy migration evidence; never authorizes an active claim rule. */
  | "methodology-reference";

export interface MethodActivationRegistry {
  records: readonly MethodActivationRecord[];
  sourceRoles: ReadonlyMap<string, SourceRole>;
}

type JsonObject = Record<string, unknown>;

const ACTIVATION_SCHEMA_ID = "https://inner.lens/omds/schemas/method-activation.schema.json";
const SOURCE_ROLES = new Set<SourceRole>([
  "method-authority",
  "calculation-library",
  "calculation-oracle",
  "differential-oracle",
  "static-tables",
  "normalization-note",
  "dissent",
  "methodology-reference",
]);
const ORACLE_SOURCE_ROLES = new Set<SourceRole>(["calculation-oracle", "differential-oracle"]);

function assertObject(value: unknown, description: string): asserts value is JsonObject {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`Expected object in ${description}`);
  }
}

function parseActivationRecord(value: JsonObject): MethodActivationRecord {
  return {
    ...value,
    methodCardId: parseCanonicalId(value.methodCardId as string),
    claimRules: (value.claimRules as JsonObject[]).map((rule) => ({
      ...rule,
      id: parseCanonicalId(rule.id as string),
      temporalLayers: [...(rule.temporalLayers as ClaimRuleRecord["temporalLayers"])],
      sourceIds: [...(rule.sourceIds as string[])],
    })),
    oracleRefs: [...(value.oracleRefs as string[])],
    reviews: (value.reviews as ReviewRecord[]).map((review) => ({ ...review })),
  } as MethodActivationRecord;
}

export function loadMethodActivationRegistry(rootDir: string): MethodActivationRegistry {
  const activationFile = join(rootDir, "standards", "activation", "method-activation.yaml");
  const schemaFile = join(rootDir, "standards", "schemas", "method-activation.schema.json");
  const activation = parse(readFileSync(activationFile, "utf8")) as unknown;
  const schema = JSON.parse(readFileSync(schemaFile, "utf8")) as JsonObject;
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  ajv.addSchema(schema);
  const validate = ajv.getSchema(ACTIVATION_SCHEMA_ID);
  if (!validate) throw new Error(`Missing method activation schema ${ACTIVATION_SCHEMA_ID}`);
  if (!validate(activation)) {
    const details = validate.errors
      ?.map((error) => `${error.instancePath || "/"} ${error.message ?? "is invalid"}`)
      .join("; ");
    throw new Error(`Invalid method activation registry: ${details ?? "schema validation failed"}`);
  }
  assertObject(activation, activationFile);

  const sourceRegisterFile = join(rootDir, "standards", "sources", "source-register.yaml");
  const sourceRegister = parse(readFileSync(sourceRegisterFile, "utf8")) as unknown;
  assertObject(sourceRegister, sourceRegisterFile);
  if (!Array.isArray(sourceRegister.sources)) {
    throw new Error(`Expected sources array in ${sourceRegisterFile}`);
  }
  const sourceRoles = new Map<string, SourceRole>();
  for (const source of sourceRegister.sources) {
    assertObject(source, sourceRegisterFile);
    const sourceId = source.sourceId;
    const role = source.role;
    if (typeof sourceId !== "string" || typeof role !== "string") {
      throw new Error(`Invalid source role entry in ${sourceRegisterFile}`);
    }
    if (!SOURCE_ROLES.has(role as SourceRole)) {
      throw new Error(`Unknown source role ${role} in ${sourceRegisterFile}`);
    }
    sourceRoles.set(sourceId, role as SourceRole);
  }

  return {
    records: (activation.records as JsonObject[]).map(parseActivationRecord),
    sourceRoles,
  };
}

export function assertActivationRecord(record: MethodActivationRecord): void {
  if (!isCanonicalId(record.methodCardId)) {
    throw new Error(`Invalid activation method card ID ${record.methodCardId}`);
  }
  if (!Number.isInteger(record.methodVersion) || record.methodVersion < 1) {
    throw new Error(`Invalid method version for ${record.methodCardId}`);
  }

  const claimRuleIds = new Set<string>();
  for (const claimRule of record.claimRules) {
    if (!isCanonicalId(claimRule.id)) throw new Error(`Invalid claim rule ID ${claimRule.id}`);
    if (claimRuleIds.has(claimRule.id)) {
      throw new Error(`Duplicate claim-rule ID ${claimRule.id} in ${record.methodCardId}`);
    }
    claimRuleIds.add(claimRule.id);
  }

  if (record.state !== "active") return;
  if (record.claimRules.length === 0) {
    throw new Error(`Active method ${record.methodCardId} requires at least one claim rule`);
  }
  if (record.reviews.some(({ decision }) => decision === "rejected")) {
    throw new Error(`Active method ${record.methodCardId} cannot include a rejected review`);
  }

  const approvals = new Map<ReviewRecord["role"], ReviewRecord>();
  for (const review of record.reviews) {
    if (review.decision === "approved" && !approvals.has(review.role)) approvals.set(review.role, review);
  }
  const owner = approvals.get("domain-owner");
  const independent = approvals.get("independent-method-review");
  if (!owner) throw new Error(`Active method ${record.methodCardId} requires approved domain-owner review`);
  if (!independent) {
    throw new Error(`Active method ${record.methodCardId} requires approved independent-method-review`);
  }
  const ownerReviewers = new Set(
    record.reviews
      .filter(({ role, decision }) => role === "domain-owner" && decision === "approved")
      .map(({ reviewer }) => reviewer),
  );
  const sameReviewerServesBothRoles = record.reviews.some(
    ({ role, reviewer, decision }) =>
      role === "independent-method-review" && decision === "approved" && ownerReviewers.has(reviewer),
  );
  if (sameReviewerServesBothRoles) {
    throw new Error(`Active method ${record.methodCardId} cannot use the same reviewer in both roles`);
  }
}

function assertKnownSource(sourceId: string, registry: MethodActivationRegistry, owner: string): SourceRole {
  const role = registry.sourceRoles.get(sourceId);
  if (!role) throw new Error(`Unknown activation source ${sourceId} in ${owner}`);
  return role;
}

export function assertMethodActivation(
  catalog: OmdsCatalogInput,
  registry: MethodActivationRegistry,
): void {
  const recordsByMethodId = new Map<string, MethodActivationRecord>();
  const claimOwners = new Map<string, string>();

  for (const record of registry.records) {
    assertActivationRecord(record);
    if (recordsByMethodId.has(record.methodCardId)) {
      throw new Error(`Duplicate activation record for ${record.methodCardId}`);
    }
    recordsByMethodId.set(record.methodCardId, record);

    for (const claimRule of record.claimRules) {
      const existingOwner = claimOwners.get(claimRule.id);
      if (existingOwner) {
        throw new Error(`Claim-rule ID ${claimRule.id} is owned by both ${existingOwner} and ${record.methodCardId}`);
      }
      claimOwners.set(claimRule.id, record.methodCardId);
      for (const sourceId of claimRule.sourceIds) assertKnownSource(sourceId, registry, claimRule.id);
    }
    for (const oracleRef of record.oracleRefs) {
      const role = assertKnownSource(oracleRef, registry, record.methodCardId);
      if (!ORACLE_SOURCE_ROLES.has(role)) {
        throw new Error(`Oracle reference ${oracleRef} in ${record.methodCardId} must be an oracle source`);
      }
    }
  }

  const cardsById = new Map(catalog.methodCards.map((card) => [card.id, card]));
  for (const record of registry.records) {
    const methodCard = cardsById.get(record.methodCardId);
    if (!methodCard) throw new Error(`Unknown method ID ${record.methodCardId} in activation registry`);
    if (methodCard.version !== record.methodVersion) {
      throw new Error(`Activation version mismatch for ${record.methodCardId}: expected ${methodCard.version}, received ${record.methodVersion}`);
    }
  }
  for (const methodCard of catalog.methodCards) {
    if (!recordsByMethodId.has(methodCard.id)) {
      throw new Error(`Missing activation record for ${methodCard.id}`);
    }
  }

  for (const record of registry.records) {
    if (record.state !== "active") continue;
    for (const claimRule of record.claimRules) {
      const hasMethodAuthority = claimRule.sourceIds.some((sourceId) =>
        registry.sourceRoles.get(sourceId) === "method-authority");
      if (!hasMethodAuthority) {
        throw new Error(`Active claim rule ${claimRule.id} requires a method-authority source`);
      }
      const isTemporal = claimRule.temporalLayers.some((layer) => layer !== "natal");
      if (isTemporal && record.oracleRefs.length === 0) {
        throw new Error(`Active temporal claim rule ${claimRule.id} requires oracle refs`);
      }
    }

    const unresolvedDispute = catalog.disputes.find((dispute) =>
      dispute.unresolved && dispute.positions.some((position) => position.methodId === record.methodCardId));
    if (unresolvedDispute) {
      throw new Error(`Method ${record.methodCardId} with unresolved dispute cannot be active`);
    }
  }
}

export type { ClaimRuleRecord, MethodActivationRecord, ReviewRecord } from "./types.js";

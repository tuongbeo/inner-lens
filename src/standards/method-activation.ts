/// <reference types="node" />

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Ajv2020 } from "ajv/dist/2020.js";
import { parse } from "yaml";
import type { InsightSystem } from "../core/contracts.js";
import { isCanonicalId, parseCanonicalId, type CanonicalId } from "./canonical-id.js";
import { loadPrivateOwnerAttestations, type PrivateOwnerAttestationV1 } from "./private-owner-attestation.js";
import type { ClaimRuleReviewRecord } from "./claim-rule-review.js";
import type {
  ClaimRuleRecord,
  DisputeWaiverRecord,
  MethodActivationRecord,
  MethodologyDispute,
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
  | "methodology-reference"
  /** Pinned classical text cited by name; carries lineage metadata, never method authority. */
  | "classical-text";

export interface MethodActivationRegistry {
  records: readonly MethodActivationRecord[];
  sourceRoles: ReadonlyMap<string, SourceRole>;
  sourceRecords: ReadonlyMap<string, ActivationSourceRecord>;
  /** Task-1 private owner attestations, keyed by `attestationId`. */
  attestations: ReadonlyMap<string, PrivateOwnerAttestationV1>;
}

export interface ActivationSourceRecord {
  role: SourceRole;
  revision: string;
  reviewStatus: "proposed" | "source-checked" | "cross-validated" | "rejected" | "owner-attested";
  systems: readonly InsightSystem[];
  schoolProfileIds: readonly CanonicalId[];
  /**
   * Private-owner-attestation IDs (see `src/standards/private-owner-attestation.ts`)
   * linked to this source record. For a `method-authority` source whose
   * `reviewStatus` is `owner-attested`, at least one of these must resolve
   * to a real attestation record whose own `revision` equals this source's
   * `revision` (see `assertAttestedMethodAuthority`).
   */
  attestationIds?: readonly string[];
  /**
   * Repository-relative paths (each pinned to `^conformance/.*\.json$` by the source-register
   * schema) to the differential-comparison fixture(s) that back this source's `cross-validated`
   * `reviewStatus`. Required by the schema whenever `reviewStatus === "cross-validated"`, and
   * checked to actually exist on disk by `assertCrossValidatedEvidence` -- so promoting a source
   * to `cross-validated` by editing one YAML word, with no real evidence backing it, is rejected.
   */
  differentialEvidence?: readonly string[];
  /** `classical-text` sources only (the schema requires them for that role and forbids them otherwise). */
  author?: string;
  era?: string;
  lineageGroup?: string;
  edition?: string;
  /** Names used when citing the text, both Han and Vietnamese. */
  citeAs?: readonly string[];
  pinnedFiles?: readonly { path: string; sha256: string }[];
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
  "classical-text",
]);
const ORACLE_SOURCE_ROLES = new Set<SourceRole>(["calculation-oracle", "differential-oracle"]);
const PINNED_REVISION = /^[0-9a-f]{40}$/;
/** `classical-text` sources pin the Wikisource numeric revid (decimal string); integrity lives in `pinnedFiles[].sha256`. */
const WIKISOURCE_REVID = /^[0-9]+$/;
const UNVERIFIED_LINEAGE_GROUP = "unverified";
const TEMPORAL_LAYERS_BY_SYSTEM = {
  liuyao: new Set(["casting-moment"]),
  bazi: new Set(["natal", "long-cycle", "annual", "monthly", "daily"]),
  ziwei: new Set(["natal", "long-cycle", "annual", "monthly", "daily"]),
} as const;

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
    disputeWaivers: (value.disputeWaivers as JsonObject[]).map((waiver) => ({
      ...waiver,
      disputeId: parseCanonicalId(waiver.disputeId as string),
      compensatingControls: [...(waiver.compensatingControls as string[])],
    })) as DisputeWaiverRecord[],
  } as MethodActivationRecord;
}

function parseSourceSchoolScope(value: unknown, sourceId: string): CanonicalId[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new Error(`Invalid school scope for ${sourceId}`);
  return value.map((schoolProfileId) => {
    if (typeof schoolProfileId !== "string") throw new Error(`Invalid school scope for ${sourceId}`);
    return parseCanonicalId(schoolProfileId);
  });
}

function parseSourceAttestationIds(value: unknown, sourceId: string): string[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) throw new Error(`Invalid attestation IDs for ${sourceId}`);
  return value.map((attestationId) => {
    if (typeof attestationId !== "string" || attestationId.length === 0) {
      throw new Error(`Invalid attestation IDs for ${sourceId}`);
    }
    return attestationId;
  });
}

function parseSourceDifferentialEvidence(value: unknown, sourceId: string): string[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) throw new Error(`Invalid differential evidence for ${sourceId}`);
  return value.map((entry) => {
    if (typeof entry !== "string" || entry.length === 0) {
      throw new Error(`Invalid differential evidence for ${sourceId}`);
    }
    return entry;
  });
}

/**
 * A `reviewStatus: cross-validated` claim must be backed by real, checked-in differential
 * evidence -- not satisfiable by editing one word in the YAML. The source-register schema already
 * requires `differentialEvidence` to be a non-empty array of `conformance/**\/*.json` paths
 * whenever `reviewStatus === "cross-validated"`; this checks each referenced path actually exists
 * on disk, mirroring `assertAttestedMethodAuthority`'s "an ID alone is not evidence, it must
 * resolve to something real" pattern for owner-attested method authority.
 */
export function assertCrossValidatedEvidence(sourceId: string, source: ActivationSourceRecord, rootDir: string): void {
  if (source.reviewStatus !== "cross-validated") return;
  const evidence = source.differentialEvidence ?? [];
  if (evidence.length === 0) {
    throw new Error(`cross-validated source ${sourceId} requires at least one differentialEvidence file`);
  }
  for (const relativePath of evidence) {
    if (!existsSync(join(rootDir, relativePath))) {
      throw new Error(`cross-validated source ${sourceId} differentialEvidence file does not exist: ${relativePath}`);
    }
  }
}

function parseSourceSystems(value: unknown, sourceId: string): InsightSystem[] {
  if (!Array.isArray(value) && value !== undefined) {
    throw new Error(`Invalid system scope for ${sourceId}`);
  }
  const systems = value ?? [];
  if (systems.some((system) => system !== "liuyao" && system !== "bazi" && system !== "ziwei")) {
    throw new Error(`Invalid system scope for ${sourceId}`);
  }
  return [...systems] as InsightSystem[];
}

function parseClassicalTextFields(
  source: JsonObject,
  sourceId: string,
): Pick<ActivationSourceRecord, "author" | "era" | "lineageGroup" | "edition" | "citeAs" | "pinnedFiles"> {
  const text = (field: string): string => {
    const value = source[field];
    if (typeof value !== "string" || value.length === 0) throw new Error(`Invalid ${field} for classical-text source ${sourceId}`);
    return value;
  };
  const { citeAs, pinnedFiles } = source;
  if (!Array.isArray(citeAs) || citeAs.length === 0 || !citeAs.every((name) => typeof name === "string" && name.length > 0)) {
    throw new Error(`Invalid citeAs for classical-text source ${sourceId}`);
  }
  if (!Array.isArray(pinnedFiles) || pinnedFiles.length === 0) {
    throw new Error(`Invalid pinnedFiles for classical-text source ${sourceId}`);
  }
  return {
    author: text("author"),
    era: text("era"),
    lineageGroup: text("lineageGroup"),
    edition: text("edition"),
    citeAs: citeAs as string[],
    pinnedFiles: pinnedFiles.map((entry) => {
      if (typeof entry !== "object" || entry === null) throw new Error(`Invalid pinnedFiles for classical-text source ${sourceId}`);
      const { path, sha256 } = entry as JsonObject;
      if (typeof path !== "string" || typeof sha256 !== "string") {
        throw new Error(`Invalid pinnedFiles for classical-text source ${sourceId}`);
      }
      return { path, sha256 };
    }),
  };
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
  const sourceRecords = new Map<string, ActivationSourceRecord>();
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
    const revision = source.revision;
    const reviewStatus = source.reviewStatus;
    if (typeof revision !== "string"
      || !(role === "classical-text" ? WIKISOURCE_REVID : PINNED_REVISION).test(revision)) {
      throw new Error(`Invalid pinned revision for ${sourceId}`);
    }
    if (reviewStatus !== "proposed" && reviewStatus !== "source-checked"
      && reviewStatus !== "cross-validated" && reviewStatus !== "rejected"
      && reviewStatus !== "owner-attested") {
      throw new Error(`Invalid review status for ${sourceId}`);
    }
    const sourceRecord: ActivationSourceRecord = {
      role: role as SourceRole,
      revision,
      reviewStatus,
      systems: parseSourceSystems(source.systems, sourceId),
      schoolProfileIds: parseSourceSchoolScope(source.schoolProfileIds, sourceId),
      attestationIds: parseSourceAttestationIds(source.attestationIds, sourceId),
      differentialEvidence: parseSourceDifferentialEvidence(source.differentialEvidence, sourceId),
      ...(role === "classical-text" ? parseClassicalTextFields(source, sourceId) : {}),
    };
    assertCrossValidatedEvidence(sourceId, sourceRecord, rootDir);
    sourceRoles.set(sourceId, sourceRecord.role);
    sourceRecords.set(sourceId, sourceRecord);
  }

  const attestations = new Map(
    loadPrivateOwnerAttestations(rootDir).map((attestation) => [attestation.attestationId, attestation]),
  );

  return {
    records: (activation.records as JsonObject[]).map(parseActivationRecord),
    sourceRoles,
    sourceRecords,
    attestations,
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

  const hasApprovedSafetyReview = record.reviews.some(
    ({ role, decision }) => role === "normalization-safety-review" && decision === "approved",
  );
  if (!hasApprovedSafetyReview) {
    throw new Error(`Active method ${record.methodCardId} requires an approved normalization-safety-review`);
  }
}

function assertKnownSource(
  sourceId: string,
  registry: MethodActivationRegistry,
  owner: string,
): ActivationSourceRecord {
  const source = registry.sourceRecords.get(sourceId);
  if (!source) throw new Error(`Unknown activation source ${sourceId} in ${owner}`);
  return source;
}

function assertScopedReviewedSource(
  sourceId: string,
  source: ActivationSourceRecord,
  methodCard: OmdsCatalogInput["methodCards"][number],
  purpose: "method authority" | "oracle",
): void {
  if (!PINNED_REVISION.test(source.revision)) {
    throw new Error(`${purpose} source ${sourceId} for ${methodCard.id} must have an exact pinned revision`);
  }
  // Oracle sources are gated on independent cross-validation; owner-attested
  // status must never satisfy an oracle requirement. Method-authority sources
  // have their own review-status gate in `assertAttestedMethodAuthority`.
  if (purpose === "oracle" && source.reviewStatus !== "cross-validated") {
    throw new Error(`${purpose} source ${sourceId} for ${methodCard.id} must be cross-validated`);
  }
  if (source.systems.length === 0 || source.schoolProfileIds.length === 0) {
    throw new Error(`${purpose} source ${sourceId} for ${methodCard.id} is unscoped`);
  }
  if (source.systems.length !== 1 || source.systems[0] !== methodCard.system) {
    throw new Error(`${purpose} source ${sourceId} for ${methodCard.id} has wrong system scope`);
  }
  if (source.schoolProfileIds.length !== 1 || source.schoolProfileIds[0] !== methodCard.schoolProfileId) {
    throw new Error(`${purpose} source ${sourceId} for ${methodCard.id} has wrong school scope`);
  }
}

/**
 * Method-authority-only gate: the source must carry `owner-attested` review
 * status, and at least one of its `attestationIds` must resolve to a real
 * private owner attestation whose own pinned `revision` equals this source
 * record's `revision` — so a source cannot inherit an attestation issued
 * against a different (e.g. stale) revision. Never applied to oracle
 * sources: `owner-attested` must never satisfy an oracle requirement.
 */
export function assertAttestedMethodAuthority(
  sourceId: string,
  source: ActivationSourceRecord,
  methodCard: OmdsCatalogInput["methodCards"][number],
  attestations: ReadonlyMap<string, PrivateOwnerAttestationV1>,
): void {
  if (source.reviewStatus !== "owner-attested") {
    throw new Error(`method authority source ${sourceId} for ${methodCard.id} must be owner-attested`);
  }
  const attestationIds = source.attestationIds ?? [];
  const hasMatchingAttestedRevision = attestationIds.some((attestationId) => {
    const attestation = attestations.get(attestationId);
    return attestation !== undefined && attestation.revision === source.revision;
  });
  if (!hasMatchingAttestedRevision) {
    throw new Error(
      `method authority source ${sourceId} for ${methodCard.id} has no attested authority revision`,
    );
  }
}

/**
 * Career attribution plan, decision D3 (ruling R3). A `classical-text` source may back an active
 * claim rule only when the owning method card declares `attributionCatalog: true`; on any other
 * card citing one is an error, so non-flagged cards keep exactly the method-authority path. On a
 * flagged card every cited source must be either `method-authority` or `classical-text`, so a
 * foreign role cannot ride along beside a valid text. Returns the cited `classical-text` IDs.
 */
function assertClassicalTextAuthorityPolicy(
  claimRule: ClaimRuleRecord,
  methodCard: OmdsCatalogInput["methodCards"][number],
  registry: MethodActivationRegistry,
): string[] {
  const roleOf = (sourceId: string): SourceRole => assertKnownSource(sourceId, registry, claimRule.id).role;
  const classicalSourceIds = claimRule.sourceIds.filter((sourceId) => roleOf(sourceId) === "classical-text");
  if (classicalSourceIds.length > 0 && methodCard.attributionCatalog !== true) {
    throw new Error(
      `Active claim rule ${claimRule.id} cites classical-text source ${classicalSourceIds[0]}, but ${methodCard.id} does not declare attributionCatalog: true`,
    );
  }
  if (methodCard.attributionCatalog === true) {
    const foreign = claimRule.sourceIds.filter((sourceId) =>
      roleOf(sourceId) !== "method-authority" && roleOf(sourceId) !== "classical-text");
    // With nothing valid cited, the caller's "requires a ... source" error is the clearer message.
    if (foreign.length > 0 && foreign.length < claimRule.sourceIds.length) {
      throw new Error(
        `Active claim rule ${claimRule.id} source ${foreign[0]} for ${methodCard.id} must be method-authority or classical-text`,
      );
    }
  }
  return classicalSourceIds;
}

/**
 * Scope and review gate for a `classical-text` source backing a flagged card's claim rule. Mirrors
 * `assertScopedReviewedSource`, except the revision is the Wikisource numeric revid (ruling R6) and
 * no owner attestation is involved (D3). The text must be scoped to exactly the card's system; a
 * text that declares a school scope must declare exactly the card's school. It must be at least
 * `source-checked` (a `proposed` or `rejected` text never backs a claim rule).
 */
function assertScopedClassicalTextSource(
  sourceId: string,
  source: ActivationSourceRecord,
  methodCard: OmdsCatalogInput["methodCards"][number],
): void {
  if (!WIKISOURCE_REVID.test(source.revision)) {
    throw new Error(`classical-text source ${sourceId} for ${methodCard.id} must have an exact pinned revision`);
  }
  // Ruling R7 (defense in depth): a text whose lineage is unverified, or not recorded, is never an
  // independent classical source and never backs a flagged card's claim rule.
  if (source.lineageGroup === undefined || source.lineageGroup === UNVERIFIED_LINEAGE_GROUP) {
    throw new Error(`classical-text source ${sourceId} for ${methodCard.id} has an unverified lineage`);
  }
  if (source.reviewStatus !== "source-checked" && source.reviewStatus !== "cross-validated") {
    throw new Error(`classical-text source ${sourceId} for ${methodCard.id} must be source-checked`);
  }
  if (source.systems.length === 0) {
    throw new Error(`classical-text source ${sourceId} for ${methodCard.id} is unscoped`);
  }
  if (source.systems.length !== 1 || source.systems[0] !== methodCard.system) {
    throw new Error(`classical-text source ${sourceId} for ${methodCard.id} has wrong system scope`);
  }
  if (source.schoolProfileIds.length > 0
    && (source.schoolProfileIds.length !== 1 || source.schoolProfileIds[0] !== methodCard.schoolProfileId)) {
    throw new Error(`classical-text source ${sourceId} for ${methodCard.id} has wrong school scope`);
  }
}

function assertCardOwnsAuthoritySource(
  sourceId: string,
  source: ActivationSourceRecord,
  methodCard: OmdsCatalogInput["methodCards"][number],
): void {
  const sourceRef = methodCard.sources.find((reference) => reference.sourceId === sourceId);
  if (!sourceRef) {
    throw new Error(`Method authority source ${sourceId} is not owned by ${methodCard.id}`);
  }
  if (sourceRef.revision !== source.revision) {
    throw new Error(`Method authority source ${sourceId} in ${methodCard.id} must use the exact pinned revision`);
  }
}

function assertClaimRuleOwnershipAndTemporalScope(
  claimRule: ClaimRuleRecord,
  methodCard: OmdsCatalogInput["methodCards"][number],
): void {
  const requiredNamespace = `${methodCard.system}.claim.`;
  if (!claimRule.id.startsWith(requiredNamespace)) {
    throw new Error(`Claim-rule ID ${claimRule.id} must use the ${methodCard.system}.claim namespace`);
  }
  const allowedTemporalLayers = TEMPORAL_LAYERS_BY_SYSTEM[methodCard.system];
  for (const layer of claimRule.temporalLayers) {
    if (!allowedTemporalLayers.has(layer)) {
      throw new Error(`Claim-rule ${claimRule.id} cannot use temporal layer ${layer} for ${methodCard.system}`);
    }
  }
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
      const source = assertKnownSource(oracleRef, registry, record.methodCardId);
      if (!ORACLE_SOURCE_ROLES.has(source.role)) {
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
    const methodCard = cardsById.get(record.methodCardId)!;
    for (const claimRule of record.claimRules) {
      assertClaimRuleOwnershipAndTemporalScope(claimRule, methodCard);
      const authoritySourceIds = claimRule.sourceIds.filter((sourceId) =>
        assertKnownSource(sourceId, registry, claimRule.id).role === "method-authority");
      const classicalSourceIds = assertClassicalTextAuthorityPolicy(claimRule, methodCard, registry);
      if (authoritySourceIds.length === 0 && classicalSourceIds.length === 0) {
        throw new Error(methodCard.attributionCatalog === true
          ? `Active claim rule ${claimRule.id} requires a method-authority or classical-text source`
          : `Active claim rule ${claimRule.id} requires a method-authority source`);
      }
      for (const sourceId of classicalSourceIds) {
        const source = assertKnownSource(sourceId, registry, claimRule.id);
        assertScopedClassicalTextSource(sourceId, source, methodCard);
        assertCardOwnsAuthoritySource(sourceId, source, methodCard);
      }
      for (const sourceId of authoritySourceIds) {
        const source = assertKnownSource(sourceId, registry, claimRule.id);
        assertScopedReviewedSource(sourceId, source, methodCard, "method authority");
        assertCardOwnsAuthoritySource(sourceId, source, methodCard);
        assertAttestedMethodAuthority(sourceId, source, methodCard, registry.attestations);
      }
      const isTemporal = claimRule.temporalLayers.some((layer) => layer !== "natal");
      if (isTemporal && record.oracleRefs.length === 0) {
        throw new Error(`Active temporal claim rule ${claimRule.id} requires oracle refs`);
      }
    }
    for (const oracleRef of record.oracleRefs) {
      const source = assertKnownSource(oracleRef, registry, record.methodCardId);
      assertScopedReviewedSource(oracleRef, source, methodCard, "oracle");
    }

    assertUnresolvedDisputesWaived(record, methodCard, catalog.disputes);
  }
}

/**
 * Task 6 finding M-4. The unresolved-dispute activation gate, rebuilt so it can actually fire.
 *
 * The previous gate compared `dispute.positions[].methodId` against the activation record's
 * `methodCardId`. Those are two disjoint ID spaces by construction, and
 * `assertCanonicalCompleteness` (`src/standards/canonical-completeness.ts`) *requires* every
 * dispute position's `methodId` to resolve to a same-system `kind: "method-concept"` definition —
 * never a method-card ID. So the comparison could never be true, and the gate was dead code. The
 * live consequence: `standards/disputes/bazi-useful-god-concepts.yaml` is `unresolved: true` with
 * three of its four positions' school profiles simultaneously `state: active`, and nothing gated
 * that decision.
 *
 * What this checks now, in the same fail-closed style as the rest of the activation gates:
 *
 * 1. A record is *party* to a dispute when a position names its school profile
 *    (`position.schoolProfileId === methodCard.schoolProfileId`) or, as defence in depth against a
 *    future dispute keyed differently, when a position names the method card itself.
 * 2. Being party to an *unresolved* dispute refuses activation unless the record carries an
 *    explicit `disputeWaivers` entry naming that exact `disputeId`.
 * 3. A waiver must name a dispute that really exists, so a waiver cannot be satisfied by inventing
 *    a dispute ID; and it may only waive a dispute the record is genuinely party to, so a waiver
 *    cannot be pre-armed against a dispute this school has nothing to do with.
 *
 * Disposition chosen between the review's options (a) match on `schoolProfileId` and (b) require an
 * explicit waiver: **both**. (a) alone would have to either block today's three active Bazi schools
 * (removing capability this release reviewed and approved on other grounds) or be softened until it
 * stopped biting. (b) alone would leave the matching defect in place. Together, the gate fires,
 * and the three parallel Bazi school lenses stay active only because a waiver records *why* — with
 * its compensating controls named — instead of because a comparison silently never matched.
 */
export function assertUnresolvedDisputesWaived(
  record: MethodActivationRecord,
  methodCard: OmdsCatalogInput["methodCards"][number],
  disputes: readonly MethodologyDispute[],
): void {
  const isPartyTo = (dispute: MethodologyDispute): boolean => dispute.positions.some((position) => (
    position.methodId === record.methodCardId
    || (position.schoolProfileId !== undefined && position.schoolProfileId === methodCard.schoolProfileId)
  ));

  const waiversByDisputeId = new Map<string, DisputeWaiverRecord>();
  for (const waiver of record.disputeWaivers) {
    const dispute = disputes.find(({ id }) => id === waiver.disputeId);
    if (dispute === undefined) {
      throw new Error(`Dispute waiver on ${record.methodCardId} names unknown dispute ${waiver.disputeId}`);
    }
    if (!isPartyTo(dispute)) {
      throw new Error(`Dispute waiver on ${record.methodCardId} names dispute ${waiver.disputeId} it is not a position in`);
    }
    waiversByDisputeId.set(waiver.disputeId, waiver);
  }

  for (const dispute of disputes) {
    if (!dispute.unresolved || !isPartyTo(dispute)) continue;
    if (!waiversByDisputeId.has(dispute.id)) {
      throw new Error(
        `Method ${record.methodCardId} is a position in unresolved dispute ${dispute.id} and cannot be active without a recorded dispute waiver`,
      );
    }
  }
}

/**
 * Closes the gap between the two independent review layers: an activation
 * record's own inline `reviews` (checked by `assertActivationRecord`) says
 * nothing about whether the specific claim-rule *content* — its
 * `allowedObservation`, `requiredEvidenceGroups`, `counterChecks`, and
 * `prohibitedConclusions` — was itself independently reviewed and approved
 * anywhere. Without this check, a future edit could flip a method card to
 * `state: active` with a satisfying inline review while the claim rule it
 * activates has no matching `ClaimRuleReviewRecord` at all, or one that is
 * rejected, stale, or keyed to a different `methodCardId` — and
 * `assertMethodActivation` alone would never notice.
 *
 * For every `state: active` record, every one of its `claimRules` must
 * resolve — by the exact pair (`methodCardId`, `claimRuleId`) — to a
 * `ClaimRuleReviewRecord` in `claimRuleReviews` carrying at least one
 * `approved` review. `assertClaimRuleReviews` already forbids a review
 * record from existing with anything other than an all-approved `reviews`
 * array, so finding *a* matching record is sufficient here; this function
 * only adds the missing link back from activation to that record.
 *
 * HISTORICAL CONTEXT, kept for the record but no longer the current
 * behavior: this only iterates `state: active` records, and before Task 1 of
 * the integration-release plan (2026-09-04, the `foundation-private-beta` ->
 * `full-interpretation` channel switch) every Liuyao/Bazi method-activation
 * record was `state: "unavailable"`, so this function's loop body never ran
 * against them, and deleting `standards/reviews/` entirely did NOT make
 * `check:omds` fail while every record stayed `unavailable` (`loadClaimRuleReviews`
 * in `claim-rule-review.ts` silently returns `[]` if the directory does not
 * exist at all) — it still passed with a byte-identical generated output.
 * The only fail-closed protection against a missing or emptied
 * `standards/reviews/` back then was `test/standards/liuyao-bazi-claim-
 * review.test.ts` (its `"has approved domain claim rules for %s"` cases),
 * which asserts each active school has at least one loaded review record
 * regardless of any method card's activation state.
 *
 * CURRENT BEHAVIOR (post-activation): Task 1 flipped 15 method-activation
 * records to `state: "active"`, and Task 6's fix round 2 reverted three of
 * them (`bazi.method.climate-adjustment.v1`, `bazi.method.ziping-structure.v1`,
 * `ziwei.method.palace-network.v1`) back to `unavailable` because their
 * `requires` entries could never be satisfied from a prepared evidence index
 * — see `test/standards/method-prerequisite-satisfiability.test.ts`. Twelve
 * records are active today (all 7 Liuyao; Bazi strength-balancing; Ziwei
 * domain-analysis/four-transformations/global-star-system/life-body-axis).
 * This function's loop body now genuinely runs, every time, against those
 * records' claim rules. Deleting or emptying `standards/reviews/` today DOES
 * make `check:omds` fail: `loadClaimRuleReviews` returns `[]`, no
 * `methodCardId`::`claimRuleId` key resolves, and this function throws
 * `Active claim rule … has no approved claim-rule review record` for the
 * first active claim rule it checks. This function is now, itself, a live,
 * first-line fail-closed gate — not merely a second gate contingent on some
 * future activation that had not yet happened.
 */
export function assertClaimRuleActivationLinkage(
  registry: MethodActivationRegistry,
  claimRuleReviews: readonly Pick<ClaimRuleReviewRecord, "claimRuleId" | "methodCardId" | "reviews">[],
): void {
  const approvedReviewKeys = new Set(
    claimRuleReviews
      .filter((review) => review.reviews.some(({ decision }) => decision === "approved"))
      .map((review) => `${review.methodCardId}::${review.claimRuleId}`),
  );

  for (const record of registry.records) {
    if (record.state !== "active") continue;
    for (const claimRule of record.claimRules) {
      const key = `${record.methodCardId}::${claimRule.id}`;
      if (!approvedReviewKeys.has(key)) {
        throw new Error(
          `Active claim rule ${claimRule.id} on ${record.methodCardId} has no approved claim-rule review record`,
        );
      }
    }
  }
}

export type { ClaimRuleRecord, MethodActivationRecord, ReviewRecord } from "./types.js";

/// <reference types="node" />

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { Ajv2020 } from "ajv/dist/2020.js";
import { parse } from "yaml";
import { isCanonicalId, parseCanonicalId, type CanonicalId } from "./canonical-id.js";
import type { OmdsCatalogInput, ReviewRecord, SourceRef } from "./types.js";

/**
 * A single independently-reviewed Liuyao/Bazi domain claim rule: exactly
 * what an owner-attested method-authority source supports, bounded by an
 * explicit allowed observation, its evidence prerequisites, its
 * counter-checks, and the conclusions it must never produce. See
 * `docs/superpowers/plans/2026-09-01-inner-lens-liuyao-bazi-full-capability.md`
 * Task 1 for the full grounding requirement this record type exists to
 * satisfy.
 */
export interface ClaimRuleReviewRecord {
  claimRuleId: CanonicalId;
  methodCardId: CanonicalId;
  schoolProfileId: CanonicalId;
  domain: string;
  allowedObservation: string;
  requiredEvidenceGroups: string[];
  counterChecks: string[];
  prohibitedConclusions: string[];
  sourceRefs: SourceRef[];
  reviews: ReviewRecord[];
}

/**
 * The subset of a `source-register.yaml` activation source record
 * `assertClaimRuleReviews` needs to confirm a claim rule's cited authority
 * is real. Declared locally (rather than importing
 * `ActivationSourceRecord` from `./method-activation.js`) so this module
 * never depends on that one at the value or type level — the dependency
 * runs the other way (`method-activation.ts` imports this module's
 * `ClaimRuleReviewRecord` type for `assertClaimRuleActivationLinkage`) and
 * a structurally-compatible local type keeps that a one-way, cycle-free
 * relationship.
 */
export interface ClaimRuleReviewAuthoritySource {
  role: string;
  revision: string;
  reviewStatus: string;
  attestationIds?: readonly string[];
  /** Declared scope; checked for `classical-text` sources (decision D3). */
  systems?: readonly string[];
  schoolProfileIds?: readonly string[];
  /** Lineage group; a `classical-text` source must carry a verified one (ruling R7). */
  lineageGroup?: string;
}

/** The subset of a private owner attestation record needed to confirm a matching revision. */
export interface ClaimRuleReviewAttestation {
  revision: string;
}

type JsonObject = Record<string, unknown>;

const SCHEMA_ID = "https://inner.lens/omds/schemas/claim-rule-review.schema.json";
const REVIEWS_DIRECTORY = join("standards", "reviews");

function assertObject(value: unknown, description: string): asserts value is JsonObject {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`Expected object in ${description}`);
  }
}

function walkYamlFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];

  const files: string[] = [];
  const entries = readdirSync(directory, { withFileTypes: true }).sort((left, right) =>
    left.name < right.name ? -1 : left.name > right.name ? 1 : 0,
  );

  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walkYamlFiles(path));
    else if (entry.isFile() && entry.name.endsWith(".yaml")) files.push(path);
  }

  return files;
}

function buildValidator(rootDir: string) {
  const schemaFile = join(rootDir, "standards", "schemas", "claim-rule-review.schema.json");
  const sourceRefSchemaFile = join(rootDir, "standards", "schemas", "source-ref.schema.json");
  const schema = JSON.parse(readFileSync(schemaFile, "utf8")) as JsonObject;
  const sourceRefSchema = JSON.parse(readFileSync(sourceRefSchemaFile, "utf8")) as JsonObject;
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  ajv.addSchema(sourceRefSchema);
  ajv.addSchema(schema);
  const validate = ajv.getSchema(SCHEMA_ID);
  if (!validate) throw new Error(`Missing claim-rule-review schema ${SCHEMA_ID}`);
  return validate;
}

function parseRecord(record: JsonObject, filename: string): ClaimRuleReviewRecord {
  return {
    ...record,
    claimRuleId: parseCanonicalId(record.claimRuleId as string),
    methodCardId: parseCanonicalId(record.methodCardId as string),
    schoolProfileId: parseCanonicalId(record.schoolProfileId as string),
    requiredEvidenceGroups: [...(record.requiredEvidenceGroups as string[])],
    counterChecks: [...(record.counterChecks as string[])],
    prohibitedConclusions: [...(record.prohibitedConclusions as string[])],
    sourceRefs: (record.sourceRefs as JsonObject[]).map((ref) => ({ ...ref })) as unknown as SourceRef[],
    reviews: (record.reviews as JsonObject[]).map((review) => ({ ...review })) as unknown as ReviewRecord[],
  } as ClaimRuleReviewRecord;
}

/**
 * Loads and validates every claim-rule review file under
 * `<rootDir>/standards/reviews/**\/*.yaml` against the claim-rule-review
 * schema, and returns their `records` flattened into one array. Each
 * `claimRuleId` must be globally unique across every review file.
 */
export function loadClaimRuleReviews(rootDir: string): ClaimRuleReviewRecord[] {
  const validate = buildValidator(rootDir);
  const files = walkYamlFiles(join(rootDir, REVIEWS_DIRECTORY));
  const claimRuleIds = new Set<string>();
  const records: ClaimRuleReviewRecord[] = [];

  for (const file of files) {
    const document = parse(readFileSync(file, "utf8")) as unknown;
    if (!validate(document)) {
      const details = validate.errors
        ?.map((error) => `${error.instancePath || "/"} ${error.message ?? "is invalid"}`)
        .join("; ");
      throw new Error(`Invalid claim-rule review file ${file}: ${details ?? "schema validation failed"}`);
    }
    assertObject(document, file);
    if (!Array.isArray(document.records)) {
      throw new Error(`Expected records array in ${file}`);
    }

    for (const raw of document.records as JsonObject[]) {
      assertObject(raw, file);
      const record = parseRecord(raw, file);
      if (claimRuleIds.has(record.claimRuleId)) {
        throw new Error(`Duplicate claim-rule review ID ${record.claimRuleId} in ${file}`);
      }
      claimRuleIds.add(record.claimRuleId);
      records.push(record);
    }
  }

  return records;
}

/**
 * Semantic checks the schema cannot express: every claim-rule review must
 * name a real method card and school profile from the generated catalog,
 * use that method card's own `<system>.claim.` namespace, cite only source
 * IDs pinned at their exact registered revision, and cite at least one
 * `method-authority` source that is itself `owner-attested` with a linked
 * private-owner attestation whose own pinned revision matches -- or, only
 * for a card declaring `attributionCatalog: true` (decision D3), a scoped,
 * source-checked `classical-text` source instead. This mirrors
 * the ownership/namespace/authority checks `assertMethodActivation` runs
 * for activation records (`assertClaimRuleOwnershipAndTemporalScope`,
 * `assertAttestedMethodAuthority`), applied here to the independent review
 * layer instead — enforced by `generate-omds.ts`/`check:omds`, not only by
 * a test that happens to iterate a subset of school profiles.
 */
export function assertClaimRuleReviews(
  claimRuleReviews: readonly ClaimRuleReviewRecord[],
  catalog: OmdsCatalogInput,
  registeredRevisions: ReadonlyMap<string, string>,
  sourceRecords: ReadonlyMap<string, ClaimRuleReviewAuthoritySource>,
  attestations: ReadonlyMap<string, ClaimRuleReviewAttestation>,
): void {
  const cardsById = new Map(catalog.methodCards.map((card) => [card.id, card]));
  const seenClaimRuleIds = new Set<string>();

  for (const record of claimRuleReviews) {
    if (seenClaimRuleIds.has(record.claimRuleId)) {
      throw new Error(`Duplicate claim-rule review ID ${record.claimRuleId}`);
    }
    seenClaimRuleIds.add(record.claimRuleId);

    if (!isCanonicalId(record.claimRuleId)) {
      throw new Error(`Invalid claim-rule review ID ${record.claimRuleId}`);
    }

    const methodCard = cardsById.get(record.methodCardId);
    if (!methodCard) {
      throw new Error(
        `Claim-rule review ${record.claimRuleId} references unknown method card ${record.methodCardId}`,
      );
    }
    if (methodCard.schoolProfileId !== record.schoolProfileId) {
      throw new Error(
        `Claim-rule review ${record.claimRuleId} school profile ${record.schoolProfileId} does not match `
          + `method card ${methodCard.id}'s school profile ${methodCard.schoolProfileId}`,
      );
    }

    const requiredNamespace = `${methodCard.system}.claim.`;
    if (!record.claimRuleId.startsWith(requiredNamespace)) {
      throw new Error(`Claim-rule review ID ${record.claimRuleId} must use the ${requiredNamespace} namespace`);
    }

    if (record.sourceRefs.length === 0) {
      throw new Error(`Claim-rule review ${record.claimRuleId} requires at least one source reference`);
    }
    for (const sourceRef of record.sourceRefs) {
      for (const field of ["sourceId", "locator", "revision", "note"] as const) {
        if (sourceRef[field].trim().length === 0) {
          throw new Error(`Blank source reference field ${field} in ${record.claimRuleId}`);
        }
      }
      const registeredRevision = registeredRevisions.get(sourceRef.sourceId);
      if (registeredRevision === undefined) {
        throw new Error(`Unknown sourceId ${sourceRef.sourceId} in ${record.claimRuleId}`);
      }
      if (sourceRef.revision !== registeredRevision) {
        throw new Error(
          `Source revision mismatch for ${sourceRef.sourceId} in ${record.claimRuleId}: `
            + `expected ${registeredRevision}, received ${sourceRef.revision}`,
        );
      }
    }

    const authoritySources = record.sourceRefs
      .map(({ sourceId }) => sourceRecords.get(sourceId))
      .filter(
        (source): source is ClaimRuleReviewAuthoritySource =>
          source !== undefined && source.role === "method-authority",
      );
    const classicalSourceCount = assertClassicalTextReviewSources(record, methodCard, sourceRecords);
    if (authoritySources.length === 0 && classicalSourceCount === 0) {
      throw new Error(methodCard.attributionCatalog === true
        ? `Claim-rule review ${record.claimRuleId} requires a method-authority or classical-text source`
        : `Claim-rule review ${record.claimRuleId} requires a method-authority source`);
    }
    for (const source of authoritySources) {
      if (source.reviewStatus !== "owner-attested") {
        throw new Error(`Claim-rule review ${record.claimRuleId} method-authority source must be owner-attested`);
      }
      const attestationIds = source.attestationIds ?? [];
      const hasMatchingAttestedRevision = attestationIds.some(
        (attestationId) => attestations.get(attestationId)?.revision === source.revision,
      );
      if (!hasMatchingAttestedRevision) {
        throw new Error(
          `Claim-rule review ${record.claimRuleId} method-authority source has no attested authority revision`,
        );
      }
    }

    if (record.reviews.length === 0) {
      throw new Error(`Claim-rule review ${record.claimRuleId} requires at least one review`);
    }
    if (record.reviews.some(({ decision }) => decision !== "approved")) {
      throw new Error(
        `Claim-rule review ${record.claimRuleId} must only be recorded once approved; `
          + "a rejected candidate must stay absent instead of being recorded",
      );
    }
    if (!record.reviews.some(({ role }) => role === "normalization-safety-review")) {
      throw new Error(`Claim-rule review ${record.claimRuleId} requires a normalization-safety-review`);
    }
  }
}

/**
 * Decision D3 (ruling R3) on the review layer, mirroring `assertMethodActivation`: a
 * `classical-text` source may back a claim-rule review only when the owning method card declares
 * `attributionCatalog: true`, needs no private owner attestation, must be at least
 * `source-checked`, and must be scoped to exactly the card's system (and, when it declares a school
 * scope, exactly the card's school). On a flagged card every cited source must be
 * `method-authority` or `classical-text`. Returns how many `classical-text` sources were cited.
 */
function assertClassicalTextReviewSources(
  record: ClaimRuleReviewRecord,
  methodCard: OmdsCatalogInput["methodCards"][number],
  sourceRecords: ReadonlyMap<string, ClaimRuleReviewAuthoritySource>,
): number {
  const flagged = methodCard.attributionCatalog === true;
  const cited = record.sourceRefs.map(({ sourceId }) => ({ sourceId, source: sourceRecords.get(sourceId) }));
  const classical = cited.filter(({ source }) => source?.role === "classical-text");
  if (classical.length > 0 && !flagged) {
    throw new Error(
      `Claim-rule review ${record.claimRuleId} cites classical-text source ${classical[0]!.sourceId}, `
        + `but ${methodCard.id} does not declare attributionCatalog: true`,
    );
  }
  if (flagged) {
    const foreign = cited.filter(({ source }) => source?.role !== "method-authority" && source?.role !== "classical-text");
    if (foreign.length > 0 && foreign.length < cited.length) {
      throw new Error(
        `Claim-rule review ${record.claimRuleId} source ${foreign[0]!.sourceId} for ${methodCard.id} `
          + "must be method-authority or classical-text",
      );
    }
  }
  for (const { sourceId, source } of classical) {
    const prefix = `Claim-rule review ${record.claimRuleId} classical-text source ${sourceId} for ${methodCard.id}`;
    if (source!.reviewStatus !== "source-checked" && source!.reviewStatus !== "cross-validated") {
      throw new Error(`${prefix} must be source-checked`);
    }
    if (source!.lineageGroup === undefined || source!.lineageGroup === "unverified") {
      throw new Error(`${prefix} has an unverified lineage`);
    }
    const systems = source!.systems ?? [];
    const schoolProfileIds = source!.schoolProfileIds ?? [];
    if (systems.length === 0) throw new Error(`${prefix} is unscoped`);
    if (systems.length !== 1 || systems[0] !== methodCard.system) throw new Error(`${prefix} has wrong system scope`);
    if (schoolProfileIds.length > 0
      && (schoolProfileIds.length !== 1 || schoolProfileIds[0] !== methodCard.schoolProfileId)) {
      throw new Error(`${prefix} has wrong school scope`);
    }
  }
  return classical.length;
}

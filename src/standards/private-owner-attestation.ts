/// <reference types="node" />

import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Ajv2020 } from "ajv/dist/2020.js";
import { parse } from "yaml";

/**
 * A metadata-only, revision-pinned record confirming that the Inner Lens
 * project owner privately verified authorship/rights of one upstream
 * repository. Every field is non-identifying: no owner name, contact
 * details, message content, screenshot, evidence path, or conversation ID
 * may ever appear on this record (`additionalProperties: false` in the
 * schema enforces this at parse time).
 */
export interface PrivateOwnerAttestationV1 {
  attestationId: string;
  sourceId: string;
  revision: string;
  attestorRole: "repository-owner";
  visibility: "private";
  evidenceCustodian: "project-owner";
  scope: "entire-repository";
  assertion: "repository-content-owner-confirmed";
  excludes: readonly [
    "external-derivative-content",
    "inner-lens-normalization",
    "chatgpt-generated-interpretation",
    "future-unpinned-revisions",
  ];
  acceptedOn: "2026-09-02";
}

/** The subset of a source-register.yaml entry an attestation is checked against. */
export interface AttestedSourceRef {
  readonly sourceId: string;
  readonly revision: string;
}

type JsonObject = Record<string, unknown>;

const ATTESTATION_SCHEMA_ID = "https://inner.lens/omds/schemas/private-owner-attestation.schema.json";
const MODULE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const SCHEMA_FILE = join(MODULE_ROOT, "standards", "schemas", "private-owner-attestation.schema.json");
const ATTESTATIONS_FILE = join("standards", "sources", "private-owner-attestations.yaml");

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function buildValidator() {
  const schema = JSON.parse(readFileSync(SCHEMA_FILE, "utf8")) as JsonObject;
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  ajv.addSchema(schema);
  const validate = ajv.getSchema(ATTESTATION_SCHEMA_ID);
  if (!validate) throw new Error(`Missing private owner attestation schema ${ATTESTATION_SCHEMA_ID}`);
  return validate;
}

/**
 * Validates a raw (already YAML/JSON-parsed) private owner attestation
 * register document against the closed schema, then applies the semantic
 * checks the schema cannot express: each attestationId must equal
 * `private-owner-attestation.<sourceId>.<acceptedOn>`, and both
 * attestationId and sourceId must be unique across the document.
 */
export function parseAttestations(document: unknown): readonly PrivateOwnerAttestationV1[] {
  const validate = buildValidator();
  if (!validate(document)) {
    const details = validate.errors
      ?.map((error) => `${error.instancePath || "/"} ${error.message ?? "is invalid"}`)
      .join("; ");
    throw new Error(`Invalid private owner attestation register: ${details ?? "schema validation failed"}`);
  }
  if (!isObject(document) || !Array.isArray(document.attestations)) {
    throw new Error("Invalid private owner attestation register: expected an attestations array");
  }
  const attestations = document.attestations as PrivateOwnerAttestationV1[];

  const attestationIds = new Set<string>();
  const sourceIds = new Set<string>();
  for (const attestation of attestations) {
    const expectedId = `private-owner-attestation.${attestation.sourceId}.${attestation.acceptedOn}`;
    if (attestation.attestationId !== expectedId) {
      throw new Error(
        `Private owner attestation ID ${attestation.attestationId} must equal ${expectedId}`,
      );
    }
    if (attestationIds.has(attestation.attestationId)) {
      throw new Error(`Duplicate private owner attestation ID ${attestation.attestationId}`);
    }
    attestationIds.add(attestation.attestationId);
    if (sourceIds.has(attestation.sourceId)) {
      throw new Error(`Duplicate private owner attestation source ID ${attestation.sourceId}`);
    }
    sourceIds.add(attestation.sourceId);
  }

  return attestations;
}

/** Loads and validates the private owner attestation register from `<rootDir>/standards/sources`. */
export function loadPrivateOwnerAttestations(rootDir: string): readonly PrivateOwnerAttestationV1[] {
  const document = parse(readFileSync(join(rootDir, ATTESTATIONS_FILE), "utf8")) as unknown;
  return parseAttestations(document);
}

/**
 * Confirms every attestation names a source that is still registered at the
 * exact same pinned revision it was attested against, so a revision bump
 * upstream cannot silently inherit an old attestation. A derived
 * method-authority record may reuse an attestation only when its repository
 * and revision exactly equal the attested source; its role-specific source
 * ID does not need to equal the attestation's original source ID, which is
 * why this check matches on the attestation's own `sourceId` against
 * `sources` rather than requiring every consumer to share one ID space.
 */
export function assertPrivateOwnerAttestations(
  attestations: readonly PrivateOwnerAttestationV1[],
  sources: readonly AttestedSourceRef[],
): void {
  const sourcesById = new Map(sources.map((source) => [source.sourceId, source]));
  const attestationIds = new Set<string>();
  const sourceIds = new Set<string>();

  for (const attestation of attestations) {
    if (attestationIds.has(attestation.attestationId)) {
      throw new Error(`Duplicate private owner attestation ID ${attestation.attestationId}`);
    }
    attestationIds.add(attestation.attestationId);
    if (sourceIds.has(attestation.sourceId)) {
      throw new Error(`Duplicate private owner attestation source ID ${attestation.sourceId}`);
    }
    sourceIds.add(attestation.sourceId);

    const source = sourcesById.get(attestation.sourceId);
    if (!source) {
      throw new Error(
        `Private owner attestation ${attestation.attestationId} references unknown source ${attestation.sourceId}`,
      );
    }
    if (source.revision !== attestation.revision) {
      throw new Error(
        `Private owner attestation revision mismatch for ${attestation.sourceId}: attested ${attestation.revision}, source pinned to ${source.revision}`,
      );
    }
  }
}

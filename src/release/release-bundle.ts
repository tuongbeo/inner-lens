/// <reference types="node" />

import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

import type { CanonicalId } from "../standards/canonical-id.js";
import {
  compatibilityManifest,
  type CompatibilityManifestV4,
} from "../standards/generated/compatibility-manifest.js";
import { OMDS_CATALOG_DIGEST } from "../standards/generated/omds-catalog.js";
import { runtimeValidationManifest } from "../standards/generated/runtime-validation-manifest.js";
import {
  loadMethodActivationRegistry,
  type ActivationSourceRecord,
} from "../standards/method-activation.js";

const REQUIRED_SYSTEMS = ["liuyao", "bazi", "ziwei"] as const;
const REQUIRED_SKILLS = [
  "synthesize-metaphysics",
  "interpret-liuyao",
  "interpret-bazi",
  "interpret-ziwei",
] as const;
const INTERPRETATION_CONTEXT_SCHEMA = join("standards", "schemas", "interpretation-context.schema.json");

export type ReleaseSystem = (typeof REQUIRED_SYSTEMS)[number];
export type ReleaseSkillId = (typeof REQUIRED_SKILLS)[number];

/**
 * The exact oracle evidence backing one system's currently-active method-activation records:
 * every distinct oracle source referenced by an active claim rule or method, pinned by its exact
 * revision, role, and review status. For a system with no active claim rule that requires oracle
 * backing (e.g. Ziwei's natal domain-reflection claims, which are owner-attested
 * method-authority-only), this list is legitimately empty -- its digest is still a real,
 * deterministic `sha256:` value, since an empty release is as pinnable as a populated one.
 */
export interface OracleFixtureRecordV1 {
  sourceId: string;
  revision: string;
  role: string;
  reviewStatus: string;
}

export interface SystemReleaseCapabilityV1 {
  system: ReleaseSystem;
  status: "active" | "unavailable";
  canonicalSchemaVersion: string;
  activeSchoolProfileIds: readonly CanonicalId[];
  activeMethodIds: readonly CanonicalId[];
  activeClaimRuleIds: readonly CanonicalId[];
  oracleFixtures: readonly OracleFixtureRecordV1[];
  /** `sha256:` digest of `oracleFixtures`' canonical serialized content. */
  oracleFixtureDigest: string;
  /** Equal to `skills["interpret-<system>"].digest` -- repeated here so a capability record is self-contained. */
  skillDigest: string;
}

export interface SkillReleaseEntryV1 {
  skillId: ReleaseSkillId;
  version: string;
  /** `sha256:` digest of the packaged Skill directory's canonical serialized content. */
  digest: string;
}

export interface InnerLensReleaseBundleV1 {
  schemaVersion: "inner-lens.release-bundle.v1";
  releaseVersion: string;
  omdsVersion: string;
  interpretationContextVersion: "omds.interpretation-context.v1";
  reportVersion: "inner-lens.interpretation-report.v2";
  runtimeManifestDigest: string;
  widgetDigest: string;
  systems: Readonly<Record<ReleaseSystem, SystemReleaseCapabilityV1>>;
  skills: Readonly<Record<ReleaseSkillId, SkillReleaseEntryV1>>;
}

type JsonObject = Record<string, unknown>;

function assertObject(value: unknown, description: string): asserts value is JsonObject {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`Expected object in ${description}`);
  }
}

/**
 * Matches `scripts/generate-compatibility-manifest.ts` and `scripts/generate-omds.ts`'s own local
 * copies of this helper. Exported so `verify-release-bundle.ts` can compare two bundles by
 * content rather than by raw, key-order-sensitive `JSON.stringify` -- a bundle this module
 * verifies "may already be independently shape-valid" per its own module doc, i.e. it may come
 * from outside this codebase's own stable-serialization conventions, so key order is never
 * guaranteed.
 */
export function recursivelySortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(recursivelySortKeys);
  if (typeof value !== "object" || value === null) return value;
  return Object.fromEntries(Object.entries(value as JsonObject)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, child]) => [key, recursivelySortKeys(child)]));
}

/** Key-order-independent JSON serialization, built on `recursivelySortKeys`. */
export function stableStringify(value: unknown): string {
  return JSON.stringify(recursivelySortKeys(value));
}

function stableSha256(value: unknown): string {
  return `sha256:${createHash("sha256")
    .update(stableStringify(value))
    .digest("hex")}`;
}

function readSchemaVersion(rootDir: string, filename: string): string {
  const schema = JSON.parse(readFileSync(join(rootDir, filename), "utf8")) as unknown;
  assertObject(schema, filename);
  assertObject(schema.properties, `${filename} properties`);
  assertObject(schema.properties.schemaVersion, `${filename} schemaVersion`);
  if (typeof schema.properties.schemaVersion.const !== "string") {
    throw new Error(`Release bundle: ${filename} must declare a schemaVersion const`);
  }
  return schema.properties.schemaVersion.const;
}

function walkFilesSorted(directory: string): string[] {
  const entries = readdirSync(directory).sort();
  return entries.flatMap((entry) => {
    const fullPath = join(directory, entry);
    return statSync(fullPath).isDirectory() ? walkFilesSorted(fullPath) : [fullPath];
  });
}

/**
 * `sha256:` digest of a packaged Skill directory's exact contents: every file's path (relative to
 * the Skill directory, so a rename changes the digest but the repository root does not) paired
 * with its content, sorted for determinism. Detects a stale or edited Skill exactly the way
 * `npm run check:skills` (`scripts/generate-plugin-skills.ts`) detects a stale generated
 * reference, but as a single pinnable digest rather than a byte-for-byte generated-file compare.
 */
function skillDirectoryDigest(rootDir: string, skillId: ReleaseSkillId): string {
  const skillDirectory = join(rootDir, "skills", skillId);
  const files = walkFilesSorted(skillDirectory).map((filePath) => ({
    path: relative(skillDirectory, filePath).split(sep).join("/"),
    content: readFileSync(filePath, "utf8"),
  }));
  return stableSha256(files.sort((left, right) => left.path.localeCompare(right.path)));
}

function activeOracleFixtures(
  system: ReleaseSystem,
  sourceRecords: ReadonlyMap<string, ActivationSourceRecord>,
  activeOracleRefs: ReadonlySet<string>,
): OracleFixtureRecordV1[] {
  return [...activeOracleRefs]
    .sort()
    .map((sourceId) => {
      const source = sourceRecords.get(sourceId);
      if (!source) throw new Error(`Release bundle: unknown oracle source ${sourceId} for ${system}`);
      return {
        sourceId,
        revision: source.revision,
        role: source.role,
        reviewStatus: source.reviewStatus,
      };
    });
}

function widgetDigest(manifest: CompatibilityManifestV4): string {
  return stableSha256({ chartWidget: manifest.chartWidget, reportWidget: manifest.reportWidget });
}

/**
 * Composes the exact three-system release contract from artifacts the existing OMDS/compatibility
 * pipeline has already generated and validated -- `compatibilityManifest`, the OMDS runtime
 * validation manifest, and the method-activation registry (with its already-cross-checked source
 * register). This function does not re-run that validation; it assumes the checked-in generated
 * files are current (`npm run check:omds && npm run check:compatibility`) and simply pins their
 * content into one signed-together record, the way a release manifest pins a set of already-built
 * artifacts rather than rebuilding them.
 */
export function loadReleaseBundle(rootDir: string = process.cwd()): InnerLensReleaseBundleV1 {
  const registry = loadMethodActivationRegistry(rootDir);
  const activationByMethodId = new Map(registry.records.map((record) => [record.methodCardId, record]));

  const skills = Object.fromEntries(REQUIRED_SKILLS.map((skillId) => {
    const manifestEntry = compatibilityManifest.skills[skillId];
    if (manifestEntry?.state !== "active") {
      throw new Error(`Release bundle: required Skill ${skillId} is not active`);
    }
    const entry: SkillReleaseEntryV1 = {
      skillId,
      version: manifestEntry.version,
      digest: skillDirectoryDigest(rootDir, skillId),
    };
    return [skillId, entry];
  })) as Record<ReleaseSkillId, SkillReleaseEntryV1>;

  const systems = Object.fromEntries(REQUIRED_SYSTEMS.map((system) => {
    const methods = runtimeValidationManifest.methods.filter((method) => method.system === system);
    const activeMethods = methods.filter((method) => method.state === "active");

    const activeSchoolProfileIds = [...new Set(activeMethods.map((method) => method.schoolProfileId))].sort();
    const activeMethodIds = activeMethods.map((method) => method.id).sort();
    const activeClaimRuleIds = activeMethods.flatMap((method) => method.claimRuleIds).sort();

    const activeOracleRefs = new Set<string>();
    for (const method of activeMethods) {
      const activation = activationByMethodId.get(method.id);
      if (!activation) throw new Error(`Release bundle: missing activation record for ${method.id}`);
      for (const oracleRef of activation.oracleRefs) activeOracleRefs.add(oracleRef);
    }
    const oracleFixtures = activeOracleFixtures(system, registry.sourceRecords, activeOracleRefs);

    const skillId = `interpret-${system}` as const;
    const capability: SystemReleaseCapabilityV1 = {
      system,
      status: activeMethods.length > 0 ? "active" : "unavailable",
      canonicalSchemaVersion: compatibilityManifest.calculators[system].version,
      activeSchoolProfileIds,
      activeMethodIds,
      activeClaimRuleIds,
      oracleFixtures,
      oracleFixtureDigest: stableSha256(oracleFixtures),
      skillDigest: skills[skillId].digest,
    };
    return [system, capability];
  })) as Record<ReleaseSystem, SystemReleaseCapabilityV1>;

  return {
    schemaVersion: "inner-lens.release-bundle.v1",
    releaseVersion: compatibilityManifest.worker.version,
    omdsVersion: OMDS_CATALOG_DIGEST,
    interpretationContextVersion: readSchemaVersion(rootDir, INTERPRETATION_CONTEXT_SCHEMA) as "omds.interpretation-context.v1",
    reportVersion: compatibilityManifest.report.version as "inner-lens.interpretation-report.v2",
    runtimeManifestDigest: stableSha256(runtimeValidationManifest),
    widgetDigest: widgetDigest(compatibilityManifest),
    systems,
    skills,
  };
}

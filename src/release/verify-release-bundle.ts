import { loadReleaseBundle, stableStringify, type InnerLensReleaseBundleV1, type ReleaseSystem } from "./release-bundle.js";

const REQUIRED_SYSTEMS = ["liuyao", "bazi", "ziwei"] as const;

export type ReleaseBundleVerificationCode =
  | "BUNDLE_SCHEMA_MISMATCH"
  | "BUNDLE_VERSION_MISMATCH"
  | "BUNDLE_DIGEST_MISMATCH"
  | "BUNDLE_MISSING_SYSTEM"
  | "BUNDLE_INACTIVE_SYSTEM"
  | "BUNDLE_SYSTEM_MISMATCH"
  | "BUNDLE_MISSING_SKILL"
  | "BUNDLE_SKILL_MISMATCH";

export interface ReleaseBundleVerificationError {
  code: ReleaseBundleVerificationCode;
  message: string;
}

export interface ReleaseBundleVerification {
  ok: boolean;
  errors: readonly ReleaseBundleVerificationError[];
}

/**
 * Key-order-independent content comparison (via `stableStringify`, not raw `JSON.stringify`): a
 * candidate bundle "may already be independently shape-valid" per this module's own doc comment
 * below -- i.e. it may come from outside this codebase's own stable-serialization conventions --
 * so two objects with the same fields in a different key order must compare equal, not diverge.
 */
function fieldsDiffer(left: unknown, right: unknown): boolean {
  return stableStringify(left) !== stableStringify(right);
}

/**
 * Verifies a candidate `InnerLensReleaseBundleV1` -- one that may already be independently
 * shape-valid (well-formed JSON matching the interface) -- against the release this exact
 * checkout would compose via `loadReleaseBundle()`. A bundle can be independently valid and still
 * be incompatible: for example, one built against an older report schema, an OMDS catalog this
 * checkout no longer produces, or a claim rule set that has since been revoked. This is the same
 * "independently valid but incompatible" gap
 * `compatibility-manifest.ts`'s `assertCompatibleArtifactSet` closes for the compatibility
 * manifest, applied to the higher-level three-system release contract.
 */
export function verifyReleaseBundle(
  bundle: InnerLensReleaseBundleV1,
  rootDir: string = process.cwd(),
): ReleaseBundleVerification {
  const errors: ReleaseBundleVerificationError[] = [];
  const canonical = loadReleaseBundle(rootDir);

  if (bundle.schemaVersion !== canonical.schemaVersion) {
    errors.push({
      code: "BUNDLE_SCHEMA_MISMATCH",
      message: `Release bundle schemaVersion does not match the current release: expected ${canonical.schemaVersion}, received ${bundle.schemaVersion}.`,
    });
  }
  if (bundle.interpretationContextVersion !== canonical.interpretationContextVersion) {
    errors.push({
      code: "BUNDLE_SCHEMA_MISMATCH",
      message: `Release bundle interpretationContextVersion does not match the current release: expected ${canonical.interpretationContextVersion}, received ${bundle.interpretationContextVersion}.`,
    });
  }
  if (bundle.reportVersion !== canonical.reportVersion) {
    errors.push({
      code: "BUNDLE_SCHEMA_MISMATCH",
      message: `Release bundle reportVersion does not match the current release: expected ${canonical.reportVersion}, received ${bundle.reportVersion}.`,
    });
  }

  if (bundle.releaseVersion !== canonical.releaseVersion) {
    errors.push({
      code: "BUNDLE_VERSION_MISMATCH",
      message: `Release bundle releaseVersion does not match the current release: expected ${canonical.releaseVersion}, received ${bundle.releaseVersion}.`,
    });
  }
  if (bundle.omdsVersion !== canonical.omdsVersion) {
    errors.push({
      code: "BUNDLE_VERSION_MISMATCH",
      message: `Release bundle omdsVersion does not match the current OMDS catalog: expected ${canonical.omdsVersion}, received ${bundle.omdsVersion}.`,
    });
  }

  if (bundle.runtimeManifestDigest !== canonical.runtimeManifestDigest) {
    errors.push({
      code: "BUNDLE_DIGEST_MISMATCH",
      message: `Release bundle runtimeManifestDigest does not match the current runtime validation manifest: expected ${canonical.runtimeManifestDigest}, received ${bundle.runtimeManifestDigest}.`,
    });
  }
  if (bundle.widgetDigest !== canonical.widgetDigest) {
    errors.push({
      code: "BUNDLE_DIGEST_MISMATCH",
      message: `Release bundle widgetDigest does not match the current chart/report widgets: expected ${canonical.widgetDigest}, received ${bundle.widgetDigest}.`,
    });
  }

  for (const system of REQUIRED_SYSTEMS as readonly ReleaseSystem[]) {
    const canonicalCapability = canonical.systems[system];
    const candidateCapability = bundle.systems?.[system];
    if (!candidateCapability) {
      errors.push({
        code: "BUNDLE_MISSING_SYSTEM",
        message: `Release bundle is missing the required system ${system}.`,
      });
      continue;
    }
    if (canonicalCapability.status === "active" && candidateCapability.status !== "active") {
      errors.push({
        code: "BUNDLE_INACTIVE_SYSTEM",
        message: `Release bundle declares ${system} as ${candidateCapability.status}, but the current release requires it active.`,
      });
      continue;
    }
    if (fieldsDiffer(candidateCapability, canonicalCapability)) {
      errors.push({
        code: "BUNDLE_SYSTEM_MISMATCH",
        message: `Release bundle capability for ${system} does not match the current release (school, method, claim-rule, oracle, or Skill drift).`,
      });
    }
  }

  for (const skillId of Object.keys(canonical.skills) as Array<keyof typeof canonical.skills>) {
    const canonicalSkill = canonical.skills[skillId];
    const candidateSkill = bundle.skills?.[skillId];
    if (!candidateSkill) {
      errors.push({
        code: "BUNDLE_MISSING_SKILL",
        message: `Release bundle is missing the required Skill ${skillId}.`,
      });
      continue;
    }
    if (fieldsDiffer(candidateSkill, canonicalSkill)) {
      errors.push({
        code: "BUNDLE_SKILL_MISMATCH",
        message: `Release bundle Skill entry for ${skillId} does not match the current packaged Skill (stale version or content digest).`,
      });
    }
  }

  return { ok: errors.length === 0, errors };
}

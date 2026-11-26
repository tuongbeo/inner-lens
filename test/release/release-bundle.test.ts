import { describe, expect, it } from "vitest";

import { loadReleaseBundle, type InnerLensReleaseBundleV1 } from "../../src/release/release-bundle.js";
import { verifyReleaseBundle } from "../../src/release/verify-release-bundle.js";

const releaseBundle = loadReleaseBundle();

function bundleWithOldReportSchema(): InnerLensReleaseBundleV1 {
  return {
    ...structuredClone(releaseBundle),
    reportVersion: "inner-lens.interpretation-report.v1" as InnerLensReleaseBundleV1["reportVersion"],
  };
}

describe("release bundle", () => {
  it("pins the exact three-system release contract shape", () => {
    expect(releaseBundle).toMatchObject({
      schemaVersion: "inner-lens.release-bundle.v1",
      interpretationContextVersion: "omds.interpretation-context.v1",
      reportVersion: "inner-lens.interpretation-report.v2",
    });
    expect(releaseBundle.releaseVersion).toEqual(expect.any(String));
    expect(releaseBundle.omdsVersion).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(releaseBundle.runtimeManifestDigest).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(releaseBundle.widgetDigest).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(Object.keys(releaseBundle.systems).sort()).toEqual(["bazi", "liuyao", "ziwei"]);
    expect(Object.keys(releaseBundle.skills).sort()).toEqual([
      "interpret-bazi", "interpret-liuyao", "interpret-ziwei", "synthesize-metaphysics",
    ]);
  });

  it.each(["liuyao", "bazi", "ziwei"] as const)("pins the complete %s capability", (system) => {
    const capability = releaseBundle.systems[system];
    expect(capability.status).toBe("active");
    expect(capability.oracleFixtureDigest).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(capability.activeClaimRuleIds.length).toBeGreaterThan(0);
    expect(capability.skillDigest).toMatch(/^sha256:[0-9a-f]{64}$/);
  });

  // Task 6 fix round 2 reverted three of Task 1's fifteen activations to `unavailable` because
  // their `requires` entries can never be satisfied from a prepared evidence index -- the same
  // defect class as finding M-2 (see test/standards/method-prerequisite-satisfiability.test.ts):
  // bazi.method.ziping-structure.v1 and bazi.method.climate-adjustment.v1 (all five
  // common.element.* IDs) and ziwei.method.palace-network.v1 (both ziwei.palace-relation.* IDs).
  it("only names the exact 20 method cards that are activated, and no others", () => {
    expect([...releaseBundle.systems.liuyao.activeMethodIds]).toEqual([
      "liuyao.method.combinations.v1",
      "liuyao.method.month-day-strength.v1",
      "liuyao.method.moving-line-effects.v1",
      "liuyao.method.question-contract.v1",
      "liuyao.method.timing.v1",
      "liuyao.method.tomb-storage.v1",
      "liuyao.method.use-spirit-selection.v1",
    ]);
    expect([...releaseBundle.systems.bazi.activeMethodIds]).toEqual([
      "bazi.method.career-attribution.v1",
      "bazi.method.relationship-attribution.v1",
      "bazi.method.strength-balancing.v1",
      "bazi.method.ziping-structure.v1",
    ]);
    expect([...releaseBundle.systems.ziwei.activeMethodIds]).toEqual([
      "ziwei.method.annual-cycle.v1",
      "ziwei.method.career-attribution.v1",
      "ziwei.method.domain-analysis.v1",
      // Domain framework Phase 2 Task 9 (wave 2a).
      "ziwei.method.family-property-domain.v1",
      "ziwei.method.four-transformations.v1",
      "ziwei.method.global-star-system.v1",
      "ziwei.method.life-body-axis.v1",
      "ziwei.method.long-cycle.v1",
      "ziwei.method.relationship-attribution.v1",
    ]);
    const totalActive = Object.values(releaseBundle.systems)
      .reduce((sum, capability) => sum + capability.activeMethodIds.length, 0);
    expect(totalActive).toBe(20);
  });

  it("derives each system's Skill digest from its packaged Skill entry", () => {
    for (const system of ["liuyao", "bazi", "ziwei"] as const) {
      expect(releaseBundle.systems[system].skillDigest)
        .toBe(releaseBundle.skills[`interpret-${system}`].digest);
    }
  });

  it("pins Ziwei's oracle fixtures to the registered in-repo temporal oracle", () => {
    // Ziwei's active claim rules are natal domain-reflection claims backed by owner-attested method
    // authority. Three of the four active cards (four-transformations, global-star-system,
    // life-body-axis) now reference the independent in-repo Ziwei oracle; domain-analysis does not,
    // because the oracle covers neither star brightness nor Tian-Kui/Tian-Yue.
    expect(releaseBundle.systems.ziwei.oracleFixtures.map(({ sourceId }) => sourceId)).toEqual([
      "ziwei-temporal-oracle",
    ]);
    for (const fixture of releaseBundle.systems.ziwei.oracleFixtures) {
      expect(fixture.reviewStatus).toBe("cross-validated");
      expect(fixture.revision).toMatch(/^[0-9a-f]{40}$/);
    }
    expect(releaseBundle.systems.ziwei.oracleFixtureDigest).toMatch(/^sha256:[0-9a-f]{64}$/);
  });

  it("pins Liuyao's oracle fixtures to the exact cross-validated sources", () => {
    expect(releaseBundle.systems.liuyao.oracleFixtures.map(({ sourceId }) => sourceId)).toEqual([
      "bopo-najia",
      "yaomancy-liuyao-engine",
    ]);
    for (const fixture of releaseBundle.systems.liuyao.oracleFixtures) {
      expect(fixture.reviewStatus).toBe("cross-validated");
      expect(fixture.revision).toMatch(/^[0-9a-f]{40}$/);
    }
  });

  it("is idempotent: loading the bundle twice produces byte-identical content", () => {
    expect(JSON.stringify(loadReleaseBundle())).toBe(JSON.stringify(releaseBundle));
  });

  it("verifies the current bundle against itself with no errors", () => {
    const result = verifyReleaseBundle(structuredClone(releaseBundle));
    expect(result).toEqual({ ok: true, errors: [] });
  });

  it("rejects independently valid but incompatible artifacts", () => {
    const result = verifyReleaseBundle(bundleWithOldReportSchema());
    expect(result.ok).toBe(false);
    expect(result.errors).toContainEqual(expect.objectContaining({ code: "BUNDLE_SCHEMA_MISMATCH" }));
  });

  it("rejects a bundle missing a required system", () => {
    const mutated = structuredClone(releaseBundle) as Partial<InnerLensReleaseBundleV1>;
    delete (mutated.systems as Record<string, unknown>).bazi;
    const result = verifyReleaseBundle(mutated as InnerLensReleaseBundleV1);
    expect(result.errors).toContainEqual(expect.objectContaining({ code: "BUNDLE_MISSING_SYSTEM" }));
  });

  it("rejects a bundle that downgrades a required system to unavailable", () => {
    const mutated = structuredClone(releaseBundle);
    mutated.systems.ziwei.status = "unavailable";
    const result = verifyReleaseBundle(mutated);
    expect(result.errors).toContainEqual(expect.objectContaining({ code: "BUNDLE_INACTIVE_SYSTEM" }));
  });

  it("rejects a bundle with a stale claim-rule set for a system", () => {
    const mutated = structuredClone(releaseBundle);
    mutated.systems.bazi.activeClaimRuleIds = [
      ...mutated.systems.bazi.activeClaimRuleIds,
      "bazi.claim.invented-extra.v1" as InnerLensReleaseBundleV1["systems"]["bazi"]["activeClaimRuleIds"][number],
    ];
    const result = verifyReleaseBundle(mutated);
    expect(result.errors).toContainEqual(expect.objectContaining({ code: "BUNDLE_SYSTEM_MISMATCH" }));
  });

  it("rejects a bundle with a stale or missing Skill entry", () => {
    const missingSkill = structuredClone(releaseBundle) as Partial<InnerLensReleaseBundleV1>;
    delete (missingSkill.skills as Record<string, unknown>)["synthesize-metaphysics"];
    expect(verifyReleaseBundle(missingSkill as InnerLensReleaseBundleV1).errors).toContainEqual(
      expect.objectContaining({ code: "BUNDLE_MISSING_SKILL" }),
    );

    const staleSkill = structuredClone(releaseBundle);
    staleSkill.skills["interpret-liuyao"].digest = `sha256:${"0".repeat(64)}`;
    expect(verifyReleaseBundle(staleSkill).errors).toContainEqual(
      expect.objectContaining({ code: "BUNDLE_SKILL_MISMATCH" }),
    );
  });

  it("rejects a stale releaseVersion, omdsVersion, runtimeManifestDigest, or widgetDigest", () => {
    const staleRelease = structuredClone(releaseBundle);
    staleRelease.releaseVersion = "0.0.0";
    expect(verifyReleaseBundle(staleRelease).errors).toContainEqual(
      expect.objectContaining({ code: "BUNDLE_VERSION_MISMATCH" }),
    );

    const staleOmds = structuredClone(releaseBundle);
    staleOmds.omdsVersion = `sha256:${"1".repeat(64)}`;
    expect(verifyReleaseBundle(staleOmds).errors).toContainEqual(
      expect.objectContaining({ code: "BUNDLE_VERSION_MISMATCH" }),
    );

    const staleRuntime = structuredClone(releaseBundle);
    staleRuntime.runtimeManifestDigest = `sha256:${"2".repeat(64)}`;
    expect(verifyReleaseBundle(staleRuntime).errors).toContainEqual(
      expect.objectContaining({ code: "BUNDLE_DIGEST_MISMATCH" }),
    );

    const staleWidget = structuredClone(releaseBundle);
    staleWidget.widgetDigest = `sha256:${"3".repeat(64)}`;
    expect(verifyReleaseBundle(staleWidget).errors).toContainEqual(
      expect.objectContaining({ code: "BUNDLE_DIGEST_MISMATCH" }),
    );
  });

  it("does not report a false mismatch for a candidate bundle whose object keys are merely reordered", () => {
    // Task 1 review fix round 1, finding 6: a candidate bundle "may already be independently
    // shape-valid" (this module's own doc comment) -- i.e. it may not follow this codebase's own
    // stable-serialization key ordering. Round-tripping through JSON.parse(JSON.stringify(...))
    // with reversed key insertion order proves the comparison is content-based, not
    // raw-JSON.stringify key-order-sensitive.
    function reverseKeyOrder(value: unknown): unknown {
      if (Array.isArray(value)) return value.map(reverseKeyOrder);
      if (typeof value !== "object" || value === null) return value;
      const entries = Object.entries(value as Record<string, unknown>).reverse();
      return Object.fromEntries(entries.map(([key, child]) => [key, reverseKeyOrder(child)]));
    }

    const reordered = JSON.parse(JSON.stringify(reverseKeyOrder(releaseBundle))) as InnerLensReleaseBundleV1;
    // Confirm the round-trip actually changed key order (not a no-op assertion).
    expect(Object.keys(reordered)).not.toEqual(Object.keys(releaseBundle));
    expect(Object.keys(reordered).sort()).toEqual(Object.keys(releaseBundle).sort());

    expect(verifyReleaseBundle(reordered)).toEqual({ ok: true, errors: [] });
  });
});

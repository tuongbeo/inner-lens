import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  getRuntimeMethod,
  runtimeValidationManifest,
} from "../../src/standards/generated/runtime-validation-manifest.js";
import {
  assertRuntimeValidationManifest,
  buildRuntimeValidationManifest,
} from "../../scripts/generate-runtime-validation-manifest.js";
import { omdsCatalogData } from "../../src/standards/generated/omds-catalog.js";
import { loadMethodActivationRegistry } from "../../src/standards/method-activation.js";
import type { OmdsCatalogData } from "../../src/standards/types.js";

const rootDir = process.cwd();
const executableProfileIds = [
  "liuyao.school.jingfang-zengshan.v1",
  "bazi.school.ziping-structure.v1",
  "bazi.school.strength-balancing.v1",
  "bazi.school.climate-adjustment.v1",
  "ziwei.school.zhongzhou.v1",
] as const;

function clonedCatalog(): OmdsCatalogData {
  return structuredClone(omdsCatalogData) as OmdsCatalogData;
}

describe("runtime validation manifest", () => {
  it("contains ownership and obligations but no method prose", () => {
    const serialized = JSON.stringify(runtimeValidationManifest);

    expect(serialized).toContain("ziwei.method.domain-analysis.v1");
    expect(serialized).not.toContain("workflow");
    expect(serialized).not.toContain("sources");
    expect(serialized).not.toContain("traditional");
  });

  it("contains only activation state and claim ownership, never attestation metadata or reviewer identity", () => {
    const generatedModulePath = join(
      rootDir,
      "src",
      "standards",
      "generated",
      "runtime-validation-manifest.ts",
    );
    const renderedModule = readFileSync(generatedModulePath, "utf8");
    const forbiddenSubstrings = [
      "attestationId",
      "attestationIds",
      "evidenceCustodian",
      "repository-content-owner-confirmed",
      "owner-attested",
      "reviewer",
      "normalization-safety-review",
      "attestorRole",
      "repository-owner",
      "inner-lens-independent-reviewer",
      "ai-automated-review-no-human-expert",
    ];

    for (const forbidden of forbiddenSubstrings) {
      expect(renderedModule).not.toContain(forbidden);
    }
    for (const forbidden of forbiddenSubstrings) {
      expect(JSON.stringify(runtimeValidationManifest)).not.toContain(forbidden);
    }
  });

  it("contains only canonical claim-rule ownership", () => {
    for (const method of runtimeValidationManifest.methods) {
      for (const claimRuleId of method.claimRuleIds) {
        expect(runtimeValidationManifest.claimRuleOwner[claimRuleId]).toBe(method.id);
      }
    }
  });

  it("resolves a generated method by canonical ID", () => {
    // Task 1 of the integration-release plan (full-interpretation channel switch) activated
    // ziwei.method.domain-analysis.v1 -- one of the 15 reviewed, claim-rule-backed method cards.
    expect(getRuntimeMethod("ziwei.method.domain-analysis.v1")).toMatchObject({
      id: "ziwei.method.domain-analysis.v1",
      state: "active",
    });
    expect(getRuntimeMethod("ziwei.method.unknown.v1")).toBeUndefined();
  });

  it("preserves primary and optional membership order for every executable profile", () => {
    expect(runtimeValidationManifest.version).toBe(2);
    // Exact per-method state, straight from the same method-activation registry
    // `assertMethodActivation`/`buildRuntimeValidationManifest` already validated -- not a
    // blanket "every method unavailable" assumption, which stopped holding once Task 1 of the
    // integration-release plan activated 15 reviewed, claim-rule-backed method cards.
    const registry = loadMethodActivationRegistry(rootDir);
    const expectedStateByMethodId = new Map(registry.records.map((record) => [record.methodCardId, record.state]));
    for (const method of runtimeValidationManifest.methods) {
      expect(method.state).toBe(expectedStateByMethodId.get(method.id));
    }

    for (const profileId of executableProfileIds) {
      const profile = omdsCatalogData.schools.find(({ id }) => id === profileId)!;
      const expected = [...profile.primaryMethods, ...profile.optionalMethods];
      const actual = runtimeValidationManifest.methods
        .filter(({ schoolProfileId }) => schoolProfileId === profileId)
        .sort((left, right) => left.order - right.order);

      expect(actual.map(({ id }) => id)).toEqual(expected);
      expect(actual.map(({ classification }) => classification)).toEqual([
        ...profile.primaryMethods.map(() => "primary"),
        ...profile.optionalMethods.map(() => "optional"),
      ]);
    }
  });

  it("preserves exact per-claim ownership, type, and temporal layers", () => {
    const catalog = clonedCatalog();
    const card = catalog.methodCards.find(({ id }) => id === "ziwei.method.domain-analysis.v1")!;
    const registry = loadMethodActivationRegistry(rootDir);
    const claimRuleId = "ziwei.claim.domain-analysis.v1" as never;
    const manifest = buildRuntimeValidationManifest(catalog, registry.records.map((record) => (
      record.methodCardId === card.id
        ? {
            ...record,
            state: "active",
            claimRules: [{
              id: claimRuleId,
              claimType: "domain-reflection",
              temporalLayers: ["natal", "annual"],
              sourceIds: ["reviewed-authority"],
            }],
          }
        : record
    )));

    expect(manifest.claimRules[claimRuleId]).toEqual({
      id: claimRuleId,
      owner: card.id,
      claimType: "domain-reflection",
      temporalLayers: ["natal", "annual"],
    });
    expect(manifest.claimRuleOwner[claimRuleId]).toBe(card.id);
    expect(manifest.methods.find(({ id }) => id === card.id)).toMatchObject({
      claimRuleIds: [claimRuleId],
      temporalLayers: ["natal", "annual"],
      allowedClaimCategories: ["domain-reflection"],
    });
  });

  it("rejects invalid per-claim type and temporal-layer metadata", () => {
    const catalog = clonedCatalog();
    const card = catalog.methodCards.find(({ id }) => id === "ziwei.method.domain-analysis.v1")!;
    const registry = loadMethodActivationRegistry(rootDir);
    const claimRuleId = "ziwei.claim.domain-analysis.v1" as never;
    const manifest = buildRuntimeValidationManifest(catalog, registry.records.map((record) => (
      record.methodCardId === card.id
        ? {
            ...record,
            state: "active",
            claimRules: [{
              id: claimRuleId,
              claimType: "domain-reflection",
              temporalLayers: ["natal"],
              sourceIds: ["reviewed-authority"],
            }],
          }
        : record
    )));

    const wrongType = structuredClone(manifest) as any;
    wrongType.claimRules[claimRuleId].claimType = "unsupported";
    expect(() => assertRuntimeValidationManifest(rootDir, wrongType)).toThrow(/claimType/);

    const wrongLayer = structuredClone(manifest) as any;
    wrongLayer.claimRules[claimRuleId].temporalLayers = ["seasonal"];
    expect(() => assertRuntimeValidationManifest(rootDir, wrongLayer)).toThrow(/temporalLayers/);
  });

  it("rejects missing, duplicate, and foreign profile method memberships", () => {
    const registry = loadMethodActivationRegistry(rootDir);
    const missing = clonedCatalog();
    const profile = missing.schools.find(({ id }) => id === "ziwei.school.zhongzhou.v1")!;
    profile.primaryMethods = profile.primaryMethods.filter((id) => id !== "ziwei.method.domain-analysis.v1");
    expect(() => buildRuntimeValidationManifest(missing, registry.records)).toThrow(/missing profile membership/i);

    const duplicate = clonedCatalog();
    const duplicateProfile = duplicate.schools.find(({ id }) => id === "ziwei.school.zhongzhou.v1")!;
    duplicateProfile.optionalMethods.push(duplicateProfile.primaryMethods[0]!);
    expect(() => buildRuntimeValidationManifest(duplicate, registry.records)).toThrow(/duplicate profile membership/i);

    const foreign = clonedCatalog();
    const foreignProfile = foreign.schools.find(({ id }) => id === "bazi.school.ziping-structure.v1")!;
    foreignProfile.optionalMethods.push("ziwei.method.domain-analysis.v1" as never);
    expect(() => buildRuntimeValidationManifest(foreign, registry.records)).toThrow(/foreign profile membership/i);
  });
});

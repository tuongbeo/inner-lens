import { describe, expect, it } from "vitest";

import { preparedContextDigest } from "../../src/interpretation/runtime/prepared-context-digest.js";

function fixture() {
  return {
    calculation: {
      digest: "sha256:canonical-calculation",
      schemaVersion: "omds.bazi-profile.v1",
    },
    readingContract: {
      requestType: "natal",
      domains: ["career"],
      targetPeriod: null,
      language: "en",
      schoolProfileId: "bazi.school.ziping-structure.v1",
    },
    schoolProfile: {
      id: "bazi.school.ziping-structure.v1",
      version: "1",
    },
    evidenceIndex: [{
      evidenceId: "bazi-pillar-year",
      factPath: "pillars.year",
      canonicalIds: ["bazi.stem.xin"],
      temporalLayer: "natal",
      provenanceRef: "canonical-result",
      availability: "available",
    }],
    methodPlan: [{
      methodCardId: "bazi.method.verify-chart.v1",
      order: 1,
      classification: "primary",
      temporalLayer: "natal",
      status: "unavailable",
      prerequisites: [],
      obligations: ["state-unavailable"],
    }],
    temporalAvailability: {
      natal: { available: true, reason: null },
      "long-cycle": { available: false, reason: "No target." },
      annual: { available: false, reason: "No target." },
      monthly: { available: false, reason: "No target." },
      daily: { available: false, reason: "No target." },
      "casting-moment": { available: false, reason: "No target." },
    },
    compatibility: {
      schemaVersion: "omds.compatibility-manifest.v4",
      version: 4,
      worker: { state: "active", version: "0.2.1", impact: "shared" },
    },
  };
}

function reverseObjectKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(reverseObjectKeys);
  if (typeof value !== "object" || value === null) return value;
  return Object.fromEntries(Object.entries(value as Record<string, unknown>)
    .reverse()
    .map(([key, child]) => [key, reverseObjectKeys(child)]));
}

describe("prepared context digest", () => {
  it("is byte-identical for identical normalized inputs regardless of object key order", async () => {
    const input = fixture();
    await expect(preparedContextDigest(reverseObjectKeys(input))).resolves.toBe(
      await preparedContextDigest(input),
    );
  });

  it.each([
    ["domain", (value: any) => { value.readingContract.domains = ["relationships"]; }],
    ["target", (value: any) => { value.readingContract.targetPeriod = { start: "2026", end: "2026", granularity: "annual" }; }],
    ["school", (value: any) => {
      value.readingContract.schoolProfileId = "bazi.school.strength-balancing.v1";
      value.schoolProfile.id = "bazi.school.strength-balancing.v1";
    }],
    ["method plan", (value: any) => { value.methodPlan[0].status = "active"; }],
    ["temporal availability", (value: any) => { value.temporalAvailability.annual = { available: true, reason: null }; }],
    ["evidence index", (value: any) => { value.evidenceIndex[0].factPath = "pillars.month"; }],
    ["compatibility bundle", (value: any) => { value.compatibility.worker.version = "0.2.2"; }],
  ])("changes when the authoritative %s changes", async (_label, mutate) => {
    const original = fixture();
    const changed = structuredClone(original);
    mutate(changed);
    expect(await preparedContextDigest(changed)).not.toBe(await preparedContextDigest(original));
  });

  it("changes when attributionMatches change", async () => {
    const base = { ...fixture(), attributionMatches: [] as unknown[] };
    const match = {
      attributionId: "bazi.attribution.a.v1",
      methodCardId: "bazi.method.strength-balancing.v1",
      claimRuleId: "bazi.claim-rule.test.v1",
      concordance: "agree",
      temporalLayer: "natal",
      evidenceIds: ["bazi-pillar-year"],
      sourceIds: ["source-a"],
      sources: [{ sourceId: "source-a", citeAs: ["Source A"] }],
      attributionText: "Reviewed attribution text.",
      counterChecks: ["Counter check."],
    };
    const withMatch = { ...base, attributionMatches: [match] };
    expect(await preparedContextDigest(withMatch)).not.toBe(await preparedContextDigest(base));
    // Final review I1a: the reviewed text, counter checks and source names the model reads are digest-covered.
    for (const changed of [
      { ...match, attributionText: "Changed text." },
      { ...match, counterChecks: [] },
      { ...match, sources: [{ sourceId: "source-a", citeAs: ["Other name"] }] },
    ]) {
      expect(await preparedContextDigest({ ...base, attributionMatches: [changed] }))
        .not.toBe(await preparedContextDigest(withMatch));
    }
    expect(await preparedContextDigest(base)).not.toBe(await preparedContextDigest(fixture()));
  });
});

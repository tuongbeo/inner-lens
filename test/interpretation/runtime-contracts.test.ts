import { describe, expect, it } from "vitest";

import {
  interpretationContextSchema,
  parseReadingContract,
  parseTemporalEnvelope,
  readingContractSchema,
} from "../../src/interpretation/runtime/contracts.js";

function temporalEnvelope(overrides: Record<string, unknown> = {}) {
  return {
    schemaVersion: "omds.temporal-envelope.v1",
    system: "ziwei",
    target: { start: "2026", end: "2030", granularity: "annual" },
    calendarConventionId: "common.calendar.gregorian.v1",
    schoolProfileId: "ziwei.school.zhongzhou.v1",
    timeBasis: "civil",
    layers: [{}],
    provenance: [{}],
    ...overrides,
  };
}

const systemSchoolProfileTuples = [
  ["liuyao", "liuyao.school.jingfang-zengshan.v1"],
  ["bazi", "bazi.school.ziping-structure.v1"],
  ["bazi", "bazi.school.strength-balancing.v1"],
  ["bazi", "bazi.school.climate-adjustment.v1"],
  ["ziwei", "ziwei.school.zhongzhou.v1"],
] as const;

function interpretationContext() {
  const readingContract = {
    requestType: "natal",
    domains: ["career", "life"],
    targetPeriod: { start: "2026", end: "2030", granularity: "annual" },
    language: "vi",
    schoolProfileId: "ziwei.school.zhongzhou.v1",
  };
  return {
    schemaVersion: "omds.interpretation-context.v1",
    system: "ziwei",
    calculationDigest: "sha256:fixture",
    preparedContextDigest: "sha256:prepared-fixture",
    calculationSchemaVersion: "omds.ziwei-profile.v1",
    schoolProfile: { id: "ziwei.school.zhongzhou.v1", version: "1" },
    readingContract,
    evidenceIndex: [],
    attributionMatches: [] as unknown[],
    methodPlan: [],
    temporalAvailability: {
      natal: { available: true, reason: null },
      "long-cycle": { available: false, reason: "No canonical temporal layer." },
      annual: { available: false, reason: "No canonical temporal layer." },
      monthly: { available: false, reason: "No canonical temporal layer." },
      daily: { available: false, reason: "No canonical temporal layer." },
      "casting-moment": { available: false, reason: "Not a Liuyao request." },
    },
    reportScaffold: {
      schemaVersion: "inner-lens.interpretation-report.v2",
      calculationDigest: "sha256:fixture",
      calculationSchemaVersion: "omds.ziwei-profile.v1",
      system: "ziwei",
      schoolProfileIds: ["ziwei.school.zhongzhou.v1"],
      inputConfidence: "A",
      readingContract: structuredClone(readingContract),
      structuralDiagnosis: [],
      domainAnalysis: [],
      timeline: [],
      scenarios: [],
      recommendations: [],
      limitations: ["No active reviewed claim is available."],
    },
    compatibility: { schemaVersion: "omds.compatibility-manifest.v4" },
  };
}

describe("interpretation runtime contracts", () => {
  it("accepts a closed-world annual reading contract", () => {
    expect(parseReadingContract({
      requestType: "natal",
      domains: ["career"],
      targetPeriod: { start: "2026", end: "2030", granularity: "annual" },
      language: "vi",
      schoolProfileId: "bazi.school.ziping-structure.v1",
    })).toMatchObject({
      targetPeriod: { start: "2026", end: "2030", granularity: "annual" },
    });
  });

  describe("route and commonDomain", () => {
    const natalContract = {
      requestType: "natal",
      domains: ["career"],
      targetPeriod: null,
      language: "vi",
      schoolProfileId: "bazi.school.ziping-structure.v1",
    };

    it("readingContractSchema accepts a contract without route or commonDomain", () => {
      const parsed = readingContractSchema.parse(natalContract);
      expect(parsed).toEqual(natalContract);
      expect(parsed).not.toHaveProperty("route");
      expect(parsed).not.toHaveProperty("commonDomain");
    });

    it("accepts a known route and commonDomain", () => {
      expect(readingContractSchema.parse({ ...natalContract, route: "structure", commonDomain: "career_authority" }))
        .toMatchObject({ route: "structure", commonDomain: "career_authority" });
    });

    it("rejects an unknown route", () => {
      expect(() => readingContractSchema.parse({ ...natalContract, route: "forecast" })).toThrow(/Invalid enum value/);
    });

    it("rejects an unknown commonDomain", () => {
      expect(() => readingContractSchema.parse({ ...natalContract, commonDomain: "career" })).toThrow(/Invalid enum value/);
    });

    it("rejects route timing with targetPeriod null", () => {
      expect(() => readingContractSchema.parse({ ...natalContract, route: "timing" }))
        .toThrow(/route timing requires a targetPeriod/);
    });

    it("rejects route cross-method with requestType natal", () => {
      expect(() => readingContractSchema.parse({ ...natalContract, route: "cross-method" }))
        .toThrow(/route cross-method requires requestType cross-method/);
    });
  });

  it("rejects a year range declared with daily granularity", () => {
    expect(() => parseReadingContract({
      requestType: "natal",
      domains: ["career"],
      targetPeriod: { start: "2026-01-01", end: "2030-12-31", granularity: "daily" },
      language: "vi",
      schoolProfileId: "bazi.school.ziping-structure.v1",
    })).toThrow(/granularity does not match target precision/);
  });

  it("accepts casting-moment only for Liuyao", () => {
    expect(() => parseTemporalEnvelope({
      system: "ziwei",
      target: {
        start: "2026-09-01T10:00:00",
        end: "2026-09-01T10:00:00",
        granularity: "casting-moment",
      },
    })).toThrow(/casting-moment is Liuyao-only/);
  });

  it("rejects a cross-system temporal-envelope school profile", () => {
    expect(() => parseTemporalEnvelope(temporalEnvelope({
      schoolProfileId: "bazi.school.ziping-structure.v1",
    }))).toThrow(/school profile does not belong to system/);
  });

  it.each(systemSchoolProfileTuples)("accepts the approved %s / %s envelope tuple", (system, schoolProfileId) => {
    expect(parseTemporalEnvelope(temporalEnvelope({ system, schoolProfileId }))).toMatchObject({
      system,
      schoolProfileId,
    });
  });

  it("rejects an unsupported school, imprecise target, and reversed annual range", () => {
    const base = {
      requestType: "natal",
      domains: ["career"],
      targetPeriod: { start: "2026", end: "2030", granularity: "annual" },
      language: "vi",
      schoolProfileId: "bazi.school.ziping-structure.v1",
    };

    expect(() => parseReadingContract({ ...base, schoolProfileId: "bazi.school.invented.v1" }))
      .toThrow(/Invalid enum value/);
    expect(() => parseReadingContract({
      ...base,
      targetPeriod: { start: "2026-09", end: "2026-10", granularity: "monthly" },
    })).toThrow(/granularity does not match target precision/);
    expect(() => parseReadingContract({
      ...base,
      targetPeriod: { start: "2030", end: "2026", granularity: "annual" },
    })).toThrow(/start must be before or equal to end/);
  });

  it("accepts a 20-year annual span (the maximum allowed for a single request)", () => {
    expect(parseReadingContract({
      requestType: "natal",
      domains: ["career"],
      targetPeriod: { start: "2010", end: "2029", granularity: "annual" },
      language: "vi",
      schoolProfileId: "bazi.school.ziping-structure.v1",
    })).toMatchObject({
      targetPeriod: { start: "2010", end: "2029", granularity: "annual" },
    });
  });

  it("rejects an annual span wider than the 20-year maximum with a specific, non-generic error", () => {
    // A pathological unbounded span like {start: "1000", end: "9999"} would otherwise reach
    // `deriveTemporalRelations` (cubic in occurrence count) and `collectWindows` (whose 4000-
    // window cap alone allows ~1e10 combinations for a span this wide) -- this must be rejected
    // here, before any calculation starts.
    expect(() => parseReadingContract({
      requestType: "natal",
      domains: ["career"],
      targetPeriod: { start: "1000", end: "9999", granularity: "annual" },
      language: "vi",
      schoolProfileId: "bazi.school.ziping-structure.v1",
    })).toThrow(/annual target period spans 9000 years, exceeding the 20-year maximum for a single request/);

    expect(() => parseReadingContract({
      requestType: "natal",
      domains: ["career"],
      targetPeriod: { start: "2010", end: "2030", granularity: "annual" },
      language: "vi",
      schoolProfileId: "bazi.school.ziping-structure.v1",
    })).toThrow(/annual target period spans 21 years, exceeding the 20-year maximum for a single request/);
  });

  it("accepts a complete Liuyao casting-moment envelope", () => {
    expect(parseTemporalEnvelope({
      schemaVersion: "omds.temporal-envelope.v1",
      system: "liuyao",
      target: {
        start: "2026-09-01T10:00:00",
        end: "2026-09-01T10:00:00",
        granularity: "casting-moment",
      },
      calendarConventionId: "common.calendar.gregorian.v1",
      schoolProfileId: "liuyao.school.jingfang-zengshan.v1",
      timeBasis: "civil",
      layers: [{}],
      provenance: [{}],
    })).toMatchObject({ system: "liuyao", target: { granularity: "casting-moment" } });
  });

  it("accepts annual ranges and exact single-target periods", () => {
    expect(parseTemporalEnvelope(temporalEnvelope({
      system: "bazi",
      schoolProfileId: "bazi.school.ziping-structure.v1",
      target: { start: "2026", end: "2030", granularity: "annual" },
    })).target).toMatchObject({ granularity: "annual" });
    expect(parseTemporalEnvelope(temporalEnvelope({
      target: { start: "2026-09", end: "2026-09", granularity: "monthly" },
    })).target).toMatchObject({ granularity: "monthly" });
  });

  it("rejects reversed annual ranges and mismatched single-target periods", () => {
    expect(() => parseTemporalEnvelope(temporalEnvelope({
      target: { start: "2030", end: "2026", granularity: "annual" },
    }))).toThrow(/start must be before or equal to end/);

    for (const target of [
      { start: "2026", end: "2027", granularity: "long-cycle" },
      { start: "2026-09", end: "2026-10", granularity: "monthly" },
      { start: "2026-09-01", end: "2026-09-02", granularity: "daily" },
      { start: "2026-09-01T10:00:00", end: "2026-09-01T10:01:00", granularity: "casting-moment" },
    ]) {
      expect(() => parseTemporalEnvelope(temporalEnvelope({
        system: target.granularity === "casting-moment" ? "liuyao" : "ziwei",
        schoolProfileId: target.granularity === "casting-moment"
          ? "liuyao.school.jingfang-zengshan.v1"
          : "ziwei.school.zhongzhou.v1",
        target,
      }))).toThrow(/granularity does not match target precision/);
    }
  });

  it("requires every scaffold reading-contract field to equal the context contract", () => {
    expect(interpretationContextSchema.safeParse(interpretationContext()).success).toBe(true);

    const mutations = [
      (value: ReturnType<typeof interpretationContext>) => { value.reportScaffold.readingContract.requestType = "question"; },
      (value: ReturnType<typeof interpretationContext>) => { value.reportScaffold.readingContract.domains = ["life", "career"]; },
      (value: ReturnType<typeof interpretationContext>) => { value.reportScaffold.readingContract.domains = ["career"]; },
      (value: ReturnType<typeof interpretationContext>) => { value.reportScaffold.readingContract.targetPeriod = { start: "2027", end: "2027", granularity: "annual" }; },
      (value: ReturnType<typeof interpretationContext>) => { value.reportScaffold.readingContract.language = "en"; },
      (value: ReturnType<typeof interpretationContext>) => { value.reportScaffold.readingContract.schoolProfileId = "bazi.school.ziping-structure.v1"; },
    ];

    for (const mutate of mutations) {
      const invalid = interpretationContext();
      mutate(invalid);
      expect(interpretationContextSchema.safeParse(invalid).success).toBe(false);
    }
  });

  it("requires attributionMatches and validates each match", () => {
    expect(interpretationContextSchema.safeParse(interpretationContext()).success).toBe(true);

    const missing: Record<string, unknown> = { ...interpretationContext() };
    delete missing.attributionMatches;
    expect(interpretationContextSchema.safeParse(missing).success).toBe(false);

    const match = {
      attributionId: "bazi.attribution.a.v1",
      methodCardId: "bazi.method.strength-balancing.v1",
      claimRuleId: "bazi.claim-rule.test.v1",
      concordance: "agree",
      temporalLayer: "natal",
      evidenceIds: ["bazi:pillars[0].tenGodIds[0]:bazi.ten-god.direct-officer"],
      sourceIds: ["source-a"],
      sources: [{ sourceId: "source-a", citeAs: ["Source A"] }],
      attributionText: "Reviewed attribution text.",
      counterChecks: ["Counter check."],
    };
    const valid = interpretationContext();
    valid.attributionMatches = [match];
    expect(interpretationContextSchema.safeParse(valid).success).toBe(true);
    for (const concordance of ["partial", "conflict", "single-source"]) {
      const other = interpretationContext();
      other.attributionMatches = [{ ...match, concordance }];
      expect(interpretationContextSchema.safeParse(other).success, concordance).toBe(true);
    }

    const { evidenceIds: _omitted, ...withoutEvidence } = match;
    const { attributionText: _text, ...withoutText } = match;
    const { counterChecks: _checks, ...withoutCounterChecks } = match;
    const { sources: _sources, ...withoutSources } = match;
    for (const bad of [
      withoutEvidence, { ...match, evidenceIds: [] }, { ...match, concordance: "maybe" }, { ...match, extra: 1 },
      // Final review I1a: reviewed text, counter checks and named sources are required, sources once each.
      withoutText, withoutCounterChecks, withoutSources, { ...match, attributionText: "" },
      { ...match, sourceIds: ["source-a", "source-a"] },
      { ...match, sources: [{ sourceId: "source-a", citeAs: [""] }] },
      { ...match, sources: [{ sourceId: "source-a", citeAs: [], title: "x" }] },
    ]) {
      const invalid = interpretationContext();
      invalid.attributionMatches = [bad];
      expect(interpretationContextSchema.safeParse(invalid).success).toBe(false);
    }
  });
});

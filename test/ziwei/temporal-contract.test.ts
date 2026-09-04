import { describe, expect, it } from "vitest";

import { parseZiweiTemporalProfile } from "../../src/calculators/ziwei/temporal-types.js";

interface TemporalFixtureOverrides {
  ageConventionId?: string;
  occurrences?: Record<string, unknown>[];
}

function baseProfile(): Record<string, unknown> {
  return {
    schemaVersion: "omds.ziwei-temporal-profile.v1",
    system: "ziwei",
    natalCalculationDigest: "sha256:0000000000000000000000000000000000000000000000000000000000aa",
    schoolProfileId: "ziwei.school.zhongzhou.v1",
    target: { start: "2019", end: "2019", granularity: "annual" },
    timezone: "Asia/Ho_Chi_Minh",
    timeBasis: "civil",
    dayBoundaryConvention: "civil-midnight",
    ageConventionId: "ziwei.age-convention.zhongzhou-standard.v1",
    occurrences: [
      {
        occurrenceKey: "natal-life-palace",
        layer: "natal",
        startInstant: "1990-01-01T00:00:00.000Z",
        endInstant: "9999-01-01T00:00:00.000Z",
        palaceId: "ziwei.palace.life.v1",
        scopeIds: ["ziwei.domain.self.v1"],
      },
      {
        occurrenceKey: "long-cycle-1",
        layer: "long-cycle",
        startInstant: "2015-01-01T00:00:00.000Z",
        endInstant: "2025-01-01T00:00:00.000Z",
        palaceId: "ziwei.palace.career.v1",
        scopeIds: ["ziwei.domain.career.v1"],
      },
      {
        occurrenceKey: "annual-2019",
        layer: "annual",
        startInstant: "2019-01-01T00:00:00.000Z",
        endInstant: "2020-01-01T00:00:00.000Z",
        palaceId: "ziwei.palace.wealth.v1",
        starId: "ziwei.star.qi-sha.v1",
        transformationId: "ziwei.transformation.hua-lu.v1",
        scopeIds: ["ziwei.domain.wealth.v1"],
      },
      {
        occurrenceKey: "monthly-2019-05",
        layer: "monthly",
        startInstant: "2019-05-01T00:00:00.000Z",
        endInstant: "2019-06-01T00:00:00.000Z",
        palaceId: "ziwei.palace.wealth.v1",
        scopeIds: ["ziwei.domain.wealth.v1"],
      },
      {
        occurrenceKey: "daily-2019-05-15",
        layer: "daily",
        startInstant: "2019-05-15T00:00:00.000Z",
        endInstant: "2019-05-16T00:00:00.000Z",
        palaceId: "ziwei.palace.wealth.v1",
        scopeIds: ["ziwei.domain.wealth.v1"],
      },
    ],
    relationFacts: [
      {
        relationId: "ziwei.relation.transformation-ownership.v1",
        occurrenceKeys: ["annual-2019", "monthly-2019-05"],
        participantIds: ["ziwei.palace.wealth.v1", "ziwei.star.qi-sha.v1"],
        activationLayer: "annual",
        transformationId: "ziwei.transformation.hua-lu.v1",
      },
    ],
    provenance: [
      { sourceId: "test-source", locator: "test-locator", revision: "1", note: "test fixture" },
    ],
  };
}

function occurrenceByKey(profile: Record<string, unknown>, key: string): Record<string, unknown> {
  const occurrences = profile.occurrences as Record<string, unknown>[];
  const occurrence = occurrences.find((entry) => entry.occurrenceKey === key);
  if (!occurrence) throw new Error(`Fixture is missing occurrence ${key}`);
  return occurrence;
}

/**
 * Builds a valid base profile, then applies overrides: `ageConventionId: undefined` deletes the
 * top-level field entirely (the RED test from the plan), and `occurrences` replaces the entire
 * occurrences array wholesale (also matching the plan's RED test, which supplies a single
 * malformed occurrence in place of the whole fixture list).
 */
function temporalFixture(overrides: TemporalFixtureOverrides = {}): unknown {
  const profile = baseProfile();

  if ("ageConventionId" in overrides) {
    if (overrides.ageConventionId === undefined) delete profile.ageConventionId;
    else profile.ageConventionId = overrides.ageConventionId;
  }

  if (overrides.occurrences !== undefined) {
    profile.occurrences = overrides.occurrences;
  }

  return profile;
}

describe("ZiweiTemporalProfileV1 contract", () => {
  it("parses a well-formed profile", () => {
    expect(() => parseZiweiTemporalProfile(temporalFixture())).not.toThrow();
    const parsed = parseZiweiTemporalProfile(temporalFixture());
    expect(parsed.schemaVersion).toBe("omds.ziwei-temporal-profile.v1");
    expect(parsed.system).toBe("ziwei");
    expect(parsed.schoolProfileId).toBe("ziwei.school.zhongzhou.v1");
    expect(parsed.occurrences).toHaveLength(5);
  });

  it("rejects a profile without an explicit age convention", () => {
    expect(() => parseZiweiTemporalProfile(temporalFixture({ ageConventionId: undefined })))
      .toThrow(/ageConventionId/);
  });

  it("rejects display star names as evidence identifiers", () => {
    const invalid = temporalFixture({ occurrences: [{ starId: "Thất Sát", layer: "annual" }] });
    expect(() => parseZiweiTemporalProfile(invalid)).toThrow(/canonical/i);
  });

  it("rejects a non-canonical palaceId display label", () => {
    const profile = baseProfile();
    occurrenceByKey(profile, "daily-2019-05-15").palaceId = "Mệnh";
    expect(() => parseZiweiTemporalProfile(profile)).toThrow(/canonical/i);
  });

  it("requires unique occurrence keys", () => {
    const profile = baseProfile();
    const occurrences = profile.occurrences as Record<string, unknown>[];
    occurrences.push({ ...occurrenceByKey(profile, "daily-2019-05-15") });
    expect(() => parseZiweiTemporalProfile(profile)).toThrow(/[Dd]uplicate/);
  });

  it("rejects a startInstant that is not strictly before endInstant", () => {
    const profile = baseProfile();
    const occurrence = occurrenceByKey(profile, "daily-2019-05-15");
    occurrence.startInstant = occurrence.endInstant;
    expect(() => parseZiweiTemporalProfile(profile)).toThrow(/half-open/);
  });

  it("rejects a startInstant strictly after endInstant", () => {
    const profile = baseProfile();
    const occurrence = occurrenceByKey(profile, "daily-2019-05-15");
    const start = occurrence.startInstant;
    occurrence.startInstant = occurrence.endInstant;
    occurrence.endInstant = start;
    expect(() => parseZiweiTemporalProfile(profile)).toThrow(/half-open/);
  });

  it("rejects overlapping occurrence windows within the same layer", () => {
    const profile = baseProfile();
    const occurrences = profile.occurrences as Record<string, unknown>[];
    occurrences.push({
      occurrenceKey: "monthly-2019-05-overlap",
      layer: "monthly",
      startInstant: "2019-05-15T00:00:00.000Z",
      endInstant: "2019-06-15T00:00:00.000Z",
      palaceId: "ziwei.palace.wealth.v1",
      scopeIds: ["ziwei.domain.wealth.v1"],
    });
    expect(() => parseZiweiTemporalProfile(profile)).toThrow(/overlap/);
  });

  it("allows adjacent (non-overlapping) same-layer windows", () => {
    const profile = baseProfile();
    const occurrences = profile.occurrences as Record<string, unknown>[];
    occurrences.push({
      occurrenceKey: "monthly-2019-06",
      layer: "monthly",
      startInstant: "2019-06-01T00:00:00.000Z",
      endInstant: "2019-07-01T00:00:00.000Z",
      palaceId: "ziwei.palace.wealth.v1",
      scopeIds: ["ziwei.domain.wealth.v1"],
    });
    expect(() => parseZiweiTemporalProfile(profile)).not.toThrow();
  });

  it("rejects a missing provenance array", () => {
    const profile = baseProfile();
    delete profile.provenance;
    expect(() => parseZiweiTemporalProfile(profile)).toThrow(/provenance/);
  });

  it("rejects an empty provenance array", () => {
    const profile = baseProfile();
    profile.provenance = [];
    expect(() => parseZiweiTemporalProfile(profile)).toThrow();
  });

  it("rejects a provenance entry missing its source revision", () => {
    const profile = baseProfile();
    const provenance = profile.provenance as Record<string, unknown>[];
    delete provenance[0]!.revision;
    expect(() => parseZiweiTemporalProfile(profile)).toThrow(/revision/);
  });

  it("rejects a missing natal calculation digest", () => {
    const profile = baseProfile();
    delete profile.natalCalculationDigest;
    expect(() => parseZiweiTemporalProfile(profile)).toThrow(/natalCalculationDigest/);
  });

  it("rejects an empty natal calculation digest", () => {
    const profile = baseProfile();
    profile.natalCalculationDigest = "";
    expect(() => parseZiweiTemporalProfile(profile)).toThrow();
  });

  it("rejects an unknown temporal layer", () => {
    const profile = baseProfile();
    occurrenceByKey(profile, "daily-2019-05-15").layer = "quarterly";
    expect(() => parseZiweiTemporalProfile(profile)).toThrow();
  });

  it("rejects an unknown schoolProfileId", () => {
    const profile = baseProfile();
    profile.schoolProfileId = "ziwei.school.sanhe.v1";
    expect(() => parseZiweiTemporalProfile(profile)).toThrow();
  });

  it("rejects a mixed-school canonical ID borrowed from another system", () => {
    const profile = baseProfile();
    occurrenceByKey(profile, "daily-2019-05-15").palaceId = "bazi.palace.wealth.v1";
    expect(() => parseZiweiTemporalProfile(profile)).toThrow(/mixed-school/);
  });

  it("rejects an occurrence whose window falls entirely outside the requested target period", () => {
    const profile = baseProfile();
    const occurrence = occurrenceByKey(profile, "daily-2019-05-15");
    occurrence.startInstant = "2030-01-01T00:00:00.000Z";
    occurrence.endInstant = "2030-01-02T00:00:00.000Z";
    expect(() => parseZiweiTemporalProfile(profile)).toThrow(/target period/);
  });

  it("exempts the natal occurrence from the requested target period window", () => {
    const profile = baseProfile();
    const natal = occurrenceByKey(profile, "natal-life-palace");
    natal.startInstant = "1950-01-01T00:00:00.000Z";
    natal.endInstant = "1950-01-02T00:00:00.000Z";
    expect(() => parseZiweiTemporalProfile(profile)).not.toThrow();
  });

  it("rejects a relation fact referencing an unknown occurrenceKey", () => {
    const profile = baseProfile();
    const relationFacts = profile.relationFacts as Record<string, unknown>[];
    relationFacts[0]!.occurrenceKeys = ["does-not-exist"];
    expect(() => parseZiweiTemporalProfile(profile)).toThrow(/unknown occurrenceKey/);
  });

  it("rejects an unexpected root property", () => {
    const profile = baseProfile();
    profile.extraField = "not allowed";
    expect(() => parseZiweiTemporalProfile(profile)).toThrow();
  });

  it("allows a null transformationId on a relation fact without a transformation", () => {
    const profile = baseProfile();
    const relationFacts = profile.relationFacts as Record<string, unknown>[];
    relationFacts[0]!.transformationId = null;
    expect(() => parseZiweiTemporalProfile(profile)).not.toThrow();
  });

  it("rejects a relation fact missing transformationId entirely", () => {
    const profile = baseProfile();
    const relationFacts = profile.relationFacts as Record<string, unknown>[];
    delete relationFacts[0]!.transformationId;
    expect(() => parseZiweiTemporalProfile(profile)).toThrow();
  });

  it("rejects an occurrence with an empty scopeIds array", () => {
    const profile = baseProfile();
    occurrenceByKey(profile, "daily-2019-05-15").scopeIds = [];
    expect(() => parseZiweiTemporalProfile(profile)).toThrow();
  });
});

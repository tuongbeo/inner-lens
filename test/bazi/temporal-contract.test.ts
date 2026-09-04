import { describe, expect, it } from "vitest";

import { parseBaziTemporalProfile } from "../../src/calculators/bazi/temporal-types.js";

interface TemporalFixtureOverrides {
  natal?: Record<string, unknown>;
  longCycle?: Record<string, unknown>;
  annual?: Record<string, unknown>;
  monthly?: Record<string, unknown>;
  daily?: Record<string, unknown>;
}

function baseProfile(): Record<string, unknown> {
  return {
    schemaVersion: "omds.bazi-temporal-profile.v1",
    system: "bazi",
    natalCalculationDigest: "sha256:0000000000000000000000000000000000000000000000000000000000aa",
    schoolProfileId: "bazi.school.ziping-structure.v1",
    target: { start: "2019", end: "2019", granularity: "annual" },
    timeBasis: "civil",
    timezone: "Asia/Ho_Chi_Minh",
    dayBoundaryConvention: "civil-midnight",
    calendarConventionId: "common.calendar.gregorian.v1",
    occurrences: [
      {
        occurrenceKey: "natal-1",
        layer: "natal",
        stemId: "common.stem.jia",
        branchId: "common.branch.zi",
        startInstant: "1990-01-01T00:00:00.000Z",
        endInstant: "9999-01-01T00:00:00.000Z",
      },
      {
        occurrenceKey: "long-cycle-1",
        layer: "long-cycle",
        stemId: "common.stem.yi",
        branchId: "common.branch.chou",
        startInstant: "2015-01-01T00:00:00.000Z",
        endInstant: "2025-01-01T00:00:00.000Z",
      },
      {
        occurrenceKey: "annual-2019",
        layer: "annual",
        stemId: "common.stem.bing",
        branchId: "common.branch.wu",
        startInstant: "2019-01-01T00:00:00.000Z",
        endInstant: "2020-01-01T00:00:00.000Z",
      },
      {
        occurrenceKey: "monthly-2019-05",
        layer: "monthly",
        stemId: "common.stem.ding",
        branchId: "common.branch.si",
        startInstant: "2019-05-01T00:00:00.000Z",
        endInstant: "2019-06-01T00:00:00.000Z",
      },
      {
        occurrenceKey: "daily-2019-05-15",
        layer: "daily",
        stemId: "common.stem.wu",
        branchId: "common.branch.chen",
        startInstant: "2019-05-15T00:00:00.000Z",
        endInstant: "2019-05-16T00:00:00.000Z",
      },
    ],
    relationFacts: [
      {
        relationId: "bazi.relation.combination",
        occurrenceKeys: ["annual-2019", "monthly-2019-05"],
        participantIds: ["common.stem.bing", "common.stem.ding"],
        activationLayer: "annual",
        associatedElementId: null,
        transformedElementId: null,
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
 * Builds a valid base profile, then applies the two RED-test override
 * shapes from the plan: `annual: { label }` substitutes a raw display
 * label for the annual occurrence's canonical stemId, and
 * `longCycle: { startYear, endYear }` replaces the long-cycle occurrence's
 * exact instant boundaries with legacy integer-year fields. Other slots
 * (`natal`, `monthly`, `daily`) are shallow-merged onto their occurrence
 * for additional targeted invalid-fixture tests.
 */
function temporalFixture(overrides: TemporalFixtureOverrides = {}): unknown {
  const profile = baseProfile();

  if (overrides.annual?.label !== undefined) {
    const occurrence = occurrenceByKey(profile, "annual-2019");
    occurrence.stemId = overrides.annual.label;
  }

  if (overrides.longCycle?.startYear !== undefined || overrides.longCycle?.endYear !== undefined) {
    const occurrence = occurrenceByKey(profile, "long-cycle-1");
    delete occurrence.startInstant;
    delete occurrence.endInstant;
    occurrence.startYear = overrides.longCycle?.startYear;
    occurrence.endYear = overrides.longCycle?.endYear;
  }

  for (const [slot, key] of [
    ["natal", "natal-1"],
    ["monthly", "monthly-2019-05"],
    ["daily", "daily-2019-05-15"],
  ] as const) {
    const patch = overrides[slot];
    if (!patch) continue;
    Object.assign(occurrenceByKey(profile, key), patch);
  }

  return profile;
}

describe("BaziTemporalProfileV1 contract", () => {
  it("parses a well-formed profile", () => {
    expect(() => parseBaziTemporalProfile(temporalFixture())).not.toThrow();
    const parsed = parseBaziTemporalProfile(temporalFixture());
    expect(parsed.schemaVersion).toBe("omds.bazi-temporal-profile.v1");
    expect(parsed.system).toBe("bazi");
    expect(parsed.occurrences).toHaveLength(5);
  });

  it("requires canonical stem and branch IDs at every emitted layer", () => {
    const invalid = temporalFixture({ annual: { label: "Bính Ngọ" } });
    expect(() => parseBaziTemporalProfile(invalid)).toThrow(/stemId/);
  });

  it("rejects integer-year-only luck boundaries", () => {
    const invalid = temporalFixture({ longCycle: { startYear: 2019, endYear: 2028 } });
    expect(() => parseBaziTemporalProfile(invalid)).toThrow(/startInstant/);
  });

  it("rejects a non-canonical branchId display label", () => {
    const profile = baseProfile();
    occurrenceByKey(profile, "daily-2019-05-15").branchId = "Thìn";
    expect(() => parseBaziTemporalProfile(profile)).toThrow(/branchId/);
  });

  it("requires unique occurrence keys", () => {
    const profile = baseProfile();
    const occurrences = profile.occurrences as Record<string, unknown>[];
    occurrences.push({ ...occurrenceByKey(profile, "daily-2019-05-15") });
    expect(() => parseBaziTemporalProfile(profile)).toThrow(/[Dd]uplicate/);
  });

  it("rejects a startInstant that is not strictly before endInstant", () => {
    const profile = baseProfile();
    const occurrence = occurrenceByKey(profile, "daily-2019-05-15");
    occurrence.startInstant = occurrence.endInstant;
    expect(() => parseBaziTemporalProfile(profile)).toThrow(/half-open/);
  });

  it("rejects a startInstant strictly after endInstant", () => {
    const profile = baseProfile();
    const occurrence = occurrenceByKey(profile, "daily-2019-05-15");
    const start = occurrence.startInstant;
    occurrence.startInstant = occurrence.endInstant;
    occurrence.endInstant = start;
    expect(() => parseBaziTemporalProfile(profile)).toThrow(/half-open/);
  });

  it("rejects overlapping occurrence windows within the same layer", () => {
    const profile = baseProfile();
    const occurrences = profile.occurrences as Record<string, unknown>[];
    occurrences.push({
      occurrenceKey: "monthly-2019-05-overlap",
      layer: "monthly",
      stemId: "common.stem.ji",
      branchId: "common.branch.wei",
      startInstant: "2019-05-15T00:00:00.000Z",
      endInstant: "2019-06-15T00:00:00.000Z",
    });
    expect(() => parseBaziTemporalProfile(profile)).toThrow(/overlap/);
  });

  it("allows adjacent (non-overlapping) same-layer windows", () => {
    const profile = baseProfile();
    const occurrences = profile.occurrences as Record<string, unknown>[];
    occurrences.push({
      occurrenceKey: "monthly-2019-06",
      layer: "monthly",
      stemId: "common.stem.ji",
      branchId: "common.branch.wei",
      startInstant: "2019-06-01T00:00:00.000Z",
      endInstant: "2019-07-01T00:00:00.000Z",
    });
    expect(() => parseBaziTemporalProfile(profile)).not.toThrow();
  });

  it("rejects a missing provenance array", () => {
    const profile = baseProfile();
    delete profile.provenance;
    expect(() => parseBaziTemporalProfile(profile)).toThrow(/provenance/);
  });

  it("rejects an empty provenance array", () => {
    const profile = baseProfile();
    profile.provenance = [];
    expect(() => parseBaziTemporalProfile(profile)).toThrow();
  });

  it("rejects a missing natal calculation digest", () => {
    const profile = baseProfile();
    delete profile.natalCalculationDigest;
    expect(() => parseBaziTemporalProfile(profile)).toThrow(/natalCalculationDigest/);
  });

  it("rejects an empty natal calculation digest", () => {
    const profile = baseProfile();
    profile.natalCalculationDigest = "";
    expect(() => parseBaziTemporalProfile(profile)).toThrow();
  });

  it("rejects an unknown temporal layer", () => {
    const profile = baseProfile();
    occurrenceByKey(profile, "daily-2019-05-15").layer = "quarterly";
    expect(() => parseBaziTemporalProfile(profile)).toThrow();
  });

  it("rejects an occurrence whose window falls entirely outside the requested target period", () => {
    const profile = baseProfile();
    const occurrence = occurrenceByKey(profile, "daily-2019-05-15");
    occurrence.startInstant = "2030-01-01T00:00:00.000Z";
    occurrence.endInstant = "2030-01-02T00:00:00.000Z";
    expect(() => parseBaziTemporalProfile(profile)).toThrow(/target period/);
  });

  it("exempts the natal occurrence from the requested target period window", () => {
    const profile = baseProfile();
    const natal = occurrenceByKey(profile, "natal-1");
    natal.startInstant = "1950-01-01T00:00:00.000Z";
    natal.endInstant = "1950-01-02T00:00:00.000Z";
    expect(() => parseBaziTemporalProfile(profile)).not.toThrow();
  });

  it("rejects a relation fact referencing an unknown occurrenceKey", () => {
    const profile = baseProfile();
    const relationFacts = profile.relationFacts as Record<string, unknown>[];
    relationFacts[0]!.occurrenceKeys = ["does-not-exist"];
    expect(() => parseBaziTemporalProfile(profile)).toThrow(/unknown occurrenceKey/);
  });

  it("rejects an unexpected root property", () => {
    const profile = baseProfile();
    profile.extraField = "not allowed";
    expect(() => parseBaziTemporalProfile(profile)).toThrow();
  });

  it("rejects a non-null transformedElementId", () => {
    const profile = baseProfile();
    const relationFacts = profile.relationFacts as Record<string, unknown>[];
    relationFacts[0]!.transformedElementId = "common.element.fire";
    expect(() => parseBaziTemporalProfile(profile)).toThrow();
  });

  it("rejects an unknown schoolProfileId", () => {
    const profile = baseProfile();
    profile.schoolProfileId = "bazi.school.does-not-exist.v1";
    expect(() => parseBaziTemporalProfile(profile)).toThrow();
  });
});

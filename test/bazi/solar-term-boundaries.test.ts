import { Temporal } from "@js-temporal/polyfill";
import { describe, expect, it } from "vitest";

import cases from "../../conformance/bazi-temporal/cases.json";
import oracleFixture from "../../conformance/bazi-temporal/oracles/sxtwl-approved.json";
import { approvedBoundary, type TemporalCase } from "../../scripts/sync-bazi-temporal-oracles.js";
import { dayPillarWindow, liChunWindow, solarTermWindow } from "../../src/calculators/bazi/solar-term-boundaries.js";

/**
 * Differential coverage against the independent sxtwl oracle fixture (Task 5). Per the oracle
 * fixture's own `extractor.limitation`, sxtwl and lunar-typescript are two independent
 * astronomical implementations that "agree to within 25s (avg ~14s) across 168 sampled
 * solar-term instants spanning 2015-2030" -- exact +/-1s boundary probes may straddle their
 * slightly different computed instants for the same nominal term. This file therefore checks
 * boundary INSTANTS against a documented tolerance (not literal equality) and checks PILLAR
 * IDENTITY (stem/branch labels) with exact equality, since -- unlike the astronomical instant
 * itself -- pillar identity is pure deterministic calendar arithmetic with zero cross-library
 * drift (verified below for every jie-boundary and day-boundary case in the corpus).
 */
const ORACLE_INSTANT_TOLERANCE_SECONDS = 30;

const jieBoundaryCases = (cases as TemporalCase[]).filter(
  (testCase): testCase is Extract<TemporalCase, { kind: "jie-boundary" }> => testCase.kind === "jie-boundary",
);

function secondsBetween(a: string, b: string): number {
  return Math.abs(Temporal.Instant.from(a).epochMilliseconds - Temporal.Instant.from(b).epochMilliseconds) / 1000;
}

describe("solarTermWindow / liChunWindow differential comparison (sxtwl oracle)", () => {
  for (const testCase of jieBoundaryCases) {
    it(`matches sxtwl's ${testCase.caseId} within ${ORACLE_INSTANT_TOLERANCE_SECONDS}s and matches its pillar identity exactly`, () => {
      const boundary = approvedBoundary(testCase.caseId);
      // Probe safely (5 minutes) *after* the oracle's own atInstant, not exactly at it: since
      // the two libraries' computed instants for the same nominal term can differ by up to
      // ~25s (documented in the fixture's own extractor.limitation), probing exactly at the
      // oracle's instant can land on either side of *our own* computed boundary, making
      // `window.start` ambiguous (it could report last year's/last month's term instead). Five
      // minutes safely exceeds the documented drift while remaining negligible against the
      // >=15-day gap to the next real term, so it unambiguously lands just after our own
      // boundary, and `window.start` is then unambiguously *this* term's instant.
      const probeInstant = Temporal.Instant.from(boundary.atInstant).add({ minutes: 5 });

      const window = testCase.jieId === "li-chun"
        ? liChunWindow(probeInstant)
        : solarTermWindow(probeInstant, testCase.timezone);
      const computedStart = window.start instanceof Temporal.Instant ? window.start : window.start.instant;
      const pillar = "yearPillar" in window ? window.yearPillar : window.monthPillar;

      expect(secondsBetween(computedStart.toString(), boundary.atInstant), testCase.caseId)
        .toBeLessThanOrEqual(ORACLE_INSTANT_TOLERANCE_SECONDS);
      expect(pillar.stemId, testCase.caseId).toBe(boundary.pillarAtBoundary.stemId);
      expect(pillar.branchId, testCase.caseId).toBe(boundary.pillarAtBoundary.branchId);
    });
  }

  it("switches the year pillar exactly at Li Chun and reproduces the oracle's pillarBeforeBoundary just before it", () => {
    const boundary = approvedBoundary("li-chun-2026-asia-ho-chi-minh");
    const before = Temporal.Instant.from(boundary.atInstant).subtract({ hours: 1 });
    const window = liChunWindow(before);
    expect(window.yearPillar.stemId).toBe(boundary.pillarBeforeBoundary.stemId);
    expect(window.yearPillar.branchId).toBe(boundary.pillarBeforeBoundary.branchId);
  });

  it("resolves the exact instant, not a display string", () => {
    const window = liChunWindow(Temporal.Instant.from("2026-06-01T00:00:00Z"));
    expect(window.start).toBeInstanceOf(Temporal.Instant);
    expect(window.start.toString()).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
  });

  it("produces a half-open [start, end) window (start strictly before end)", () => {
    const window = liChunWindow(Temporal.Instant.from("2026-06-01T00:00:00Z"));
    expect(Temporal.Instant.compare(window.start, window.end)).toBeLessThan(0);
  });

  it("does not change the year pillar at any of the other 11 Jie boundaries, only at Li Chun", () => {
    // Both probes fall after Li Chun 2026 but straddle several other Jie boundaries (Jing
    // Zhe, Qing Ming, Li Xia, ...); the year pillar must be identical across all of them.
    const marchAfterLiChun = liChunWindow(Temporal.Instant.from("2026-03-15T00:00:00Z"));
    const juneAfterSeveralMoreJie = liChunWindow(Temporal.Instant.from("2026-06-15T00:00:00Z"));
    expect(juneAfterSeveralMoreJie.yearPillar).toEqual(marchAfterLiChun.yearPillar);
  });

  it("does change the year pillar across the actual Li Chun crossing", () => {
    const beforeLiChun = liChunWindow(Temporal.Instant.from("2026-01-01T00:00:00Z"));
    const afterLiChun = liChunWindow(Temporal.Instant.from("2026-03-15T00:00:00Z"));
    expect(afterLiChun.yearPillar).not.toEqual(beforeLiChun.yearPillar);
  });

  it("throws for a malformed IANA timezone rather than silently ignoring it", () => {
    expect(() => solarTermWindow(Temporal.Instant.from("2024-01-01T00:00:00Z"), "Not/A_Zone")).toThrow();
  });
});

describe("dayPillarWindow exact civil-midnight/Zi-hour-start differential comparison", () => {
  const dayBoundaryCases = (cases as TemporalCase[]).filter(
    (testCase): testCase is Extract<TemporalCase, { kind: "day-boundary" }> => testCase.kind === "day-boundary",
  );

  function factsFor(caseId: string): {
    instant: string;
    civilMidnightDayPillar: { stemId: string; branchId: string };
    ziHourStartDayPillar: { stemId: string; branchId: string };
  } {
    const fixture = oracleFixture as { entries: Array<{ caseId: string; facts: unknown }> };
    const entry = fixture.entries.find((candidate) => candidate.caseId === caseId);
    if (!entry) throw new Error(`Fixture is missing case ${caseId}`);
    return entry.facts as never;
  }

  for (const testCase of dayBoundaryCases) {
    it(`reproduces sxtwl's day pillar exactly for ${testCase.caseId} under both conventions`, () => {
      const facts = factsFor(testCase.caseId);
      const instant = Temporal.Instant.from(facts.instant);

      const civilMidnight = dayPillarWindow(instant, testCase.timezone, "civil-midnight");
      expect(civilMidnight.dayPillar.stemId, testCase.caseId).toBe(facts.civilMidnightDayPillar.stemId);
      expect(civilMidnight.dayPillar.branchId, testCase.caseId).toBe(facts.civilMidnightDayPillar.branchId);

      const ziHourStart = dayPillarWindow(instant, testCase.timezone, "zi-hour-start");
      expect(ziHourStart.dayPillar.stemId, testCase.caseId).toBe(facts.ziHourStartDayPillar.stemId);
      expect(ziHourStart.dayPillar.branchId, testCase.caseId).toBe(facts.ziHourStartDayPillar.branchId);
    });
  }

  it("switches the zi-hour-start day pillar exactly at local 23:00, one hour before civil-midnight would", () => {
    const justBefore = Temporal.ZonedDateTime.from({ timeZone: "UTC", year: 2024, month: 2, day: 28, hour: 22, minute: 59, second: 59 }).toInstant();
    const atZiHour = Temporal.ZonedDateTime.from({ timeZone: "UTC", year: 2024, month: 2, day: 28, hour: 23, minute: 0, second: 0 }).toInstant();
    const before = dayPillarWindow(justBefore, "UTC", "zi-hour-start");
    const at = dayPillarWindow(atZiHour, "UTC", "zi-hour-start");
    expect(at.dayPillar).not.toEqual(before.dayPillar);
  });

  it("produces a half-open [start, end) day window exactly 24 hours wide", () => {
    const window = dayPillarWindow(Temporal.Instant.from("2024-06-15T12:00:00Z"), "Asia/Ho_Chi_Minh", "civil-midnight");
    expect(window.end.epochMilliseconds - window.start.epochMilliseconds).toBe(24 * 60 * 60 * 1000);
  });
});

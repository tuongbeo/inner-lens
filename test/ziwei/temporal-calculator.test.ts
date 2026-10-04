import { readFileSync } from "node:fs";

import { beforeAll, describe, expect, it } from "vitest";

import { canonicalPalace } from "../../src/calculators/ziwei/canonical-adapter.js";
import { calculateZiweiTemporalProfile, type ZiweiTemporalCalculationInput } from "../../src/calculators/ziwei/temporal-calculator.js";
import { resolveHoroscopeTransformations } from "../../src/calculators/ziwei/temporal-adapter.js";
import type { ZiweiProfile } from "../../src/calculators/ziwei/types.js";
import { buildZiweiAstrolabeForHoroscope, hourToTimeIndex, ZiweiCalculator } from "../../src/calculators/ziwei-calculator.js";
import type { TargetPeriodV2 } from "../../src/reports/v2-types.js";
import { resolveBirthCivilDateTime } from "../../src/time/birth-civil-time.js";
import { correctedInstant, normalizeSolarTime } from "../../src/time/solar-time-normalizer.js";

/**
 * The plan's 1991 acceptance chart (male, `Asia/Ho_Chi_Minh`), shared by
 * `conformance/ziwei-temporal/approved-cases.json`'s natal/long-cycle/annual-transformation
 * fixtures. `fiveElementBureau`/`longCycleDirection` come from the same fixture's
 * `acceptance-1991-02-01-male-long-cycle` entry (also asserted by `test/ziwei/long-cycle.test.ts`).
 */
const TIMEZONE = "Asia/Ho_Chi_Minh";
const BIRTH = { birthDate: "1991-02-01", birthTime: "19:45", gender: "M" as const, timezone: TIMEZONE };
const BUREAU = 5;
const DIRECTION = "forward" as const;

const approvedCases = JSON.parse(
  readFileSync(new URL("../../conformance/ziwei-temporal/approved-cases.json", import.meta.url), "utf8"),
);

interface OracleEntry {
  caseId: string;
  kind: string;
  facts: Record<string, unknown>;
}

const entries = approvedCases.entries as OracleEntry[];
function oracleEntry(caseId: string): OracleEntry {
  const entry = entries.find((candidate) => candidate.caseId === caseId);
  if (!entry) throw new Error(`Missing oracle fixture ${caseId}`);
  return entry;
}

type Context = Omit<ZiweiTemporalCalculationInput, "target">;

let context: Context;

beforeAll(async () => {
  const natal = (await new ZiweiCalculator().calculate({ system: "ziwei", birth: BIRTH })) as ZiweiProfile;
  const civil = resolveBirthCivilDateTime(BIRTH);
  const audit = normalizeSolarTime({ civilDateTime: civil, timezone: TIMEZONE, timeBasis: "civil" });
  const birthInstant = correctedInstant(audit, TIMEZONE);
  context = {
    natal,
    birthInstant,
    gender: "M",
    timezone: TIMEZONE,
    dayBoundaryConvention: "civil-midnight",
    timeBasis: "civil",
    fiveElementBureau: BUREAU,
    longCycleDirection: DIRECTION,
  };
});

const TARGETS: Record<"annual" | "monthly" | "daily", TargetPeriodV2> = {
  annual: { start: "2026", end: "2026", granularity: "annual" },
  monthly: { start: "2026-06", end: "2026-06", granularity: "monthly" },
  daily: { start: "2026-06-15", end: "2026-06-15", granularity: "daily" },
};

function temporalInput(granularity: "annual" | "monthly" | "daily"): ZiweiTemporalCalculationInput {
  return { ...context, target: TARGETS[granularity] };
}

describe("calculateZiweiTemporalProfile", () => {
  it.each(["annual", "monthly", "daily"] as const)("emits only %s target occurrences", async (granularity) => {
    const result = await calculateZiweiTemporalProfile(temporalInput(granularity));
    const targetLayers = result.occurrences.filter(({ layer }) => !["natal", "long-cycle"].includes(layer));
    expect(new Set(targetLayers.map(({ layer }) => layer))).toEqual(new Set([granularity]));
  });

  it("binds every temporal relation to participating occurrence keys", async () => {
    const result = await calculateZiweiTemporalProfile(temporalInput("annual"));
    expect(result.relationFacts.every(({ occurrenceKeys }) => occurrenceKeys.length >= 2)).toBe(true);
  });

  it("emits exactly one natal occurrence: the bare Life-palace anchor", async () => {
    const result = await calculateZiweiTemporalProfile(temporalInput("annual"));
    const natalOccurrences = result.occurrences.filter(({ layer }) => layer === "natal");
    expect(natalOccurrences).toHaveLength(1);
    expect(natalOccurrences[0]).toMatchObject({ occurrenceKey: "natal-life-palace", palaceId: "ziwei.palace.life" });
    expect(natalOccurrences[0]!.starId).toBeUndefined();
  });

  it("emits at least one long-cycle occurrence overlapping the target instant", async () => {
    const result = await calculateZiweiTemporalProfile(temporalInput("annual"));
    const longCycle = result.occurrences.filter(({ layer }) => layer === "long-cycle");
    expect(longCycle.length).toBeGreaterThan(0);
    for (const occurrence of longCycle) expect(occurrence.scopeIds).toEqual(["ziwei.star-scope.decadal"]);
  });

  /**
   * Fix-round regression coverage (Critical 2): `resolveTargetWindow` anchors an annual target at
   * the lunar year *named by* `target.start` (e.g. `"2026"` means lunar year 2026), never at
   * whichever lunar year Gregorian January 1st of that year happens to still be in (always the
   * *previous* lunar year, since Lunar New Year never falls before mid-January -- so that anchor
   * was silently wrong for every annual query). Both annual oracle fixture facts are distinct
   * lunar years (2025 and 2026) and are now both reachable, end to end, through the public
   * `calculateZiweiTemporalProfile` API by requesting that lunar year directly -- not just through
   * a direct `.horoscope()` mechanism call.
   */
  it.each([
    { targetYear: "2026", fixtureId: "acceptance-1991-annual-2026-same-lunar-year-as-gregorian" },
    { targetYear: "2025", fixtureId: "acceptance-1991-annual-2026-january-before-lunar-new-year" },
  ])(
    "reproduces the approved oracle's annual life-palace and Sihua fixture end to end for lunar year $targetYear",
    async ({ targetYear, fixtureId }) => {
      const fixture = oracleEntry(fixtureId);
      const facts = fixture.facts as {
        annualLifePalaceId: string;
        annualTransformations: Array<{ palaceId: string; starId: string; transformationId: string }>;
      };

      const result = await calculateZiweiTemporalProfile({
        ...context,
        target: { start: targetYear, end: targetYear, granularity: "annual" },
      });
      const self = result.occurrences.find((occurrence) => occurrence.occurrenceKey === "annual-self")!;
      expect(self.palaceId).toBe(facts.annualLifePalaceId);

      const ownershipFacts = result.relationFacts.filter(
        (fact) => fact.relationId === "ziwei.relation.transformation-ownership",
      );
      expect(ownershipFacts).toHaveLength(4);
      for (const expected of facts.annualTransformations) {
        const fact = ownershipFacts.find((candidate) => candidate.transformationId === expected.transformationId)!;
        expect(fact).toBeDefined();
        expect(fact.participantIds).toEqual([expected.palaceId, expected.starId]);
        expect(fact.occurrenceKeys).toContain("annual-self");
        expect(fact.activationLayer).toBe("annual");
      }
    },
  );

  it(
    "reproduces all four approved oracle annual-transformation fixtures at their exact "
      + "targetLocalDateTime's civil DATE (this drives `.horoscope()` with a hardcoded noon "
      + "timeIndex, not the fixture's actual time-of-day), including the two date-adjacent "
      + "Lunar-New-Year boundary-crossing cases (2026-02-16 vs 2026-02-17) a bare `TargetPeriodV2` "
      + "annual target can never express -- confirms the underlying iztro horoscope()-adapter "
      + "mechanism itself at date-level precision, complementing the end-to-end lunar-year test "
      + "above",
    async () => {
      const cases = [
        "acceptance-1991-annual-2026-same-lunar-year-as-gregorian",
        "acceptance-1991-annual-2026-january-before-lunar-new-year",
        "acceptance-1991-annual-2026-lunar-new-year-boundary-before",
        "acceptance-1991-annual-2026-lunar-new-year-boundary-after",
      ];
      for (const caseId of cases) {
        const fixture = oracleEntry(caseId);
        const facts = fixture.facts as {
          annualLifePalaceId: string;
          targetLocalDateTime: string;
          annualTransformations: Array<{ palaceId: string; starId: string; transformationId: string }>;
        };
        const [datePart] = facts.targetLocalDateTime.split("T");
        const [year, month, day] = datePart!.split("-").map(Number);

        const chart = buildZiweiAstrolabeForHoroscope({
          chartDate: "1991-02-01",
          timeIndex: hourToTimeIndex(19),
          gender: "M",
          dayBoundaryConvention: "civil-midnight",
        });
        const targetDateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        const horoscope = chart.horoscope(targetDateStr, 6);
        const selfPalaceName = chart.palaces[horoscope.yearly.index]!.name;
        const transformations = resolveHoroscopeTransformations(
          { selfPalaceName, mutagenStarNames: horoscope.yearly.mutagen },
          context.natal,
        );

        expect(canonicalPalace(selfPalaceName)).toBe(facts.annualLifePalaceId);
        for (const expected of facts.annualTransformations) {
          const transformation = transformations.find((candidate) => candidate.transformationId === expected.transformationId)!;
          expect(transformation.palaceId).toBe(expected.palaceId);
          expect(transformation.starId).toBe(expected.starId);
        }
      }
    },
  );

  it("carries the natal digest, provenance, age convention, and school profile", async () => {
    const result = await calculateZiweiTemporalProfile(temporalInput("daily"));
    expect(result.schemaVersion).toBe("omds.ziwei-temporal-profile.v1");
    expect(result.system).toBe("ziwei");
    expect(result.schoolProfileId).toBe("ziwei.school.zhongzhou.v1");
    expect(result.ageConventionId).toBe("ziwei.age-convention.zhongzhou-nominal-decade.v1");
    expect(result.natalCalculationDigest).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(result.provenance.length).toBeGreaterThan(0);
  });

  it("is deterministic for the same input (never reads the current clock)", async () => {
    const first = await calculateZiweiTemporalProfile(temporalInput("monthly"));
    const originalNow = Date.now;
    Date.now = () => { throw new Error("calculateZiweiTemporalProfile must never call Date.now()"); };
    try {
      const second = await calculateZiweiTemporalProfile(temporalInput("monthly"));
      expect(second).toEqual(first);
    } finally {
      Date.now = originalNow;
    }
  });

  /**
   * Fix-round regression coverage (Critical 1, Important 2): sweeps every Gregorian month of
   * 2023-2026 for this exact acceptance chart (bureau 5, forward) -- the same 48-combination sweep
   * the reviewer used to reproduce the original bug. 2024 straddles this chart's own nominal-age-35
   * decade turnover (the same LNY-anchored boundary `long-cycle.test.ts` exercises around nominal
   * age 15), so `calculateZiweiLongCycleWindows`'s whole-Gregorian-year sub-query legitimately
   * returns two overlapping decade occurrences for target year 2024 -- only one of which the
   * narrow monthly window actually overlaps for most months. Before the fix, this threw
   * "falls entirely outside the requested target period" for the months not touching the exact
   * turnover boundary; after the fix (filtering `longCycleOccurrences` to the target's own window),
   * every month resolves without throwing.
   */
  it.each(
    ["2023", "2024", "2025", "2026"].flatMap((year) =>
      Array.from({ length: 12 }, (_, index) => `${year}-${String(index + 1).padStart(2, "0")}`)),
  )("resolves the monthly target %s without throwing (decade-turnover sweep)", async (month) => {
    await expect(calculateZiweiTemporalProfile({
      ...context,
      target: { start: month, end: month, granularity: "monthly" },
    })).resolves.toBeDefined();
  });

  it.each(["2023-01-15", "2024-02-09", "2024-02-10", "2024-02-11", "2024-06-15", "2024-12-31", "2025-06-15", "2026-06-15"])(
    "resolves the daily target %s without throwing (decade-turnover sweep)",
    async (day) => {
      await expect(calculateZiweiTemporalProfile({
        ...context,
        target: { start: day, end: day, granularity: "daily" },
      })).resolves.toBeDefined();
    },
  );

  it.each(["2023", "2024", "2025", "2026"])(
    "resolves the annual target %s without throwing (decade-turnover sweep)",
    async (year) => {
      await expect(calculateZiweiTemporalProfile({
        ...context,
        target: { start: year, end: year, granularity: "annual" },
      })).resolves.toBeDefined();
    },
  );

  it("emits the exact relationFacts a real chart produces end to end (regression guard for what actually gets produced)", async () => {
    const result = await calculateZiweiTemporalProfile(temporalInput("annual"));
    const relationIds = result.relationFacts.map((fact) => fact.relationId).sort();
    // This chart's natal Life palace never coincides with 2026's long-cycle self or annual self
    // (no opposition/trine/activation involving natal-life-palace this year), but the long-cycle
    // self and annual self themselves land on the same palace, producing one palace-co-location
    // fact -- plus the four transformation-ownership facts every annual/monthly/daily target
    // always produces. See "Not in scope for this round" in the fix-round coordinator message for
    // why opposition/trine/activation are largely unreachable from the calculator today (a
    // tracked Task 2 schema limitation, not something this test should paper over).
    expect(relationIds).toEqual([
      "ziwei.relation.palace-co-location",
      "ziwei.relation.transformation-ownership",
      "ziwei.relation.transformation-ownership",
      "ziwei.relation.transformation-ownership",
      "ziwei.relation.transformation-ownership",
    ]);
    const ownershipFacts = result.relationFacts.filter((fact) => fact.relationId === "ziwei.relation.transformation-ownership");
    for (const fact of ownershipFacts) {
      expect(fact.occurrenceKeys).toEqual(["annual-self", "natal-life-palace"]);
      expect(fact.activationLayer).toBe("annual");
      expect(fact.transformationId).not.toBeNull();
    }
    const coLocation = result.relationFacts.find((fact) => fact.relationId === "ziwei.relation.palace-co-location")!;
    expect(coLocation.occurrenceKeys.sort()).toEqual(["annual-self", "long-cycle-3"].sort());
    expect(coLocation.transformationId).toBeNull();
  });

  it("rejects a multi-instant annual range target", async () => {
    await expect(calculateZiweiTemporalProfile({
      ...context,
      target: { start: "2020", end: "2026", granularity: "annual" },
    })).rejects.toThrow(/exactly one target instant/);
  });

  it("rejects a long-cycle granularity target directly (computed automatically instead)", async () => {
    await expect(calculateZiweiTemporalProfile({
      ...context,
      target: { start: "2026", end: "2026", granularity: "long-cycle" },
    })).rejects.toThrow(/annual, monthly, or daily/);
  });

  it("throws when the supplied birthInstant does not match the supplied natal profile", async () => {
    await expect(calculateZiweiTemporalProfile({
      ...context,
      birthInstant: "1975-05-05T00:00:00Z",
      target: TARGETS.annual,
    })).rejects.toThrow(/does not match the supplied natal profile/);
  });
});

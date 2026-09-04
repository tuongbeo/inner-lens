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

  it(
    "reproduces the approved oracle's annual life-palace and Sihua fixture for a bare year 2026 "
      + "target (this module anchors an annual-granularity target at the Gregorian year's own "
      + "January 1st -- see resolveTargetWindow's docstring -- which the oracle's own "
      + "'january-before-lunar-new-year' fixture, not its 'same-lunar-year-as-gregorian' one, "
      + "actually covers)",
    async () => {
      const fixture = oracleEntry("acceptance-1991-annual-2026-january-before-lunar-new-year");
      const facts = fixture.facts as {
        annualLifePalaceId: string;
        annualTransformations: Array<{ palaceId: string; starId: string; transformationId: string }>;
      };

      const result = await calculateZiweiTemporalProfile(temporalInput("annual"));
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
      + "targetLocalDateTime (independent of this module's own Jan-1 anchor convention) -- "
      + "confirms the underlying iztro horoscope()-adapter mechanism itself, not just the one "
      + "date the public calculateZiweiTemporalProfile annual path happens to query",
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

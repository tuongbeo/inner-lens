import { Temporal } from "@js-temporal/polyfill";
import { describe, expect, it } from "vitest";

import { BaziCalculator } from "../../src/calculators/bazi-calculator.js";
import type { BaziProfile } from "../../src/calculators/bazi/types.js";
import {
  calculateBaziTemporalProfile,
  exactLuckCycleWindows,
  type BaziTemporalCalculationInput,
} from "../../src/calculators/bazi/temporal-calculator.js";
import { resolveBirthCivilDateTime } from "../../src/time/birth-civil-time.js";
import { normalizeSolarTime } from "../../src/time/solar-time-normalizer.js";

const BIRTH = {
  birthDate: "2000-08-01",
  birthTime: "16:54",
  timezone: "Asia/Ho_Chi_Minh",
  gender: "M" as const,
};

async function buildContext(): Promise<Omit<BaziTemporalCalculationInput, "target">> {
  const natal = (await new BaziCalculator().calculate({ system: "bazi", birth: BIRTH })) as BaziProfile;
  const civil = resolveBirthCivilDateTime(BIRTH);
  const audit = normalizeSolarTime({ civilDateTime: civil, timezone: BIRTH.timezone, timeBasis: "civil" });
  return {
    natal,
    birthInstant: audit.utcInstant,
    gender: BIRTH.gender,
    timezone: BIRTH.timezone,
    dayBoundaryConvention: "civil-midnight",
    timeBasis: "civil",
  };
}

describe("calculateBaziTemporalProfile", () => {
  it("never reads the wall clock: the same input produces byte-identical output regardless of Date.now()", async () => {
    const context = await buildContext();
    const target = { start: "2026", end: "2026", granularity: "annual" as const };
    const first = await calculateBaziTemporalProfile({ ...context, target });

    const originalNow = Date.now;
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    Date.now = () => { throw new Error("calculateBaziTemporalProfile must never call Date.now()"); };
    try {
      const second = await calculateBaziTemporalProfile({ ...context, target });
      expect(second).toEqual(first);
    } finally {
      Date.now = originalNow;
    }
  });

  it("produces a schema-valid profile with a natal, long-cycle, and annual occurrence for an annual target", async () => {
    const context = await buildContext();
    const profile = await calculateBaziTemporalProfile({
      ...context,
      target: { start: "2026", end: "2026", granularity: "annual" },
    });

    expect(profile.schemaVersion).toBe("omds.bazi-temporal-profile.v1");
    expect(profile.natalCalculationDigest).toMatch(/^sha256:[0-9a-f]{64}$/);
    const layers = profile.occurrences.map((occurrence) => occurrence.layer);
    expect(layers).toContain("natal");
    expect(layers).toContain("long-cycle");
    expect(layers).toContain("annual");
    expect(layers).not.toContain("monthly");
    expect(layers).not.toContain("daily");
  });

  it("emits only natal and long-cycle occurrences for a long-cycle target", async () => {
    const context = await buildContext();
    const profile = await calculateBaziTemporalProfile({
      ...context,
      target: { start: "2026", end: "2026", granularity: "long-cycle" },
    });
    const layers = new Set(profile.occurrences.map((occurrence) => occurrence.layer));
    expect(layers).toEqual(new Set(["natal", "long-cycle"]));
  });

  it("emits monthly occurrences (in addition to natal/long-cycle/annual) for a monthly target", async () => {
    const context = await buildContext();
    const profile = await calculateBaziTemporalProfile({
      ...context,
      target: { start: "2026-05", end: "2026-05", granularity: "monthly" },
    });
    const layers = new Set(profile.occurrences.map((occurrence) => occurrence.layer));
    expect(layers.has("monthly")).toBe(true);
    expect(layers.has("daily")).toBe(false);
  });

  it("emits daily occurrences (in addition to every coarser layer) for a daily target", async () => {
    const context = await buildContext();
    const profile = await calculateBaziTemporalProfile({
      ...context,
      target: { start: "2026-05-15", end: "2026-05-15", granularity: "daily" },
    });
    const layers = new Set(profile.occurrences.map((occurrence) => occurrence.layer));
    expect(layers).toEqual(new Set(["natal", "long-cycle", "annual", "monthly", "daily"]));
  });

  it("uses the exact normalized birth instant as the natal occurrence's start, never Date.now()", async () => {
    const context = await buildContext();
    const profile = await calculateBaziTemporalProfile({
      ...context,
      target: { start: "2026", end: "2026", granularity: "annual" },
    });
    const natal = profile.occurrences.find((occurrence) => occurrence.layer === "natal");
    expect(natal?.startInstant).toBe(context.birthInstant);
    expect(natal?.stemId).toBe(context.natal.pillars.find((pillar) => pillar.position === "day")!.stemId);
    expect(natal?.branchId).toBe(context.natal.pillars.find((pillar) => pillar.position === "day")!.branchId);
  });

  it("spans a genuine multi-year annual range with one occurrence per year, strictly increasing", async () => {
    const context = await buildContext();
    const profile = await calculateBaziTemporalProfile({
      ...context,
      target: { start: "2026", end: "2030", granularity: "annual" },
    });
    const annualOccurrences = profile.occurrences
      .filter((occurrence) => occurrence.layer === "annual")
      .sort((a, b) => a.startInstant.localeCompare(b.startInstant));
    expect(annualOccurrences.length).toBeGreaterThanOrEqual(5);
    let previous = -Infinity;
    for (const occurrence of annualOccurrences) {
      const start = Temporal.Instant.from(occurrence.startInstant).epochMilliseconds;
      expect(start).toBeGreaterThan(previous);
      previous = start;
    }
  });

  it("rejects a casting-moment target (that granularity belongs to Liuyao only)", async () => {
    const context = await buildContext();
    await expect(calculateBaziTemporalProfile({
      ...context,
      target: { start: "2026-05-15T10:00:00", end: "2026-05-15T10:00:00", granularity: "casting-moment" },
    })).rejects.toThrow(/casting-moment/);
  });
});

describe("exactLuckCycleWindows", () => {
  it("produces strictly consecutive, non-overlapping 10-year windows anchored at the exact luck-start instant", async () => {
    const context = await buildContext();
    const windows = exactLuckCycleWindows(context);
    expect(windows.length).toBeGreaterThan(0);
    for (let index = 1; index < windows.length; index += 1) {
      expect(windows[index]!.start.toString()).toBe(windows[index - 1]!.end.toString());
      expect(windows[index]!.step).toBe(windows[index - 1]!.step + 1);
    }
    for (const window of windows) {
      const startZoned = window.start.toZonedDateTimeISO(context.timezone);
      const endZoned = window.end.toZonedDateTimeISO(context.timezone);
      const years = startZoned.until(endZoned, { largestUnit: "years" }).years;
      expect(years).toBe(10);
    }
  });

  it("matches the natal profile's own canonical luck-pillar stem/branch sequence exactly", async () => {
    const context = await buildContext();
    const windows = exactLuckCycleWindows(context);
    expect(windows.map((w) => ({ stemId: w.stemId, branchId: w.branchId }))).toEqual(
      context.natal.luckPillars.map((pillar) => ({ stemId: pillar.stemId, branchId: pillar.branchId })),
    );
  });
});

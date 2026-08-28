import { describe, expect, it } from "vitest";

import { BaziCalculator } from "../src/calculators/bazi-calculator.js";

describe("BaziCalculator", () => {
  it("preserves the upstream chart under the default civil basis", async () => {
    const result = await new BaziCalculator().calculate({
      system: "bazi",
      birth: { birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender: "M" },
    });

    expect(result.rawProfile).toMatchObject({
      input: {
        localDateTime: "2000-08-01 16:54",
        correctedDateTime: "2000-08-01 16:54",
        calendar: "gregorian",
        timeAudit: { timeBasis: "civil", correctedLocalDateTime: "2000-08-01T16:54:00" },
      },
      fourPillars: { year: "庚辰", month: "癸未", day: "辛卯" },
    });
  });

  it("applies longitude plus Equation of Time before calculating pillars", async () => {
    const result = await new BaziCalculator().calculate({
      system: "bazi",
      birth: {
        birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender: "M",
        longitude: 104.0668, timeBasis: "apparent-solar", dayBoundaryConvention: "civil-midnight",
      },
    });

    expect(result.rawProfile).toMatchObject({
      input: {
        localDateTime: "2000-08-01 16:54",
        correctedDateTime: "2000-08-01 15:43",
        calendar: "gregorian",
        timeAudit: { correctedLocalDateTime: "2000-08-01T15:43:48", changedHourBranch: false },
        boundarySensitivity: { materialChange: false, changedFields: [] },
      },
    });
  });

  it("converts a lunar input to Gregorian civil time before a date rollover", async () => {
    const result = await new BaziCalculator().calculate({
      system: "bazi",
      birth: {
        calendar: "lunar", birthDate: "2026-09-25", birthTime: "23:45", timezone: "Asia/Ho_Chi_Minh",
        longitude: 105.8342, timeBasis: "apparent-solar", dayBoundaryConvention: "civil-midnight", gender: "F",
      },
    });

    expect(result.rawProfile).toMatchObject({
      input: {
        sourceCalendarDate: "2026-09-25",
        civilGregorianDateTime: "2026-11-03T23:45:00",
        timeAudit: { correctedLocalDateTime: "2026-11-04T00:04:41", crossedCivilDate: true },
        boundarySensitivity: { materialChange: true, effectiveTraditionalDate: "2026-11-04" },
      },
      fourPillars: { year: "丙午", month: "戊戌", day: "壬午", hour: "庚子" },
    });
  });

  it("accepts a valid lunar date that is invalid in the Gregorian calendar", async () => {
    const result = await new BaziCalculator().calculate({
      system: "bazi",
      birth: {
        calendar: "lunar", birthDate: "2023-02-30", birthTime: "12:34:56", timezone: "Asia/Ho_Chi_Minh", gender: "M",
      },
    });

    expect(result.rawProfile).toMatchObject({
      input: {
        localDateTime: "2023-02-30 12:34",
        correctedDateTime: "2023-03-21 12:34",
        calendar: "lunar",
        civilGregorianDateTime: "2023-03-21T12:34:56",
      },
    });
  });

  it("converts an explicitly marked leap lunar month", async () => {
    const result = await new BaziCalculator().calculate({
      system: "bazi",
      birth: {
        calendar: "lunar", birthDate: "2023-02-29", isLeapMonth: true, birthTime: "12:34:56", timezone: "Asia/Ho_Chi_Minh", gender: "M",
      },
    });

    expect(result.rawProfile).toMatchObject({
      input: { civilGregorianDateTime: "2023-04-19T12:34:56" },
    });
  });

  it("uses the chosen day-boundary convention for a 23:xx chart", async () => {
    const calculator = new BaziCalculator();
    const birth = {
      birthDate: "2026-11-03", birthTime: "23:45", timezone: "Asia/Ho_Chi_Minh", gender: "M" as const,
    };
    const ziHourStart = await calculator.calculate({
      system: "bazi", birth: { ...birth, dayBoundaryConvention: "zi-hour-start" },
    });
    const civilMidnight = await calculator.calculate({
      system: "bazi", birth: { ...birth, dayBoundaryConvention: "civil-midnight" },
    });

    expect(ziHourStart.rawProfile).toMatchObject({
      fourPillars: { year: "丙午", month: "戊戌", day: "壬午", hour: "庚子" },
    });
    expect(civilMidnight.rawProfile).toMatchObject({
      fourPillars: { year: "丙午", month: "戊戌", day: "辛巳", hour: "庚子" },
    });
  });

  it("rejects malformed lunar clocks and dates with the local datetime error", async () => {
    const calculator = new BaziCalculator();
    for (const birth of [
      { calendar: "lunar" as const, birthDate: "2023-02-30", birthTime: "24:00" },
      { calendar: "lunar" as const, birthDate: "2023/02/30", birthTime: "12:34" },
    ]) {
      await expect(calculator.calculate({
        system: "bazi",
        birth: { ...birth, timezone: "Asia/Ho_Chi_Minh", gender: "M" },
      })).rejects.toThrow("local datetime must use YYYY-MM-DDTHH:MM[:SS] without a UTC offset");
    }
  });
});

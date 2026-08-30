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
      fourPillars: { year: { stem: "庚", branch: "辰" }, month: { stem: "癸", branch: "未" }, day: { stem: "辛", branch: "卯" } },
    });
  });

  it("shapes each pillar with stem, branch, Thập Thần, Tàng Can, and Nạp Âm", async () => {
    const result = await new BaziCalculator().calculate({
      system: "bazi",
      birth: { birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender: "M" },
    });

    expect(result.rawProfile.fourPillars).toMatchObject({
      year: { stem: "庚", branch: "辰", tenGod: "劫财", naYin: "白蜡金", hiddenStems: [{ stem: "戊", tenGod: "正印" }, { stem: "乙", tenGod: "偏财" }, { stem: "癸", tenGod: "食神" }] },
      month: { stem: "癸", branch: "未", tenGod: "食神", hiddenStems: [{ stem: "己", tenGod: "偏印" }, { stem: "丁", tenGod: "七杀" }, { stem: "乙", tenGod: "偏财" }] },
      day: { stem: "辛", branch: "卯", tenGod: "日主", hiddenStems: [{ stem: "乙", tenGod: "偏财" }] },
      hour: { stem: "丙", branch: "申", tenGod: "正官", hiddenStems: [{ stem: "庚", tenGod: "劫财" }, { stem: "壬", tenGod: "伤官" }, { stem: "戊", tenGod: "正印" }] },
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
      fourPillars: { year: { stem: "丙", branch: "午" }, month: { stem: "戊", branch: "戌" }, day: { stem: "壬", branch: "午" }, hour: { stem: "庚", branch: "子" } },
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
      fourPillars: { year: { stem: "丙", branch: "午" }, month: { stem: "戊", branch: "戌" }, day: { stem: "壬", branch: "午" }, hour: { stem: "庚", branch: "子" } },
    });
    expect(civilMidnight.rawProfile).toMatchObject({
      fourPillars: { year: { stem: "丙", branch: "午" }, month: { stem: "戊", branch: "戌" }, day: { stem: "辛", branch: "巳" }, hour: { stem: "庚", branch: "子" } },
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

  it("tallies the five elements across all stems and hidden stems", async () => {
    const result = await new BaziCalculator().calculate({
      system: "bazi",
      birth: { birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender: "M" },
    });
    expect(result.rawProfile.fiveElementsCount).toEqual({ wood: 3, fire: 2, earth: 3, metal: 3, water: 3 });
  });

  it("marks exactly one Đại Vận step as current, matching lifeCycles.currentYear", async () => {
    const result = await new BaziCalculator().calculate({
      system: "bazi",
      birth: { birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender: "M" },
    });
    const { currentYear, daYun } = result.rawProfile.lifeCycles as { currentYear: number; daYun: Array<{ startYear: number; endYear: number; isCurrent: boolean }> };
    const current = daYun.filter((step) => step.isCurrent);
    expect(current).toHaveLength(1);
    expect(current[0].startYear).toBeLessThanOrEqual(currentYear);
    expect(current[0].endYear).toBeGreaterThanOrEqual(currentYear);
  });
});

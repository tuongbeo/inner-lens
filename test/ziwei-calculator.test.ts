import { describe, expect, it } from "vitest";

import { ZiweiCalculator } from "../src/calculators/ziwei-calculator.js";

describe("ZiweiCalculator", () => {
  it("matches the Tianji regression chart for 1991-09-01 at 21:00", async () => {
    const result = await new ZiweiCalculator().calculate({
      system: "ziwei",
      birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
    });

    expect(result).toMatchObject({
      schemaVersion: "omds.ziwei-profile.v1",
      lifePalaceId: "ziwei.palace.life",
      bodyPalaceId: "ziwei.palace.spouse",
      display: {
        input: { timeIndex: 11 },
        identity: {
          soulPalaceBranch: "酉", bodyPalaceBranch: "未",
          soulMainStar: "武曲", bodyMainStar: "天相", fiveElementsClass: "火六局",
        },
      },
    });
    expect(result).not.toHaveProperty("rawProfile");
    expect(result.palaces).toHaveLength(12);
    expect(result.palaces.flatMap(({ stars }) => stars).filter(({ transformationId }) =>
      transformationId !== null)).toHaveLength(4);
  });

  it("uses pinned early/late Rat boundaries with explicit Zi-hour-start day division", async () => {
    const calculator = new ZiweiCalculator();
    const cases = [
      ["22:59", 11, "辛未 丙申 甲戌 乙亥"],
      ["23:00", 12, "辛未 丙申 乙亥 丙子"],
      ["00:00", 0, "辛未 丙申 甲戌 甲子"],
      ["00:59", 0, "辛未 丙申 甲戌 甲子"],
      ["01:00", 1, "辛未 丙申 甲戌 乙丑"],
    ] as const;

    for (const [birthTime, timeIndex, chineseDate] of cases) {
      const result = await calculator.calculate({
        system: "ziwei",
        birth: {
          birthDate: "1991-09-01",
          birthTime,
          timezone: "Asia/Ho_Chi_Minh",
          dayBoundaryConvention: "zi-hour-start",
          gender: "M",
        },
      });
      expect(result.display).toMatchObject({
        input: { timeIndex },
        dates: { chinese: chineseDate },
      });
    }
  }, 30_000);

  it("resolves a non-leap lunar birth without throwing and reports a zero-padded solar date", async () => {
    const result = await new ZiweiCalculator().calculate({
      system: "ziwei",
      birth: { birthDate: "1990-05-10", birthTime: "10:00", gender: "M", calendar: "lunar" },
    });

    expect(result.display.input).toMatchObject({
      calendar: "lunar",
      sourceCalendar: "lunar",
      sourceCalendarDate: "1990-05-10",
      chartSolarDate: "1990-06-02",
    });
    expect(result.palaces).toHaveLength(12);
  });

  it("resolves a leap-month lunar birth without throwing and reports a zero-padded solar date", async () => {
    const result = await new ZiweiCalculator().calculate({
      system: "ziwei",
      birth: {
        birthDate: "2023-02-15", birthTime: "08:30", gender: "F",
        calendar: "lunar", isLeapMonth: true,
      },
    });

    expect(result.display.input).toMatchObject({
      calendar: "lunar",
      sourceCalendar: "lunar",
      sourceCalendarDate: "2023-02-15",
      chartSolarDate: "2023-04-05",
    });
    expect(result.palaces).toHaveLength(12);
  });
});

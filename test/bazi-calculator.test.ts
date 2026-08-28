import { describe, expect, it } from "vitest";

import { BaziCalculator } from "../src/calculators/bazi-calculator.js";

describe("BaziCalculator", () => {
  it("preserves the upstream chart under the default civil basis", async () => {
    const result = await new BaziCalculator().calculate({
      system: "bazi",
      birth: { birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender: "M" },
    });

    expect(result.rawProfile).toMatchObject({
      input: { timeAudit: { timeBasis: "civil", correctedLocalDateTime: "2000-08-01T16:54:00" } },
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
        longitude: 105.8342, timeBasis: "apparent-solar", dayBoundaryConvention: "zi-hour-start", gender: "F",
      },
    });

    expect(result.rawProfile).toMatchObject({
      input: {
        sourceCalendarDate: "2026-09-25",
        civilGregorianDateTime: "2026-11-03T23:45:00",
        timeAudit: { correctedLocalDateTime: "2026-11-04T00:04:41", crossedCivilDate: true },
        boundarySensitivity: { materialChange: true, effectiveTraditionalDate: "2026-11-04" },
      },
    });
  });
});

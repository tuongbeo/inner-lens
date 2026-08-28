import { describe, expect, it } from "vitest";
import { astro } from "iztro";

import { withIztroDayDivide } from "../src/calculators/iztro-adapter.js";
import { ZiweiCalculator } from "../src/calculators/ziwei-calculator.js";

describe("ZiweiCalculator", () => {
  it("matches the Tianji regression chart for 1991-09-01 at 21:00", async () => {
    const result = await new ZiweiCalculator().calculate({
      system: "ziwei",
      birth: { birthDate: "1991-09-01", birthTime: "21:00", timezone: "Asia/Ho_Chi_Minh", gender: "M" },
    });

    expect(result.rawProfile).toMatchObject({
      input: {
        localDate: "1991-09-01",
        calendar: "gregorian",
        sourceCalendarDate: "1991-09-01",
        sourceCalendar: "gregorian",
        timeIndex: 11,
      },
      identity: {
        soulPalaceBranch: "酉", bodyPalaceBranch: "未",
        soulMainStar: "文曲", bodyMainStar: "天相", fiveElementsClass: "火六局",
      },
    });
    expect((result.rawProfile.palaces as unknown[])).toHaveLength(12);
    expect((result.rawProfile.yearlyMutagens as unknown[])).toHaveLength(4);
  });

  it("uses the traditional hour boundaries", async () => {
    const calculator = new ZiweiCalculator();
    const midnight = await calculator.calculate({
      system: "ziwei", birth: { birthDate: "1991-09-01", birthTime: "23:00", timezone: "Asia/Ho_Chi_Minh", gender: "M" },
    });
    const evening = await calculator.calculate({
      system: "ziwei", birth: { birthDate: "1991-09-01", birthTime: "21:00", timezone: "Asia/Ho_Chi_Minh", gender: "M" },
    });

    expect(midnight.rawProfile).toMatchObject({ input: { timeIndex: 12 } });
    expect(evening.rawProfile).toMatchObject({ input: { timeIndex: 11 } });
  });

  it("preserves late Zi as iztro index 12", async () => {
    const result = await new ZiweiCalculator().calculate({
      system: "ziwei",
      birth: {
        birthDate: "1991-09-01", birthTime: "23:45", timezone: "Asia/Ho_Chi_Minh",
        timeBasis: "civil", dayBoundaryConvention: "zi-hour-start", gender: "M",
      },
    });

    expect(result.rawProfile).toMatchObject({
      input: {
        timeIndex: 12,
        dayBoundaryConvention: "zi-hour-start",
        boundarySensitivity: { changedFields: ["zi-day-convention"] },
      },
    });
  });

  it("normalizes a 23:45 apparent-solar rollover before choosing the chart date", async () => {
    const result = await new ZiweiCalculator().calculate({
      system: "ziwei",
      birth: {
        birthDate: "2026-11-03", birthTime: "23:45", timezone: "Asia/Ho_Chi_Minh", longitude: 105.8342,
        timeBasis: "apparent-solar", dayBoundaryConvention: "civil-midnight", gender: "F",
      },
    });

    expect(result.rawProfile).toMatchObject({
      input: {
        chartSolarDate: "2026-11-04",
        timeIndex: 0,
        timeAudit: { correctedLocalDateTime: "2026-11-04T00:04:41" },
      },
      dates: { solar: "2026-11-04" },
    });
  });

  it("restores iztro global dayDivide after every calculation", async () => {
    const before = astro.getConfig().dayDivide;
    await new ZiweiCalculator().calculate({
      system: "ziwei",
      birth: {
        birthDate: "1991-09-01", birthTime: "23:45", timezone: "Asia/Ho_Chi_Minh",
        timeBasis: "civil", dayBoundaryConvention: "civil-midnight", gender: "M",
      },
    });

    expect(astro.getConfig().dayDivide).toBe(before);
  });

  it("restores iztro global dayDivide when chart construction fails", () => {
    const before = astro.getConfig().dayDivide;
    const requested = before === "current" ? "forward" : "current";

    expect(() => withIztroDayDivide(requested, () => {
      throw new Error("synthetic iztro failure");
    })).toThrow("synthetic iztro failure");

    expect(astro.getConfig().dayDivide).toBe(before);
  });

  it("rejects thenable callbacks and restores iztro global dayDivide", () => {
    const before = astro.getConfig().dayDivide;
    const requested = before === "current" ? "forward" : "current";
    const thenableCallback = (() => Promise.resolve("not a chart")) as unknown as () => string;

    expect(() => withIztroDayDivide(requested, thenableCallback))
      .toThrow("withIztroDayDivide callback must return synchronously.");

    expect(astro.getConfig().dayDivide).toBe(before);
  });
});

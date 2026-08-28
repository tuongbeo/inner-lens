import { describe, expect, it } from "vitest";

import { ZiweiCalculator } from "../src/calculators/ziwei-calculator.js";

describe("ZiweiCalculator", () => {
  it("matches the Tianji regression chart for 1991-09-01 at 21:00", async () => {
    const result = await new ZiweiCalculator().calculate({
      system: "ziwei",
      birth: { birthDate: "1991-09-01", birthTime: "21:00", timezone: "Asia/Ho_Chi_Minh", gender: "M" },
    });

    expect(result.rawProfile).toMatchObject({
      input: { timeIndex: 11 },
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

    expect(midnight.rawProfile).toMatchObject({ input: { timeIndex: 0 } });
    expect(evening.rawProfile).toMatchObject({ input: { timeIndex: 11 } });
  });
});

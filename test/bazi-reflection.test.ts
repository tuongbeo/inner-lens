import { describe, expect, it } from "vitest";

import { BaziCalculator } from "../src/calculators/bazi-calculator.js";
import { getCompatibilityContext, getLifeCycleContext } from "../src/core/bazi-reflection.js";

describe("Bazi reflection context", () => {
  it("finds the active decade for a requested year", async () => {
    const profile = await new BaziCalculator().calculate({
      system: "bazi", birth: { birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Ho_Chi_Minh", gender: "M" },
    });
    const context = getLifeCycleContext(profile.rawProfile, 2026);

    expect(context.annualPillar).toBe("丙午");
    expect(context.activeDecade).not.toBeNull();
  });

  it("returns branch structure without a compatibility score", async () => {
    const calculator = new BaziCalculator();
    const first = await calculator.calculate({
      system: "bazi", birth: { birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Ho_Chi_Minh", gender: "M" },
    });
    const second = await calculator.calculate({
      system: "bazi", birth: { birthDate: "1991-09-01", birthTime: "21:00", timezone: "Asia/Ho_Chi_Minh", gender: "F" },
    });
    const context = getCompatibilityContext(first.rawProfile, second.rawProfile);

    expect(context).toMatchObject({ dayPillars: ["辛卯", expect.any(String)] });
    expect(context).not.toHaveProperty("score");
  });
});

import { describe, expect, it } from "vitest";

import { BaziCalculator } from "../src/calculators/bazi-calculator.js";

describe("BaziCalculator", () => {
  it("matches the upstream raw-time four-pillar regression case", async () => {
    const result = await new BaziCalculator().calculate({
      system: "bazi",
      birth: { birthDate: "2000-08-01", birthTime: "16:54", gender: "M" },
    });

    expect(result.display).toMatchObject({
      nonCanonical: true,
      fourPillars: { year: "庚辰", month: "癸未", day: "辛卯" },
    });
    expect(result).not.toHaveProperty("rawProfile");
    expect(result).toMatchObject({ schemaVersion: "omds.bazi-profile.v1" });
    expect(result.assumptions).toContain("True solar time was not applied because longitude and standardLongitude were not supplied.");
  });

  it("changes only the calculation time when true-solar correction is supplied", async () => {
    const result = await new BaziCalculator().calculate({
      system: "bazi",
      birth: {
        birthDate: "2000-08-01", birthTime: "16:54", gender: "M",
        longitude: 104.0668, standardLongitude: 120,
      },
    });

    expect(result.display).toMatchObject({ input: { correctedDateTime: "2000-08-01 15:50" } });
  });
});

import { describe, expect, it, vi } from "vitest";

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

  it("returns deeply equal complete results under different system years", async () => {
    const input = {
      system: "bazi" as const,
      birth: { birthDate: "2000-08-01", birthTime: "16:54", gender: "M" as const },
    };
    const calculator = new BaziCalculator();

    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date("2024-01-01T00:00:00.000Z"));
      const first = await calculator.calculate(input);
      vi.setSystemTime(new Date("2044-12-31T23:59:59.999Z"));
      const second = await calculator.calculate(input);

      expect(second).toEqual(first);
      expect(first.display).not.toHaveProperty("lifeCycles.currentYear");
    } finally {
      vi.useRealTimers();
    }
  });
});

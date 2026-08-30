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
          soulMainStar: "文曲", bodyMainStar: "天相", fiveElementsClass: "火六局",
        },
      },
    });
    expect(result).not.toHaveProperty("rawProfile");
    expect(result.palaces).toHaveLength(12);
    expect(result.palaces.flatMap(({ stars }) => stars).filter(({ transformationId }) =>
      transformationId !== null)).toHaveLength(4);
  });

  it("uses the traditional hour boundaries", async () => {
    const calculator = new ZiweiCalculator();
    const midnight = await calculator.calculate({
      system: "ziwei", birth: { birthDate: "1991-09-01", birthTime: "23:00", gender: "M" },
    });
    const evening = await calculator.calculate({
      system: "ziwei", birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
    });

    expect(midnight.display).toMatchObject({ input: { timeIndex: 0 } });
    expect(evening.display).toMatchObject({ input: { timeIndex: 11 } });
  });
});

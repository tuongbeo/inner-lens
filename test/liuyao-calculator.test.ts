import { describe, expect, it } from "vitest";

import { LiuyaoCalculator } from "../src/calculators/liuyao-calculator.js";

describe("LiuyaoCalculator", () => {
  it("maps six stable yang lines to King Wen hexagram 1", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7] },
    });
    expect(result.rawProfile.primary).toMatchObject({ kingWenNumber: 1, name: "The Creative", binary: "111111" });
    expect(result.rawProfile.changed).toBeNull();
  });

  it("changes old yin and old yang while retaining bottom-to-top positions", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [6, 7, 8, 9, 8, 7], question: "What should I reflect on?" },
    });
    expect(result.rawProfile.changingLines).toEqual([1, 4]);
    expect(result.rawProfile.primary).toMatchObject({ binary: "010101" });
    expect(result.rawProfile.changed).toMatchObject({ binary: "110001" });
  });

  it("uses the canonical upper/lower trigram lookup", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 8, 8, 8, 7, 8] },
    });
    expect(result.rawProfile.primary).toMatchObject({
      kingWenNumber: 3,
      name: "Difficulty at the Beginning",
      lowerTrigram: { name: "Zhen" },
      upperTrigram: { name: "Kan" },
    });
  });
});

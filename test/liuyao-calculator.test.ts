import { describe, expect, it } from "vitest";

import { LiuyaoCalculator } from "../src/calculators/liuyao-calculator.js";
import { castLiuyaoWithRandom } from "../src/tools/liuyao.js";

describe("LiuyaoCalculator", () => {
  it("maps six stable yang lines to King Wen hexagram 1", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "What should I reflect on?" },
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
      system: "liuyao", liuyao: { lines: [7, 8, 8, 8, 7, 8], question: "What should I reflect on?" },
    });
    expect(result.rawProfile.primary).toMatchObject({
      kingWenNumber: 3,
      name: "Difficulty at the Beginning",
      lowerTrigram: { name: "Zhen" },
      upperTrigram: { name: "Kan" },
    });
  });
});

describe("castLiuyao", () => {
  it("casts three virtual coins for each line and records the method", async () => {
    let calls = 0;
    const result = await castLiuyaoWithRandom({
      question: "How should I approach this meeting?",
      subjectName: "Nguyen Van A",
      confirmedQuestion: true,
    }, {
      getRandomValues(array) {
        array.set(calls++ % 2 === 0 ? [0, 0, 0] : [1, 1, 1]);
        return array;
      },
    });
    expect(calls).toBe(6);
    expect(result.structuredContent).toMatchObject({
      castingMethod: "three-coins:web-crypto",
      rawProfile: { changingLines: [1, 2, 3, 4, 5, 6] },
      interpretationPolicy: { subject: "Nguyen Van A", contextScope: "current-conversation-only" },
    });
  });
});

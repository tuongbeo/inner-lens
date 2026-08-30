import { describe, expect, it } from "vitest";

import { LiuyaoCalculator } from "../src/calculators/liuyao-calculator.js";
import { castLiuyaoWithRandom } from "../src/tools/liuyao.js";

describe("LiuyaoCalculator", () => {
  it("maps six stable yang lines to King Wen hexagram 1", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7] },
    });
    expect(result.display.primary).toMatchObject({
      kingWenNumber: 1,
      binary: "111111",
      name: "The Creative",
    });
    expect(result.display.changed).toBeNull();
    expect(result).toMatchObject({
      primary: {
        id: "liuyao.hexagram.01",
        palaceId: "liuyao.palace.qian",
        worldLine: 6,
        responseLine: 3,
      },
      changed: null,
      ganzhi: null,
    });
    expect(result.lines).toHaveLength(6);
    expect(result.lines.every((line) => line.spiritId === null)).toBe(true);
  });

  it("changes old yin and old yang while retaining bottom-to-top positions", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [6, 7, 8, 9, 8, 7], question: "What should I reflect on?" },
    });
    expect(result.display.lines.filter((line) => line.changing).map((line) => line.position)).toEqual([1, 4]);
    expect(result.display.primary).toMatchObject({ binary: "010101" });
    expect(result.display.changed).toMatchObject({ binary: "110001" });
    expect(result.context).toEqual({ question: "What should I reflect on?" });
  });

  it("uses the canonical upper/lower trigram lookup", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 8, 8, 8, 7, 8] },
    });
    expect(result.display.primary).toMatchObject({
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
    const result = await castLiuyaoWithRandom({ question: "How should I approach this meeting?" }, {
      getRandomValues(array) {
        array.set(calls++ % 2 === 0 ? [0, 0, 0] : [1, 1, 1]);
        return array;
      },
    });
    expect(calls).toBe(6);
    expect(result.structuredContent).toMatchObject({
      metadata: { castingMethod: "three-coins:web-crypto" },
      display: {
        lines: [
          { position: 1, changing: true },
          { position: 2, changing: true },
          { position: 3, changing: true },
          { position: 4, changing: true },
          { position: 5, changing: true },
          { position: 6, changing: true },
        ],
      },
    });
    expect(result.structuredContent).not.toHaveProperty("castingMethod");
    expect(result.structuredContent).not.toHaveProperty("rawProfile");
  });
});

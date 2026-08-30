import { describe, expect, it } from "vitest";

import { LiuyaoCalculator } from "../src/calculators/liuyao-calculator.js";
import { castLiuyaoWithRandom } from "../src/tools/liuyao.js";

describe("LiuyaoCalculator", () => {
  it("maps six stable yang lines to King Wen hexagram 1", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7] },
    });
    expect(result.primary).toMatchObject({
      id: "liuyao.hexagram.01",
      kingWenNumber: 1,
      binary: "111111",
      palaceId: "liuyao.palace.qian",
      palaceElementId: "common.element.metal",
      generationId: "liuyao.generation.pure",
      worldLine: 6,
      responseLine: 3,
    });
    expect(result.display).toMatchObject({ primary: { name: "The Creative" } });
    expect(result.changed).toBeNull();
  });

  it("changes old yin and old yang while retaining bottom-to-top positions", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [6, 7, 8, 9, 8, 7], question: "What should I reflect on?" },
    });
    expect(result.lines.filter((line) => line.changing).map((line) => line.position)).toEqual([1, 4]);
    expect(result.primary).toMatchObject({ binary: "010101" });
    expect(result.changed).toMatchObject({ binary: "110001" });
    expect(result.context).toEqual({ question: "What should I reflect on?" });
  });

  it("uses the canonical upper/lower trigram lookup", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 8, 8, 8, 7, 8] },
    });
    expect(result.primary).toMatchObject({
      kingWenNumber: 3,
      lowerTrigramId: "liuyao.trigram.zhen",
      upperTrigramId: "liuyao.trigram.kan",
    });
    expect(result.display).toMatchObject({
      primary: {
        name: "Difficulty at the Beginning",
        lowerTrigram: { name: "Zhen" },
        upperTrigram: { name: "Kan" },
      },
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
      castingMethod: "three-coins:web-crypto",
      lines: [
        { position: 1, changing: true },
        { position: 2, changing: true },
        { position: 3, changing: true },
        { position: 4, changing: true },
        { position: 5, changing: true },
        { position: 6, changing: true },
      ],
    });
    expect(result.structuredContent).not.toHaveProperty("rawProfile");
  });
});

import { describe, expect, it } from "vitest";

import { calculateLiuyao, castLiuyaoWithRandom } from "../../src/tools/liuyao.js";

describe("Liuyao contract", () => {
  it("returns a versioned canonical fact envelope", async () => {
    const response = await calculateLiuyao({
      lines: [7, 7, 7, 7, 7, 7],
      castAt: "2026-08-30T14:30:00+07:00",
      timezone: "Asia/Ho_Chi_Minh",
    });
    expect(response.structuredContent).toMatchObject({
      system: "liuyao",
      schemaVersion: "omds.liuyao-reading.v1",
      schoolProfileId: "liuyao.school.jingfang-zengshan.v1",
      lineOrder: "bottom-to-top",
    });
    expect(response.structuredContent).not.toHaveProperty("rawProfile");
  });

  it("echoes the optional question as request context only", async () => {
    const response = await calculateLiuyao({
      lines: [7, 7, 7, 7, 7, 7],
      question: "What should I reflect on?",
    });

    expect(response.structuredContent).toMatchObject({
      context: { question: "What should I reflect on?" },
    });
    expect(response.structuredContent).not.toHaveProperty("question");
  });

  it.each([
    {
      name: "a casting instant without a timezone",
      input: { lines: [7, 7, 7, 7, 7, 7], castAt: "2026-08-30T14:30:00+07:00" },
    },
    {
      name: "a timezone without a casting instant",
      input: { lines: [7, 7, 7, 7, 7, 7], timezone: "Asia/Ho_Chi_Minh" },
    },
    {
      name: "an offset-free casting instant",
      input: {
        lines: [7, 7, 7, 7, 7, 7],
        castAt: "2026-08-30T14:30:00",
        timezone: "Asia/Ho_Chi_Minh",
      },
    },
  ])("rejects $name", async ({ input }) => {
    const response = await calculateLiuyao(input);

    expect(response).toMatchObject({ isError: true });
    expect(response).not.toHaveProperty("structuredContent");
  });

  it("preserves explicit casting time through randomized casting", async () => {
    const response = await castLiuyaoWithRandom({
      question: "What should I reflect on?",
      castAt: "2026-08-30T14:30:00+07:00",
      timezone: "Asia/Ho_Chi_Minh",
    }, {
      getRandomValues(array) {
        array.fill(0);
        return array;
      },
    });

    expect(response.structuredContent).toMatchObject({
      context: {
        question: "What should I reflect on?",
        castAt: "2026-08-30T14:30:00+07:00",
        timezone: "Asia/Ho_Chi_Minh",
      },
    });
  });

  it("validates casting context before consuming randomness", async () => {
    let calls = 0;
    const response = await castLiuyaoWithRandom({
      question: "What should I reflect on?",
      timezone: "Asia/Ho_Chi_Minh",
    }, {
      getRandomValues(array) {
        calls += 1;
        return array;
      },
    });

    expect(calls).toBe(0);
    expect(response).toMatchObject({ isError: true });
    expect(response).not.toHaveProperty("structuredContent");
  });
});

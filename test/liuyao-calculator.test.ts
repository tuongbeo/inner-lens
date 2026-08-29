import { describe, expect, it } from "vitest";

import { LiuyaoCalculator } from "../src/calculators/liuyao-calculator.js";
import { calculateLiuyao, castLiuyaoWithRandom } from "../src/tools/liuyao.js";
import { encodeConfirmationToken, type CastingConfirmationPayload } from "../src/time/confirmation-token.js";

function castingToken(overrides: Partial<CastingConfirmationPayload> = {}): string {
  const payload: CastingConfirmationPayload = {
    kind: "casting", castAtLocal: "2026-08-28T22:15:00", timezone: "Asia/Ho_Chi_Minh",
    longitude: undefined, timeBasis: "civil", dayBoundaryConvention: "civil-midnight",
    repeatedTimeDisambiguation: undefined, ...overrides,
  };
  return encodeConfirmationToken(payload, Date.now());
}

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

  it("keeps a manual cast structural-only when no casting time is supplied", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "What should I reflect on?" },
    });
    expect(result.rawProfile.castingTime).toBeNull();
    expect(result.assumptions).toContain("No casting time was supplied; calendrical Liuyao features are not calculated.");
  });

  it("returns an apparent-solar audit without changing supplied lines", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: {
        lines: [6, 7, 8, 9, 8, 7], question: "How should I approach this decision?",
        castingTime: {
          localDateTime: "2026-11-03T23:45:00", timezone: "Asia/Ho_Chi_Minh", longitude: 105.8342,
          timeBasis: "apparent-solar", dayBoundaryConvention: "zi-hour-start",
        },
      },
    });
    expect(result.rawProfile).toMatchObject({
      lines: [{ value: 6 }, { value: 7 }, { value: 8 }, { value: 9 }, { value: 8 }, { value: 7 }],
      castingTime: {
        timeAudit: { correctedLocalDateTime: "2026-11-04T00:04:41" },
        boundarySensitivity: { materialChange: true, effectiveTraditionalDate: "2026-11-04" },
        calendricalFeaturesApplied: false,
      },
    });
    expect(result.assumptions).toContain("Casting time is normalized for audit only; Na Jia and calendrical Liuyao features are not calculated.");
  });
});

describe("castLiuyao", () => {
  it("rejects a missing confirmationToken before consuming randomness", async () => {
    let calls = 0;
    const result = await castLiuyaoWithRandom({
      question: "How should I approach this meeting?", castAtLocal: "2026-08-28T22:15:00",
      timezone: "Asia/Ho_Chi_Minh", confirmedQuestion: true, confirmationToken: "",
    } as unknown as Parameters<typeof castLiuyaoWithRandom>[0], {
      getRandomValues(array) { calls += 1; return array; },
    });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("Confirmation invalid");
    expect(calls).toBe(0);
  });

  it("rejects a confirmationToken whose fields no longer match the current call", async () => {
    const token = castingToken();
    const result = await castLiuyaoWithRandom({
      question: "How should I approach this meeting?", castAtLocal: "2026-08-28T23:00:00",
      timezone: "Asia/Ho_Chi_Minh", confirmedQuestion: true, confirmationToken: token,
    }, { getRandomValues(array) { return array; } });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("mismatched:castAtLocal");
  });

  it("casts three virtual coins for each line and records the method", async () => {
    let calls = 0;
    const token = castingToken({
      longitude: 106.6297, timeBasis: "apparent-solar", dayBoundaryConvention: "civil-midnight",
    });
    const result = await castLiuyaoWithRandom({
      question: "How should I approach this meeting?",
      subjectName: "Nguyen Van A",
      castAtLocal: "2026-08-28T22:15:00",
      timezone: "Asia/Ho_Chi_Minh",
      longitude: 106.6297,
      timeBasis: "apparent-solar",
      dayBoundaryConvention: "civil-midnight",
      confirmedQuestion: true,
      confirmationToken: token,
    }, {
      getRandomValues(array) {
        array.set(calls++ % 2 === 0 ? [0, 0, 0] : [1, 1, 1]);
        return array;
      },
    });
    expect(calls).toBe(6);
    expect(result.structuredContent).toMatchObject({
      castingMethod: "three-coins:web-crypto",
      rawProfile: { changingLines: [1, 2, 3, 4, 5, 6], castingTime: { calendricalFeaturesApplied: false } },
      interpretationPolicy: { subject: "Nguyen Van A", contextScope: "current-conversation-only" },
    });
  });

  it("rejects a partial manual casting-time selection", async () => {
    const result = await calculateLiuyao({
      lines: [7, 7, 7, 7, 7, 7], question: "What should I reflect on?",
      castAtLocal: "2026-08-28T22:15:00", confirmedQuestion: true,
    });
    expect(result).toMatchObject({ isError: true });
    expect(result.content[0].text).toContain("castAtLocal and timezone");
  });

  it("rejects a solar manual casting-time selection without longitude", async () => {
    const result = await calculateLiuyao({
      lines: [7, 7, 7, 7, 7, 7], question: "What should I reflect on?",
      castAtLocal: "2026-08-28T22:15:00", timezone: "Asia/Ho_Chi_Minh", timeBasis: "apparent-solar",
      confirmedQuestion: true,
    });
    expect(result).toMatchObject({ isError: true });
    expect(result.content[0].text).toContain("longitude is required for apparent-solar");
  });
});

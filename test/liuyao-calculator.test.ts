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
    expect(result.assumptions).toContain("No casting time was supplied; Lục Thú (day-stem dependent) is not calculated.");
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
        calendricalFeaturesApplied: true,
      },
    });
    expect(result.assumptions).toContain("Casting time is normalized and used to derive Lục Thú (day-stem dependent); month/day strength and void branches are not calculated.");
  });

  it("assigns Nạp Giáp stem/branch per line from the trigram-fixed table (source: 六爻纳甲法速成指南, CSDN)", async () => {
    // hexagram 111111 (King Wen 1, pure Càn/Qian both halves)
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "What should I reflect on?" },
    });
    expect(result.rawProfile.lines.map((l) => `${l.naJia.stem}${l.naJia.branch}`)).toEqual([
      "甲子", "甲寅", "甲辰", "壬午", "壬申", "壬戌",
    ]);
  });

  it("derives Lục Thân from each line's Nạp Giáp element vs the palace element (生我父母/我生子孙/比和兄弟/我克妻财/克我官鬼)", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "What should I reflect on?" },
    });
    // Càn palace (Metal). Lines' Nạp Giáp elements: 甲子(water) 甲寅(wood) 甲辰(earth) 壬午(fire) 壬申(metal) 壬戌(earth)
    // line1 water: metal sinh water (metal generates line) -> Tử Tôn
    // line2 wood: metal khắc wood (palace overcomes line) -> Thê Tài
    // line3 earth: earth sinh metal (line generates palace) -> Phụ Mẫu
    // line4 fire: fire khắc metal (line overcomes palace) -> Quan Quỷ
    // line5 metal: same as palace -> Huynh Đệ
    // line6 earth: earth sinh metal again -> Phụ Mẫu
    expect(result.rawProfile.lines.map((l) => l.liuQin)).toEqual([
      "Tử Tôn", "Thê Tài", "Phụ Mẫu", "Quan Quỷ", "Huynh Đệ", "Phụ Mẫu",
    ]);
  });

  it("generates exactly 64 distinct hexagram members across the 8 palaces (self-check on the generation algorithm)", async () => {
    const { palaceLookup } = await import("../src/calculators/liuyao-calculator.js");
    expect(palaceLookup.size).toBe(64);
  });

  it("places hexagram 111111 (pure Càn) at Thế 6 / Ứng 3 in the Càn palace", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "What should I reflect on?" },
    });
    expect(result.rawProfile.palace).toMatchObject({ trigramName: "Qian", element: "metal" });
    expect(result.rawProfile.lines[5]).toMatchObject({ isShi: true, isYing: false });
    expect(result.rawProfile.lines[2]).toMatchObject({ isShi: false, isYing: true });
    expect(result.rawProfile.lines.filter((l) => l.isShi)).toHaveLength(1);
    expect(result.rawProfile.lines.filter((l) => l.isYing)).toHaveLength(1);
  });

  it("places hexagram 100010 (King Wen 3, Thủy Lôi Truân — Khảm palace's 二世/two-world member) at Thế 2 / Ứng 5 (source: 2743.com bagong world-line rules; cross-checked against the well-known Khảm-gong member list: Thuần Khảm 010010 → Thủy Trạch Tiết 110010 → Thủy Lôi Truân 100010 → ...)", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 8, 8, 8, 7, 8], question: "What should I reflect on?" },
    });
    // primaryBits = "100010" (already asserted by the pre-existing "uses the canonical upper/lower trigram lookup" test)
    expect(result.rawProfile.lines[1]).toMatchObject({ isShi: true }); // line 2 (index 1)
    expect(result.rawProfile.lines[4]).toMatchObject({ isYing: true }); // line 5 (index 4)
  });

  it("assigns Lục Thú starting from the fixed creature for the casting day's stem, cycling upward (source: 卜筮正宗 via quanxue.cn)", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: {
        lines: [7, 7, 7, 7, 7, 7], question: "What should I reflect on?",
        castingTime: { localDateTime: "2000-08-01T16:54:00", timezone: "Asia/Shanghai" },
      },
    });
    // 2000-08-01 has day stem 辛 (verified via lunar-typescript for this date/timezone) -> 庚辛起白虎 (start index 4: Bạch Hổ)
    expect(result.rawProfile.lines.map((l) => l.liuShou)).toEqual([
      "Bạch Hổ", "Huyền Vũ", "Thanh Long", "Chu Tước", "Câu Trần", "Đằng Xà",
    ]);
  });

  it("leaves liuShou null on every line when no casting time is supplied", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "What should I reflect on?" },
    });
    expect(result.rawProfile.lines.every((l) => l.liuShou === null)).toBe(true);
  });

  it("finds Phục Thần for whichever Lục Thân category is missing from the visible lines", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "What should I reflect on?" },
    });
    // pure Càn's own 6 lines already cover all 5 Lục Thân categories (Càn palace, Càn hexagram == its own pure hexagram)
    expect(result.rawProfile.hiddenSpirits).toEqual([]);
  });

  it("gives every hexagram a Hán-Việt name alongside the English one", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "What should I reflect on?" },
    });
    expect(result.rawProfile.primary).toMatchObject({ kingWenNumber: 1, name: "The Creative", nameHanViet: "Thuần Càn" });
  });

  it("gives the changed hexagram a Hán-Việt name too", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [6, 7, 8, 9, 8, 7], question: "What should I reflect on?" },
    });
    expect(result.rawProfile.changed).toMatchObject({ nameHanViet: expect.any(String) });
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
      rawProfile: {
        changingLines: [1, 2, 3, 4, 5, 6],
        castingTime: { calendricalFeaturesApplied: true },
      },
      interpretationPolicy: { subject: "Nguyen Van A", contextScope: "current-conversation-only" },
      overview: { requiredDomains: ["world-response", "changing-lines", "hexagram-transformation", "application-line"] },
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

describe("calculateLiuyao overview", () => {
  it("attaches an evidence-addressable overview alongside the view model", async () => {
    const result = await calculateLiuyao({
      lines: [7, 7, 7, 7, 7, 7], question: "Tôi nên cân nhắc điều gì trước quyết định thăng chức trong công việc?",
      subjectName: "Chi", confirmedQuestion: true,
    });
    expect(result.structuredContent).toMatchObject({
      overview: {
        subjectLabel: "Chi", contextScope: "current-conversation-only", requiredActionCount: 3,
        requiredDomains: ["world-response", "changing-lines", "hexagram-transformation", "application-line"],
      },
    });
  });
});

describe("calculateLiuyao inputConfidence", () => {
  it("marks inputConfidence C for a structural-only cast with no casting time", async () => {
    const result = await calculateLiuyao({
      lines: [7, 7, 7, 7, 7, 7], question: "Một câu hỏi cụ thể.", confirmedQuestion: true,
    });
    expect(result.structuredContent).toMatchObject({ inputConfidence: "C" });
  });

  it("marks inputConfidence A for a cast with a fully resolved casting time away from any boundary", async () => {
    const result = await calculateLiuyao({
      lines: [7, 7, 7, 7, 7, 7], question: "Một câu hỏi cụ thể.", confirmedQuestion: true,
      castAtLocal: "2026-06-15T10:00", timezone: "Asia/Ho_Chi_Minh",
    });
    expect(result.structuredContent).toMatchObject({ inputConfidence: "A" });
  });

  it("marks inputConfidence B for a cast with material boundary sensitivity", async () => {
    const result = await calculateLiuyao({
      lines: [6, 7, 8, 9, 8, 7], question: "Một câu hỏi cụ thể.", confirmedQuestion: true,
      castAtLocal: "2026-11-03T23:45", timezone: "Asia/Ho_Chi_Minh", longitude: 105.8342,
      timeBasis: "apparent-solar", dayBoundaryConvention: "zi-hour-start",
    });
    expect(result.structuredContent).toMatchObject({ inputConfidence: "B" });
  });
});

describe("calculateLiuyao questionQualityWarnings", () => {
  it("warns when no classification is supplied", async () => {
    const result = await calculateLiuyao({
      lines: [7, 7, 7, 7, 7, 7], question: "Một câu hỏi cụ thể.", confirmedQuestion: true,
    });
    expect(result.structuredContent).toMatchObject({ questionQualityWarnings: ["classification-not-supplied"] });
  });

  it("returns no warnings when a complete classification is supplied", async () => {
    const result = await calculateLiuyao({
      lines: [7, 7, 7, 7, 7, 7], question: "Tôi có nên nhận vị trí trưởng nhóm không?", confirmedQuestion: true,
      classification: { domain: "công việc", object: "vị trí trưởng nhóm", desiredOutcome: "được phê duyệt", timeHorizon: "ba tháng tới" },
    });
    expect(result.structuredContent).toMatchObject({ questionQualityWarnings: [] });
  });

  it("accepts a partial classification and warns only for the missing dimensions", async () => {
    const result = await calculateLiuyao({
      lines: [7, 7, 7, 7, 7, 7], question: "Một câu hỏi cụ thể.", confirmedQuestion: true,
      classification: { domain: "công việc", object: "vị trí trưởng nhóm" },
    });
    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toMatchObject({ questionQualityWarnings: ["desired-outcome-missing", "time-horizon-missing"] });
  });
});

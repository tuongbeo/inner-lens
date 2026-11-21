import { describe, expect, it } from "vitest";

import { measureIndependence } from "../../scripts/measure-source-independence.js";

const ROOT = process.cwd();

// 滴天髓 thiên 38 (ditiansui/844389/滴天髓_38.txt)
const DITIANSUI_QUOTE = "若財太洩，比肩透露，及身旺無財者，必非夫婦全美";
// 淵海子平 line 746, as pinned (simplified characters)
const YUANHAI_SIMPLIFIED = "男命见劫财多剋妻，女命见伤官多剋夫";
const YUANHAI_TRADITIONAL = "男命見劫財多剋妻，女命見傷官多剋夫";

describe("measureIndependence", () => {
  it("a quote against itself is not independent", () => {
    const result = measureIndependence(
      ROOT,
      { sourceId: "classic.ditiansui", quote: DITIANSUI_QUOTE },
      { sourceId: "classic.ditiansui", quote: DITIANSUI_QUOTE },
    );
    expect(result.longestCommonSubstring).toBe([...DITIANSUI_QUOTE].length);
    expect(result.independent).toBe(false);
  });

  it("a ditiansui quote against an unrelated yuanhai-ziping quote is independent", () => {
    const result = measureIndependence(
      ROOT,
      { sourceId: "classic.ditiansui", quote: DITIANSUI_QUOTE },
      { sourceId: "classic.yuanhai-ziping", quote: YUANHAI_SIMPLIFIED },
    );
    expect(result.longestCommonSubstring).toBeLessThan(8);
    expect(result.independent).toBe(true);
  });

  it("simplified and traditional forms of the same text compare equal", () => {
    const result = measureIndependence(
      ROOT,
      { sourceId: "classic.yuanhai-ziping", quote: YUANHAI_SIMPLIFIED },
      { sourceId: "classic.yuanhai-ziping", quote: YUANHAI_TRADITIONAL },
    );
    expect(result.longestCommonSubstring).toBe([...YUANHAI_TRADITIONAL].length);
    expect(result.independent).toBe(false);
  });

  it("a quote that is not in its source throws", () => {
    expect(() =>
      measureIndependence(
        ROOT,
        { sourceId: "classic.ditiansui", quote: YUANHAI_TRADITIONAL },
        { sourceId: "classic.yuanhai-ziping", quote: YUANHAI_SIMPLIFIED },
      ),
    ).toThrow(/not found/);
  });
});

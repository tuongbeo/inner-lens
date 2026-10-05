import { describe, expect, it } from "vitest";

import { formatLunarDateVi } from "../src/presentation/lunar-date-vi.js";

// Strings are real iztro 2.5.8 `chart.lunarDate` outputs (zh-CN).
// Convention: a leap month is written "tháng <tên> nhuận", e.g. "tháng Hai nhuận".
const cases: Array<[string, string]> = [
  ["一九九〇年腊月十七", "17 tháng Chạp năm 1990"],
  ["一九八九年腊月三十", "30 tháng Chạp năm 1989"],
  ["一九九〇年正月初九", "9 tháng Giêng năm 1990"],
  ["二〇二三年闰二月初一", "1 tháng Hai nhuận năm 2023"],
  ["二〇二三年二月十四", "14 tháng Hai năm 2023"],
  ["二〇二〇年闰四月初十", "10 tháng Tư nhuận năm 2020"],
  ["二〇二〇年闰四月十一", "11 tháng Tư nhuận năm 2020"],
  ["二〇二〇年闰四月二十", "20 tháng Tư nhuận năm 2020"],
  ["二〇二〇年闰四月廿一", "21 tháng Tư nhuận năm 2020"],
  ["二〇二〇年五月三十", "30 tháng Năm năm 2020"],
  ["一九八五年十月初八", "8 tháng Mười năm 1985"],
  ["二〇〇〇年冬月三十", "30 tháng Một năm 2000"],
  ["一九九三年闰三月廿九", "29 tháng Ba nhuận năm 1993"],
  ["一九九三年三月三十", "30 tháng Ba năm 1993"],
  ["二〇〇〇年六月初五", "5 tháng Sáu năm 2000"],
  ["二〇〇一年七月初二", "2 tháng Bảy năm 2001"],
  ["二〇〇一年八月二十一", "21 tháng Tám năm 2001"],
  ["二零零一年九月十九", "19 tháng Chín năm 2001"],
  ["一九九〇年十一月十七", "17 tháng Một năm 1990"],
  ["一九九〇年十二月初三", "3 tháng Chạp năm 1990"],
];

describe("formatLunarDateVi", () => {
  it.each(cases)("%s -> %s", (input, expected) => {
    expect(formatLunarDateVi(input)).toBe(expected);
  });

  it("never emits Han characters", () => {
    for (const [input] of cases) expect(formatLunarDateVi(input)).not.toMatch(/[㐀-鿿]/);
  });

  it.each(["", "garbage", "1990年腊月十七", "一九九〇年腊月", "一九九〇年腊月初十一", "一九九〇年十三月初一", "一九九〇年腊月三十一", "一九九〇年腊月初零", "年腊月十七", "<script>", "一九九〇年腊月十七 extra"])(
    "returns null for unparsable %j", (input) => {
      expect(formatLunarDateVi(input)).toBeNull();
    });

  it("returns null for non-strings without throwing", () => {
    expect(formatLunarDateVi(undefined as unknown as string)).toBeNull();
    expect(formatLunarDateVi(null as unknown as string)).toBeNull();
    expect(formatLunarDateVi(42 as unknown as string)).toBeNull();
  });
});

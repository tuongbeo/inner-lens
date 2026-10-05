import { astro } from "iztro";
import { describe, expect, it } from "vitest";

import { formatChineseDateVi } from "../src/presentation/ganzhi-date-vi.js";

const HAN = /[㐀-鿿]/;

// Strings are real iztro 2.5.8 `chart.chineseDate` outputs (zh-CN): four unlabeled pillars
// in year, month, day, hour order, separated by single spaces.
const cases: Array<[string, string]> = [
  ["庚午 丁丑 辛未 壬辰", "Canh Ngọ, Đinh Sửu, Tân Mùi, Nhâm Thìn"],
  ["己未 丙子 戊午 壬子", "Kỷ Mùi, Bính Tý, Mậu Ngọ, Nhâm Tý"],
  ["己未 丁丑 辛卯 戊子", "Kỷ Mùi, Đinh Sửu, Tân Mão, Mậu Tý"],
  ["庚申 戊子 癸亥 壬子", "Canh Thân, Mậu Tý, Quý Hợi, Nhâm Tý"],
  ["辛未 丙申 甲戌 甲子", "Tân Mùi, Bính Thân, Giáp Tuất, Giáp Tý"],
  ["辛未 丙申 甲戌 乙丑", "Tân Mùi, Bính Thân, Giáp Tuất, Ất Sửu"],
];

describe("formatChineseDateVi", () => {
  it.each(cases)("%s -> %s", (input, expected) => {
    expect(formatChineseDateVi(input)).toBe(expected);
  });

  it("translates real iztro charts across 1900-2099 (year boundaries, rotating hours) without Han", () => {
    const years = Array.from({ length: 67 }, (_, index) => 1900 + index * 3);
    const dates = ["02-04", "12-31"];
    let checked = 0;
    for (const year of years) {
      for (const [dateIndex, md] of dates.entries()) {
        const chart = astro.bySolar(`${year}-${md}`, (year + dateIndex) % 13, "male", true, "zh-CN");
        const out = formatChineseDateVi(chart.chineseDate);
        expect(out, chart.chineseDate).not.toBeNull();
        expect(out).not.toMatch(HAN);
        expect(out).toMatch(/^\S+ \S+, \S+ \S+, \S+ \S+, \S+ \S+$/);
        checked += 1;
      }
    }
    expect(checked).toBe(years.length * dates.length);
  }, 120_000);

  it.each([
    "", "garbage", "庚午", "庚午 丁丑 辛未", "庚午 丁丑 辛未 壬辰 癸巳", "庚午 丁丑 辛未 壬辰 ",
    "庚午 丁丑 辛未 壬辰x", "庚午  丁丑 辛未 壬辰", "庚午,丁丑,辛未,壬辰", "庚庚 丁丑 辛未 壬辰", "庚午 丁丑 辛未 壬壬",
    "子午 丁丑 辛未 壬辰", "Canh Ngọ Đinh Sửu Tân Mùi Nhâm Thìn", "庚午 丁丑 辛未 壬辰 extra", "<script> 丁丑 辛未 壬辰",
    "庚 丁丑 辛未 壬辰", "庚午午 丁丑 辛未 壬辰", "__proto__ 丁丑 辛未 壬辰", "constructor 丁丑 辛未 壬辰",
  ])("returns null for invalid %j", (input) => {
    expect(formatChineseDateVi(input)).toBeNull();
  });

  it("returns null for non-strings without throwing", () => {
    for (const value of [undefined, null, 42, {}, [], ["庚午 丁丑 辛未 壬辰"]]) {
      expect(formatChineseDateVi(value as unknown as string)).toBeNull();
    }
  });
});

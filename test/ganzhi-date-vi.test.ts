import { astro } from "iztro";
import { describe, expect, it } from "vitest";

import { formatChineseDateVi } from "../src/presentation/ganzhi-date-vi.js";

const HAN = /[㐀-鿿]/;

// Strings are real iztro 2.5.8 `chart.chineseDate` outputs (zh-CN): four unlabeled pillars
// in year, month, day, hour order, separated by single spaces.
const cases: Array<[string, string]> = [
  ["庚午 丁丑 辛未 壬辰", "Năm Canh Ngọ · Tháng Đinh Sửu · Ngày Tân Mùi · Giờ Nhâm Thìn"],
  ["己未 丙子 戊午 壬子", "Năm Kỷ Mùi · Tháng Bính Tý · Ngày Mậu Ngọ · Giờ Nhâm Tý"],
  ["己未 丁丑 辛卯 戊子", "Năm Kỷ Mùi · Tháng Đinh Sửu · Ngày Tân Mão · Giờ Mậu Tý"],
  ["庚申 戊子 癸亥 壬子", "Năm Canh Thân · Tháng Mậu Tý · Ngày Quý Hợi · Giờ Nhâm Tý"],
  ["辛未 丙申 甲戌 甲子", "Năm Tân Mùi · Tháng Bính Thân · Ngày Giáp Tuất · Giờ Giáp Tý"],
  ["辛未 丙申 甲戌 乙丑", "Năm Tân Mùi · Tháng Bính Thân · Ngày Giáp Tuất · Giờ Ất Sửu"],
];

describe("formatChineseDateVi", () => {
  it.each(cases)("%s -> %s", (input, expected) => {
    expect(formatChineseDateVi(input)).toBe(expected);
  });

  it("translates real iztro charts across 1900-2099 (year boundaries, rotating hours) without Han", () => {
    let checked = 0;
    for (let year = 1900; year <= 2099; year += 1) {
      for (const [mdIndex, md] of ["01-01", "02-04", "12-31"].entries()) {
        for (const timeIndex of [(year + mdIndex) % 13]) {
          const chart = astro.bySolar(`${year}-${md}`, timeIndex, "male", true, "zh-CN");
          const out = formatChineseDateVi(chart.chineseDate);
          expect(out, chart.chineseDate).not.toBeNull();
          expect(out).not.toMatch(HAN);
          expect(out).toMatch(/^Năm \S+ \S+ · Tháng \S+ \S+ · Ngày \S+ \S+ · Giờ \S+ \S+$/);
          checked += 1;
        }
      }
    }
    expect(checked).toBe(600);
  }, 60_000);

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

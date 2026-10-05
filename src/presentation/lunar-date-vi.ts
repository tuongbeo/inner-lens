/**
 * Pure helper converting iztro's Han lunar-date string (`<year digits>年[闰]<month><day>`,
 * e.g. "一九九〇年腊月十七") into Vietnamese text without Han characters.
 * Convention: a leap month is written "tháng <tên> nhuận" (e.g. "1 tháng Hai nhuận năm 2023").
 */

const YEAR_DIGITS: Record<string, string> = {
  〇: "0", 零: "0", 一: "1", 二: "2", 三: "3", 四: "4", 五: "5", 六: "6", 七: "7", 八: "8", 九: "9",
};

const MONTHS: Record<string, string> = {
  正: "Giêng", 二: "Hai", 三: "Ba", 四: "Tư", 五: "Năm", 六: "Sáu", 七: "Bảy", 八: "Tám", 九: "Chín",
  十: "Mười", 冬: "Một", 十一: "Một", 腊: "Chạp", 臘: "Chạp", 十二: "Chạp",
};

const UNITS: Record<string, number> = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };

function parseDay(text: string): number | null {
  let match = /^初([一二三四五六七八九十])$/.exec(text);
  if (match) return match[1] === "十" ? 10 : UNITS[match[1]];
  match = /^十([一二三四五六七八九])$/.exec(text);
  if (match) return 10 + UNITS[match[1]];
  match = /^(?:二十|廿)([一二三四五六七八九])?$/.exec(text);
  if (match) return match[1] ? 20 + UNITS[match[1]] : 20;
  if (text === "三十") return 30;
  return null;
}

/** Returns e.g. "17 tháng Chạp năm 1990", or null when the input cannot be parsed. Never throws. */
export function formatLunarDateVi(lunar: string): string | null {
  if (typeof lunar !== "string") return null;
  const match = /^([〇零一二三四五六七八九]{4})年(闰?)(正|十一|十二|[二三四五六七八九十冬腊臘])月(.+)$/.exec(lunar.trim());
  if (!match) return null;
  const [, yearHan, leap, monthHan, dayHan] = match;
  const day = parseDay(dayHan);
  const month = MONTHS[monthHan];
  if (day === null || month === undefined) return null;
  const year = Array.from(yearHan, (char) => YEAR_DIGITS[char]).join("");
  return `${day} tháng ${month}${leap ? " nhuận" : ""} năm ${year}`;
}

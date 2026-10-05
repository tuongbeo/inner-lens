import { stemTranslations, branchTranslations } from "./ganzhi-translations.js";

/**
 * Pure helper converting iztro's Han Can Chi date (`chart.chineseDate`, e.g. "庚午 丁丑 辛未 壬辰":
 * four unlabeled stem+branch pillars in year, month, day, hour order, separated by single spaces)
 * into Vietnamese text without Han characters.
 */
const LABELS = ["Năm", "Tháng", "Ngày", "Giờ"] as const;

/** Returns e.g. "Năm Canh Ngọ · Tháng Đinh Sửu · Ngày Tân Mùi · Giờ Nhâm Thìn", or null when unparsable. Never throws. */
export function formatChineseDateVi(chinese: string): string | null {
  if (typeof chinese !== "string") return null;
  const pillars = chinese.split(" ");
  if (pillars.length !== LABELS.length) return null;
  const parts: string[] = [];
  for (const [index, pillar] of pillars.entries()) {
    const chars = [...pillar];
    if (chars.length !== 2) return null;
    const [stem, branch] = chars as [string, string];
    if (!Object.hasOwn(stemTranslations, stem) || !Object.hasOwn(branchTranslations, branch)) return null;
    parts.push(`${LABELS[index]} ${stemTranslations[stem]} ${branchTranslations[branch]}`);
  }
  return parts.join(" · ");
}

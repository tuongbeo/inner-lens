import { stemTranslations, branchTranslations } from "./ganzhi-translations.js";

/**
 * Pure helper converting iztro's Han Can Chi date (`chart.chineseDate`, e.g. "庚午 丁丑 辛未 壬辰":
 * four unlabeled stem+branch pillars in year, month, day, hour order, separated by single spaces)
 * into Vietnamese text without Han characters.
 */
const PILLARS = 4;

/** Returns e.g. "Canh Ngọ, Đinh Sửu, Tân Mùi, Nhâm Thìn" (năm, tháng, ngày, giờ; kept unlabeled so it fits the SVG centre panel), or null when unparsable. Never throws. */
export function formatChineseDateVi(chinese: string): string | null {
  if (typeof chinese !== "string") return null;
  const pillars = chinese.split(" ");
  if (pillars.length !== PILLARS) return null;
  const parts: string[] = [];
  for (const pillar of pillars) {
    const chars = [...pillar];
    if (chars.length !== 2) return null;
    const [stem, branch] = chars as [string, string];
    if (!Object.hasOwn(stemTranslations, stem) || !Object.hasOwn(branchTranslations, branch)) return null;
    parts.push(`${stemTranslations[stem]} ${branchTranslations[branch]}`);
  }
  return parts.join(", ");
}

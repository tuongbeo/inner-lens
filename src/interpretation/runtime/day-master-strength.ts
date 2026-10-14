import type { CanonicalId } from "../../standards/canonical-id.js";

/**
 * Project-defined criterion (option B, spec section 5.2), not a classical quote: the Day Master counts as
 * strong when the month command (the Ten God of the month branch's chief hidden stem) is a support Ten God
 * and at least `minSupporters` other slots hold a support Ten God. Computed only from existing canonical facts.
 */
export const DAY_MASTER_STRENGTH_CRITERION_ID = "bazi.criterion.day-master-strong.v1";

export const DAY_MASTER_SUPPORT_TEN_GODS: readonly CanonicalId[] = [
  "bazi.ten-god.friend",
  "bazi.ten-god.rob-wealth",
  "bazi.ten-god.direct-resource",
  "bazi.ten-god.indirect-resource",
] as CanonicalId[];

export interface DayMasterStrengthResult {
  strong: boolean;
  monthCommand: boolean;
  supporterPaths: string[];
  monthCommandPath?: string;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function isSupport(value: unknown): boolean {
  return typeof value === "string" && (DAY_MASTER_SUPPORT_TEN_GODS as readonly string[]).includes(value);
}

/**
 * Slot alignment (same convention as the attribution matcher): non-day pillars carry the stem Ten God at
 * `tenGodIds[0]` and hidden-stem Ten Gods from `tenGodIds[1]`; the day pillar has no stem Ten God, so
 * `tenGodIds[i]` aligns with `hiddenStemIds[i]`.
 */
export function evaluateDayMasterStrength(canonical: unknown, minSupporters: number): DayMasterStrengthResult {
  if (!Number.isInteger(minSupporters) || minSupporters < 1) {
    throw new RangeError(`minSupporters must be an integer >= 1, got ${String(minSupporters)}.`);
  }
  const notStrong: DayMasterStrengthResult = { strong: false, monthCommand: false, supporterPaths: [] };
  const pillars = asArray(asRecord(canonical)?.pillars);
  const monthIndex = pillars.findIndex((value) => asRecord(value)?.position === "month");
  if (monthIndex < 0) return notStrong;

  const monthCommandPath = `pillars[${monthIndex}].tenGodIds[1]`;
  const monthCommand = isSupport(asArray(asRecord(pillars[monthIndex])?.tenGodIds)[1]);
  if (!monthCommand) return notStrong;

  const supporterPaths: string[] = [];
  pillars.forEach((value, pillarIndex) => {
    const pillar = asRecord(value);
    if (pillar === undefined) return;
    const isDay = pillar.position === "day";
    const tenGodIds = asArray(pillar.tenGodIds);
    const hiddenCount = asArray(pillar.hiddenStemIds).length;
    const hiddenStart = isDay ? 0 : 1;
    if (!isDay && isSupport(tenGodIds[0])) supporterPaths.push(`pillars[${pillarIndex}].tenGodIds[0]`);
    for (let index = hiddenStart; index < hiddenStart + hiddenCount; index += 1) {
      if (pillarIndex === monthIndex && index === 1) continue;
      if (isSupport(tenGodIds[index])) supporterPaths.push(`pillars[${pillarIndex}].tenGodIds[${index}]`);
    }
  });

  if (supporterPaths.length < minSupporters) return { strong: false, monthCommand: true, supporterPaths: [] };
  return { strong: true, monthCommand: true, supporterPaths, monthCommandPath };
}

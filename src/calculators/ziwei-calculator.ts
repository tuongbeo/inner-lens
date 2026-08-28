import { astro } from "iztro";

import type { CalculationRequest, CalculationResult, CalculatorPort } from "../core/contracts.js";

function hourToTimeIndex(hour: number): number {
  if (hour >= 23 || hour < 1) return 0;
  return Math.floor((hour + 1) / 2);
}

function parseDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) throw new Error("birthDate must be a complete ISO date.");
  return { year, month, day };
}

function parseHour(value: string | undefined) {
  if (!value) throw new Error("A birth time is required for a Ziwei profile.");
  const [hour] = value.split(":").map(Number);
  if (hour === undefined || hour < 0 || hour > 23) throw new Error("birthTime must use HH:MM format.");
  return hour;
}

function mapStar(star: any) {
  return {
    name: star.name ?? "",
    type: star.type ?? "",
    scope: star.scope ?? "",
    brightness: star.brightness ?? "",
    mutagen: star.mutagen,
  };
}

function mapPalace(palace: any) {
  return {
    index: palace.index,
    name: palace.name ?? "",
    earthlyBranch: palace.earthlyBranch ?? "",
    heavenlyStem: palace.heavenlyStem ?? "",
    isBodyPalace: palace.isBodyPalace ?? false,
    isSoulPalace: palace.isSoulPalace ?? false,
    majorStars: (palace.majorStars ?? []).map(mapStar),
    minorStars: (palace.minorStars ?? []).map(mapStar),
    adjectiveStars: (palace.adjectiveStars ?? []).map(mapStar),
    changsheng12: palace.changsheng12 ?? "",
    decadal: {
      range: palace.decadal?.range ?? [0, 0],
      heavenlyStem: palace.decadal?.heavenlyStem ?? "",
      earthlyBranch: palace.decadal?.earthlyBranch ?? "",
    },
    ages: palace.ages ?? [],
  };
}

function yearlyMutagens(palaces: any[]) {
  return palaces.flatMap((palace) =>
    [...(palace.majorStars ?? []), ...(palace.minorStars ?? [])]
      .filter((star: any) => star.mutagen && star.scope === "origin")
      .map((star: any) => ({
        star: star.name,
        mutagen: star.mutagen,
        palace: palace.name,
        earthlyBranch: palace.earthlyBranch,
      })),
  );
}

/**
 * Stateless extraction of mcp-tianji's default-school Ziwei calculation at
 * commit 96a427993bdc369a2e54a25832d497181c92450a. Iztro owns the chart
 * computation; this adapter only normalizes its structured output.
 */
export class ZiweiCalculator implements CalculatorPort {
  async calculate(request: CalculationRequest): Promise<CalculationResult> {
    if (request.system !== "ziwei") throw new Error("This calculator only supports Ziwei.");

    const { year, month, day } = parseDate(request.birth.birthDate);
    const hour = parseHour(request.birth.birthTime);
    const gender = request.birth.gender;
    if (!gender) throw new Error("gender (M or F) is required to calculate a Ziwei profile.");

    const date = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const timeIndex = hourToTimeIndex(hour);
    const chart = request.birth.calendar === "lunar"
      ? astro.byLunar(date, timeIndex, gender === "M" ? "male" : "female", request.birth.isLeapMonth ?? false, true)
      : astro.bySolar(date, timeIndex, gender === "M" ? "male" : "female", true);
    const palaces = (chart.palaces ?? []).map(mapPalace);
    const soulPalace = palaces.find((palace) => palace.earthlyBranch === chart.earthlyBranchOfSoulPalace);
    const bodyPalace = palaces.find((palace) => palace.earthlyBranch === chart.earthlyBranchOfBodyPalace);

    return {
      system: "ziwei",
      rawProfile: {
        input: {
          subjectName: request.birth.subjectName,
          localDate: date,
          timeIndex,
          calendar: request.birth.calendar ?? "gregorian",
          gender,
          timezone: request.birth.timezone,
          place: request.birth.place,
        },
        dates: { solar: chart.solarDate, lunar: chart.lunarDate, chinese: chart.chineseDate },
        identity: {
          soulPalaceBranch: chart.earthlyBranchOfSoulPalace,
          bodyPalaceBranch: chart.earthlyBranchOfBodyPalace,
          soulPalaceName: soulPalace?.name ?? "",
          bodyPalaceName: bodyPalace?.name ?? "",
          soulMainStar: chart.soul,
          bodyMainStar: chart.body,
          fiveElementsClass: chart.fiveElementsClass,
        },
        yearlyMutagens: yearlyMutagens(chart.palaces ?? []),
        palaces,
      },
      assumptions: [
        "Ziwei calculation uses iztro with the migrated Tianji default school configuration.",
        "Ziwei uses the supplied local birth-hour segment. True solar time adjustment is not yet applied to Ziwei.",
      ],
    };
  }
}

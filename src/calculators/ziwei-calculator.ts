import { astro } from "iztro";
import { Solar } from "lunar-typescript";

import type { CalculationRequest, CalculatorPort, ZiweiCalculationResult, ZiweiPalace, ZiweiStar } from "../core/contracts.js";
import { withIztroDayDivide } from "./iztro-adapter.js";
import { resolveBirthCivilDateTime } from "../time/birth-civil-time.js";
import type { CivilDateTimeParts } from "../time/contracts.js";
import { normalizeSolarTime } from "../time/solar-time-normalizer.js";
import { buildBoundarySensitivity, traditionalTimeIndex } from "../time/traditional-boundary.js";

function iso(datetime: CivilDateTimeParts) {
  return `${datetime.year}-${String(datetime.month).padStart(2, "0")}-${String(datetime.day).padStart(2, "0")}T${String(datetime.hour).padStart(2, "0")}:${String(datetime.minute).padStart(2, "0")}:${String(datetime.second).padStart(2, "0")}`;
}

function mapStar(star: Record<string, unknown>): ZiweiStar {
  return {
    name: typeof star.name === "string" ? star.name : "",
    type: typeof star.type === "string" ? star.type : "",
    scope: typeof star.scope === "string" ? star.scope : "",
    brightness: typeof star.brightness === "string" ? star.brightness : "",
    ...(typeof star.mutagen === "string" ? { mutagen: star.mutagen } : {}),
  };
}

function mapPalace(palace: any): ZiweiPalace {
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
      range: palace.decadal?.range ?? [0, 0] as [number, number],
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
  async calculate(request: CalculationRequest): Promise<ZiweiCalculationResult> {
    if (request.system !== "ziwei") throw new Error("This calculator only supports Ziwei.");

    const gender = request.birth.gender;
    if (!gender) throw new Error("gender (M or F) is required to calculate a Ziwei profile.");
    const civil = resolveBirthCivilDateTime(request.birth);
    const sourceCalendar = request.birth.calendar ?? "gregorian";
    const timeBasis = request.birth.timeBasis ?? "civil";
    const dayBoundaryConvention = request.birth.dayBoundaryConvention ?? "civil-midnight";
    const timeAudit = normalizeSolarTime({
      civilDateTime: civil,
      timezone: request.birth.timezone,
      longitude: request.birth.longitude,
      timeBasis,
      repeatedTimeDisambiguation: request.birth.repeatedTimeDisambiguation,
    });
    const corrected = timeAudit.corrected;
    const mingNaYin = Solar.fromYmdHms(
      corrected.year, corrected.month, corrected.day, corrected.hour, corrected.minute, corrected.second,
    ).getLunar().getEightChar().getYearNaYin();
    const chartSolarDate = `${corrected.year}-${String(corrected.month).padStart(2, "0")}-${String(corrected.day).padStart(2, "0")}`;
    const timeIndex = traditionalTimeIndex(corrected);
    const dayDivide = dayBoundaryConvention === "zi-hour-start" ? "forward" : "current";
    const chart = withIztroDayDivide(dayDivide, () =>
      astro.bySolar(chartSolarDate, timeIndex, gender === "M" ? "male" : "female", true),
    );
    const boundarySensitivity = buildBoundarySensitivity(timeAudit, dayBoundaryConvention);
    const palaces = (chart.palaces ?? []).map(mapPalace).map((palace) => ({
      ...palace,
      isSoulPalace: palace.earthlyBranch === chart.earthlyBranchOfSoulPalace,
      isBodyPalace: palace.earthlyBranch === chart.earthlyBranchOfBodyPalace,
    }));
    const soulPalace = palaces.find((palace) => palace.earthlyBranch === chart.earthlyBranchOfSoulPalace);
    const bodyPalace = palaces.find((palace) => palace.earthlyBranch === chart.earthlyBranchOfBodyPalace);

    return {
      system: "ziwei",
      rawProfile: {
        input: {
          subjectName: request.birth.subjectName,
          localDate: request.birth.birthDate,
          calendar: sourceCalendar,
          sourceCalendar,
          sourceCalendarDate: request.birth.birthDate,
          civilGregorianDateTime: iso(civil),
          chartSolarDate,
          timeIndex,
          timeBasis,
          dayBoundaryConvention,
          timeAudit,
          boundarySensitivity,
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
          mingNaYin,
        },
        yearlyMutagens: yearlyMutagens(chart.palaces ?? []),
        palaces,
      },
      assumptions: [
        "Ziwei calculation uses iztro with the migrated Tianji default school configuration.",
        `Time basis ${timeBasis} was applied with ${dayBoundaryConvention}.`,
        "Equation of Time is applied only when timeBasis is apparent-solar.",
      ],
    };
  }
}

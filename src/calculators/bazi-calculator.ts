import { Solar } from "lunar-typescript";

import type { BaziCalculationResult, CalculationRequest, CalculatorPort } from "../core/contracts.js";
import { resolveBirthCivilDateTime } from "../time/birth-civil-time.js";
import type { CivilDateTimeParts } from "../time/contracts.js";
import { normalizeSolarTime } from "../time/solar-time-normalizer.js";
import { buildBoundarySensitivity } from "../time/traditional-boundary.js";
import { stemElement, type FiveElement } from "./ganzhi-elements.js";

function iso(datetime: CivilDateTimeParts) {
  return `${datetime.year}-${String(datetime.month).padStart(2, "0")}-${String(datetime.day).padStart(2, "0")}T${String(datetime.hour).padStart(2, "0")}:${String(datetime.minute).padStart(2, "0")}:${String(datetime.second).padStart(2, "0")}`;
}

function legacyIso(datetime: CivilDateTimeParts) {
  return `${datetime.year}-${String(datetime.month).padStart(2, "0")}-${String(datetime.day).padStart(2, "0")} ${String(datetime.hour).padStart(2, "0")}:${String(datetime.minute).padStart(2, "0")}`;
}

function legacyInputIso(birthDate: string, birthTime: string) {
  const [year, month, day] = birthDate.split("-").map(Number);
  const [hour, minute] = birthTime.split(":").map(Number);
  return legacyIso({ year, month, day, hour, minute, second: 0 });
}

function hiddenStemsOf(stems: string[], tenGods: string[]) {
  return stems.map((stem, index) => ({ stem, tenGod: tenGods[index] }));
}

function pillarOf(stem: string, branch: string, tenGod: string, hiddenStems: string[], hiddenTenGods: string[], naYin: string) {
  return { stem, branch, tenGod, hiddenStems: hiddenStemsOf(hiddenStems, hiddenTenGods), naYin };
}

function tallyFiveElements(pillars: Array<{ stem: string; hiddenStems: Array<{ stem: string }> }>): Record<FiveElement, number> {
  const counts: Record<FiveElement, number> = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  for (const pillar of pillars) {
    counts[stemElement(pillar.stem)] += 1;
    for (const hidden of pillar.hiddenStems) counts[stemElement(hidden.stem)] += 1;
  }
  return counts;
}

/**
 * Stateless extraction of the Bazi core from mcp-tianji at commit
 * 96a427993bdc369a2e54a25832d497181c92450a. It intentionally omits the
 * upstream geocoder, D1 persistence, slugs, and rendering artifacts.
 */
export class BaziCalculator implements CalculatorPort {
  async calculate(request: CalculationRequest): Promise<BaziCalculationResult> {
    if (request.system !== "bazi") throw new Error("Ziwei calculation is not migrated yet.");

    const civil = resolveBirthCivilDateTime(request.birth);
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
    const solar = Solar.fromYmdHms(
      corrected.year,
      corrected.month,
      corrected.day,
      corrected.hour,
      corrected.minute,
      corrected.second,
    );
    const eightChar = solar.getLunar().getEightChar();
    eightChar.setSect(dayBoundaryConvention === "zi-hour-start" ? 1 : 2);
    const boundarySensitivity = buildBoundarySensitivity(timeAudit, dayBoundaryConvention);

    const gender = request.birth.gender;
    if (!gender) throw new Error("gender (M or F) is required to calculate Bazi life cycles.");
    const yun = eightChar.getYun(gender === "M" ? 1 : 0);
    const currentYear = new Date().getFullYear();
    const daYun = yun.getDaYun().filter((entry) => entry.getIndex() !== 0).map((entry, index) => ({
      step: index + 1,
      ganZhi: entry.getGanZhi(),
      startAge: entry.getStartAge(),
      endAge: entry.getEndAge(),
      startYear: entry.getStartYear(),
      endYear: entry.getEndYear(),
      isCurrent: currentYear >= entry.getStartYear() && currentYear <= entry.getEndYear(),
    }));
    const startSolar = yun.getStartSolar();

    const yearPillar = pillarOf(eightChar.getYearGan(), eightChar.getYearZhi(), eightChar.getYearShiShenGan(), eightChar.getYearHideGan(), eightChar.getYearShiShenZhi(), eightChar.getYearNaYin());
    const monthPillar = pillarOf(eightChar.getMonthGan(), eightChar.getMonthZhi(), eightChar.getMonthShiShenGan(), eightChar.getMonthHideGan(), eightChar.getMonthShiShenZhi(), eightChar.getMonthNaYin());
    const dayPillar = pillarOf(eightChar.getDayGan(), eightChar.getDayZhi(), eightChar.getDayShiShenGan(), eightChar.getDayHideGan(), eightChar.getDayShiShenZhi(), eightChar.getDayNaYin());
    const hourPillar = pillarOf(eightChar.getTimeGan(), eightChar.getTimeZhi(), eightChar.getTimeShiShenGan(), eightChar.getTimeHideGan(), eightChar.getTimeShiShenZhi(), eightChar.getTimeNaYin());
    const fiveElementsCount = tallyFiveElements([yearPillar, monthPillar, dayPillar, hourPillar]);

    return {
      system: "bazi",
      rawProfile: {
        input: {
          subjectName: request.birth.subjectName,
          localDateTime: legacyInputIso(request.birth.birthDate, request.birth.birthTime),
          correctedDateTime: legacyIso(corrected),
          calendar: request.birth.calendar ?? "gregorian",
          sourceCalendar: request.birth.calendar ?? "gregorian",
          sourceCalendarDate: request.birth.birthDate,
          civilGregorianDateTime: iso(civil),
          timeAudit,
          dayBoundaryConvention,
          boundarySensitivity,
          timezone: request.birth.timezone,
          place: request.birth.place,
          gender,
        },
        fourPillars: {
          year: yearPillar,
          month: monthPillar,
          day: dayPillar,
          hour: hourPillar,
        },
        fiveElementsCount,
        dayMaster: eightChar.getDayGan(),
        voidBranches: eightChar.getDayXunKong(),
        lifeCycles: {
          begins: `${startSolar.getYear()}-${String(startSolar.getMonth()).padStart(2, "0")}-${String(startSolar.getDay()).padStart(2, "0")}`,
          currentYear,
          daYun,
        },
      },
      assumptions: [
        `Time basis ${timeBasis} was applied with ${dayBoundaryConvention}.`,
        "Equation of Time is applied only when timeBasis is apparent-solar.",
      ],
    };
  }
}

import { Lunar, Solar } from "lunar-typescript";

import type { CalculationRequest, CalculatorPort } from "../core/contracts.js";
import type { SourceRef } from "../standards/types.js";
import { resolveBirthCivilDateTime } from "../time/birth-civil-time.js";
import type { CivilDateTimeParts } from "../time/contracts.js";
import { normalizeSolarTime } from "../time/solar-time-normalizer.js";
import { buildBoundarySensitivity } from "../time/traditional-boundary.js";
import { adaptBaziProfile } from "./bazi/canonical-adapter.js";
import type { BaziProfile } from "./bazi/types.js";
import { stemElement, type FiveElement } from "./ganzhi-elements.js";

type DateTimeParts = { year: number; month: number; day: number; hour: number; minute: number; second?: number };

function parseBirthDate(value: string): Pick<DateTimeParts, "year" | "month" | "day"> {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) throw new Error("birthDate must be a complete ISO date.");
  return { year, month, day };
}

function parseBirthTime(value: string | undefined): Pick<DateTimeParts, "hour" | "minute" | "second"> {
  if (!value) throw new Error("A birth time is required for a Bazi profile.");
  const [hour, minute, second = 0] = value.split(":").map(Number);
  if (hour === undefined || minute === undefined) throw new Error("birthTime must use HH:MM format.");
  return { hour, minute, second };
}

/** Ported from mcp-tianji's true-solar-time utility, without location lookup. */
function correctSolarTime(datetime: DateTimeParts, longitude?: number, standardLongitude?: number): DateTimeParts {
  if (longitude === undefined || standardLongitude === undefined) return datetime;

  const totalMinutes = datetime.hour * 60 + datetime.minute + (longitude - standardLongitude) * 4;
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const dayOffset = Math.floor(totalMinutes / 1440);
  const date = new Date(Date.UTC(datetime.year, datetime.month - 1, datetime.day + dayOffset));
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    hour: Math.floor(normalized / 60),
    minute: Math.round(normalized % 60),
  };
}

function iso(datetime: DateTimeParts) {
  return `${datetime.year}-${String(datetime.month).padStart(2, "0")}-${String(datetime.day).padStart(2, "0")} ${String(datetime.hour).padStart(2, "0")}:${String(datetime.minute).padStart(2, "0")}`;
}

function isoSeconds(datetime: CivilDateTimeParts) {
  return `${datetime.year}-${String(datetime.month).padStart(2, "0")}-${String(datetime.day).padStart(2, "0")}T${String(datetime.hour).padStart(2, "0")}:${String(datetime.minute).padStart(2, "0")}:${String(datetime.second).padStart(2, "0")}`;
}

function hiddenStemsOf(stems: string[], tenGods: string[]) {
  return stems.map((stem, index) => ({ stem, tenGod: tenGods[index] }));
}

function presentationPillar(stem: string, branch: string, tenGod: string, hiddenStems: string[], hiddenTenGods: string[], naYin: string) {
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
  async calculate(request: CalculationRequest): Promise<BaziProfile> {
    if (request.system !== "bazi") throw new Error("Ziwei calculation is not migrated yet.");

    const date = parseBirthDate(request.birth.birthDate);
    const time = parseBirthTime(request.birth.birthTime);
    const original = { ...date, ...time };
    const timeBasis = request.birth.timeBasis ?? "civil";
    const dayBoundaryConvention = request.birth.dayBoundaryConvention ?? "civil-midnight";
    const civil = request.birth.timezone === undefined ? null : resolveBirthCivilDateTime(request.birth);
    const timeAudit = civil === null ? null : normalizeSolarTime({
      civilDateTime: civil,
      timezone: request.birth.timezone!,
      longitude: request.birth.longitude,
      timeBasis,
      repeatedTimeDisambiguation: request.birth.repeatedTimeDisambiguation,
    });
    const corrected = timeAudit?.corrected
      ?? correctSolarTime(original, request.birth.longitude, request.birth.standardLongitude);

    const solar = civil === null && request.birth.calendar === "lunar"
      ? Lunar.fromYmdHms(date.year, request.birth.isLeapMonth ? -date.month : date.month, date.day, corrected.hour, corrected.minute, corrected.second ?? 0).getSolar()
      : Solar.fromYmdHms(corrected.year, corrected.month, corrected.day, corrected.hour, corrected.minute, corrected.second ?? 0);
    const eightChar = solar.getLunar().getEightChar();
    eightChar.setSect(dayBoundaryConvention === "zi-hour-start" ? 1 : 2);

    const gender = request.birth.gender;
    if (!gender) throw new Error("gender (M or F) is required to calculate Bazi life cycles.");
    const yun = eightChar.getYun(gender === "M" ? 1 : 0);
    const daYun = yun.getDaYun().filter((entry) => entry.getIndex() !== 0).map((entry, index) => ({
      step: index + 1,
      ganZhi: entry.getGanZhi(),
      startAge: entry.getStartAge(),
      endAge: entry.getEndAge(),
      startYear: entry.getStartYear(),
      endYear: entry.getEndYear(),
    }));
    const startSolar = yun.getStartSolar();
    const presentationPillars = {
      year: presentationPillar(eightChar.getYearGan(), eightChar.getYearZhi(), eightChar.getYearShiShenGan(), eightChar.getYearHideGan(), eightChar.getYearShiShenZhi(), eightChar.getYearNaYin()),
      month: presentationPillar(eightChar.getMonthGan(), eightChar.getMonthZhi(), eightChar.getMonthShiShenGan(), eightChar.getMonthHideGan(), eightChar.getMonthShiShenZhi(), eightChar.getMonthNaYin()),
      day: presentationPillar(eightChar.getDayGan(), eightChar.getDayZhi(), "日主", eightChar.getDayHideGan(), eightChar.getDayShiShenZhi(), eightChar.getDayNaYin()),
      hour: presentationPillar(eightChar.getTimeGan(), eightChar.getTimeZhi(), eightChar.getTimeShiShenGan(), eightChar.getTimeHideGan(), eightChar.getTimeShiShenZhi(), eightChar.getTimeNaYin()),
    };
    const presentationInput = {
      ...(request.birth.subjectName === undefined ? {} : { subjectName: request.birth.subjectName }),
      localDateTime: iso(original),
      correctedDateTime: iso(corrected),
      calendar: request.birth.calendar ?? "gregorian",
      sourceCalendar: request.birth.calendar ?? "gregorian",
      sourceCalendarDate: request.birth.birthDate,
      ...(civil === null ? {} : { civilGregorianDateTime: isoSeconds(civil) }),
      ...(timeAudit === null ? {} : {
        timeAudit,
        dayBoundaryConvention,
        boundarySensitivity: buildBoundarySensitivity(timeAudit, dayBoundaryConvention),
      }),
      ...(request.birth.timezone === undefined ? {} : { timezone: request.birth.timezone }),
      ...(request.birth.place === undefined ? {} : { place: request.birth.place }),
      gender,
    };
    const assumptions = [
      `Eight-character calculation uses lunar-typescript with ${dayBoundaryConvention}.`,
      ...(timeAudit === null
        ? request.birth.longitude === undefined || request.birth.standardLongitude === undefined
          ? ["True solar time was not applied because longitude and standardLongitude were not supplied."]
          : ["True solar time was adjusted from the supplied longitude and standardLongitude."]
        : [`Time basis ${timeBasis} was applied with the confirmed IANA timezone.`]),
    ];
    const provenance: SourceRef[] = [
      {
        sourceId: "lunar-typescript-calendar",
        locator: "tag:0f3e95d15e31f1a7c7b93d624542649347328a20/src/lib/{LunarUtil,EightChar,Yun,DaYun}.ts; npm-gitHead:a376ec2b8fd1b3069e24c92801bab8707fccd49d/src/lib/{LunarUtil,EightChar,Yun,DaYun}.ts; npm:lunar-typescript@1.8.6/dist/lib/{LunarUtil,EightChar,Yun,DaYun}.mjs",
        revision: "0f3e95d15e31f1a7c7b93d624542649347328a20",
        note: "Byte-verified tag and npm gitHead sources plus hash-locked npm runtime modules for EightChar, LunarUtil, Yun, and DaYun; npm integrity is recorded in the source register.",
      },
      {
        sourceId: "jinchenma94-bazi-skill",
        locator: "references/wuxing-tables.md#天干五合,#地支关系,#十神定义及生克关系,#地支藏干表",
        revision: "112a5d84cd1a001a0038cafca3be68d93e4c0cc9",
        note: "Source-locked deterministic identities and relation tables only; no narrative interpretation is imported.",
      },
    ];

    return adaptBaziProfile({
      eightChar,
      luckPillars: daYun,
      assumptions,
      display: {
        nonCanonical: true,
        input: presentationInput,
        fourPillars: {
          year: `${eightChar.getYearGan()}${eightChar.getYearZhi()}`,
          month: `${eightChar.getMonthGan()}${eightChar.getMonthZhi()}`,
          day: `${eightChar.getDayGan()}${eightChar.getDayZhi()}`,
          hour: `${eightChar.getTimeGan()}${eightChar.getTimeZhi()}`,
        },
        dayMaster: eightChar.getDayGan(),
        voidBranches: eightChar.getDayXunKong(),
        nayin: {
          year: eightChar.getYearNaYin(), month: eightChar.getMonthNaYin(),
          day: eightChar.getDayNaYin(), hour: eightChar.getTimeNaYin(),
        },
        lifeCycles: {
          begins: `${startSolar.getYear()}-${String(startSolar.getMonth()).padStart(2, "0")}-${String(startSolar.getDay()).padStart(2, "0")}`,
          daYun,
        },
        presentation: {
          input: presentationInput,
          fourPillars: presentationPillars,
          fiveElementsCount: tallyFiveElements(Object.values(presentationPillars)),
          dayMaster: eightChar.getDayGan(),
          voidBranches: eightChar.getDayXunKong(),
          lifeCycles: {
            begins: `${startSolar.getYear()}-${String(startSolar.getMonth()).padStart(2, "0")}-${String(startSolar.getDay()).padStart(2, "0")}`,
            daYun,
          },
        },
      },
    }, provenance);
  }
}

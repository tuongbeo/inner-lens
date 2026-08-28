import { Lunar, Solar } from "lunar-typescript";

import type { CalculationRequest, CalculationResult, CalculatorPort } from "../core/contracts.js";

type DateTimeParts = { year: number; month: number; day: number; hour: number; minute: number };

function parseBirthDate(value: string): Pick<DateTimeParts, "year" | "month" | "day"> {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) throw new Error("birthDate must be a complete ISO date.");
  return { year, month, day };
}

function parseBirthTime(value: string | undefined): Pick<DateTimeParts, "hour" | "minute"> {
  if (!value) throw new Error("A birth time is required for a Bazi profile.");
  const [hour, minute] = value.split(":").map(Number);
  if (hour === undefined || minute === undefined) throw new Error("birthTime must use HH:MM format.");
  return { hour, minute };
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

/**
 * Stateless extraction of the Bazi core from mcp-tianji at commit
 * 96a427993bdc369a2e54a25832d497181c92450a. It intentionally omits the
 * upstream geocoder, D1 persistence, slugs, and rendering artifacts.
 */
export class BaziCalculator implements CalculatorPort {
  async calculate(request: CalculationRequest): Promise<CalculationResult> {
    if (request.system !== "bazi") throw new Error("Ziwei calculation is not migrated yet.");

    const date = parseBirthDate(request.birth.birthDate);
    const time = parseBirthTime(request.birth.birthTime);
    const original = { ...date, ...time };
    const corrected = correctSolarTime(original, request.birth.longitude, request.birth.standardLongitude);

    const solar = request.birth.calendar === "lunar"
      ? Lunar.fromYmdHms(date.year, request.birth.isLeapMonth ? -date.month : date.month, date.day, corrected.hour, corrected.minute, 0).getSolar()
      : Solar.fromYmdHms(corrected.year, corrected.month, corrected.day, corrected.hour, corrected.minute, 0);
    const eightChar = solar.getLunar().getEightChar();
    eightChar.setSect(2);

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
    }));
    const startSolar = yun.getStartSolar();

    return {
      system: "bazi",
      rawProfile: {
        input: {
          subjectName: request.birth.subjectName,
          localDateTime: iso(original),
          correctedDateTime: iso(corrected),
          calendar: request.birth.calendar ?? "gregorian",
          timezone: request.birth.timezone,
          place: request.birth.place,
          gender,
        },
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
          currentYear,
          daYun,
        },
      },
      assumptions: [
        "Eight-character calculation uses lunar-typescript with sect=2, matching the migrated Tianji core.",
        ...(request.birth.longitude === undefined || request.birth.standardLongitude === undefined
          ? ["True solar time was not applied because longitude and standardLongitude were not supplied."]
          : ["True solar time was adjusted from the supplied longitude and standardLongitude."]),
      ],
    };
  }
}

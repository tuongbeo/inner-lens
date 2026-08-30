import { astro, data } from "iztro";

import type { CalculationRequest, CalculatorPort } from "../core/contracts.js";
import type { SourceRef } from "../standards/types.js";
import { adaptZiweiProfile } from "./ziwei/canonical-adapter.js";
import type { ZiweiProfile } from "./ziwei/types.js";

const EARLY_RAT_TIME_INDEX = data.TIME_RANGE.indexOf("00:00~01:00");
const LATE_RAT_TIME_INDEX = data.TIME_RANGE.indexOf("23:00~00:00");

if (
  EARLY_RAT_TIME_INDEX !== 0
  || LATE_RAT_TIME_INDEX !== 12
  || data.CHINESE_TIME[EARLY_RAT_TIME_INDEX] !== "earlyRatHour"
  || data.CHINESE_TIME[LATE_RAT_TIME_INDEX] !== "lateRatHour"
) {
  throw new Error("Pinned iztro early/late Rat time-index mapping changed.");
}

function hourToTimeIndex(hour: number): number {
  if (hour === 0) return EARLY_RAT_TIME_INDEX;
  if (hour === 23) return LATE_RAT_TIME_INDEX;
  return Math.floor((hour + 1) / 2);
}

function parseDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new Error("birthDate must be a complete ISO date.");
  const [, yearLabel, monthLabel, dayLabel] = match;
  const year = Number(yearLabel);
  const month = Number(monthLabel);
  const day = Number(dayLabel);
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) {
    throw new Error("birthDate must be a complete ISO date.");
  }
  return { year, month, day };
}

function parseHour(value: string | undefined) {
  const match = value === undefined ? null : /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) {
    if (value === undefined) throw new Error("A birth time is required for a Ziwei profile.");
    throw new Error("birthTime must use HH:MM format.");
  }
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    throw new Error("birthTime must use HH:MM format.");
  }
  return hour;
}

const DEFAULT_MUTAGENS = Object.fromEntries(
  Object.entries(data.heavenlyStems).map(([stem, record]) => [stem, [...record.mutagen]]),
);

const DEFAULT_BRIGHTNESS = Object.fromEntries(
  Object.entries(data.STARS_INFO).map(([star, record]) => [star, [...record.brightness]]),
);

function configurePinnedIztroDefaults(): void {
  // iztro 2.5.8 stores configuration globally. Reapply the complete source
  // defaults synchronously before every chart so prior callers cannot alter
  // deterministic natal facts.
  astro.config({
    mutagens: DEFAULT_MUTAGENS,
    brightness: DEFAULT_BRIGHTNESS,
    yearDivide: "normal",
    horoscopeDivide: "normal",
    ageDivide: "normal",
    dayDivide: "forward",
    algorithm: "zhongzhou",
  });
}

const PROVENANCE: readonly SourceRef[] = [{
  sourceId: "iztro",
  locator: "tag:2.5.8@9d39f1743bf31c2b3c635c9b9556215d9c90ee2c/src/{astro/astro,data/{constants,stars,heavenlyStems},star/{majorStar,minorStar,adjectiveStar},i18n/locales/{zh-CN,zh-TW,vi-VN}}.ts; tag:2.5.8/src/data/types/general.ts; npm:iztro@2.5.8/dist/iztro.min.js.map; npm:iztro@2.5.8/lib/data/types/general.d.ts",
  revision: "9d39f1743bf31c2b3c635c9b9556215d9c90ee2c",
  note: "The npm package has no gitHead metadata. Emitted npm source-map contents were byte-verified against Git tag 2.5.8; tag general.ts and the shipped npm declaration are separately hash-locked.",
}];

/**
 * Stateless Ziwei calculator boundary. iztro owns deterministic chart
 * computation; the canonical adapter translates its emitted identities.
 */
export class ZiweiCalculator implements CalculatorPort {
  async calculate(request: CalculationRequest): Promise<ZiweiProfile> {
    if (request.system !== "ziwei") throw new Error("This calculator only supports Ziwei.");

    const { year, month, day } = parseDate(request.birth.birthDate);
    const hour = parseHour(request.birth.birthTime);
    const gender = request.birth.gender;
    if (!gender) throw new Error("gender (M or F) is required to calculate a Ziwei profile.");

    const date = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const timeIndex = hourToTimeIndex(hour);
    configurePinnedIztroDefaults();
    const chart = request.birth.calendar === "lunar"
      ? astro.byLunar(
        date,
        timeIndex,
        gender === "M" ? "male" : "female",
        request.birth.isLeapMonth ?? false,
        true,
        "zh-CN",
      )
      : astro.bySolar(date, timeIndex, gender === "M" ? "male" : "female", true, "zh-CN");
    const profile = adaptZiweiProfile(chart, PROVENANCE);

    return {
      ...profile,
      display: {
        ...profile.display,
        input: {
          localDate: date,
          timeIndex,
          calendar: request.birth.calendar ?? "gregorian",
          gender,
          ...(request.birth.timezone === undefined ? {} : { timezone: request.birth.timezone }),
          ...(request.birth.place === undefined ? {} : { place: request.birth.place }),
        },
      },
    };
  }
}

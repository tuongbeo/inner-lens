import { astro, data } from "iztro";
import { Solar } from "lunar-typescript";

import type { CalculationRequest, CalculatorPort } from "../core/contracts.js";
import type { SourceRef } from "../standards/types.js";
import { resolveBirthCivilDateTime } from "../time/birth-civil-time.js";
import type { CivilDateTimeParts, DayBoundaryConvention } from "../time/contracts.js";
import { normalizeSolarTime } from "../time/solar-time-normalizer.js";
import { buildBoundarySensitivity, traditionalTimeIndex } from "../time/traditional-boundary.js";
import { withIztroDayDivide } from "./iztro-adapter.js";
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

export function hourToTimeIndex(hour: number): number {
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

/**
 * iztro's `astro.byLunar` echoes its own Gregorian conversion into
 * `chart.solarDate` without zero-padding (e.g. "1990-7-2"), unlike the
 * solar-birth path where the caller's already zero-padded date is echoed
 * back unchanged. Normalize before handing it to the strict `parseDate`.
 */
function normalizeIsoDate(value: string): string {
  const match = /^(\d{1,4})-(\d{1,2})-(\d{1,2})$/.exec(value);
  if (!match) throw new Error(`Unexpected date format: ${value}`);
  const [, year, month, day] = match;
  return `${year!.padStart(4, "0")}-${month!.padStart(2, "0")}-${day!.padStart(2, "0")}`;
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

function iso(datetime: CivilDateTimeParts) {
  return `${datetime.year}-${String(datetime.month).padStart(2, "0")}-${String(datetime.day).padStart(2, "0")}T${String(datetime.hour).padStart(2, "0")}:${String(datetime.minute).padStart(2, "0")}:${String(datetime.second).padStart(2, "0")}`;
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

/**
 * Rebuilds the pinned Zhongzhou iztro astrolabe (chart) object for a solar civil date/time/gender
 * already known to be correct -- i.e. exactly the `chartDate`/`timeIndex`/`gender` a natal
 * `calculate()` call already used, or an equivalent civil date derived from the same *corrected*
 * birth instant that produced a `ZiweiProfile`. Reused by Task 4's temporal calculator
 * (`src/calculators/ziwei/temporal-calculator.ts`) so it can call the rebuilt chart's own
 * `.horoscope(targetDateStr, timeIndex)` method for annual/monthly/daily facts -- iztro's own
 * already-pinned, already-approved Zhongzhou runtime computation, per the same
 * `configurePinnedIztroDefaults` this module already applies to every Ziwei chart -- without
 * duplicating this config/day-divide/restore dance a second time. Never re-derives true-solar-time
 * or civil-time correction itself: the caller supplies an already-resolved `chartDate`/`timeIndex`.
 */
export function buildZiweiAstrolabeForHoroscope(params: {
  readonly chartDate: string;
  readonly timeIndex: number;
  readonly gender: "M" | "F";
  readonly dayBoundaryConvention: DayBoundaryConvention;
}): ReturnType<typeof astro.bySolar> {
  const previousConfig = astro.getConfig();
  configurePinnedIztroDefaults();
  try {
    const dayDivide = params.dayBoundaryConvention === "zi-hour-start" ? "forward" : "current";
    return withIztroDayDivide(dayDivide, () =>
      astro.bySolar(params.chartDate, params.timeIndex, params.gender === "M" ? "male" : "female", true, "zh-CN"));
  } finally {
    astro.config(previousConfig as unknown as Parameters<typeof astro.config>[0]);
  }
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

    const sourceDate = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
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
    const corrected = timeAudit?.corrected;
    const chartDate = corrected === undefined
      ? sourceDate
      : `${corrected.year}-${String(corrected.month).padStart(2, "0")}-${String(corrected.day).padStart(2, "0")}`;
    const timeIndex = corrected === undefined ? hourToTimeIndex(hour) : traditionalTimeIndex(corrected);
    const previousConfig = astro.getConfig();
    configurePinnedIztroDefaults();
    let chart: ReturnType<typeof astro.bySolar>;
    try {
      const dayDivide = dayBoundaryConvention === "zi-hour-start" ? "forward" : "current";
      chart = withIztroDayDivide(dayDivide, () => civil === null && request.birth.calendar === "lunar"
        ? astro.byLunar(
          sourceDate,
          timeIndex,
          gender === "M" ? "male" : "female",
          request.birth.isLeapMonth ?? false,
          true,
          "zh-CN",
        )
        // Solar-date charts go through the shared, exported builder (also used by Task 4's
        // temporal calculator for annual/monthly/daily `.horoscope()` calls) so both paths can
        // never drift on the pinned config/day-divide dance.
        : buildZiweiAstrolabeForHoroscope({ chartDate, timeIndex, gender, dayBoundaryConvention }));
    } finally {
      astro.config(previousConfig as unknown as Parameters<typeof astro.config>[0]);
    }
    const chartSolar = parseDate(normalizeIsoDate(chart.solarDate));
    const chartSolarDate = `${chartSolar.year}-${String(chartSolar.month).padStart(2, "0")}-${String(chartSolar.day).padStart(2, "0")}`;
    const chartClock = corrected ?? { ...chartSolar, hour, minute: 0, second: 0 };
    const mingNaYin = Solar.fromYmdHms(
      chartClock.year, chartClock.month, chartClock.day,
      chartClock.hour, chartClock.minute, chartClock.second,
    ).getLunar().getEightChar().getYearNaYin();
    const profile = adaptZiweiProfile(chart, PROVENANCE);

    return {
      ...profile,
      assumptions: timeAudit === null
        ? profile.assumptions
        : [profile.assumptions[0]!, `Time basis ${timeBasis} was applied with the confirmed IANA timezone.`],
      display: {
        ...profile.display,
        identity: {
          ...((profile.display?.identity ?? {}) as Record<string, unknown>),
          mingNaYin,
        },
        input: {
          ...(request.birth.subjectName === undefined ? {} : { subjectName: request.birth.subjectName }),
          localDate: sourceDate,
          chartSolarDate,
          timeIndex,
          calendar: request.birth.calendar ?? "gregorian",
          sourceCalendar: request.birth.calendar ?? "gregorian",
          sourceCalendarDate: request.birth.birthDate,
          timeBasis,
          dayBoundaryConvention,
          ...(civil === null ? {} : { civilGregorianDateTime: iso(civil) }),
          ...(timeAudit === null ? {} : {
            timeAudit,
            boundarySensitivity: buildBoundarySensitivity(timeAudit, dayBoundaryConvention),
          }),
          gender,
          ...(request.birth.timezone === undefined ? {} : { timezone: request.birth.timezone }),
          ...(request.birth.place === undefined ? {} : { place: request.birth.place }),
        },
      },
    };
  }
}

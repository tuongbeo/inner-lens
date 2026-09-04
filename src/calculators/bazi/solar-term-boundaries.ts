import { Temporal } from "@js-temporal/polyfill";
import { Solar } from "lunar-typescript";

import type { DayBoundaryConvention } from "../../time/contracts.js";
import { canonicalBranch, canonicalStem } from "./canonical-adapter.js";
import type { PillarIdentity } from "./types.js";

/**
 * Adapter boundary between `lunar-typescript`'s solar-term (Jie/Qi) astronomical calculation
 * and this codebase's exact `Temporal.Instant`/canonical-ID world. All conversion happens here,
 * once, per the plan's Task 3 Step 3 instruction ("convert lunar-typescript term outputs once
 * at the adapter boundary") -- callers elsewhere only ever see `Temporal.Instant` and
 * `PillarIdentity`, never a raw `lunar-typescript` `Solar`/`Lunar` object.
 *
 * Empirically verified (see `test/bazi/solar-term-boundaries.test.ts` and the Task 3 report):
 * `lunar-typescript`'s `Lunar#getJieQiTable()`/`getPrevJie()`/`getNextJie()` compute each
 * solar-term instant's `Solar` wall-clock fields (`year`/`month`/.../`second`) as a China
 * Standard Time (Asia/Shanghai, fixed UTC+8, no DST) civil reading of the true astronomical
 * event -- not UTC, and not whatever timezone a caller happens to be working in. `toInstant`
 * and `toCstSolar` below are the only two places that fact is encoded.
 */
const CST_TIMEZONE = "Asia/Shanghai";

/** The 12 "Jie" (节) solar terms that define Bazi month-pillar boundaries; `li-chun` also marks the year-pillar boundary. */
const JIE_LABELS = {
  "li-chun": "立春",
  "jing-zhe": "惊蛰",
  "qing-ming": "清明",
  "li-xia": "立夏",
  "mang-zhong": "芒种",
  "xiao-shu": "小暑",
  "li-qiu": "立秋",
  "bai-lu": "白露",
  "han-lu": "寒露",
  "li-dong": "立冬",
  "da-xue": "大雪",
  "xiao-han": "小寒",
} as const;

export type JieId = keyof typeof JIE_LABELS;
export const JIE_IDS = Object.keys(JIE_LABELS) as readonly JieId[];
const LI_CHUN_LABEL = JIE_LABELS["li-chun"];

const LABEL_TO_JIE_ID = new Map<string, JieId>(
  (Object.entries(JIE_LABELS) as Array<[JieId, string]>).map(([id, label]) => [label, id]),
);

function jieIdForLabel(label: string): JieId {
  const id = LABEL_TO_JIE_ID.get(label);
  if (id === undefined) throw new Error(`Unknown Jie label from lunar-typescript: ${label}`);
  return id;
}

function toInstant(solar: Solar): Temporal.Instant {
  return Temporal.ZonedDateTime.from({
    timeZone: CST_TIMEZONE,
    year: solar.getYear(),
    month: solar.getMonth(),
    day: solar.getDay(),
    hour: solar.getHour(),
    minute: solar.getMinute(),
    second: solar.getSecond(),
  }).toInstant();
}

function toCstSolar(instant: Temporal.Instant): Solar {
  const zoned = instant.toZonedDateTimeISO(CST_TIMEZONE);
  return Solar.fromYmdHms(zoned.year, zoned.month, zoned.day, zoned.hour, zoned.minute, zoned.second);
}

function asInstant(value: Temporal.Instant | string): Temporal.Instant {
  return typeof value === "string" ? Temporal.Instant.from(value) : value;
}

function assertIanaTimezone(timezone: string): void {
  try {
    Temporal.Instant.from("2000-01-01T00:00:00Z").toZonedDateTimeISO(timezone);
  } catch {
    throw new Error(`unrecognized IANA timezone: ${timezone}`);
  }
}

function pillarFromSolar(solar: Solar, position: "year" | "month" | "day", sect?: 1 | 2): PillarIdentity {
  const eightChar = solar.getLunar().getEightChar();
  if (sect !== undefined) eightChar.setSect(sect);
  const stemLabel = position === "year" ? eightChar.getYearGan() : position === "month" ? eightChar.getMonthGan() : eightChar.getDayGan();
  const branchLabel = position === "year" ? eightChar.getYearZhi() : position === "month" ? eightChar.getMonthZhi() : eightChar.getDayZhi();
  return { stemId: canonicalStem(stemLabel), branchId: canonicalBranch(branchLabel) };
}

export interface SolarTermBoundary {
  readonly jieId: JieId;
  readonly instant: Temporal.Instant;
}

export interface SolarTermWindow {
  readonly start: SolarTermBoundary;
  readonly end: SolarTermBoundary;
  /** The month pillar active for the half-open `[start.instant, end.instant)` window. */
  readonly monthPillar: PillarIdentity;
}

/**
 * The exact `[start, end)` Jie (month-pillar) window containing `target`. `timezone` is
 * validated (a real IANA zone is required) but does not affect the computed instants -- Jie
 * boundaries are absolute astronomical events, identical in every zone; `solarTermWindow`
 * accepts it for API symmetry with the rest of this codebase's timezone-threading convention
 * and to fail fast on a malformed zone rather than silently ignoring it.
 */
export function solarTermWindow(target: Temporal.Instant | string, timezone: string): SolarTermWindow {
  assertIanaTimezone(timezone);
  const solar = toCstSolar(asInstant(target));
  const lunar = solar.getLunar();
  const prev = lunar.getPrevJie(false);
  const next = lunar.getNextJie(false);
  return {
    start: { jieId: jieIdForLabel(prev.getName()), instant: toInstant(prev.getSolar()) },
    end: { jieId: jieIdForLabel(next.getName()), instant: toInstant(next.getSolar()) },
    monthPillar: pillarFromSolar(prev.getSolar(), "month"),
  };
}

export interface AnnualWindow {
  readonly start: Temporal.Instant;
  readonly end: Temporal.Instant;
  readonly yearPillar: PillarIdentity;
}

/** The exact `[start, end)` Li Chun (year-pillar) window containing `target`. Timezone-independent: Li Chun is one absolute instant everywhere. */
export function liChunWindow(target: Temporal.Instant | string): AnnualWindow {
  const instant = asInstant(target);
  const startSolar = nearestLiChunSolar(instant, "prev");
  const endSolar = nearestLiChunSolar(instant, "next");
  return { start: toInstant(startSolar), end: toInstant(endSolar), yearPillar: pillarFromSolar(startSolar, "year") };
}

/**
 * Walks consecutive Jie boundaries (via `getPrevJie`/`getNextJie`'s own half-open comparison)
 * until one named Li Chun is found. More robust than indexing `getJieQiTable()` directly:
 * that table's raw keys alias between a translated Chinese label and an untranslated enum-style
 * label (e.g. `"立春"` vs `"LI_CHUN"`) depending on which of the table's ~13-month span the term
 * falls in, a `lunar-typescript` internal quirk this function does not need to reason about.
 */
function nearestLiChunSolar(instant: Temporal.Instant, direction: "prev" | "next"): Solar {
  let solar = toCstSolar(instant);
  const maxJieStepsPerCycle = 16;
  for (let step = 0; step < maxJieStepsPerCycle; step += 1) {
    const lunar = solar.getLunar();
    const jie = direction === "prev" ? lunar.getPrevJie(false) : lunar.getNextJie(false);
    if (jie.getName() === LI_CHUN_LABEL) return jie.getSolar();
    solar = jie.getSolar().nextDay(direction === "prev" ? -1 : 1);
  }
  throw new Error(`Unable to locate a ${LI_CHUN_LABEL} boundary within one solar-term cycle of ${instant.toString()}`);
}

export interface DayWindow {
  readonly start: Temporal.Instant;
  readonly end: Temporal.Instant;
  readonly dayPillar: PillarIdentity;
}

/**
 * The exact `[start, end)` day-pillar window containing `target`, in `timezone`, under
 * `dayBoundaryConvention` ("civil-midnight": the day changes at local 00:00; "zi-hour-start":
 * the day changes at local 23:00, the traditional early-Zi-hour convention).
 */
export function dayPillarWindow(
  target: Temporal.Instant | string,
  timezone: string,
  dayBoundaryConvention: DayBoundaryConvention,
): DayWindow {
  assertIanaTimezone(timezone);
  const zoned = asInstant(target).toZonedDateTimeISO(timezone);
  const boundaryHour = dayBoundaryConvention === "zi-hour-start" ? 23 : 0;
  let dayDate = zoned.toPlainDate();
  if (dayBoundaryConvention === "zi-hour-start" && zoned.hour < 23) {
    dayDate = dayDate.subtract({ days: 1 });
  }
  const startZoned = Temporal.ZonedDateTime.from({
    timeZone: timezone, year: dayDate.year, month: dayDate.month, day: dayDate.day,
    hour: boundaryHour, minute: 0, second: 0,
  });
  const endZoned = startZoned.add({ days: 1 });
  const solar = Solar.fromYmdHms(startZoned.year, startZoned.month, startZoned.day, startZoned.hour, startZoned.minute, startZoned.second);
  return {
    start: startZoned.toInstant(),
    end: endZoned.toInstant(),
    dayPillar: pillarFromSolar(solar, "day", dayBoundaryConvention === "zi-hour-start" ? 1 : 2),
  };
}

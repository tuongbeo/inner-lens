import { Solar } from "lunar-typescript";

import { parseCanonicalId, type CanonicalId } from "../../standards/canonical-id.js";
import type { SourceRef } from "../../standards/types.js";
import { freezeSourceRefs } from "./provenance.js";
import type { GanzhiContext, GanzhiPillarFact } from "./types.js";

const STEM_IDS = [
  "common.stem.jia",
  "common.stem.yi",
  "common.stem.bing",
  "common.stem.ding",
  "common.stem.wu",
  "common.stem.ji",
  "common.stem.geng",
  "common.stem.xin",
  "common.stem.ren",
  "common.stem.gui",
] as const;

const BRANCH_IDS = [
  "common.branch.zi",
  "common.branch.chou",
  "common.branch.yin",
  "common.branch.mao",
  "common.branch.chen",
  "common.branch.si",
  "common.branch.wu",
  "common.branch.wei",
  "common.branch.shen",
  "common.branch.you",
  "common.branch.xu",
  "common.branch.hai",
] as const;

const STEM_INDEX_BY_HAN = new Map([..."甲乙丙丁戊己庚辛壬癸"].map((stem, index) => [stem, index]));
const BRANCH_INDEX_BY_HAN = new Map([..."子丑寅卯辰巳午未申酉戌亥"].map((branch, index) => [branch, index]));

const OFFSET_DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,9}))?(Z|([+-])(\d{2}):(\d{2}))$/u;
const CALENDAR_REFERENCE_OFFSET_MINUTES = 480;

export interface WallTime {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  millisecond: number;
}

export interface ValidatedCastingInstant {
  epochMilliseconds: number;
  wallTime: WallTime;
}

export const ganzhiSourceRefs: readonly Readonly<SourceRef>[] = freezeSourceRefs([
  {
    sourceId: "lunar-typescript-calendar",
    revision: "0f3e95d15e31f1a7c7b93d624542649347328a20",
    locator: "git:0f3e95d15e31f1a7c7b93d624542649347328a20/src/lib/LunarYear.ts:51-80,src/lib/Lunar.ts:119-125,142-190,193-260,src/lib/ShouXingUtil.ts:588-639; git:a376ec2b8fd1b3069e24c92801bab8707fccd49d/src/lib/LunarYear.ts:51-80,src/lib/Lunar.ts:119-125,142-190,193-260,src/lib/ShouXingUtil.ts:588-639; npm:lunar-typescript@1.8.6",
    note: "Pinned authoritative exact solar-term generation, JieQi mapping, year/month boundary assignment, and returned day/hour Ganzhi engine. Source tag v1.8.6 commit 0f3e95d15e31f1a7c7b93d624542649347328a20 and npm metadata gitHead a376ec2b8fd1b3069e24c92801bab8707fccd49d have byte-identical calendar source snapshots; npm integrity sha512-5Eo4T/cnuXfrgO4k5LCpOGHIUOuz5hCF/IfNv0T29WY2shR36Hiz+ecN9WjnUuxUKhql9gbOkPaQoqLFKtPRNA==.",
  },
  {
    sourceId: "yaomancy-liuyao-engine",
    revision: "53291663a4c733c4cbdfa174a8d3075475c07fd3",
    locator: "tests/test_calendar_tz.py:3-5,29-64; liuyao/calendar.py:116-163",
    note: "Pinned absolute-event +08:00 year/month projection and local-wall day/hour rollover contract; this reference does not assert Yaomancy's solar-term event timestamps.",
  },
  {
    sourceId: "yaomancy-liuyao-engine",
    revision: "53291663a4c733c4cbdfa174a8d3075475c07fd3",
    locator: "liuyao/calendar.py:77-84",
    note: "Pinned Xun Kong formula derived from the day pillar only.",
  },
]);

function wallEpochMilliseconds(wall: WallTime): number {
  const value = new Date(0);
  value.setUTCFullYear(wall.year, wall.month - 1, wall.day);
  value.setUTCHours(wall.hour, wall.minute, wall.second, wall.millisecond);
  return value.getTime();
}

function assertValidWallTime(wall: WallTime): void {
  const epochMilliseconds = wallEpochMilliseconds(wall);
  const normalized = new Date(epochMilliseconds);
  if (
    !Number.isFinite(epochMilliseconds)
    || normalized.getUTCFullYear() !== wall.year
    || normalized.getUTCMonth() + 1 !== wall.month
    || normalized.getUTCDate() !== wall.day
    || normalized.getUTCHours() !== wall.hour
    || normalized.getUTCMinutes() !== wall.minute
    || normalized.getUTCSeconds() !== wall.second
    || normalized.getUTCMilliseconds() !== wall.millisecond
  ) {
    throw new Error("castAt must be a valid offset-bearing ISO 8601 instant.");
  }
}

function parseOffsetInstant(castAt: string): { epochMilliseconds: number; wallTime: WallTime; offsetMinutes: number } {
  const match = castAt.match(OFFSET_DATE_TIME);
  if (!match) throw new Error("castAt must be an offset-bearing ISO 8601 instant.");

  const wallTime: WallTime = {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hour: Number(match[4]),
    minute: Number(match[5]),
    second: Number(match[6]),
    millisecond: Number((match[7] ?? "").padEnd(3, "0").slice(0, 3)),
  };
  assertValidWallTime(wallTime);

  const offsetHours = match[8] === "Z" ? 0 : Number(match[10]);
  const offsetMinutePart = match[8] === "Z" ? 0 : Number(match[11]);
  if (offsetHours > 14 || offsetMinutePart > 59 || (offsetHours === 14 && offsetMinutePart !== 0)) {
    throw new Error("castAt contains an invalid UTC offset.");
  }
  const direction = match[9] === "-" ? -1 : 1;
  const offsetMinutes = direction * (offsetHours * 60 + offsetMinutePart);
  const epochMilliseconds = wallEpochMilliseconds(wallTime) - offsetMinutes * 60_000;
  if (!Number.isFinite(epochMilliseconds)) {
    throw new Error("castAt must be a valid offset-bearing ISO 8601 instant.");
  }
  return { epochMilliseconds, wallTime, offsetMinutes };
}

function wallTimeInZone(epochMilliseconds: number, timezone: string): WallTime {
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat("en-US", {
      calendar: "gregory",
      numberingSystem: "latn",
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
  } catch {
    throw new Error(`Invalid IANA timezone: ${timezone}`);
  }

  const parts = new Map(
    formatter.formatToParts(new Date(epochMilliseconds)).map((part) => [part.type, part.value]),
  );
  const numberPart = (name: Intl.DateTimeFormatPartTypes): number => {
    const value = parts.get(name);
    if (value === undefined) throw new Error(`Unable to resolve ${name} in IANA timezone ${timezone}.`);
    return Number(value);
  };
  return {
    year: numberPart("year"),
    month: numberPart("month"),
    day: numberPart("day"),
    hour: numberPart("hour"),
    minute: numberPart("minute"),
    second: numberPart("second"),
    millisecond: new Date(epochMilliseconds).getUTCMilliseconds(),
  };
}

function sameWallTime(left: WallTime, right: WallTime): boolean {
  return left.year === right.year
    && left.month === right.month
    && left.day === right.day
    && left.hour === right.hour
    && left.minute === right.minute
    && left.second === right.second
    && left.millisecond === right.millisecond;
}

function wallTimeAtFixedOffset(epochMilliseconds: number, offsetMinutes: number): WallTime {
  const shifted = new Date(epochMilliseconds + offsetMinutes * 60_000);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    second: shifted.getUTCSeconds(),
    millisecond: shifted.getUTCMilliseconds(),
  };
}

/** Validate that an offset-bearing wall time identifies the same instant in the declared IANA zone. */
export function validateCastingInstantInTimezone(
  castAt: string,
  timezone: string,
): ValidatedCastingInstant {
  const parsed = parseOffsetInstant(castAt);
  const resolvedWallTime = wallTimeInZone(parsed.epochMilliseconds, timezone);
  const instantAtWholeSecond = Math.floor(parsed.epochMilliseconds / 1_000) * 1_000;
  const resolvedAtWholeSecond = { ...resolvedWallTime, millisecond: 0 };
  const resolvedOffsetMinutes = (
    wallEpochMilliseconds(resolvedAtWholeSecond) - instantAtWholeSecond
  ) / 60_000;

  if (!sameWallTime(parsed.wallTime, resolvedWallTime) || resolvedOffsetMinutes !== parsed.offsetMinutes) {
    throw new Error(`castAt wall time or UTC offset does not match IANA timezone ${timezone} at that instant.`);
  }
  return { epochMilliseconds: parsed.epochMilliseconds, wallTime: resolvedWallTime };
}

function pillar(value: string): GanzhiPillarFact {
  const [stemHan, branchHan, ...extra] = [...value];
  const stemIndex = stemHan === undefined ? undefined : STEM_INDEX_BY_HAN.get(stemHan);
  const branchIndex = branchHan === undefined ? undefined : BRANCH_INDEX_BY_HAN.get(branchHan);
  if (stemIndex === undefined || branchIndex === undefined || extra.length > 0) {
    throw new Error(`Unsupported Ganzhi pillar from lunar-typescript: ${value}`);
  }
  return {
    stemId: parseCanonicalId(STEM_IDS[stemIndex]),
    branchId: parseCanonicalId(BRANCH_IDS[branchIndex]),
  };
}

function xunKong(day: GanzhiPillarFact): [CanonicalId, CanonicalId] {
  const stemIndex = STEM_IDS.indexOf(day.stemId as (typeof STEM_IDS)[number]);
  const branchIndex = BRANCH_IDS.indexOf(day.branchId as (typeof BRANCH_IDS)[number]);
  if (stemIndex < 0 || branchIndex < 0) throw new Error("Cannot derive Xun Kong from an unknown day pillar.");
  const xunStartBranch = (branchIndex - stemIndex + 12) % 12;
  return [
    parseCanonicalId(BRANCH_IDS[(xunStartBranch + 10) % 12]),
    parseCanonicalId(BRANCH_IDS[(xunStartBranch + 11) % 12]),
  ];
}

/** Compute explicit casting-time pillars without consulting the server clock. */
export function computeGanzhiContext(castAt: string, timezone: string): GanzhiContext {
  const validated = validateCastingInstantInTimezone(castAt, timezone);
  const local = validated.wallTime;
  const beijingReference = wallTimeAtFixedOffset(
    validated.epochMilliseconds,
    CALENDAR_REFERENCE_OFFSET_MINUTES,
  );
  const localLunar = Solar.fromYmdHms(
    local.year,
    local.month,
    local.day,
    local.hour,
    local.minute,
    local.second,
  ).getLunar();
  const beijingLunar = Solar.fromYmdHms(
    beijingReference.year,
    beijingReference.month,
    beijingReference.day,
    beijingReference.hour,
    beijingReference.minute,
    beijingReference.second,
  ).getLunar();
  const day = pillar(localLunar.getDayInGanZhiExact());

  return {
    year: pillar(beijingLunar.getYearInGanZhiExact()),
    month: pillar(beijingLunar.getMonthInGanZhiExact()),
    day,
    hour: pillar(localLunar.getTimeInGanZhi()),
    voidBranchIds: xunKong(day),
  };
}

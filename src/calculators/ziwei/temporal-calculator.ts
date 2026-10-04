import { Temporal } from "@js-temporal/polyfill";
import { Lunar, LunarMonth, Solar } from "lunar-typescript";

import { calculationDigest } from "../../interpretation/runtime/calculation-digest.js";
import type { TargetPeriodV2 } from "../../reports/v2-types.js";
import type { DayBoundaryConvention, TimeBasis } from "../../time/contracts.js";
import { buildZiweiAstrolabeForHoroscope, hourToTimeIndex } from "../ziwei-calculator.js";
import { canonicalZiweiBranch } from "./canonical-adapter.js";
import type { ZiweiLongCycleDirection } from "./age-convention.js";
import { calculateZiweiLongCycleWindows, ZIWEI_AGE_CONVENTION_ID } from "./long-cycle.js";
import {
  buildNatalOccurrences,
  buildTargetLayerSelfOccurrence,
  buildTransformationOwnershipFacts,
  deriveZiweiTemporalRelations,
  resolveHoroscopeTransformations,
  type ZiweiTemporalTargetLayer,
} from "./temporal-adapter.js";
import {
  ZIWEI_TEMPORAL_PROFILE_SCHEMA_VERSION,
  ZIWEI_TEMPORAL_SCHOOL_PROFILE_ID,
  parseZiweiTemporalProfile,
  type ZiweiTemporalProfileV1,
} from "./temporal-types.js";
import type { ZiweiProfile } from "./types.js";

/**
 * Task 4: resolves the canonical Ziwei temporal profile -- the enclosing long-cycle (decade)
 * window (Task 3) plus exactly one of annual/monthly/daily -- for one user-supplied target
 * instant. `natal` is the already-computed canonical natal chart (Task 1/2); `birthInstant` MUST
 * be the exact UTC instant equivalent of whatever *corrected* civil datetime actually produced
 * `natal` (mirrors Bazi's identical requirement, `bazi/temporal-calculator.ts`). `fiveElementBureau`
 * and `longCycleDirection` must be the same values already used to produce `natal`'s decade
 * structure -- Task 3's own `age-convention.ts`/`long-cycle.ts` already require these as explicit
 * caller-supplied inputs (`ZiweiProfile` carries no canonical bureau/direction field yet), so Task 4
 * follows the same contract rather than inventing a new one.
 */
export interface ZiweiTemporalCalculationInput {
  readonly natal: ZiweiProfile;
  readonly birthInstant: string;
  readonly gender: "M" | "F";
  readonly timezone: string;
  readonly dayBoundaryConvention: DayBoundaryConvention;
  readonly timeBasis: TimeBasis;
  readonly fiveElementBureau: number;
  readonly longCycleDirection: ZiweiLongCycleDirection;
  readonly target: TargetPeriodV2;
}

function zonedInstant(year: number, month: number, day: number, hour: number, timezone: string): Temporal.Instant {
  return Temporal.ZonedDateTime.from({ timeZone: timezone, year, month, day, hour, minute: 0, second: 0 }).toInstant();
}

/** Half-open `[aStart, aEnd)` overlaps `[bStart, bEnd)`. Mirrors `temporal-types.ts`'s internal
 *  `rangesOverlap`, duplicated here (rather than exported/shared) since it operates on
 *  `Temporal.Instant` here rather than epoch milliseconds. */
function instantRangesOverlap(
  aStart: Temporal.Instant, aEnd: Temporal.Instant, bStart: Temporal.Instant, bEnd: Temporal.Instant,
): boolean {
  return Temporal.Instant.compare(aStart, bEnd) < 0 && Temporal.Instant.compare(bStart, aEnd) < 0;
}

/**
 * Half-open `[lunarNewYearInstant(lunarYear), lunarNewYearInstant(lunarYear + 1))` window for one
 * absolute lunar year -- civil midnight of each Lunar New Year in `timezone`, per README point 4's
 * "annual (流年) life palace" convention (`conformance/ziwei-temporal/README.md`) and Task 3's own
 * Lunar-New-Year boundary convention for the analogous long-cycle turnover
 * (`age-convention.ts#instantOfTraditionalAge`).
 */
function lunarNewYearInstant(lunarYear: number, timezone: string): Temporal.Instant {
  const solar = Lunar.fromYmd(lunarYear, 1, 1).getSolar();
  return zonedInstant(solar.getYear(), solar.getMonth(), solar.getDay(), 0, timezone);
}

/**
 * Half-open `[start, end)` window of the lunar month containing civil date `year-month-day`.
 *
 * Verification note (Important 3, fix round): only the *content* this module resolves for the
 * monthly/daily layers (which natal palace is the self-designation, which four stars this period's
 * stem transforms) is oracle-verified -- it shares the exact same `chart.horoscope()`-adapter
 * mechanism the annual layer's content already reproduces byte-for-byte against
 * `conformance/ziwei-temporal/approved-cases.json`'s annual-transformation fixtures (see
 * `temporal-calculator.test.ts`'s two annual-fixture tests). This function -- the monthly *window
 * boundary* (when the monthly self/Sihua facts start/stop being active) -- is separate, hand-
 * written logic with no independent oracle fixture to check it against (no monthly/daily fixtures
 * exist in this repository at all). Do not read "monthly is verified" as covering this boundary
 * computation; only the content it bounds is verified. Same caveat applies to `civilDayWindow`
 * below for the daily layer (its boundary logic is simple/low-risk civil-midnight arithmetic, but
 * is likewise unverified against any oracle).
 */
function lunarMonthWindow(
  year: number, month: number, day: number, timezone: string,
): { readonly start: Temporal.Instant; readonly end: Temporal.Instant } {
  const lunar = Solar.fromYmd(year, month, day).getLunar();
  const thisMonth = LunarMonth.fromYm(lunar.getYear(), lunar.getMonth());
  if (!thisMonth) throw new Error(`Unable to resolve lunar month for ${year}-${month}-${day}`);
  const nextMonth = thisMonth.next(1);
  if (!nextMonth) throw new Error(`Unable to resolve the lunar month following ${year}-${month}-${day}`);
  const startSolar = Lunar.fromYmd(thisMonth.getYear(), thisMonth.getMonth(), 1).getSolar();
  const endSolar = Lunar.fromYmd(nextMonth.getYear(), nextMonth.getMonth(), 1).getSolar();
  return {
    start: zonedInstant(startSolar.getYear(), startSolar.getMonth(), startSolar.getDay(), 0, timezone),
    end: zonedInstant(endSolar.getYear(), endSolar.getMonth(), endSolar.getDay(), 0, timezone),
  };
}

/** Half-open `[civil midnight of year-month-day, civil midnight of the next civil day)` window. */
function civilDayWindow(
  year: number, month: number, day: number, timezone: string,
): { readonly start: Temporal.Instant; readonly end: Temporal.Instant } {
  const start = Temporal.PlainDate.from({ year, month, day });
  const next = start.add({ days: 1 });
  return {
    start: zonedInstant(start.year, start.month, start.day, 0, timezone),
    end: zonedInstant(next.year, next.month, next.day, 0, timezone),
  };
}

interface ResolvedTargetWindow {
  readonly layer: ZiweiTemporalTargetLayer;
  readonly representativeYear: number;
  readonly representativeMonth: number;
  readonly representativeDay: number;
  readonly windowStart: Temporal.Instant;
  readonly windowEnd: Temporal.Instant;
}

/**
 * Resolves the single representative civil date and half-open instant window for one requested
 * annual/monthly/daily target -- per the plan's Step 3, this always resolves exactly one target
 * instant, never an open-ended range.
 *
 * `annual` is anchored at the lunar year *named by* the target: `target.start` (e.g. `"2026"`) is
 * treated as lunar year 2026 itself -- per README point 4's "annual (流年) life palace" convention
 * (`conformance/ziwei-temporal/README.md`), the ordinary, "effectively undisputed" meaning of
 * "annual target 2026" is lunar year 2026, not "whichever lunar year Gregorian January 1st, 2026
 * happens to still be in" (which is *always* the previous lunar year -- Lunar New Year never falls
 * before mid/late January -- so anchoring at Gregorian Jan 1st would make every annual query
 * silently resolve the wrong year). The representative civil date used to query `.horoscope()` is
 * that lunar year's own Lunar New Year day, which is always inside the resulting window by
 * construction.
 *
 * `monthly`/`daily` still anchor at the *start* of their requested Gregorian period (month 1st, or
 * the exact requested day), mirroring `targetBounds`'s own `lower` bound (`temporal-types.ts`) --
 * a deliberate, documented convention choice for the rare case where a Gregorian month straddles a
 * lunar-month boundary internally. See this module's top-of-file docstring for why a bare
 * `TargetPeriodV2` cannot express finer disambiguation for `annual`/`monthly` granularities (its
 * precision is `YYYY`/`YYYY-MM`, never a full datetime).
 */
function resolveTargetWindow(target: TargetPeriodV2, timezone: string): ResolvedTargetWindow {
  if (target.start !== target.end) {
    throw new Error(
      `calculateZiweiTemporalProfile resolves exactly one target instant per the plan's Step 3; `
        + `got a range ${target.start}..${target.end}`,
    );
  }

  if (target.granularity === "annual") {
    const lunarYear = Number(target.start);
    const windowStart = lunarNewYearInstant(lunarYear, timezone);
    const windowEnd = lunarNewYearInstant(lunarYear + 1, timezone);
    const representative = windowStart.toZonedDateTimeISO(timezone);
    return {
      layer: "annual",
      representativeYear: representative.year, representativeMonth: representative.month, representativeDay: representative.day,
      windowStart, windowEnd,
    };
  }
  if (target.granularity === "monthly") {
    const [year, month] = target.start.split("-").map(Number) as [number, number];
    const window = lunarMonthWindow(year, month, 1, timezone);
    return {
      layer: "monthly", representativeYear: year, representativeMonth: month, representativeDay: 1,
      windowStart: window.start, windowEnd: window.end,
    };
  }
  if (target.granularity === "daily") {
    const [year, month, day] = target.start.split("-").map(Number) as [number, number, number];
    const window = civilDayWindow(year, month, day, timezone);
    return {
      layer: "daily", representativeYear: year, representativeMonth: month, representativeDay: day,
      windowStart: window.start, windowEnd: window.end,
    };
  }
  throw new Error(
    `calculateZiweiTemporalProfile only supports annual, monthly, or daily targets (the enclosing `
      + `long-cycle is computed automatically alongside them); got ${target.granularity}`,
  );
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * Calculates the canonical Ziwei temporal profile (enclosing long-cycle plus exactly one of
 * annual/monthly/daily) for `input.target`, per Task 4. Natal occurrences are derived purely from
 * the already-canonical `natal` profile; the enclosing long-cycle reuses Task 3's
 * `calculateZiweiLongCycleWindows` unmodified; the requested annual/monthly/daily layer calls the
 * pinned Zhongzhou `iztro` astrolabe's own `.horoscope()` method (the "approved Zhongzhou runtime
 * table" the plan's Interfaces section names) and converts its raw output into canonical IDs at
 * `temporal-adapter.ts`'s adapter boundary -- never exposing a library object, display label, or
 * library prose past that boundary.
 */
export async function calculateZiweiTemporalProfile(
  input: ZiweiTemporalCalculationInput,
): Promise<ZiweiTemporalProfileV1> {
  const resolved = resolveTargetWindow(input.target, input.timezone);
  const targetChartDate = `${resolved.representativeYear}-${pad(resolved.representativeMonth)}-${pad(resolved.representativeDay)}`;
  const targetTimeIndex = hourToTimeIndex(12);

  // Rebuild the SAME natal astrolabe `natal` was produced from -- `astro.bySolar` takes the
  // *birth* civil date/time-index, never the target's; only `.horoscope()` below takes the target.
  const birthZoned = Temporal.Instant.from(input.birthInstant).toZonedDateTimeISO(input.timezone);
  const birthChartDate = `${birthZoned.year}-${pad(birthZoned.month)}-${pad(birthZoned.day)}`;
  const birthTimeIndex = hourToTimeIndex(birthZoned.hour);

  const chart = buildZiweiAstrolabeForHoroscope({
    chartDate: birthChartDate,
    timeIndex: birthTimeIndex,
    gender: input.gender,
    dayBoundaryConvention: input.dayBoundaryConvention,
  });

  const natalLife = input.natal.palaces.find((palace) => palace.isLifePalace);
  const rebuiltLifeBranch = canonicalZiweiBranch(chart.earthlyBranchOfSoulPalace);
  if (!natalLife || rebuiltLifeBranch !== natalLife.branchId) {
    throw new Error(
      "Rebuilt Ziwei astrolabe's Life palace does not match the supplied natal profile -- "
        + "birthInstant/timezone/gender/dayBoundaryConvention must exactly match what produced `natal`.",
    );
  }

  const horoscope = chart.horoscope(targetChartDate, targetTimeIndex);
  const item = resolved.layer === "annual" ? horoscope.yearly
    : resolved.layer === "monthly" ? horoscope.monthly
      : horoscope.daily;
  const selfPalace = chart.palaces[item.index];
  if (!selfPalace) throw new Error(`Ziwei horoscope index ${item.index} does not name a natal palace.`);

  const selfOccurrence = buildTargetLayerSelfOccurrence({
    layer: resolved.layer,
    selfPalaceName: selfPalace.name,
    startInstant: resolved.windowStart.toString(),
    endInstant: resolved.windowEnd.toString(),
  });
  const transformations = resolveHoroscopeTransformations(
    { selfPalaceName: selfPalace.name, mutagenStarNames: item.mutagen },
    input.natal,
  );

  const longCycleTarget: TargetPeriodV2 = {
    start: String(resolved.representativeYear), end: String(resolved.representativeYear), granularity: "long-cycle",
  };
  // `calculateZiweiLongCycleWindows` resolves at whole-Gregorian-year granularity and can
  // legitimately return TWO decade occurrences when `resolved.representativeYear` straddles a
  // decade turnover (see `long-cycle.test.ts`'s own "2004 straddles the cycle 0/1 boundary" case).
  // The requested monthly/daily target is almost always a narrower window than the whole year, so
  // it may overlap only ONE of those two decades -- passing the other one through unfiltered would
  // fail `assertOccurrencesWithinTarget`'s "falls entirely outside the requested target period"
  // check below. Filter to only the decade(s) that actually overlap this target's own window.
  const longCycleOccurrences = calculateZiweiLongCycleWindows({
    birthInstant: input.birthInstant,
    timezone: input.timezone,
    fiveElementBureau: input.fiveElementBureau,
    direction: input.longCycleDirection,
    target: longCycleTarget,
  }).filter((occurrence) => instantRangesOverlap(
    Temporal.Instant.from(occurrence.startInstant), Temporal.Instant.from(occurrence.endInstant),
    resolved.windowStart, resolved.windowEnd,
  ));

  const natalOccurrences = buildNatalOccurrences(input.natal);
  const occurrences = [...natalOccurrences, ...longCycleOccurrences, selfOccurrence];
  const relationFacts = [
    ...deriveZiweiTemporalRelations(occurrences),
    ...buildTransformationOwnershipFacts({
      layer: resolved.layer,
      selfOccurrenceKey: selfOccurrence.occurrenceKey,
      natalOccurrenceKey: natalOccurrences[0]!.occurrenceKey,
      transformations,
    }),
  ];
  const natalCalculationDigest = await calculationDigest(input.natal);

  const profile: ZiweiTemporalProfileV1 = {
    schemaVersion: ZIWEI_TEMPORAL_PROFILE_SCHEMA_VERSION,
    system: "ziwei",
    natalCalculationDigest,
    schoolProfileId: ZIWEI_TEMPORAL_SCHOOL_PROFILE_ID,
    target: input.target,
    timezone: input.timezone,
    timeBasis: input.timeBasis,
    dayBoundaryConvention: input.dayBoundaryConvention,
    ageConventionId: ZIWEI_AGE_CONVENTION_ID,
    occurrences,
    relationFacts,
    provenance: input.natal.provenance,
  };

  return parseZiweiTemporalProfile(profile);
}

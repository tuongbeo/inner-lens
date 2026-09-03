import { Temporal } from "@js-temporal/polyfill";
import { Solar } from "lunar-typescript";

import { calculationDigest } from "../../interpretation/runtime/calculation-digest.js";
import type { TargetGranularity, TargetPeriodV2 } from "../../reports/v2-types.js";
import { parseCanonicalId } from "../../standards/canonical-id.js";
import { resolveBirthCivilDateTime } from "../../time/birth-civil-time.js";
import type { DayBoundaryConvention, TimeBasis } from "../../time/contracts.js";
import { normalizeSolarTime } from "../../time/solar-time-normalizer.js";
import { BaziCalculator } from "../bazi-calculator.js";
import { dayPillarWindow, liChunWindow, solarTermWindow } from "./solar-term-boundaries.js";
import { deriveTemporalRelations } from "./temporal-relations.js";
import {
  BAZI_TEMPORAL_PROFILE_SCHEMA_VERSION,
  parseBaziTemporalProfile,
  type BaziTemporalOccurrence,
  type BaziTemporalProfileV1,
} from "./temporal-types.js";
import type { BaziProfile, PillarIdentity } from "./types.js";

/**
 * Input `calculateBaziTemporalProfile` consumes: the already-computed canonical natal profile
 * (Task 1/2's `BaziProfile`), the subject's *exact normalized* birth instant, and a target
 * period. `birthInstant` MUST be the exact UTC instant equivalent of whatever *corrected*
 * civil datetime actually produced `natal` -- i.e. `SolarTimeAudit.corrected`, re-expressed as
 * an instant in `timezone` (`timeAudit.utcInstant` is the *original*, pre-correction instant
 * and is the wrong value here whenever `timeBasis` applied a true-solar-time shift). `gender`
 * and `dayBoundaryConvention` must also match what produced `natal`, since they feed the same
 * `lunar-typescript` `Yun`/`EightChar` recomputation this module performs to derive exact
 * luck-cycle boundaries (see `exactLuckCycleWindows`) -- the stems/branches themselves are
 * always taken from `natal.luckPillars`/`natal.pillars`, never recomputed, so this module can
 * never disagree with the natal calculator about *which* ganzhi is active, only about *when*.
 */
export interface BaziTemporalCalculationInput {
  readonly natal: BaziProfile;
  readonly birthInstant: string;
  readonly gender: "M" | "F";
  readonly timezone: string;
  readonly dayBoundaryConvention: DayBoundaryConvention;
  readonly timeBasis: TimeBasis;
  readonly target: TargetPeriodV2;
}

const CALENDAR_CONVENTION_ID = parseCanonicalId("common.calendar.gregorian.v1");
/** Sentinel "effectively forever" end bound for the single, unbounded natal occurrence. */
const NATAL_OCCURRENCE_SENTINEL_END = "9999-01-01T00:00:00Z";

function epoch(milliseconds: number): Temporal.Instant {
  return Temporal.Instant.fromEpochMilliseconds(milliseconds);
}

/**
 * Half-open `[lower, upper)` instant bounds for a `TargetPeriodV2`, mirroring
 * `temporal-types.ts`'s internal `targetBounds` exactly (same `Date.UTC` semantics) so every
 * occurrence this module emits is guaranteed to satisfy `parseBaziTemporalProfile`'s "every
 * non-natal occurrence must overlap the requested target period" check.
 */
function targetInstantBounds(target: TargetPeriodV2): { lower: Temporal.Instant; upper: Temporal.Instant } {
  if (target.granularity === "long-cycle" || target.granularity === "annual") {
    const startYear = Number(target.start);
    const endYear = Number(target.end);
    return { lower: epoch(Date.UTC(startYear, 0, 1)), upper: epoch(Date.UTC(endYear + 1, 0, 1)) };
  }
  if (target.granularity === "monthly") {
    const [startYear, startMonth] = target.start.split("-").map(Number) as [number, number];
    const [endYear, endMonth] = target.end.split("-").map(Number) as [number, number];
    return { lower: epoch(Date.UTC(startYear, startMonth - 1, 1)), upper: epoch(Date.UTC(endYear, endMonth, 1)) };
  }
  const [startYear, startMonth, startDay] = target.start.split("-").map(Number) as [number, number, number];
  const [endYear, endMonth, endDay] = target.end.split("-").map(Number) as [number, number, number];
  return { lower: epoch(Date.UTC(startYear, startMonth - 1, startDay)), upper: epoch(Date.UTC(endYear, endMonth - 1, endDay + 1)) };
}

interface Window {
  readonly start: Temporal.Instant;
  readonly end: Temporal.Instant;
}

/**
 * Walks `windowAt` forward from `lower`, collecting every window that overlaps `[lower, upper)`.
 * `windowAt` must return, for any instant, the exact half-open window containing it (as
 * `liChunWindow`/`solarTermWindow`/`dayPillarWindow` do); feeding a window's own `end` back in
 * reliably advances to the next window because every one of those functions treats its `start`
 * boundary as inclusive. A generous iteration cap guards against a misbehaving `windowAt`
 * looping forever rather than the (legitimate, if unusual) genuinely wide multi-year ranges
 * this is also used for.
 */
function collectWindows<T extends Window>(
  windowAt: (instant: Temporal.Instant) => T,
  lower: Temporal.Instant,
  upper: Temporal.Instant,
): T[] {
  const windows: T[] = [];
  let cursor = lower;
  const maxWindows = 4000;
  for (let iteration = 0; iteration < maxWindows; iteration += 1) {
    const window = windowAt(cursor);
    if (Temporal.Instant.compare(window.start, upper) >= 0) break;
    windows.push(window);
    if (Temporal.Instant.compare(window.end, upper) >= 0) break;
    cursor = window.end;
  }
  return windows;
}

export interface ExactLuckCycleWindow {
  readonly step: number;
  readonly stemId: PillarIdentity["stemId"];
  readonly branchId: PillarIdentity["branchId"];
  readonly start: Temporal.Instant;
  readonly end: Temporal.Instant;
}

/**
 * Recomputes `lunar-typescript`'s `Yun` (luck-period anchor) fresh from the birth instant to
 * get the *exact* first-luck-pillar start instant (`Yun#getStartSolar()`), then derives every
 * subsequent decade boundary via exact calendar-year addition in `timezone` -- the standard
 * Bazi convention that each luck pillar lasts exactly 10 calendar years from that anchor. The
 * stem/branch identity of each step is never recomputed here: it is taken verbatim from
 * `natal.luckPillars` (already canonical, already validated by
 * `assertCanonicalBaziLuckPillars`), so this function can only ever refine *when* a luck
 * pillar is active, never *which* pillar it is.
 */
export function exactLuckCycleWindows(input: {
  readonly natal: BaziProfile;
  readonly birthInstant: string;
  readonly timezone: string;
  readonly gender: "M" | "F";
  readonly dayBoundaryConvention: DayBoundaryConvention;
}): ExactLuckCycleWindow[] {
  const zoned = Temporal.Instant.from(input.birthInstant).toZonedDateTimeISO(input.timezone);
  const solar = Solar.fromYmdHms(zoned.year, zoned.month, zoned.day, zoned.hour, zoned.minute, zoned.second);
  const eightChar = solar.getLunar().getEightChar();
  eightChar.setSect(input.dayBoundaryConvention === "zi-hour-start" ? 1 : 2);
  const yun = eightChar.getYun(input.gender === "M" ? 1 : 0);
  const anchorSolar = yun.getStartSolar();
  const anchorZoned = Temporal.ZonedDateTime.from({
    timeZone: input.timezone,
    year: anchorSolar.getYear(), month: anchorSolar.getMonth(), day: anchorSolar.getDay(),
    hour: anchorSolar.getHour(), minute: anchorSolar.getMinute(), second: anchorSolar.getSecond(),
  });
  return input.natal.luckPillars.map((pillar) => ({
    step: pillar.step,
    stemId: pillar.stemId,
    branchId: pillar.branchId,
    start: anchorZoned.add({ years: 10 * (pillar.step - 1) }).toInstant(),
    end: anchorZoned.add({ years: 10 * pillar.step }).toInstant(),
  }));
}

function annualOccurrence(window: { start: Temporal.Instant; end: Temporal.Instant; yearPillar: PillarIdentity }): BaziTemporalOccurrence {
  const yearLabel = window.start.toZonedDateTimeISO("UTC").year;
  return {
    occurrenceKey: `annual-${yearLabel}`,
    layer: "annual",
    stemId: window.yearPillar.stemId,
    branchId: window.yearPillar.branchId,
    startInstant: window.start.toString(),
    endInstant: window.end.toString(),
  };
}

function monthlyOccurrence(window: ReturnType<typeof solarTermWindow>): BaziTemporalOccurrence {
  const yearLabel = window.start.instant.toZonedDateTimeISO("Asia/Shanghai").year;
  return {
    occurrenceKey: `monthly-${window.start.jieId}-${yearLabel}`,
    layer: "monthly",
    stemId: window.monthPillar.stemId,
    branchId: window.monthPillar.branchId,
    startInstant: window.start.instant.toString(),
    endInstant: window.end.instant.toString(),
  };
}

function dailyOccurrence(window: ReturnType<typeof dayPillarWindow>, timezone: string): BaziTemporalOccurrence {
  const localDate = window.start.toZonedDateTimeISO(timezone).toPlainDate().toString();
  return {
    occurrenceKey: `daily-${localDate}`,
    layer: "daily",
    stemId: window.dayPillar.stemId,
    branchId: window.dayPillar.branchId,
    startInstant: window.start.toString(),
    endInstant: window.end.toString(),
  };
}

/** Layers strictly coarser than or equal to the requested target granularity are always emitted; finer layers never are. */
const GRANULARITY_RANK: Record<TargetGranularity, number> = { "long-cycle": 0, annual: 1, monthly: 2, daily: 3, "casting-moment": 4 };

/**
 * Calculates the exact Bazi temporal profile (long-cycle/annual/monthly/daily occurrences) for
 * `input.target`, per the plan's Task 3. Uses `Temporal.Instant`/`Temporal.ZonedDateTime` for
 * every comparison; `lunar-typescript` term outputs are converted to `Temporal.Instant` and
 * canonical stem/branch IDs exactly once, at `./solar-term-boundaries.ts`'s adapter boundary.
 * Never infers the target from `Date.now()` -- every instant here is either `input.birthInstant`
 * or derived from `input.target`.
 */
export async function calculateBaziTemporalProfile(input: BaziTemporalCalculationInput): Promise<BaziTemporalProfileV1> {
  if (input.target.granularity === "casting-moment") {
    throw new Error("Bazi never emits a casting-moment target; that granularity belongs to Liuyao only.");
  }
  const dayMaster = input.natal.pillars.find((pillar) => pillar.position === "day");
  if (!dayMaster) throw new Error("Bazi temporal calculation requires a natal profile with a day pillar.");

  const natalCalculationDigest = await calculationDigest(input.natal);
  const { lower, upper } = targetInstantBounds(input.target);
  const requestedRank = GRANULARITY_RANK[input.target.granularity];

  const occurrences: BaziTemporalOccurrence[] = [
    {
      occurrenceKey: "natal-day-pillar",
      layer: "natal",
      stemId: dayMaster.stemId,
      branchId: dayMaster.branchId,
      startInstant: input.birthInstant,
      endInstant: NATAL_OCCURRENCE_SENTINEL_END,
    },
  ];

  const luckWindows = exactLuckCycleWindows(input);
  for (const window of luckWindows) {
    if (Temporal.Instant.compare(window.start, upper) < 0 && Temporal.Instant.compare(lower, window.end) < 0) {
      occurrences.push({
        occurrenceKey: `long-cycle-${window.step}`,
        layer: "long-cycle",
        stemId: window.stemId,
        branchId: window.branchId,
        startInstant: window.start.toString(),
        endInstant: window.end.toString(),
      });
    }
  }

  if (requestedRank >= GRANULARITY_RANK.annual) {
    for (const window of collectWindows((instant) => liChunWindow(instant), lower, upper)) {
      occurrences.push(annualOccurrence(window));
    }
  }
  if (requestedRank >= GRANULARITY_RANK.monthly) {
    const wrapped = collectWindows(
      (instant) => {
        const window = solarTermWindow(instant, input.timezone);
        return { start: window.start.instant, end: window.end.instant, window };
      },
      lower,
      upper,
    );
    for (const { window } of wrapped) occurrences.push(monthlyOccurrence(window));
  }
  if (requestedRank >= GRANULARITY_RANK.daily) {
    for (const window of collectWindows((instant) => dayPillarWindow(instant, input.timezone, input.dayBoundaryConvention), lower, upper)) {
      occurrences.push(dailyOccurrence(window, input.timezone));
    }
  }

  const profile: BaziTemporalProfileV1 = {
    schemaVersion: BAZI_TEMPORAL_PROFILE_SCHEMA_VERSION,
    system: "bazi",
    natalCalculationDigest,
    schoolProfileId: input.natal.schoolProfileId,
    target: input.target,
    timeBasis: input.timeBasis,
    timezone: input.timezone,
    dayBoundaryConvention: input.dayBoundaryConvention,
    calendarConventionId: CALENDAR_CONVENTION_ID,
    occurrences,
    // Task 4: occurrence-aware temporal relations (combinations, clashes, punishments, harm,
    // trines, stem combinations, and the stem-control cycle) derived purely from `occurrences`.
    relationFacts: deriveTemporalRelations(occurrences),
    provenance: input.natal.provenance,
  };

  return parseBaziTemporalProfile(profile);
}

// --- Thin wrappers below exist only to support the differential/regression tests named in the
// plan (Task 3 Step 1's exact snippet, and test/bazi/temporal-differential.test.ts). They fix a
// single sample subject so callers need only supply an instant or year range. Production
// integration should call `calculateBaziTemporalProfile` directly with a real natal profile and
// exact normalized birth instant, never these fixed-subject conveniences.

const SAMPLE_WRAPPER_BIRTH = Object.freeze({
  birthDate: "2000-08-01",
  birthTime: "16:54",
  timezone: "Asia/Ho_Chi_Minh",
  gender: "M" as const,
});

async function sampleWrapperContext(): Promise<Omit<BaziTemporalCalculationInput, "target">> {
  const natal = (await new BaziCalculator().calculate({
    system: "bazi",
    birth: SAMPLE_WRAPPER_BIRTH,
  })) as BaziProfile;
  const civil = resolveBirthCivilDateTime(SAMPLE_WRAPPER_BIRTH);
  const audit = normalizeSolarTime({ civilDateTime: civil, timezone: SAMPLE_WRAPPER_BIRTH.timezone, timeBasis: "civil" });
  return {
    natal,
    birthInstant: audit.utcInstant,
    gender: SAMPLE_WRAPPER_BIRTH.gender,
    timezone: SAMPLE_WRAPPER_BIRTH.timezone,
    dayBoundaryConvention: "civil-midnight",
    timeBasis: "civil",
  };
}

/**
 * The temporal profile *at* an exact instant: every layer's occurrences are narrowed to the
 * single one (per layer) whose half-open window actually contains `instant`, so `annual(...)`
 * (and equivalents for other layers) unambiguously answer "what pillar is active right now",
 * even when `instant` falls on the same calendar day as a Jie/Li-Chun boundary crossing.
 */
export async function calculateAt(instant: string): Promise<BaziTemporalProfileV1> {
  const context = await sampleWrapperContext();
  const targetInstant = Temporal.Instant.from(instant);
  const dateLabel = targetInstant.toZonedDateTimeISO("UTC").toPlainDate().toString();
  const profile = await calculateBaziTemporalProfile({
    ...context,
    target: { start: dateLabel, end: dateLabel, granularity: "daily" },
  });
  const occurrences = profile.occurrences.filter((occurrence) => {
    const start = Temporal.Instant.from(occurrence.startInstant);
    const end = Temporal.Instant.from(occurrence.endInstant);
    return Temporal.Instant.compare(start, targetInstant) <= 0 && Temporal.Instant.compare(targetInstant, end) < 0;
  });
  return { ...profile, occurrences };
}

/** The single "annual" occurrence in `profile`; throws if a caller asks for one that was never emitted. */
export function annual(profile: BaziTemporalProfileV1): BaziTemporalOccurrence {
  const occurrence = profile.occurrences.find((candidate) => candidate.layer === "annual");
  if (!occurrence) throw new Error("Bazi temporal profile has no annual occurrence.");
  return occurrence;
}

/** The sample subject's temporal profile across a `[startYear, endYear]` range at `granularity`. */
export async function calculateRange(
  startYear: string,
  endYear: string,
  granularity: TargetGranularity,
): Promise<BaziTemporalProfileV1> {
  const context = await sampleWrapperContext();
  return calculateBaziTemporalProfile({ ...context, target: { start: startYear, end: endYear, granularity } });
}

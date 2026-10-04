import { Temporal } from "@js-temporal/polyfill";
import { Lunar, Solar } from "lunar-typescript";

import type { CanonicalId } from "../../standards/canonical-id.js";
import type { SourceRef } from "../../standards/types.js";
import { ziweiStaticTables } from "./static-tables.js";

/**
 * Canonical ID for the Zhongzhou age convention Task 3 actually implements: nominal (虚岁) age,
 * bumped at each Lunar New Year, used to locate the active decade window. See the module
 * docstring below for the full grounding investigation and why this -- not a birthday-anniversary
 * or civil-age convention -- is what "resolveZiweiAge"/"calculateZiweiLongCycleWindows" use to
 * decide *which* decade is active and *when* it turns over. Sourced from
 * `ziweiStaticTables.ageConventions` rather than re-parsed here, so the identity record and the
 * ID this module actually returns can never drift apart.
 */
export const ZIWEI_AGE_CONVENTION_ID: CanonicalId = ziweiStaticTables.ageConventions[0].id;

/**
 * Provenance for the age-convention grounding: iztro's own already-in-production `ageDivide:
 * "normal"` / `yearDivide: "normal"` / `horoscopeDivide: "normal"` configuration (locked in
 * `src/calculators/ziwei-calculator.ts`'s `configurePinnedIztroDefaults`, under the
 * `algorithm: "zhongzhou"` variant this whole plan targets) and the exact decade-lookup algorithm
 * this produces. Both locators point at the same pinned `iztro@2.5.8` tag revision the natal
 * calculator's own `PROVENANCE`/`ziweiStaticTables.sourceLock` already cite -- no new source is
 * introduced, only a new locator into source code already reviewed and pinned for this system.
 */
export const ZIWEI_AGE_CONVENTION_PROVENANCE: readonly SourceRef[] = [
  {
    sourceId: "iztro",
    locator:
      "tag:2.5.8@9d39f1743bf31c2b3c635c9b9556215d9c90ee2c/src/astro/FunctionalAstrolabe.ts "
      + "(_getHoroscopeBySolarDate: nominalAge = lunarYear(target) - lunarYear(birth) [+1 under "
      + "ageDivide 'normal'], then `decadalIndex` is the first palace whose static `decadal.range` "
      + "contains that nominalAge)",
    revision: "9d39f1743bf31c2b3c635c9b9556215d9c90ee2c",
    note:
      "Compiled npm lib (lib/astro/FunctionalAstrolabe.js) read directly since the erased tag-only "
      + "TypeScript source for this file was not separately hash-locked; behavior confirmed by "
      + "reading the shipped, currently-executing JS iztro@2.5.8 actually runs. `ageDivide: "
      + "\"normal\"` is the exact config `ziwei-calculator.ts`'s `configurePinnedIztroDefaults` "
      + "already applies to every Inner Lens Ziwei chart, so this is iztro's real, already-active "
      + "behavior for this system -- not a hypothetical alternative config.",
  },
  {
    sourceId: "iztro",
    locator:
      "tag:2.5.8@9d39f1743bf31c2b3c635c9b9556215d9c90ee2c/src/astro/palace.ts "
      + "(getHoroscope: decadal.range = [fiveElementBureau + 10*cycleIndex, fiveElementBureau + "
      + "10*cycleIndex + 9], independent of the algorithm/age-divide config)",
    revision: "9d39f1743bf31c2b3c635c9b9556215d9c90ee2c",
    note:
      "Compiled npm lib (lib/astro/palace.js) read directly for the same reason as above. This is "
      + "the static per-cycle age-window table -- the part of the convention that is NOT in "
      + "dispute (matches the independent oracle's `windows` fixtures exactly; see "
      + "conformance/ziwei-temporal/approved-cases.json).",
  },
];

export type ZiweiLongCycleDirection = "forward" | "backward";

export interface ZiweiAgeConventionInput {
  /** Exact normalized birth instant (ISO 8601, any offset -- parsed via `Temporal.Instant`). */
  readonly birthInstant: string;
  /** The instant to resolve ages/cycle at (ISO 8601). */
  readonly targetInstant: string;
  /** IANA timezone identifier used to derive the civil calendar date on both sides. */
  readonly timezone: string;
  /** The natal chart's five-element bureau number (2-6); the first decade's starting age. */
  readonly fiveElementBureau: number;
}

export interface ZiweiAgeResult {
  /** Ordinary solar/Gregorian age in whole years, bumped at civil midnight of the birthday
   *  anniversary. This is a generic calendar fact, not a Zi Wei Dou Shu school convention -- there
   *  is no "Zhongzhou" ruling to ground here because there is no competing convention for what
   *  "civil age" means. */
  readonly civilAge: number;
  /** Nominal (虚岁) age: bumped by exactly 1 at every Lunar New Year, regardless of the subject's
   *  own birth month/day. Grounded in iztro's actual `ageDivide: "normal"` behavior (see
   *  `ZIWEI_AGE_CONVENTION_PROVENANCE`). This is the age axis `cycleIndex` below is resolved
   *  against, matching iztro's real decade-lookup algorithm. */
  readonly traditionalAge: number;
  /** Which decade (0-9, first decade at `fiveElementBureau` through `fiveElementBureau + 9`) the
   *  subject's `traditionalAge` falls into at `targetInstant`. */
  readonly cycleIndex: number;
  readonly ageConventionId: CanonicalId;
}

/**
 * Thrown when a requested age/cycle fact is not covered by an approved Zhongzhou boundary rule.
 * Per the Task 3 brief's Step 4, this is a correct, expected outcome for ages before the first
 * decade (童限, "childhood span") -- iztro computes those via an entirely separate palace-sequence
 * rule (`财帛/疾厄/夫妻/福德/官禄` in fixed order, keyed by raw nominal age 1-6) that this module
 * does not attempt to independently verify/ground (out of scope for this module; see
 * `MAX_MODELED_CYCLES` and the age range it bounds), and for ages past the tenth decade (回头大限,
 * "returning cycle"), which is a distinct, separately-disputed convention this module also does
 * not model.
 */
export class ZiweiAgeConventionUnavailableError extends Error {
  readonly code = "ZIWEI_AGE_CONVENTION_UNAVAILABLE" as const;

  constructor(message: string) {
    super(message);
    this.name = "ZiweiAgeConventionUnavailableError";
  }
}

const MAX_MODELED_CYCLES = 10;

function assertValidBureau(fiveElementBureau: number): void {
  if (!Number.isInteger(fiveElementBureau) || fiveElementBureau < 2 || fiveElementBureau > 6) {
    throw new Error(`Ziwei five-element bureau must be an integer 2-6, got ${fiveElementBureau}`);
  }
}

function civilDate(instant: string, timezone: string): Temporal.PlainDate {
  return Temporal.Instant.from(instant).toZonedDateTimeISO(timezone).toPlainDate();
}

/**
 * Solar/Gregorian age in whole years: the ordinary, school-independent definition of "age" --
 * bumped at civil midnight of the birthday anniversary date in `timezone`, regardless of the
 * subject's exact birth clock time. No Zi Wei Dou Shu-specific ruling is needed here (see
 * `ZiweiAgeResult.civilAge`'s docstring); this matches
 * `conformance/ziwei-temporal/approved-cases.json`'s `age-boundary` fixtures exactly.
 */
export function resolveCivilAge(birthInstant: string, targetInstant: string, timezone: string): number {
  const birth = civilDate(birthInstant, timezone);
  const target = civilDate(targetInstant, timezone);
  let age = target.year - birth.year;
  if (target.month < birth.month || (target.month === birth.month && target.day < birth.day)) {
    age -= 1;
  }
  return age;
}

/** The Chinese lunar calendar year number for the civil calendar date `instant` resolves to in
 *  `timezone`, via `lunar-typescript`'s `Solar.getLunar()` -- the same conversion `iztro` performs
 *  internally (via its own `lunar-lite` dependency) for `nominalAge`. `lunar-typescript` is used
 *  here rather than reaching into iztro's private `lunar-lite` dependency (never part of iztro's
 *  public API, and not a direct Inner Lens dependency) because `lunar-typescript` is already an
 *  approved, pinned Inner Lens dependency used for exactly this kind of calendar-boundary work
 *  (see `bazi/temporal-calculator.ts`), and both libraries compute the same well-established,
 *  astronomically-defined Chinese lunar calendar -- there is no Ziwei-specific rule at stake in
 *  which calendar-conversion library performs this step. */
function lunarYearOf(instant: string, timezone: string): number {
  const date = civilDate(instant, timezone);
  return Solar.fromYmd(date.year, date.month, date.day).getLunar().getYear();
}

/**
 * Nominal (虚岁) age: bumped by exactly 1 at every Lunar New Year, regardless of the subject's own
 * birth month/day -- grounded in iztro's `ageDivide: "normal"` behavior (see
 * `ZIWEI_AGE_CONVENTION_PROVENANCE`). Matches
 * `conformance/ziwei-temporal/approved-cases.json`'s `acceptance-1991-nominal-age-lunar-new-year-
 * boundary` and `acceptance-1991-civil-age-birthday-boundary` fixtures (`nominalAge` field)
 * exactly for the plan's 1991 acceptance chart.
 */
export function resolveTraditionalAge(birthInstant: string, targetInstant: string, timezone: string): number {
  return lunarYearOf(targetInstant, timezone) - lunarYearOf(birthInstant, timezone) + 1;
}

/**
 * The exact instant nominal age first reaches `nominalAge` for a subject born at `birthInstant`:
 * the local civil midnight (in `timezone`) of the Lunar New Year that begins the lunar year
 * `lunarYearOf(birthInstant) + nominalAge - 1`. This is the exact activation instant
 * `calculateZiweiLongCycleWindows` uses for every decade boundary it emits.
 */
export function instantOfTraditionalAge(
  birthInstant: string,
  nominalAge: number,
  timezone: string,
): Temporal.Instant {
  const targetLunarYear = lunarYearOf(birthInstant, timezone) + nominalAge - 1;
  // Day 1 of lunar month 1 of `targetLunarYear` is Lunar New Year's day itself.
  const lunarNewYearSolar = Lunar.fromYmd(targetLunarYear, 1, 1).getSolar();
  return Temporal.PlainDate.from({
    year: lunarNewYearSolar.getYear(),
    month: lunarNewYearSolar.getMonth(),
    day: lunarNewYearSolar.getDay(),
  }).toZonedDateTime({ timeZone: timezone, plainTime: "00:00:00" }).toInstant();
}

/**
 * Which decade (0-9) a given nominal age falls into for a natal chart whose first decade starts
 * at `fiveElementBureau`. Throws `ZiweiAgeConventionUnavailableError` for ages this module does
 * not model (see that error's docstring): below the first decade (童限) or past the tenth (回头
 * 大限).
 */
export function cycleIndexForTraditionalAge(fiveElementBureau: number, traditionalAge: number): number {
  assertValidBureau(fiveElementBureau);
  if (traditionalAge < fiveElementBureau) {
    throw new ZiweiAgeConventionUnavailableError(
      `Nominal age ${traditionalAge} is below the first Ziwei decade's starting age `
        + `${fiveElementBureau} (童限/childhood span). No approved Zhongzhou boundary rule for the `
        + "pre-decade age span is implemented; see ZiweiAgeConventionUnavailableError's docstring.",
    );
  }
  const cycleIndex = Math.floor((traditionalAge - fiveElementBureau) / 10);
  if (cycleIndex >= MAX_MODELED_CYCLES) {
    throw new ZiweiAgeConventionUnavailableError(
      `Nominal age ${traditionalAge} falls past the tenth modeled Ziwei decade (回头大限/returning `
        + "cycle). No approved Zhongzhou boundary rule for a repeated cycle is implemented.",
    );
  }
  return cycleIndex;
}

/**
 * Resolves civil age, nominal (虚岁) age, and the active long-cycle (decade) index for
 * `input.targetInstant`, keeping all three as distinct fields (never conflating a displayed
 * `36-45` range with the underlying nominal-age arithmetic). Throws
 * `ZiweiAgeConventionUnavailableError` when `cycleIndex` cannot be resolved (see
 * `cycleIndexForTraditionalAge`); `civilAge`/`traditionalAge` are always resolvable on their own
 * since neither needs a decade-table lookup.
 */
export function resolveZiweiAge(input: ZiweiAgeConventionInput): ZiweiAgeResult {
  assertValidBureau(input.fiveElementBureau);
  const civilAge = resolveCivilAge(input.birthInstant, input.targetInstant, input.timezone);
  const traditionalAge = resolveTraditionalAge(input.birthInstant, input.targetInstant, input.timezone);
  const cycleIndex = cycleIndexForTraditionalAge(input.fiveElementBureau, traditionalAge);
  return { civilAge, traditionalAge, cycleIndex, ageConventionId: ZIWEI_AGE_CONVENTION_ID };
}

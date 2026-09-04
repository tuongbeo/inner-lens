import { Temporal } from "@js-temporal/polyfill";

import type { TargetPeriodV2 } from "../../reports/v2-types.js";
import type { CanonicalId } from "../../standards/canonical-id.js";
import {
  instantOfTraditionalAge,
  resolveTraditionalAge,
  ZIWEI_AGE_CONVENTION_ID,
  ZiweiAgeConventionUnavailableError,
  type ZiweiLongCycleDirection,
} from "./age-convention.js";
import { ziweiStaticTables } from "./static-tables.js";
import type { ZiweiTemporalOccurrence } from "./temporal-types.js";

const DECADAL_SCOPE_ID: CanonicalId = ziweiStaticTables.scopes.find(
  (scope) => scope.id === "ziwei.star-scope.decadal",
)!.id;

/**
 * The fixed sequence of palace *types* one step forward of Life (i.e. `PALACE_ORDER[0]` is always
 * Life, regardless of which physical branch Life occupies). This is `ziweiStaticTables.palaces`
 * verbatim -- already ordered this way for every other Ziwei module -- re-exported under a local
 * name only for readability below.
 */
const PALACE_ORDER: readonly CanonicalId[] = ziweiStaticTables.palaces.map((palace) => palace.id);

/**
 * One static long-cycle (decade) window: which palace type is active for cycle `cycleIndex`, and
 * the inclusive nominal-age range (`ageStart`-`ageEnd`) it covers. Pure numeric/identity facts --
 * no instant boundaries -- matching `conformance/ziwei-temporal/approved-cases.json`'s
 * `long-cycle` fixture `windows` shape exactly.
 *
 * The `cycleIndex -> PALACE_ORDER` mapping below was reverse-engineered empirically from those
 * approved fixtures (both directions, all 10 cycles each), not assumed: for `longCycleDirection:
 * "backward"` cycle `i` maps to `PALACE_ORDER[i]` (increasing index); for `"forward"` it maps to
 * `PALACE_ORDER[(12 - i) % 12]` (decreasing index, wrapping through Life). This matches iztro's
 * own `getHoroscope` (`palace.ts`): `idx = soulIndex + i` when the gender/year-stem yin-yang parity
 * agree (their "順"/forward-through-branches case) and `idx = soulIndex - i` otherwise -- which is
 * the *opposite* rotational sense from `PALACE_ORDER`'s own definition (that array is itself
 * already listed in the "backward-through-branches" sense relative to Life), so "forward" cycling
 * through *branches* is "decreasing index" cycling through `PALACE_ORDER`'s *palace-type* array.
 */
export interface ZiweiLongCycleWindow {
  readonly cycleIndex: number;
  readonly ageStart: number;
  readonly ageEnd: number;
  readonly palaceId: CanonicalId;
}

function palaceForCycle(direction: ZiweiLongCycleDirection, cycleIndex: number): CanonicalId {
  const index = direction === "backward" ? cycleIndex % 12 : (12 - cycleIndex) % 12;
  return PALACE_ORDER[index]!;
}

/**
 * The full, static 10-decade table for a natal chart with the given five-element bureau and long-
 * cycle direction: nominal-age ranges `[bureau, bureau+9], [bureau+10, bureau+19], ...` (iztro's
 * `getHoroscope`/`palace.ts`; see `age-convention.ts`'s `ZIWEI_AGE_CONVENTION_PROVENANCE`) each
 * paired with the palace occupying it. Matches
 * `conformance/ziwei-temporal/approved-cases.json`'s `acceptance-1991-02-01-{male,female}-long-
 * cycle` fixtures exactly.
 */
export function longCycleWindowTable(
  fiveElementBureau: number,
  direction: ZiweiLongCycleDirection,
): ZiweiLongCycleWindow[] {
  const windows: ZiweiLongCycleWindow[] = [];
  for (let cycleIndex = 0; cycleIndex < 10; cycleIndex += 1) {
    const ageStart = fiveElementBureau + 10 * cycleIndex;
    windows.push({
      cycleIndex,
      ageStart,
      ageEnd: ageStart + 9,
      palaceId: palaceForCycle(direction, cycleIndex),
    });
  }
  return windows;
}

export interface ZiweiLongCycleCalculationInput {
  readonly birthInstant: string;
  readonly timezone: string;
  readonly fiveElementBureau: number;
  readonly direction: ZiweiLongCycleDirection;
  readonly target: TargetPeriodV2;
}

/** Half-open `[lower, upper)` instant bounds for a `long-cycle` target period, mirroring
 *  `ziwei/temporal-types.ts`'s internal `targetBounds` (year-only granularity). */
function targetInstantBounds(target: TargetPeriodV2): { lower: Temporal.Instant; upper: Temporal.Instant } {
  if (target.granularity !== "long-cycle") {
    throw new Error(
      `calculateZiweiLongCycleWindows only supports the "long-cycle" target granularity, got `
        + target.granularity,
    );
  }
  const startYear = Number(target.start);
  const endYear = Number(target.end);
  return {
    lower: Temporal.Instant.fromEpochMilliseconds(Date.UTC(startYear, 0, 1)),
    upper: Temporal.Instant.fromEpochMilliseconds(Date.UTC(endYear + 1, 0, 1)),
  };
}

/**
 * Calculates the long-cycle (decade/大限) `ZiweiTemporalOccurrence`s overlapping `input.target`,
 * per Task 3. Each occurrence's `[startInstant, endInstant)` is the exact Lunar-New-Year-anchored
 * nominal-age boundary (see `age-convention.ts#instantOfTraditionalAge`) -- never a birthday
 * anniversary, January 1st, or any other unconfirmed convention. All ten modeled decades are
 * always well-defined (childhood span, 童限, is simply not one of these ten windows -- see
 * `longCycleWindowTable`); `ZiweiAgeConventionUnavailableError` is reserved for
 * `resolveZiweiAge`'s per-instant lookup, which can legitimately be asked about an age this module
 * does not model.
 */
export function calculateZiweiLongCycleWindows(
  input: ZiweiLongCycleCalculationInput,
): ZiweiTemporalOccurrence[] {
  const { lower, upper } = targetInstantBounds(input.target);
  const table = longCycleWindowTable(input.fiveElementBureau, input.direction);
  const occurrences: ZiweiTemporalOccurrence[] = [];

  for (const window of table) {
    const start = instantOfTraditionalAge(input.birthInstant, window.ageStart, input.timezone);
    const end = instantOfTraditionalAge(input.birthInstant, window.ageEnd + 1, input.timezone);

    if (Temporal.Instant.compare(start, upper) >= 0 || Temporal.Instant.compare(end, lower) <= 0) {
      continue;
    }

    occurrences.push({
      occurrenceKey: `long-cycle-${window.cycleIndex}`,
      layer: "long-cycle",
      startInstant: start.toString(),
      endInstant: end.toString(),
      palaceId: window.palaceId,
      scopeIds: [DECADAL_SCOPE_ID],
    });
  }

  return occurrences;
}

/**
 * Convenience re-export so a caller resolving one exact instant's active cycle can do so via this
 * module alone, without also importing `age-convention.ts` directly. Delegates entirely to
 * `resolveTraditionalAge`/`ZIWEI_AGE_CONVENTION_ID` -- see that module for the full grounding.
 */
export { ZIWEI_AGE_CONVENTION_ID, ZiweiAgeConventionUnavailableError, resolveTraditionalAge };

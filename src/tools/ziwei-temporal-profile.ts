import { z } from "zod";

import { validateZiweiProfile } from "../calculators/ziwei/runtime-contract.js";
import {
  calculateZiweiTemporalProfile,
  type ZiweiTemporalCalculationInput,
} from "../calculators/ziwei/temporal-calculator.js";
import type { ZiweiLongCycleDirection } from "../calculators/ziwei/age-convention.js";
import type { ZiweiProfile } from "../calculators/ziwei/types.js";
import { targetPeriodSchema } from "../interpretation/runtime/contracts.js";
import { dayBoundaryConventions, timeBases, type DayBoundaryConvention, type TimeBasis } from "../time/contracts.js";

/**
 * `calculateZiweiTemporalProfile` (Task 4) resolves exactly one requested annual/monthly/daily
 * instant -- the enclosing long-cycle window is always computed automatically alongside it -- and
 * rejects a `long-cycle`/`casting-moment` granularity or a multi-instant range outright (see
 * `temporal-calculator.ts#resolveTargetWindow`). Layering that restriction on top of the shared
 * `targetPeriodSchema` (rather than replacing it) keeps this tool on the same reviewed
 * `targetPeriodSemanticIssues` validation path every other target-period-accepting request schema
 * uses -- including its `MAX_ANNUAL_TARGET_SPAN_YEARS` denial-of-service cap -- instead of
 * inventing a second, unreviewed one.
 */
const ziweiTemporalTargetPeriodSchema = targetPeriodSchema.superRefine((target, context) => {
  if (target.granularity !== "annual" && target.granularity !== "monthly" && target.granularity !== "daily") {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: `calculate_ziwei_temporal_profile only accepts annual, monthly, or daily target periods `
        + `(the enclosing long-cycle window is computed automatically alongside them); got ${target.granularity}.`,
    });
    return;
  }
  if (target.start !== target.end) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "calculate_ziwei_temporal_profile resolves exactly one target instant per request; "
        + "start and end must be identical (never a multi-instant range).",
    });
  }
});

export const ziweiTemporalInputSchema = {
  ziweiProfile: z.record(z.unknown()).describe("The exact canonical Ziwei profile returned by generate_personal_profile for system=ziwei in this current conversation (its full result, including the confirmed birth-time metadata), never reconstructed from memory or another chat. A profile calculated without a confirmed timezone has no exact birth instant and is rejected."),
  targetPeriod: ziweiTemporalTargetPeriodSchema.describe("The exact requested target instant. Precision must match granularity (annual uses YYYY, monthly uses YYYY-MM, daily uses YYYY-MM-DD) and start must equal end -- the enclosing long-cycle window is always resolved automatically alongside the requested layer."),
};

export const ziweiTemporalRequestSchema = z.object(ziweiTemporalInputSchema).strict();

export const ziweiTemporalOutputSchema = {
  schemaVersion: z.literal("omds.ziwei-temporal-profile.v1"),
  system: z.literal("ziwei"),
  natalCalculationDigest: z.string(),
  schoolProfileId: z.literal("ziwei.school.zhongzhou.v1"),
  target: z.object({ start: z.string(), end: z.string(), granularity: z.string() }),
  timezone: z.string(),
  timeBasis: z.enum(timeBases),
  dayBoundaryConvention: z.enum(dayBoundaryConventions),
  ageConventionId: z.string(),
  occurrences: z.array(z.record(z.unknown())).describe("Exact palace/star/transformation occupancies, bounded by half-open instant ranges, at natal/long-cycle/annual/monthly/daily layers. Deterministic facts only -- never favorable, adverse, or force-of-effect claims."),
  relationFacts: z.array(z.record(z.unknown())).describe("Occurrence-aware structural relations (palace co-location, opposition, approved three-directions/four-rectifications membership, transformation ownership, temporal-to-natal activation) among occurrences. Never a favorability or outcome claim."),
  provenance: z.array(z.record(z.unknown())),
};

/**
 * Machine-readable error codes this tool returns, per the plan's Step 3. Embedded as a `"CODE:
 * message"` prefix on the returned `content[0].text` -- mirroring `prepare-interpretation.ts`'s
 * established `PREPARATION_UNAVAILABLE: ...` precedent for this exact envelope shape -- rather
 * than adding a separate structured field only error results would carry.
 *
 * - `ZIWEI_TEMPORAL_INPUT_INVALID`: the request itself (`ziweiProfile`/`targetPeriod` shape,
 *   granularity, precision, or range) failed schema validation before anything was read from the
 *   supplied profile.
 * - `ZIWEI_TEMPORAL_ORACLE_MISSING`: the schema-valid request was read, but the supplied natal
 *   profile itself does not carry the oracle-backed data this calculation requires -- an invalid
 *   canonical envelope, a missing confirmed birth instant/gender/timezone/day-boundary-convention/
 *   time-basis, or a natal decade table that disagrees with itself (see
 *   `assertConsistentFiveElementBureau` below).
 * - `ZIWEI_TEMPORAL_UNAVAILABLE`: extraction succeeded (the derived inputs looked internally
 *   consistent), but `calculateZiweiTemporalProfile` itself could not produce a temporal profile
 *   from them (e.g. the rebuilt astrolabe's Life palace does not match the supplied natal profile).
 */
export const ZIWEI_TEMPORAL_INPUT_INVALID = "ZIWEI_TEMPORAL_INPUT_INVALID";
export const ZIWEI_TEMPORAL_ORACLE_MISSING = "ZIWEI_TEMPORAL_ORACLE_MISSING";
export const ZIWEI_TEMPORAL_UNAVAILABLE = "ZIWEI_TEMPORAL_UNAVAILABLE";
type ZiweiTemporalErrorCode =
  | typeof ZIWEI_TEMPORAL_INPUT_INVALID
  | typeof ZIWEI_TEMPORAL_ORACLE_MISSING
  | typeof ZIWEI_TEMPORAL_UNAVAILABLE;

/** User-safe: never leaks a raw stack trace or internal exception detail to the MCP client. */
function userSafeErrorResult(code: ZiweiTemporalErrorCode, message: string) {
  return { content: [{ type: "text" as const, text: `${code}: ${message}` }], isError: true as const };
}

const GENERIC_INPUT_SHAPE_ERROR = "ziweiProfile (the exact current-conversation canonical Ziwei profile) and targetPeriod (start, end, granularity matching precision) are required.";

/**
 * Mirrors `bazi-temporal.ts`'s identical helper: `targetPeriodSchema`'s `superRefine` issues
 * (including this module's own granularity/single-instant refinement above and the shared
 * `targetPeriodSemanticIssues` checks it wraps) already carry a specific, user-legible reason, so
 * that reason is surfaced instead of the generic input-shape message whenever one is present.
 */
function requestValidationErrorMessage(error: unknown): string {
  if (error instanceof z.ZodError) {
    const customMessages = error.issues
      .filter((issue) => issue.code === "custom")
      .map((issue) => issue.message);
    if (customMessages.length > 0) {
      return `Invalid input: ${customMessages.join("; ")}`;
    }
  }
  return `Invalid input: ${GENERIC_INPUT_SHAPE_ERROR}`;
}

/**
 * The exact zh-CN five-element-bureau labels iztro's pinned `algorithm: "zhongzhou"` chart always
 * emits (see `configurePinnedIztroDefaults` in `ziwei-calculator.ts`, which always passes the
 * `"zh-CN"` locale) -- confirmed against iztro@2.5.8's own pinned
 * `src/i18n/locales/zh-CN/fiveElementsClass.ts` source. Not read from `iztro`'s public runtime
 * exports because that table is internal to its i18n layer; mirrors `canonical-adapter.ts`'s own
 * hardcoded `STEM_IDS`/`BRANCH_IDS` Chinese-label maps for the same reason. Used only as a
 * secondary cross-check below (`assertConsistentFiveElementBureau`) -- the primary, authoritative
 * source of `fiveElementBureau` is the natal chart's own decade table, never this label alone.
 */
const FIVE_ELEMENT_BUREAU_BY_LABEL: Readonly<Record<string, number>> = {
  "水二局": 2,
  "木三局": 3,
  "金四局": 4,
  "土五局": 5,
  "火六局": 6,
};

function fiveElementBureauFromLabel(label: unknown): number {
  if (typeof label !== "string" || !Object.hasOwn(FIVE_ELEMENT_BUREAU_BY_LABEL, label)) {
    throw new Error("This Ziwei profile is missing its confirmed five-element bureau.");
  }
  return FIVE_ELEMENT_BUREAU_BY_LABEL[label]!;
}

/** One `natal.display.palaces[]` entry's decade-table facts, narrowed from the loosely-typed
 *  display envelope: which physical palace position it is (`index`, 0-11), whether it is the Life
 *  palace, and the first nominal age its own decade window starts at
 *  (`decadal.range[0]` -- see `canonical-adapter.ts#displayPalace`). */
interface NatalDecadalEntry {
  readonly index: number;
  readonly isSoulPalace: boolean;
  readonly decadalRangeStart: number;
}

/**
 * Reads the natal chart's own already-computed decade table from `display.palaces[]` -- the exact
 * per-palace `decadal.range` values `generate_personal_profile` produced (via iztro's pinned
 * `algorithm: "zhongzhou"` chart, `canonical-adapter.ts#displayPalace`) when it first calculated
 * this natal chart. This is a *structural fact already present in the originating result*, not a
 * value re-derived independently -- `fiveElementBureauFromNatalDecadalTable` and
 * `longCycleDirectionFromNatalDecadalTable` below read `fiveElementBureau`/`longCycleDirection`
 * directly off of it, per this plan family's load-bearing principle: read structural facts from
 * the originating result, never re-derive them independently.
 */
function extractNatalDecadalTable(natal: ZiweiProfile): NatalDecadalEntry[] {
  const display = natal.display as Record<string, unknown> | undefined;
  const palaces = display?.palaces;
  if (!Array.isArray(palaces) || palaces.length !== 12) {
    throw new Error("This Ziwei profile is missing its confirmed natal decade table.");
  }
  return palaces.map((raw, position) => {
    const palace = raw as Record<string, unknown>;
    const index = palace.index;
    const isSoulPalace = palace.isSoulPalace;
    const decadal = palace.decadal as Record<string, unknown> | undefined;
    const range = decadal?.range;
    if (
      typeof index !== "number" || typeof isSoulPalace !== "boolean"
      || !Array.isArray(range) || typeof range[0] !== "number"
    ) {
      throw new Error(`This Ziwei profile's natal decade table entry at position ${position} is malformed.`);
    }
    return { index, isSoulPalace, decadalRangeStart: range[0] };
  });
}

function lifeEntryOf(table: readonly NatalDecadalEntry[]): NatalDecadalEntry {
  const lifeEntry = table.find((entry) => entry.isSoulPalace);
  if (!lifeEntry) throw new Error("This Ziwei profile's natal decade table has no Life palace entry.");
  return lifeEntry;
}

/**
 * The natal chart's five-element bureau (2-6), read directly off its own decade table: the Life
 * palace's own decade window always starts at nominal age `fiveElementBureau` (cycle 0 -- see
 * `age-convention.ts#ZiweiAgeConventionInput.fiveElementBureau` and `long-cycle.ts`'s
 * `longCycleWindowTable`; confirmed by inspection against real natal charts). This is the
 * authoritative source; `fiveElementBureauFromLabel`'s zh-CN label parse is only ever used to
 * cross-check it, never to override it.
 */
function fiveElementBureauFromNatalDecadalTable(table: readonly NatalDecadalEntry[]): number {
  const bureau = lifeEntryOf(table).decadalRangeStart;
  if (!Number.isInteger(bureau) || bureau < 2 || bureau > 6) {
    throw new Error("This Ziwei profile's natal decade table has an invalid five-element bureau.");
  }
  return bureau;
}

/**
 * Fails closed when the natal chart's own decade table disagrees with its recorded
 * five-element-bureau label -- a genuine internal inconsistency in the supplied profile (a future
 * iztro locale change, a label-table drift, or a corrupted/hand-edited profile) that must never be
 * silently trusted, since `calculateZiweiTemporalProfile`'s long-cycle windows are only guaranteed
 * consistent with the exact natal calculation when both derivations agree.
 */
function assertConsistentFiveElementBureau(labelBureau: number, tableBureau: number): void {
  if (labelBureau !== tableBureau) {
    throw new Error(
      `This Ziwei profile's five-element-bureau label (${labelBureau}) does not match its own natal `
        + `decade table (${tableBureau}); the profile may be corrupted or from an incompatible calculation.`,
    );
  }
}

/**
 * Derives the natal chart's long-cycle (decade) direction directly from its own decade table's
 * physical ordering, rather than re-implementing the yin/yang-year/gender convention independently:
 * the decade immediately following the Life palace's own (cycle 0, starting at `bureau`) is cycle
 * 1 (starting at `bureau + 10`) at exactly one of the two palaces physically adjacent to Life --
 * the next physical index if the chart cycles forward (順), the previous one if it cycles backward
 * (逆). Reading this off the already-computed table can never disagree with whichever internal
 * convention iztro's own pinned `algorithm: "zhongzhou"` chart actually used to produce `natal`,
 * unlike re-deriving it from the year stem's yin/yang parity independently. Cross-checked against
 * the plan's own 1991-02-01 acceptance fixture for both genders in this tool's test file (bureau 5:
 * forward for the male chart, backward for the female one).
 */
function longCycleDirectionFromNatalDecadalTable(
  table: readonly NatalDecadalEntry[],
  bureau: number,
): ZiweiLongCycleDirection {
  const life = lifeEntryOf(table);
  const secondCycleStart = bureau + 10;
  const nextIndex = (life.index + 1) % 12;
  const previousIndex = (life.index + 11) % 12;
  const nextEntry = table.find((entry) => entry.index === nextIndex);
  const previousEntry = table.find((entry) => entry.index === previousIndex);
  if (nextEntry?.decadalRangeStart === secondCycleStart) return "forward";
  if (previousEntry?.decadalRangeStart === secondCycleStart) return "backward";
  throw new Error("This Ziwei profile's natal decade table does not encode a recognizable long-cycle direction.");
}

/**
 * Recovers the exact birth-time and natal-derivation inputs `calculateZiweiTemporalProfile` needs
 * (birthInstant/gender/timezone/dayBoundaryConvention/timeBasis/fiveElementBureau/
 * longCycleDirection) from the already-computed Ziwei profile's own display audit and decade table
 * -- the same `SolarTimeAudit` and per-palace `decadal` facts `generate_personal_profile` already
 * produced when it first calculated this natal chart. Never re-derives them from user-supplied
 * birth fields: this tool consumes only the exact prior result, per its "current-conversation
 * profile" contract, mirroring `bazi-temporal.ts`'s identical pattern.
 */
function extractTemporalCalculationInput(
  rawProfile: unknown,
  targetPeriod: ZiweiTemporalCalculationInput["target"],
): ZiweiTemporalCalculationInput {
  const natal: ZiweiProfile = validateZiweiProfile(rawProfile);
  const display = natal.display as Record<string, unknown> | undefined;
  const input = display?.input as Record<string, unknown> | undefined;
  const identity = display?.identity as Record<string, unknown> | undefined;
  const timeAudit = input?.timeAudit as Record<string, unknown> | undefined;
  const utcInstant = timeAudit?.utcInstant;
  const timeBasis = input?.timeBasis;
  const gender = input?.gender;
  const timezone = input?.timezone;
  const dayBoundaryConvention = input?.dayBoundaryConvention;

  if (typeof utcInstant !== "string" || utcInstant.length === 0) {
    throw new Error("This Ziwei profile has no confirmed birth-time instant. Recalculate it with generate_personal_profile using a confirmed IANA timezone before requesting a temporal profile.");
  }
  if (typeof timeBasis !== "string" || !(timeBases as readonly string[]).includes(timeBasis)) {
    throw new Error("This Ziwei profile is missing its confirmed time basis.");
  }
  if (gender !== "M" && gender !== "F") {
    throw new Error("This Ziwei profile is missing its confirmed gender.");
  }
  if (typeof timezone !== "string" || timezone.length === 0) {
    throw new Error("This Ziwei profile is missing its confirmed IANA timezone.");
  }
  if (typeof dayBoundaryConvention !== "string" || !(dayBoundaryConventions as readonly string[]).includes(dayBoundaryConvention)) {
    throw new Error("This Ziwei profile is missing its confirmed day-boundary convention.");
  }

  const decadalTable = extractNatalDecadalTable(natal);
  const labelBureau = fiveElementBureauFromLabel(identity?.fiveElementsClass);
  const tableBureau = fiveElementBureauFromNatalDecadalTable(decadalTable);
  assertConsistentFiveElementBureau(labelBureau, tableBureau);
  const longCycleDirection = longCycleDirectionFromNatalDecadalTable(decadalTable, tableBureau);

  return {
    natal,
    birthInstant: utcInstant,
    gender,
    timezone,
    dayBoundaryConvention: dayBoundaryConvention as DayBoundaryConvention,
    timeBasis: timeBasis as TimeBasis,
    fiveElementBureau: tableBureau,
    longCycleDirection,
    target: targetPeriod,
  };
}

/**
 * Calculates the canonical Ziwei temporal profile (`omds.ziwei-temporal-profile.v1`) -- the
 * enclosing long-cycle window plus exact annual/monthly/daily occurrences and occurrence-aware
 * relation facts -- for the exact current-conversation natal profile and an exact requested target
 * instant. This exposes deterministic CALCULATION only: it never infers favorable/adverse
 * expression, force, outcome, or any interpretive claim from a returned label. No production Ziwei
 * interpretation method is active on this release channel; pass this result's `structuredContent`
 * to `prepare_interpretation` as `temporalResult` alongside the exact same natal `canonicalResult`
 * and a reading contract with a matching target period.
 */
export async function calculateZiweiTemporalProfileTool(input: unknown) {
  let validated: z.output<typeof ziweiTemporalRequestSchema>;
  try {
    validated = ziweiTemporalRequestSchema.parse(input);
  } catch (error) {
    return userSafeErrorResult(ZIWEI_TEMPORAL_INPUT_INVALID, requestValidationErrorMessage(error));
  }

  let calculationInput: ZiweiTemporalCalculationInput;
  try {
    calculationInput = extractTemporalCalculationInput(validated.ziweiProfile, validated.targetPeriod);
  } catch (error) {
    const message = error instanceof Error
      ? error.message
      : "The supplied Ziwei profile is missing data this calculation requires.";
    return userSafeErrorResult(ZIWEI_TEMPORAL_ORACLE_MISSING, message);
  }

  try {
    const profile = await calculateZiweiTemporalProfile(calculationInput);
    return {
      content: [{ type: "text" as const, text: JSON.stringify(profile) }],
      structuredContent: profile as unknown as Record<string, unknown>,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to calculate the requested Ziwei temporal profile.";
    return userSafeErrorResult(ZIWEI_TEMPORAL_UNAVAILABLE, message);
  }
}

import { z } from "zod";

import { canonicalZiweiStem } from "../calculators/ziwei/canonical-adapter.js";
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

/** User-safe: never leaks a raw stack trace or internal exception detail to the MCP client. */
function userSafeErrorResult(message: string) {
  return { content: [{ type: "text" as const, text: message }], isError: true as const };
}

const GENERIC_INPUT_SHAPE_ERROR = "Invalid input: ziweiProfile (the exact current-conversation canonical Ziwei profile) and targetPeriod (start, end, granularity matching precision) are required.";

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
  return GENERIC_INPUT_SHAPE_ERROR;
}

/**
 * The exact zh-CN five-element-bureau labels iztro's pinned `algorithm: "zhongzhou"` chart always
 * emits (see `configurePinnedIztroDefaults` in `ziwei-calculator.ts`, which always passes the
 * `"zh-CN"` locale) -- confirmed against iztro@2.5.8's own pinned
 * `src/i18n/locales/zh-CN/fiveElementsClass.ts` source. Not read from `iztro`'s public runtime
 * exports because that table is internal to its i18n layer; mirrors `canonical-adapter.ts`'s own
 * hardcoded `STEM_IDS`/`BRANCH_IDS` Chinese-label maps for the same reason.
 */
const FIVE_ELEMENT_BUREAU_BY_LABEL: Readonly<Record<string, number>> = {
  "水二局": 2,
  "木三局": 3,
  "金四局": 4,
  "土五局": 5,
  "火六局": 6,
};

/** The five canonical stem IDs whose Ganzhi parity is yang (甲丙戊庚壬), per the fixed, source-independent yin/yang definition of the Heavenly Stems. */
const YANG_STEM_IDS: ReadonlySet<string> = new Set([
  "common.stem.jia", "common.stem.bing", "common.stem.wu", "common.stem.geng", "common.stem.ren",
]);

function fiveElementBureauFromLabel(label: unknown): number {
  if (typeof label !== "string" || !Object.hasOwn(FIVE_ELEMENT_BUREAU_BY_LABEL, label)) {
    throw new Error("This Ziwei profile is missing its confirmed five-element bureau.");
  }
  return FIVE_ELEMENT_BUREAU_BY_LABEL[label]!;
}

/**
 * Derives the natal chart's long-cycle (decade) direction from its own recorded four-pillar
 * Chinese date and gender: yang year + male, or yin year + female, cycles forward (順); every
 * other combination cycles backward (逆) -- the fixed, school-independent 陽男陰女順/陰男陽女逆
 * convention `long-cycle.ts`'s own docstring cites as iztro's actual `getHoroscope` rule. The year
 * stem is read from `display.dates.chinese` (`chart.chineseDate`, the first two characters of its
 * space-separated four-pillar string) rather than recomputed from the birth date, so this never
 * disagrees with whichever year-boundary convention iztro's own pinned `yearDivide: "normal"`
 * config already used to produce `natal` itself. Cross-checked end to end against the plan's own
 * 1991-02-01 acceptance fixture, which pairs this exact chart's yang year stem (庚) with `forward`
 * for the male fixture and `backward` for the female one
 * (`conformance/ziwei-temporal/approved-cases.json`'s `acceptance-1991-02-01-{male,female}-long-cycle`).
 */
function longCycleDirectionFromChineseDate(chineseDate: unknown, gender: "M" | "F"): ZiweiLongCycleDirection {
  if (typeof chineseDate !== "string" || chineseDate.length === 0) {
    throw new Error("This Ziwei profile is missing its confirmed four-pillar Chinese date.");
  }
  const yearStemChar = chineseDate.split(" ")[0]?.[0];
  if (yearStemChar === undefined) {
    throw new Error("This Ziwei profile's four-pillar Chinese date is malformed.");
  }
  const yearStemId = canonicalZiweiStem(yearStemChar);
  const isYangYear = YANG_STEM_IDS.has(yearStemId);
  const isMale = gender === "M";
  return isYangYear === isMale ? "forward" : "backward";
}

/**
 * Recovers the exact birth-time and natal-derivation inputs `calculateZiweiTemporalProfile` needs
 * (birthInstant/gender/timezone/dayBoundaryConvention/timeBasis/fiveElementBureau/
 * longCycleDirection) from the already-computed Ziwei profile's own display audit -- the same
 * `SolarTimeAudit`, five-element-bureau label, and four-pillar Chinese date
 * `generate_personal_profile` already produced when it first calculated this natal chart. Never
 * re-derives them from user-supplied birth fields: this tool consumes only the exact prior result,
 * per its "current-conversation profile" contract, mirroring `bazi-temporal.ts`'s identical
 * pattern.
 */
function extractTemporalCalculationInput(
  rawProfile: unknown,
  targetPeriod: ZiweiTemporalCalculationInput["target"],
): ZiweiTemporalCalculationInput {
  const natal: ZiweiProfile = validateZiweiProfile(rawProfile);
  const display = natal.display as Record<string, unknown> | undefined;
  const input = display?.input as Record<string, unknown> | undefined;
  const identity = display?.identity as Record<string, unknown> | undefined;
  const dates = display?.dates as Record<string, unknown> | undefined;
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

  const fiveElementBureau = fiveElementBureauFromLabel(identity?.fiveElementsClass);
  const longCycleDirection = longCycleDirectionFromChineseDate(dates?.chinese, gender);

  return {
    natal,
    birthInstant: utcInstant,
    gender,
    timezone,
    dayBoundaryConvention: dayBoundaryConvention as DayBoundaryConvention,
    timeBasis: timeBasis as TimeBasis,
    fiveElementBureau,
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
    return userSafeErrorResult(requestValidationErrorMessage(error));
  }
  try {
    const calculationInput = extractTemporalCalculationInput(validated.ziweiProfile, validated.targetPeriod);
    const profile = await calculateZiweiTemporalProfile(calculationInput);
    return {
      content: [{ type: "text" as const, text: JSON.stringify(profile) }],
      structuredContent: profile as unknown as Record<string, unknown>,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to calculate the requested Ziwei temporal profile.";
    return userSafeErrorResult(message);
  }
}

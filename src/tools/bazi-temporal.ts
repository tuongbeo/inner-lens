import { z } from "zod";

import { calculateBaziTemporalProfile, type BaziTemporalCalculationInput } from "../calculators/bazi/temporal-calculator.js";
import { validateBaziProfile } from "../calculators/bazi/runtime-contract.js";
import type { BaziProfile } from "../calculators/bazi/types.js";
import { targetPeriodSchema } from "../interpretation/runtime/contracts.js";
import { dayBoundaryConventions, timeBases, type DayBoundaryConvention, type TimeBasis } from "../time/contracts.js";

export const baziTemporalInputSchema = {
  baziProfile: z.record(z.unknown()).describe("The exact canonical Bazi profile returned by generate_personal_profile for system=bazi in this current conversation (its full result, including the confirmed birth-time metadata), never reconstructed from memory or another chat. A profile calculated without a confirmed timezone has no exact birth instant and is rejected."),
  targetPeriod: targetPeriodSchema.describe("The exact requested window. start/end precision must match granularity: long-cycle and annual use YYYY, monthly uses YYYY-MM, daily uses YYYY-MM-DD (start === end for every granularity except a genuine multi-year annual range)."),
};

export const baziTemporalRequestSchema = z.object(baziTemporalInputSchema).strict();

export const baziTemporalOutputSchema = {
  schemaVersion: z.literal("omds.bazi-temporal-profile.v1"),
  system: z.literal("bazi"),
  natalCalculationDigest: z.string(),
  schoolProfileId: z.string(),
  target: z.object({ start: z.string(), end: z.string(), granularity: z.string() }),
  timeBasis: z.enum(timeBases),
  timezone: z.string(),
  dayBoundaryConvention: z.enum(dayBoundaryConventions),
  calendarConventionId: z.string(),
  occurrences: z.array(z.record(z.unknown())).describe("Exact stem/branch occupancies, bounded by half-open instant ranges, at natal/long-cycle/annual/monthly/daily layers. Deterministic facts only -- never favorable, adverse, or force-of-effect claims."),
  relationFacts: z.array(z.record(z.unknown())).describe("Occurrence-aware structural relations (combinations, clashes, punishments, harm, trines, stem combinations, the stem-control cycle) among occurrences. Never a transformation, favorability, or outcome claim."),
  provenance: z.array(z.record(z.unknown())),
};

/** User-safe: never leaks a raw stack trace or internal exception detail to the MCP client. */
function userSafeErrorResult(message: string) {
  return { content: [{ type: "text" as const, text: message }], isError: true as const };
}

const GENERIC_INPUT_SHAPE_ERROR = "Invalid input: baziProfile (the exact current-conversation canonical Bazi profile) and targetPeriod (start, end, granularity matching precision) are required.";

/**
 * Zod's `custom` issues (from `targetPeriodSchema`'s `targetPeriodSemanticIssues` refinement --
 * e.g. the annual-span cap, or a reversed range) already carry a specific, user-legible reason.
 * Surfacing that reason instead of the generic input-shape message matters here specifically
 * because it is the only feedback a caller of `calculate_bazi_temporal_profile` gets for why an
 * oversized `annual` target period (a genuine denial-of-service surface -- see
 * `target-period.ts`'s `MAX_ANNUAL_TARGET_SPAN_YEARS`) was rejected. A structurally malformed
 * request (a missing/mistyped field) has no such custom issue and keeps the friendly generic
 * message, since "Required" alone is not a helpful stand-alone error.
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
 * Recovers the exact birth-time inputs `calculateBaziTemporalProfile` needs
 * (birthInstant/gender/timezone/dayBoundaryConvention/timeBasis) from the already-computed Bazi
 * profile's own display audit -- the same `SolarTimeAudit` `generate_personal_profile` produced
 * when it first calculated this natal chart. Never re-derives them from user-supplied birth
 * fields: this tool consumes only the exact prior result, per its "current-conversation profile"
 * contract, matching `get_bazi_life_cycle_context`/`get_bazi_compatibility_context`'s existing
 * pattern of taking the exact prior calculator result rather than a fresh confirmationToken.
 */
function extractTemporalCalculationInput(
  rawProfile: unknown,
  targetPeriod: BaziTemporalCalculationInput["target"],
): BaziTemporalCalculationInput {
  const natal: BaziProfile = validateBaziProfile(rawProfile);
  const display = natal.display as Record<string, unknown> | undefined;
  const input = display?.input as Record<string, unknown> | undefined;
  const timeAudit = input?.timeAudit as Record<string, unknown> | undefined;
  const utcInstant = timeAudit?.utcInstant;
  const timeBasis = timeAudit?.timeBasis;
  const gender = input?.gender;
  const timezone = input?.timezone;
  const dayBoundaryConvention = input?.dayBoundaryConvention;

  if (typeof utcInstant !== "string" || utcInstant.length === 0) {
    throw new Error("This Bazi profile has no confirmed birth-time instant. Recalculate it with generate_personal_profile using a confirmed IANA timezone before requesting a temporal profile.");
  }
  if (typeof timeBasis !== "string" || !(timeBases as readonly string[]).includes(timeBasis)) {
    throw new Error("This Bazi profile is missing its confirmed time basis.");
  }
  if (gender !== "M" && gender !== "F") {
    throw new Error("This Bazi profile is missing its confirmed gender.");
  }
  if (typeof timezone !== "string" || timezone.length === 0) {
    throw new Error("This Bazi profile is missing its confirmed IANA timezone.");
  }
  if (typeof dayBoundaryConvention !== "string" || !(dayBoundaryConventions as readonly string[]).includes(dayBoundaryConvention)) {
    throw new Error("This Bazi profile is missing its confirmed day-boundary convention.");
  }

  return {
    natal,
    birthInstant: utcInstant,
    gender,
    timezone,
    dayBoundaryConvention: dayBoundaryConvention as DayBoundaryConvention,
    timeBasis: timeBasis as TimeBasis,
    target: targetPeriod,
  };
}

/**
 * Calculates the canonical Bazi temporal profile (`omds.bazi-temporal-profile.v1`) -- exact
 * long-cycle/annual/monthly/daily occurrences and occurrence-aware relation facts -- for the
 * exact current-conversation natal profile and an exact requested target period. This exposes
 * deterministic CALCULATION only: it never infers favorable/adverse expression, force, outcome,
 * or any interpretive claim from a returned label. No production Bazi interpretation method is
 * active on this release channel; pass this result's `structuredContent` to `prepare_interpretation`
 * as `temporalResult` alongside the exact same natal `canonicalResult` and a reading contract with
 * a matching target period.
 */
export async function calculateBaziTemporalProfileTool(input: unknown) {
  let validated: z.output<typeof baziTemporalRequestSchema>;
  try {
    validated = baziTemporalRequestSchema.parse(input);
  } catch (error) {
    return userSafeErrorResult(requestValidationErrorMessage(error));
  }
  try {
    const calculationInput = extractTemporalCalculationInput(validated.baziProfile, validated.targetPeriod);
    const profile = await calculateBaziTemporalProfile(calculationInput);
    return {
      content: [{ type: "text" as const, text: JSON.stringify(profile) }],
      structuredContent: profile as unknown as Record<string, unknown>,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to calculate the requested Bazi temporal profile.";
    return userSafeErrorResult(message);
  }
}

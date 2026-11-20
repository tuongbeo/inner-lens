import { z } from "zod";

import type { InsightSystem } from "../core/contracts.js";
import type { InsightService } from "../core/insight-service.js";
import { interpretationPolicy, interpretationPolicySchema } from "../policies/conversation-policy.js";
import { computeInputConfidenceGrade } from "../interpretation/input-confidence.js";
import { createBaziInterpretationBrief } from "../interpretation/bazi-brief.js";
import { createZiweiInterpretationBrief } from "../interpretation/ziwei-brief.js";
import { createZiweiViewModel } from "../presentation/ziwei-view-model.js";
import { chartPresentationMeta, createBaziChartPresentation } from "../presentation/chart-presentation.js";
import { createBaziViewModel } from "../presentation/bazi-view-model.js";
import { buildBirthConfirmationPayload, CONFIRMATION_TTL_MINUTES, validateConfirmationToken } from "../time/confirmation-token.js";
import type { DayBoundaryConvention, RepeatedTimeDisambiguation, TimeBasis } from "../time/contracts.js";
import {
  dayBoundaryConventionField,
  longitudeField,
  repeatedTimeDisambiguationField,
  timeBasisField,
  timezoneField,
  validateSolarTimeSelection,
} from "./time-input.js";

export const profileInputSchema = {
  system: z.enum(["bazi", "ziwei"]).describe("Traditional system to calculate: bazi or ziwei."),
  subjectName: z.string().trim().min(1).max(120).optional().describe("Name of the chart subject as stated in this conversation; omit when the user did not provide one."),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("Confirmed birth date in unambiguous YYYY-MM-DD form; validation uses the selected calendar."),
  birthTime: z.string().time().describe("Confirmed local birth time in 24-hour HH:MM format."),
  timezone: timezoneField,
  place: z.string().trim().min(1).max(120).optional().describe("Birthplace exactly as passed to confirm_birth_details; the confirmationToken will not validate if this differs from that call."),
  calendar: z.enum(["gregorian", "lunar"]).default("gregorian").describe("Calendar used for the supplied date."),
  isLeapMonth: z.boolean().default(false).describe("Set true only for a leap lunar month."),
  gender: z.enum(["M", "F"]).describe("Gender used by the traditional Bazi life-cycle convention."),
  longitude: longitudeField,
  timeBasis: timeBasisField,
  dayBoundaryConvention: dayBoundaryConventionField,
  repeatedTimeDisambiguation: repeatedTimeDisambiguationField,
  confirmationToken: z.string().min(1).describe("Token returned by confirm_birth_details for this exact subject and field set. Call confirm_birth_details first, relay its summary to the user, and only pass the token here once the user agrees; never invent, reuse from a different subject, or guess one."),
};

export const profileOutputSchema = {
  system: z.enum(["bazi", "ziwei"]),
  schemaVersion: z.string(),
  schoolProfileId: z.string(),
  assumptions: z.array(z.string()),
  provenance: z.array(z.record(z.unknown())),
  canonicalResult: z.record(z.unknown()).describe("Exact strict calculator result for prepare_interpretation. Pass this nested object exactly; never pass the enriched top-level structuredContent."),
  display: z.record(z.unknown()).describe("Non-canonical presentation and time-audit metadata."),
  pillars: z.array(z.record(z.unknown())).optional(),
  dayMasterId: z.string().optional(),
  relationFacts: z.array(z.record(z.unknown())).optional(),
  luckPillars: z.array(z.record(z.unknown())).optional(),
  lifePalaceId: z.string().optional(),
  bodyPalaceId: z.string().optional(),
  palaces: z.array(z.record(z.unknown())).optional(),
  interpretationPolicy: interpretationPolicySchema,
  inputConfidence: z.enum(["A", "B", "C", "D"]).describe("Deterministic input-precision grade: A fully resolved, B boundary-sensitive, C reduced-precision signal (birthplace given but no longitude resolved), D reserved/unreachable today."),
  // Presentation-layer fields are best-effort: a malformed calculator payload must not fail
  // the primary profile result, so these are omitted rather than invalidating the response.
  overview: z.record(z.unknown()).describe("Display-only fact overview; it cannot authorize interpretation or satisfy interpretation-report.v2 evidence references.").optional(),
  viewModel: z.record(z.unknown()).describe("Presentation view model used to render the chart widget; exact shape depends on system.").optional(),
};

export type ProfileInput = {
  system: Exclude<InsightSystem, "liuyao">;
  subjectName?: string;
  birthDate: string;
  birthTime: string;
  timezone: string;
  place?: string;
  calendar?: "gregorian" | "lunar";
  isLeapMonth?: boolean;
  gender: "M" | "F";
  longitude?: number;
  timeBasis?: TimeBasis;
  dayBoundaryConvention?: DayBoundaryConvention;
  repeatedTimeDisambiguation?: RepeatedTimeDisambiguation;
  confirmationToken: string;
};

/**
 * Top-level calculator fields that repeat `canonicalResult` verbatim. The output schema declares them
 * optional, so dropping them keeps the published contract while removing duplicate model-visible data.
 */
export const CANONICAL_DUPLICATE_FIELDS = ["palaces", "pillars", "lifePalaceId", "bodyPalaceId", "dayMasterId", "relationFacts", "luckPillars"] as const;

function withoutCanonicalDuplicates<T extends object>(result: T): Omit<T, (typeof CANONICAL_DUPLICATE_FIELDS)[number]> {
  const duplicated: readonly string[] = CANONICAL_DUPLICATE_FIELDS;
  return Object.fromEntries(Object.entries(result).filter(([key]) => !duplicated.includes(key))) as Omit<T, (typeof CANONICAL_DUPLICATE_FIELDS)[number]>;
}

/** A malformed calculator payload must not fail the primary profile result; this is presentation, not the tool contract. */
function safePresentationExtra<T>(build: () => T): T | undefined {
  try {
    return build();
  } catch {
    return undefined;
  }
}

function materialChangeOf(displayInput: unknown): boolean {
  const input = displayInput as { boundarySensitivity?: { materialChange?: unknown } } | undefined;
  return input?.boundarySensitivity?.materialChange === true;
}

export async function generateProfile(service: InsightService, input: ProfileInput) {
  const calendar = input.calendar ?? "gregorian";
  const isLeapMonth = input.isLeapMonth ?? false;

  const payload = buildBirthConfirmationPayload({
    system: input.system,
    subjectName: input.subjectName,
    birthDate: input.birthDate,
    birthTime: input.birthTime,
    gender: input.gender,
    timezone: input.timezone,
    longitude: input.longitude,
    calendar,
    isLeapMonth,
    timeBasis: input.timeBasis,
    dayBoundaryConvention: input.dayBoundaryConvention,
    repeatedTimeDisambiguation: input.repeatedTimeDisambiguation,
    place: input.place,
  });
  const timeBasis = payload.timeBasis;
  const dayBoundaryConvention = payload.dayBoundaryConvention;
  const validation = validateConfirmationToken(input.confirmationToken, payload, CONFIRMATION_TTL_MINUTES, Date.now());
  if (!validation.valid) {
    return {
      content: [{ type: "text" as const, text: `Confirmation invalid (${validation.reason}). Call confirm_birth_details with the current birth details, relay its summary to the user, and pass the token it returns.` }],
      isError: true,
    };
  }
  if (!input.timezone) {
    return {
      content: [{ type: "text" as const, text: "Please provide an IANA timezone when supplying a birth time." }],
      isError: true,
    };
  }
  const solarTimeError = validateSolarTimeSelection(input);
  if (solarTimeError) {
    return { content: [{ type: "text" as const, text: solarTimeError }], isError: true };
  }

  try {
    const result = await service.getProfile({
      system: input.system,
      birth: {
        subjectName: input.subjectName,
        birthDate: input.birthDate,
        birthTime: input.birthTime,
        timezone: input.timezone,
        place: input.place,
        calendar,
        isLeapMonth,
        gender: input.gender,
        longitude: input.longitude,
        timeBasis,
        dayBoundaryConvention,
        repeatedTimeDisambiguation: input.repeatedTimeDisambiguation,
      },
    });
    // Preserve the authoritative calculator result before adding public routing and
    // presentation fields. The strict preparation boundary accepts this projection,
    // not the enriched top-level result retained for widget compatibility.
    const canonicalResult = result;
    const display = result.display as Record<string, unknown>;
    const displayInput = display.input as Record<string, unknown> | undefined;
    const inputConfidence = computeInputConfidenceGrade({
      reducedPrecisionSignal: Boolean(input.place) && input.longitude === undefined && timeBasis === "civil",
      materialChange: materialChangeOf(displayInput),
    });
    // Built once and shared by structuredContent.viewModel and _meta.chartPresentation.
    const baziViewModel = input.system === "bazi" ? safePresentationExtra(() => createBaziViewModel(result)) : undefined;
    const enrichedResult = {
      ...withoutCanonicalDuplicates(result),
      canonicalResult,
      interpretationPolicy: interpretationPolicy(input.system, input.subjectName),
      inputConfidence,
      ...(input.system === "ziwei" ? {
        overview: safePresentationExtra(() => createZiweiInterpretationBrief(result, input.subjectName)),
        // The widget shares its output template with generate_personal_profile, so it
        // needs a translated, grid-positioned view model immediately, without waiting
        // for a separate export_ziwei_chart call.
        viewModel: safePresentationExtra(() => createZiweiViewModel(result)),
      } : {}),
      ...(input.system === "bazi" ? {
        // Same rationale as the Ziwei branch above: both overview and viewModel are
        // computed synchronously in this same call, so the widget has them immediately,
        // without waiting for a separate export call.
        overview: safePresentationExtra(() => createBaziInterpretationBrief(result, input.subjectName)),
        viewModel: baziViewModel,
      } : {}),
    };

    // Presentation-only extras live in _meta (never in content/structuredContent). Ziwei has none in Phase 1.
    const meta = baziViewModel
      ? chartPresentationMeta(safePresentationExtra(() => createBaziChartPresentation(baziViewModel)))
      : undefined;
    return {
      content: [{ type: "text" as const, text: JSON.stringify(enrichedResult) }],
      structuredContent: enrichedResult,
      ...(meta === undefined ? {} : { _meta: meta }),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to calculate the requested profile.";
    return { content: [{ type: "text" as const, text: message }], isError: true };
  }
}

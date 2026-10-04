import { z } from "zod";

import { chartPresentationMeta, createLiuyaoChartPresentation } from "../presentation/chart-presentation.js";
import { LiuyaoCalculator } from "../calculators/liuyao-calculator.js";
import { buildLiuyaoToolErrorResult, validateLiuyaoReading } from "../calculators/liuyao/runtime-contract.js";
import type { LiuyaoLineValue } from "../core/contracts.js";
import { computeInputConfidenceGrade } from "../interpretation/input-confidence.js";
import { createLiuyaoInterpretationBrief } from "../interpretation/liuyao-brief.js";
import { evaluateLiuyaoQuestionQuality, type LiuyaoQuestionClassification } from "../interpretation/liuyao-question-quality.js";
import { interpretationPolicy, interpretationPolicySchema } from "../policies/conversation-policy.js";
import { createLiuyaoPresentationProfile } from "../presentation/liuyao-profile.js";
import { createLiuyaoViewModel } from "../presentation/liuyao-view-model.js";
import { buildCastingConfirmationPayload, CONFIRMATION_TTL_MINUTES, validateConfirmationToken } from "../time/confirmation-token.js";
import type { DayBoundaryConvention, RepeatedTimeDisambiguation, TimeBasis } from "../time/contracts.js";
import { correctedInstant, normalizeSolarTime, offsetDateTimeInZone, parseLocalDateTime } from "../time/solar-time-normalizer.js";
import { buildBoundarySensitivity } from "../time/traditional-boundary.js";
import {
  dayBoundaryConventionField,
  localDateTimeField,
  longitudeField,
  repeatedTimeDisambiguationField,
  timeBasisField,
  timezoneField,
  validateSolarTimeSelection,
} from "./time-input.js";

const lineValue = z.union([z.literal(6), z.literal(7), z.literal(8), z.literal(9)]);
// Publish a homogeneous array schema (`items` is one schema) rather than a
// JSON Schema draft-07 tuple (`items` is an array). ChatGPT's MCP action
// importer rejects the latter even when minItems/maxItems are both six.
const sixLines = z.array(lineValue).length(6);

const liuyaoQuestionClassificationSchema = z.object({
  domain: z.string().trim().min(1).optional(),
  object: z.string().trim().min(1).optional(),
  desiredOutcome: z.string().trim().min(1).optional(),
  counterparty: z.string().trim().min(1).optional(),
  timeHorizon: z.string().trim().min(1).optional(),
  decisionAlternatives: z.array(z.string().trim().min(1)).optional(),
}).optional().describe("Optional structured breakdown of the question (IL-TIF question contract): domain, object, desired outcome, counterparty, time horizon, decision alternatives. Any or all fields may be omitted; the result will note what's missing in questionQualityWarnings rather than blocking the cast.");

export const liuyaoInputSchema = {
  lines: sixLines.describe("Six coin-method line values, bottom line first: 6, 7, 8, or 9."),
  question: z.string().trim().min(1).max(500).describe("One concrete, confirmed reflection question for this chart."),
  subjectName: z.string().trim().min(1).max(120).optional().describe("Name of the question subject as stated in this conversation; omit when no name was supplied."),
  confirmedQuestion: z.boolean().describe("Required confirmation flag. Send true once the question, subject, situation, and relevant time horizon are clear; false is rejected."),
  classification: liuyaoQuestionClassificationSchema,
  castAtLocal: localDateTimeField.optional(),
  timezone: timezoneField.optional(),
  longitude: longitudeField.optional(),
  timeBasis: timeBasisField.optional(),
  dayBoundaryConvention: dayBoundaryConventionField.optional(),
  repeatedTimeDisambiguation: repeatedTimeDisambiguationField.optional(),
};

export const castLiuyaoInputSchema = {
  question: z.string().trim().min(1).max(500).describe("One concrete, confirmed reflection question for this randomized six-line cast."),
  subjectName: z.string().trim().min(1).max(120).optional().describe("Name of the question subject as stated in this conversation; omit when no name was supplied."),
  confirmedQuestion: z.boolean().describe("Required confirmation flag. Send true once the question, subject, situation, and relevant time horizon are clear; false is rejected."),
  classification: liuyaoQuestionClassificationSchema,
  castAtLocal: localDateTimeField,
  timezone: timezoneField,
  longitude: longitudeField,
  timeBasis: timeBasisField,
  dayBoundaryConvention: dayBoundaryConventionField,
  repeatedTimeDisambiguation: repeatedTimeDisambiguationField,
  confirmationToken: z.string().min(1).describe("Token returned by confirm_casting_details for this exact casting time, timezone, and time basis. Call confirm_casting_details first, relay its summary to the user, and only pass the token here once the user agrees; never invent, reuse from a different cast, or guess one."),
};

function requireCastingTimePair(input: OptionalCastingTimeInput, context: z.RefinementCtx) {
  const hasAny = [input.castAtLocal, input.timezone, input.longitude, input.timeBasis, input.dayBoundaryConvention, input.repeatedTimeDisambiguation]
    .some((value) => value !== undefined);
  if (hasAny && (!input.castAtLocal || !input.timezone)) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: "casting-time fields require both castAtLocal and timezone" });
  }
}

export const liuyaoRequestSchema = z.object(liuyaoInputSchema).strict().superRefine(requireCastingTimePair);
export const castLiuyaoRequestSchema = z.object(castLiuyaoInputSchema).strict();

const liuyaoStructuredContentSchema = {
  system: z.literal("liuyao"),
  schemaVersion: z.literal("omds.liuyao-reading.v1"),
  schoolProfileId: z.string(),
  lineOrder: z.literal("bottom-to-top"),
  primary: z.record(z.unknown()),
  changed: z.record(z.unknown()).nullable(),
  lines: z.array(z.record(z.unknown())).length(6),
  ganzhi: z.record(z.unknown()).nullable(),
  context: z.record(z.unknown()),
  temporalContext: z.record(z.unknown()).describe("LiuyaoTemporalContextV1: casting instant, time basis, timezone, effective traditional date, canonical month/day pillars, Six Spirits, void branches, strength-state provenance, and the normalized question horizon. Time-dependent fields are null together for a timeless manual chart."),
  display: z.record(z.unknown()),
  provenance: z.array(z.record(z.unknown())),
  assumptions: z.array(z.string()),
  canonicalResult: z.record(z.unknown()).describe("Exact strict calculator result for prepare_interpretation. Pass this nested object exactly; never pass the enriched top-level structuredContent."),
  viewModel: z.record(z.unknown()).describe("Presentation view model used to render the chart widget."),
  overview: z.record(z.unknown()).describe("Display-only fact overview; it cannot authorize interpretation or satisfy interpretation-report.v2 evidence references."),
  interpretationPolicy: interpretationPolicySchema,
  inputConfidence: z.enum(["A", "B", "C", "D"]).describe("Deterministic input-precision grade: A fully resolved, B boundary-sensitive, C reduced-precision signal (no casting time supplied), D reserved/unreachable today."),
  questionQualityWarnings: z.array(z.string()).describe("Non-blocking warnings about the optional question classification: which IL-TIF question-contract dimensions (domain/object/desiredOutcome/timeHorizon) are missing, or that no classification was supplied at all."),
};

export const liuyaoOutputSchema = liuyaoStructuredContentSchema;

export const castLiuyaoOutputSchema = {
  ...liuyaoStructuredContentSchema,
  castingMethod: z.literal("three-coins:web-crypto"),
};

type RandomBytes = { getRandomValues(array: Uint8Array): Uint8Array };

function castLine(random: RandomBytes): LiuyaoLineValue {
  const coins = random.getRandomValues(new Uint8Array(3));
  return coins.reduce<number>((sum, coin) => sum + (coin & 1 ? 3 : 2), 0) as LiuyaoLineValue;
}

type LiuyaoQuestionInput = {
  question: string;
  subjectName?: string;
  confirmedQuestion: boolean;
  classification?: LiuyaoQuestionClassification;
};

type OptionalCastingTimeInput = {
  castAtLocal?: string;
  timezone?: string;
  longitude?: number;
  timeBasis?: TimeBasis;
  dayBoundaryConvention?: DayBoundaryConvention;
  repeatedTimeDisambiguation?: RepeatedTimeDisambiguation;
};

type ConfirmedCastingTimeInput = Required<Pick<OptionalCastingTimeInput, "castAtLocal" | "timezone">>
  & Omit<OptionalCastingTimeInput, "castAtLocal" | "timezone">
  & { confirmationToken: string };

type ManualLiuyaoToolInput = LiuyaoQuestionInput & OptionalCastingTimeInput & {
  lines: LiuyaoLineValue[];
};

type RandomLiuyaoToolInput = LiuyaoQuestionInput & ConfirmedCastingTimeInput;

/** Cast six lines with Web Crypto, then pass them through the same deterministic core as manual input. */
export async function castLiuyaoWithRandom(input: RandomLiuyaoToolInput, random: RandomBytes) {
  let validated: z.output<typeof castLiuyaoRequestSchema>;
  try {
    const parsed = castLiuyaoRequestSchema.safeParse(input);
    if (!parsed.success) return buildLiuyaoToolErrorResult("LIUYAO_INVALID_INPUT");
    validated = parsed.data;
  } catch {
    return buildLiuyaoToolErrorResult("LIUYAO_INVALID_INPUT");
  }
  const payload = buildCastingConfirmationPayload({
    castAtLocal: validated.castAtLocal,
    timezone: validated.timezone,
    longitude: validated.longitude,
    timeBasis: validated.timeBasis,
    dayBoundaryConvention: validated.dayBoundaryConvention,
    repeatedTimeDisambiguation: validated.repeatedTimeDisambiguation,
  });
  const validation = validateConfirmationToken(validated.confirmationToken, payload, CONFIRMATION_TTL_MINUTES, Date.now());
  if (!validation.valid) {
    return {
      content: [{ type: "text" as const, text: `Confirmation invalid (${validation.reason}). Call confirm_casting_details with the current casting details, relay its summary to the user, and pass the token it returns.` }],
      isError: true,
    };
  }
  let lines: [LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue];
  try {
    lines = Array.from({ length: 6 }, () => castLine(random)) as typeof lines;
  } catch {
    return buildLiuyaoToolErrorResult("LIUYAO_CALCULATION_FAILED");
  }
  const { confirmationToken: _confirmationToken, ...calculationInput } = validated;
  const response = await calculateLiuyao({ ...calculationInput, lines });
  // `...response` forwards `_meta` (chartPresentation) from calculateLiuyao untouched.
  return {
    ...response,
    ...("structuredContent" in response && response.structuredContent ? {
      structuredContent: { ...response.structuredContent, castingMethod: "three-coins:web-crypto" },
    } : {}),
  };
}

export async function castLiuyao(input: RandomLiuyaoToolInput) {
  return castLiuyaoWithRandom(input, crypto);
}

export async function calculateLiuyao(input: ManualLiuyaoToolInput) {
  let validated: z.output<typeof liuyaoRequestSchema>;
  try {
    const parsed = liuyaoRequestSchema.safeParse(input);
    if (!parsed.success) return buildLiuyaoToolErrorResult("LIUYAO_INVALID_INPUT");
    validated = parsed.data;
  } catch {
    return buildLiuyaoToolErrorResult("LIUYAO_INVALID_INPUT");
  }
  if (validated.confirmedQuestion !== true) {
    return {
      content: [{ type: "text" as const, text: "Clarify the Liuyao subject and one concrete question in this conversation before casting or calculating the chart." }],
      isError: true,
    };
  }
  try {
    if (validated.castAtLocal && validated.timezone) {
      const validationError = validateSolarTimeSelection({
        timezone: validated.timezone,
        longitude: validated.longitude,
        timeBasis: validated.timeBasis,
        dayBoundaryConvention: validated.dayBoundaryConvention,
        repeatedTimeDisambiguation: validated.repeatedTimeDisambiguation,
      });
      if (validationError) throw new Error(validationError);
    }
    const timeBasis = validated.timeBasis ?? "civil";
    const dayBoundaryConvention = validated.dayBoundaryConvention ?? "civil-midnight";
    const timeAudit = validated.castAtLocal && validated.timezone ? normalizeSolarTime({
      civilDateTime: parseLocalDateTime(validated.castAtLocal),
      timezone: validated.timezone,
      longitude: validated.longitude,
      timeBasis,
      repeatedTimeDisambiguation: validated.repeatedTimeDisambiguation,
    }) : null;
    const result = validateLiuyaoReading(await new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: {
        lines: validated.lines as [LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue],
        question: validated.question,
        ...(validated.subjectName === undefined ? {} : { subjectName: validated.subjectName }),
        ...(validated.classification?.timeHorizon === undefined ? {} : { timeHorizon: validated.classification.timeHorizon }),
        ...(timeAudit === null ? {} : {
          castAt: offsetDateTimeInZone(
            correctedInstant(timeAudit, validated.timezone!, validated.repeatedTimeDisambiguation),
            validated.timezone!,
          ),
          timezone: validated.timezone,
          timeBasis,
        }),
      },
    }));
    // Capture the strict calculator result before public presentation and routing
    // fields are attached. Preparation consumes this nested object verbatim.
    const canonicalResult = result;
    const castingTime = timeAudit === null ? null : {
      timeAudit,
      dayBoundaryConvention,
      boundarySensitivity: buildBoundarySensitivity(timeAudit, dayBoundaryConvention),
      realInstant: timeAudit.utcInstant,
      correctedTraditionalWallTime: timeAudit.correctedLocalDateTime,
    };
    const inputConfidence = computeInputConfidenceGrade({
      reducedPrecisionSignal: castingTime === null,
      materialChange: castingTime?.boundarySensitivity.materialChange === true,
    });
    const questionQualityWarnings = evaluateLiuyaoQuestionQuality(validated.classification);
    const presentation = createLiuyaoPresentationProfile(result, validated.subjectName, castingTime);
    const enrichedResult = {
      ...result,
      canonicalResult,
      viewModel: createLiuyaoViewModel(presentation),
      overview: createLiuyaoInterpretationBrief(presentation, validated.subjectName),
      interpretationPolicy: interpretationPolicy("liuyao", validated.subjectName),
      inputConfidence,
      questionQualityWarnings,
    };
    const meta = chartPresentationMeta(createLiuyaoChartPresentation(presentation));
    return {
      content: [{ type: "text" as const, text: JSON.stringify(enrichedResult) }],
      structuredContent: enrichedResult,
      ...(meta === undefined ? {} : { _meta: meta }),
    };
  } catch {
    return buildLiuyaoToolErrorResult("LIUYAO_CALCULATION_FAILED");
  }
}

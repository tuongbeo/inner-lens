import { z } from "zod";

import { LiuyaoCalculator } from "../calculators/liuyao-calculator.js";
import type { LiuyaoLineValue } from "../core/contracts.js";
import { computeInputConfidenceGrade } from "../interpretation/input-confidence.js";
import { createLiuyaoInterpretationBrief } from "../interpretation/liuyao-brief.js";
import { evaluateLiuyaoQuestionQuality, type LiuyaoQuestionClassification } from "../interpretation/liuyao-question-quality.js";
import { interpretationPolicy, interpretationPolicySchema } from "../policies/conversation-policy.js";
import { createLiuyaoViewModel } from "../presentation/liuyao-view-model.js";
import { buildCastingConfirmationPayload, CONFIRMATION_TTL_MINUTES, validateConfirmationToken } from "../time/confirmation-token.js";
import type { DayBoundaryConvention, RepeatedTimeDisambiguation, TimeBasis } from "../time/contracts.js";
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

const liuyaoStructuredContentSchema = {
  system: z.literal("liuyao"),
  rawProfile: z.record(z.unknown()).describe("Calculated Liuyao chart data: lines, primary/changed hexagrams, Na Jia, Six Relations, Six Spirits, Shi/Ying, and casting-time audit."),
  assumptions: z.array(z.string()),
  viewModel: z.record(z.unknown()).describe("Presentation view model used to render the chart widget."),
  overview: z.record(z.unknown()).describe("Structured, evidence-linked interpretation brief."),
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
  const payload = buildCastingConfirmationPayload({
    castAtLocal: input.castAtLocal,
    timezone: input.timezone,
    longitude: input.longitude,
    timeBasis: input.timeBasis,
    dayBoundaryConvention: input.dayBoundaryConvention,
    repeatedTimeDisambiguation: input.repeatedTimeDisambiguation,
  });
  const validation = validateConfirmationToken(input.confirmationToken, payload, CONFIRMATION_TTL_MINUTES, Date.now());
  if (!validation.valid) {
    return {
      content: [{ type: "text" as const, text: `Confirmation invalid (${validation.reason}). Call confirm_casting_details with the current casting details, relay its summary to the user, and pass the token it returns.` }],
      isError: true,
    };
  }
  const lines = Array.from({ length: 6 }, () => castLine(random)) as [LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue];
  const response = await calculateLiuyao({ ...input, lines });
  return {
    ...response,
    structuredContent: response.structuredContent && {
      ...response.structuredContent,
      castingMethod: "three-coins:web-crypto",
    },
  };
}

export async function castLiuyao(input: RandomLiuyaoToolInput) {
  return castLiuyaoWithRandom(input, crypto);
}

export async function calculateLiuyao(input: ManualLiuyaoToolInput) {
  if (input.confirmedQuestion !== true) {
    return {
      content: [{ type: "text" as const, text: "Clarify the Liuyao subject and one concrete question in this conversation before casting or calculating the chart." }],
      isError: true,
    };
  }
  try {
    const hasCastingTimeField = [
      input.castAtLocal,
      input.timezone,
      input.longitude,
      input.timeBasis,
      input.dayBoundaryConvention,
      input.repeatedTimeDisambiguation,
    ].some((value) => value !== undefined);
    if (hasCastingTimeField && (!input.castAtLocal || !input.timezone)) {
      throw new Error("casting-time fields require both castAtLocal and timezone.");
    }
    if (input.castAtLocal && input.timezone) {
      const validationError = validateSolarTimeSelection({
        timezone: input.timezone,
        longitude: input.longitude,
        timeBasis: input.timeBasis,
        dayBoundaryConvention: input.dayBoundaryConvention,
        repeatedTimeDisambiguation: input.repeatedTimeDisambiguation,
      });
      if (validationError) throw new Error(validationError);
    }
    const castingTime = input.castAtLocal && input.timezone ? {
      localDateTime: input.castAtLocal,
      timezone: input.timezone,
      longitude: input.longitude,
      timeBasis: input.timeBasis ?? "civil",
      dayBoundaryConvention: input.dayBoundaryConvention ?? "civil-midnight",
      repeatedTimeDisambiguation: input.repeatedTimeDisambiguation,
    } : undefined;
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: {
        lines: input.lines as [LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue],
        question: input.question, subjectName: input.subjectName, castingTime,
      },
    });
    const castingTimeRaw = result.rawProfile.castingTime as { boundarySensitivity?: { materialChange?: unknown } } | null;
    const inputConfidence = computeInputConfidenceGrade({
      reducedPrecisionSignal: castingTimeRaw === null,
      materialChange: castingTimeRaw?.boundarySensitivity?.materialChange === true,
    });
    const questionQualityWarnings = evaluateLiuyaoQuestionQuality(input.classification);
    const enrichedResult = {
      ...result,
      viewModel: createLiuyaoViewModel(result.rawProfile),
      overview: createLiuyaoInterpretationBrief(result.rawProfile, input.subjectName),
      interpretationPolicy: interpretationPolicy("liuyao", input.subjectName),
      inputConfidence,
      questionQualityWarnings,
    };
    return {
      content: [{ type: "text" as const, text: JSON.stringify(enrichedResult) }],
      structuredContent: enrichedResult,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to calculate the Liuyao chart.";
    return { content: [{ type: "text" as const, text: message }], isError: true };
  }
}

import { z } from "zod";

import { LiuyaoCalculator } from "../calculators/liuyao-calculator.js";
import type { LiuyaoCastingMetadata } from "../calculators/liuyao/types.js";
import type { LiuyaoLineValue } from "../core/contracts.js";

const lineValue = z.union([z.literal(6), z.literal(7), z.literal(8), z.literal(9)]);
const sixLines = z.tuple([lineValue, lineValue, lineValue, lineValue, lineValue, lineValue]);
const question = z.string().trim().min(1).max(500);
const castAt = z.string().datetime({ offset: true });
const timezone = z.string().trim().min(1);

function requireTemporalPair(input: { castAt?: string; timezone?: string }, context: z.RefinementCtx) {
  if (Boolean(input.castAt) !== Boolean(input.timezone)) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "castAt and timezone must be supplied together.",
      path: input.castAt ? ["timezone"] : ["castAt"],
    });
  }
}

const liuyaoInput = z.object({
  lines: sixLines,
  question: question.optional(),
  castAt: castAt.optional(),
  timezone: timezone.optional(),
}).superRefine(requireTemporalPair);

const randomizedCastInput = z.object({
  question,
  castAt: castAt.optional(),
  timezone: timezone.optional(),
}).superRefine(requireTemporalPair);

export const liuyaoInputSchema = {
  lines: sixLines.describe("Six coin-method line values, bottom line first: 6, 7, 8, or 9."),
  question: question.optional().describe("Optional reflection question; it is echoed but not interpreted."),
  castAt: castAt.optional().describe("Optional offset-bearing ISO 8601 casting timestamp; requires timezone."),
  timezone: timezone.optional().describe("Optional IANA timezone for castAt; requires castAt."),
};

export const castLiuyaoInputSchema = {
  question: question.describe("The reflection question to associate with this randomized six-line cast."),
  castAt: castAt.optional().describe("Optional offset-bearing ISO 8601 casting timestamp; requires timezone."),
  timezone: timezone.optional().describe("Optional IANA timezone for castAt; requires castAt."),
};

type RandomBytes = { getRandomValues(array: Uint8Array): Uint8Array };

function castLine(random: RandomBytes): LiuyaoLineValue {
  const coins = random.getRandomValues(new Uint8Array(3));
  return coins.reduce<number>((sum, coin) => sum + (coin & 1 ? 3 : 2), 0) as LiuyaoLineValue;
}

function toolError(error: unknown) {
  const message = error instanceof Error ? error.message : "Unable to calculate the Liuyao chart.";
  return { content: [{ type: "text" as const, text: message }], isError: true as const };
}

/** Cast six lines with Web Crypto, then pass them through the same deterministic core as manual input. */
export async function castLiuyaoWithRandom(input: { question: string; castAt?: string; timezone?: string }, random: RandomBytes) {
  try {
    const validated = randomizedCastInput.parse(input);
    const lines = Array.from({ length: 6 }, () => castLine(random)) as [LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue];
    const response = await calculateLiuyao({ lines, ...validated });
    if (!("structuredContent" in response)) return response;
    const metadata: LiuyaoCastingMetadata = { castingMethod: "three-coins:web-crypto" };
    return {
      ...response,
      structuredContent: {
        ...response.structuredContent,
        metadata,
      },
    };
  } catch (error) {
    return toolError(error);
  }
}

export async function castLiuyao(input: { question: string; castAt?: string; timezone?: string }) {
  return castLiuyaoWithRandom(input, crypto);
}

export async function calculateLiuyao(input: z.input<typeof liuyaoInput>) {
  try {
    const validated = liuyaoInput.parse(input);
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: validated,
    });
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result) }],
      structuredContent: result,
    };
  } catch (error) {
    return toolError(error);
  }
}

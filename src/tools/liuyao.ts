import { z } from "zod";

import { LiuyaoCalculator } from "../calculators/liuyao-calculator.js";
import type { LiuyaoLineValue } from "../core/contracts.js";
import { interpretationPolicy } from "../policies/conversation-policy.js";

const lineValue = z.union([z.literal(6), z.literal(7), z.literal(8), z.literal(9)]);
const sixLines = z.tuple([lineValue, lineValue, lineValue, lineValue, lineValue, lineValue]);

export const liuyaoInputSchema = {
  lines: sixLines.describe("Six coin-method line values, bottom line first: 6, 7, 8, or 9."),
  question: z.string().trim().min(1).max(500).describe("One concrete, confirmed reflection question for this chart."),
  subjectName: z.string().trim().min(1).max(120).optional().describe("Name of the question subject as stated in this conversation; omit when no name was supplied."),
  confirmedQuestion: z.literal(true).describe("Set true once the question, subject, situation, and relevant time horizon are clear in this conversation."),
};

export const castLiuyaoInputSchema = {
  question: z.string().trim().min(1).max(500).describe("One concrete, confirmed reflection question for this randomized six-line cast."),
  subjectName: z.string().trim().min(1).max(120).optional().describe("Name of the question subject as stated in this conversation; omit when no name was supplied."),
  confirmedQuestion: z.literal(true).describe("Set true once the question, subject, situation, and relevant time horizon are clear in this conversation."),
};

type RandomBytes = { getRandomValues(array: Uint8Array): Uint8Array };

function castLine(random: RandomBytes): LiuyaoLineValue {
  const coins = random.getRandomValues(new Uint8Array(3));
  return coins.reduce<number>((sum, coin) => sum + (coin & 1 ? 3 : 2), 0) as LiuyaoLineValue;
}

/** Cast six lines with Web Crypto, then pass them through the same deterministic core as manual input. */
type LiuyaoToolInput = { question: string; subjectName?: string; confirmedQuestion: true };

export async function castLiuyaoWithRandom(input: LiuyaoToolInput, random: RandomBytes) {
  const lines = Array.from({ length: 6 }, () => castLine(random)) as [LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue];
  const response = await calculateLiuyao({ lines, question: input.question, subjectName: input.subjectName, confirmedQuestion: input.confirmedQuestion });
  return {
    ...response,
    structuredContent: response.structuredContent && {
      ...response.structuredContent,
      castingMethod: "three-coins:web-crypto",
    },
  };
}

export async function castLiuyao(input: LiuyaoToolInput) {
  return castLiuyaoWithRandom(input, crypto);
}

export async function calculateLiuyao(input: LiuyaoToolInput & { lines: [LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue] }) {
  if (input.confirmedQuestion !== true) {
    return {
      content: [{ type: "text" as const, text: "Clarify the Liuyao subject and one concrete question in this conversation before casting or calculating the chart." }],
      isError: true,
    };
  }
  try {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: { lines: input.lines, question: input.question, subjectName: input.subjectName },
    });
    const enrichedResult = {
      ...result,
      interpretationPolicy: interpretationPolicy("liuyao", input.subjectName),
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

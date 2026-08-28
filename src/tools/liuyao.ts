import { z } from "zod";

import { LiuyaoCalculator } from "../calculators/liuyao-calculator.js";
import type { LiuyaoLineValue } from "../core/contracts.js";

const lineValue = z.union([z.literal(6), z.literal(7), z.literal(8), z.literal(9)]);
const sixLines = z.tuple([lineValue, lineValue, lineValue, lineValue, lineValue, lineValue]);

export const liuyaoInputSchema = {
  lines: sixLines.describe("Six coin-method line values, bottom line first: 6, 7, 8, or 9."),
  question: z.string().trim().min(1).max(500).optional().describe("Optional reflection question; it is echoed but not interpreted."),
};

export const castLiuyaoInputSchema = {
  question: z.string().trim().min(1).max(500).describe("The reflection question to associate with this randomized six-line cast."),
};

type RandomBytes = { getRandomValues(array: Uint8Array): Uint8Array };

function castLine(random: RandomBytes): LiuyaoLineValue {
  const coins = random.getRandomValues(new Uint8Array(3));
  return coins.reduce<number>((sum, coin) => sum + (coin & 1 ? 3 : 2), 0) as LiuyaoLineValue;
}

/** Cast six lines with Web Crypto, then pass them through the same deterministic core as manual input. */
export async function castLiuyaoWithRandom(input: { question: string }, random: RandomBytes) {
  const lines = Array.from({ length: 6 }, () => castLine(random)) as [LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue];
  const response = await calculateLiuyao({ lines, question: input.question });
  return {
    ...response,
    structuredContent: response.structuredContent && {
      ...response.structuredContent,
      castingMethod: "three-coins:web-crypto",
    },
  };
}

export async function castLiuyao(input: { question: string }) {
  return castLiuyaoWithRandom(input, crypto);
}

export async function calculateLiuyao(input: { lines: [LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue]; question?: string }) {
  try {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: { lines: input.lines, question: input.question },
    });
    return {
      content: [{ type: "text" as const, text: JSON.stringify(result) }],
      structuredContent: result,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to calculate the Liuyao chart.";
    return { content: [{ type: "text" as const, text: message }], isError: true };
  }
}

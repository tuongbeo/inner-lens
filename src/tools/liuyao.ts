import { z } from "zod";

import { LiuyaoCalculator } from "../calculators/liuyao-calculator.js";
import type { LiuyaoLineValue } from "../core/contracts.js";

const lineValue = z.union([z.literal(6), z.literal(7), z.literal(8), z.literal(9)]);
const sixLines = z.tuple([lineValue, lineValue, lineValue, lineValue, lineValue, lineValue]);

export const liuyaoInputSchema = {
  lines: sixLines.describe("Six coin-method line values, bottom line first: 6, 7, 8, or 9."),
  question: z.string().trim().min(1).max(500).optional().describe("Optional reflection question; it is echoed but not interpreted."),
};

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

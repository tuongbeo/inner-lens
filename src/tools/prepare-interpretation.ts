import { z } from "zod";

import { prepareInterpretation } from "../interpretation/runtime/prepare-interpretation.js";
import { interpretationContextOutputSchema, readingContractSchema } from "../interpretation/runtime/contracts.js";

const PREPARATION_UNAVAILABLE = "PREPARATION_UNAVAILABLE: Interpretation preparation is unavailable for this result.";

/**
 * The tool accepts exact JSON-shaped calculator output and never reconstructs it
 * from display data, memory, or another conversation.
 */
export const prepareInterpretationInputSchema = z.object({
  system: z.enum(["liuyao", "bazi", "ziwei"]),
  canonicalResult: z.record(z.unknown()),
  temporalResult: z.record(z.unknown()).optional(),
  readingContract: readingContractSchema,
}).strict();

/** The public result is the strict, prose-free interpretation-context contract. */
export const prepareInterpretationOutputSchema: z.AnyZodObject = interpretationContextOutputSchema;

export async function prepareInterpretationTool(input: unknown): Promise<
  | { content: [{ type: "text"; text: string }]; structuredContent: Record<string, unknown> }
  | { isError: true; content: [{ type: "text"; text: string }] }
> {
  try {
    const preparedInput = prepareInterpretationInputSchema.parse(input);
    const context = await prepareInterpretation(preparedInput);
    return {
      content: [{ type: "text" as const, text: JSON.stringify(context) }],
      structuredContent: prepareInterpretationOutputSchema.parse(context),
    };
  } catch {
    return {
      isError: true,
      content: [{ type: "text" as const, text: PREPARATION_UNAVAILABLE }],
    };
  }
}

import { z } from "zod";

import { prepareInterpretation } from "../interpretation/runtime/prepare-interpretation.js";
import {
  interpretationContextOutputSchema,
  readingContractSchema,
  systemTargetPeriodCompatibilityIssue,
} from "../interpretation/runtime/contracts.js";
import { routeSystemIssue } from "../interpretation/routing.js";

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

/** Apply semantic compatibility after the strict public JSON-schema boundary. */
export function parsePrepareInterpretationInput(input: unknown): z.output<typeof prepareInterpretationInputSchema> {
  const parsed = prepareInterpretationInputSchema.parse(input);
  const issue = systemTargetPeriodCompatibilityIssue(parsed.system, parsed.readingContract.targetPeriod);
  if (issue !== null) {
    throw new Error(issue);
  }
  const routeIssue = routeSystemIssue(parsed.system, parsed.readingContract.route);
  if (routeIssue !== null) {
    throw new Error(routeIssue);
  }
  return parsed;
}

/** The public result is the strict, prose-free interpretation-context contract. */
export const prepareInterpretationOutputSchema: z.AnyZodObject = interpretationContextOutputSchema;

export function preparationUnavailableToolResult(): {
  isError: true;
  content: [{ type: "text"; text: string }];
} {
  return {
    isError: true,
    content: [{ type: "text", text: PREPARATION_UNAVAILABLE }],
  };
}

export async function prepareInterpretationTool(input: unknown): Promise<
  | { content: [{ type: "text"; text: string }]; structuredContent: Record<string, unknown> }
  | { isError: true; content: [{ type: "text"; text: string }] }
> {
  try {
    const preparedInput = parsePrepareInterpretationInput(input);
    const context = await prepareInterpretation(preparedInput);
    return {
      content: [{ type: "text" as const, text: JSON.stringify(context) }],
      structuredContent: prepareInterpretationOutputSchema.parse(context),
    };
  } catch {
    return preparationUnavailableToolResult();
  }
}

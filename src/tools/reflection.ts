import { z } from "zod";

import { getCompatibilityContext, getLifeCycleContext } from "../core/bazi-reflection.js";

export const lifeCycleInputSchema = {
  baziProfile: z.record(z.unknown()).describe("The exact structuredContent.canonicalResult Bazi profile returned by generate_personal_profile in this current conversation; never reconstruct it from memory or another chat."),
  year: z.number().int().min(1900).max(2200).describe("Year to place in the Bazi life-cycle context."),
};

export const compatibilityInputSchema = {
  firstBaziProfile: z.record(z.unknown()).describe("Exact first structuredContent.canonicalResult Bazi profile returned by the personal-profile tool in this current conversation."),
  secondBaziProfile: z.record(z.unknown()).describe("Exact second structuredContent.canonicalResult Bazi profile returned by the personal-profile tool in this current conversation."),
};

const daYunStepSchema = z.object({
  step: z.number(),
  ganZhi: z.string(),
  startAge: z.number(),
  endAge: z.number(),
  startYear: z.number(),
  endYear: z.number(),
});

export const lifeCycleOutputSchema = {
  requestedYear: z.number(),
  annualPillar: z.string(),
  activeDecade: daYunStepSchema.nullable(),
  nextDecade: daYunStepSchema.nullable(),
  calculationNotes: z.array(z.string()),
};

const branchRelationSchema = z.enum(["六合", "三合", "六冲", "三刑", "六害", "无"]);

export const compatibilityOutputSchema = {
  dayPillars: z.tuple([z.string(), z.string()]),
  monthPillars: z.tuple([z.string(), z.string()]),
  dayBranchRelation: branchRelationSchema,
  monthBranchRelation: branchRelationSchema,
  calculationNotes: z.array(z.string()),
};

export async function generateLifeCycleContext(input: { baziProfile: Record<string, unknown>; year: number }) {
  try {
    const result = getLifeCycleContext(input.baziProfile, input.year);
    return { content: [{ type: "text" as const, text: JSON.stringify(result) }], structuredContent: result };
  } catch (error) {
    return { content: [{ type: "text" as const, text: error instanceof Error ? error.message : "Unable to create life-cycle context." }], isError: true };
  }
}

export async function generateCompatibilityContext(input: { firstBaziProfile: Record<string, unknown>; secondBaziProfile: Record<string, unknown> }) {
  try {
    const result = getCompatibilityContext(input.firstBaziProfile, input.secondBaziProfile);
    return { content: [{ type: "text" as const, text: JSON.stringify(result) }], structuredContent: result };
  } catch (error) {
    return { content: [{ type: "text" as const, text: error instanceof Error ? error.message : "Unable to create compatibility context." }], isError: true };
  }
}

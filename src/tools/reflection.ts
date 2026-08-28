import { z } from "zod";

import { getCompatibilityContext, getLifeCycleContext } from "../core/bazi-reflection.js";

export const lifeCycleInputSchema = {
  baziProfile: z.record(z.unknown()).describe("The exact rawProfile returned by generate_personal_profile with system=bazi in this current conversation; never reconstruct it from memory or another chat."),
  year: z.number().int().min(1900).max(2200).describe("Year to place in the Bazi life-cycle context."),
};

export const compatibilityInputSchema = {
  firstBaziProfile: z.record(z.unknown()).describe("Exact first rawProfile returned by the Bazi personal-profile tool in this current conversation."),
  secondBaziProfile: z.record(z.unknown()).describe("Exact second rawProfile returned by the Bazi personal-profile tool in this current conversation."),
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

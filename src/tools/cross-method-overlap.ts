import { z } from "zod";

import { computeCrossMethodOverlap, type CrossMethodOverlapInput } from "../interpretation/cross-method-overlap.js";

const overviewSectionSchema = z.object({
  domain: z.string(),
  evidence: z.array(z.object({ id: z.string() }).passthrough()),
}).passthrough();

export const crossMethodOverlapInputSchema = {
  inputs: z.array(z.object({
    method: z.enum(["bazi", "ziwei", "liuyao"]),
    overview: z.object({ sections: z.array(overviewSectionSchema) }).passthrough(),
  })).min(1).describe("The exact overview payloads already returned by generate_personal_profile/cast_liuyao/calculate_liuyao_chart for each method in this current conversation; never reconstruct them from memory."),
};

export const crossMethodOverlapOutputSchema = {
  overlap: z.array(z.object({
    commonDomain: z.string(),
    contributingMethods: z.array(z.enum(["bazi", "ziwei", "liuyao"])),
    evidenceRefs: z.array(z.object({
      method: z.enum(["bazi", "ziwei", "liuyao"]),
      evidenceIds: z.array(z.string()),
    })),
  })).describe("Common domains with structural evidence from more than one method. Never includes a resultType or any classification — only structural overlap."),
};

export async function getCrossMethodOverlap(input: { inputs: CrossMethodOverlapInput[] }) {
  try {
    const overlap = computeCrossMethodOverlap(input.inputs);
    return { content: [{ type: "text" as const, text: JSON.stringify({ overlap }) }], structuredContent: { overlap } };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to compute cross-method overlap.";
    return { content: [{ type: "text" as const, text: message }], isError: true };
  }
}

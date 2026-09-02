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
  })).min(1).describe("Metadata-only overview inputs from current-conversation tool results. This taxonomy helper does not authorize interpretation, synthesis, or judgment."),
};

export const crossMethodOverlapOutputSchema = {
  overlap: z.array(z.object({
    commonDomain: z.string(),
    contributingMethods: z.array(z.enum(["bazi", "ziwei", "liuyao"])),
    evidenceRefs: z.array(z.object({
      method: z.enum(["bazi", "ziwei", "liuyao"]),
      evidenceIds: z.array(z.string()),
    })),
  })).describe("Metadata-only common-domain taxonomy overlap. It never includes a resultType, interpretation, synthesis, or judgment."),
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

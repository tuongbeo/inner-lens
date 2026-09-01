import { z } from "zod";

import { renderZiweiSvg } from "../presentation/ziwei-svg.js";
import { createZiweiViewModel } from "../presentation/ziwei-view-model.js";

export const ziweiChartInputSchema = {
  rawProfile: z.record(z.unknown()).describe("The exact canonical Ziwei profile returned by generate_personal_profile in this current conversation; the field name is retained for input compatibility."),
};

export const ziweiChartOutputSchema = {
  format: z.literal("image/svg+xml"),
  svg: z.string(),
  plainText: z.string(),
  viewModel: z.record(z.unknown()).describe("Ziwei presentation view model used to render the SVG."),
};

/** Render only the supplied validated result; this tool has no storage or external assets. */
export function exportZiweiChart(input: { rawProfile: Record<string, unknown> }) {
  try {
    const viewModel = createZiweiViewModel(input.rawProfile);
    const rendered = renderZiweiSvg(viewModel);
    return {
      content: [{ type: "text" as const, text: rendered.svg }, { type: "text" as const, text: rendered.plainText }],
      structuredContent: { format: "image/svg+xml", svg: rendered.svg, plainText: rendered.plainText, viewModel },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid Ziwei profile.";
    return { content: [{ type: "text" as const, text: message }], isError: true };
  }
}

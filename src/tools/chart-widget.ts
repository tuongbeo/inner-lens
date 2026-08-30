import { z } from "zod";
import { isZiweiViewModel } from "../presentation/ziwei-view-model.js";
import { renderZiweiSvg } from "../presentation/ziwei-svg.js";

const escapeXml = (value: string) => value.replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;",
})[character]!);

export const chartWidgetInputSchema = {
  title: z.string().trim().min(1).max(80).default("Inner Lens Chart"),
  chart: z.record(z.unknown()).describe("Structured chart data returned by an Inner Lens calculation tool."),
};

export const chartWidgetOutputSchema = {
  format: z.literal("image/svg+xml"),
  svg: z.string(),
  truncated: z.boolean(),
  plainText: z.string().optional(),
};

/** Export a portable, script-free SVG rather than retaining or hosting personal chart data. */
export function exportChartWidget(input: { title: string; chart: Record<string, unknown> }) {
  if (isZiweiViewModel(input.chart)) {
    const rendered = renderZiweiSvg(input.chart, input.title);
    return {
      content: [{ type: "text" as const, text: rendered.svg }],
      structuredContent: { format: "image/svg+xml", svg: rendered.svg, truncated: false, plainText: rendered.plainText },
    };
  }
  const payload = JSON.stringify(input.chart, null, 2);
  const rows = payload.split("\n").slice(0, 24);
  const height = 96 + rows.length * 18;
  const text = rows.map((row, index) => `<text x="24" y="${82 + index * 18}" class="data">${escapeXml(row)}</text>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="${height}" viewBox="0 0 720 ${height}" role="img" aria-label="${escapeXml(input.title)}"><style>.bg{fill:#faf7f0}.title{font:600 22px system-ui;fill:#28241f}.data{font:13px ui-monospace,monospace;fill:#49423a}</style><rect class="bg" width="720" height="${height}" rx="16"/><text x="24" y="42" class="title">${escapeXml(input.title)}</text>${text}</svg>`;
  return {
    content: [{ type: "text" as const, text: svg }],
    structuredContent: { format: "image/svg+xml", svg, truncated: payload.split("\n").length > rows.length },
  };
}

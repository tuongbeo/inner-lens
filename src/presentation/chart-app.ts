import { CHART_APP_HTML } from "./generated/chart-app-html.js";

export const CHART_APP_URI = "ui://widget/inner-lens-chart.html";

/** Version of the checked-in chart renderer used by existing calculation tools. */
export const CHART_WIDGET_RENDERER_VERSION = 1;

/**
 * Self-contained Apps SDK component, bundled from `src/ui` by
 * `scripts/generate-chart-app.ts`. It deliberately has no remote scripts,
 * fonts, images, network calls, or storage: the current tool result is its
 * sole data source.
 */
export function renderChartAppHtml(): string {
  return CHART_APP_HTML;
}

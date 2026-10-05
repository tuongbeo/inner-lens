// Shared, non-spec helper for the chart-app Playwright suite. Fixtures are
// built from the real calculators and presentation builders (fictional birth
// data and casting only). The widget HTML is the generated, self-contained
// bundle returned by `renderChartAppHtml()`, loaded with `page.setContent`,
// so no Worker or network is needed.

import { BaziCalculator } from "../src/calculators/bazi-calculator.js";
import { ZiweiCalculator } from "../src/calculators/ziwei-calculator.js";
import { createBaziViewModel } from "../src/presentation/bazi-view-model.js";
import { createZiweiViewModel } from "../src/presentation/ziwei-view-model.js";
import { createBaziChartPresentation, chartPresentationMeta } from "../src/presentation/chart-presentation.js";
import { renderChartAppHtml } from "../src/presentation/chart-app.js";
import { calculateLiuyao } from "../src/tools/liuyao.js";

export interface ChartFixture {
  toolOutput: unknown;
  toolResponseMetadata?: unknown;
}

export type ChartSystemName = "ziwei" | "bazi" | "liuyao";

export async function ziweiFixture(): Promise<ChartFixture> {
  const result = await new ZiweiCalculator().calculate({
    system: "ziwei",
    birth: { subjectName: "Nguyễn An", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh", place: "Hà Nội", gender: "M" },
  });
  return { toolOutput: { viewModel: createZiweiViewModel(result) } };
}

export async function baziFixture(): Promise<ChartFixture> {
  const result = await new BaziCalculator().calculate({
    system: "bazi",
    birth: { subjectName: "Nguyễn An", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender: "M" },
  });
  const viewModel = createBaziViewModel(result);
  return {
    toolOutput: { viewModel },
    toolResponseMetadata: chartPresentationMeta(createBaziChartPresentation(viewModel)),
  };
}

export const LIUYAO_FIXTURE_LINES = [9, 7, 7, 8, 8, 6] as const;

export async function liuyaoFixture(): Promise<ChartFixture> {
  const response = await calculateLiuyao({
    subjectName: "Nguyễn An",
    lines: [...LIUYAO_FIXTURE_LINES],
    question: "Tôi có nên đổi việc không?",
    confirmedQuestion: true,
    castAtLocal: "2026-11-03T23:45:00",
    timezone: "Asia/Ho_Chi_Minh",
    timeBasis: "civil",
  });
  if ("isError" in response && response.isError) throw new Error("liuyao fixture failed");
  const ok = response as { structuredContent?: unknown; _meta?: unknown };
  if (!ok.structuredContent) throw new Error("liuyao fixture failed");
  return { toolOutput: ok.structuredContent, toolResponseMetadata: ok._meta };
}

export const fixtures: Record<ChartSystemName, () => Promise<ChartFixture>> = {
  ziwei: ziweiFixture,
  bazi: baziFixture,
  liuyao: liuyaoFixture,
};

function jsonForInlineScript(value: unknown): string {
  return JSON.stringify(value ?? null).replace(/<\/(script)/gi, "<\\/$1").replace(/<!--/g, "<\\!--");
}

/**
 * Loads the chart widget with `window.openai` set before the widget's own
 * inline script runs, by splicing a `<script>` before the first `<script>`.
 */
export async function loadChartApp(
  page: { setContent: (html: string, options?: { waitUntil?: "load" }) => Promise<void> },
  output: { toolOutput: unknown; toolResponseMetadata?: unknown; theme?: "light" | "dark" },
): Promise<void> {
  const html = renderChartAppHtml();
  const index = html.indexOf("<script>");
  if (index === -1) throw new Error("expected the chart widget to contain an inline <script>");
  const openai: Record<string, unknown> = { toolOutput: output.toolOutput };
  if (output.toolResponseMetadata !== undefined) openai.toolResponseMetadata = output.toolResponseMetadata;
  if (output.theme) openai.theme = output.theme;
  const injected = `<script>window.openai = ${jsonForInlineScript(openai)};</script>`;
  await page.setContent(html.slice(0, index) + injected + html.slice(index), { waitUntil: "load" });
}

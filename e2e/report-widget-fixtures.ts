import { readFileSync } from "node:fs";

// Shared, non-spec helper for the Task 3 report-widget Playwright suites
// (`report-widget.spec.ts` and `report-widget.visual.spec.ts`). Not itself a
// test file -- Playwright only picks up `*.spec.ts` -- so both suites can
// build the same real, server-validated fixtures without duplicating the
// calculator/prepare/validate pipeline that `test/report-app.test.ts`
// already exercises for the vitest side of this contract.

import { BaziCalculator } from "../src/calculators/bazi-calculator.js";
import { LiuyaoCalculator } from "../src/calculators/liuyao-calculator.js";
import { ZiweiCalculator } from "../src/calculators/ziwei-calculator.js";
import { prepareInterpretation } from "../src/interpretation/runtime/prepare-interpretation.js";
import { validateInterpretationReportTool } from "../src/tools/validate-interpretation-report.js";
import worker from "../src/index.js";

export const REPORT_APP_URI = "ui://widget/inner-lens-report.html";

let cachedReportHtml: Promise<string> | undefined;

/** Fetches the real, currently-published widget resource straight from the Worker. */
export function fetchReportResourceHtml(): Promise<string> {
  cachedReportHtml ??= (async () => {
    const response = await worker.fetch(new Request("https://inner-lens.test/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "resources/read",
        params: { uri: REPORT_APP_URI },
      }),
    }), {} as never, {} as never);
    const text = (await response.text()).replace("event: message\ndata: ", "");
    const parsed = JSON.parse(text) as { result: { contents: [{ text: string }] } };
    return parsed.result.contents[0].text;
  })();
  return cachedReportHtml;
}

/**
 * The end-to-end pipeline above (calculator -> prepareInterpretation ->
 * validate at attempt 1) always validates against the pristine, materially
 * empty `reportScaffold` -- there is no active, evidence-bearing material
 * claim for it to cite yet. For a widget report that actually has claim
 * blocks and evidence citations to interact with, reuse the same
 * hand-authored, schema- and semantics-valid Ziwei fixture the vitest suite
 * (`test/report-app.test.ts`) already exercises.
 */
export function evidenceBearingValidatedOutput(): unknown {
  return JSON.parse(readFileSync(
    new URL("../test/fixtures/reports/validated-ziwei-v2.json", import.meta.url),
    "utf8",
  ));
}

export type ReportSystem = "bazi" | "ziwei" | "liuyao";

async function canonicalResultFor(system: ReportSystem) {
  if (system === "bazi") {
    return new BaziCalculator().calculate({
      system, birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
    });
  }
  if (system === "ziwei") {
    return new ZiweiCalculator().calculate({
      system, birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
    });
  }
  return new LiuyaoCalculator().calculate({ system, liuyao: { lines: [7, 8, 9, 7, 8, 6] } });
}

function readingContractFor(system: ReportSystem, language: "vi" | "en", targetPeriod: unknown) {
  return {
    requestType: system === "liuyao" ? "question" as const : "natal" as const,
    domains: [system === "liuyao" ? "question" : "career"],
    targetPeriod: targetPeriod ?? null,
    language,
    schoolProfileId: system === "bazi"
      ? "bazi.school.ziping-structure.v1" as const
      : system === "ziwei"
        ? "ziwei.school.zhongzhou.v1" as const
        : "liuyao.school.jingfang-zengshan.v1" as const,
  };
}

/** A real, end-to-end server-validated `render-validated` output for one system. */
export async function validatedReportOutput(
  system: ReportSystem,
  language: "vi" | "en" = "vi",
  targetPeriod: { start: string; end: string; granularity: "annual" | "casting-moment" } | null = null,
): Promise<unknown> {
  const canonicalResult = await canonicalResultFor(system);
  const readingContract = readingContractFor(system, language, targetPeriod);
  const context = await prepareInterpretation({ system, canonicalResult, readingContract });
  const result = await validateInterpretationReportTool({
    canonicalResult,
    readingContract,
    preparedContextDigest: context.preparedContextDigest,
    report: context.reportScaffold,
    attempt: 1,
  });
  if (!("structuredContent" in result)) throw new Error("expected validator structured content");
  return result.structuredContent;
}

/** A real, end-to-end server-built `render-facts-only` output for one system. */
export async function factsOnlyReportOutput(system: ReportSystem, language: "vi" | "en" = "vi"): Promise<unknown> {
  const canonicalResult = await canonicalResultFor(system);
  const readingContract = readingContractFor(system, language, null);
  const context = await prepareInterpretation({ system, canonicalResult, readingContract });
  const result = await validateInterpretationReportTool({
    canonicalResult,
    readingContract,
    preparedContextDigest: context.preparedContextDigest,
    report: { schemaVersion: "invalid-candidate" },
    attempt: 2,
  });
  if (!("structuredContent" in result)) throw new Error("expected validator structured content");
  return result.structuredContent;
}

function jsonForInlineScript(value: unknown): string {
  // Safe for embedding inside a <script> element: a literal "</script" (in
  // any case) inside the JSON string would otherwise close the tag early.
  return JSON.stringify(value).replace(/<\/(script)/gi, "<\\/$1");
}

/**
 * Loads the real widget resource into the page with `window.openai.toolOutput`
 * already set before the widget's own inline script runs. `page.setContent()`
 * does not reliably fire `page.addInitScript()` callbacks (no real navigation
 * occurs), so instead this splices a tiny `<script>` setting `window.openai`
 * directly into the fetched HTML, immediately before the widget's own
 * `<script>` tag -- browsers run inline scripts in document order, so the
 * assignment is guaranteed to land before `render(window.openai...)` does.
 */
export async function loadReportWidget(
  page: { setContent: (html: string, options?: { waitUntil?: "load" }) => Promise<void> },
  toolOutput: unknown,
): Promise<void> {
  const html = await fetchReportResourceHtml();
  const marker = "<script>";
  const index = html.indexOf(marker);
  if (index === -1) throw new Error("expected the widget resource to contain an inline <script>");
  const injected = `<script>window.openai = { toolOutput: ${jsonForInlineScript(toolOutput)} };</script>`;
  const spliced = html.slice(0, index) + injected + html.slice(index);
  await page.setContent(spliced, { waitUntil: "load" });
}

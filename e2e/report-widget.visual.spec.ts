import { expect, test } from "@playwright/test";

import {
  evidenceBearingValidatedOutput,
  factsOnlyReportOutput,
  loadReportWidget,
  validatedReportOutput,
} from "./report-widget-fixtures.js";

// Deterministic screenshots for the authoritative report widget, covering
// the brief's checklist: 320/768/1280px widths, long Vietnamese text,
// English parity, light/dark contrast, facts-only state, and each system's
// report. Stored under `e2e/__screenshots__/report-widget/` via the
// `report-widget` project's `snapshotPathTemplate` in playwright.config.ts.

const widthCases = [
  ["bazi-validated-vi-320", "bazi", "vi", 320],
  ["bazi-validated-vi-768", "bazi", "vi", 768],
  ["bazi-validated-vi-1280", "bazi", "vi", 1280],
  ["bazi-validated-en-768", "bazi", "en", 768],
] as const;

for (const [name, system, language, width] of widthCases) {
  test(name, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await loadReportWidget(page, await validatedReportOutput(system, language));
    await expect(page).toHaveScreenshot(`${name}.png`, {
      animations: "disabled",
      fullPage: true,
      maxDiffPixelRatio: 0.01,
    });
  });
}

for (const system of ["ziwei", "liuyao"] as const) {
  test(`${system}-validated-vi-768`, async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1000 });
    await loadReportWidget(page, await validatedReportOutput(system, "vi"));
    await expect(page).toHaveScreenshot(`${system}-validated-vi-768.png`, {
      animations: "disabled",
      fullPage: true,
      maxDiffPixelRatio: 0.01,
    });
  });
}

for (const [name, language] of [["facts-only-vi-768", "vi"], ["facts-only-en-768", "en"]] as const) {
  test(name, async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1000 });
    await loadReportWidget(page, await factsOnlyReportOutput("ziwei", language));
    // The full Ziwei fact list renders ~34,000px tall, which made each baseline over 5 MiB (the
    // plugin directory rejects such files). The top of the page covers the facts-only header, the
    // metadata grid and the first fact groups; the full fact list is asserted in report-widget.spec.ts.
    await expect(page).toHaveScreenshot(`${name}.png`, {
      animations: "disabled",
      fullPage: true,
      clip: { x: 0, y: 0, width: 768, height: 2400 },
      maxDiffPixelRatio: 0.01,
    });
  });
}

test("evidence-bearing-vi-768", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1400 });
  await loadReportWidget(page, evidenceBearingValidatedOutput());
  await expect(page).toHaveScreenshot("evidence-bearing-vi-768.png", {
    animations: "disabled",
    fullPage: true,
    maxDiffPixelRatio: 0.01,
  });
});

test("long-vietnamese-text-vi-768", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1400 });
  const output = evidenceBearingValidatedOutput() as {
    validatedReport: { structuralDiagnosis: Array<{ centralFinding: string }> };
  };
  output.validatedReport.structuralDiagnosis[0]!.centralFinding =
    "Đây là một đoạn văn bản tiếng Việt rất dài để kiểm tra khả năng bọc dòng của bố cục báo cáo diễn giải, "
    .repeat(40).trim();
  await loadReportWidget(page, output);
  await expect(page).toHaveScreenshot("long-vietnamese-text-vi-768.png", {
    animations: "disabled",
    fullPage: true,
    maxDiffPixelRatio: 0.01,
  });
});

test("dark-vi-768", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 768, height: 1000 });
  await loadReportWidget(page, await validatedReportOutput("liuyao", "vi"));
  await expect(page).toHaveScreenshot("dark-vi-768.png", {
    animations: "disabled",
    fullPage: true,
    maxDiffPixelRatio: 0.01,
  });
});

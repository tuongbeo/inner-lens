import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import {
  evidenceBearingValidatedOutput,
  factsOnlyReportOutput,
  loadReportWidget,
  validatedReportOutput,
} from "./report-widget-fixtures.js";

test.describe("report widget: accessibility", () => {
  test("validated Vietnamese report has no serious or critical axe violations", async ({ page }) => {
    await loadReportWidget(page, await validatedReportOutput("bazi", "vi"));
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const violations = results.violations.filter((violation) => ["serious", "critical"].includes(violation.impact ?? ""));
    expect(violations).toEqual([]);
  });

  test("English facts-only report has no serious or critical axe violations", async ({ page }) => {
    await loadReportWidget(page, await factsOnlyReportOutput("ziwei", "en"));
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const violations = results.violations.filter((violation) => ["serious", "critical"].includes(violation.impact ?? ""));
    expect(violations).toEqual([]);
  });

  test("dark color scheme has no serious or critical axe violations", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await loadReportWidget(page, await validatedReportOutput("liuyao", "vi"));
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const violations = results.violations.filter((violation) => ["serious", "critical"].includes(violation.impact ?? ""));
    expect(violations).toEqual([]);
  });

  test("headings form a single semantic hierarchy: one h1, then h2s, no skipped levels", async ({ page }) => {
    await loadReportWidget(page, await validatedReportOutput("bazi", "vi"));

    await expect(page.locator("h1")).toHaveCount(1);
    const h2Count = await page.locator("h2").count();
    expect(h2Count).toBeGreaterThan(0);
    const h4Count = await page.locator("h4").count();
    expect(h4Count).toBe(0);
  });
});

test.describe("report widget: keyboard traversal and expandable evidence", () => {
  test("evidence disclosures are keyboard-reachable, real buttons, and show a visible focus ring", async ({ page }) => {
    await loadReportWidget(page, evidenceBearingValidatedOutput());

    const firstToggle = page.locator("[data-evidence-ref] button.evidence-toggle").first();
    await firstToggle.focus();
    await expect(firstToggle).toBeFocused();
    await expect(firstToggle).toHaveAttribute("aria-expanded", "false");

    const outline = await firstToggle.evaluate((node) => getComputedStyle(node).outlineStyle);
    expect(outline).not.toBe("none");

    const panel = page.locator("[data-evidence-ref]").first().locator(".evidence-panel");
    await expect(panel).toBeHidden();
    await page.keyboard.press("Enter");
    await expect(firstToggle).toHaveAttribute("aria-expanded", "true");
    await expect(panel).toBeVisible();
  });

  test("Tab reaches the skip link first and it targets the report root", async ({ page }) => {
    await loadReportWidget(page, await validatedReportOutput("bazi", "vi"));

    await page.keyboard.press("Tab");
    const skipLink = page.locator(".skip-link");
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toHaveAttribute("href", "#root");
  });
});

test.describe("report widget: responsive layout", () => {
  for (const width of [320, 768, 1280] as const) {
    test(`does not overflow horizontally at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await loadReportWidget(page, await validatedReportOutput("ziwei", "vi"));

      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
  }

  test("a 100k-character claim does not widen the layout at 320px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    const output = evidenceBearingValidatedOutput() as {
      validatedReport: { structuralDiagnosis: Array<{ centralFinding: string }>; limitations: string[] };
    };
    const longText = "A".repeat(100_000);
    output.validatedReport.structuralDiagnosis[0]!.centralFinding = longText;
    output.validatedReport.limitations = [longText];

    await loadReportWidget(page, output);

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await expect(page.locator("body")).toContainText(longText);
  });
});

test.describe("report widget: locale parity and states", () => {
  test("Vietnamese and English validated reports expose the same section structure", async ({ page }) => {
    await loadReportWidget(page, await validatedReportOutput("bazi", "vi"));
    const viSections = await page.locator("[data-section]").evaluateAll(
      (nodes) => nodes.map((node) => node.getAttribute("data-section")),
    );

    await loadReportWidget(page, await validatedReportOutput("bazi", "en"));
    const enSections = await page.locator("[data-section]").evaluateAll(
      (nodes) => nodes.map((node) => node.getAttribute("data-section")),
    );

    expect(enSections).toEqual(viSections);
    await expect(page.locator("body")).toContainText("Validated interpretation report");
  });

  test("facts-only state renders only the facts section, no interpretive sections", async ({ page }) => {
    await loadReportWidget(page, await factsOnlyReportOutput("liuyao", "vi"));

    await expect(page.locator("[data-section='facts']")).toBeVisible();
    for (const section of ["structural-diagnosis", "domain-analysis", "timeline", "scenarios", "actions"]) {
      await expect(page.locator(`[data-section='${section}']`)).toHaveCount(0);
    }
  });

  for (const system of ["bazi", "ziwei", "liuyao"] as const) {
    test(`renders a real server-validated ${system} report without falling back to "Report unavailable"`, async ({ page }) => {
      // A freshly prepared, materially empty reportScaffold (no active claim
      // has been asserted yet) is still a legitimate `render-validated`
      // result -- this proves the widget accepts it end to end for every
      // system, same as `test/report-app.test.ts`'s equivalent vitest case.
      await loadReportWidget(page, await validatedReportOutput(system, "vi"));
      await expect(page.locator("body")).not.toContainText("Report unavailable");
      await expect(page.locator(".hero")).toBeVisible();
      await expect(page.locator("[data-section='limitations']")).toBeVisible();
    });
  }

  test("a claim- and evidence-bearing validated report renders its claims and audit trail", async ({ page }) => {
    await loadReportWidget(page, evidenceBearingValidatedOutput());
    await expect(page.locator("body")).not.toContainText("Report unavailable");
    await expect(page.locator("[data-claim-id]").first()).toBeVisible();
    await expect(page.locator("[data-evidence-ref]").first()).toBeVisible();
  });

  test("reduced motion is honored: transition/animation durations collapse to effectively zero", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await loadReportWidget(page, await validatedReportOutput("bazi", "vi"));

    const durationMs = await page.locator(".skip-link").evaluate((node) => {
      const style = getComputedStyle(node);
      return parseFloat(style.transitionDuration) * 1000;
    });
    expect(durationMs).toBeLessThanOrEqual(1);
  });
});

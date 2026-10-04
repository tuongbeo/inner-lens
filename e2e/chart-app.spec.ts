import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { fixtures, loadChartApp, type ChartSystemName } from "./chart-app-fixtures.js";

const systems: ChartSystemName[] = ["ziwei", "bazi", "liuyao"];
const themes = ["light", "dark"] as const;
const contentSelector = "[data-palace-index], .bazi-table, .hex-table";

async function load(page: Page, system: ChartSystemName, theme?: "light" | "dark", dropMeta = false) {
  const f = await fixtures[system]();
  await loadChartApp(page, {
    toolOutput: f.toolOutput,
    ...(dropMeta ? {} : { toolResponseMetadata: f.toolResponseMetadata }),
    ...(theme ? { theme } : {}),
  });
  await expect(page.locator(contentSelector).first()).toBeAttached();
}

const scrollOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const system of systems) {
  for (const theme of themes) {
    test(`axe has no serious or critical violations: ${system} ${theme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await load(page, system, theme);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      const violations = results.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? ""));
      expect(violations).toEqual([]);
    });
  }

  test(`has no page-level horizontal scroll at 320, 768 and 1280 px: ${system}`, async ({ page }) => {
    await load(page, system);
    for (const width of [320, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await scrollOverflow(page), `${system} at ${width}px`).toBeLessThanOrEqual(0);
    }
  });
}

test("ziwei palaces form a single column at 320 px", async ({ page }) => {
  await load(page, "ziwei");
  await page.setViewportSize({ width: 320, height: 800 });
  const xs = await page.locator("[data-palace-index]").evaluateAll((nodes) =>
    nodes.slice(0, 2).map((n) => Math.round(n.getBoundingClientRect().left)));
  expect(xs).toHaveLength(2);
  expect(xs[0]).toBe(xs[1]);
});

test("scrollable table regions are keyboard reachable", async ({ page }) => {
  for (const system of systems) {
    await load(page, system);
    const regions = page.locator(".table-scroll");
    const count = await regions.count();
    for (let i = 0; i < count; i += 1) {
      await expect(regions.nth(i)).toHaveAttribute("tabindex", "0");
      await regions.nth(i).focus();
      await expect(regions.nth(i)).toBeFocused();
    }
    if (system !== "ziwei") expect(count, `${system} has scroll regions`).toBeGreaterThan(0);
  }
  // Reached via Tab from the top of the document, not only via focus().
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  const first = page.locator(".table-scroll").first();
  for (let i = 0; i < 40 && !(await first.evaluate((n) => n === document.activeElement)); i += 1) {
    await page.keyboard.press("Tab");
  }
  await expect(first).toBeFocused();
});

test("makes no network request after load", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  for (const system of systems) await load(page, system);
  expect(requests.filter((url) => !url.startsWith("about:") && !url.startsWith("data:"))).toEqual([]);
});

for (const system of systems) {
  test(`does not depend on viewport height: ${system}`, async ({ page }) => {
    await load(page, system);
    const measure = async (height: number) => {
      await page.setViewportSize({ width: 768, height });
      const overflow = await scrollOverflow(page);
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      const visible = await page.locator(contentSelector).first().isVisible();
      const box = await page.locator(contentSelector).first().boundingBox();
      return { overflow, scrollWidth, visible, boxWidth: Math.round(box?.width ?? 0) };
    };
    const tall = await measure(4000);
    const short = await measure(300);
    expect(short.scrollWidth).toBe(tall.scrollWidth);
    expect(short.boxWidth).toBe(tall.boxWidth);
    expect(tall.visible).toBe(true);
    expect(short.visible).toBe(true);
    if (system === "ziwei") {
      const palaces = page.locator(".palace");
      const n = await palaces.count();
      for (let i = 0; i < n; i += 1) await expect(palaces.nth(i)).toBeVisible();
    }
    // The widget must not stretch to the viewport height.
    const docHeight = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.setViewportSize({ width: 768, height: 4000 });
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(Math.max(docHeight, 4000));
    const contentHeight = await page.evaluate(() => (document.body.firstElementChild as HTMLElement).getBoundingClientRect().height);
    expect(contentHeight).toBeLessThan(3900);
  });

  test(`renders from toolOutput alone when _meta is absent: ${system}`, async ({ page }) => {
    await load(page, system, undefined, true);
    const selector = { ziwei: "[data-palace-index]", bazi: ".bazi-table", liuyao: ".hex-table" }[system];
    await expect(page.locator(selector).first()).toBeVisible();
  });
}

test("changed-hexagram table shows Nạp Giáp and Lục Thân only for moving lines", async ({ page }) => {
  await load(page, "liuyao"); // lines [9, 7, 7, 8, 8, 6]: positions 1 and 6 are moving
  const rows = await page.locator(".hex-table.changed tbody tr").evaluateAll((trs) =>
    trs.map((tr) => Array.from(tr.querySelectorAll("th,td")).map((c) => (c.textContent ?? "").trim())));
  expect(rows).toHaveLength(6);
  // Columns: Vạch Hào, Nạp Giáp, Ngũ Hành, Lục Thân. Rows run bottom (position 1) to top, or the reverse.
  const filled = rows.map((r) => r.slice(1).some((c) => c !== "—" && c !== ""));
  const count = filled.filter(Boolean).length;
  expect(count).toBe(2);
  const emptyRows = rows.filter((_, i) => !filled[i]);
  for (const r of emptyRows) expect(r.slice(1).every((c) => c === "—")).toBe(true);
});

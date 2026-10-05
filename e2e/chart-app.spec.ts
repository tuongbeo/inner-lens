import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { LIUYAO_FIXTURE_LINES, fixtures, loadChartApp, type ChartSystemName } from "./chart-app-fixtures.js";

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
    if (count === 0) continue;
    // Reached via real Tab presses from the top of the document, not only via focus().
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    const first = regions.first();
    for (let i = 0; i < 60 && !(await first.evaluate((n) => n === document.activeElement)); i += 1) {
      await page.keyboard.press("Tab");
    }
    await expect(first, `${system}: first .table-scroll reachable by Tab`).toBeFocused();
  }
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
    // The widget must not stretch with the viewport: content height is the same at 300 px and 4000 px.
    const contentHeight = () => page.evaluate(() =>
      (document.body.firstElementChild as HTMLElement).getBoundingClientRect().height);
    await page.setViewportSize({ width: 768, height: 4000 });
    const tallHeight = await contentHeight();
    await page.setViewportSize({ width: 768, height: 300 });
    const shortHeight = await contentHeight();
    expect(Math.abs(tallHeight - shortHeight)).toBeLessThanOrEqual(1);
  });

  test(`renders from toolOutput alone when _meta is absent: ${system}`, async ({ page }) => {
    await load(page, system, undefined, true);
    const selector = { ziwei: "[data-palace-index]", bazi: ".bazi-table", liuyao: ".hex-table" }[system];
    await expect(page.locator(selector).first()).toBeVisible();
  });
}

test("changed-hexagram table shows Nạp Giáp and Lục Thân only for moving lines", async ({ page }) => {
  await load(page, "liuyao");
  // Moving positions come from the fixture lines (6 and 9 are moving), not hard-coded.
  const moving = LIUYAO_FIXTURE_LINES.flatMap((v, i) => (v === 6 || v === 9 ? [i + 1] : []));
  expect(moving.length).toBeGreaterThan(0);
  const rows = await page.locator(".hex-table.changed tbody tr").evaluateAll((trs) =>
    trs.map((tr) => {
      const cells = Array.from(tr.querySelectorAll("td")).map((c) => (c.textContent ?? "").trim());
      const position = Number(/Hào (\d+)/.exec(cells[0] ?? "")?.[1]);
      return { position, rest: cells.slice(1) };
    }));
  expect(rows).toHaveLength(6);
  // Rows run top (position 6) to bottom (position 1).
  expect(rows.map((r) => r.position)).toEqual([6, 5, 4, 3, 2, 1]);
  const filled = rows.filter((r) => r.rest.some((c) => c !== "—" && c !== "")).map((r) => r.position);
  expect(filled.sort()).toEqual([...moving].sort());
  for (const r of rows.filter((x) => !moving.includes(x.position))) expect(r.rest).toEqual(["—", "—", "—"]);
  for (const r of rows.filter((x) => moving.includes(x.position))) {
    expect(r.rest).toHaveLength(3);
    expect(r.rest.every((c) => c !== "—" && c !== "")).toBe(true);
  }
});

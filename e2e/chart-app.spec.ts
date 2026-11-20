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
      if (system === "ziwei") await expect(page.locator(".minimap")).toHaveCount(width < 720 ? 1 : 0);
      expect(await scrollOverflow(page), `${system} at ${width}px`).toBeLessThanOrEqual(0);
    }
  });
}

test("ziwei shows a four-column map on a phone and the full grid on a laptop", async ({ page }) => {
  await load(page, "ziwei");
  await page.setViewportSize({ width: 390, height: 800 });
  await expect(page.locator(".minimap .palace-cell")).toHaveCount(12);
  const lefts = await page.locator(".minimap .palace-cell").evaluateAll((nodes) =>
    new Set(nodes.map((n) => Math.round(n.getBoundingClientRect().left))).size);
  expect(lefts).toBe(4);
  const heading = page.locator(".tam-phuong h2");
  const before = await heading.textContent();
  const other = page.locator('.minimap .palace-cell:not([aria-pressed="true"])').first();
  await other.click();
  await expect(heading).not.toHaveText(before ?? "");
  await expect(page.locator('.palace-cell[aria-pressed="true"]')).toHaveCount(1);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.locator(".minimap")).toHaveCount(0);
  await expect(page.locator(".grid-cell")).toHaveCount(12);
});

test("scrollable regions are keyboard reachable and the pillar and hexagram tables never scroll", async ({ page }) => {
  for (const system of systems) {
    await load(page, system);
    await page.setViewportSize({ width: 390, height: 800 });
    const regions = page.locator(".table-scroll, .dayun-strip");
    const count = await regions.count();
    for (let i = 0; i < count; i += 1) {
      await expect(regions.nth(i)).toHaveAttribute("tabindex", "0");
      await regions.nth(i).focus();
      await expect(regions.nth(i)).toBeFocused();
    }
    if (system === "bazi") expect(count, "bazi has the Đại Vận strip").toBeGreaterThan(0);
    const tables = await page.locator(".bazi-table, .hex-table").evaluateAll((nodes) =>
      nodes.map((n) => ({ scroll: n.scrollWidth, client: n.clientWidth, inScroller: !!n.closest(".table-scroll") })));
    for (const t of tables) {
      expect(t.inScroller, `${system} table is not inside a scroll container`).toBe(false);
      expect(t.scroll, `${system} table content fits`).toBeLessThanOrEqual(t.client + 2);
    }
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

test("moving-lines list names exactly the moving lines", async ({ page }) => {
  await load(page, "liuyao");
  // Moving positions come from the fixture lines (6 and 9 are moving), not hard-coded.
  const moving = LIUYAO_FIXTURE_LINES.flatMap((v, i) => (v === 6 || v === 9 ? [i + 1] : []));
  expect(moving.length).toBeGreaterThan(0);
  const positions = await page.locator(".moving-card").evaluateAll((cards) => cards.map((c) => Number((c as HTMLElement).dataset.position)));
  expect(positions).toEqual([...moving].sort((a, b) => b - a));
  for (const card of await page.locator(".moving-card").allTextContents()) {
    expect(card).toContain("→");
    expect(card).not.toContain("undefined");
  }
});

const widths = [360, 390, 820, 1280] as const;
const smallestFont = (page: Page) =>
  page.evaluate(() => {
    let min = 99;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!(n.textContent ?? "").trim()) continue;
      const el = n.parentElement as HTMLElement;
      if (el.closest("details:not([open]) > :not(summary)")) continue;
      min = Math.min(min, parseFloat(getComputedStyle(el).fontSize));
    }
    return min;
  });

for (const system of systems) {
  for (const theme of themes) {
    test(`fits every phone, tablet and laptop width with text of at least 12 px: ${system} ${theme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await load(page, system, theme);
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        // The Ziwei widget repaints into its phone or grid layout when the media query flips.
        if (system === "ziwei") await expect(page.locator(".minimap")).toHaveCount(width < 720 ? 1 : 0);
        expect(await scrollOverflow(page), `${system} ${theme} at ${width}px overflows`).toBeLessThanOrEqual(0);
        expect(await smallestFont(page), `${system} ${theme} at ${width}px smallest font`).toBeGreaterThanOrEqual(12);
      }
    });

    test(`axe has no serious or critical violations at phone width: ${system} ${theme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await load(page, system, theme);
      await page.setViewportSize({ width: 390, height: 900 });
      if (system === "ziwei") await expect(page.locator(".minimap")).toHaveCount(1);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(results.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? ""))).toEqual([]);
    });
  }
}

test("shows all four Bazi pillars and the Liuyao Thế/Động column inside a 360 px frame", async ({ page }) => {
  await load(page, "bazi");
  await page.setViewportSize({ width: 360, height: 900 });
  const heads = page.locator(".bazi-table thead th");
  await expect(heads).toHaveCount(5);
  for (let i = 0; i < 5; i += 1) {
    const box = await heads.nth(i).boundingBox();
    expect(box!.x + box!.width, `bazi column ${i}`).toBeLessThanOrEqual(360);
  }
  await load(page, "liuyao");
  await page.setViewportSize({ width: 360, height: 900 });
  const last = page.locator(".hex-table thead th").last();
  await expect(last).toHaveText("Thế/Động");
  const box = await last.boundingBox();
  expect(box!.x + box!.width).toBeLessThanOrEqual(360);
});

for (const system of systems) {
  test(`no table cell or map label is cut at any width: ${system}`, async ({ page }) => {
    await load(page, system);
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      if (system === "ziwei") await expect(page.locator(".minimap")).toHaveCount(width < 720 ? 1 : 0);
      const clipped = await page.evaluate(() =>
        Array.from(document.querySelectorAll(".bazi-table th, .bazi-table td, .hex-table th, .hex-table td, .map-cell .nm"))
          .filter((n) => n.scrollWidth > n.clientWidth + 1)
          .map((n) => `${n.tagName.toLowerCase()}.${(n as HTMLElement).className}: ${(n.textContent ?? "").trim().slice(0, 24)} (${n.scrollWidth}>${n.clientWidth})`));
      expect(clipped, `${system} at ${width}px`).toEqual([]);
    }
  });
}

test("only the selected Ziwei cell carries the selection frame", async ({ page }) => {
  await load(page, "ziwei");
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.locator(".minimap")).toHaveCount(width < 720 ? 1 : 0);
    const cells = page.locator(".palace-cell");
    await cells.nth(3).click();
    const frames = await page.locator(".palace-cell").evaluateAll((nodes) =>
      nodes.map((n) => {
        const cs = getComputedStyle(n);
        return { border: cs.borderTopWidth, outline: cs.outlineStyle, selected: n.getAttribute("aria-pressed") === "true" };
      }));
    expect(frames.filter((f) => f.border !== "1px"), `${width}px: no cell has a thick border`).toEqual([]);
    expect(frames.filter((f) => f.outline === "solid").map((f) => f.selected), `${width}px: only the selected cell has a solid frame`).toEqual([true]);
  }
});

test("renders a legacy Ziwei payload without lunarVi and with a palace lacking majorStars", async ({ page }) => {
  const f = await fixtures.ziwei();
  const output = structuredClone(f.toolOutput) as { viewModel: { dates: Record<string, unknown>; palaces: Array<Record<string, unknown>> } };
  delete output.viewModel.dates.lunarVi;
  delete output.viewModel.palaces[2]!.majorStars;
  await loadChartApp(page, { toolOutput: output, toolResponseMetadata: f.toolResponseMetadata });
  await page.setViewportSize({ width: 390, height: 900 });
  await expect(page.locator(".minimap .palace-cell")).toHaveCount(12);
  expect(await scrollOverflow(page)).toBeLessThanOrEqual(0);
  const text = await page.locator("body").innerText();
  expect(text).not.toMatch(/undefined|\[object/);
});

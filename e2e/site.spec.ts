import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { EN_PRIVACY_CONTENT } from "../web/src/content/en/privacy";

const METHOD_LINKS = ["/bazi", "/ziwei", "/liuyao"] as const;
const ROUTE_PAIRS = [
  ["/", "/en"],
  ["/about", "/en/about"],
  ["/bazi", "/en/bazi"],
  ["/ziwei", "/en/ziwei"],
  ["/liuyao", "/en/liuyao"],
  ["/how-it-works", "/en/how-it-works"],
  ["/methodology", "/en/methodology"],
  ["/privacy", "/en/privacy"],
  ["/terms", "/en/terms"],
  ["/support", "/en/support"],
] as const;

test("Vietnamese and English homes expose one heading and all method links", async ({ page }) => {
  const homes = [
    { localePath: "/", heading: "Nhìn vào bên trong, với dữ liệu rõ ràng hơn." },
    { localePath: "/en", heading: "Look within, with clearer data." },
  ] as const;

  for (const { localePath, heading } of homes) {
    await page.goto(localePath);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveText(heading);

    for (const methodPath of METHOD_LINKS) {
      const href = localePath === "/en" ? `/en${methodPath}` : methodPath;
      await expect(page.locator(`main a[href="${href}"]`)).toBeVisible();
    }
  }
});

test("language switches retain the current page key in both directions", async ({ page }) => {
  for (const [viPath, enPath] of ROUTE_PAIRS) {
    await page.goto(viPath);
    await expect(page.getByRole("link", { name: /Ngôn ngữ: English/ }).first()).toHaveAttribute("href", enPath);

    await page.goto(enPath);
    await expect(page.getByRole("link", { name: /Language: Tiếng Việt/ }).first()).toHaveAttribute("href", viPath);
  }
});

test("mobile menu traps focus, closes with Escape, and returns focus", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/en");

  const trigger = page.getByRole("button", { name: "Open menu" });
  await trigger.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const closeButton = dialog.getByRole("button", { name: "Close menu" });
  const lastLink = dialog.getByRole("link", { name: "Language: Tiếng Việt" });

  await lastLink.focus();
  await page.keyboard.press("Tab");
  await expect.poll(() => page.evaluate(() => document.activeElement?.closest('[role="dialog"]') !== null)).toBe(true);
  await expect(closeButton).toBeFocused();

  await closeButton.focus();
  await page.keyboard.press("Shift+Tab");
  await expect.poll(() => page.evaluate(() => document.activeElement?.closest('[role="dialog"]') !== null)).toBe(true);
  await expect(lastLink).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("prerendered pages remain meaningful without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();

  await page.goto("/");
  await expect(page.locator("h1")).toHaveText("Nhìn vào bên trong, với dữ liệu rõ ràng hơn.");
  await expect(page.getByRole("link", { name: "Mở Inner Lens trong ChatGPT" })).toBeVisible();
  await expect(page.locator("footer").getByRole("link")).toHaveCount(5);

  await page.goto("/en/privacy");
  await expect(page.locator("article h1")).toHaveText("Privacy Policy");
  await expect(page.locator("article h2")).toHaveCount(13);
  const checkpoints = [
    {
      heading: EN_PRIVACY_CONTENT.sections[0].heading,
      body: EN_PRIVACY_CONTENT.sections[0].subsections?.[0].paragraphs?.[0],
    },
    {
      heading: EN_PRIVACY_CONTENT.sections[6].heading,
      body: EN_PRIVACY_CONTENT.sections[6].paragraphs?.[1],
    },
    {
      heading: EN_PRIVACY_CONTENT.sections[12].heading,
      body: EN_PRIVACY_CONTENT.sections[12].paragraphs?.[0],
    },
  ];
  for (const { heading, body } of checkpoints) {
    expect(body).toBeTruthy();
    await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
    await expect(page.getByText(body!, { exact: true })).toBeVisible();
  }

  await context.close();
});

test("mobile no-JavaScript navigation preserves the article across languages", async ({ browser }) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();

  await page.goto("/bazi");
  const fallback = page.locator("noscript nav");
  await expect(fallback).toBeVisible();
  await expect(fallback.getByRole("link", { name: "Bát Tự" })).toHaveAttribute("href", "/bazi");
  await expect(fallback.getByRole("link", { name: "Cách hoạt động" })).toHaveAttribute("href", "/how-it-works");
  await expect(fallback.getByRole("link", { name: "Giới thiệu" })).toHaveAttribute("href", "/about");

  const languageLink = fallback.getByRole("link", { name: "Ngôn ngữ: English" });
  await expect(languageLink).toHaveAttribute("href", "/en/bazi");
  await languageLink.click();
  await expect(page).toHaveURL(/\/en\/bazi$/);
  await expect(page.locator("article h1")).toHaveText("Bazi on Inner Lens");

  await context.close();
});

for (const route of ["/", "/en", "/bazi", "/en/privacy"] as const) {
  test(`has no serious or critical axe violations on ${route}`, async ({ page }) => {
    await page.goto(route);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    const violations = results.violations.filter((violation) => ["serious", "critical"].includes(violation.impact ?? ""));
    expect(violations).toEqual([]);
  });
}

for (const width of [320, 390, 768, 1024, 1440] as const) {
  test(`does not overflow horizontally at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ["/", "/en/privacy"] as const) {
      await page.goto(route);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      expect(await page.evaluate(() => window.innerWidth)).toBe(width);
    }
  });
}

test("static 404, health, and MCP routes retain their contracts", async ({ request }) => {
  const missing = await request.get("/not-a-page");
  expect(missing.status()).toBe(404);

  const health = await request.get("/health");
  expect(health.status()).toBe(200);
  expect(health.headers()["content-type"]).toContain("application/json");
  await expect(health.json()).resolves.toMatchObject({ status: "ok", service: "inner-lens", persistence: "none" });

  const mcp = await request.get("/mcp");
  expect(mcp.headers()["content-type"] ?? "").not.toContain("text/html");
});

import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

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
  for (const localePath of ["/", "/en"] as const) {
    await page.goto(localePath);
    await expect(page.locator("h1")).toHaveCount(1);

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

  for (let index = 0; index < 10; index += 1) {
    await page.keyboard.press("Tab");
    await expect.poll(() => page.evaluate(() => document.activeElement?.closest('[role="dialog"]') !== null)).toBe(true);
  }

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
  await expect(page.getByRole("heading", { name: "13. Contact" })).toBeVisible();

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

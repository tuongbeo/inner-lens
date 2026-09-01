import { expect, test } from "@playwright/test";

const homeCases = [
  ["vi-390", "/", 390, 844],
  ["vi-768", "/", 768, 1024],
  ["vi-1024", "/", 1024, 768],
  ["vi-1440", "/", 1440, 900],
  ["en-390", "/en", 390, 844],
  ["en-768", "/en", 768, 1024],
  ["en-1024", "/en", 1024, 768],
  ["en-1440", "/en", 1440, 900],
] as const;

const representativeCases = [
  ["vi-bazi-390", "/bazi", 390, 844],
  ["vi-bazi-1440", "/bazi", 1440, 900],
  ["en-privacy-390", "/en/privacy", 390, 844],
  ["en-privacy-1440", "/en/privacy", 1440, 900],
] as const;

for (const [name, route, width, height] of [...homeCases, ...representativeCases]) {
  test(name, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(route);
    const loadFonts = () => page.evaluate(async () => {
      await Promise.all([...document.fonts].map((font) => font.load()));
      await document.fonts.ready;
    });
    await loadFonts();
    // `font-display: optional` protects real first paint. Reload once after
    // priming the local font cache so screenshots always exercise brand fonts.
    await page.reload();
    await loadFonts();
    await expect(page).toHaveScreenshot(`${name}.png`, {
      animations: "disabled",
      fullPage: true,
      maxDiffPixelRatio: 0.005,
    });
  });
}

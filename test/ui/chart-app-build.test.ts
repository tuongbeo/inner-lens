import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { buildChartAppHtml } from "../../scripts/generate-chart-app.js";
import { CHART_APP_HTML } from "../../src/presentation/generated/chart-app-html.js";

const uiDir = resolve(__dirname, "../../src/ui");

describe("chart app build", () => {
  it("generated widget is current", async () => {
    expect(await buildChartAppHtml()).toBe(CHART_APP_HTML);
  });

  it("bundle is a plain iife with a single inline script", () => {
    const html = CHART_APP_HTML;
    expect(html.indexOf("<script>")).toBeGreaterThan(-1);
    expect(html.indexOf("<script>")).toBe(html.lastIndexOf("<script>"));
    const script = html.slice(html.indexOf("<script>") + 8, html.indexOf("</script>"));
    expect(script).not.toMatch(/^\s*(import|export)\s/m);
  });

  it("never uses unsafe sinks or viewport-height layout", () => {
    const banned = ["innerHTML", "outerHTML", "insertAdjacentHTML", "eval(", "new Function", "document.write", "innerHeight", "maxHeight", "100vh"];
    const sources = readdirSync(uiDir).filter((f) => f.endsWith(".ts")).map((f) => [f, readFileSync(resolve(uiDir, f), "utf8")] as const);
    sources.push(["generated html", CHART_APP_HTML]);
    for (const [name, text] of sources) for (const token of banned) expect(text.includes(token), `${name} contains ${token}`).toBe(false);
  });

  it("is self-contained", () => {
    expect(CHART_APP_HTML).not.toMatch(/<script[^>]*\bsrc=/i);
    expect(CHART_APP_HTML).not.toMatch(/<link\b/i);
    expect(CHART_APP_HTML).not.toMatch(/@import/);
    expect(CHART_APP_HTML).not.toMatch(/url\(/);
    expect(CHART_APP_HTML).not.toContain("https://");
  });

  it("keeps the published contract strings", () => {
    for (const s of ["Inner Lens · Lá số", "Lá số Bát Tự", "Lá số Tử Vi", "Quẻ Lục Hào", "toolOutput", "openai:set_globals"]) expect(CHART_APP_HTML).toContain(s);
  });
});

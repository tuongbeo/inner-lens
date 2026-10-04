import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { buildProbeHtml } from "./build.js";
import { PROBE_WIDGET_HTML } from "./generated/widget-html.js";
import { PROBE_NETWORK_URL } from "./protocol.js";

const source = (name: string) => readFileSync(new URL(`./${name}`, import.meta.url), "utf8");

describe("probe widget", () => {
  it("generated widget is current", async () => {
    expect(await buildProbeHtml()).toBe(PROBE_WIDGET_HTML);
  });

  it("has the probe controls and samples", () => {
    for (const fragment of [
      'id="probe-root"', 'id="probe-report"', 'id="btn-state"', 'id="btn-fullscreen"',
      'id="btn-inline"', 'id="btn-network"', 'id="btn-refresh"', "甲子 乙丑 丙寅 丁卯",
    ]) expect(PROBE_WIDGET_HTML, fragment).toContain(fragment);
  });

  it("is self-contained", () => {
    expect(PROBE_WIDGET_HTML).not.toMatch(/<script[^>]*\bsrc=/i);
    expect(PROBE_WIDGET_HTML).not.toMatch(/<link\b/i);
    expect(PROBE_WIDGET_HTML).not.toMatch(/@import/);
    expect(PROBE_WIDGET_HTML).not.toMatch(/url\(/);
    const urls = PROBE_WIDGET_HTML.match(/https:\/\/[^\s"'`)\\]+/g) ?? [];
    expect(urls.every((url) => url === PROBE_NETWORK_URL), urls.join(", ")).toBe(true);
  });

  it("never uses unsafe sinks", () => {
    for (const text of [source("client.ts"), source("client-main.ts"), PROBE_WIDGET_HTML]) {
      for (const sink of ["innerHTML", "eval(", "new Function", "document.write"]) expect(text).not.toContain(sink);
    }
  });

  it("bundle is a plain iife", () => {
    const script = PROBE_WIDGET_HTML.match(/<script>([\s\S]*)<\/script>/)?.[1] ?? "";
    expect(script.length).toBeGreaterThan(0);
    expect(script).not.toMatch(/^\s*(import|export)\s/m);
  });
});

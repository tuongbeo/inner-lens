import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../../src/ui/styles.css", import.meta.url), "utf8");

describe("chart widget typography floor", () => {
  it("never declares a font size below 12px", () => {
    const longhand = [...css.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)].filter((m) => Number(m[1]) < 12).map((m) => m[0]);
    const shorthand = [...css.matchAll(/font:\s*[^;}]*?\b(\d+(?:\.\d+)?)px/g)].filter((m) => Number(m[1]) < 12).map((m) => m[0]);
    expect([...longhand, ...shorthand]).toEqual([]);
  });

  it("sets small elements to 12px", () => {
    expect(css).toMatch(/small\s*\{[^}]*font-size:\s*12px/);
  });
});

import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../../src/ui/styles.css", import.meta.url), "utf8");
const dir = new URL("../../src/ui/", import.meta.url);
const sources = readdirSync(dir)
  .filter((file) => file.endsWith(".ts"))
  .map((file) => readFileSync(new URL(file, dir), "utf8"))
  .join("\n");

/** Classes assembled at runtime (template strings), so a literal search cannot see them. */
const DYNAMIC = new Set(["legend-sel", "legend-opp", "legend-tri"]);

describe("stylesheet usage", () => {
  it("has no class selector that no widget code can produce", () => {
    const names = new Set([...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1]!));
    const literals = [...sources.matchAll(/(["'`])((?:(?!\1)[^\n\\])*)\1/g)].map((m) => m[2]!).join("\n");
    const unused = [...names].filter((name) => !DYNAMIC.has(name) && !new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(literals));
    expect(unused.sort()).toEqual([]);
  });

  it("keeps no helper that nothing calls", () => {
    expect(sources).not.toContain("labelRegionByCaption");
  });
});

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MUTAGEN_BADGES } from "../../src/ui/tokens.js";

const css = readFileSync(new URL("../../src/ui/styles.css", import.meta.url), "utf8");

function vars(body: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/(--[\w-]+)\s*:\s*(#[0-9a-fA-F]{6})\b/g)) out[m[1]] = m[2].toLowerCase();
  return out;
}
const lum = (hex: string): number => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a: string, b: string): number => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

function allBlocks(re: RegExp): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of css.matchAll(re)) {
    const start = css.indexOf("{", m.index);
    let depth = 0;
    for (let i = start; i < css.length; i++) {
      if (css[i] === "{") depth++;
      else if (css[i] === "}" && --depth === 0) {
        Object.assign(out, vars(css.slice(start + 1, i)));
        break;
      }
    }
  }
  return out;
}
const light = {
  ...allBlocks(/^:root\s*\{/gm),
  ...allBlocks(/:root\[data-theme="light"\]\s*\{/g),
};
const dark = {
  ...allBlocks(/^:root\s*\{/gm),
  ...allBlocks(/@media\s*\(prefers-color-scheme:\s*dark\)\s*\{/g),
  ...allBlocks(/:root:not\(\[data-theme="light"\]\)\s*\{/g),
  ...allBlocks(/:root\[data-theme="dark"\]\s*\{/g),
};
const names = ["--el-wood", "--el-fire", "--el-earth", "--el-metal", "--el-water", "--mut-loc", "--mut-quyen", "--mut-khoa", "--mut-ky"];

describe.each([["light", light], ["dark", dark]] as const)("%s theme contrast", (_n, t) => {
  it.each(names)("%s >= 4.5 on panel and bg", (n) => {
    expect(t[n], n).toBeDefined();
    expect(ratio(t[n], t["--panel"])).toBeGreaterThanOrEqual(4.5);
    expect(ratio(t[n], t["--bg"])).toBeGreaterThanOrEqual(4.5);
  });
  it("muted text >= 4.5 on bg, panel and soft (center panel)", () => {
    for (const bg of ["--bg", "--panel", "--soft"]) {
      expect(ratio(t["--muted"], t[bg]), `--muted on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });
  it("ink and muted text >= 4.5 on the tam hợp tint", () => {
    expect(t["--tint"], "--tint").toBeDefined();
    expect(ratio(t["--ink"], t["--tint"])).toBeGreaterThanOrEqual(4.5);
    expect(ratio(t["--muted"], t["--tint"])).toBeGreaterThanOrEqual(4.5);
  });
  it("ink on panel >= 4.5", () => {
    expect(ratio(t["--ink"], t["--panel"])).toBeGreaterThanOrEqual(4.5);
  });
});

it("mutagen symbols are pairwise distinct", () => {
  const s = Object.values(MUTAGEN_BADGES).map((b) => b.symbol);
  expect(new Set(s).size).toBe(4);
});

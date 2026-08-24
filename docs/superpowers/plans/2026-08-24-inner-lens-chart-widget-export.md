# Inner Lens Chart Widget and PNG Export Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Render exact Bazi, Ziwei, and Liuyao results in one React MCP Apps widget and export the rendered SVG deterministically as PNG.

**Architecture:** The existing Cloudflare Worker remains the server entry point. A root-managed React/esbuild frontend produces one inline HTML resource at the versioned URI `ui://inner-lens/chart-v1.html`; calculation tools attach that resource directly so the widget renders the exact authoritative `structuredContent` without a model-mediated render copy.

**Tech Stack:** React 18, React DOM 18, TypeScript 5.7+, esbuild, Vitest/jsdom, Testing Library, Playwright Chromium, Fontsource Noto Sans SC 5.3.0, MCP Apps bridge, optional `window.openai.uploadFile`.

**Spec:** `docs/superpowers/specs/2026-08-24-inner-lens-private-beta-plugin-design.md`

## Global Constraints

- Complete the Liuyao core and MCP plans first.
- Primary app archetype is `react-widget`; calculation and rendering boundaries remain decoupled in code.
- The widget is read-only: no coin casting, manual lines, profile mutation, or server-side UI state.
- Render from `ui/notifications/tool-result.params.structuredContent`; treat host data as untrusted.
- Use the MCP Apps bridge first. Use `window.openai` only for optional File Library upload and host display signals.
- The widget must remain useful without `window.openai` and must fall back to a local PNG download.
- Bundle all JS, CSS, and font bytes into the UI resource; CSP has empty network allowlists.
- Use exact SVG coordinates; do not use GPT Image or a generative model to draw charts.
- Bazi, Ziwei, and Liuyao tool results remain useful when the UI cannot load.

---

## Upstream reference decision

Adapt the existing repository directly. Use the official `openai/openai-apps-sdk-examples` Pizzaz build pattern for versioned bundled assets and its Kitchen Sink Lite bridge/file patterns as references; do not copy the full showcase. The normative API is the current OpenAI Plugin UI documentation: `_meta.ui.resourceUri`, `text/html;profile=mcp-app`, `ui/notifications/tool-result`, and feature-detected `window.openai.uploadFile`.

## File structure

| File | Responsibility |
|---|---|
| `web/src/host.d.ts` | Optional `window.openai` type surface used by this widget |
| `web/src/chart-result.ts` | Runtime guards and typed Bazi/Ziwei/Liuyao discriminators |
| `web/src/use-tool-result.ts` | MCP Apps bridge subscription |
| `web/src/chart-svg.tsx` | Shared SVG frame, typography, and accessibility |
| `web/src/bazi-chart.tsx` | Bazi profile card and deterministic chart |
| `web/src/ziwei-chart.tsx` | Ziwei summary and 12-palace grid |
| `web/src/liuyao-chart.tsx` | Original/changed six-line chart and audit summary |
| `web/src/png-export.ts` | SVG serialization, canvas rasterization, upload/download |
| `web/src/app.tsx` | Result routing, error state, export action |
| `web/src/main.tsx` | React mount |
| `web/src/styles.css` | Self-contained widget styling and bundled font |
| `web/assets/*.woff2` | Pinned Noto regional files plus a reproducible Unifont fallback subset |
| `web/assets/inner-lens-glyphs.txt` | Auditable glyph input for the fallback subset |
| `web/licenses/*` | Redistributed font license texts |
| `web/test/fixtures.ts` | Exact reusable Bazi, Ziwei, and Liuyao structured-result fixtures |
| `scripts/build-font-subset.mjs` | Derive the rare-glyph fallback from calculator/UI/library source strings |
| `scripts/build-widget.mjs` | esbuild and generated inline HTML module |
| `src/ui/widget-html.generated.ts` | Generated UI resource string committed for Worker builds |
| `src/ui/register-chart-widget.ts` | MCP resource registration and CSP metadata |
| `web/test/*.test.tsx` | Component/bridge/export unit tests |
| `web/e2e/*.spec.ts` | Browser-level PNG, responsive, and accessibility behavior |

### Task 1: Frontend build boundary and host-result bridge

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Modify: `src/core/contracts.ts`
- Modify: `src/calculators/bazi-calculator.ts`
- Modify: `src/calculators/ziwei-calculator.ts`
- Modify: `test/bazi-calculator.test.ts`
- Modify: `test/ziwei-calculator.test.ts`
- Create: `web/tsconfig.json`
- Create: `web/src/host.d.ts`
- Create: `web/src/chart-result.ts`
- Create: `web/src/use-tool-result.ts`
- Create: `web/assets/inner-lens-rare.woff2`
- Create: `web/assets/inner-lens-glyphs.txt`
- Create: `web/assets/noto-sans-sc-chinese-simplified-400-normal.woff2`
- Create: `web/assets/noto-sans-sc-latin-400-normal.woff2`
- Create: `web/assets/noto-sans-sc-vietnamese-400-normal.woff2`
- Create: `web/licenses/NotoSansSC-OFL.txt`
- Create: `web/licenses/Unifont-OFL.txt`
- Create: `web/test/fixtures.ts`
- Create: `web/test/chart-result.test.ts`
- Create: `web/test/use-tool-result.test.tsx`
- Create: `scripts/build-font-subset.mjs`
- Create: `scripts/build-widget.mjs`
- Create: `src/ui/widget-html.generated.ts`
- Create: `THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Consumes: existing `CalculationResult` and `LiuyaoCastResult` structured content.
- Produces: `ChartResult`, `parseChartResult(value)`, and `useToolResult()`.

- [ ] **Step 1: Install pinned UI/test dependencies and scripts**

Run:

```bash
npm install react@18.3.1 react-dom@18.3.1 @fontsource/noto-sans-sc@5.3.0
npm install -D @fontsource/unifont@5.3.0 subset-font@2.5.0 esbuild@0.25.9 @types/react@18.3.24 @types/react-dom@18.3.7 jsdom@26.1.0 @testing-library/react@16.3.0 @testing-library/user-event@14.6.1 @playwright/test@1.55.0 @axe-core/playwright@4.10.2 pngjs@7.0.0 @types/pngjs@6.0.5
```

Add these root scripts:

```json
{
  "build:font": "node scripts/build-font-subset.mjs",
  "build:widget": "npm run build:font && node scripts/build-widget.mjs",
  "build:server": "tsc -p tsconfig.json",
  "build": "npm run build:widget && npm run build:server",
  "test:unit": "vitest run",
  "test:e2e": "playwright test web/e2e",
  "test": "npm run test:unit",
  "check": "npm run build && npm run test:unit"
}
```

Create `scripts/build-font-subset.mjs` with a deterministic sorted glyph set. It scans only calculator/data/UI source and the pinned calculator-library distributions, never requests or results:

```js
import { copyFile, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import subsetFont from "subset-font";

const roots = [
  "src/data", "src/calculators", "web/src",
  "node_modules/iztro", "node_modules/lunar-typescript/dist",
];
const sourceExtensions = new Set([".ts", ".tsx", ".js", ".mjs", ".json"]);

async function sourceText(path) {
  const entries = await readdir(path, { withFileTypes: true });
  let text = "";
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const next = join(path, entry.name);
    if (entry.isDirectory()) text += await sourceText(next);
    else if (sourceExtensions.has(extname(entry.name)) && !entry.name.endsWith(".map")) text += await readFile(next, "utf8");
  }
  return text;
}

let source = "";
for (const root of roots) source += await sourceText(root);
const glyphs = [...new Set([...source].filter((character) => /\p{Script=Han}/u.test(character)))].sort().join("");
for (const required of ["乾", "坤", "螣", "餗", "鼫"]) {
  if (!glyphs.includes(required)) throw new Error(`Required chart glyph is absent from the subset input: ${required}`);
}
const original = await readFile("node_modules/@fontsource/unifont/files/unifont-latin-400-normal.woff");
const subset = await subsetFont(original, glyphs, { targetFormat: "woff2" });
await mkdir("web/assets", { recursive: true });
await writeFile("web/assets/inner-lens-glyphs.txt", `${glyphs}\n`);
await writeFile("web/assets/inner-lens-rare.woff2", subset);
for (const name of [
  "noto-sans-sc-chinese-simplified-400-normal.woff2",
  "noto-sans-sc-latin-400-normal.woff2",
  "noto-sans-sc-vietnamese-400-normal.woff2",
]) {
  await copyFile(`node_modules/@fontsource/noto-sans-sc/files/${name}`, `web/assets/${name}`);
}
```

Copy `LICENSE` byte-for-byte from both Fontsource packages to the two `web/licenses` paths. `THIRD_PARTY_NOTICES.md` identifies Noto Sans SC and GNU Unifont, their pinned Fontsource package versions, and the included OFL files. Run `npm run build:font` twice and compare the five generated asset files byte-for-byte.

- [ ] **Step 2: Write failing existing-result version assertions**

Add the first assertion to `test/bazi-calculator.test.ts` and the second to `test/ziwei-calculator.test.ts`, inside each file's existing regression case:

```ts
expect(result).toMatchObject({ version: "bazi.v1", system: "bazi" });
expect(result).toMatchObject({ version: "ziwei.v1", system: "ziwei" });
```

- [ ] **Step 3: Verify the version assertions fail**

Run: `npm run test:unit -- test/bazi-calculator.test.ts test/ziwei-calculator.test.ts`

Expected: FAIL because the existing profile results are not versioned.

- [ ] **Step 4: Add exact profile-result discriminators**

Add `CalculationVersion = "bazi.v1" | "ziwei.v1"` and `version: CalculationVersion` to `CalculationResult`. Return `version: "bazi.v1"` from `BaziCalculator` and `version: "ziwei.v1"` from `ZiweiCalculator`. Do not change existing pillar, palace, or assumption values.

- [ ] **Step 5: Write the failing bridge test**

```tsx
// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { useToolResult } from "../src/use-tool-result.js";

it("receives structuredContent only from the parent MCP Apps bridge", () => {
  const { result } = renderHook(() => useToolResult());
  act(() => window.dispatchEvent(new MessageEvent("message", {
    source: window.parent,
    data: { jsonrpc: "2.0", method: "ui/notifications/tool-result", params: { structuredContent: { system: "bazi" } } },
  })));
  expect(result.current).toEqual({ system: "bazi" });
});
```

- [ ] **Step 6: Verify bridge-test failure**

Run: `npm run test:unit -- web/test/use-tool-result.test.tsx`

Expected: FAIL because the hook is missing.

- [ ] **Step 7: Define only the optional ChatGPT extension used here**

```ts
interface OpenAIWidgetHost {
  uploadFile?: (file: File, options?: { library?: boolean }) => Promise<{ fileId: string }>;
  setWidgetState?: (state: { modelContent?: string; privateContent?: unknown; imageIds?: string[] }) => void;
  theme?: "light" | "dark";
  locale?: string;
}

declare global { interface Window { openai?: OpenAIWidgetHost } }
export {};
```

- [ ] **Step 8: Implement the bridge subscription with an initial compatibility fallback**

```ts
import { useEffect, useState } from "react";

export function useToolResult() {
  const [value, setValue] = useState<unknown>(() => window.openai?.toolOutput ?? null);
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== window.parent) return;
      const message = event.data;
      if (!message || message.jsonrpc !== "2.0" || message.method !== "ui/notifications/tool-result") return;
      setValue(message.params?.structuredContent ?? null);
    };
    window.addEventListener("message", onMessage, { passive: true });
    return () => window.removeEventListener("message", onMessage);
  }, []);
  return value;
}
```

Add `toolOutput?: unknown` to `OpenAIWidgetHost`; it is a compatibility fallback, not the primary path.

- [ ] **Step 9: Add strict result guards**

`parseChartResult` accepts only objects with `system` equal to `bazi`, `ziwei`, or `liuyao`; it also validates required nested arrays before a renderer receives them:

```ts
export type ChartResult = BaziChartResult | ZiweiChartResult | LiuyaoCastResult;

export function parseChartResult(value: unknown): ChartResult | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Record<string, unknown>;
  if (candidate.system === "liuyao") {
    const audit = candidate.audit as Record<string, unknown> | undefined;
    const hexagram = candidate.hexagram as Record<string, unknown> | undefined;
    return candidate.version === "liuyao.v1" && Array.isArray(audit?.rounds) && audit.rounds.length === 6 && Array.isArray(hexagram?.lines) && hexagram.lines.length === 6
      ? candidate as unknown as LiuyaoCastResult : null;
  }
  const rawProfile = candidate.rawProfile as Record<string, unknown> | undefined;
  if (candidate.system === "bazi") return candidate.version === "bazi.v1" && rawProfile?.fourPillars ? candidate as BaziChartResult : null;
  if (candidate.system === "ziwei") return candidate.version === "ziwei.v1" && Array.isArray(rawProfile?.palaces) && rawProfile.palaces.length === 12 ? candidate as ZiweiChartResult : null;
  return null;
}
```

Define `BaziChartResult` and `ZiweiChartResult` in the same file from their exact normalized target fields; the Bazi type includes `visibleElementCounts` added in Task 2. Import `LiuyaoCastResult` as a type.

Add `web/test/chart-result.test.ts` to assert all three shared fixtures parse and that `{ ...baziFixture(), version: "ziwei.v1" }`, short Liuyao line arrays, and Ziwei results with 11 palaces return `null`.

- [ ] **Step 10: Add exact reusable structured-result fixtures**

```ts
// web/test/fixtures.ts
import { fixtureLiuyaoCastResult } from "../../test/fixtures/liuyao-cast.js";

export function baziFixture() {
  return {
    version: "bazi.v1" as const,
    system: "bazi" as const,
    rawProfile: {
      input: {
        localDateTime: "2000-08-01 16:54",
        correctedDateTime: "2000-08-01 16:54",
        calendar: "gregorian",
        timezone: "Asia/Ho_Chi_Minh",
        gender: "M",
      },
      fourPillars: { year: "庚辰", month: "癸未", day: "辛卯", hour: "丙申" },
      visibleElementCounts: { wood: 1, fire: 1, earth: 2, metal: 3, water: 1 },
      dayMaster: "辛",
      voidBranches: "午未",
      nayin: { year: "白蜡金", month: "杨柳木", day: "松柏木", hour: "山下火" },
      lifeCycles: {
        begins: "2002-11-20",
        currentYear: 2026,
        daYun: [{ step: 1, ganZhi: "甲申", startAge: 2, endAge: 11, startYear: 2002, endYear: 2011 }],
      },
    },
    assumptions: ["Fixture uses the calculator's normalized Bazi result shape."],
  };
}

export function ziweiFixture() {
  const palaces = Array.from({ length: 12 }, (_, index) => ({
    index,
    name: `Palace ${index + 1}`,
    earthlyBranch: ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"][index],
    heavenlyStem: ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸", "甲", "乙"][index],
    isBodyPalace: index === 4,
    isSoulPalace: index === 0,
    majorStars: [{ name: `Major ${index + 1}`, type: "major", scope: "origin", brightness: "旺", mutagen: undefined }],
    minorStars: [],
    adjectiveStars: [],
    changsheng12: "长生",
    decadal: { range: [index * 10 + 1, index * 10 + 10], heavenlyStem: "甲", earthlyBranch: "子" },
    ages: [index + 1],
  }));
  return {
    version: "ziwei.v1" as const,
    system: "ziwei" as const,
    rawProfile: {
      input: { localDate: "1991-09-01", timeIndex: 10, calendar: "gregorian", gender: "M", timezone: "Asia/Ho_Chi_Minh" },
      dates: { solar: "1991-09-01", lunar: "辛未年七月廿三", chinese: "辛未 丁酉" },
      identity: {
        soulPalaceBranch: "子", bodyPalaceBranch: "辰", soulPalaceName: "Palace 1", bodyPalaceName: "Palace 5",
        soulMainStar: "贪狼", bodyMainStar: "天相", fiveElementsClass: "火六局",
      },
      yearlyMutagens: [{ star: "紫微", mutagen: "科", palace: "Palace 1", earthlyBranch: "子" }],
      palaces,
    },
    assumptions: ["Fixture uses the calculator's normalized Ziwei result shape."],
  };
}

export const liuyaoFixture = fixtureLiuyaoCastResult;

export function fixtureFor(system: "bazi" | "ziwei" | "liuyao") {
  if (system === "bazi") return baziFixture();
  if (system === "ziwei") return ziweiFixture();
  return liuyaoFixture();
}
```

- [ ] **Step 11: Build a single inline HTML module**

Create `scripts/build-widget.mjs` with an esbuild call using `bundle: true`, `format: "iife"`, `write: false`, `entryPoints: ["web/src/main.tsx"]`, and loaders `{ ".woff2": "dataurl", ".css": "css" }`. Generate the module from the returned bytes rather than marker text:

```js
import { mkdir, writeFile } from "node:fs/promises";
import { build } from "esbuild";

const result = await build({
  entryPoints: ["web/src/main.tsx"],
  bundle: true,
  format: "iife",
  write: false,
  outdir: ".widget-build",
  entryNames: "widget",
  platform: "browser",
  target: "es2022",
  minify: true,
  legalComments: "none",
  loader: { ".woff2": "dataurl", ".css": "css" },
});
const js = result.outputFiles.find((file) => file.path.endsWith(".js"))?.text;
const css = result.outputFiles.find((file) => file.path.endsWith(".css"))?.text ?? "";
if (!js) throw new Error("Widget JavaScript output is missing.");
const safeJs = js.replace(/<\/script/gi, "<\\/script");
const safeCss = css.replace(/<\/style/gi, "<\\/style");
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Inner Lens chart</title><style>${safeCss}</style></head><body><div id="root"></div><script>${safeJs}</script></body></html>`;
await mkdir("src/ui", { recursive: true });
await writeFile(
  "src/ui/widget-html.generated.ts",
  `export const INNER_LENS_WIDGET_HTML = ${JSON.stringify(html)};\n`,
);
```

Run the generator twice and compare the byte streams:

```bash
npm run build:widget
cp src/ui/widget-html.generated.ts /tmp/inner-lens-widget-html.generated.ts
npm run build:widget
cmp src/ui/widget-html.generated.ts /tmp/inner-lens-widget-html.generated.ts
```

- [ ] **Step 12: Run tests/build and commit**

Run:

```bash
font_snapshot=$(mktemp -d /tmp/inner-lens-font-XXXXXX)
npm run build:font
cp web/assets/*.woff2 web/assets/inner-lens-glyphs.txt "$font_snapshot/"
npm run build:font
for file in web/assets/*.woff2 web/assets/inner-lens-glyphs.txt; do cmp "$file" "$font_snapshot/$(basename "$file")"; done
npm run test:unit -- web/test/use-tool-result.test.tsx web/test/chart-result.test.ts
```

Expected: bridge/guard tests pass; the generated font assets and inline HTML are byte-reproducible.

```bash
git add package.json package-lock.json src/core/contracts.ts src/calculators/bazi-calculator.ts src/calculators/ziwei-calculator.ts test/bazi-calculator.test.ts test/ziwei-calculator.test.ts web scripts/build-widget.mjs src/ui/widget-html.generated.ts
git commit -m "feat: add Inner Lens widget build boundary"
```

### Task 2: Shared SVG shell and Bazi renderer

**Files:**
- Modify: `src/calculators/bazi-calculator.ts`
- Modify: `test/bazi-calculator.test.ts`
- Create: `web/src/chart-svg.tsx`
- Create: `web/src/bazi-chart.tsx`
- Create: `web/src/styles.css`
- Create: `web/test/bazi-chart.test.tsx`

**Interfaces:**
- Consumes: `BaziChartResult`.
- Produces: `<BaziChart result />` with root SVG `data-chart="bazi"`.

- [ ] **Step 1: Write the failing visible-element and semantic renderer tests**

Add this assertion to the existing upstream regression case in `test/bazi-calculator.test.ts`:

```ts
expect(result.rawProfile).toMatchObject({
  fourPillars: { year: "庚辰", month: "癸未", day: "辛卯", hour: "丙申" },
  visibleElementCounts: { wood: 1, fire: 1, earth: 2, metal: 3, water: 1 },
});
```

Then create the renderer test:

```tsx
// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { BaziChart } from "../src/bazi-chart.js";
import { baziFixture } from "./fixtures.js";

it("renders four pillars and life-cycle context in fixed order", () => {
  render(<BaziChart result={baziFixture()} />);
  expect(screen.getByRole("img", { name: /Bazi chart/i })).not.toBeNull();
  expect(screen.getAllByTestId("pillar").map((node) => node.getAttribute("data-key"))).toEqual(["year", "month", "day", "hour"]);
  expect(screen.getByText("辛卯")).not.toBeNull();
});
```

- [ ] **Step 2: Verify failure**

Run: `npm run test:unit -- test/bazi-calculator.test.ts web/test/bazi-chart.test.tsx`

Expected: FAIL because the renderer is missing.

- [ ] **Step 3: Implement a deterministic 1200×800 SVG shell**

```tsx
export function ChartSvg({ title, system, children }: PropsWithChildren<{ title: string; system: "Bazi" | "Ziwei" | "Liuyao" }>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label={`${title} ${system} chart`} viewBox="0 0 1200 800" width="100%" className="chart-root" data-export-root data-chart={system.toLowerCase()}>
      <rect width="1200" height="800" rx="28" fill="var(--paper)" />
      <text x="48" y="66" className="chart-title">{title}</text>
      <text x="1152" y="62" textAnchor="end" className="chart-system">{system}</text>
      {children}
    </svg>
  );
}
```

- [ ] **Step 4: Add the transparent, unweighted visible-element calculation**

In `src/calculators/bazi-calculator.ts`, construct `fourPillars` once, then count each visible stem and branch using this fixed correspondence:

```ts
const VISIBLE_ELEMENT = {
  甲: "wood", 乙: "wood", 寅: "wood", 卯: "wood",
  丙: "fire", 丁: "fire", 巳: "fire", 午: "fire",
  戊: "earth", 己: "earth", 辰: "earth", 戌: "earth", 丑: "earth", 未: "earth",
  庚: "metal", 辛: "metal", 申: "metal", 酉: "metal",
  壬: "water", 癸: "water", 亥: "water", 子: "water",
} as const;

function countVisibleElements(fourPillars: Record<"year" | "month" | "day" | "hour", string>) {
  const counts = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  for (const pillar of Object.values(fourPillars)) {
    for (const glyph of pillar) counts[VISIBLE_ELEMENT[glyph as keyof typeof VISIBLE_ELEMENT]] += 1;
  }
  return counts;
}
```

Return the value as `rawProfile.visibleElementCounts` and add this assumption exactly: `Visible element counts are an unweighted count of the eight displayed stems and branches; they are not a strength or favorable-element judgment.` Do not call this field an elemental strength score.

- [ ] **Step 5: Render Bazi at explicit coordinates**

Use fixed `x` positions `[180, 440, 700, 960]`, labels `[Year, Month, Day, Hour]`, and server-returned pillar/Nayin values. Render the day master, void branches, the explicitly labeled `Visible elements (unweighted)` distribution, calculation-time assumptions, and current `daYun` entries in a lower panel. Do not calculate new metaphysics rules in the browser.

The header visibly labels `bazi.v1`; the source-context panel includes local/corrected date-time, calendar, timezone, and the returned assumptions needed to reproduce the deterministic portion.

- [ ] **Step 6: Bundle the font and stable color variables**

```css
@font-face {
  font-family:"Inner Lens Han"; font-style:normal; font-weight:400; font-display:block;
  src:url("../assets/noto-sans-sc-chinese-simplified-400-normal.woff2") format("woff2");
}
@font-face {
  font-family:"Inner Lens Vietnamese"; font-style:normal; font-weight:400; font-display:block;
  src:url("../assets/noto-sans-sc-vietnamese-400-normal.woff2") format("woff2");
}
@font-face {
  font-family:"Inner Lens Latin"; font-style:normal; font-weight:400; font-display:block;
  src:url("../assets/noto-sans-sc-latin-400-normal.woff2") format("woff2");
}
@font-face {
  font-family:"Inner Lens Rare"; font-style:normal; font-weight:400; font-display:block;
  src:url("../assets/inner-lens-rare.woff2") format("woff2");
}
:root { --paper:#fbf8f1; --ink:#1f2933; --muted:#68737d; --accent:#8b4b3a; --line:#d8d0c3; }
body { margin:0; background:transparent; color:var(--ink); font-family:"Inner Lens Han","Inner Lens Vietnamese","Inner Lens Latin","Inner Lens Rare",sans-serif; font-synthesis:none; }
.chart-root { font-family:"Inner Lens Han","Inner Lens Vietnamese","Inner Lens Latin","Inner Lens Rare",sans-serif; }
.chart-title { font-size:34px; font-weight:400; fill:var(--ink); }
.chart-system { font-size:18px; fill:var(--muted); letter-spacing:.08em; }
```

- [ ] **Step 7: Run and commit**

Run: `npm run test:unit -- web/test/bazi-chart.test.tsx && npm run build:widget`

Expected: PASS and one self-contained generated resource.

```bash
git add src/calculators/bazi-calculator.ts test/bazi-calculator.test.ts web/src/chart-svg.tsx web/src/bazi-chart.tsx web/src/styles.css web/test/bazi-chart.test.tsx src/ui/widget-html.generated.ts
git commit -m "feat: render deterministic Bazi chart"
```

### Task 3: Ziwei 12-palace renderer

**Files:**
- Create: `web/src/ziwei-chart.tsx`
- Create: `web/test/ziwei-chart.test.tsx`

**Interfaces:**
- Consumes: `ZiweiChartResult.rawProfile.palaces[12]`.
- Produces: `<ZiweiChart result />` with a deterministic 4×4 perimeter layout.

- [ ] **Step 1: Write the failing 12-palace test**

```tsx
// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { ZiweiChart } from "../src/ziwei-chart.js";
import { ziweiFixture } from "./fixtures.js";

it("renders every palace once around the center identity card", () => {
  render(<ZiweiChart result={ziweiFixture()} />);
  expect(screen.getAllByTestId("ziwei-palace")).toHaveLength(12);
  expect(screen.getByTestId("ziwei-identity").textContent).toContain("火六局");
});
```

- [ ] **Step 2: Verify failure**

Run: `npm run test:unit -- web/test/ziwei-chart.test.tsx`

Expected: FAIL because the renderer is missing.

- [ ] **Step 3: Implement fixed perimeter placement**

```ts
const palaceCells = [
  [0, 3], [0, 2], [0, 1], [0, 0],
  [1, 0], [2, 0], [3, 0], [3, 1],
  [3, 2], [3, 3], [2, 3], [1, 3],
] as const;
```

Map palaces by their normalized `index`, render palace name/branch/stem, major stars, compact minor stars, body/soul badges, and decadal range. Use the center 2×2 region for dates, soul/body stars, five-elements class, and yearly mutagens.

The center card visibly labels `ziwei.v1` and includes the normalized local date, time index, calendar, timezone, and returned calculation assumptions.

- [ ] **Step 4: Add overflow and accessibility assertions**

```tsx
for (const palace of screen.getAllByTestId("ziwei-palace")) {
  expect(palace.getAttribute("aria-label")).toMatch(/palace/i);
  expect(palace.textContent?.length).toBeLessThan(360);
}
```

- [ ] **Step 5: Run and commit**

Run: `npm run test:unit -- web/test/ziwei-chart.test.tsx && npm run build:widget`

Expected: PASS and generated resource updated.

```bash
git add web/src/ziwei-chart.tsx web/test/ziwei-chart.test.tsx src/ui/widget-html.generated.ts
git commit -m "feat: render deterministic Ziwei chart"
```

### Task 4: Liuyao original/changed renderer

**Files:**
- Create: `web/src/liuyao-chart.tsx`
- Create: `web/test/liuyao-chart.test.tsx`

**Interfaces:**
- Consumes: `LiuyaoCastResult`.
- Produces: `<LiuyaoChart result />` with six bottom-to-top rows and a visible cast audit ID.

- [ ] **Step 1: Write the failing order/moving-line test**

```tsx
// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { LiuyaoChart } from "../src/liuyao-chart.js";
import { liuyaoFixture } from "./fixtures.js";

it("renders six lines bottom-to-top without recasting controls", () => {
  render(<LiuyaoChart result={liuyaoFixture()} />);
  const rows = screen.getAllByTestId("liuyao-line");
  expect(rows.map((row) => row.getAttribute("data-position"))).toEqual(["6", "5", "4", "3", "2", "1"]);
  expect(screen.getByText(/cast_test_001/)).not.toBeNull();
  expect(screen.queryByRole("button", { name: /cast|toss|recast/i })).toBeNull();
});
```

- [ ] **Step 2: Verify failure**

Run: `npm run test:unit -- web/test/liuyao-chart.test.tsx`

Expected: FAIL because the renderer is missing.

- [ ] **Step 3: Implement exact yin/yang SVG primitives**

```tsx
function HexagramStroke({ yin, moving, x, y }: { yin: boolean; moving: boolean; x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {yin ? <><rect width="88" height="16" rx="8" /><rect x="112" width="88" height="16" rx="8" /></> : <rect width="200" height="16" rx="8" />}
      {moving && <circle cx="226" cy="8" r="7" className="moving-mark" />}
    </g>
  );
}
```

Render rows using `result.hexagram.lines.slice().reverse()`. Show original and changed strokes, line value, branch/element, relative, spirit, Shi/Ying, void, and strength. Show question, local cast time/timezone, original/changed names, method, line order, convention, and cast ID.

The audit panel visibly labels `liuyao.v1`, `three-coins-six-rounds`, and `yin-2-yang-3`; these labels come from the structured result, not browser-side constants used as substitute data.

- [ ] **Step 4: Run and commit**

Run: `npm run test:unit -- web/test/liuyao-chart.test.tsx && npm run build:widget`

Expected: PASS and no casting button exists.

```bash
git add web/src/liuyao-chart.tsx web/test/liuyao-chart.test.tsx src/ui/widget-html.generated.ts
git commit -m "feat: render deterministic Liuyao chart"
```

### Task 5: Result router and deterministic PNG export

**Files:**
- Create: `web/src/png-export.ts`
- Create: `web/src/app.tsx`
- Create: `web/src/main.tsx`
- Create: `web/test/app.test.tsx`
- Create: `web/test/png-export.test.ts`

**Interfaces:**
- Consumes: one `ChartResult` and the SVG marked `data-export-root`.
- Produces: `svgToPng(svg, scale): Promise<Blob>` and `<InnerLensApp />`.

- [ ] **Step 1: Write failing routing and invalid-payload tests**

```tsx
// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { InnerLensApp } from "../src/app.js";
import { fixtureFor } from "./fixtures.js";

it.each(["bazi", "ziwei", "liuyao"])("routes %s data to one chart", (system) => {
  render(<InnerLensApp initialResult={fixtureFor(system as "bazi" | "ziwei" | "liuyao")} />);
  expect(document.querySelectorAll("[data-export-root]")).toHaveLength(1);
  expect(document.querySelector(`[data-chart='${system}']`)).not.toBeNull();
});

it("shows a safe state for malformed host data", () => {
  render(<InnerLensApp initialResult={{ system: "liuyao", audit: {} }} />);
  expect(screen.getByText("Unable to display this chart.")).not.toBeNull();
});
```

- [ ] **Step 2: Verify failure**

Run: `npm run test:unit -- web/test/app.test.tsx`

Expected: FAIL because the app/router is missing.

- [ ] **Step 3: Implement SVG-to-PNG without network access**

```ts
function collectDocumentCss(): string {
  return Array.from(document.styleSheets).flatMap((sheet) => {
    try { return Array.from(sheet.cssRules, (rule) => rule.cssText); }
    catch { throw new Error("PNG_STYLES_UNAVAILABLE"); }
  }).join("\n");
}

export async function svgToPng(svg: SVGSVGElement, scale = 2): Promise<Blob> {
  await document.fonts.ready;
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", "1200");
  clone.setAttribute("height", "800");
  const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
  style.textContent = collectDocumentCss();
  clone.prepend(style);
  const source = new XMLSerializer().serializeToString(clone);
  const url = URL.createObjectURL(new Blob([source], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const next = new Image(); next.onload = () => resolve(next); next.onerror = reject; next.src = url;
    });
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 1200 * scale; canvas.height = 800 * scale;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("PNG_CANVAS_UNAVAILABLE");
    context.scale(scale, scale); context.drawImage(image, 0, 0, 1200, 800);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("PNG_EXPORT_FAILED")), "image/png"));
  } finally { URL.revokeObjectURL(url); }
}
```

The copied CSS contains esbuild-inlined Fontsource `data:` URLs, so the detached SVG keeps the same Chinese glyph font and theme when rasterized. `web/test/png-export.test.ts` must assert the serialized SVG contains `@font-face`, a `data:` font URL, the `xmlns` attribute, and no `http://` or `https://` resource URL other than the XML namespace.

- [ ] **Step 4: Add explicit export with File Library fallback**

On the `Export PNG` click, create `inner-lens-${system}-${timestamp}.png`. If `window.openai?.uploadFile` exists, call:

```ts
const { fileId } = await window.openai.uploadFile(new File([png], filename, { type: "image/png" }), { library: true });
window.openai.setWidgetState?.({ modelContent: `Inner Lens chart exported as ${filename}.`, imageIds: [fileId] });
```

Otherwise create an object URL, click a temporary `<a download>`, and revoke the URL. Never upload automatically on render.

`InnerLensApp` wraps its loading, error, chart, and export controls in `<main aria-label="Inner Lens chart result">`; the export action is a native `<button type="button">` with visible focus styles and a status region using `role="status"`. After the component mounts, set `data-widget-ready="true"` on this `<main>` from a component effect declared after `useToolResult()`; hook effects run in declaration order, so the bridge listener is installed before the browser fixture sends a result.

- [ ] **Step 5: Run unit tests and commit**

Run: `npm run test:unit -- web/test/app.test.tsx web/test/png-export.test.ts && npm run build:widget`

Expected: routing and feature-detection tests pass.

```bash
git add web/src/png-export.ts web/src/app.tsx web/src/main.tsx web/test/app.test.tsx web/test/png-export.test.ts src/ui/widget-html.generated.ts
git commit -m "feat: export Inner Lens charts as PNG"
```

### Task 6: Register the MCP Apps resource and attach it to chart tools

**Files:**
- Create: `src/ui/register-chart-widget.ts`
- Modify: `src/server/create-server.ts`
- Modify: `src/tools/profile.ts`
- Modify: `src/tools/liuyao.ts`
- Modify: `test/server-tools.test.ts`

**Interfaces:**
- Consumes: `INNER_LENS_WIDGET_HTML` and the two calculation tool descriptors.
- Produces: versioned UI resource `ui://inner-lens/chart-v1.html` with empty network CSP.

- [ ] **Step 1: Write failing MCP resource assertions**

```ts
it("serves one self-contained MCP Apps chart resource", async () => {
  const client = await connectedClient();
  const resource = await client.readResource({ uri: "ui://inner-lens/chart-v1.html" });
  expect(resource.contents[0]).toMatchObject({ uri: "ui://inner-lens/chart-v1.html", mimeType: "text/html;profile=mcp-app" });
  expect(resource.contents[0]?.text).toContain("data-export-root");
  expect(resource.contents[0]?._meta).toMatchObject({ ui: { prefersBorder: true, csp: { connectDomains: [], resourceDomains: [] } } });
});

it.each(["generate_personal_profile", "cast_liuyao_hexagram"])("attaches UI to %s", async (name) => {
  const { tools } = await (await connectedClient()).listTools();
  expect(tools.find((tool) => tool.name === name)?._meta?.ui?.resourceUri).toBe("ui://inner-lens/chart-v1.html");
});
```

- [ ] **Step 2: Verify failure**

Run: `npm run test:unit -- test/server-tools.test.ts`

Expected: FAIL because no resource is registered.

- [ ] **Step 3: Register exact resource metadata**

```ts
export const CHART_RESOURCE_URI = "ui://inner-lens/chart-v1.html";

export function registerChartWidget(server: McpServer) {
  server.registerResource("inner-lens-chart", CHART_RESOURCE_URI, {}, async () => ({
    contents: [{
      uri: CHART_RESOURCE_URI,
      mimeType: "text/html;profile=mcp-app",
      text: INNER_LENS_WIDGET_HTML,
      _meta: {
        ui: { prefersBorder: true, csp: { connectDomains: [], resourceDomains: [] } },
        "openai/widgetDescription": "A deterministic Inner Lens Bazi, Ziwei, or Liuyao chart with explicit PNG export.",
      },
    }],
  }));
}
```

- [ ] **Step 4: Attach the URI without changing handler results**

Add to only the personal-profile and Liuyao descriptors:

```ts
_meta: {
  ui: { resourceUri: CHART_RESOURCE_URI },
  "openai/outputTemplate": CHART_RESOURCE_URI,
  "openai/toolInvocation/invoking": "Calculating chart…",
  "openai/toolInvocation/invoked": "Chart ready",
}
```

Retain Liuyao's specific casting status strings and use `_meta.ui.resourceUri` as the normative key; the OpenAI key is only a compatibility alias.

- [ ] **Step 5: Run and commit**

Run: `npm run check`

Expected: server, widget, existing calculator, Liuyao, and MCP resource tests pass.

```bash
git add src/ui src/server/create-server.ts src/tools/profile.ts src/tools/liuyao.ts test/server-tools.test.ts
git commit -m "feat: attach Inner Lens chart resource"
```

### Task 7: Browser-level PNG and responsiveness verification

**Files:**
- Create: `playwright.config.ts`
- Create: `web/e2e/png-export.spec.ts`
- Create: `web/e2e/responsive.spec.ts`
- Create: `web/e2e/accessibility.spec.ts`
- Create: `web/e2e/fixture-page.ts`
- Modify: `package.json`

**Interfaces:**
- Consumes: the generated widget HTML and shared fixtures.
- Produces: actual Chromium PNG verification at 2400×1600 pixels.

- [ ] **Step 1: Install Chromium for the pinned Playwright version**

Run: `npx playwright install chromium`

- [ ] **Step 2: Write the failing download test**

```ts
import { readFile } from "node:fs/promises";
import { PNG } from "pngjs";
import { expect, test } from "@playwright/test";
import { baziFixture } from "../test/fixtures.js";
import { loadWidgetFixture } from "./fixture-page.js";

test("exports a real 2400 by 1600 PNG", async ({ page }) => {
  await loadWidgetFixture(page, baziFixture());
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export PNG" }).click();
  const download = await downloadPromise;
  const png = PNG.sync.read(await readFile(await download.path() as string));
  expect({ width: png.width, height: png.height }).toEqual({ width: 2400, height: 1600 });
});
```

Implement the fixture loader using the exact generated resource and the same MCP Apps notification consumed in production:

```ts
// web/e2e/fixture-page.ts
import type { Page } from "@playwright/test";
import { INNER_LENS_WIDGET_HTML } from "../../src/ui/widget-html.generated.js";

export async function loadWidgetFixture(page: Page, structuredContent: unknown) {
  await page.setContent(INNER_LENS_WIDGET_HTML);
  await page.locator("[data-widget-ready='true']").waitFor();
  await page.evaluate((result) => {
    window.dispatchEvent(new MessageEvent("message", {
      source: window,
      data: {
        jsonrpc: "2.0",
        method: "ui/notifications/tool-result",
        params: { structuredContent: result },
      },
    }));
  }, structuredContent);
  await page.locator("[data-export-root]").waitFor();
}
```

- [ ] **Step 3: Add File Library feature-detection coverage**

Inject `window.openai.uploadFile` before the widget initializes, click `Export PNG`, and assert it receives a `File` with MIME `image/png` plus `{ library: true }`; assert no browser download occurs.

- [ ] **Step 4: Add deterministic-byte, all-system, responsive, and accessibility assertions**

Export the same fixture twice in one pinned Chromium run, hash both byte buffers with `createHash("sha256")`, and assert equal hashes. Run Bazi, Ziwei, and Liuyao fixtures at viewport widths 360, 768, and 1200. Assert one SVG, no horizontal document overflow, no runtime errors, and stable screenshots—including the Chinese chart text—stored in `web/e2e/__screenshots__/` using the pinned Chromium runtime.

In `web/e2e/accessibility.spec.ts`, load each fixture, run `new AxeBuilder({ page }).analyze()`, assert zero violations, press `Tab`, and assert the `Export PNG` button receives focus. Keep the SVG `role="img"` label and the visible focus ring as explicit assertions.

- [ ] **Step 5: Run browser and project checks**

Run:

```bash
npm run check
npm run test:e2e
npx wrangler deploy --dry-run --outdir /tmp/inner-lens-worker-bundle
```

Expected: unit/build pass; three charts export/open as valid PNG and responsive snapshots pass; Wrangler reports an after-gzip Worker bundle below the 3 MB Cloudflare Workers Free limit. Treat 3 MB as the beta gate even if the target account has the 10 MB paid limit.

- [ ] **Step 6: Commit**

```bash
git add playwright.config.ts package.json package-lock.json web/e2e
git commit -m "test: verify chart rendering and PNG export"
```

## Plan completion gate

Run:

```bash
npm run check
npm run test:e2e
npm run build:widget
git diff --exit-code src/ui/widget-html.generated.ts
npx wrangler deploy --dry-run --outdir /tmp/inner-lens-worker-bundle
git status --short
```

Expected: all automated checks pass, generated resource is reproducible, and the worktree is clean.

## Official references

- <https://developers.openai.com/plugins/build/chatgpt-ui>
- <https://developers.openai.com/plugins/reference>
- <https://developers.openai.com/plugins/build/examples>
- <https://github.com/openai/openai-apps-sdk-examples>
- <https://developers.cloudflare.com/workers/platform/limits/>

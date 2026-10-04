# Inner Lens Landing Page and Design System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the current mixed-language string-rendered public site with a prerendered React/shadcn website that cleanly separates Vietnamese and English, uses approved brand assets v2, and preserves the stateless MCP Worker.

**Architecture:** Add an isolated `web/` React/Vite static-site frontend that prerenders all 20 public routes and hydrates only shared interactive UI. Cloudflare Workers Static Assets serves the generated site while the existing Worker remains responsible for `/mcp`, `/health`, and unmatched non-asset requests; no frontend dependency may enter calculator or MCP modules.

**Tech Stack:** Node.js 20+, TypeScript 5.7, React 19.2.8, Vite 8.2.2, Tailwind CSS 4.3.3, shadcn 4.19.0, Radix UI 1.6.7, Vitest 3.2.7, React Testing Library 16.3.3, Playwright 1.62.1, axe, Lighthouse CI, Cloudflare Workers Static Assets.

**Spec:** `docs/superpowers/specs/2026-08-30-landing-page-design-system-design.md`

## Global Constraints

- Start from `origin/main` commit `33f9553` or a descendant containing the approved spec commit `a732e21`; never implement from the stale `codex/implement-plans-for-inner-lens-updates-vldx7v` checkout.
- Preserve the current stateless MCP architecture: do not change calculator outputs, MCP schemas, confirmation flows, chart rendering, or conversation-policy behavior.
- Keep frontend imports under `web/`; `src/calculators`, `src/core`, `src/tools`, `src/time`, `src/interpretation`, and `src/presentation` must not import React, Vite, Tailwind, shadcn, or `web/` modules.
- Prerender complete HTML for all ten Vietnamese and ten English routes; the site must remain readable and navigable with JavaScript disabled.
- Use `assets.html_handling = "drop-trailing-slash"` and preserve the current canonical URLs.
- Vietnamese and English sentences must live in separate locale modules; shared modules may contain types, route keys, code identifiers, and proper names only.
- Retain exact protocol/code identifiers: `Inner Lens`, `ChatGPT`, `MCP`, `IANA`, `civil`, `local-mean-solar`, `apparent-solar`, `Na Jia`, and `Equation of Time`.
- Do not render the Vietnamese tagline on any English route or English Open Graph image.
- Keep every master brand asset byte-identical to the supplied ZIP; generated derivatives must live outside the master directory and record provenance.
- Use only Button, Card, Sheet, Separator, and Badge from shadcn for this release.
- All normal text and interactive states must meet WCAG 2.2 AA; Teal and Gold are not normal text colors on white.
- Preserve existing product, legal, privacy, methodology, safety, statelessness, and no-fate-score meanings.
- Do not remove `src/site/` until generated-route parity and retained-claim tests pass.
- Before every task commit run its targeted tests plus `git diff --check`; before merge run every gate in Task 9.

## Locked File Structure

```text
web/
├── components.json
├── public/
│   ├── _headers
│   ├── brand/
│   │   ├── master/
│   │   ├── generated/
│   │   └── provenance/
│   ├── favicon.*
│   ├── apple-touch-icon.png
│   ├── icon-*.png
│   ├── maskable-*.png
│   ├── site.webmanifest
│   ├── robots.txt
│   └── sitemap.xml
├── scripts/
│   ├── export-social-assets.mjs
│   └── prerender.ts
├── src/
│   ├── app/{document,entry-client,page-app,render-page,route-manifest}.tsx|ts
│   ├── components/ui/
│   ├── components/site/
│   ├── components/landing/
│   ├── components/article/
│   ├── content/{types,glossary}.ts
│   ├── content/vi/*.ts
│   ├── content/en/*.ts
│   ├── lib/{cn,locale,metadata}.ts
│   └── styles/globals.css
└── test/

e2e/{site,site.visual}.spec.ts
test/site-static-assets.test.ts
vite.config.ts
vitest.web.config.ts
playwright.config.ts
lighthouserc.json
tsconfig.web.json
```

---

### Task 1: Establish the isolated React/Vite test and build foundation

**Files:**
- Modify: `package.json:7-35`
- Modify: `package-lock.json`
- Create: `tsconfig.web.json`
- Create: `vite.config.ts`
- Create: `vitest.web.config.ts`
- Create: `web/test/setup.ts`
- Create: `web/test/build-probe.test.tsx`
- Create: `web/src/app/build-probe.tsx`
- Create: `web/src/styles/globals.css`

**Interfaces:**
- Consumes: the existing root npm project and Worker TypeScript build.
- Produces: `npm run build:worker`, `npm run build:site`, `npm run test:worker`, `npm run test:site`, and a Vite entry that emits fingerprinted assets into `dist-site/` without importing Worker code.

- [ ] **Step 1: Install exact frontend and quality dependencies**

Run:

```bash
npm install --save-exact react@19.2.8 react-dom@19.2.8 radix-ui@1.6.7 class-variance-authority@0.7.1 clsx@2.1.1 lucide-react@1.37.0 tailwind-merge@3.6.0 tw-animate-css@1.4.0 @fontsource-variable/inter@5.3.0 @fontsource-variable/source-serif-4@5.3.0
npm install --save-dev --save-exact vite@8.2.2 @vitejs/plugin-react@6.1.1 tailwindcss@4.3.3 @tailwindcss/vite@4.3.3 shadcn@4.19.0 tsx@4.23.13 @types/react@19.2.18 @types/react-dom@19.2.5 @testing-library/react@16.3.3 @testing-library/user-event@14.6.6 @playwright/test@1.62.1 @axe-core/playwright@4.13.0 @lhci/cli@0.15.1
```

Expected: `package-lock.json` records only these requested additions and their transitive dependencies; `npm audit` reports no newly introduced critical vulnerability.

- [ ] **Step 2: Add the failing build-probe test**

Create `web/test/setup.ts`:

```typescript
import "@testing-library/jest-dom/vitest";
```

If `@testing-library/jest-dom` is not installed transitively, install and lock it before continuing:

```bash
npm install --save-dev --save-exact @testing-library/jest-dom@6.9.1
```

Create `web/test/build-probe.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BuildProbe } from "@/app/build-probe";

describe("frontend build boundary", () => {
  it("renders independently from the Worker", () => {
    render(<BuildProbe />);
    expect(screen.getByRole("heading", { name: "Inner Lens web build" })).toBeVisible();
  });
});
```

- [ ] **Step 3: Add web TypeScript and Vitest configuration, then verify the expected failure**

Create `tsconfig.web.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "allowJs": false,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "baseUrl": ".",
    "paths": { "@/*": ["web/src/*"] },
    "types": ["vitest/globals", "@testing-library/jest-dom"]
  },
  "include": ["web/**/*.ts", "web/**/*.tsx", "vite.config.ts", "vitest.web.config.ts", "playwright.config.ts"]
}
```

Create `vitest.web.config.ts`:

```typescript
import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "web/src") } },
  test: {
    environment: "jsdom",
    include: ["web/test/**/*.test.{ts,tsx}"],
    setupFiles: ["web/test/setup.ts"],
  },
});
```

Run: `npx vitest run --config vitest.web.config.ts web/test/build-probe.test.tsx`

Expected: FAIL because `@/app/build-probe` does not exist.

- [ ] **Step 4: Implement the minimal build boundary**

Create `web/src/app/build-probe.tsx`:

```tsx
import "@/styles/globals.css";

export function BuildProbe() {
  return <main><h1>Inner Lens web build</h1></main>;
}

const mount = document.getElementById("root");
if (mount) {
  const { createRoot } = await import("react-dom/client");
  createRoot(mount).render(<BuildProbe />);
}
```

Create `web/src/styles/globals.css`:

```css
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn/tailwind.css";
@import "@fontsource-variable/inter";
@import "@fontsource-variable/source-serif-4";
```

Create `vite.config.ts`:

```typescript
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  root: "web",
  plugins: [react(), tailwindcss()],
  publicDir: "public",
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "web/src") } },
  build: {
    outDir: "../dist-site",
    emptyOutDir: true,
    manifest: true,
    assetsDir: "assets",
    rollupOptions: { input: path.resolve(import.meta.dirname, "web/src/app/build-probe.tsx") },
  },
});
```

- [ ] **Step 5: Split Worker and site scripts without weakening the existing gate**

Change `package.json` scripts to:

```json
{
  "dev": "npm run build:site && wrangler dev",
  "build:worker": "tsc -p tsconfig.json",
  "build:site": "vite build",
  "build": "npm run build:worker && npm run build:site",
  "deploy": "npm run build && wrangler deploy",
  "preview": "npm run build && wrangler versions upload",
  "test:worker": "vitest run test",
  "test:site": "vitest run --config vitest.web.config.ts",
  "test": "npm run test:worker && npm run test:site",
  "test:e2e": "vitest run test/e2e-three-systems.test.ts",
  "check": "npm run build && npm run test",
  "export:icon": "node scripts/export-app-icon.mjs"
}
```

- [ ] **Step 6: Verify the new and old build boundaries**

Run:

```bash
npm run test:site -- web/test/build-probe.test.tsx
npm run build:site
npm run build:worker
npm run test:worker
git diff --check
```

Expected: site test PASS; `dist-site/.vite/manifest.json` and fingerprinted assets exist; Worker TypeScript build and all existing Worker tests pass.

- [ ] **Step 7: Commit the build foundation**

```bash
git add package.json package-lock.json tsconfig.web.json vite.config.ts vitest.web.config.ts web/test web/src/app/build-probe.tsx web/src/styles/globals.css
git commit -m "build: add isolated React site toolchain"
```

---

### Task 2: Define shadcn ownership, semantic tokens, and minimal primitives

**Files:**
- Create: `web/components.json`
- Create: `web/src/lib/cn.ts`
- Create: `web/src/components/ui/{button,card,sheet,separator,badge}.tsx`
- Modify: `web/src/styles/globals.css`
- Modify: `web/src/app/build-probe.tsx`
- Create: `web/test/design-system.test.tsx`

**Interfaces:**
- Consumes: the Vite/Tailwind boundary from Task 1.
- Produces: `cn(...ClassValue[]): string`, shadcn Button/Card/Sheet/Separator/Badge components, and the immutable brand plus semantic token names required by every later component.

- [ ] **Step 1: Add failing token and primitive tests**

Create `web/test/design-system.test.tsx`:

```tsx
import fs from "node:fs";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

describe("Inner Lens design system", () => {
  it("defines approved brand and spacing tokens", () => {
    const css = fs.readFileSync("web/src/styles/globals.css", "utf8");
    for (const token of ["--brand-navy: #0B132B", "--brand-blue: #2563EB", "--brand-purple: #7C3AED", "--brand-teal: #14B8A6", "--brand-gold: #D4AF37", "--space-24: 6rem"]) {
      expect(css).toContain(token);
    }
  });

  it("renders the locally owned Button and Card primitives", () => {
    render(<Card><CardHeader><CardTitle>Method</CardTitle></CardHeader><CardContent><Button>Explore</Button></CardContent></Card>);
    expect(screen.getByRole("heading", { name: "Method" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Explore" })).toBeEnabled();
  });
});
```

Run: `npm run test:site -- web/test/design-system.test.tsx`

Expected: FAIL because `@/components/ui/button` and `card` do not exist.

- [ ] **Step 2: Configure shadcn with the approved ownership model**

Create `web/components.json`:

```json
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "base-nova",
  "rsc": false,
  "tsx": true,
  "tailwind": {
    "config": "",
    "css": "src/styles/globals.css",
    "baseColor": "neutral",
    "cssVariables": true,
    "prefix": ""
  },
  "iconLibrary": "lucide",
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/cn",
    "ui": "@/components/ui",
    "lib": "@/lib",
    "hooks": "@/hooks"
  }
}
```

Create `web/src/lib/cn.ts`:

```typescript
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

Run from repository root:

```bash
npx shadcn@4.19.0 add button card sheet separator badge -c web/components.json
```

Expected: exactly five component files appear under `web/src/components/ui/`; inspect the diff and reject unrelated registry blocks or theme replacements.

- [ ] **Step 3: Replace generated colors with the approved semantic token system**

Append the following exact foundation to `web/src/styles/globals.css` after the imports:

```css
:root {
  --brand-navy: #0B132B;
  --brand-blue: #2563EB;
  --brand-purple: #7C3AED;
  --brand-teal: #14B8A6;
  --brand-gold: #D4AF37;
  --brand-white: #FFFFFF;
  --background: #FFFFFF;
  --foreground: #0B132B;
  --card: #F8FAFC;
  --card-foreground: #0B132B;
  --popover: #FFFFFF;
  --popover-foreground: #0B132B;
  --primary: #0B132B;
  --primary-foreground: #FFFFFF;
  --secondary: #EEF2FF;
  --secondary-foreground: #0B132B;
  --muted: #F1F5F9;
  --muted-foreground: #475569;
  --accent: #2563EB;
  --accent-foreground: #FFFFFF;
  --border: #CBD5E1;
  --input: #CBD5E1;
  --ring: #2563EB;
  --destructive: #B91C1C;
  --destructive-foreground: #FFFFFF;
  --radius: 0.75rem;
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-6: 1.5rem;
  --space-8: 2rem;
  --space-12: 3rem;
  --space-16: 4rem;
  --space-24: 6rem;
  --space-32: 8rem;
}

@theme inline {
  --font-sans: "Inter Variable", ui-sans-serif, system-ui, sans-serif;
  --font-display: "Source Serif 4 Variable", ui-serif, Georgia, serif;
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --radius-sm: calc(var(--radius) * 0.6);
  --radius-md: calc(var(--radius) * 0.8);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) * 1.4);
}

@layer base {
  * { @apply border-border outline-ring/50; }
  html { scroll-behavior: smooth; }
  body { @apply bg-background text-foreground font-sans antialiased; margin: 0; }
  h1, h2, h3 { font-family: var(--font-display); text-wrap: balance; }
  p, li { text-wrap: pretty; }
  :focus-visible { outline: 3px solid var(--ring); outline-offset: 3px; }
  @media (prefers-reduced-motion: reduce) { *, *::before, *::after { scroll-behavior: auto !important; transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; } }
}
```

- [ ] **Step 4: Exercise the generated primitives in the build probe**

Replace `BuildProbe` with:

```tsx
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import "@/styles/globals.css";

export function BuildProbe() {
  return <main className="p-8"><Card><CardHeader><CardTitle>Inner Lens web build</CardTitle></CardHeader><CardContent><Button>Verified</Button></CardContent></Card></main>;
}
```

Keep the existing mount block unchanged.

- [ ] **Step 5: Verify tokens, component ownership, and build output**

Run:

```bash
npm run test:site -- web/test/design-system.test.tsx web/test/build-probe.test.tsx
npm run build:site
rg -n "#0B132B|#2563EB|#7C3AED" dist-site/assets/*.css
git diff --check
```

Expected: tests PASS; the emitted CSS contains approved colors; no generated component imports a remote stylesheet or runtime CDN.

- [ ] **Step 6: Commit the design-system foundation**

```bash
git add web/components.json web/src/lib/cn.ts web/src/components/ui web/src/styles/globals.css web/src/app/build-probe.tsx web/test/design-system.test.tsx
git commit -m "feat: establish Inner Lens design tokens"
```

---

### Task 3: Import approved brand assets with provenance and locale-safe social images

**Files:**
- Create: `web/public/brand/master/*`
- Create: `web/public/brand/generated/open-graph-en.svg`
- Create: `web/public/brand/generated/open-graph-en-1200x630.png`
- Create: `web/public/brand/provenance/{README.md,SHA256SUMS.txt,ASSET-MAP.md}`
- Create: `web/public/{favicon.svg,favicon.ico,favicon-32x32.png,apple-touch-icon.png,icon-192.png,icon-512.png,maskable-192.png,maskable-512.png,site.webmanifest,open-graph-vi-1200x630.png}`
- Create: `web/scripts/export-social-assets.mjs`
- Create: `web/test/brand-assets.test.ts`

**Interfaces:**
- Consumes: uploaded archive `/mnt/data/inner-lens-brand-assets-v2.zip` and existing `@resvg/resvg-js@2.6.2`.
- Produces: immutable approved masters, web icons at stable root URLs, `open-graph-vi-1200x630.png`, `open-graph-en-1200x630.png`, and a checksum-backed path mapping.

- [ ] **Step 1: Verify the supplied archive before copying anything**

Run:

```bash
test -f /mnt/data/inner-lens-brand-assets-v2.zip
brand_tmp="$(mktemp -d /private/tmp/inner-lens-brand-v2.XXXXXX)"
unzip -q /mnt/data/inner-lens-brand-assets-v2.zip -d "$brand_tmp"
cd "$brand_tmp/inner-lens-brand-assets-v2"
shasum -a 256 -c 05-guidelines/SHA256SUMS.txt
```

Expected: all 57 checksum entries report `OK`. If the attachment is mounted under a host-specific temporary path, resolve the attachment named `inner-lens-brand-assets-v2.zip` first; never substitute the old `assets/app-directory` concepts.

- [ ] **Step 2: Add the failing asset contract**

Create `web/test/brand-assets.test.ts`:

```typescript
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const publicDir = path.resolve("web/public");
const sha256 = (file: string) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const pngSize = (file: string) => {
  const data = fs.readFileSync(file);
  return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
};

describe("brand assets v2", () => {
  it("ships the approved no-tagline and icon masters", () => {
    expect(fs.readFileSync(path.join(publicDir, "brand/master/inner-lens-horizontal-no-tagline.svg"), "utf8")).toContain("INNER LENS");
    expect(fs.readFileSync(path.join(publicDir, "brand/master/inner-lens-icon-color.svg"), "utf8")).not.toContain("DẤU HIỆU BẢN THÂN");
  });

  it("exports separate 1200x630 social images", () => {
    expect(pngSize(path.join(publicDir, "open-graph-vi-1200x630.png"))).toEqual({ width: 1200, height: 630 });
    expect(pngSize(path.join(publicDir, "brand/generated/open-graph-en-1200x630.png"))).toEqual({ width: 1200, height: 630 });
    expect(sha256(path.join(publicDir, "open-graph-vi-1200x630.png"))).not.toBe(sha256(path.join(publicDir, "brand/generated/open-graph-en-1200x630.png")));
  });
});
```

Run: `npm run test:site -- web/test/brand-assets.test.ts`

Expected: FAIL because the files do not exist.

- [ ] **Step 3: Copy only the approved files and preserve their original names**

From the verified extraction root, copy:

```text
01-master/inner-lens-horizontal-no-tagline.svg -> web/public/brand/master/
01-master/inner-lens-icon-color.svg            -> web/public/brand/master/
01-master/inner-lens-icon-primary.svg          -> web/public/brand/master/
01-master/inner-lens-icon-reverse.svg          -> web/public/brand/master/
02-web/favicon.svg                             -> web/public/favicon.svg
02-web/favicon.ico                             -> web/public/favicon.ico
02-web/favicon-32x32.png                       -> web/public/favicon-32x32.png
02-web/apple-touch-icon.png                    -> web/public/apple-touch-icon.png
02-web/icon-192.png                            -> web/public/icon-192.png
02-web/icon-512.png                            -> web/public/icon-512.png
02-web/maskable-192.png                        -> web/public/maskable-192.png
02-web/maskable-512.png                        -> web/public/maskable-512.png
02-web/site.webmanifest                        -> web/public/site.webmanifest
04-social/open-graph-1200x630.png              -> web/public/open-graph-vi-1200x630.png
05-guidelines/README.md                        -> web/public/brand/provenance/README.md
05-guidelines/SHA256SUMS.txt                   -> web/public/brand/provenance/SHA256SUMS.txt
```

Create `ASSET-MAP.md` with those exact source-to-destination rows and the archive filename/date.

- [ ] **Step 4: Create the deterministic English-neutral social source and exporter**

Create `web/scripts/export-social-assets.mjs`. The exporter owns both the committed SVG source and the PNG so the English-neutral asset is reproducible from the approved master icon:

```javascript
import { readFile, writeFile } from "node:fs/promises";
import { Resvg } from "@resvg/resvg-js";

const master = new URL("../public/brand/master/inner-lens-icon-color.svg", import.meta.url);
const source = new URL("../public/brand/generated/open-graph-en.svg", import.meta.url);
const output = new URL("../public/brand/generated/open-graph-en-1200x630.png", import.meta.url);
const masterSvg = await readFile(master, "utf8");
const iconBody = masterSvg
  .replace(/^\s*<\?xml[^>]*>\s*/u, "")
  .replace(/^\s*<svg[^>]*>/u, "")
  .replace(/<\/svg>\s*$/u, "");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#0B132B"/>
  <g transform="translate(94 99) scale(.42)">${iconBody}</g>
  <text x="555" y="276" fill="#FFFFFF" font-family="Inter, Arial, sans-serif" font-size="76" font-weight="700" letter-spacing="5">INNER LENS</text>
  <text x="559" y="348" fill="#E7EBF3" font-family="Inter, Arial, sans-serif" font-size="34" font-weight="500">Bazi · Ziwei · Liuyao</text>
</svg>`;
for (const forbidden of ["DẤU HIỆU BẢN THÂN", "Bát Tự", "Tử Vi", "Lục Hào"]) {
  if (svg.includes(forbidden)) throw new Error(`English social asset contains ${forbidden}`);
}
await writeFile(source, svg);
const rendered = new Resvg(svg, { fitTo: { mode: "width", value: 1200 } }).render();
await writeFile(output, rendered.asPng());
```

Run: `node web/scripts/export-social-assets.mjs`

Expected: a deterministic 1200×630 PNG is written.

- [ ] **Step 5: Verify manifests, hashes, dimensions, and build copying**

Run:

```bash
npm run test:site -- web/test/brand-assets.test.ts
npm run build:site
test -f dist-site/favicon.svg
test -f dist-site/brand/generated/open-graph-en-1200x630.png
git diff --check
```

Expected: PASS and Vite copies every public file without changing the master SVG bytes.

- [ ] **Step 6: Commit brand assets**

```bash
git add web/public web/scripts/export-social-assets.mjs web/test/brand-assets.test.ts
git commit -m "feat: add approved Inner Lens brand assets"
```

---

### Task 4: Create route, locale, metadata, and content contracts

**Files:**
- Create: `web/src/content/types.ts`
- Create: `web/src/app/route-manifest.ts`
- Create: `web/src/lib/{locale,metadata}.ts`
- Create: `web/src/content/glossary.ts`
- Create: `web/src/content/vi/{site,home}.ts`
- Create: `web/src/content/en/{site,home}.ts`
- Create: `web/test/{route-manifest,locale-purity,metadata}.test.ts`

**Interfaces:**
- Consumes: stable public paths from `src/site/public-site.ts` and the approved terminology table in the spec.
- Produces: `Locale`, `PageKey`, `RouteDefinition`, `LandingContent`, `ArticleContent`, `ROUTES`, `resolveRoute(pathname)`, `pathFor(pageKey, locale)`, `alternatePath(pageKey, locale)`, and locale-specific `SITE_COPY`/`HOME_CONTENT` exports.

- [ ] **Step 1: Write failing route parity and locale-purity tests**

Create `web/test/route-manifest.test.ts`:

```typescript
import { describe, expect, it } from "vitest";
import { ROUTES, resolveRoute } from "@/app/route-manifest";
import { alternatePath, pathFor } from "@/lib/locale";

describe("public route manifest", () => {
  it("defines ten one-to-one bilingual pages", () => {
    expect(ROUTES).toHaveLength(10);
    expect(new Set(ROUTES.flatMap((route) => [route.viPath, route.enPath])).size).toBe(20);
  });

  it("maps paths and alternates by page key", () => {
    expect(resolveRoute("/en/bazi")).toMatchObject({ pageKey: "bazi", locale: "en" });
    expect(pathFor("privacy", "vi")).toBe("/privacy");
    expect(alternatePath("privacy", "vi")).toBe("/en/privacy");
  });
});
```

Create `web/test/locale-purity.test.ts`:

```typescript
import { describe, expect, it } from "vitest";
import { EN_HOME_CONTENT } from "@/content/en/home";
import { EN_SITE_COPY } from "@/content/en/site";
import { VI_HOME_CONTENT } from "@/content/vi/home";
import { VI_SITE_COPY } from "@/content/vi/site";
import { assertLocalePurity } from "@/content/glossary";

describe("locale purity", () => {
  it("rejects mixed English prose in Vietnamese", () => {
    expect(() => assertLocalePurity("vi", [VI_SITE_COPY, VI_HOME_CONTENT])).not.toThrow();
  });
  it("rejects Vietnamese tagline/navigation prose in English", () => {
    expect(() => assertLocalePurity("en", [EN_SITE_COPY, EN_HOME_CONTENT])).not.toThrow();
  });
});
```

Run: `npm run test:site -- web/test/route-manifest.test.ts web/test/locale-purity.test.ts`

Expected: FAIL because the contract modules do not exist.

- [ ] **Step 2: Define stable content types**

Create `web/src/content/types.ts` with these exact public types:

```typescript
export type Locale = "vi" | "en";
export type PageKey = "home" | "about" | "bazi" | "ziwei" | "liuyao" | "how-it-works" | "methodology" | "privacy" | "terms" | "support";
export type PageKind = "landing" | "method" | "article" | "legal";

export interface PageMetaCopy { title: string; description: string; }
export interface LinkCopy { label: string; href: string; }
export interface MethodCopy { pageKey: "bazi" | "ziwei" | "liuyao"; title: string; body: string; boundary?: string; linkLabel: string; }
export interface StepCopy { number: string; title: string; body: string; }
export interface BoundaryCopy { title: string; body: string; }
export interface TimeBasisCopy { code: "civil" | "local-mean-solar" | "apparent-solar"; body: string; }
export interface LandingContent {
  kind: "landing";
  meta: PageMetaCopy;
  eyebrow: string;
  heading: string;
  intro: string[];
  primaryCta: LinkCopy;
  secondaryCta: LinkCopy;
  methodsHeading: string;
  methods: MethodCopy[];
  workflowHeading: string;
  workflow: StepCopy[];
  boundariesHeading: string;
  boundaries: BoundaryCopy[];
  privacyStatement: string;
  timeHeading: string;
  timeIntro: string;
  timeBases: TimeBasisCopy[];
  timeBoundary: string;
  finalHeading: string;
  examples: string[];
  sharingNote: string;
}
export interface ArticleSection { id: string; heading: string; paragraphs?: string[]; bullets?: string[]; codeBlock?: string; }
export interface ArticleContent { kind: "method" | "article" | "legal"; meta: PageMetaCopy; heading: string; intro?: string; sections: ArticleSection[]; }
export type PageContent = LandingContent | ArticleContent;
export interface SiteCopy { skipLabel: string; menuLabel: string; closeMenuLabel: string; languageLabel: string; nav: Record<Exclude<PageKey, "home" | "privacy" | "terms" | "support" | "methodology">, string>; footer: Record<"methodology" | "privacy" | "terms" | "support", string>; footerBoundary: string; }
```

- [ ] **Step 3: Define the route and locale helpers**

Create `web/src/app/route-manifest.ts` with ten entries in this order: home, about, bazi, ziwei, liuyao, how-it-works, methodology, privacy, terms, support. Each entry has `{ pageKey, kind, viPath, enPath }`; use `/` and `/en` for home and the exact existing paths for every other page.

Export:

```typescript
export interface RouteDefinition { pageKey: PageKey; kind: PageKind; viPath: string; enPath: string; }
export interface ResolvedRoute extends RouteDefinition { locale: Locale; pathname: string; }
export const ROUTES: readonly RouteDefinition[];
export function resolveRoute(pathname: string): ResolvedRoute | undefined;
```

Create `web/src/lib/locale.ts`:

```typescript
import { ROUTES } from "@/app/route-manifest";
import type { Locale, PageKey } from "@/content/types";

export function pathFor(pageKey: PageKey, locale: Locale) {
  const route = ROUTES.find((candidate) => candidate.pageKey === pageKey);
  if (!route) throw new Error(`Unknown page key: ${pageKey}`);
  return locale === "vi" ? route.viPath : route.enPath;
}

export function alternatePath(pageKey: PageKey, locale: Locale) {
  return pathFor(pageKey, locale === "vi" ? "en" : "vi");
}
```

- [ ] **Step 4: Implement the deterministic locale-purity scanner**

Create `web/src/content/glossary.ts` with:

```typescript
import type { Locale } from "@/content/types";

const VI_FORBIDDEN = ["calculation", "profile", "context", "deterministic", "chart facts", "traditional interpretation", "capability", "conversation history", "text alternative", "time basis", "time branch"];
const EN_FORBIDDEN = ["DẤU HIỆU BẢN THÂN", "Phương pháp & An toàn", "Quyền riêng tư", "Điều khoản", "Hỗ trợ"];
const flatten = (value: unknown): string[] => typeof value === "string" ? [value] : Array.isArray(value) ? value.flatMap(flatten) : value && typeof value === "object" ? Object.values(value).flatMap(flatten) : [];

export function assertLocalePurity(locale: Locale, values: unknown[]) {
  const forbidden = locale === "vi" ? VI_FORBIDDEN : EN_FORBIDDEN;
  for (const text of values.flatMap(flatten)) {
    for (const term of forbidden) {
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (new RegExp(`\\b${escaped}\\b`, "iu").test(text)) {
        throw new Error(`${locale} content contains forbidden prose term "${term}": ${text}`);
      }
    }
  }
}
```

Keep protocol/code values out of the forbidden lists; the test is for prose leakage, not identifiers.

- [ ] **Step 5: Create fully separate shared and landing copy modules**

Create `web/src/content/vi/site.ts` and `web/src/content/en/site.ts`, each exporting a complete `SiteCopy`. Required Vietnamese labels are `Bát Tự`, `Tử Vi`, `Lục Hào`, `Cách hoạt động`, `Giới thiệu`, `Phương pháp & An toàn`, `Quyền riêng tư`, `Điều khoản`, and `Hỗ trợ`. Required English labels are `Bazi`, `Ziwei`, `Liuyao`, `How it works`, `About`, `Methodology & Safety`, `Privacy`, `Terms`, and `Support`.

Create separate `VI_HOME_CONTENT` and `EN_HOME_CONTENT` objects satisfying `LandingContent`. Use the current `src/site/content/home.ts` claims but apply the approved terminology. The Vietnamese workflow wording must include:

```typescript
[
  { number: "01", title: "Xác nhận", body: "ChatGPT làm rõ ngày tháng dễ nhầm, ngày giờ địa phương, múi giờ, chủ thể và các quy ước thời gian có thể ảnh hưởng tới kết quả." },
  { number: "02", title: "Tính toán", body: "Inner Lens thực hiện phép tính qua máy chủ MCP và trả về dữ liệu có cấu trúc. Với Bát Tự và Tử Vi, cùng một bộ dữ liệu đầu vào và quy ước đã xác nhận sẽ cho cùng một kết quả tính toán." },
  { number: "03", title: "Trình bày", body: "Kết quả có thể được hiển thị thành lá số trực quan kèm nội dung thay thế dạng văn bản, để thông tin cốt lõi không phụ thuộc vào một kiểu giao diện duy nhất." },
  { number: "04", title: "Suy ngẫm", body: "ChatGPT giải thích kết quả bằng ngôn ngữ có điều kiện. Dữ kiện từ lá số và diễn giải truyền thống luôn được trình bày thành hai lớp riêng." }
]
```

The Vietnamese eyebrow is `TỰ KHÁM PHÁ, KHÔNG KHẲNG ĐỊNH SỐ PHẬN`. The English eyebrow remains `SELF-DISCOVERY, NOT CERTAINTY`. Both locale modules retain all three time-basis code values and the no-training, no-decision-maker, no-stored-profile boundaries.

- [ ] **Step 6: Add metadata helpers and tests**

Create `web/src/lib/metadata.ts` exporting:

```typescript
export const SITE_ORIGIN = "https://inner.lens.io.vn";
export interface PageMetadata { canonical: string; viUrl: string; enUrl: string; ogImage: string; lang: Locale; title: string; description: string; }
export function metadataFor(route: RouteDefinition, locale: Locale, copy: PageMetaCopy): PageMetadata;
```

`ogImage` is `/open-graph-vi-1200x630.png` for Vietnamese and `/brand/generated/open-graph-en-1200x630.png` for English. Add `web/test/metadata.test.ts` asserting `/terms` and `/en/terms` canonical/hreflang pairs and different locale OG paths.

- [ ] **Step 7: Verify locale and route contracts**

Run:

```bash
npm run test:site -- web/test/route-manifest.test.ts web/test/locale-purity.test.ts web/test/metadata.test.ts
npx tsc -p tsconfig.web.json
git diff --check
```

Expected: all tests PASS and no prose-valued bilingual record exists.

- [ ] **Step 8: Commit route and locale contracts**

```bash
git add web/src/content web/src/app/route-manifest.ts web/src/lib/locale.ts web/src/lib/metadata.ts web/test/route-manifest.test.ts web/test/locale-purity.test.ts web/test/metadata.test.ts
git commit -m "feat: separate Vietnamese and English site content"
```

---

### Task 5: Build the responsive shared shell and landing page

**Files:**
- Create: `web/src/components/site/{site-header,site-footer,language-switcher,page-shell}.tsx`
- Create: `web/src/components/landing/{hero,method-grid,workflow,boundaries,time-precision,final-cta,landing-page}.tsx`
- Create: `web/src/app/page-app.tsx`
- Modify: `web/src/styles/globals.css`
- Create: `web/test/{site-header,landing-page}.test.tsx`

**Interfaces:**
- Consumes: `SiteCopy`, `LandingContent`, `PageKey`, `Locale`, route helpers, approved logo paths, and shadcn primitives.
- Produces: `SiteHeader`, `SiteFooter`, `PageShell`, `LandingPage`, and `PageApp({ pageKey, locale })` with accessible desktop/mobile navigation.

- [ ] **Step 1: Write failing shell and landing tests**

Create `web/test/site-header.test.tsx`:

```tsx
import userEvent from "@testing-library/user-event";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SiteHeader } from "@/components/site/site-header";
import { VI_SITE_COPY } from "@/content/vi/site";

describe("SiteHeader", () => {
  it("uses the approved no-tagline logo and page-key language switch", () => {
    render(<SiteHeader locale="vi" pageKey="privacy" copy={VI_SITE_COPY} />);
    expect(screen.getByRole("img", { name: "Inner Lens" })).toHaveAttribute("src", "/brand/master/inner-lens-horizontal-no-tagline.svg");
    expect(screen.getByRole("link", { name: /English/i })).toHaveAttribute("href", "/en/privacy");
  });

  it("opens and closes the localized mobile menu", async () => {
    const user = userEvent.setup();
    render(<SiteHeader locale="vi" pageKey="home" copy={VI_SITE_COPY} />);
    await user.click(screen.getByRole("button", { name: VI_SITE_COPY.menuLabel }));
    expect(screen.getByRole("dialog")).toBeVisible();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
```

Create `web/test/landing-page.test.tsx` asserting one H1, all three method links, four numbered workflow items, three time-basis code values, and no English mixed terms in the Vietnamese render.

Run: `npm run test:site -- web/test/site-header.test.tsx web/test/landing-page.test.tsx`

Expected: FAIL because the components do not exist.

- [ ] **Step 2: Implement page-key language switching**

Create `LanguageSwitcher` with props `{ locale: Locale; pageKey: PageKey; label: string }`. Its visible text is `EN` on Vietnamese routes and `VI` on English routes, its accessible name includes `English` or `Tiếng Việt`, and its href comes from `alternatePath(pageKey, locale)`.

- [ ] **Step 3: Implement `SiteHeader` with one desktop row and a mobile Sheet**

Use this structure:

```tsx
export function SiteHeader({ locale, pageKey, copy }: { locale: Locale; pageKey: PageKey; copy: SiteCopy }) {
  const items = (["bazi", "ziwei", "liuyao", "how-it-works", "about"] as const).map((key) => ({ key, label: copy.nav[key], href: pathFor(key, locale) }));
  return <header className="border-b bg-background/95 backdrop-blur">
    <div className="mx-auto flex h-20 max-w-[72rem] items-center justify-between px-5 md:px-8 lg:px-12">
      <a href={pathFor("home", locale)} className="shrink-0"><img src="/brand/master/inner-lens-horizontal-no-tagline.svg" width="180" height="50" alt="Inner Lens" /></a>
      <nav aria-label={copy.languageLabel} className="hidden items-center gap-6 md:flex">
        {items.map((item) => <a key={item.key} href={item.href} className="text-sm font-medium text-muted-foreground hover:text-foreground">{item.label}</a>)}
        <LanguageSwitcher locale={locale} pageKey={pageKey} label={copy.languageLabel} />
      </nav>
      <Sheet><SheetTrigger asChild><Button className="md:hidden" variant="outline" size="icon" aria-label={copy.menuLabel}><Menu aria-hidden="true" /></Button></SheetTrigger><SheetContent side="right"><SheetHeader><SheetTitle>Inner Lens</SheetTitle><SheetDescription>{copy.footerBoundary}</SheetDescription></SheetHeader><nav className="grid gap-2 px-4">{items.map((item) => <a key={item.key} href={item.href} className="min-h-11 py-3">{item.label}</a>)}<LanguageSwitcher locale={locale} pageKey={pageKey} label={copy.languageLabel} /></nav></SheetContent></Sheet>
    </div>
  </header>;
}
```

Import `Menu` from `lucide-react` and Sheet parts from the generated primitive. The mobile trigger must be hidden at `md` and desktop navigation must be hidden below `md`; do not let either wrap.

- [ ] **Step 4: Implement `PageShell` and `SiteFooter`**

`PageShell` renders a skip link, `SiteHeader`, `<main id="main-content">`, and `SiteFooter`. Use `max-w-[72rem]` containers, `px-5 md:px-8 lg:px-12`, `py-16 md:py-24 lg:py-32`, and a `max-w-[68ch]` long-form measure. `SiteFooter` uses only the no-tagline horizontal mark or color icon, localized footer links, service version imported from `../../../src/version.ts`, and `copy.footerBoundary`.

- [ ] **Step 5: Implement each landing section as a pure content component**

Create the seven files listed above. Each component accepts only its corresponding `LandingContent` slice. Use:

- Hero: `clamp(2.75rem,7vw,5.5rem)` heading, stacked CTAs below 480 px, Deep Navy primary button, outline secondary button.
- MethodGrid: one column mobile, three columns at `lg`, shadcn Cards, 16/24 px gaps.
- Workflow: four cards in a one-column mobile and two-column desktop grid.
- Boundaries: Deep Navy section, white text, Teal/Gold limited to icons/dividers.
- TimePrecision: semantic list with visible code values.
- FinalCTA: examples list and privacy-safe note.

Do not embed locale conditionals in these section components.

- [ ] **Step 6: Wire `LandingPage` and `PageApp`**

`LandingPage` receives `{ locale, content, siteCopy }` and composes sections in the spec order. `PageApp` resolves the locale-specific home content and renders `PageShell`; for non-home keys it throws `Page content not migrated: ${pageKey}` until Task 6. This error is development-only because no production prerender occurs before Task 6.

- [ ] **Step 7: Add exact layout utilities to `globals.css`**

Add reusable classes under `@layer components` for `.site-container`, `.section-block`, `.reading-measure`, `.display-heading`, and `.eyebrow`, using the spec's 72rem container, 68ch reading measure, 64/96/128 px section spacing, and Vietnamese-safe line heights. Do not add component-specific arbitrary margins when a token exists.

- [ ] **Step 8: Verify component behavior and both locale renders**

Run:

```bash
npm run test:site -- web/test/site-header.test.tsx web/test/landing-page.test.tsx web/test/locale-purity.test.ts
npx tsc -p tsconfig.web.json
npm run build:site
git diff --check
```

Expected: tests PASS; no English prose leak in Vietnamese; no Vietnamese tagline in English; build probe remains green.

- [ ] **Step 9: Commit the shared shell and landing page**

```bash
git add web/src/components/site web/src/components/landing web/src/app/page-app.tsx web/src/styles/globals.css web/test/site-header.test.tsx web/test/landing-page.test.tsx
git commit -m "feat: build bilingual Inner Lens landing page"
```

---

### Task 6: Migrate all remaining routes and prerender complete static HTML

**Files:**
- Create: `web/src/content/vi/{about,bazi,ziwei,liuyao,how-it-works,methodology,privacy,terms,support}.ts`
- Create: `web/src/content/en/{about,bazi,ziwei,liuyao,how-it-works,methodology,privacy,terms,support}.ts`
- Create: `web/src/content/{vi,en}/index.ts`
- Create: `web/src/components/article/{article-page,article-section,prompt-quote,definition-list}.tsx`
- Create: `web/src/app/{document,entry-client,render-page}.tsx`
- Create: `web/scripts/prerender.ts`
- Modify: `web/src/app/page-app.tsx`
- Modify: `vite.config.ts`
- Modify: `package.json`
- Create: `web/test/{retained-claims,document,prerender}.test.tsx`

**Interfaces:**
- Consumes: all route/content contracts and the current copy in `src/site/content/*.ts`.
- Produces: `VI_CONTENT`, `EN_CONTENT`, `getPageContent(locale, pageKey)`, reusable article components, `renderPageDocument`, `prerenderAll(outDir, manifestPath)`, client hydration, and complete HTML files for all 20 routes plus 404.

- [ ] **Step 1: Write retained-claim tests before moving copy**

Create `web/test/retained-claims.test.ts` with a table keyed by page and locale. Assert these minimum phrases or localized equivalents:

```typescript
const requiredClaims = {
  about: ["No “fate score”", "Không có “fate score”"],
  bazi: ["civil", "local-mean-solar", "apparent-solar", "không tạo điểm tương hợp", "does not create a compatibility or fate score"],
  ziwei: ["12 cung", "complete twelve-palace chart", "Theo cách đọc truyền thống"],
  liuyao: ["Na Jia", "Six Relations", "void branches", "phạm vi chưa hỗ trợ"],
  "how-it-works": ["Người dùng giữ quyền quyết định", "You keep the decision", "MCP"],
  methodology: ["apparent-solar", "medical diagnosis", "chẩn đoán y tế"],
  privacy: ["payment-card details", "biometric template", "không lưu"],
  terms: ["OpenAI", "ChatGPT", "independent", "độc lập"],
  support: ["inner.lens.io.vn/health", "Không gửi qua email nếu không cần", "Do not email unless necessary"]
} as const;
```

The test loads both locale registries, flattens strings, and reports the page/claim that is missing.

Run: `npm run test:site -- web/test/retained-claims.test.ts`

Expected: FAIL because the route content registries do not exist.

- [ ] **Step 2: Move Vietnamese copy into nine Vietnamese-only modules**

For each source file, transfer the current Vietnamese meaning into the matching `web/src/content/vi/*.ts` `ArticleContent` export:

```text
src/site/content/about.ts        -> web/src/content/vi/about.ts
src/site/content/bazi.ts         -> web/src/content/vi/bazi.ts
src/site/content/ziwei.ts        -> web/src/content/vi/ziwei.ts
src/site/content/liuyao.ts       -> web/src/content/vi/liuyao.ts
src/site/content/how-it-works.ts -> web/src/content/vi/how-it-works.ts
src/site/content/methodology.ts  -> web/src/content/vi/methodology.ts
src/site/content/privacy.ts      -> web/src/content/vi/privacy.ts
src/site/content/terms.ts        -> web/src/content/vi/terms.ts
src/site/content/support.ts      -> web/src/content/vi/support.ts
```

Apply every terminology mapping in spec section 6.2. Keep technical identifiers unchanged, translate navigation and headings, and preserve every retained claim. Do not import from `src/site/content` after migration.

- [ ] **Step 3: Move English copy into nine English-only modules**

Repeat the exact source mapping under `web/src/content/en/`. Do not include `DẤU HIỆU BẢN THÂN`, Vietnamese navigation labels, or Vietnamese sentences. Keep the existing legal and capability meaning byte-for-byte where no localization cleanup is required.

- [ ] **Step 4: Create typed locale registries**

Export:

```typescript
export const VI_CONTENT: Record<PageKey, PageContent> = { home: VI_HOME_CONTENT, about: VI_ABOUT_CONTENT, bazi: VI_BAZI_CONTENT, ziwei: VI_ZIWEI_CONTENT, liuyao: VI_LIUYAO_CONTENT, "how-it-works": VI_HOW_IT_WORKS_CONTENT, methodology: VI_METHODOLOGY_CONTENT, privacy: VI_PRIVACY_CONTENT, terms: VI_TERMS_CONTENT, support: VI_SUPPORT_CONTENT };
export const EN_CONTENT: Record<PageKey, PageContent> = { home: EN_HOME_CONTENT, about: EN_ABOUT_CONTENT, bazi: EN_BAZI_CONTENT, ziwei: EN_ZIWEI_CONTENT, liuyao: EN_LIUYAO_CONTENT, "how-it-works": EN_HOW_IT_WORKS_CONTENT, methodology: EN_METHODOLOGY_CONTENT, privacy: EN_PRIVACY_CONTENT, terms: EN_TERMS_CONTENT, support: EN_SUPPORT_CONTENT };
```

`getPageContent(locale, pageKey)` selects one registry without merging locales.

- [ ] **Step 5: Implement article components and complete `PageApp`**

`ArticlePage` renders the shared shell, one H1, optional intro, and `ArticleSection` children. `ArticleSection` renders paragraphs, bullets, and optional preformatted code with stable section IDs. `PromptQuote` renders a localized `<blockquote>`. `DefinitionList` renders semantic `<dl>/<dt>/<dd>`.

Update `PageApp` to select `LandingPage` for `kind === "landing"` and `ArticlePage` for `method`, `article`, or `legal`; remove the Task 5 development error.

- [ ] **Step 6: Write the HTML `Document` and metadata test**

Create `web/src/app/document.tsx` with props `{ route, locale, content, entryFile, cssFiles, children }`. It renders `<html lang>`, title, description, canonical, `vi`, `en`, and `x-default` alternates, Open Graph fields, favicon/manifest links, theme color `#0B132B`, and the root element. External `<script type="module" src>` and CSS links must be self-hosted; no inline script/style.

Create `web/test/document.test.tsx` using `renderToStaticMarkup` and assert complete Vietnamese/English metadata, locale OG paths, `lang`, and no Vietnamese tagline in English output.

- [ ] **Step 7: Implement route rendering and client hydration**

Create `renderPageDocument(pathname, assets)` that calls `resolveRoute`, `getPageContent`, `metadataFor`, and `renderToStaticMarkup(<Document><PageApp ... /></Document>)`, prefixing `<!doctype html>`. Unknown paths return `undefined`.

Create `entry-client.tsx`:

```tsx
import { hydrateRoot } from "react-dom/client";
import { PageApp } from "@/app/page-app";
import { resolveRoute } from "@/app/route-manifest";
import "@/styles/globals.css";

const route = resolveRoute(window.location.pathname);
const root = document.getElementById("root");
if (!route || !root) throw new Error(`Cannot hydrate route: ${window.location.pathname}`);
hydrateRoot(root, <PageApp pageKey={route.pageKey} locale={route.locale} />);
```

- [ ] **Step 8: Implement deterministic prerendering**

Create `web/scripts/prerender.ts` that:

1. reads `dist-site/.vite/manifest.json`;
2. selects manifest entry `src/app/entry-client.tsx`;
3. renders both paths for every `ROUTES` entry;
4. maps `/` to `dist-site/index.html`, `/en` to `dist-site/en.html`, and nested paths to matching `.html` files;
5. writes `404.html` with localized-neutral “Page not found” copy and links to `/` and `/en`;
6. throws if any of the 20 page outputs is missing or empty.

Export `outputFileFor(pathname)` and `prerenderAll(outDir, manifestPath)` for unit tests. Create `web/test/prerender.test.ts` asserting all 20 unique outputs, no trailing-slash filenames, and complete HTML for `/` and `/en/privacy`.

- [ ] **Step 9: Switch Vite from the probe to the real entry and run prerender after build**

In `vite.config.ts`, change the Rollup input to `web/src/app/entry-client.tsx`. Change `build:site` to:

```json
"build:site": "vite build && tsx web/scripts/prerender.ts"
```

Delete `web/src/app/build-probe.tsx` and `web/test/build-probe.test.tsx` only after the real entry build passes.

- [ ] **Step 10: Verify all content, documents, and generated pages**

Run:

```bash
npm run test:site -- web/test/route-manifest.test.ts web/test/locale-purity.test.ts web/test/retained-claims.test.ts web/test/document.test.tsx web/test/prerender.test.ts
npm run build:site
find dist-site -name '*.html' -type f | sort
rg -n "DẤU HIỆU BẢN THÂN|Phương pháp & An toàn" dist-site/en.html dist-site/en/*.html
git diff --check
```

Expected: 21 HTML files including 404; the English grep returns no matches; all 20 route pages contain canonical and hreflang metadata.

- [ ] **Step 11: Commit complete content migration and prerendering**

```bash
git add web/src/content web/src/components/article web/src/app web/scripts/prerender.ts web/test vite.config.ts package.json package-lock.json
git commit -m "feat: prerender all bilingual public routes"
```

---

### Task 7: Cut the public site over to Cloudflare Static Assets

**Files:**
- Modify: `wrangler.jsonc:1-17`
- Modify: `src/index.ts:3-40`
- Delete: `src/site/layout.ts`
- Delete: `src/site/public-site.ts`
- Delete: `src/site/content/*.ts`
- Delete: `test/public-site.test.ts`
- Create: `test/site-static-assets.test.ts`
- Create: `web/public/_headers`
- Move/copy: `public/robots.txt`, `public/sitemap.xml` to `web/public/` if present on the implementation base

**Interfaces:**
- Consumes: `dist-site/` from Task 6 and current Worker `/health` and `/mcp` handlers.
- Produces: asset-first public routes, explicit Worker-first `/health` and `/mcp`, security headers through `_headers`, and Worker code with no public-site string renderer.

- [ ] **Step 1: Add the failing static-asset and import-boundary tests**

Create `test/site-static-assets.test.ts`:

```typescript
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("generated public site", () => {
  it("contains all canonical route files and hardened headers", () => {
    for (const file of ["index.html", "en.html", "bazi.html", "en/bazi.html", "privacy.html", "en/privacy.html", "404.html"]) {
      expect(fs.existsSync(path.resolve("dist-site", file)), file).toBe(true);
    }
    const headers = fs.readFileSync("web/public/_headers", "utf8");
    expect(headers).toContain("Content-Security-Policy: default-src 'none'");
    expect(headers).toContain("frame-ancestors 'none'");
  });

  it("keeps frontend dependencies out of Worker domain modules", () => {
    const workerRoots = ["src/calculators", "src/core", "src/tools", "src/time", "src/interpretation", "src/presentation"];
    const files = workerRoots.flatMap((root) => fs.readdirSync(root, { recursive: true }).filter((name) => String(name).endsWith(".ts")).map((name) => path.join(root, String(name))));
    for (const file of files) expect(fs.readFileSync(file, "utf8"), file).not.toMatch(/from ["'](?:react|vite|@\/|\.\.\/web)/);
  });
});
```

Run after `npm run build:site`: `npx vitest run test/site-static-assets.test.ts`

Expected: FAIL because `_headers` does not exist.

- [ ] **Step 2: Add static-asset security and caching rules**

Create `web/public/_headers`:

```text
/*
  Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'
  Referrer-Policy: no-referrer
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()

/assets/*
  Cache-Control: public, max-age=31536000, immutable
```

Ensure `robots.txt` references `https://inner.lens.io.vn/sitemap.xml`, and the sitemap lists exactly the 20 canonical URLs.

- [ ] **Step 3: Configure Worker Static Assets and canonical URL behavior**

Add to `wrangler.jsonc`:

```json
"assets": {
  "directory": "./dist-site",
  "not_found_handling": "404-page",
  "html_handling": "drop-trailing-slash",
  "run_worker_first": ["/mcp", "/health"]
}
```

Keep the existing Worker name, main entry, compatibility date, custom domain, and observability settings.

- [ ] **Step 4: Remove the old renderer from the Worker only after parity is green**

In `src/index.ts`, delete the `publicSiteResponse` import and the GET/public-page branch at lines 36–39. Keep OPTIONS, `/health`, `/mcp`, CORS, stateless transport creation, and the final 404 response unchanged.

Delete `src/site/**` and `test/public-site.test.ts`. Do not delete the old content before `retained-claims.test.ts`, `prerender.test.ts`, and the generated HTML inspection from Task 6 pass in the same checkout.

- [ ] **Step 5: Verify build, Worker tests, assets, and three-system E2E**

Run:

```bash
npm run check
npm run test:e2e
npx vitest run test/site-static-assets.test.ts test/http.test.ts test/mcp-tool-schema.test.ts
git diff --check
```

Expected: all existing MCP/three-system tests pass; generated site test passes; `src/index.ts` has no React import and no public page renderer.

- [ ] **Step 6: Start a local Wrangler preview and verify routing**

Run in one terminal: `npx wrangler dev --port 8787`

From another terminal verify:

```bash
curl -I http://127.0.0.1:8787/
curl -I http://127.0.0.1:8787/en/privacy
curl -I http://127.0.0.1:8787/privacy/
curl -i http://127.0.0.1:8787/health
curl -i http://127.0.0.1:8787/not-a-page
```

Expected: `/` and `/en/privacy` return HTML 200 with CSP; `/privacy/` redirects to `/privacy`; `/health` returns JSON; unknown route returns 404 HTML, never home-page HTML.

- [ ] **Step 7: Commit the static-asset cutover**

```bash
git add wrangler.jsonc src/index.ts test/site-static-assets.test.ts web/public/_headers web/public/robots.txt web/public/sitemap.xml
git rm -r src/site test/public-site.test.ts
git commit -m "refactor: serve public site as static assets"
```

---

### Task 8: Add browser accessibility, responsive, visual, and performance gates

**Files:**
- Create: `playwright.config.ts`
- Create: `e2e/site.spec.ts`
- Create: `e2e/site.visual.spec.ts`
- Create: `e2e/site.visual.spec.ts-snapshots/*.png`
- Create: `lighthouserc.json`
- Modify: `package.json`
- Create: `.github/workflows/site-quality.yml`

**Interfaces:**
- Consumes: production-equivalent Wrangler preview from Task 7.
- Produces: `npm run test:site:e2e`, `npm run test:site:visual`, `npm run test:lighthouse`, deterministic screenshots, axe coverage, Lighthouse thresholds, and one CI workflow.

- [ ] **Step 1: Add failing browser assertions**

Create `e2e/site.spec.ts` with tests that:

- open `/` and `/en`;
- assert one H1 and all three method links;
- assert Vietnamese and English language-switch hrefs retain the page key;
- at 390×844 open the mobile menu, check focus containment, close with Escape, and verify focus returns to the trigger;
- disable JavaScript and assert the H1, primary CTA, footer links, and full article content remain present;
- use `AxeBuilder` to assert no serious or critical violations on `/`, `/en`, `/bazi`, and `/en/privacy`;
- assert `document.documentElement.scrollWidth === window.innerWidth` at 320, 390, 768, 1024, and 1440 widths;
- assert `/not-a-page` returns status 404, `/health` returns JSON, and `/mcp` does not return HTML.

Run: `npx playwright test e2e/site.spec.ts`

Expected: FAIL because Playwright configuration/server orchestration is not defined.

- [ ] **Step 2: Configure deterministic Chromium projects**

Create `playwright.config.ts`:

```typescript
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["html", { open: "never" }], ["list"]] : "list",
  use: { baseURL: "http://127.0.0.1:8787", colorScheme: "light", locale: "vi-VN", reducedMotion: "reduce", trace: "retain-on-failure" },
  webServer: { command: "npm run build && npx wrangler dev --port 8787", url: "http://127.0.0.1:8787/health", reuseExistingServer: !process.env.CI, timeout: 120000 },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
});
```

Install browser once: `npx playwright install chromium`.

- [ ] **Step 3: Implement visual baselines at the approved matrix**

Create `e2e/site.visual.spec.ts` with exact screenshot cases:

```typescript
const homeCases = [
  ["vi-390", "/", 390, 844], ["vi-768", "/", 768, 1024], ["vi-1024", "/", 1024, 768], ["vi-1440", "/", 1440, 900],
  ["en-390", "/en", 390, 844], ["en-768", "/en", 768, 1024], ["en-1024", "/en", 1024, 768], ["en-1440", "/en", 1440, 900],
] as const;
const representativeCases = [["vi-bazi-390", "/bazi", 390, 844], ["vi-bazi-1440", "/bazi", 1440, 900], ["en-privacy-390", "/en/privacy", 390, 844], ["en-privacy-1440", "/en/privacy", 1440, 900]] as const;
```

For each case set viewport, visit the route, wait for `document.fonts.ready`, disable animations, and call `expect(page).toHaveScreenshot(..., { fullPage: true, animations: "disabled", maxDiffPixelRatio: 0.005 })`.

Generate the first baseline: `npx playwright test e2e/site.visual.spec.ts --update-snapshots`.

Human review gate: inspect all 12 images before committing them. Reject clipped Vietnamese diacritics, wrapped desktop nav, horizontal overflow, CTA/heading collisions, low-contrast text, or English pages containing Vietnamese tagline imagery.

- [ ] **Step 4: Add Lighthouse thresholds**

Create `lighthouserc.json`:

```json
{
  "ci": {
    "collect": {
      "startServerCommand": "npm run build && npx wrangler dev --port 8787",
      "startServerReadyPattern": "Ready on",
      "url": ["http://127.0.0.1:8787/", "http://127.0.0.1:8787/en"],
      "numberOfRuns": 3
    },
    "assert": {
      "assertions": {
        "categories:performance": ["error", { "minScore": 0.9 }],
        "categories:accessibility": ["error", { "minScore": 0.95 }],
        "categories:best-practices": ["error", { "minScore": 0.95 }],
        "categories:seo": ["error", { "minScore": 0.95 }]
      }
    },
    "upload": { "target": "temporary-public-storage" }
  }
}
```

- [ ] **Step 5: Add scripts and CI**

Add:

```json
"test:site:e2e": "playwright test e2e/site.spec.ts",
"test:site:visual": "playwright test e2e/site.visual.spec.ts",
"test:lighthouse": "lhci autorun"
```

Create `.github/workflows/site-quality.yml` that checks out code, sets up Node 22, runs `npm ci`, installs Chromium with dependencies, then runs in order:

```bash
npm run check
npm run test:e2e
npm run test:site:e2e
npm run test:site:visual
npm run test:lighthouse
git diff --check
```

Upload Playwright reports and screenshot diffs only on failure.

- [ ] **Step 6: Verify all browser-quality gates locally**

Run:

```bash
npm run test:site:e2e
npm run test:site:visual
npm run test:lighthouse
git diff --check
```

Expected: all browser tests and 12 visual comparisons pass; Lighthouse meets the four thresholds.

- [ ] **Step 7: Commit quality gates and reviewed baselines**

```bash
git add playwright.config.ts e2e lighthouserc.json package.json package-lock.json .github/workflows/site-quality.yml
git commit -m "test: gate site accessibility and visual quality"
```

---

### Task 9: Complete deployment documentation and production acceptance

**Files:**
- Modify: `README.md`
- Modify: `docs/deploy-cloudflare.md`
- Modify: `docs/test-plan-three-systems.md`
- Create: `docs/site-design-system.md`
- Create: `docs/site-release-checklist.md`

**Interfaces:**
- Consumes: the complete build, CI, static-asset, brand, and MCP gates.
- Produces: exact local commands, Cloudflare build/deploy settings, token/asset usage documentation, and a production sign-off record.

- [ ] **Step 1: Document the stable developer workflow**

Update README and deployment docs with these exact commands:

```bash
npm ci
npm run dev
npm run check
npm run test:e2e
npm run test:site:e2e
npm run test:site:visual
npm run test:lighthouse
npm run deploy
```

Document Cloudflare Workers Builds settings:

- Production branch: `main`
- Root directory: `/`
- Build command: `npm run check`
- Deploy command: `npm run deploy`
- Preview command: `npm run preview`
- Static assets directory: controlled by `wrangler.jsonc` as `./dist-site`
- Custom domain: `inner.lens.io.vn`

- [ ] **Step 2: Document tokens and brand usage**

Create `docs/site-design-system.md` with the exact semantic colors, spacing scale, typography, breakpoints, Button/Card/Sheet/Separator/Badge inventory, logo mapping table, social-image locale rules, and the prohibition on Teal/Gold normal text on white.

- [ ] **Step 3: Create the release checklist**

`docs/site-release-checklist.md` must contain checkboxes for:

- 20 routes, canonical, hreflang, and 404;
- both locale purity suites;
- favicon, manifest, VI OG, EN-neutral OG;
- desktop/mobile language switch;
- keyboard/focus/reduced-motion/axe;
- 12 reviewed screenshot baselines;
- Lighthouse thresholds;
- CSP/security headers;
- `/health`, `/mcp` initialize, `tools/list`, and real tool invocation;
- Ziwei/Bazi/Liuyao E2E;
- robots and sitemap;
- exact preview version promoted to production.

- [ ] **Step 4: Run the full pre-merge gate**

Run:

```bash
npm ci
npm run check
npm run test:e2e
npm run test:site:e2e
npm run test:site:visual
npm run test:lighthouse
git diff --check
git status --short
```

Expected: every automated gate passes; only intentional documentation changes are uncommitted.

- [ ] **Step 5: Deploy a preview and perform production-surface verification**

Run: `npm run preview`

Record the returned Cloudflare version/preview URL in the release checklist. On that exact preview:

1. inspect `/`, `/en`, `/bazi`, and `/en/privacy` at 390 and 1440 px;
2. verify language switching retains the corresponding page;
3. inspect HTML security headers;
4. verify favicon, manifest, both OG images, robots, sitemap, and unknown-route 404;
5. verify `/health` JSON and MCP `initialize`/`tools/list` responses;
6. open a new ChatGPT conversation with Inner Lens selected and invoke a real Bazi, Ziwei, or Liuyao tool result—`tools/list` alone does not pass this gate.

Do not promote if the selected-app invocation returns prose without a real tool result.

- [ ] **Step 6: Commit documentation and sign-off template**

```bash
git add README.md docs/deploy-cloudflare.md docs/test-plan-three-systems.md docs/site-design-system.md docs/site-release-checklist.md
git commit -m "docs: add site deployment and release gates"
```

- [ ] **Step 7: Final review before merge**

Review `git diff origin/main...HEAD` for unintended calculator/MCP changes. Confirm the branch contains one focused commit per task, CI is green, and the production deployment will be triggered only by merging/pushing the reviewed commit set to `main`.

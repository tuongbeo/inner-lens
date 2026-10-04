# Inner Lens Embedded Chart UI Hardening Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Work on a feature branch. Do not deploy or submit the app until every compatibility and private-beta gate below passes.

**Goal:** Replace the current proof-of-concept HTML string with a verified, typed, maintainable, accessible ChatGPT component that faithfully renders complete Tử Vi, Bát Tự, and Lục Hào results while retaining the existing SVG and text fallbacks.

**Architecture:** Calculators remain deterministic and authoritative. Each calculator result is converted server-side into a versioned, system-specific display contract validated with Zod. A framework-light component consumes only that contract through a small OpenAI host adapter; renderers never inspect loose `rawProfile` objects. Static HTML/CSS/JS is bundled into one MCP resource with no remote dependencies, persistence, or third-party telemetry. OpenAI-specific metadata stays in one integration module and is enabled only after current official documentation and the target ChatGPT client verify the contract.

**Tech stack:** TypeScript 5.7, Node.js 20+, Vitest 3, Zod 3.24, MCP SDK 1.30.x, Cloudflare Workers, DOM Testing Library or an equivalent lightweight DOM harness, axe-core for automated accessibility checks, and Playwright for local visual/responsive tests. Do not add a UI framework unless Task 3 proves the framework-light approach insufficient.

**Baseline reviewed:** commit `262f999`; `src/presentation/chart-app.ts`; `src/server/create-server.ts`; `src/tools/profile.ts`; `src/tools/liuyao.ts`; `src/tools/ziwei-chart.ts`; `src/presentation/ziwei-view-model.ts`; `test/mcp-tool-schema.test.ts`; `docs/architecture/adr-ziwei-chatgpt-ui.md`; and `docs/research/embedded-chart-ui-plan.md`.

## Why the current implementation needs improvement

1. `chart-app.ts` combines HTML, CSS, bridge logic, data interpretation, and three renderers in one minified template literal. It is difficult to review, test, localize, or safely extend.
2. The browser code accepts arbitrary objects and reads calculator-specific `rawProfile` fields without a versioned runtime contract. Invalid or mismatched results can render a plausible partial chart.
3. Tử Vi can receive either `rawProfile` or `viewModel`; Bát Tự and Lục Hào receive different loose shapes. The component guesses the system from the payload instead of validating an explicit discriminant.
4. The first UI omits important data promised by the product plan, including the time/boundary audit, complete Tử Vi palace details, Bát Tự nạp âm/đại vận, and explicit unavailable-state disclosures for advanced Lục Hào fields.
5. MCP tests only search generated HTML strings and metadata. They do not execute the component, test hostile labels, verify DOM semantics, exercise narrow layouts, or prove that the target ChatGPT client accepts the Apps SDK metadata.
6. The implementation used OpenAI-specific field names while the official documentation was unreachable. Transport tests prove that the MCP SDK serializes the fields, not that ChatGPT supports or renders them.

## Definition of done

- Current official OpenAI Apps SDK documentation is recorded with exact field names, MIME type, resource URI rules, bridge lifecycle, CSP schema, and fallback behavior.
- A versioned Zod union is the only component input; malformed, unknown-version, and cross-system payloads fail closed.
- All three renderers display complete supported facts without inference and have an explicit plain-text path.
- Component code is split into testable contracts, presenters, renderers, styles, host adapter, and resource bundling.
- No chart, birth detail, question, or component state is persisted or sent off-origin.
- Keyboard, screen-reader, 320-pixel width, 200% zoom, dark mode, reduced motion, and hostile-input tests pass.
- Existing SVG/text clients remain backward compatible.
- The deployed component passes a recorded private-beta test in actual ChatGPT for all three systems and for a client that does not render components.

## Non-goals

- Do not change chart-calculation algorithms or introduce new interpretive facts.
- Do not calculate, cast, reroll, or correct inputs in the browser.
- Do not add accounts, saved charts, analytics, local storage, cookies, or cross-chat state.
- Do not add editing forms, predictive scores, relationship ratings, or professional advice.
- Do not remove `export_ziwei_chart`, `export_chart_widget`, structured text, or SVG fallback paths.
- Do not treat an MCP Inspector or unit-test pass as proof of ChatGPT compatibility.

---

### Task 1: Verify and freeze the current Apps SDK contract

**Files:**
- Modify: `docs/architecture/adr-ziwei-chatgpt-ui.md`
- Create: `docs/research/apps-sdk-compatibility-2026-08-29.md`
- Modify: `package.json`
- Modify: `package-lock.json`

- [ ] **Step 1: Read primary sources**

Read the current official OpenAI MCP server, custom UX, and Apps SDK reference pages. Record the exact supported values for the output-template metadata, resource URI, component MIME type, CSP and domain metadata, `structuredContent`, bridge globals/events, widget state, and display-mode APIs. Record URLs and access date. Do not use remembered API names or third-party posts as normative evidence.

- [ ] **Step 2: Compare documentation with the installed SDK**

```bash
npm ls @modelcontextprotocol/sdk
rg -n "registerResource|registerTool|structuredContent|_meta" node_modules/@modelcontextprotocol/sdk/dist -g '*.d.ts'
```

Expected: a written compatibility table distinguishes MCP SDK type support from ChatGPT host support.

- [ ] **Step 3: Write a minimal compatibility test**

Create a disposable one-tool/one-resource fixture and connect it to the target private-beta client. Verify initial output, rerender lifecycle, CSP enforcement, mobile width, reload, and non-component fallback.

- [ ] **Step 4: Pin the SDK**

Replace the broad SDK range with the exact version verified above. Run `npm install --package-lock-only` only if the resolved lockfile must change.

- [ ] **Step 5: Update the ADR**

The ADR must list verified fields, unsupported assumptions, fallback behavior, and evidence from the actual ChatGPT client. If verification fails, disable the output template and ship only the existing SVG/text fallback.

- [ ] **Step 6: Review the gate**

```bash
rg -n "verified|MIME|outputTemplate|CSP|toolOutput|fallback|private-beta|SDK" docs/architecture/adr-ziwei-chatgpt-ui.md docs/research/apps-sdk-compatibility-2026-08-29.md
```

Expected: every host-specific decision is traceable to official documentation and an actual client test.

### Task 2: Introduce a versioned embedded-chart contract

**Files:**
- Create: `src/presentation/embedded-chart-contract.ts`
- Create: `test/embedded-chart-contract.test.ts`
- Modify: `src/core/contracts.ts`

- [ ] **Step 1: Write failing contract tests**

Cover valid Tử Vi, Bát Tự, and Lục Hào payloads; missing required fields; wrong `system`; unknown `schemaVersion`; duplicate Tử Vi palaces; incorrect Lục Hào order/count; and hostile labels. Require structured validation errors without echoing personal payloads.

```bash
npx vitest run test/embedded-chart-contract.test.ts
```

Expected: FAIL because no versioned component contract exists.

- [ ] **Step 2: Define the discriminated union**

Use `schemaVersion: 1` and `system: "ziwei" | "bazi" | "liuyao"`. Each variant contains display-ready, locale-safe facts, a common subject/time audit, capability flags, and a complete plain-text alternative. Do not expose undocumented calculator internals.

- [ ] **Step 3: Fail closed**

Export one parser that returns either a validated payload or a generic safe error. Never coerce one system into another or render partial results after validation failure.

- [ ] **Step 4: Run focused checks**

```bash
npx vitest run test/embedded-chart-contract.test.ts
npm run build
```

Expected: PASS with no `any` in the public embedded-chart types.

### Task 3: Build deterministic presenters for all three systems

**Files:**
- Create: `src/presentation/bazi-view-model.ts`
- Create: `src/presentation/liuyao-view-model.ts`
- Modify: `src/presentation/ziwei-view-model.ts`
- Create: `src/presentation/embedded-chart-presenter.ts`
- Create: `test/bazi-view-model.test.ts`
- Create: `test/liuyao-view-model.test.ts`
- Modify: `test/ziwei-view-model.test.ts`

- [ ] **Step 1: Add fixture-driven failing tests**

Pin representative results for each system. Assert deterministic ordering, all supported facts, exact unavailable-field disclosures, time/boundary audit, subject label, and a complete plain-text representation.

- [ ] **Step 2: Complete Tử Vi mapping**

Return exactly 12 uniquely positioned palaces with stems/branches, Mệnh/Thân markers, major/minor/adjective stars, brightness, mutagens, Tràng Sinh, decade range, ages, date metadata, Cục, Mệnh chủ, and Thân chủ. Reuse existing strict validation rather than accepting raw palaces in the browser.

- [ ] **Step 3: Add Bát Tự mapping**

Return labeled year/month/day/hour pillars, Nhật chủ, Tuần không, nạp âm, the supported đại vận rows, source/corrected time, timezone, selected time basis, and boundary sensitivity. Do not claim hidden stems or five-element distribution unless the calculator returns them.

- [ ] **Step 4: Add Lục Hào mapping**

Return six lines bottom-to-top, primary/changed hexagrams, changing lines, question/subject, casting method/time audit, and explicit capability flags showing that Na Giáp, Lục Thân, Lục Thú, vượng suy, and tuần không are unavailable.

- [ ] **Step 5: Run presenter tests**

```bash
npx vitest run test/bazi-view-model.test.ts test/liuyao-view-model.test.ts test/ziwei-view-model.test.ts
```

Expected: PASS; presenters never mutate calculator results or invent missing fields.

### Task 4: Replace the monolithic template with a buildable component

**Files:**
- Create: `src/component/index.html`
- Create: `src/component/main.ts`
- Create: `src/component/styles.css`
- Create: `src/component/dom.ts`
- Create: `src/component/renderers/bazi.ts`
- Create: `src/component/renderers/liuyao.ts`
- Create: `src/component/renderers/ziwei.ts`
- Create: `src/component/openai-host.ts`
- Create: `scripts/build-chart-component.mjs`
- Modify: `src/presentation/chart-app.ts`
- Modify: `package.json`
- Modify: `tsconfig.json` only if the browser entry needs a separate config

- [ ] **Step 1: Add a deterministic component build**

Bundle local HTML/CSS/TypeScript into a single resource string. The build must be reproducible and must fail on remote imports/assets. Keep generated artifacts out of hand-edited source.

- [ ] **Step 2: Isolate the host adapter**

Only `openai-host.ts` may access `window.openai` or host events. It validates every new tool output before notifying renderers and handles absent/late host globals without throwing.

- [ ] **Step 3: Implement safe DOM helpers**

Use `textContent`, typed element factories, and explicit attributes. Ban raw result interpolation into `innerHTML`, dynamic code evaluation, inline event attributes, and arbitrary URL assignment.

- [ ] **Step 4: Implement renderer dispatch**

Dispatch only on the validated discriminant. Unknown schema versions render a generic error plus the available text fallback; they do not guess from `viewModel` or object shape.

- [ ] **Step 5: Keep `chart-app.ts` small**

It should export the verified URI/MIME constants and the bundled resource content. It must no longer contain business mapping logic or a minified multi-system renderer.

- [ ] **Step 6: Run build checks**

```bash
npm run build:component
npm run build
git diff --check
```

Expected: deterministic bundle, no remote dependency, and no calculator-specific `rawProfile` access in browser code.

### Task 5: Deliver complete, accessible, responsive chart views

**Files:**
- Modify: `src/component/renderers/ziwei.ts`
- Modify: `src/component/renderers/bazi.ts`
- Modify: `src/component/renderers/liuyao.ts`
- Modify: `src/component/styles.css`
- Create: `test/component-rendering.test.ts`
- Create: `test/component-accessibility.test.ts`

- [ ] **Step 1: Write failing DOM tests**

Require all 12 Tử Vi palaces, four Bát Tự pillars and supported đại vận rows, and six bottom-to-top Lục Hào lines. Assert long Vietnamese labels, empty/unavailable states, hostile subject names, and unknown versions.

- [ ] **Step 2: Build semantic views**

Use native headings, lists, tables, sections, and buttons. Include a shared audit strip and tabs for overview/chart/data where tabs materially reduce overload. The useful first view must not depend on interaction.

- [ ] **Step 3: Add accessible interaction**

Palace/detail controls and tabs must have programmatic names, selected/expanded state, logical focus behavior, visible focus, and no color-only meaning. Each hào has textual polarity/changing status.

- [ ] **Step 4: Add responsive modes**

Use the traditional Tử Vi grid at sufficient width and an ordered palace list at narrow width. Keep Bát Tự pillar order explicitly labeled. Preserve Lục Hào bottom-to-top semantics at every width. Support dark mode, 200% zoom, and reduced motion.

- [ ] **Step 5: Run accessibility checks**

```bash
npx vitest run test/component-rendering.test.ts test/component-accessibility.test.ts
```

Expected: no automated serious/critical accessibility violations, plus passing keyboard assertions.

### Task 6: Move display payload construction to tool boundaries

**Files:**
- Modify: `src/tools/profile.ts`
- Modify: `src/tools/liuyao.ts`
- Modify: `src/tools/ziwei-chart.ts`
- Modify: `src/server/create-server.ts`
- Modify: `test/profile.test.ts`
- Modify: `test/liuyao-calculator.test.ts`
- Modify: `test/ziwei-chart.test.ts`
- Modify: `test/mcp-tool-schema.test.ts`

- [ ] **Step 1: Add failing tool-result tests**

Require every component-enabled success result to contain a validated `embeddedChart` contract. Error results and unrelated tools must not advertise a renderable chart payload.

- [ ] **Step 2: Present on the server**

Convert calculator output to the embedded contract before returning it. Retain existing model-visible content and SVG/plain text. Do not make the browser reinterpret `rawProfile`.

- [ ] **Step 3: Centralize Apps SDK registration**

Extract resource metadata and reusable component tool metadata from `create-server.ts`. Use the verified constants from Task 1. Attach the output template only to tools whose successful result always satisfies the component contract.

- [ ] **Step 4: Preserve failure behavior**

Confirmation, timezone, invalid-profile, and malformed-cast errors must remain ordinary tool errors and must never open a misleading empty chart.

- [ ] **Step 5: Run transport and tool tests**

```bash
npx vitest run test/profile.test.ts test/liuyao-calculator.test.ts test/ziwei-chart.test.ts test/mcp-tool-schema.test.ts test/http.test.ts
```

Expected: exact resource metadata, validated payloads, unchanged error semantics, and working fallbacks.

### Task 7: Add browser visual and security regression coverage

**Files:**
- Create: `test/browser/chart-component.spec.ts`
- Create: `test/fixtures/component/bazi.json`
- Create: `test/fixtures/component/liuyao.json`
- Create: `test/fixtures/component/ziwei.json`
- Create: `playwright.config.ts`
- Modify: `package.json`
- Modify: `package-lock.json`

- [ ] **Step 1: Add fixture-host mode**

Serve the production component with a test-only host adapter injecting validated fixtures. Do not put fixture or debug behavior in the production bundle.

- [ ] **Step 2: Add browser assertions**

Test 320, 768, and 1280 CSS-pixel widths; light/dark mode; 200% zoom; reduced motion; keyboard navigation; late tool-output delivery; malformed output; and long/hostile labels.

- [ ] **Step 3: Add security assertions**

Fail on network requests, popups, console errors, raw HTML execution, local/session storage writes, IndexedDB, cookies, and remote resource URLs.

- [ ] **Step 4: Capture reviewed screenshots**

Capture one desktop and one narrow screenshot for each system using fictional regression data. Review text clipping, reading order, contrast, and whether all chart facts remain reachable.

- [ ] **Step 5: Run browser tests**

```bash
npm run test:component
```

Expected: six approved screenshots and zero unexpected network/storage activity.

### Task 8: Complete end-to-end and private-beta acceptance

**Files:**
- Modify: `test/e2e-three-systems.test.ts`
- Modify: `docs/test-plan-three-systems.md`
- Modify: `docs/private-beta-implementation-status.md`
- Modify: `docs/connect-chatgpt.md`
- Modify: `docs/app-directory-submission.md`

- [ ] **Step 1: Extend automated MCP journeys**

For each system, test input confirmation, tool calculation, versioned component payload, resource retrieval, and text/SVG fallback. Add malformed/stale payload and cross-system mismatch cases.

- [ ] **Step 2: Deploy a preview**

Record the commit and Cloudflare preview version. Verify `/health`, `/mcp`, resource listing/read, and every component-enabled tool without logging request bodies.

- [ ] **Step 3: Test actual ChatGPT conversations**

Use fictional data in fresh chats. Verify Tử Vi, Bát Tự, randomized Lục Hào, manual Lục Hào, narrow layout, keyboard/screen reader, dark mode, tool error, client refresh, and a non-component fallback path.

- [ ] **Step 4: Verify isolation and privacy**

Test two subjects and two fresh conversations. Confirm no stale chart, selected palace, question, or birth detail crosses tool calls or conversations; confirm platform logs do not contain request bodies.

- [ ] **Step 5: Update release evidence**

Record official-doc access date, SDK version, preview version, test transcript, screenshots, accessibility review, reviewer account, and known limitations. Keep platform IDs and personal data out of public docs.

- [ ] **Step 6: Run the final release gate**

```bash
npm ci
npm run check
npm run test:component
git diff --check
git status --short
```

Expected: all checks pass, the worktree is clean after commit, and actual ChatGPT acceptance evidence is complete before App Directory submission.

## Rollback strategy

If the verified Apps SDK contract differs, the component fails private-beta rendering, or any accessibility/security gate remains open:

1. remove `openai/outputTemplate` from chart-producing tools;
2. keep the component source and tests behind the compatibility gate;
3. continue returning existing structured content, SVG, and plain text;
4. do not change calculator output or user confirmation behavior;
5. document the failed client/version and reopen Task 1 before retrying.

## Recommended execution order

Tasks 1 and 2 are blocking. Then execute Tasks 3 and 4, followed by Task 5. Task 6 must wait for the display contract and bundled component. Tasks 7 and 8 are release gates and may not be skipped. Commit after each task with focused messages so any integration-specific change can be reverted without rolling back calculator or fallback improvements.

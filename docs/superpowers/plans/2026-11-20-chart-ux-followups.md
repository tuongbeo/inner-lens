# Chart UX follow-ups Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close the deferred minors from both whole-branch reviews, name the skills in the server instructions, and add the birth-detail confirmation choices (spec item D) without changing any published output schema.

**Architecture:** Small, independent edits on the existing Worker and widget. Confirmation choices are appended to the already-declared `confirmationSummary` text as a numbered list, so no output schema changes.

**Tech Stack:** TypeScript, vitest, jsdom, Playwright (`PLAYWRIGHT_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium` in this sandbox), `lunar-typescript`.

**Specs:** `docs/superpowers/specs/2026-11-20-chatgpt-chart-ux-fixes-design.md` (sections 5C, 5D incl. 6a/6b) and `docs/superpowers/specs/2026-11-20-chart-ui-responsive-design.md`. Deferred minors are the `Final: minor (deferred)` and `Final: Ruling` lines of the previous run, repeated per task below.

## Global Constraints

- No published tool output schema changes: `conformance/mcp/expected-tools.json` and the pinned hashes in `test/plugin/conversation-policy.test.ts` stay untouched. (A new key in a result makes validating clients reject it; the official SDK client test in `test/mcp-output-contract.test.ts` must stay green.)
- `canonicalResult` is never altered.
- Any change under `src/ui/` is followed by `npm run generate:chart-app` and the regenerated bundle is committed with the task. Skills are regenerated with `npm run generate:skills`, never hand-edited.
- Widget rules from the earlier plan still hold: minimum 12px text, no horizontal scroll at 360px and above, no state conveyed by color alone.
- Description budgets stay satisfied: `toolGuidance(system)` and `profileToolGuidance` under 500 characters, `conversationPolicy` under 1200, generated `SKILL.md` under 8,500.
- Not in scope: the `_meta` probe (declined by the owner), the structured `pendingChoices` field (needs an output-schema change the owner has not approved), Liuyao top-level de-duplication (`lines` is a required field of its published schema), plugin republish and version bump (release step).
- Definition of done: `npm run check` is green.

## Review Focus

- A confirmation with no ambiguity must read exactly as before except for nothing new: no extra question appears when civil and apparent-solar time agree and the year has no matching leap month.
- A lunar birth in a year whose leap month equals the stated month lists the two options; a lunar birth in any other year never mentions leap months.
- A Ziwei widget whose media query flips repeatedly while detached from the document never repaints a detached tree.
- Selecting a palace never closes an open "Xem cả 12 cung" entry.

---

### Task 1: Server instructions and skill wording (Phase 1 minors)

**Files:**
- Modify: `src/policies/conversation-policy.ts` (`INTERPRETATION_RULE`), `scripts/generate-plugin-skills.ts` (step 1 lead-in and step 2 sentence), `src/tools/profile.ts` (`withoutCanonicalDuplicates` typing), `src/presentation/ziwei-view-model.ts` (stale comment)
- Regenerate: `skills/*/SKILL.md`
- Test: `test/plugin/conversation-policy.test.ts`, `test/plugin/skills.test.ts`

**Interfaces:**
- Produces: `SERVER_INSTRUCTIONS` contains the three skill names `interpret-ziwei`, `interpret-bazi`, `interpret-liuyao` and the phrase `list the installed skills`. In each generated `SKILL.md` the reuse rule is the first sentence of step 1 (`Skip steps 1 and 2 when the exact canonicalResult ... is already in this conversation`) and step 2 no longer repeats it. `withoutCanonicalDuplicates<T extends object>(result: T): Omit<T, (typeof CANONICAL_DUPLICATE_FIELDS)[number]>`.

- [ ] **Step 1: Write failing tests**: in `test/plugin/conversation-policy.test.ts` assert `SERVER_INSTRUCTIONS` contains each of the three skill names and `list the installed skills`, and that `conversationPolicy.length` is still under 1200; in `test/plugin/skills.test.ts` replace the step-2 reuse test with one asserting step 1 of each of the three skills starts with the skip sentence and step 2 does not contain `already in this conversation`.
- [ ] **Step 2: Run** `npx vitest run test/plugin/conversation-policy.test.ts test/plugin/skills.test.ts`. Expected: new assertions FAIL.
- [ ] **Step 3: Implement** the instruction line in `INTERPRETATION_RULE`, move the reuse sentence in `scripts/generate-plugin-skills.ts` to the front of step 1 (system-aware: Liuyao says same question and cast), retype `withoutCanonicalDuplicates`, replace the comment "verified by sampling 1,440 charts" with a pointer to the sweep test; run `npm run generate:skills`.
- [ ] **Step 4: Run** the step-2 command plus `npm run check:skills`, `npm run check:plugin`, `npm run check:compatibility`, `npx tsc -p tsconfig.json --noEmit`. Expected: PASS, clean.
- [ ] **Step 5: Commit** `chore(policy): name the skills in server instructions and put the reuse rule first`.

---

### Task 2: SVG badge rule and legacy export guard (Phase 1 declined items)

**Files:**
- Modify: `src/presentation/ziwei-svg.ts`, `src/tools/chart-widget.ts` (or the code path that reads `majorStars`)
- Test: `test/ziwei-svg.test.ts`, `test/chart-widget.test.ts`

**Interfaces:**
- Produces: the SVG prints a `MỆNH` marker only when the palace name is not `Mệnh`, and `THÂN` only when the name is not `Thân`; `exportChartWidget` given a Ziwei view model whose palace lacks `majorStars`, `minorStars` or `adjectiveStars` does not throw and treats the missing list as empty.

- [ ] **Step 1: Write failing tests**: SVG of the canonical fixture has no `MỆNH` marker inside the group of the palace named Mệnh but still shows `THÂN` for the body palace; a clone with one palace's `majorStars` deleted passes through `exportChartWidget` without throwing and returns `svg` containing 12 palace groups. Update the existing svg assertion that expects `MỆNH` anywhere accordingly (it must expect `THÂN` only unless a different palace is the soul palace).
- [ ] **Step 2: Run** `npx vitest run test/ziwei-svg.test.ts test/chart-widget.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the marker rule in `palaceGroup` and the guard (normalize each star list with `Array.isArray(x) ? x : []`).
- [ ] **Step 4: Run** the same command plus `npx vitest run test/ziwei-chart.test.ts test/e2e-three-systems.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit** `fix(ziwei): consistent Mệnh/Thân markers in the svg and tolerate legacy palaces in export`.

---

### Task 3: Ziwei widget behavior (Phase 2 minors M2, M3, M4, M5, M6, M8, M9)

**Files:**
- Modify: `src/ui/ziwei.ts`, `src/ui/liuyao.ts` (heading level), `src/ui/styles.css`
- Test: `test/ui/ziwei.test.ts`, `test/ui/liuyao.test.ts`, `e2e/chart-app.spec.ts`

**Interfaces:**
- Produces in `renderZiwei(doc, vm, options)`: (a) the `matchMedia` change handler removes itself when the widget is no longer connected (`outer.isConnected === false` after having been connected once is not required; a detached handler call removes the listener and does not repaint); (b) repainting preserves whether `details.all-palaces` and each `details.palace-entry` is open, and keeps focus on the selected cell when focus was inside the widget; (c) `focus({ preventScroll: true })`; (d) the visible `.rel-tag` is `aria-hidden="true"` (the screen-reader text stays in the `sr-only` span); (e) the cluster heading is an `h2`; (f) with no `matchMedia` the layout is compact when `doc.defaultView.innerWidth` is below 720. In `renderLiuyao` the `Hào động biến thành` heading is an `h2`.

- [ ] **Step 1: Write failing tests** in `test/ui/ziwei.test.ts`: (1) a fake `matchMedia` on a JSDOM window records add/remove listener calls; after detaching the rendered node and firing `change`, `removeEventListener` was called and the detached tree is unchanged; (2) open `details.all-palaces` and one entry, click another cell in compact mode, both are still open; (3) clicking a cell keeps `doc.activeElement` on that cell; (4) `.rel-tag` has `aria-hidden="true"`; (5) the exact sequence soul → opposite → soul leaves one `sel`, one `opp`, two `tri` after every step; (6) compact layout is chosen when `matchMedia` is absent and `innerWidth` is 390; the cluster heading tag name is `H2`. In `test/ui/liuyao.test.ts` the moving-lines heading tag name is `H2`. In `e2e/chart-app.spec.ts` add a case loading the Ziwei payload without `dates.lunarVi` and with one palace lacking `majorStars` at 390px: the widget renders, no `undefined` text, no page overflow. Update existing selectors that used `h3` (`.tam-phuong h3`, `.moving-lines h3`) in unit and e2e tests.
- [ ] **Step 2: Run** `npx vitest run test/ui/ziwei.test.ts test/ui/liuyao.test.ts`. Expected: new tests FAIL.
- [ ] **Step 3: Implement** the six behaviors; heading CSS adjusted so the visual size stays as before.
- [ ] **Step 4: Run** `npm run generate:chart-app`, `npx vitest run test/ui test/chart-app.test.ts`, and the e2e command `env PLAYWRIGHT_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium npx playwright test --project=chart-app --trace off --reporter=line`. Expected: PASS.
- [ ] **Step 5: Commit** `fix(ui): widget listener lifetime, preserved open state, focus and heading order`.

---

### Task 4: Bazi polish and dead code (Phase 2 minors M7, M10, M11)

**Files:**
- Modify: `src/ui/bazi.ts`, `src/ui/styles.css`, `src/ui/dom.ts`
- Test: `test/ui/bazi.test.ts`, `test/ui/dom.test.ts`

**Interfaces:**
- Produces: the current Đại Vận step carries `aria-current="step"` and a 2px border; the Nhật Chủ chip value is bold like the other chip values. Removed because nothing references them: CSS rules `.table-scroll`, `.head`, `.brand`, `.badge`, `.facts`, `.fact-label`, `.changed-hex`, `.element-bars`, `.element-chip .element-bar`, `.shi-marker`, `.ying-marker`, `.dong-marker`, `.casting-*`; the function `labelRegionByCaption` in `src/ui/dom.ts` and its test; stale comments that describe the old layouts.

- [ ] **Step 1: Write failing tests**: the current step has `aria-current="step"` and no other step does; `.chip-value` in the Nhật Chủ chip is rendered inside a `b` or has class `chip-value` styled bold (assert the element is a `b`); `test/ui/dom.test.ts` no longer imports `labelRegionByCaption`. Before deleting, run `grep -rn "<name>" src test e2e` for each name above and delete only names with no reference.
- [ ] **Step 2: Run** `npx vitest run test/ui/bazi.test.ts`. Expected: the two new tests FAIL.
- [ ] **Step 3: Implement** the attribute, the bold chip and the deletions.
- [ ] **Step 4: Run** `npm run generate:chart-app`, `npx tsc -p tsconfig.ui.json --noEmit`, `npx vitest run test/ui test/chart-app.test.ts` and the e2e command. Expected: PASS.
- [ ] **Step 5: Commit** `chore(ui): current-step semantics, bold chip and dead code removal`.

---

### Task 5: Birth-detail confirmation choices (spec item D)

**Files:**
- Modify: `src/tools/confirm-birth-details.ts`, `src/tools/confirm-casting-details.ts`, `src/policies/conversation-policy.ts` (`BIRTH_CLARIFICATION_RULE`, `TIME_BASIS_AND_BOUNDARIES_RULE`, `LIUYAO_CLARIFICATION_RULE`), `scripts/generate-plugin-skills.ts` (confirmation step)
- Regenerate: `skills/*/SKILL.md`
- Test: `test/confirm-birth-details.test.ts`, `test/confirm-casting-details.test.ts`, `test/plugin/conversation-policy.test.ts`, `test/plugin/skills.test.ts`

**Interfaces:**
- Produces: `confirmationSummary` keeps its current lines and its closing question when no choice is open. When a choice is open it adds a block `Lựa chọn cần bạn xác nhận:` with numbered options, in this order, each only when its condition holds: (1) `Giờ mặt trời thực` vs `Giờ dân sự` with both times, when apparent-solar differs from civil in date or two-hour branch (replaces the existing warning sentence, same facts); (2) `Tháng nhuận`: `Không nhuận` vs `Nhuận`, only when `calendar` is `lunar` and the lunar year of the date has a leap month equal to the stated lunar month (use `LunarYear.fromYear(year).getLeapMonth()` from `lunar-typescript`); (3) `Ranh giới giờ Tý`: `Tính 23:00–23:59 vào ngày dân sự` vs `Tính vào ngày hôm sau`, with both dates, only when the corrected hour is 23 (`buildBoundarySensitivity(...).changedFields` contains `zi-day-convention`). `confirm_casting_details` gets option (1) only. No output schema changes. `BIRTH_CLARIFICATION_RULE` and the skills' confirmation step now say: keep the whole summary, present each numbered choice with ChatGPT's own input components when the surface offers them (`radio-group` for two or three options, `date-picker` when a numeric date is ambiguous, a switch for leap month, a text input for birthplace) and as the numbered list otherwise; never pick an option for the user; ask everything in one turn; the `confirmationToken` rule is unchanged.

- [ ] **Step 1: Write failing tests**: (a) a civil-time birth whose apparent-solar correction does not move the date or hour branch has a summary containing neither `Lựa chọn cần bạn xác nhận` nor `Tháng nhuận` nor `Ranh giới giờ Tý` (compare against a snapshot of the lines produced today); (b) a case where apparent-solar crosses the hour branch lists option 1 with both times; (c) `calendar: "lunar"` for a year with a leap month and the matching month (find one with `LunarYear.fromYear(y).getLeapMonth()`, for example year 2023 month 2) lists `Tháng nhuận`, and the same month in a year without a leap month does not; (d) a birth at `23:40` civil with apparent-solar off lists `Ranh giới giờ Tý` with two dates; (e) `confirm_casting_details` lists option 1 only when the times differ in date or hour branch; (f) the confirmation tools' result still validates through the official SDK client (`test/mcp-output-contract.test.ts` extended with a `confirm_birth_details` call); (g) policy and skill text contain `radio-group`, `date-picker`, `never pick an option for the user` and `one turn`.
- [ ] **Step 2: Run** `npx vitest run test/confirm-birth-details.test.ts test/confirm-casting-details.test.ts test/mcp-output-contract.test.ts test/plugin`. Expected: new tests FAIL.
- [ ] **Step 3: Implement** the numbered block (a small helper `numberedChoices(title, options[])` shared by both tools in `src/tools/` is acceptable) and the policy and skill wording; regenerate skills.
- [ ] **Step 4: Run** the step-2 command plus `npm run check:skills`, `npm run check:plugin`, `npm run check:compatibility`, `npx vitest run test/tools test/resubmit-confirmation.test.ts`. Expected: PASS. If a conformance hash or `expected-tools.json` check fails, stop and report instead of editing it.
- [ ] **Step 5: Commit** `feat(confirm): numbered confirmation choices and input-component guidance`.

---

### Task 6: Final verification

- [ ] **Step 1: Run** `npm run check`. Expected: exit code 0.
- [ ] **Step 2: Push** and confirm CI on the draft PR is green.
- [ ] **Step 3: Request one whole-branch review** of Tasks 1-5 and fix what it confirms with RED→GREEN tests.
- [ ] **Step 4: Report** what remains for the owner: the manual ChatGPT acceptance list, the plugin republish, the output-schema decision for structured `pendingChoices`, and the `_meta` probe if wanted later.

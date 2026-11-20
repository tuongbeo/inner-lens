# ChatGPT chart UX fixes (A, C, B-a) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the Ziwei widget display bugs, make the server tell the model exactly what to do after a calculation, and remove duplicated top-level fields from the profile result.

**Architecture:** Three independent slices on the existing TypeScript Worker. A edits the presentation layer (`ziwei-view-model.ts`, `src/ui/ziwei.ts`, `ziwei-svg.ts`) and regenerates the bundled widget. C adds a `nextStep` field to the already-published `interpretationPolicy` result object, names the skill in per-system tool guidance, and extends the skill generator. B-a drops optional top-level fields that duplicate `canonicalResult` without touching the declared output schema.

**Tech Stack:** TypeScript, vitest, jsdom, zod, esbuild (chart bundle), `@modelcontextprotocol/sdk` 1.30.0.

**Spec:** `docs/superpowers/specs/2026-11-20-chatgpt-chart-ux-fixes-design.md` (sections 5A, 5B B-a and 5B.3, 5C first two bullets). Out of scope: B-b (`_meta` move, no probe), D (confirmation UX), iOS testing, release/version bump.

## Global Constraints

- `canonicalResult` is never altered or reordered; it stays bit-for-bit what `InsightService.getProfile` returned.
- The declared output schema of `generate_personal_profile` does not change; only optional fields may disappear from the result. `conformance/mcp/expected-tools.json` is not edited unless a check proves it stale.
- Worker stays stateless; no persistence, no new dependency.
- Exact UI copy: `Vô chính diệu` (no major star), `Không có sao` (major, minor and adjective lists all empty). The string `Không có dữ liệu sao` must no longer exist anywhere in `src`.
- Star translations (must match `src/calculators/ziwei/static-tables.ts`): `龙德`→`Long Đức`, `大耗`→`Đại Hao`, `劫杀`→`Kiếp Sát`, `截空`→`Triệt Không`.
- Payload budgets after B-a (JSON.stringify of `structuredContent`): Ziwei under 68 KiB (was 78.2 KB), Bazi under 27 KiB (was 27.7 KB).
- Description budgets in `test/plugin/conversation-policy.test.ts` stay satisfied: `toolGuidance(system)` and `profileToolGuidance` under 500 characters, `conversationPolicy` under 1200.
- Generated files are regenerated, never hand-edited: `src/presentation/generated/chart-app-html.ts` (`npm run generate:chart-app`) and `skills/*/SKILL.md` (`npm run generate:skills`).
- Definition of done for code: `npm run check` is green (it includes `npm run build`).

## Review Focus

- `export_ziwei_chart` called with `rawProfile` set to the whole top-level `structuredContent` (the pattern in `test/e2e-three-systems.test.ts`) must still render 12 palaces after B-a.
- A palace whose major, minor and adjective lists are all empty shows `Không có sao`, not `Vô chính diệu`.
- A palace that is both Mệnh and Thân shows only the badge `Thân`.
- A legacy view model whose palace lacks `majorStars` (or has it undefined) renders without throwing and without claiming `Vô chính diệu`.
- Liuyao results also carry `interpretationPolicy`; the new `nextStep` must validate against the Liuyao output schema and name `cast_liuyao`/`calculate_liuyao_chart`, never `generate_personal_profile`.

---

### Task 1: Translate the four missing Ziwei stars (A.1, A.2)

**Files:**
- Modify: `src/presentation/ziwei-view-model.ts` (the `starTranslations` object)
- Test: `test/ziwei-view-model.test.ts`

**Interfaces:**
- Consumes: `ZiweiCalculator.calculate({ system: "ziwei", birth })` and `createZiweiViewModel(raw)` as already used at the top of that test file.
- Produces: nothing new; four entries added to `starTranslations`.

- [ ] **Step 1: Write the failing test** `it("translates every star name for a sweep of charts")` in `test/ziwei-view-model.test.ts`. Loop birth dates `1991-09-01`, `1985-03-15`, `2000-12-20`, `1978-07-07` × gender `M`,`F` × hours `0..22` step 2 (`HH:30`, timezone `Asia/Ho_Chi_Minh`), build the view model for each, and for every star in `majorStars`, `minorStars` and `adjectiveStars` assert `star.name.isTranslated === true` and `/[㐀-鿿]/.test(star.name.translated) === false`. Add a second assertion in the same test: collecting the `source` of every star across the sweep, `龙德`, `大耗`, `劫杀`, `截空` are present and map to `Long Đức`, `Đại Hao`, `Kiếp Sát`, `Triệt Không`.
- [ ] **Step 2: Run** `npx vitest run test/ziwei-view-model.test.ts -t "translates every star name"`. Expected: FAIL listing `龙德`, `大耗`, `劫杀`, `截空`.
- [ ] **Step 3: Add the four entries** to `starTranslations` in `src/presentation/ziwei-view-model.ts` next to the other adjective stars, with the values from Global Constraints.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `fix(ziwei): translate Long Đức, Đại Hao, Kiếp Sát and Triệt Không in the chart view`.

---

### Task 2: Palace empty states and duplicate badges (A.3, A.4, A.5)

**Files:**
- Modify: `src/ui/ziwei.ts` (`palaceCard`), `src/presentation/ziwei-svg.ts` (`palaceGroup`), `src/presentation/ziwei-view-model.ts` (the `palaceText` block that builds `plainText`)
- Regenerate: `src/presentation/generated/chart-app-html.ts`
- Test: `test/ui/ziwei.test.ts`, `test/ziwei-svg.test.ts`, `test/ziwei-view-model.test.ts`

**Interfaces:**
- Consumes: `canonicalViewModel()` and `render(vm)` helpers already in `test/ui/ziwei.test.ts`; `ZiweiDisplayPalace` from the view model.
- Produces: no new exports. Behavior: in `palaceCard`, a palace with `majorStars` empty gets a first line `Vô chính diệu` (class `no-major`) above its minor stars; a palace with all of `majorStars`, `minorStars`, `adjectiveStars` empty shows only `Không có sao`; the `.changing` badge list contains `Mệnh` or `Thân` only when it differs from `displayText(p.name)`, and the element is omitted when the list is empty. Same rules in the SVG (first star line `Vô chính diệu`, visible star slice reduced to 4 in that case; `Không có sao` line when all lists empty) and in `plainText` (`Không có sao` when all empty, `Vô chính diệu; ` prefix before the star list when no major star).

- [ ] **Step 1: Write failing tests**
  - `test/ui/ziwei.test.ts`: `it("labels a palace without major stars as Vô chính diệu")` — clone the canonical vm, set one palace's `majorStars = []` while keeping minor stars, render, assert that card's `.stars` text starts with `Vô chính diệu` and the whole root text does not contain `Không có dữ liệu sao`.
  - `it("shows Không có sao only when every star list is empty")` — clone, empty all three lists of one palace, assert its `.stars` text is exactly `Không có sao` and does not contain `Vô chính diệu`.
  - `it("does not repeat Mệnh and shows Thân once for a combined palace")` — clone, find the soul palace, set `isBodyPalace = true`, assert its `.changing` text is exactly `Thân`; and for the unmodified chart the soul palace card has no `.changing` element when it is not the body palace.
  - `it("renders a legacy palace without majorStars without throwing")` — delete `majorStars` on one palace of a clone, assert `render` does not throw and that card does not contain `Vô chính diệu`.
  - `test/ziwei-svg.test.ts`: `it("marks a palace without major stars in the svg")` — view model clone with one palace's `majorStars = []`, assert that palace's `<g id="ziwei-palace-N">` contains `Vô chính diệu`.
  - `test/ziwei-view-model.test.ts`: `it("words empty palaces in plainText")` — build a view model from a raw display clone where one palace has `majorStars: []` and another has all three lists empty; assert the first palace's line contains `Vô chính diệu;` and the second contains `: Không có sao —`; assert no line contains `Không có sao hiển thị`.
- [ ] **Step 2: Run** `npx vitest run test/ui/ziwei.test.ts test/ziwei-svg.test.ts test/ziwei-view-model.test.ts`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement** the behavior in `palaceCard` (add a local `badgeLabels(p): string[]`), `palaceGroup`, and the `palaceText` mapping. The UI treats a non-array `majorStars` as "unknown": it neither shows `Vô chính diệu` nor throws.
- [ ] **Step 4: Regenerate the bundle** with `npm run generate:chart-app`, then run `npm run check:chart-app` (expected: no diff reported) and `npm run typecheck:ui` (expected: no errors).
- [ ] **Step 5: Run** the three test files again plus `npx vitest run test/chart-app.test.ts`. Expected: PASS.
- [ ] **Step 6: Commit** `fix(ziwei): clearer empty-palace labels and no duplicate Mệnh/Thân badge` (include the regenerated `chart-app-html.ts`).

---

### Task 3: Drop duplicated top-level fields from the profile result (B-a)

**Files:**
- Modify: `src/tools/profile.ts` (building `enrichedResult` in `generateProfile`)
- Test: `test/profile.test.ts`, `test/e2e-three-systems.test.ts`

**Interfaces:**
- Consumes: `generateProfile(service, input)` and the `result` returned by `service.getProfile`.
- Produces: `export const CANONICAL_DUPLICATE_FIELDS = ["palaces", "pillars", "lifePalaceId", "bodyPalaceId", "dayMasterId", "relationFacts", "luckPillars"] as const` in `src/tools/profile.ts`. `enrichedResult` is built from `result` with exactly those keys removed; `canonicalResult` still holds the full unmodified `result`.

- [ ] **Step 1: Write failing tests** in `test/profile.test.ts` (reuse its existing helper for calling `generateProfile` with a valid token):
  - `it("does not repeat canonical fields at the top level")` for `ziwei` and `bazi`: assert `structuredContent` has none of the `CANONICAL_DUPLICATE_FIELDS` keys, still has `system`, `schemaVersion`, `schoolProfileId`, `assumptions`, `provenance`, `display`, `canonicalResult`, `interpretationPolicy`, `inputConfidence`, and that `canonicalResult.palaces` (ziwei) / `canonicalResult.pillars` (bazi) are present.
  - `it("leaves canonicalResult identical to the calculator output")`: `expect(structuredContent.canonicalResult).toEqual(await new ZiweiCalculator().calculate(sameInput))` (and the Bazi calculator for bazi).
  - `it("keeps the model-visible profile payload within budget")`: `Buffer.byteLength(JSON.stringify(structuredContent))` under `68 * 1024` for ziwei and `27 * 1024` for bazi.
  - `it("still feeds export_ziwei_chart from the whole structured result")`: call `exportZiweiChart({ rawProfile: structuredContent })`, expect no `isError` and `structuredContent.viewModel.palaces` length 12.
  - In `test/e2e-three-systems.test.ts` change `expect(profile.palaces).toHaveLength(12)` (line ~106) to `expect(profile.canonicalResult.palaces).toHaveLength(12)`.
- [ ] **Step 2: Run** `npx vitest run test/profile.test.ts test/e2e-three-systems.test.ts`. Expected: FAIL (fields still present, payload over budget).
- [ ] **Step 3: Implement** `CANONICAL_DUPLICATE_FIELDS` and the key removal in `generateProfile`; leave `createBaziViewModel(result)`, `createZiweiViewModel(result)` and `canonicalResult = result` using the full `result`. No change to `profileOutputSchema`.
- [ ] **Step 4: Run** the same command plus `npx vitest run test/mcp-tool-schema.test.ts test/http.test.ts test/plugin/mcp-conformance.test.ts`. Expected: PASS. If a conformance or schema test reports `expected-tools.json` stale, stop and report instead of editing it.
- [ ] **Step 5: Commit** `perf(profile): stop repeating canonical fields at the top level of the profile result`.

---

### Task 4: `nextStep` in the result, skill named in guidance, reuse rule (C, 5B.3)

**Files:**
- Modify: `src/policies/conversation-policy.ts` (`interpretationPolicy`, `interpretationPolicySchema`, `compactToolPipeline`, `toolGuidance`), `src/server/create-server.ts` (`prepare_interpretation` description), `scripts/generate-plugin-skills.ts` (`calculationInstruction`, used for step 2 at about line 839)
- Regenerate: `skills/*/SKILL.md` and whichever generated artifact `npm run check:skills`, `npm run check:plugin` or `npm run check:compatibility` reports stale
- Test: `test/plugin/conversation-policy.test.ts`, `test/profile.test.ts`, and the existing skills test under `test/skills/`

**Interfaces:**
- Consumes: `InsightSystem` (`"liuyao" | "bazi" | "ziwei"`), `reportContractHint`.
- Produces: `export function nextStep(system: InsightSystem): string` in `conversation-policy.ts`, and a new required string field `nextStep` on the object returned by `interpretationPolicy(system, subjectName)` and on `interpretationPolicySchema`. For `ziwei`/`bazi` the text must contain `interpret-<system>`, `prepare_interpretation`, `canonicalResult`, `validate_interpretation_report`, the exact phrase `do not interpret from overview`, and the reuse rule naming `generate_personal_profile` and `confirm_birth_details`; for `liuyao` it names `cast_liuyao`, `calculate_liuyao_chart` and `confirm_casting_details` instead. Length under 600 characters.

- [ ] **Step 1: Write failing tests**
  - `test/plugin/conversation-policy.test.ts`: `it("gives every system an explicit nextStep")` over the three systems, asserting the contents above and `nextStep(system).length < 600`; for `liuyao` assert it does not contain `generate_personal_profile`.
  - Same file: `it("names the skill in per-system tool guidance")`: `toolGuidance(system)` contains `interpret-${system}`, still contains `matching generated Skill`, and is under 500 characters; `profileToolGuidance` is unchanged and still under 500.
  - Same file (in the "MCP policy wiring" block, following its pattern for reading registered tool descriptions): `prepare_interpretation`'s description contains `interpret-ziwei`, `interpret-bazi` and `interpret-liuyao`.
  - `test/profile.test.ts`: the profile result's `interpretationPolicy.nextStep` contains `interpret-ziwei` (ziwei input) and `interpret-bazi` (bazi input).
  - Skills test: step 2 of the generated `interpret-ziwei` and `interpret-bazi` SKILL.md contains the sentence about reusing an existing `canonicalResult` for the same subject and confirmed details.
  - Add one Liuyao case asserting a `calculate_liuyao_chart` result's `interpretationPolicy.nextStep` exists and passes the existing Liuyao output-schema test.
- [ ] **Step 2: Run** `npx vitest run test/plugin/conversation-policy.test.ts test/profile.test.ts test/skills`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement** `nextStep` and add it to `interpretationPolicy` and `interpretationPolicySchema`; make `compactToolPipeline` take an optional skill name and have `toolGuidance(system)` pass `interpret-${system}` (shown as `matching generated Skill (interpret-ziwei)`), leaving `profileToolGuidance` without a name because it sits at 499 of 500 characters; update the `prepare_interpretation` description to name the three skills; append to `calculationInstruction(system)` one sentence: reuse the exact `canonicalResult` already in this conversation for the same subject and confirmed details instead of calling the calculator or its confirm tool again, and recalculate only if it is missing, truncated or any detail changed.
- [ ] **Step 4: Regenerate** with `npm run generate:skills`; run `npm run check:skills`, `npm run check:plugin`, `npm run check:compatibility`, `npm run check:runtime-manifest`. For each check that reports stale, run the matching `generate:*` script and re-run the check. Expected: all four clean.
- [ ] **Step 5: Run** `npx vitest run test/plugin test/policies test/profile.test.ts test/skills test/mcp-tool-schema.test.ts test/liuyao`. Expected: PASS.
- [ ] **Step 6: Commit** `feat(policy): tell the model the explicit next step and name the skill, add canonicalResult reuse rule`.

---

### Task 5: Whole-branch verification

**Files:** none modified unless a check fails.

- [ ] **Step 1: Run** `npm run check`. Expected: exit code 0 (build, all conformance checks and the full test suite pass). Report the exact failing command and output if not.
- [ ] **Step 2: Re-measure payloads** by running the sweep scripts or an equivalent one-off: Ziwei `structuredContent` under 68 KiB, Bazi under 27 KiB, and the four Han star names no longer appear in the rendered widget text at 390 px width (Chromium via Playwright).
- [ ] **Step 3: Push** the branch and confirm CI on the open draft PR is green.
- [ ] **Step 4: Hand the manual acceptance list to the project owner** (not blocking code completion): on real ChatGPT, calculate a Ziwei chart and check that (a) no Han star name appears, (b) empty palaces read `Vô chính diệu`, (c) the model calls `prepare_interpretation` without prompting, (d) a follow-up question does not call `generate_personal_profile` again. Record the results in the PR.

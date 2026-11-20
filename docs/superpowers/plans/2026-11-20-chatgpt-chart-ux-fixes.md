# ChatGPT chart UX fixes and responsive chart UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the Ziwei display bugs, make the server tell the model exactly what to do after a calculation, remove duplicated top-level fields from the profile result, then rebuild the Ziwei, Bazi and Liuyao widgets so they fit phone, tablet and laptop widths.

**Architecture:** Three independent slices on the existing TypeScript Worker. A edits the presentation layer (`ziwei-view-model.ts`, `src/ui/ziwei.ts`, `ziwei-svg.ts`) and regenerates the bundled widget. C adds a `nextStep` field to the already-published `interpretationPolicy` result object, names the skill in per-system tool guidance, and extends the skill generator. B-a drops optional top-level fields that duplicate `canonicalResult` without touching the declared output schema.

**Tech Stack:** TypeScript, vitest, jsdom, zod, esbuild (chart bundle), `@modelcontextprotocol/sdk` 1.30.0.

**Specs:** Phase 1 (Tasks 1-5): `docs/superpowers/specs/2026-11-20-chatgpt-chart-ux-fixes-design.md` (sections 5A, 5B B-a and 5B.3, 5C first two bullets). Phase 2 (Tasks 6-11): `docs/superpowers/specs/2026-11-20-chart-ui-responsive-design.md`. Out of scope: B-b (`_meta` move, no probe), D (confirmation UX), release/version bump, ChatGPT-side manual testing beyond the acceptance list in Task 12.

**Ordering:** Phase 1 lands first (the UI spec section 8 narrows Task 2 to the view-model and SVG parts); Phase 2 starts from that code. Run a whole-branch review between the phases.

## Global Constraints

- `canonicalResult` is never altered or reordered; it stays bit-for-bit what `InsightService.getProfile` returned.
- The declared output schema of `generate_personal_profile` does not change; only optional fields may disappear from the result. `conformance/mcp/expected-tools.json` is not edited unless a check proves it stale.
- Worker stays stateless; no persistence, no new dependency.
- Exact UI copy: `Vô chính diệu` (no major star), `Không có sao` (major, minor and adjective lists all empty). The string `Không có dữ liệu sao` must no longer exist anywhere in `src`.
- Star translations (must match `src/calculators/ziwei/static-tables.ts`): `龙德`→`Long Đức`, `大耗`→`Đại Hao`, `劫杀`→`Kiếp Sát`, `截空`→`Triệt Không`.
- Payload budgets after B-a (JSON.stringify of `structuredContent`): Ziwei under 68 KiB (was 78.2 KB), Bazi under 27 KiB (was 27.7 KB).
- Description budgets in `test/plugin/conversation-policy.test.ts` stay satisfied: `toolGuidance(system)` and `profileToolGuidance` under 500 characters, `conversationPolicy` under 1200.
- Generated files are regenerated, never hand-edited: `src/presentation/generated/chart-app-html.ts` (`npm run generate:chart-app`) and `skills/*/SKILL.md` (`npm run generate:skills`).
- Phase 2: minimum rendered font size 12px everywhere (including `small`); no horizontal page or table scroll at 360px width and above, except the Bazi Đại Vận strip and the Ziwei "Xem cả 12 cung" content which may wrap; breakpoint 720px; no new dependency; no network, storage or `widgetState` use; element text colors keep contrast of at least 4.5:1 on the card background in light and dark; no state is conveyed by color alone.
- Phase 2 copy is exact: `Tam phương tứ chính của <tên cung>`, `Đối cung`, `Tam hợp`, `Xem cả 12 cung`, `Vô chính diệu`, `Không có sao`, `Nhật Chủ`, `Không Vong`, `Động`, `Thế`, `Ứng`, `Hào động biến thành`.
- Any change under `src/ui/` is followed by `npm run generate:chart-app`, and the regenerated `src/presentation/generated/chart-app-html.ts` is committed with that task (a stale bundle fails `test/ui/chart-app-build.test.ts` and `npm run check:chart-app`).
- Definition of done for code: `npm run check` is green (it includes `npm run build`). If Playwright cannot find its browser in this sandbox, launch with `executablePath: '/opt/pw-browsers/chromium'`; do not run `playwright install`.

## Review Focus

- `export_ziwei_chart` called with `rawProfile` set to the whole top-level `structuredContent` (the pattern in `test/e2e-three-systems.test.ts`) must still render 12 palaces after B-a.
- A palace whose major, minor and adjective lists are all empty shows `Không có sao`, not `Vô chính diệu`.
- A palace that is both Mệnh and Thân shows only the badge `Thân`.
- A legacy view model whose palace lacks `majorStars` (or has it undefined) renders without throwing and without claiming `Vô chính diệu`.
- Phase 2: a payload with no `_meta`, no `lunarVi`, or a palace without `majorStars` renders in all three widgets without throwing.
- Phase 2: tapping Mệnh then the opposite palace then back leaves exactly one selected cell and one opposite cell, never two.
- Phase 2: a Liuyao cast with no moving line renders without the "Hào động biến thành" section and without an empty heading.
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

### Task 2: Empty-palace wording in plainText and SVG (A.3, A.4; widget part moved to Task 8)

**Files:**
- Modify: `src/presentation/ziwei-svg.ts` (`palaceGroup`), `src/presentation/ziwei-view-model.ts` (the `palaceText` block that builds `plainText`)
- Test: `test/ziwei-svg.test.ts`, `test/ziwei-view-model.test.ts`

**Interfaces:**
- Consumes: `createZiweiViewModel(raw)` and the helpers already in those test files.
- Produces: no new exports. In `plainText`, a palace with no stars of any kind reads `Không có sao` (replacing `Không có sao hiển thị`), and a palace with no major star but other stars gets the prefix `Vô chính diệu; ` before its star list. In the SVG, a palace with no major star gets a first star line `Vô chính diệu` (visible star slice reduced to 4 in that case) and a palace with no stars gets one line `Không có sao`.

- [ ] **Step 1: Write failing tests**
  - `test/ziwei-svg.test.ts`: `it("marks a palace without major stars in the svg")` and `it("says Không có sao for a palace with no stars")`, each using a view-model clone with the relevant `majorStars`/`minorStars`/`adjectiveStars` emptied, asserting the text appears inside that palace's `<g id="ziwei-palace-N">`.
  - `test/ziwei-view-model.test.ts`: `it("words empty palaces in plainText")` building a view model from a raw clone where one palace has `majorStars: []` and another has all three lists empty; assert the first line contains `Vô chính diệu;`, the second contains `: Không có sao —`, and no line contains `Không có sao hiển thị`.
- [ ] **Step 2: Run** `npx vitest run test/ziwei-svg.test.ts test/ziwei-view-model.test.ts`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement** the wording in `palaceText` and `palaceGroup`.
- [ ] **Step 4: Run** the same command plus `npx vitest run test/ziwei-brief.test.ts test/chart-widget.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit** `fix(ziwei): clearer empty-palace wording in the text and svg exports`.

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

### Task 5: Phase 1 gate (verification and whole-branch review)

**Files:** none modified unless a check fails.

- [ ] **Step 1: Run** `npm run check`. Expected: exit code 0 (build, all conformance checks and the full test suite pass). Report the exact failing command and output if not.
- [ ] **Step 2: Re-measure payloads** by running the sweep scripts or an equivalent one-off: Ziwei `structuredContent` under 68 KiB, Bazi under 27 KiB, and the four Han star names no longer appear in the rendered widget text at 390 px width (Chromium via Playwright).
- [ ] **Step 3: Push** the branch and confirm CI on the open draft PR is green.
- [ ] **Step 4: Request one whole-branch review** (fresh reviewer on the most capable model) of Tasks 1-4 before starting Phase 2, and fix what it confirms.

---

## Phase 2: responsive chart UI (spec: 2026-11-20-chart-ui-responsive-design.md)

### Task 6: Shared tokens, chrome and 12px floor

**Files:**
- Modify: `src/ui/styles.css`, `src/ui/tokens.ts`, `src/ui/html-template.ts`, `src/ui/main.ts`
- Test: `test/ui/contrast.test.ts`, `test/chart-app.test.ts`

**Interfaces:**
- Produces: CSS custom properties `--wood`, `--fire`, `--earth`, `--metal`, `--water` with light and dark values; `small`, `.el-name` and every badge at 12px minimum; the document no longer renders the `内 · Inner Lens` bar or the `#system` badge; `main.ts` prints the subject name once (as the page subtitle) and the system name inside the `h1`. `ELEMENT_CLASS` in `tokens.ts` keeps its current keys.

- [ ] **Step 1: Write failing tests**: in `test/ui/contrast.test.ts` assert each of the five element colors reaches contrast 4.5:1 against the card background (`--panel`) in light and in dark, following that file's existing helper; in `test/chart-app.test.ts` assert the rendered page contains no element with id `system` and exactly one occurrence of the subject name for a Ziwei payload.
- [ ] **Step 2: Run** `npx vitest run test/ui/contrast.test.ts test/chart-app.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the tokens, remove the brand bar and badge from `html-template.ts` and `main.ts`, set the 12px floor.
- [ ] **Step 4: Run** the same command plus `npx vitest run test/ui`. Expected: PASS (other `test/ui` files will be updated by their own tasks; if one fails only because it asserts the removed brand bar, update that assertion).
- [ ] **Step 5: Commit** `feat(ui): shared element tokens, 12px floor and slimmer widget chrome`.

---

### Task 7: Ziwei palace relations

**Files:**
- Create: `src/ui/ziwei-relations.ts`
- Test: `test/ui/ziwei-relations.test.ts`

**Interfaces:**
- Produces: `export function palaceRelations(index: number): { opposite: number; trines: [number, number] }` with `opposite = (index + 6) % 12` and `trines = [(index + 4) % 12, (index + 8) % 12]`; indices outside 0 to 11 or non-integers throw `RangeError`.

- [ ] **Step 1: Write failing tests**: `it("matches the canonical opposite and trine palaces")` — for several charts (same birth sweep style as Task 1) and every palace `i`, map the canonical `palaces[i].oppositePalaceId` and `trinePalaceIds` to array positions through each palace's `palaceId`, and assert they equal `palaceRelations(i)`; `it("rejects an invalid index")` for `-1`, `12`, `1.5`.
- [ ] **Step 2: Run** `npx vitest run test/ui/ziwei-relations.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement** `palaceRelations`.
- [ ] **Step 4: Run** it again. Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): palace relation helper checked against the canonical adapter`.

---

### Task 8: Ziwei widget (map, detail, tam phương tứ chính)

**Files:**
- Modify: `src/ui/ziwei.ts`, `src/ui/styles.css`
- Test: `test/ui/ziwei.test.ts`

**Interfaces:**
- Consumes: `palaceRelations` (Task 7), tokens (Task 6), `ZiweiViewModel`.
- Produces: `renderZiwei(doc, vm): HTMLElement` keeps its signature. DOM contract: each palace is a `button.palace-cell` with `data-palace-index` and `aria-pressed`; exactly one cell has class `sel`, one has `opp`, two have `tri`; a `section.palace-detail` for the selected palace; a `section.tam-phuong` with three `article` cards each carrying the text `Đối cung` or `Tam hợp`; a `details.all-palaces` closed by default. Default selection is the Mệnh palace. Selecting a cell updates `aria-pressed`, the detail and the cluster, and does not scroll the page. The palace card rules (badges only when different from the palace name, `Vô chính diệu`, `Không có sao`, unknown `majorStars` shows neither) are implemented here, replacing the old widget logic. Below 720px the map uses abbreviations Mệnh, Huynh, Phu, Tử, Tài, Tật, Di, Nô, Quan, Điền, Phúc, Phụ and at most two major stars plus `+N`; from 720px the full 4×4 grid with the 2×2 identity panel.

- [ ] **Step 1: Write failing tests** in `test/ui/ziwei.test.ts` (reuse `canonicalViewModel()` and `render(vm)`): default selection is Mệnh with one `opp` and two `tri` cells matching `palaceRelations`; clicking another cell moves `sel`, `opp`, `tri` and updates the detail heading and cluster; clicking the same cell twice keeps one selection; `Vô chính diệu`, `Không có sao`, badge rules (soul palace has no `Mệnh` badge; a combined soul-and-body palace shows only `Thân`); a palace without `majorStars` renders with neither label and without throwing; `details.all-palaces` is not `open`; no text contains `Không có dữ liệu sao`.
- [ ] **Step 2: Run** `npx vitest run test/ui/ziwei.test.ts`. Expected: new tests FAIL.
- [ ] **Step 3: Implement** the rewritten `renderZiwei` and the matching CSS (breakpoint 720px, relation styles solid outline for selected, dashed for opposite, tint plus text tag for trine).
- [ ] **Step 4: Run** `npx vitest run test/ui test/chart-app.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): Ziwei map, detail and tam phương tứ chính layout`.

---

### Task 9: Bazi widget

**Files:**
- Modify: `src/ui/bazi.ts`, `src/ui/styles.css`
- Test: `test/ui/bazi.test.ts`

**Interfaces:**
- Consumes: `BaziViewModel`, `BaziChartPresentation` (with `voidPillars` and per-pillar element tags), tokens.
- Produces: `renderBazi(doc, vm, presentation)` keeps its signature. The pillar table has a label column plus four pillar columns with no scroll container at 360px; the day column cells carry class `dm`, its header shows `Nhật Chủ`; a chips row shows Nhật Chủ (name and element), Tuần Không, Mốc Đại Vận; Tàng Can renders two lines per hidden stem (name tinted by element, Thập Thần muted); `Không Vong` appears only in the branch cell of pillars listed in `presentation.voidPillars` and nothing is printed for the others; Ngũ Hành is one segmented bar with a text legend; the Đại Vận strip highlights `isCurrent` with a class `cur`, wraps from 720px and scrolls horizontally below it with a caption `Kéo ngang để xem thêm`.

- [ ] **Step 1: Write failing tests** in `test/ui/bazi.test.ts`: four pillar columns all present; cells of the day column have class `dm`; `Không Vong` text count equals `voidPillars.length` and is zero when the presentation is `null`; no table scroll container wraps the pillar table; the segmented bar has one segment per element with positive count and a legend containing each `label count`; the strip highlights exactly the `isCurrent` step and none when no step is current.
- [ ] **Step 2: Run** `npx vitest run test/ui/bazi.test.ts`. Expected: new tests FAIL.
- [ ] **Step 3: Implement** the layout and CSS.
- [ ] **Step 4: Run** `npx vitest run test/ui test/chart-app.test.ts test/bazi-view-model.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): Bazi table that fits phones, highlighted day master`.

---

### Task 10: Liuyao widget

**Files:**
- Modify: `src/ui/liuyao.ts`, `src/ui/styles.css`, `src/presentation/liuyao-view-model.ts`
- Test: `test/ui/liuyao.test.ts`, `test/liuyao-view-model.test.ts`

**Interfaces:**
- Consumes: `LiuyaoViewModel`, `LiuyaoChartPresentation` (`header`, `changedLines`, hidden spirits), tokens.
- Produces: `LiuyaoViewModel` gains an optional `cast?: { localDateTime: string; timezone: string }` filled when a casting time exists (keep `castingSummary` unchanged); `renderLiuyao(doc, vm, presentation)` keeps its signature. Header: question quoted, two hexagram figures (primary with name `#N Tên` and `Cung <cung> (<hành>)`, changed with `#N Tên` and `Quẻ biến`), a chip row `Gieo lúc HH:mm · DD/MM/YYYY (GMT+7)` built from `cast`, then Năm, Tháng, Ngày, Giờ and Tuần Không chips from `presentation.header`. Primary table columns Lục Thú, Hào, Lục Thân, Can Chi, Hành, Thế/Động (no scroll container at 360px, rows from hào 6 to hào 1, moving rows tinted with a `Động` chip, `Thế` and `Ứng` as chips); a `Phục Thần` column exists only when at least one line has a hidden spirit. `Hào động biến thành` lists each moving line as `Hào N (Lục Thú): <Lục Thân Can Chi> → <Lục Thân Can Chi mới>`, below the table under 720px and in a right column from 720px; the section and heading are omitted when no line moves. GMT offset is derived from `cast.timezone` with `Intl`, never hard-coded.

- [ ] **Step 1: Write failing tests**: `test/liuyao-view-model.test.ts` — `cast` present with `timezone` when a casting time is supplied and absent for a manual cast; `test/ui/liuyao.test.ts` — time chip text matches `09:30 · 20/11/2026 (GMT+7)` for a fixture cast at `2026-11-20T09:30` in `Asia/Ho_Chi_Minh`; no scroll container wraps the table; `Thế/Động` column cells exist for all six rows; no `Phục Thần` header when every line has none, and the header exists when one does; no `Hào động biến thành` text for a cast without moving lines; hexagram figures show both names.
- [ ] **Step 2: Run** `npx vitest run test/ui/liuyao.test.ts test/liuyao-view-model.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the view-model field, layout and CSS.
- [ ] **Step 4: Run** `npx vitest run test/ui test/liuyao test/liuyao-view-model.test.ts test/chart-app.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): Liuyao layout that fits phones with readable cast time`.

---

### Task 11: Browser verification and bundle

**Files:**
- Modify: `e2e/chart-app.spec.ts`, `e2e/chart-app-fixtures.ts`
- Regenerate: `src/presentation/generated/chart-app-html.ts`

**Interfaces:**
- Consumes: the three widgets from Tasks 8-10 and the fixtures in `e2e/chart-app-fixtures.ts`.
- Produces: Playwright cases for each system at widths 360, 390, 820 and 1280 in light and dark.

- [ ] **Step 1: Write failing e2e cases**: for each system, width and theme assert the page and every table satisfy `scrollWidth <= clientWidth` (Bazi strip and Ziwei `details.all-palaces` excluded); the smallest computed font size of visible text is at least 12px; Bazi shows all four pillars; Liuyao shows the `Thế/Động` column; Ziwei at 390px: clicking a map cell changes the detail heading and the `Tam phương tứ chính của` heading.
- [ ] **Step 2: Run** `npm run generate:chart-app` then `npm run test:chart-app:e2e`. Expected: PASS for all cases.
- [ ] **Step 3: Run** `npm run check:chart-app` and `npm run typecheck:ui`. Expected: both clean.
- [ ] **Step 4: Commit** `test(ui): browser checks for the responsive chart widgets` (include the regenerated bundle).

---

### Task 12: Final verification

- [ ] **Step 1: Run** `npm run check`. Expected: exit code 0.
- [ ] **Step 2: Push** and confirm CI on the draft PR is green.
- [ ] **Step 3: Request one whole-branch review** of Phase 2 and fix what it confirms.
- [ ] **Step 4: Hand the manual acceptance list to the project owner** (not blocking code completion): on real ChatGPT (iOS, web, and Android if available) calculate a Ziwei, a Bazi and a Liuyao chart and check that (a) no Han star name appears, (b) empty palaces read `Vô chính diệu`, (c) the model calls `prepare_interpretation` without prompting, (d) a follow-up question does not call `generate_personal_profile` again, (e) no table is cut off at phone width and the Ziwei map and cluster respond to taps. Record the results in the PR.

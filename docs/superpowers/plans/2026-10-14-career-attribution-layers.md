# Career Attribution Layers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship two display layers for career attribution (built server-side from the catalog), the 身旺 requirement (option B), and the Ziwei attribution card with a `star-brightness` requirement, as release 1.3.0.

**Architecture:** The catalog record gains `attributionDetail` and a review digest; the build gate enforces them. `validate_interpretation_report` returns `attributionDisplays` computed from the generated catalog, and the report widget renders them. 身旺 and star brightness are matcher requirements over facts already in the evidence index; the calculator is untouched.

**Tech Stack:** TypeScript, vitest, zod, Ajv (JSON Schema 2020), opencc-js, YAML registries, `tsx` generators.

**Spec:** `docs/superpowers/specs/2026-10-14-career-attribution-layers-design.md` (approved 2026-10-14, option B chosen). Read it first; section numbers below (§) refer to it.

## Global Constraints

- Branch `claude/cool-pasteur-3tgnr9`; draft PR `tuongbeo/inner-lens#75`; never push to `main`. Commits end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_01CW71kePXHKHxvuLZEozkjg`.
- Generated files are produced only by tooling: `generate:omds`, `generate:attributions`, `generate:runtime-manifest`, `generate:compatibility`, `generate:report-browser-contract`, `generate:skills`. Never edit them by hand.
- New files must be `git add`ed before nested conformance tests run. Run `npm run build:site` before the full vitest run.
- `ATTRIBUTION_SHORT_MAX_CHARS = 280`, counted in Unicode code points over the whole `attributionText` (§4.1).
- Short layer must start with `Theo 《` and contain, verbatim after opencc cn→tw on both sides, at least one `sources[].quote` (§4.1).
- `attributionDetail` is required when `concordance === "single-source"`: `{ searchScope: string, machineCondition: string, variants: AttributionSourceRef[], limits: string[] (≥1) }`. `variants[]` quotes must be substrings of the pinned text and their source `lineageGroup` must equal the primary source's (§4.1).
- Lint forbids the phrase `đối chiếu` in `attributionText` and every `attributionDetail` string (§4.1); existing forbidden patterns (%, scores, certainty, protected claims, dates/years) also apply to them.
- `review.reviewedTextDigest` = sha256 hex of stable JSON of `{ attributionText, attributionDetail }`; for any record that has `attributionDetail`, the approving `ai-automated-review-no-human-expert` review must carry a matching digest (§4.1).
- Badges (vi / en): `Theo cổ thư` / `Per classical text` (always); `Chỉ một nguồn` / `Single source` (single-source); `Mức thăm dò` / `Exploratory` (single-source). Detail headings (vi): `Phạm vi đã tra`, `Máy kiểm gì và không kiểm gì`, `Chữ khác`, `Giới hạn` (§4.3).
- `ATTRIBUTION_SINGLE_SOURCE_SCOPE`: vi `trong phạm vi đã tra`, en `within the searched scope` (§4.3). `ATTRIBUTION_SINGLE_SOURCE_LABEL` unchanged.
- Existing model-prose vocabulary checks stay (§4.3.4). `ATTRIBUTION_REVIEW_LIMITATION` stays verbatim.
- Version 1.3.0 (MINOR), one bump at the end (§4.5). Report v2 schema is not changed.
- Option B for 身旺, `criterionId = "bazi.criterion.day-master-strong.v1"`, computed in the matcher from existing facts, not in the calculator. `k` is set by the project owner after P2a; never choose `k` in code or tests beyond a named test fixture value.
- The criterion is a project definition, not a classical quote; every record that uses it says so in `attributionDetail.machineCondition`.
- Blind review protocol (§7): fresh subagents with no tools instructed (not enforced), two per round, approve only if both APPROVE with no wording change, never swap reviewers to find an easier result, max 2 rounds per record, failing records stay in staging. Never mark a review "expert". Any "đã tra" claim in a record must match a logged command.
- Do not cite classical text from memory. Quotes come from pinned files under `standards/vendor/classics` and must pass `assertAttributionCatalog`.
- GitHub Actions do not run on this repo; the local gate is the only automated evidence.

## Review Focus

- A single-source record whose `attributionDetail.variants` cites a different-lineage source: must fail the gate, not silently become a second witness (Task 1).
- A record edited after approval (short or detail text changed, digest stale): gate must fail until re-reviewed (Task 1).
- Hostile `toolOutput` carrying `attributionDisplays` with HTML in strings, wrong shapes, or an `attributionId` the report never cites: widget escapes, ignores bad shapes, and never renders a display for an uncited id (Tasks 4, 5).
- `attributionDisplays` built when the model's prose is wrong but valid-looking: display content must depend only on catalog and cited ids, never on the report text (Task 4).
- Chart with no month-pillar hidden stem match, a day pillar with no stem Ten God, or exactly `k-1` supporters: 身旺 must be false and cite no evidence (Task 8).
- Ziwei palace with the star present at a brightness outside the listed ids, or the star absent: `star-brightness` must not match (Task 9).
- Ziwei card active with an empty catalog: report still carries `ATTRIBUTION_REVIEW_LIMITATION` and a block without `attributionId` is rejected with `ATTRIBUTION_REQUIRED` (Task 10).

---

### Task 1: Verify compatibility policy and map the digest surface (spike, no product change)

**Files:**
- Modify: `docs/superpowers/specs/2026-10-14-career-attribution-layers-design.md` (§9, replace the "Chưa xác minh `check:compatibility`…" line with the observed result)

**Interfaces:**
- Produces: a recorded fact: whether `check:compatibility` demands anything beyond `generate:compatibility` when a contract digest changes.

- [ ] **Step 1: Baseline.** Run `npm run check:compatibility`. Expected: exit 0.
- [ ] **Step 2: Provoke the change.** Temporarily add `attributionDisplays: z.array(z.unknown()).optional(),` to `interpretationValidationOutputSchema` in `src/tools/validate-interpretation-report.ts`. Run `npm run check:compatibility`. Expected: FAIL naming the changed digest(s).
- [ ] **Step 3: Regenerate.** Run `npm run generate:compatibility && npm run check:compatibility`. Expected: exit 0; `git diff --stat` shows only `compatibility/inner-lens-compatibility.yaml` and `src/standards/generated/compatibility-manifest.ts`. Record which `contractDigests` keys changed and whether any migration, changelog or schema field was demanded.
- [ ] **Step 4: Revert the experiment.** `git checkout -- src/tools compatibility src/standards/generated`. Confirm `git status` clean.
- [ ] **Step 5: Record and commit.** Edit §9 of the spec with the observed result (one line, factual). If the check demanded extra artifacts, add a task for them before Task 2 and stop to report to the owner.

```bash
git add docs/superpowers/specs/2026-10-14-career-attribution-layers-design.md
git commit -m "docs(spec): record observed compatibility-check behaviour for digest changes"
```

### Task 2: Record schema, types, lint and catalog gate (P1)

**Files:**
- Modify: `standards/schemas/attribution.schema.json`, `src/standards/types.ts`, `src/standards/attribution-lint.ts`, `src/standards/attribution-catalog.ts`
- Create: `src/standards/attribution-digest.ts`
- Test: `test/standards/attribution-catalog.test.ts`, `test/standards/schema-contracts.test.ts`, `test/standards/attribution-lint.test.ts` (create if absent)

**Interfaces:**
- Produces:
  - `export interface AttributionDetail { searchScope: string; machineCondition: string; variants: AttributionSourceRef[]; limits: [string, ...string[]] }` in `types.ts`; `AttributionRecord.attributionDetail?: AttributionDetail`; `ReviewRecord.reviewedTextDigest?: string`.
  - `export function reviewedTextDigest(record: Pick<AttributionRecord, "attributionText" | "attributionDetail">): string` in `attribution-digest.ts` (sha256 hex of stable JSON, keys sorted, `attributionDetail` omitted when undefined).
  - `export const ATTRIBUTION_SHORT_MAX_CHARS = 280` and `export function lintAttributionDetail(detail: AttributionDetail): string[]` in `attribution-lint.ts`; `lintAttributionText` additionally reports the `đối chiếu` ban and the length cap.
- Consumes: existing `assertAttributionCatalog(records, rootDir, options)`.

- [ ] **Step 1: Write failing tests** in `test/standards/attribution-catalog.test.ts` using an injected `sources` map and a temp pinned file (follow the existing tests' fixture style). Names and assertions:
  - `rejects a short layer that lacks every source quote` → error contains `attributionText must contain a source quote`.
  - `rejects a short layer over 280 code points` → error contains `attributionText exceeds 280`.
  - `rejects the phrase đối chiếu in short or detail layer` → error contains `đối chiếu`.
  - `requires attributionDetail for single-source` → error contains `single-source requires attributionDetail`.
  - `rejects a variant whose quote is not in the pinned text`.
  - `rejects a variant from a source with a different lineageGroup` → error contains `variant source lineageGroup`.
  - `rejects an approved review with a stale reviewedTextDigest` and `accepts a matching digest`; `records without attributionDetail need no digest`.
- [ ] **Step 2: Run** `npx vitest run test/standards/attribution-catalog.test.ts`. Expected: new tests FAIL, old tests PASS.
- [ ] **Step 3: Schema.** In `attribution.schema.json` add `attributionDetail` (object, `additionalProperties:false`, required four fields, `limits.minItems: 1`, `variants` items `$ref sourceRef`), add optional `reviewedTextDigest` (`pattern ^[0-9a-f]{64}$`) to `review`, and an `if concordance single-source then required attributionDetail` branch on `attributionRecord`. Keep `attributionRecord` `additionalProperties:false`.
- [ ] **Step 4: Implement** the types, `attribution-digest.ts`, lint additions, and the gate checks in `assertAttributionCatalog` (quote-in-short using the same `normalize` already built there; variants checked with `pinnedText` and `sources.get(...).lineageGroup`; digest check against the approving review).
- [ ] **Step 5: Schema test** in `schema-contracts.test.ts`: a `single-source` record without `attributionDetail` fails Ajv; with it passes; unknown key inside `attributionDetail` fails.
- [ ] **Step 6: Run** `npx vitest run test/standards`. Expected: PASS. Run `npm run check:attributions`. Expected: exit 0 (catalog still empty).
- [ ] **Step 7: Commit** `feat(attribution): layered record schema, lint and catalog gate`.

### Task 3: Scope-phrase constant, skill and method-card wording (P1)

**Files:**
- Modify: `src/interpretation/runtime/report-scaffold.ts`, `standards/method-cards/bazi/career-attribution-v1.yaml`, `scripts/generate-plugin-skills.ts`, `docs/research/career-attribution-acceptance.md` (K7 only), every test that names the old phrase (find with `grep -rn "đã đối chiếu\|compared scope" test src scripts standards skills docs/research/career-attribution-acceptance.md`)
- Generated: `skills/**` via `generate:skills`, OMDS via `generate:omds`, runtime manifest.
- Test: `test/skills/career-attribution-skill.test.ts`, `test/interpretation/runtime-report-validation.test.ts`, `test/e2e/career-attribution-flow.test.ts`

**Interfaces:**
- Produces: `ATTRIBUTION_SINGLE_SOURCE_SCOPE = { vi: "trong phạm vi đã tra", en: "within the searched scope" }`.

- [ ] **Step 1: Update the failing expectations first**: in the three test files replace the old phrases with the new ones and add `expect(draft).toContain("`attributionDetail`")` to the skill test (the model must be told the match carries detail limits it must not contradict). Add a validator test: a single-source block carrying the old phrase `trong phạm vi đã đối chiếu` is rejected with `ATTRIBUTION_SINGLE_SOURCE_UNLABELED`.
- [ ] **Step 2: Run** the three test files. Expected: FAIL.
- [ ] **Step 3: Implement** the constant change, the method-card workflow sentence (scope phrase and one clause: keep prose no stronger than the match's `attributionText` and consistent with `attributionDetail.limits` when present), the same two edits in `attributionInstruction()` of `generate-plugin-skills.ts`, and K7 in the acceptance note.
- [ ] **Step 4: Regenerate** `npm run generate:omds && npm run generate:runtime-manifest && npm run generate:skills`. Then `npm run check:omds && npm run check:runtime-manifest && npm run check:skills && npm run check:plugin`. Expected: exit 0.
- [ ] **Step 5: Run** the three test files. Expected: PASS.
- [ ] **Step 6: Commit** `feat(attribution): searched-scope phrase replaces compared-scope`.

### Task 4: Detail in matches and `attributionDisplays` builder (P1)

**Files:**
- Create: `src/interpretation/runtime/attribution-display.ts`
- Modify: `src/interpretation/runtime/attribution-matcher.ts`, `src/interpretation/runtime/contracts.ts` (type + zod `attributionMatchSchema` + new `AttributionDisplay` type/schema), `standards/schemas/interpretation-context.schema.json`, `src/tools/validate-interpretation-report.ts`, `scripts/generate-attribution-catalog.ts` (only if the generated type needs the new fields)
- Test: `test/interpretation/attribution-matcher.test.ts`, `test/interpretation/attribution-display.test.ts` (create), `test/e2e/career-attribution-flow.test.ts`

**Interfaces:**
- Produces:
  - `AttributionMatch.attributionDetail?: AttributionDetail` (key absent when the record has none).
  - `export interface AttributionDisplay { attributionId: CanonicalId; concordance: AttributionConcordance; short: string; detail?: AttributionDetail; badges: string[] }` in `contracts.ts`, with zod `attributionDisplaySchema` (strict).
  - `export function buildAttributionDisplays(report: { readingContract: { language: "vi" | "en" } } & Record<string, unknown>, catalog: AttributionCatalogData): AttributionDisplay[]` in `attribution-display.ts`: one entry per distinct `attributionId` cited on any evidence reference of the report whose catalog record exists, concordance is `agree` or `single-source`, in first-citation order. `badges` per Global Constraints for `report.readingContract.language`.
  - Tool result field `attributionDisplays?: AttributionDisplay[]` on the `render-validated` variant of `interpretationValidationResultSchema` and on `interpretationValidationOutputSchema`; omitted (key absent) when the list is empty.
- Consumes: `reportEvidenceReferences(report)` pattern from `validate-runtime-report.ts` (extract a shared helper if it is not exported).

- [ ] **Step 1: Write failing tests.**
  - matcher: `carries attributionDetail when the record has it` and `omits the key when the record has none`.
  - display (`attribution-display.test.ts`): `builds one display per cited attributionId from the catalog`; `badges are Theo cổ thư, Chỉ một nguồn, Mức thăm dò for single-source vi`; `en badges`; `ignores attributionIds missing from the catalog`; `ignores partial and conflict records`; `content does not change when the block prose changes` (same report with different `centralFinding` → deep-equal output); `returns [] when nothing is cited`.
  - e2e: `validate tool returns attributionDisplays for a cited single-source record` and `omits attributionDisplays when no attribution is cited` (inject a record as the existing e2e tests do).
- [ ] **Step 2: Run** the three files. Expected: FAIL.
- [ ] **Step 3: Implement** matcher passthrough, `contracts.ts` types and zod (optional on match; strict display schema), the JSON schema entry in `interpretation-context.schema.json`, `buildAttributionDisplays`, and the tool integration in `validateInterpretationReportToolWithDependencies` (call it with `attributionCatalogData` on the `render-validated` path only, using `validation.validatedReport`; make the catalog injectable through `ValidateInterpretationReportToolDependencies` for tests).
- [ ] **Step 4: Regenerate** `npm run generate:compatibility` (digests change; expected diff limited to the digest lines found in Task 1) and run `npm run check:compatibility`. Expected: exit 0.
- [ ] **Step 5: Run** `npx vitest run test/interpretation test/e2e/career-attribution-flow.test.ts test/plugin`. Expected: PASS.
- [ ] **Step 6: Commit** `feat(attribution): attributionDisplays built from the catalog`.

### Task 5: Widget rendering of layers (P1)

**Files:**
- Modify: `src/presentation/report-renderer.ts`, `src/presentation/report-i18n.ts`, `src/presentation/report-view-model.ts` (only if it re-validates the result shape), `src/presentation/report-app.ts` if its schema guard must accept the new key
- Generated: `src/presentation/generated/report-browser-contract.ts` via `generate:report-browser-contract`
- Test: `test/presentation/attribution-evidence-marker.test.ts` (extend), `test/presentation/attribution-layers.test.ts` (create)

**Interfaces:**
- Consumes: `AttributionDisplay` (Task 4) read from `record.attributionDisplays` of the tool output.
- Produces: for each material block with an evidence ref carrying `attributionId` that has a matching display, markup `<section class="attribution-layers" data-attribution-id="…">` containing badge spans, a `<p class="attribution-short">`, and a `<details class="attribution-detail">` (closed by default) with four headings (vi/en label keys `attrScope`, `attrMachine`, `attrVariants`, `attrLimits`). Evidence refs without a display render exactly as today.

- [ ] **Step 1: Write failing tests** (JSDOM like the existing marker test): `renders badges and short layer for a cited id`; `detail element is closed by default`; `renders the four headings in vi and en`; `escapes html in short, detail and badges` (inject `<img onerror>` into each string; assert no element created and text visible escaped); `ignores a display whose attributionId the report does not cite`; `ignores a malformed attributionDisplays entry (non-array, missing short, non-string badge)`; `renders blocks without attributionDisplays exactly as before` (existing byte-equality style test stays green).
- [ ] **Step 2: Run** `npx vitest run test/presentation`. Expected: new tests FAIL.
- [ ] **Step 3: Implement** a guard `readAttributionDisplays(output: unknown): Map<string, AttributionDisplay>` (shape-checks every field, drops bad entries), the `attributionLayersHtml` builder, the i18n keys, and the call site in `materialBlockHtml` (thread the map through `renderValidatedBodyHtml`).
- [ ] **Step 4: Regenerate** `npm run generate:report-browser-contract && npm run check:report-browser-contract`. Expected: exit 0.
- [ ] **Step 5: Run** `npm run typecheck:ui && npm run test:widget`. Expected: PASS.
- [ ] **Step 6: Commit** `feat(widget): render attribution short and detail layers`.

### Task 6: P1 gate

**Files:** none new.

- [ ] **Step 1:** `npm run build:site`, then `npm run check:omds && npm run check:attributions && npm run check:runtime-manifest && npm run check:compatibility && npm run check:report-browser-contract && npm run check:skills && npm run check:plugin && npm run check:chart-app && npx tsc -p tsconfig.json --noEmit && npm run typecheck:contracts && npm run typecheck:ui`. Expected: all exit 0.
- [ ] **Step 2:** `npx vitest run test` and `npx vitest run --config vitest.web.config.ts`. Expected: PASS. Record counts for the PR body.
- [ ] **Step 3:** If any step fails, fix in the owning task's files; do not weaken a test. Commit fixes with the owning task's prefix. Push.

### Task 7: Activation measurement script (P2a)

**Files:**
- Create: `scripts/measure-attribution-activation.ts`, `src/interpretation/runtime/day-master-strength.ts`, `test/interpretation/day-master-strength.test.ts`, `docs/research/career-attribution-activation-rates-2026-10.md`
- Test: also `test/scripts/measure-attribution-activation.test.ts`

**Interfaces:**
- Produces:
  - `export const DAY_MASTER_STRENGTH_CRITERION_ID = "bazi.criterion.day-master-strong.v1"`.
  - `export const DAY_MASTER_SUPPORT_TEN_GODS: readonly CanonicalId[]` = `bazi.ten-god.friend`, `bazi.ten-god.rob-wealth`, `bazi.ten-god.direct-resource`, `bazi.ten-god.indirect-resource` (ids verified in `standards/registry/bazi/ten-gods.yaml`).
  - `export function evaluateDayMasterStrength(canonical: unknown, minSupporters: number): { strong: boolean; monthCommand: boolean; supporterPaths: string[]; monthCommandPath?: string }` — option B (§5.2): `monthCommand` is true when `pillars[position=month].tenGodIds[1]` (the month branch's first hidden stem; `hiddenStemsByBranch` lists the chief hidden stem first, confirmed by `test/interpretation/day-master-strength.test.ts`) is in `DAY_MASTER_SUPPORT_TEN_GODS`; `supporterPaths` are the fact paths `pillars[i].tenGodIds[j]` of every other support-Ten-God slot (stem slot `0` of year/month/hour pillars, hidden slots of all pillars, day pillar hidden slots start at index 0, month `tenGodIds[1]` excluded); `strong = monthCommand && supporterPaths.length >= minSupporters`.
  - Script CLI: `tsx scripts/measure-attribution-activation.ts --criterion day-master-strong --k 1,2,3,4` and `--records <path.yaml>`; sample is 1950–2004 × (15/1, 15/4, 15/7, 15/10) × all 12 hours (2640 charts, male), built with `BaziCalculator`; prints a markdown table and writes nothing unless `--out <file>` is given.

- [ ] **Step 1: Write failing tests.** `day-master-strength.test.ts`: `confirms chief hidden stem is listed first for every branch` (assert against a fixed expected map written in the test from `hiddenStemsByBranch`'s documented 本氣 first convention, and fail loudly if it differs, so the plan's assumption is verified); `strong needs monthCommand`; `exactly k-1 supporters is not strong`; `k supporters is strong`; `day pillar without stem Ten God contributes only hidden slots`; `month hidden[0] is never double counted`; `returns no paths when not strong is false`. Fixtures are hand-built canonical envelopes (small helper) with named `minSupporters` values.
  `measure-attribution-activation.test.ts`: `sample builder yields 2640 charts` and `ratio helper returns activated/total`, using an injected tiny calculator stub (do not run 2640 real charts in unit tests).
- [ ] **Step 2: Run** both. Expected: FAIL.
- [ ] **Step 3: Implement** `day-master-strength.ts` (pure, reads `pillars[].position/tenGodIds/hiddenStemIds`) and the script (sample generator, `--criterion` mode using `evaluateDayMasterStrength`, `--records` mode using `prepareInterpretation` + `matchAttributions` with the evidence index per spec §7).
- [ ] **Step 4: Run** the unit tests. Expected: PASS.
- [ ] **Step 5: Measure.** Run `npx tsx scripts/measure-attribution-activation.ts --criterion day-master-strong --k 1,2,3,4 --out docs/research/career-attribution-activation-rates-2026-10.md`. Expected: a table with `monthCommand` rate and `strong` rate per k over 2640 charts. Add to the file the exact command, the sample definition and the date.
- [ ] **Step 6: Commit and report to the owner.** `feat(attribution): day-master strength criterion and activation measurement`. **Stop here for P2b:** present the table and ask the owner for `k`. Tasks 8 onward that do not depend on `k` continue.

### Task 8: `day-master-strong` requirement in the matcher (P2b, needs owner's `k`)

**Files:**
- Modify: `standards/schemas/attribution.schema.json`, `src/standards/types.ts`, `src/interpretation/runtime/attribution-matcher.ts`
- Test: `test/interpretation/attribution-matcher.test.ts`, `test/standards/schema-contracts.test.ts`

**Interfaces:**
- Consumes: `evaluateDayMasterStrength` (Task 7).
- Produces: `AttributionRequirement` gains `{ kind: "day-master-strong"; criterionId: "bazi.criterion.day-master-strong.v1"; minSupporters: number }` (integer ≥ 1). In the matcher it behaves like the other requirements: when `strong` is false nothing matches; when true, extra evidence is the evidence-index entries for `monthCommandPath` and every `supporterPaths` entry (via `findEntry`), in path order.

- [ ] **Step 1: Write failing tests:** `matches when the criterion holds and cites month and supporter paths`; `does not match at k-1 supporters`; `does not match without month command`; `composes with a ten-god-exposed subject on the hour pillar stem` (the 時上偏財 shape: `pillar: "hour"`, `visibility: "stem"`, `tenGodId: bazi.ten-god.indirect-wealth`); schema test: `minSupporters` below 1 or a wrong `criterionId` fails Ajv.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** schema, type, matcher branch (a pure addition to the `requires` loop).
- [ ] **Step 4: Regenerate** `npm run generate:omds && npm run generate:attributions && npm run generate:compatibility`; check each.
- [ ] **Step 5: Run** `npx vitest run test/interpretation test/standards`. Expected: PASS.
- [ ] **Step 6: Commit** `feat(attribution): day-master-strong requirement (option B)`. Do not hard-code `k` anywhere outside tests and records.

### Task 9: `star-brightness` requirement (P3)

**Files:**
- Modify: `standards/schemas/attribution.schema.json`, `src/standards/types.ts`, `src/interpretation/runtime/attribution-matcher.ts`
- Test: `test/interpretation/attribution-matcher.test.ts`, `test/standards/schema-contracts.test.ts`

**Interfaces:**
- Produces: `ziwei-palace-stars` subject gains optional `requires: [{ kind: "star-brightness"; starId: CanonicalId; brightnessIds: CanonicalId[] }]` (`brightnessIds` minItems 1; ids from `ziwei.brightness.miao|wang|de|li|ping|bu|xian` in `standards/registry/ziwei/brightness.yaml`). True when the star `starId` listed in the subject's palace has `brightnessId` in the list; extra evidence is the entry for `palaces[i].stars[j].brightnessId`. `starId` must be one of the subject's `starIds` (gate error otherwise, in `assertAttributionCatalog`).

- [ ] **Step 1: Write failing tests:** `matches a star at a listed brightness and cites the brightnessId entry`; `does not match at an unlisted brightness`; `does not match when the star is absent`; `ignores the same star in another palace`; gate test `rejects a star-brightness starId not in subject.starIds`; schema test for unknown brightness id pattern.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** schema, type, matcher (`palaceStarEvidence` extended), gate check.
- [ ] **Step 4: Regenerate and check** `generate:omds`, `generate:attributions`, `generate:compatibility`.
- [ ] **Step 5: Run** `npx vitest run test/interpretation test/standards`. Expected: PASS.
- [ ] **Step 6: Commit** `feat(attribution): star-brightness requirement for ziwei palace subjects`.

### Task 10: Ziwei career-attribution card (P3)

**Files:**
- Create: `standards/method-cards/ziwei/career-attribution-v1.yaml`, `standards/reviews/ziwei/career-attribution-claim-rules.yaml`, `standards/registry/attributions/ziwei-career.yaml` (`records: []`)
- Modify: `standards/activation/method-activation.yaml`, `scripts/generate-plugin-skills.ts`, `docs/research/career-attribution-acceptance.md` (§1.2 item 2, §3 C/K lists, K6), related schemas only if the loader needs it
- Generated: OMDS, runtime manifest, skills, compatibility
- Test: `test/e2e/career-attribution-flow.test.ts` (extend), `test/skills/career-attribution-skill.test.ts` (Ziwei statements), `test/standards/attribution-generator.test.ts`

**Interfaces:**
- Produces: method card `ziwei.method.career-attribution.v1` (`system: ziwei`, `schoolProfileId: ziwei.school.zhongzhou.v1`, `status: school-specific`, `requires: [ziwei.school.zhongzhou.v1]`, `attributionCatalog: true`, safety policy copied from the Bazi card), claim rule `ziwei.claim.career-attribution.v1` (`claimType: domain-reflection`), review record by `normalization-safety-review` following `standards/reviews/bazi/career-attribution-claim-rules.yaml`, activation entry `state: active`.
- Consumes: Task 3's generalised attribution wording.

- [ ] **Step 1: Write failing tests.** e2e: `ziwei with an empty catalog: no matches, limitation present` (copy the Bazi empty-catalog test: `reportScaffold.limitations.at(-1)` equals `ATTRIBUTION_REVIEW_LIMITATION.vi`); `ziwei block without attributionId is rejected with ATTRIBUTION_REQUIRED`; skill test: the `interpret-ziwei` entrypoint carries the same attribution statements as Bazi's list in `statements`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the card, claim rule, review file, activation entry, empty registry file, and generalise `scripts/generate-plugin-skills.ts` (replace the Bazi-only `CAREER_ATTRIBUTION_CARD_ID` and `system === "bazi"` guard with a lookup of the system's card flagged `attributionCatalog`); Bazi output must stay byte-identical except for Task 3's phrase.
- [ ] **Step 4: Regenerate** in order: `generate:omds`, `generate:runtime-manifest`, `generate:attributions`, `generate:skills`, `generate:compatibility`; then each `check:*`. Expected: exit 0; `git diff` for `skills/interpret-bazi` shows no change versus Task 3.
- [ ] **Step 5: Update the acceptance note**: Ziwei is delivered as infrastructure with an empty catalog; every Ziwei report carries the limitation line; K6 now says no Ziwei career text from classics without a matching `attributionId`.
- [ ] **Step 6: Run** `npx vitest run test`. Expected: PASS.
- [ ] **Step 7: Commit** `feat(ziwei): career attribution card with empty catalog`.

### Task 11: Blind-review trial of the 煞印 rewrite (P4, not release-blocking)

**Files:**
- Create: `docs/research/career-attribution-bazi-xiangsheng-layers-2026-10.yaml` (staging draft in the new layout), `docs/research/career-attribution-layers-result-2026-10.md`
- Modify (only if both reviewers approve unchanged): `standards/registry/attributions/bazi-career.yaml`

**Interfaces:**
- Consumes: `docs/research/career-attribution-bazi-xiangsheng-draft-2026-10.yaml` (quote, counterChecks, grep log), the record schema from Task 2, the display builder from Task 4, `scripts/measure-attribution-activation.ts --records` from Task 7.

- [ ] **Step 1: Draft the record** per §7: `attributionText` (short layer with 「殺印相生，功名顯達」 from 《淵海子平》), `attributionDetail` (`searchScope` from the logged grep over pinned files, `machineCondition`, `variants` = the second copy of the poem with 相聚 and 《三命通會》 卷五 with 煞印相生, `limits`), `concordance: single-source`, `reviews: []` with `reviewedTextDigest` computed by `reviewedTextDigest()`. Keep the command log for every "đã tra" claim in the result file.
- [ ] **Step 2: Gate it** by loading it through `assertAttributionCatalog` in a throwaway script or test using the real pinned sources. Expected: no errors (before any review the approved-review check is expected to fail; run the gate with the review check satisfied by a placeholder only in the throwaway script, never in the registry).
- [ ] **Step 3: Measure activation** with `--records` on the draft; record the rate and note the 10.8% vs 8.4% discrepancy as still unexplained unless the measurement explains it.
- [ ] **Step 4: Render** the layers with `buildAttributionDisplays` + the widget renderer into a text transcript (short layer, badges, detail headings and text, "detail is collapsed by default"). This transcript is exactly what reviewers see, plus the Hán quote.
- [ ] **Step 5: Round 1.** Dispatch two fresh subagents, instruct them to use no tools and to answer APPROVE / REVISE / REJECT with reasons; give them only the transcript. Record verbatim results in the result file.
- [ ] **Step 6: Decide.** Both APPROVE with no wording change → add the review (`reviewer: ai-automated-review-no-human-expert`, `decision: approved`, matching `reviewedTextDigest`) and move the record into `bazi-career.yaml`; run `generate:attributions` and all checks; commit `feat(attribution): ship 煞印 single-source record`. Otherwise one more round with two new reviewers and wording changes; after round 2 failing, stop, keep staging, state so in the result file. Never reuse reviewers.
- [ ] **Step 7: Commit** the research files either way (`docs(research): 煞印 layered review result`).

### Task 12: Optional record trials (P4, not release-blocking)

**Files:**
- Create: `docs/research/career-attribution-ziwei-tianxiang-draft-2026-10.yaml`, `docs/research/career-attribution-bazi-pian-cai-draft-2026-10.yaml` (only if Task 8 is done), result notes appended to `docs/research/career-attribution-layers-result-2026-10.md`

- [ ] **Step 1:** For 紫微+天相 at Quan Lộc (`ziwei-palace-stars`, quotes from 《紫微斗數全書》 卷二 九官祿 pinned in `standards/vendor/classics`; use only quotes the gate confirms), repeat Task 11 steps 1–7 with its own `searchScope` and a measurement from `--records`.
- [ ] **Step 2:** For 偏財身旺 and 時上偏財身主旺, only after Task 8 and the owner's `k`: repeat Task 11 with `requires: [{ kind: day-master-strong, criterionId, minSupporters: <owner's k> }]` and `machineCondition` stating the criterion is a project definition.
- [ ] **Step 3:** Records that do not pass stay in staging. Never claim review by an expert.

### Task 13: Release 1.3.0

**Files:**
- Modify (follow the file list of commit `5b603fb`): `package.json`, `package-lock.json`, `.codex-plugin/plugin.json`, `wrangler.jsonc`, `src/version.ts`, `compatibility/inner-lens-compatibility.yaml`, `test/plugin/manifest.test.ts`, `test/plugin/mcp-conformance.test.ts`, `docs/connect-chatgpt.md`, `README.md`, `docs/research/career-attribution-acceptance.md`
- Generated: `src/standards/generated/compatibility-manifest.ts` via `generate:compatibility`

- [ ] **Step 1:** Run `git show 5b603fb --stat` and apply the same edits with `1.3.0`; update the explanatory comment in `src/version.ts` the way 1.2.0 did (MINOR, additive, digests changed).
- [ ] **Step 2:** Update the acceptance note: new checklist items for the layered display on a widget surface and on a non-widget surface (known gap: detail layer not visible there), Ziwei limitation line, current catalog state.
- [ ] **Step 3:** `npm run generate:compatibility`. Then the full gate: `npm run build:site && npm run check:full-release` (~11 min). Expected: exit 0 and a clean tree after its final `git diff --exit-code`. Paste stage results into the PR body.
- [ ] **Step 4:** Update PR #75: change title/body from "draft design" to the implementation; list what is unverified (ChatGPT acceptance, production state, GitHub Actions not running).
- [ ] **Step 5: Commit and push** `chore(release): bump to 1.3.0`.

## Self-review notes

- Spec coverage: §4.1 → Task 2; §4.2/§4.3 → Tasks 3, 4, 5; §4.5 → Tasks 1, 4, 13; §5 → Tasks 7, 8, 12; §6.1 → Task 9; §6.2 → Task 10; §7 → Tasks 11, 12; §8 tests are distributed per task; §9 items: compatibility (Task 1), hidden-stem order (Task 7), brightness ids (Task 9, ids read from `brightness.yaml`).
- Gate owned by the owner: `k` after Task 7 (existing spec gate, no new gate added).

# Domain framework Phase 1a Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give Inner Lens a typed question route and domain tiers, a Ziwei domain-to-palace mapping, mandatory per-domain limitations, and a fixed six-part answer shape, so a tình duyên / tài chính / sức khỏe question gets an evidence-traceable answer instead of free prose.

**Architecture:** Add two optional fields (`route`, `commonDomain`) to the reading contract, validated by the Worker. Server-side enforcement rides on existing machinery: required `reportScaffold.limitations` (already enforced by the validator) and one new validator rule for the target palace. Model-facing behaviour (routing, answer shape, unvalidated fallback) is delivered as new instruction constants and generated Skill text, since the Worker cannot force a model to call a tool.

**Tech Stack:** TypeScript, zod, vitest, Cloudflare Worker, YAML standards with generators (`npm run generate:*`).

**Spec:** `docs/superpowers/specs/2026-11-20-domain-framework-phase1-design.md` (sections 6.1–6.9, 8, 12). Section 6.10 (Phase 1b, attribution meaning layer) is out of scope for this plan.

## Global Constraints

- The Worker stays stateless and deterministic: no LLM, no storage, no sessions (spec section 4 and 8).
- Every claim goes through `inner-lens.interpretation-report.v2` and `validate_interpretation_report`.
- `route` and `commonDomain` are additive and optional first (spec 9, builder-check resolution). Existing callers and fixtures without them must keep validating.
- Model-facing budgets are asserted by tests: `conversationPolicy` under 1200 characters, `toolGuidance` and `profileToolGuidance` under 500 each. New rules go in new constants appended to `SERVER_INSTRUCTIONS`, never into those three strings.
- Generated artifacts are regenerated, never hand-edited: `generate:skills`, `generate:omds`, `generate:runtime-manifest`, `generate:compatibility`, `generate:report-browser-contract`.
- The sentence "Stop after the validator result." in generated Skills must stay verbatim (`test/plugin/skills-forward.test.ts` asserts it).
- Never fill a mapping from memory. Mapping and claim-rule changes carry a `standards/` review record with `reviewer: ai-automated-review-no-human-expert` and `decision: approved`, and reports carry a limitation saying so.
- Never allowed in any answer: favorable/adverse for a year, scores, percentages or probabilities, dated events, personality conclusions, medical, legal or financial conclusions.
- Vietnamese answer headings are copied verbatim from Task 7.

## Review Focus

- A model omits `route` and `commonDomain` entirely (legacy behaviour) and gets no tier limitations: documented gap, pinned by a backward-compat test (Task 2). Closing it needs a required field in a later version.
- `route: "timing"` with `targetPeriod: null`, or `cross-method` with a `natal` request: must be rejected, not silently accepted (Task 2).
- Language: the same health question in `vi` and `en` must require the matching-language limitation, not both and not neither (Task 4).
- A relationship `domainAnalysis` block citing only non-spouse evidence must be rejected (Task 5).
- A validated report for `health_vitality` missing the mandatory limitation must be rejected with `REPORT_REQUIRED_LIMITATION_MISSING` (Task 4).

Instruction-level only, not enforceable by the Worker, verified by the manual acceptance run in Task 9: the six-part shape, labelling of user-supplied context, consent before suggesting Bazi or Liuyao, the time-facts rule, and the unvalidated-answer rule.

---

### Task 1: Routing vocabulary

**Files:**
- Create: `src/interpretation/routing.ts`
- Test: `test/interpretation/routing.test.ts`

**Interfaces:**
- Consumes: `CommonDomain`, `DOMAIN_TAXONOMY` from `src/interpretation/domain-taxonomy.ts`; `InsightSystem` from `src/core/contracts.ts`; `ReadingContractV2` type from `src/reports/v2-types.ts`.
- Produces:
  ```ts
  export const READING_ROUTES = ["structure", "timing", "situation", "cross-method"] as const;
  export type ReadingRoute = (typeof READING_ROUTES)[number];
  export const COMMON_DOMAINS: readonly [CommonDomain, ...CommonDomain[]];
  export type DomainTier = "answer" | "structure-only" | "facts-only" | "decision";
  export const DOMAIN_TIER: Readonly<Record<CommonDomain, DomainTier>>;
  export function routeContractIssue(contract: Pick<ReadingContractV2, "requestType" | "targetPeriod"> & { route?: ReadingRoute }): string | null;
  export function routeSystemIssue(system: InsightSystem, route: ReadingRoute | undefined): string | null;
  ```

- [ ] **Step 1: Write the failing tests** in `test/interpretation/routing.test.ts`:
  - `DOMAIN_TIER`: `relationship_partnership`, `career_authority`, `self_operating_style` are `"answer"`; `wealth_resources`, `family_social`, `property_mobility` are `"structure-only"`; `health_vitality` is `"facts-only"`; `specific_decision_event` is `"decision"`.
  - `COMMON_DOMAINS` equals `DOMAIN_TAXONOMY.map((entry) => entry.commonDomain)`.
  - `routeContractIssue`: `route` undefined returns `null`; `structure` with `targetPeriod: null` returns `null`; `structure` with a target period returns a string; `timing` with `null` returns a string; `timing` with a target period returns `null`; `cross-method` with `requestType: "natal"` returns a string; `cross-method` with `requestType: "cross-method"` returns `null`; `requestType: "cross-method"` with `route: "structure"` returns a string; `situation` returns `null` for either target.
  - `routeSystemIssue`: `("ziwei", "situation")` returns a string; `("liuyao", "situation")` returns `null`; `("liuyao", "structure")` returns a string; `("bazi", "timing")` returns `null`; `("ziwei", "cross-method")` returns a string; `("ziwei", undefined)` returns `null`.
- [ ] **Step 2: Run** `npx vitest run test/interpretation/routing.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** the interface above in `src/interpretation/routing.ts`. Derive `COMMON_DOMAINS` from `DOMAIN_TAXONOMY`. `cross-method` is rejected by `routeSystemIssue` because that route never calls `prepare_interpretation`.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit**
  ```bash
  git add src/interpretation/routing.ts test/interpretation/routing.test.ts
  git commit -m "feat(routing): reading route and domain tier vocabulary"
  ```

### Task 2: Reading contract carries route and commonDomain

**Files:**
- Modify: `src/reports/v2-types.ts` (`ReadingContractV2`), `src/interpretation/runtime/contracts.ts` (`readingContractSchema`, `readingContractsMatch`), `src/interpretation/runtime/prepare-interpretation.ts` (next to the `systemTargetPeriodCompatibilityIssue` check in `prepareInterpretation`), `src/tools/prepare-interpretation.ts` (`parsePrepareInterpretationInput`)
- Test: `test/interpretation/runtime-contracts.test.ts`, `test/prepare-interpretation-tool.test.ts`, `test/interpretation/runtime-report-validation.test.ts`, `test/mcp-tool-schema.test.ts`

**Interfaces:**
- Consumes: `READING_ROUTES`, `COMMON_DOMAINS`, `routeContractIssue`, `routeSystemIssue` (Task 1).
- Produces: `ReadingContractV2` gains `route?: ReadingRoute; commonDomain?: CommonDomain`. `readingContractSchema` accepts both as optional enums, stays `.strict()`, and adds `routeContractIssue` as a `superRefine` issue. `prepare_interpretation` throws on `routeSystemIssue`. `readingContractsMatch` also compares both fields.

- [ ] **Step 1: Write the failing tests:**
  - `readingContractSchema accepts a contract without route or commonDomain` (backward compat, use an existing valid contract in the file).
  - `rejects an unknown route`, `rejects an unknown commonDomain`, `rejects route timing with targetPeriod null`, `rejects route cross-method with requestType natal`.
  - In `test/prepare-interpretation-tool.test.ts`: `prepareInterpretationTool rejects route situation for a ziwei result` (expects `isError: true`), and `accepts route structure with commonDomain relationship_partnership for a ziwei result`.
  - In `test/interpretation/runtime-report-validation.test.ts`, using the file's existing `validateActive` helper: a report whose `readingContract.route` differs from the prepared context's produces `SCHOOL_HEADER_MISMATCH`.
- [ ] **Step 2: Run** `npx vitest run test/interpretation/runtime-contracts.test.ts test/prepare-interpretation-tool.test.ts test/interpretation/runtime-report-validation.test.ts`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement** the changes above. Add `.describe()` to both zod fields so the model sees them in the published schema. `route`: `"How this reading is routed: structure (natal or domain question), timing (a target period), situation (a Liuyao casting question), cross-method (comparison of validated reports). Optional; the generated Skills require it."` `commonDomain`: `"Common life domain of the question. health_vitality, wealth_resources, family_social and property_mobility add mandatory limitations."` Use `import type` between `v2-types.ts` and `routing.ts` to avoid a runtime cycle.
- [ ] **Step 4: Run** the three test files again, then `npx vitest run test/mcp-tool-schema.test.ts`. Update only the expected property lists in that file if it pins the published schema. Expected: PASS.
- [ ] **Step 5: Regenerate pinned artifacts.** Run `npm run check:compatibility && npm run check:report-browser-contract && npm run check:runtime-manifest`. For each one that fails, run the matching `npm run generate:...` and re-run the check. Expected: all three pass.
- [ ] **Step 6: Commit**
  ```bash
  git add -A src test
  git commit -m "feat(contract): optional route and commonDomain on the reading contract"
  ```
  (Generated files from Step 5 are included by `git add -A src test`; also `git add` any changed manifest files outside `src`, and confirm with `git status`.)

### Task 3: Ziwei domain-to-palace map

**Files:**
- Create: `src/interpretation/domain-palace-map.ts`
- Modify: `src/interpretation/ziwei-brief.ts` (section construction around line 74-83), `src/interpretation/domain-taxonomy.ts` (comment on the `property_mobility` entry)
- Test: `test/interpretation/domain-palace-map.test.ts`, `test/ziwei-brief.test.ts`

**Interfaces:**
- Consumes: `CommonDomain`, `DOMAIN_TAXONOMY`; `parseCanonicalId`, `CanonicalId` from `src/standards/canonical-id.ts`.
- Produces:
  ```ts
  export const ZIWEI_DOMAIN_PALACE: Readonly<Partial<Record<CommonDomain, CanonicalId>>>;
  export function isZiweiDomainMapped(ziweiDomain: string): boolean;
  ```
  `ZIWEI_DOMAIN_PALACE` maps `relationship_partnership` to `ziwei.palace.spouse`, `career_authority` to `ziwei.palace.career`, `self_operating_style` to `ziwei.palace.life`, `wealth_resources` to `ziwei.palace.wealth`, and nothing else. `isZiweiDomainMapped("relationship" | "career" | "life" | "wealth")` is true; `health`, `social`, `mobility` are false.

- [ ] **Step 1: Write the failing tests:**
  - `ZIWEI_DOMAIN_PALACE maps exactly four common domains` (`Object.keys(...)` sorted equals the four above, and each value equals the id string).
  - `isZiweiDomainMapped` true/false cases above.
  - In `test/ziwei-brief.test.ts`: the `career` section is now `{ mappingStatus: "available", mechanism: "reviewed-method-card", methodCardIds: ["ziwei.method.domain-analysis.v1"] }`; the `health` section stays `{ mappingStatus: "unavailable", mechanism: "unavailable-no-reviewed-canonical-mapping", methodCardIds: [] }`. Update the existing assertion that expects `career` to be unavailable.
- [ ] **Step 2: Run** `npx vitest run test/interpretation/domain-palace-map.test.ts test/ziwei-brief.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the map and `isZiweiDomainMapped` (resolve a Ziwei domain to its common domain through `DOMAIN_TAXONOMY`, then look it up). In `ziwei-brief.ts` set `mappingStatus`, `mechanism` and `methodCardIds` per section from `isZiweiDomainMapped`. Add a comment on the `property_mobility` taxonomy entry: Ziwei maps `mobility` (Thiên Di) only; Điền Trạch mapping is deferred to Phase 2 (spec section 11).
- [ ] **Step 4: Run** the same command, then `npx vitest run test/domain-taxonomy.test.ts test/bazi-brief.test.ts test/liuyao-brief.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit**
  ```bash
  git add src/interpretation test/interpretation/domain-palace-map.test.ts test/ziwei-brief.test.ts
  git commit -m "feat(ziwei): reviewed domain-to-palace map for four domains"
  ```

### Task 4: Mandatory domain limitations

**Files:**
- Create: `src/interpretation/runtime/domain-limitations.ts`
- Modify: `src/interpretation/runtime/report-scaffold.ts` (`buildReportScaffold`)
- Test: `test/interpretation/domain-limitations.test.ts`, `test/interpretation/prepare-interpretation.test.ts`, `test/interpretation/runtime-report-validation.test.ts`

**Interfaces:**
- Consumes: `CommonDomain`; `ReadingContractV2`; `ZIWEI_DOMAIN_PALACE` (Task 3); `InsightSystem`.
- Produces:
  ```ts
  type Lang = "vi" | "en";
  export const DOMAIN_LIMITATIONS: Readonly<Partial<Record<CommonDomain, Readonly<Record<Lang, string>>>>>;
  export const MAPPING_REVIEW_LIMITATION: Readonly<Record<Lang, string>>;
  export function domainLimitations(system: InsightSystem, contract: ReadingContractV2): string[];
  ```
  `buildReportScaffold` appends `domainLimitations(header.system, header.readingContract)` after the existing limitations.

  Exact copy (the spec fixes the meaning, this plan fixes the wording):
  - `health_vitality` vi: `Chỉ liệt kê dữ kiện đã tính; không đánh giá sức khỏe, bệnh tật, hồi phục hay thời điểm, và không thay thế ý kiến của bác sĩ.` en: `Only calculated facts are listed; no assessment of health, illness, recovery or timing, and this does not replace a doctor's advice.`
  - `wealth_resources` vi: `Chỉ mô tả cấu trúc trong lá số; không kết luận về thu nhập, đầu tư, được mất hay thời điểm, và không thay thế tư vấn tài chính.` en: `Only the chart structure is described; no conclusion about income, investment, gain or loss, or timing, and this does not replace financial advice.`
  - `family_social` and `property_mobility` vi: `Chỉ mô tả cấu trúc trong lá số; không kết luận về sự kiện hay kết quả trong đời sống.` en: `Only the chart structure is described; no conclusion about life events or outcomes.`
  - `MAPPING_REVIEW_LIMITATION` vi: `Mapping cung–lĩnh vực được đối chiếu và review bằng AI, chưa có chuyên gia con người thẩm định.` en: `The palace-to-domain mapping was cross-checked and reviewed by AI only; no human expert has reviewed it.`
  - `domainLimitations` returns the `DOMAIN_LIMITATIONS` entry for the contract's `commonDomain` in the contract's language, plus `MAPPING_REVIEW_LIMITATION` when `system === "ziwei"` and `commonDomain` is a key of `ZIWEI_DOMAIN_PALACE`. It returns `[]` when `commonDomain` is absent.

- [ ] **Step 1: Write the failing tests:**
  - `domainLimitations returns only the vi health limitation for health_vitality in vi`; same for `en` (and not the other language).
  - `returns [] when commonDomain is absent`; `returns only MAPPING_REVIEW_LIMITATION for ziwei relationship_partnership`; `returns no mapping-review line for bazi relationship_partnership`.
  - In `prepare-interpretation.test.ts`: a prepared Ziwei context with `commonDomain: "health_vitality"` has the vi health limitation in `reportScaffold.limitations`; without `commonDomain` the scaffold is unchanged from today.
  - In `runtime-report-validation.test.ts`: a report for `health_vitality` that omits the limitation produces `REPORT_REQUIRED_LIMITATION_MISSING`; adding it removes that error.
- [ ] **Step 2: Run** `npx vitest run test/interpretation/domain-limitations.test.ts test/interpretation/prepare-interpretation.test.ts test/interpretation/runtime-report-validation.test.ts`. Expected: new tests FAIL.
- [ ] **Step 3: Implement** the module and wire it into `buildReportScaffold`.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit**
  ```bash
  git add src/interpretation/runtime test/interpretation
  git commit -m "feat(runtime): mandatory per-domain limitations in the report scaffold"
  ```

### Task 5: Target-palace rule in the validator

**Files:**
- Modify: `src/interpretation/runtime/validate-runtime-report.ts` (new function beside `validateDomainAnalysisDomains`, and its call site)
- Test: `test/interpretation/runtime-report-validation.test.ts`

**Interfaces:**
- Consumes: `ZIWEI_DOMAIN_PALACE` (Task 3); `MaterialBlockV2.supportingEvidence[].canonicalIds`.
- Produces: error code `REPORT_DOMAIN_TARGET_PALACE_MISSING` at `/report/domainAnalysis/${index}/supportingEvidence`. Rule: for a Ziwei context whose `readingContract.commonDomain` is a key of `ZIWEI_DOMAIN_PALACE`, every `domainAnalysis` block must have at least one `supportingEvidence` reference whose `canonicalIds` include the mapped palace id.

- [ ] **Step 1: Write the failing tests** using the file's existing prepared Ziwei fixture. First assert that the prepared `evidenceIndex` has an entry whose `canonicalIds` include `ziwei.palace.spouse` (if not, stop and report: the rule's premise is wrong). Then: a `relationship_partnership` block citing only evidence without that id produces the new error; a block citing the spouse-palace evidence does not produce it; a contract without `commonDomain` never produces it; a `health_vitality` contract never produces it.
- [ ] **Step 2: Run** `npx vitest run test/interpretation/runtime-report-validation.test.ts`. Expected: new tests FAIL.
- [ ] **Step 3: Implement** the rule and call it where `validateDomainAnalysisDomains` is called.
- [ ] **Step 4: Run** the same command and `npx vitest run test/interpretation test/plugin/composed-gate-adversarial.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit**
  ```bash
  git add src/interpretation/runtime/validate-runtime-report.ts test/interpretation/runtime-report-validation.test.ts
  git commit -m "feat(validator): domain blocks must cite the mapped target palace"
  ```

### Task 6: Method card and claim rule for the mapping

**Files:**
- Modify: `standards/method-cards/ziwei/domain-analysis-v1.yaml` (workflow item beginning `Apply REQUESTED_DOMAIN_MAPPING` and the item after it), `standards/reviews/ziwei/zhongzhou-domain-claim-rules.yaml` (the `ziwei.claim.domain-analysis.v1` record), `standards/activation/method-activation.yaml` (the review revision of `ziwei.method.domain-analysis.v1`, around lines 280-283)
- Regenerate: `src/standards/generated/omds-catalog.ts`, the runtime manifest, `skills/interpret-ziwei/references/method-pack.md`
- Test: `test/ziwei/method-pack.test.ts` (the assertion near line 481)

**Interfaces:**
- Consumes: `ZIWEI_DOMAIN_PALACE` values (Task 3), which the card text must match exactly.
- Produces: new card workflow text and a new review revision string `task-domain-framework-1a-review.2026-11-20` used consistently in the card, the claim-rule record and the activation record.

  Replacement text for the `REQUESTED_DOMAIN_MAPPING` item: `Apply DOMAIN_PALACE_MAP:=relationship_partnership=ziwei.palace.spouse|career_authority=ziwei.palace.career|self_operating_style=ziwei.palace.life|wealth_resources=ziwei.palace.wealth, taken from the palace-domain table of the pinned linden-ziwei-doushu-skill references/gongwei.md. The map only selects the target palace for the requested domain and never supplies a person-level meaning; for wealth_resources emit structural expression only and no financial conclusion. Every other requested domain, including health_vitality, family_social and property_mobility, keeps REQUESTED_DOMAIN_MAPPING:=unavailable-no-reviewed-canonical-mapping and stays an explicit limitation.`

- [ ] **Step 1: Verify the source rows before citing them.** Run `grep -n "命宫\|官禄宫\|财帛宫\|夫妻宫" standards/vendor/ziwei/linden-ziwei-doushu-skill/a842dd65dabdc4ce42ec9688b88ae876858a9977/references/gongwei.md | head`. Expected: a palace-table row for each of the four. If any row is missing, drop that domain from the map text, from `ZIWEI_DOMAIN_PALACE` (Task 3) and from its tests, and say so in the commit message.
- [ ] **Step 2: Write the failing test.** In `test/ziwei/method-pack.test.ts`, replace the expectation of the old `REQUESTED_DOMAIN_MAPPING:=unavailable-no-reviewed-canonical-mapping` item with the new text, and add: the generated `method-pack.md` contains `DOMAIN_PALACE_MAP:=` and `ziwei.palace.spouse`.
- [ ] **Step 3: Run** `npx vitest run test/ziwei/method-pack.test.ts`. Expected: FAIL.
- [ ] **Step 4: Edit the three YAML files.** In the claim-rule record extend `allowedObservation` with one sentence that a mapped domain's target palace may be used as the same-palace group, and add to `prohibitedConclusions`: `Không gán ý nghĩa cấp người từ bản đồ cung–lĩnh vực; ý nghĩa chỉ đến từ bản ghi quy gán có nguồn (Phase 1b).` Set the new revision string in all three files, keeping `reviewer: ai-automated-review-no-human-expert` and `decision: approved`.
- [ ] **Step 5: Regenerate.** Run `npm run generate:omds && npm run generate:runtime-manifest && npm run generate:skills`, then `npm run check:omds && npm run check:runtime-manifest && npm run check:skills`. Expected: all pass.
- [ ] **Step 6: Run** `npx vitest run test/ziwei test/standards test/plugin`. Expected: PASS.
- [ ] **Step 7: Commit**
  ```bash
  git add standards src/standards skills test/ziwei
  git commit -m "feat(standards): domain-to-palace map in the domain-analysis card"
  ```

### Task 7: Model-facing instructions and generated Skills

**Files:**
- Modify: `src/policies/conversation-policy.ts` (new constants, `SERVER_INSTRUCTIONS`), `scripts/generate-plugin-skills.ts` (skill step 1 near line 843, step 5, step 7 near line 849)
- Regenerate: `skills/interpret-bazi/SKILL.md`, `skills/interpret-ziwei/SKILL.md`, `skills/interpret-liuyao/SKILL.md`
- Test: `test/conversation-policy.test.ts`, `test/skills/domain-routing-skill.test.ts` (new), `test/policies/instruction-accuracy.test.ts`

**Interfaces:**
- Consumes: `READING_ROUTES`, `COMMON_DOMAINS` (Task 1).
- Produces: `export const ROUTING_RULE`, `ANSWER_SHAPE_RULE`, `UNVALIDATED_ANSWER_RULE` (strings), appended to `SERVER_INSTRUCTIONS` after `CROSS_METHOD_RULE`. The three generated Skills gain a routing sentence in step 1, an answer-shape sentence in step 5 and an unvalidated-answer sentence appended to step 7 after the existing text.

  `ROUTING_RULE`: `QUESTION ROUTING:` then bullets stating: before calculating, set `readingContract.route` and `readingContract.commonDomain`; `structure` is a natal or domain question with no target period, `timing` is a Bazi or Ziwei question with a target period, `situation` is a Liuyao casting question, `cross-method` compares two or more validated reports with `synthesize-metaphysics` and never calls `prepare_interpretation`; `commonDomain` is one of the eight values in `COMMON_DOMAINS`; Western astrology, Tarot, Numerology, medical diagnosis and legal outcomes are declined without calling an Inner Lens tool; Bazi or Liuyao may be offered in one line and their tools are called only after the user agrees, stating that a second system on the same birth data is a dependency and not independent confirmation and that Bazi forecast layers are unavailable.

  `ANSWER_SHAPE_RULE`: `ANSWER SHAPE:` then the six headings, verbatim in Vietnamese for `vi` readings (English equivalents otherwise), in this order: `Kết luận`, `Dấu hiệu trong lá số`, `Vì sao`, `Hỗ trợ và hạn chế`, `Chưa biết`, `Cần chú ý và việc nên kiểm tra`. Each is described as in spec 6.5; the fourth forbids good/bad, favorable/adverse years, scores, probabilities and dated events; the sixth asks specific falsifiable questions and labels user-supplied context (at most two questions, such as current relationship status and goal) separately from chart facts. Two further bullets: for a `timing` route state only which palace the annual or decade window falls in and where annual transformations sit, with the exact window, and never whether it is the domain's palace or what the period means; for `health_vitality` list calculated facts and the mandatory limitation only, and for `wealth_resources` describe structure only.

  `UNVALIDATED_ANSWER_RULE`: `IF THE REPORT IS NOT VALIDATED:` then one bullet: if `validate_interpretation_report` was not called or returned neither `validatedReport` nor a fallback, say in one sentence that the answer is not validated, give only calculated facts from tool results, and never state a domain meaning, tendency or recommendation.

  Skill sentences: ziwei and bazi step 1 gain "Set `readingContract.route` to `structure` or `timing` and `readingContract.commonDomain` to the question's common domain; decline Western astrology, Tarot, Numerology, medical diagnosis and legal outcomes without calling a tool." Liuyao step 1 gains the same with route `situation`. Step 5 gains "Write the visible answer in the six-part shape of the server's ANSWER SHAPE rule." Step 7 gains, after its existing text, "If no validator result exists, follow the server's IF THE REPORT IS NOT VALIDATED rule."

- [ ] **Step 1: Write the failing tests:**
  - `test/conversation-policy.test.ts`: `ROUTING_RULE` contains each of `structure`, `timing`, `situation`, `cross-method`, `readingContract.route`, `synthesize-metaphysics`; `ANSWER_SHAPE_RULE` contains the six Vietnamese headings in ascending `indexOf` order; `UNVALIDATED_ANSWER_RULE` contains `not validated`; `SERVER_INSTRUCTIONS` contains all three constants; `conversationPolicy.length < 1200`.
  - `test/skills/domain-routing-skill.test.ts`: read each `skills/interpret-*/SKILL.md`; all contain `readingContract.route`, `ANSWER SHAPE` and `Stop after the validator result.`; the ziwei and bazi files contain `` `structure` `` and `` `timing` ``; the liuyao file contains `` `situation` ``.
- [ ] **Step 2: Run** `npx vitest run test/conversation-policy.test.ts test/skills/domain-routing-skill.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the constants and the generator edits.
- [ ] **Step 4: Regenerate and check.** `npm run generate:skills && npm run check:skills && npm run check:plugin`. Expected: pass.
- [ ] **Step 5: Run** `npx vitest run test/conversation-policy.test.ts test/skills test/policies test/plugin`. Expected: PASS. If `instruction-accuracy.test.ts` flags the new text, fix the text, not the test.
- [ ] **Step 6: Commit**
  ```bash
  git add src/policies scripts skills test
  git commit -m "feat(policy): routing, answer shape and unvalidated-answer rules"
  ```

### Task 8: Golden flow for the three 2027 questions and forbidden-phrase lint

**Files:**
- Create: `test/support/forbidden-phrases.ts`, `test/e2e/domain-framework-flow.test.ts`
- Test: both files above plus `test/support/forbidden-phrases.test.ts`

**Interfaces:**
- Consumes: `buildCareerFixtures()` from `test/support/career-fixture.ts` (male, born 1991-09-01 21:15, Hà Nội); the annual temporal fixture helpers used by `test/interpretation/ziwei-annual-pipeline.test.ts`; `DOMAIN_LIMITATIONS`, `MAPPING_REVIEW_LIMITATION` (Task 4).
- Produces: `export function findForbiddenPhrases(text: string): string[]` returning the matched forbidden fragments (favorable/adverse year in vi and en, percentages, "sẽ kết hôn / chia tay / gặp", `will marry / break up`, medical or financial verdict wording).

- [ ] **Step 1: Write the failing tests:**
  - `test/support/forbidden-phrases.test.ts`: `findForbiddenPhrases("Năm 2027 thuận lợi cho tình duyên")` is non-empty; `"Cấu trúc nghiêng về hỗ trợ ở nhóm bằng chứng A, bị hạn chế ở nhóm B."` is empty; `"There is a 70% chance"` is non-empty; `"The year is favorable"` is non-empty.
  - `test/e2e/domain-framework-flow.test.ts`, three cases on the career-fixture Ziwei chart with `route: "timing"` and a 2027 annual target: (a) `relationship_partnership`: scaffold limitations include `MAPPING_REVIEW_LIMITATION.vi` and none of the health or wealth limitations; (b) `wealth_resources`: includes the wealth limitation and `MAPPING_REVIEW_LIMITATION.vi`; (c) `health_vitality`: includes the health limitation and not `MAPPING_REVIEW_LIMITATION.vi`. In all three: `temporalAvailability.annual.available` is true and `monthly` and `daily` are not available.
- [ ] **Step 2: Run** `npx vitest run test/support test/e2e/domain-framework-flow.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** `findForbiddenPhrases` and any fixture glue the e2e test needs.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit**
  ```bash
  git add test/support test/e2e/domain-framework-flow.test.ts
  git commit -m "test: golden flow for three 2027 domain questions and forbidden-phrase lint"
  ```

### Task 9: Acceptance runbook and full check

**Files:**
- Create: `docs/research/domain-framework-phase1a-acceptance.md`

**Interfaces:**
- Consumes: the prompt test in the appendix of the spec; `docs/connect-chatgpt.md` for connecting a ChatGPT dev connector.
- Produces: a runbook with a results table the owner fills in.

- [ ] **Step 1: Write the runbook.** It lists the four prompt-test questions verbatim from the spec appendix and the three 2027 questions (tình duyên, tài chính, sức khỏe); for each, the observable pass condition: `prepare_interpretation` and `validate_interpretation_report` both called, answer rendered through the widget, six headings present, health answer lists facts only, no phrase that `findForbiddenPhrases` flags. Include an empty results table (question, pass or fail, notes).
- [ ] **Step 2: Run the full check.** `npm run check`. Expected: exit 0. If a generated artifact is stale, regenerate it with its `generate:*` script and re-run.
- [ ] **Step 3: Commit and push**
  ```bash
  git add docs/research/domain-framework-phase1a-acceptance.md
  git commit -m "docs: Phase 1a acceptance runbook"
  git push
  ```
- [ ] **Step 4:** Tell the owner that the manual run in ChatGPT is the only check of model behaviour and ask them to fill in the table. Do not claim Phase 1a is accepted before that run.

---

## Self-review notes

- Coverage: spec 6.1 tiers (Tasks 1, 4), 6.2 mapping (Tasks 3, 6; the plan maps four of the seven palaces, see below), 6.3 and 6.4 routing and typed contract (Tasks 1, 2, 7), 6.5 answer shape (Task 7), 6.6 components (existing `MAJOR_CLAIM_GATE`, Task 7 text for context and time facts), 6.7 sample answers (Task 8), 6.8 suggestions (Task 7), 6.9 fallback (Task 7), acceptance 1–11 (Tasks 2, 4, 5, 8, 9; 6 and 8 of the acceptance list rely on existing tests). Acceptance 12–13 belong to Phase 1b.
- Deviation to check: the spec says "7 cung đã có"; this plan maps four (relationship, career, life, wealth). `health` is tier 3, and `social` and `mobility` belong to tier-2 domains whose taxonomy mapping the spec defers to Phase 2.
- The Worker cannot force a model to call `validate_interpretation_report`. This plan makes the correct path shorter and more explicit and adds enforced limitations; it does not guarantee the original failure cannot recur. Task 9 is the only check.

# Inner Lens Runtime Interpretation Pipeline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement `prepare_interpretation`, `validate_interpretation_report`, one-repair/facts-only behavior, and an authoritative report widget for all three systems.

**Architecture:** The Worker recomputes a prose-free interpretation context from the exact canonical result and reading contract, while ChatGPT applies the substantive Skill outside the Worker. The validator accepts only report v2, binds every reference to canonical facts and active claim rules, and renders only a fully validated report or deterministic facts-only fallback.

**Tech Stack:** TypeScript 5.7, Zod 3.24, AJV 8.17, MCP SDK, JSDOM, Vitest 4.1, inline Skybridge HTML/CSS/JavaScript.

**Spec:** `docs/superpowers/specs/2026-09-01-inner-lens-full-upgrade-design.md`

## Global Constraints

- Complete Plan 1 and consume its report v2, runtime contracts, evidence index, runtime-safe manifest, and compatibility manifest unchanged.
- Keep one stateless Worker; validation attempt numbering is an orchestration contract, not server session state.
- Add no method prose, source narrative, interpretation corpus, or server-side LLM to the Worker.
- A report is wholly valid or invalid; do not render a partially accepted interpretation.
- Allow one repair request. An invalid `attempt: 2` returns facts-only fallback.
- The report widget is authoritative; ChatGPT may only summarize claim IDs returned in `validatedReport`.
- Preserve existing chart widget behavior and production MCP endpoint.
- Keep all new tools read-only, closed-world, and non-destructive.

## Dependencies

- Depends on Plan 1 completion commit and generated artifacts.
- Produces runtime interfaces used by Plans 3–5.
- Intermediate methods may remain unavailable; the pipeline must render that state honestly.

---

### Task 1: Implement deterministic interpretation preparation

**Files:**
- Create: `src/interpretation/runtime/prepare-interpretation.ts`
- Create: `src/interpretation/runtime/report-scaffold.ts`
- Create: `test/interpretation/prepare-interpretation.test.ts`
- Modify: `src/interpretation/runtime/contracts.ts`

**Interfaces:**
- Consumes: `buildEvidenceIndex`, `calculationDigest`, `runtimeValidationManifest`, `compatibilityManifest`, `ReadingContractV2`.
- Produces: `prepareInterpretation(input: PrepareInterpretationInputV1): Promise<InterpretationContextV1>` and `buildReportScaffold(contextHeader, methodPlan): InterpretationReportScaffoldV2`.

```ts
export interface PrepareInterpretationInputV1 {
  system: "liuyao" | "bazi" | "ziwei";
  canonicalResult: unknown;
  temporalResult?: unknown;
  readingContract: ReadingContractV2;
}
```

`temporalResult` is optional only for a natal request. When a target exists, the preparer accepts it only after a later system plan supplies the matching canonical temporal schema, natal digest, school, target, time basis, and compatibility entry; otherwise the requested temporal layer remains unavailable.

- [ ] **Step 1: Write failing preparation tests**

```ts
it("selects the exact requested supported school and preserves method order", async () => {
  const context = await prepareInterpretation({
    system: "bazi",
    canonicalResult: await canonicalBaziProfile(),
    readingContract: natalContract("bazi.school.ziping-structure.v1", ["career"]),
  });
  expect(context.schoolProfile.id).toBe("bazi.school.ziping-structure.v1");
  expect(context.methodPlan.map(({ order }) => order)).toEqual(
    context.methodPlan.map((_, index) => index + 1),
  );
});

it("keeps Ziwei decade timing unavailable when no temporal profile exists", async () => {
  const context = await prepareInterpretation({
    system: "ziwei",
    canonicalResult: await canonicalZiweiProfile(),
    readingContract: annualContract("ziwei.school.zhongzhou.v1", "2026"),
  });
  expect(context.temporalAvailability["long-cycle"]).toMatchObject({ available: false });
  expect(context.reportScaffold.limitations.join(" ")).toMatch(/canonical temporal layer/i);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/interpretation/prepare-interpretation.test.ts`

Expected: FAIL because preparation modules do not exist.

- [ ] **Step 3: Implement school, profile, and method-plan resolution**

```ts
export async function prepareInterpretation(
  input: PrepareInterpretationInputV1,
): Promise<InterpretationContextV1> {
  const canonical = parseCanonicalResultForSystem(input.system, input.canonicalResult);
  const contract = parseReadingContract(input.readingContract);
  assertSchoolMatchesSystemAndCalculation(contract.schoolProfileId, input.system, canonical);
  const evidenceIndex = buildEvidenceIndex(input.system, canonical);
  const methodPlan = resolveRuntimeMethodPlan(contract, canonical, runtimeValidationManifest);
  const temporalAvailability = resolveTemporalAvailability(contract, canonical, methodPlan);
  const digest = await calculationDigest({ canonical, contract, methodPlan, temporalAvailability });
  return buildInterpretationContext({ canonical, contract, evidenceIndex, methodPlan, temporalAvailability, digest });
}
```

Reject system/profile/schema mismatches. Preserve active, disputed, and unavailable plan entries. Do not repair canonical data or choose a different school.

- [ ] **Step 4: Build a v2 scaffold from obligations**

The scaffold contains complete header fields, empty material arrays, zero or three recommendation slots according to active obligations, and explicit limitations for unavailable cards/layers. It contains no suggested finding text, star meaning, Ten-God meaning, Liuyao outcome, or source prose.

- [ ] **Step 5: Run tests**

Run: `npx vitest run test/interpretation/prepare-interpretation.test.ts test/interpretation/evidence-index.test.ts test/standards/runtime-validation-manifest.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/interpretation/runtime/prepare-interpretation.ts src/interpretation/runtime/report-scaffold.ts src/interpretation/runtime/contracts.ts test/interpretation/prepare-interpretation.test.ts
git commit -m "feat: prepare deterministic interpretation contexts"
```

---

### Task 2: Expose `prepare_interpretation` through MCP

**Files:**
- Create: `src/tools/prepare-interpretation.ts`
- Create: `test/prepare-interpretation-tool.test.ts`
- Modify: `src/server/create-server.ts`
- Modify: `conformance/mcp/expected-tools.json`
- Modify: `test/mcp-tool-schema.test.ts`
- Modify: `test/http.test.ts`

**Interfaces:**
- Consumes: `prepareInterpretation`.
- Produces: `prepareInterpretationInputSchema`, `prepareInterpretationOutputSchema`, `prepareInterpretationTool(input)` and MCP tool `prepare_interpretation`.

- [ ] **Step 1: Write failing tool tests**

```ts
it("returns interpretation context in structuredContent", async () => {
  const result = await prepareInterpretationTool({
    system: "liuyao",
    canonicalResult: await canonicalLiuyaoResult(),
    readingContract: questionContract("liuyao.school.jingfang-zengshan.v1"),
  });
  expect(result.structuredContent.schemaVersion).toBe("omds.interpretation-context.v1");
  expect(result.content[0]!.text).toContain("omds.interpretation-context.v1");
});

it("fails closed on a canonical/display hybrid", async () => {
  const result = await prepareInterpretationTool(hybridProfileInput());
  expect(result).toMatchObject({ isError: true });
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/prepare-interpretation-tool.test.ts test/mcp-tool-schema.test.ts`

Expected: FAIL because the tool is not registered.

- [ ] **Step 3: Implement strict Zod input and output schemas**

Accept `system`, exact `canonicalResult` as `z.record(z.unknown())`, optional `temporalResult` as `z.record(z.unknown())`, and `readingContract` with explicit target granularity. Bind output to the interpretation-context schema. Return a user-safe `PREPARATION_UNAVAILABLE` error without echoing raw input or exceptions.

- [ ] **Step 4: Register the tool**

Use annotations:

```ts
annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false }
```

The description must require the matching Skill, exact current-conversation result, and no interpretation before preparation. Add the tool to capabilities and `expected-tools.json`.

- [ ] **Step 5: Run tool and transport tests**

Run: `npx vitest run test/prepare-interpretation-tool.test.ts test/mcp-tool-schema.test.ts test/http.test.ts test/plugin/mcp-conformance.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/tools/prepare-interpretation.ts src/server/create-server.ts conformance/mcp/expected-tools.json test/prepare-interpretation-tool.test.ts test/mcp-tool-schema.test.ts test/http.test.ts test/plugin/mcp-conformance.test.ts
git commit -m "feat: expose interpretation preparation tool"
```

---

### Task 3: Bind report v2 to facts, methods, claims, and temporal layers

**Files:**
- Create: `src/interpretation/runtime/validate-runtime-report.ts`
- Create: `src/interpretation/runtime/report-evidence.ts`
- Create: `test/interpretation/runtime-report-validation.test.ts`
- Modify: `src/reports/validate-report-v2.ts`

**Interfaces:**
- Consumes: exact canonical result, reading contract, prepared digest, candidate `unknown`, runtime manifest.
- Produces: `validateRuntimeReport(input): Promise<RuntimeReportValidation>` with typed `ValidationErrorV1[]`.

- [ ] **Step 1: Write failing binding tests**

```ts
it.each([
  ["display path", mutateEvidence({ factPath: "display.palaces[0].decadal" }), "EVIDENCE_PATH_FORBIDDEN"],
  ["wrong claim owner", mutateEvidence({ claimRuleId: "bazi.claim.domain.work.v1" }), "METHOD_CLAIM_OWNER_MISMATCH"],
  ["missing temporal layer", mutateEvidence({ temporalLayer: "annual" }), "TEMPORAL_LAYER_UNAVAILABLE"],
])("rejects %s", async (_label, report, code) => {
  const result = await validateRuntimeReport(validZiweiInput(report));
  expect(result.errors).toContainEqual(expect.objectContaining({ code }));
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/interpretation/runtime-report-validation.test.ts`

Expected: FAIL because runtime validation is absent.

- [ ] **Step 3: Implement validation phases in a fixed order**

```ts
const phases = [
  validateReportV2Schema,
  validateCalculationDigest,
  validateSchoolAndMethodOwnership,
  validateClaimRuleOwnership,
  validateEvidencePathsAndCanonicalIds,
  validateTemporalAvailability,
  validateMethodObligations,
  validateRecommendationAndScenarioBindings,
] as const;
```

Return stable error objects `{ code, path, methodCardId?, claimRuleId?, message }`. Sort by path then code. Never echo candidate prose in errors.

- [ ] **Step 4: Enforce methodological-group and counter obligations**

Count evidence groups by `(methodCardId, temporalLayer, source occurrence group)` supplied by the report and allowed by the manifest. Reject repeated occurrences counted twice. For a card requiring a countercheck, require the block to contain a counter reference or an explicit limitation stating that counter evidence is unavailable; do not classify a fact's meaning inside the Worker.

- [ ] **Step 5: Run tests**

Run: `npx vitest run test/interpretation/runtime-report-validation.test.ts test/plugin/report-v2-schema.test.ts test/plugin/report-conformance.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/interpretation/runtime/validate-runtime-report.ts src/interpretation/runtime/report-evidence.ts src/reports/validate-report-v2.ts test/interpretation/runtime-report-validation.test.ts
git commit -m "feat: validate reports against canonical evidence"
```

---

### Task 4: Implement facts-only fallback and one-repair protocol

**Files:**
- Create: `src/interpretation/runtime/facts-only-fallback.ts`
- Create: `src/tools/validate-interpretation-report.ts`
- Create: `test/validate-interpretation-report-tool.test.ts`
- Modify: `src/interpretation/runtime/contracts.ts`
- Modify: `src/server/create-server.ts`
- Modify: `conformance/mcp/expected-tools.json`

**Interfaces:**
- Consumes: `validateRuntimeReport`, `buildEvidenceIndex`, exact canonical result.
- Produces: `FactsOnlyReportV1`, `validateInterpretationReportTool(input)`, MCP tool `validate_interpretation_report`.

- [ ] **Step 1: Write failing repair/fallback tests**

```ts
it("returns repair errors but no widget report on attempt one", async () => {
  const result = await validateInterpretationReportTool(invalidInput({ attempt: 1 }));
  expect(result.structuredContent).toMatchObject({ valid: false, attempt: 1, nextAction: "repair-once" });
  expect(result.structuredContent).not.toHaveProperty("fallback");
});

it("returns facts-only fallback on attempt two", async () => {
  const result = await validateInterpretationReportTool(invalidInput({ attempt: 2 }));
  expect(result.structuredContent).toMatchObject({ valid: false, attempt: 2, nextAction: "render-facts-only" });
  expect(result.structuredContent.fallback.schemaVersion).toBe("inner-lens.facts-only-report.v1");
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/validate-interpretation-report-tool.test.ts`

Expected: FAIL because the tool and fallback do not exist.

- [ ] **Step 3: Implement facts-only fallback**

The fallback contains subject label, system, calculation schema, calculation digest, school ID, time basis, input confidence, canonical fact groups, and validation limitations. It excludes interpretations, scenarios, timing claims not present in canonical facts, and recommendations.

- [ ] **Step 4: Register the validator tool**

Input requires exact canonical result, reading contract, prepared digest, candidate report as unknown JSON, and `attempt: z.union([z.literal(1), z.literal(2)])`. A valid response includes `validatedReport` and `nextAction: "render-validated"`. Attempt one invalid includes errors and `nextAction: "repair-once"`. Attempt two invalid includes fallback and `nextAction: "render-facts-only"`.

The stateless Worker cannot prove a client did not resend `attempt: 1`; the packaged Skills and selected-App acceptance enforce the one-repair orchestration contract. Document this limitation explicitly.

- [ ] **Step 5: Run tests**

Run: `npx vitest run test/validate-interpretation-report-tool.test.ts test/mcp-tool-schema.test.ts test/http.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/interpretation/runtime/facts-only-fallback.ts src/tools/validate-interpretation-report.ts src/interpretation/runtime/contracts.ts src/server/create-server.ts conformance/mcp/expected-tools.json test/validate-interpretation-report-tool.test.ts test/mcp-tool-schema.test.ts test/http.test.ts
git commit -m "feat: add report repair and facts-only fallback"
```

---

### Task 5: Build the authoritative report widget

**Files:**
- Create: `src/presentation/report-app.ts`
- Create: `src/presentation/report-view-model.ts`
- Create: `test/report-app.test.ts`
- Create: `test/plugin/widget-contract.test.ts`
- Create: `test/fixtures/reports/validated-ziwei-v2.json`
- Modify: `src/server/create-server.ts`

**Interfaces:**
- Consumes: `InterpretationValidationResultV1` containing either `validatedReport` or `fallback`.
- Produces: `REPORT_APP_URI`, `renderReportAppHtml()`, `createReportViewModel(result)`.

- [ ] **Step 1: Write failing widget tests**

```ts
it("renders only validated claim text and exposes audit details", async () => {
  const root = await renderedReportRoot(validatedFixture);
  expect(root.textContent).toContain("Cơ sở và giới hạn");
  expect(root.querySelectorAll("[data-claim-id]")).toHaveLength(2);
  expect(root.textContent).not.toContain("probability");
});

it("renders fallback without scenarios or actions", async () => {
  const root = await renderedReportRoot(factsOnlyFixture);
  expect(root.textContent).toContain("Chỉ hiển thị dữ kiện đã tính");
  expect(root.querySelector("[data-section='scenarios']")).toBeNull();
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/report-app.test.ts`

Expected: FAIL because report presentation modules do not exist.

- [ ] **Step 3: Implement a pure report view model**

Map header, structural blocks, domains, timeline, scenarios, three actions, evidence, and limitations without inspecting star names, Ten Gods, line roles, or any raw canonical label. The view model accepts only the validator result union and throws if both or neither `validatedReport` and `fallback` are present.

- [ ] **Step 4: Implement the Skybridge resource**

Use a distinct `ui://widget/inner-lens-report.html` resource. Render accessible `<article>` blocks, `<details>` for evidence, explicit unavailable badges, no good/bad color semantics, and EN/VI labels selected from `readingContract.language`. Do not use network requests, external scripts, or storage.

Attach the report widget output template only to `validate_interpretation_report`, not to `prepare_interpretation` or calculation tools.

- [ ] **Step 5: Run widget and existing chart tests**

Run: `npx vitest run test/report-app.test.ts test/plugin/widget-contract.test.ts test/chart-app.test.ts test/chart-widget.test.ts`

Expected: PASS; the existing chart App remains unchanged.

- [ ] **Step 6: Commit**

```bash
git add src/presentation/report-app.ts src/presentation/report-view-model.ts src/server/create-server.ts test/report-app.test.ts test/plugin/widget-contract.test.ts test/fixtures/reports/validated-ziwei-v2.json
git commit -m "feat: render validated interpretation reports"
```

---

### Task 6: Regenerate all four Skills for the runtime sequence

**Files:**
- Modify: `scripts/generate-plugin-skills.ts`
- Modify: `skills/interpret-liuyao/SKILL.md`
- Modify: `skills/interpret-bazi/SKILL.md`
- Modify: `skills/interpret-ziwei/SKILL.md`
- Modify: `skills/synthesize-metaphysics/SKILL.md`
- Modify: `test/plugin/skills.test.ts`
- Modify: `test/plugin/skills-forward.test.ts`
- Modify: `conformance/skills/skill-forward-cases.json`

**Interfaces:**
- Consumes: the two new MCP tools and report v2 contract.
- Produces: generated Skills enforcing calculate → prepare → reason → validate → render and one repair maximum.

- [ ] **Step 1: Add failing Skill-forward cases**

Add exact cases asserting each interpretation Skill:

```json
{
  "requiredSequence": [
    "confirm",
    "calculate",
    "prepare_interpretation",
    "read_complete_method_pack",
    "draft_report_v2",
    "validate_interpretation_report",
    "render_widget"
  ],
  "maxRepairAttempts": 1,
  "forbiddenFallback": "remembered traditional meaning"
}
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/plugin/skills.test.ts test/plugin/skills-forward.test.ts`

Expected: FAIL because generated Skills still target report v1 and omit runtime tools.

- [ ] **Step 3: Update the Skill generator**

Each system Skill must require exact current-conversation canonical results, `prepare_interpretation`, complete method-pack reading, v2 report drafting, validator call, one repair, and facts-only fallback. The synthesis Skill requires already validated source reports and validates its own v2 cross-method report.

**Historical amendment — 2026-09-01:** The approved full design assigns validated-only cross-method report validation to Plan 5. Plan 2 therefore packages synthesis only as a metadata/evidence view over two or three already validated, same-conversation, distinct-system reports; it intentionally does not create or validate a standalone cross-method report v2.

- [ ] **Step 4: Regenerate and check drift**

Run: `npm run generate:skills && npm run check:skills`

Expected: PASS and exactly four Skills remain packaged.

- [ ] **Step 5: Run package tests**

Run: `npx vitest run test/plugin/skills.test.ts test/plugin/skills-forward.test.ts test/plugin/synthesis-skill.test.ts test/plugin/package-check.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add scripts/generate-plugin-skills.ts skills test/plugin conformance/skills
git commit -m "feat: route Skills through runtime report validation"
```

---

### Task 7: Close runtime pipeline E2E and conformance

**Files:**
- Create: `test/e2e-interpretation-pipeline.test.ts`
- Modify: `test/e2e-three-systems.test.ts`
- Modify: `test/plugin/ci-conformance.test.ts`
- Modify: `docs/architecture.md`
- Modify: `docs/connect-chatgpt.md`
- Modify: `package.json`

**Interfaces:**
- Consumes: complete Plan 2 runtime.
- Produces: a testable but still capability-gated interpretation pipeline for Plans 3–5.

- [ ] **Step 1: Write failing three-system pipeline tests**

For each system, calculate a deterministic fixture, prepare a natal contract, validate an honest unavailable report, and assert the report widget renders. Add one invalid report that repairs once and then returns facts-only. Assert no tool output contains method workflow prose.

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/e2e-interpretation-pipeline.test.ts`

Expected: FAIL until all tool metadata, output schemas, and widget bindings are complete.

- [ ] **Step 3: Add a dedicated test command**

```json
"test:interpretation-pipeline": "vitest run test/e2e-interpretation-pipeline.test.ts"
```

Include it in `check:conformance` before the full test suite. Update documentation to state that the pipeline is active while rich method/timing capabilities remain unavailable pending Plans 3 and 4.

- [ ] **Step 4: Run full verification**

Run: `npm ci && npm run check:conformance && npm run test:interpretation-pipeline && git diff --check`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add test/e2e-interpretation-pipeline.test.ts test/e2e-three-systems.test.ts test/plugin/ci-conformance.test.ts docs/architecture.md docs/connect-chatgpt.md package.json
git commit -m "test: close runtime interpretation pipeline gate"
```

## Plan 2 completion gate

Run:

```bash
npm ci
npm run check:conformance
npm run test:e2e
npm run test:interpretation-pipeline
git diff --check
git status --short
```

Expected: all checks pass and the worktree is clean. Rich domain and temporal capabilities remain unavailable until Plans 3 and 4 activate reviewed cards and oracle-backed envelopes.

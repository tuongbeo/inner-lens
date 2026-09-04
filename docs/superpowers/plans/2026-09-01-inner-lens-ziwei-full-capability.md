# Inner Lens Ziwei Full Capability Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Activate a source-reviewed Zhongzhou Ziwei method pack and add oracle-backed long-cycle, annual, monthly, and daily temporal facts without deriving interpretation inside the Worker.

**Architecture:** The existing canonical natal chart remains the root calculation. A separate `ZiweiTemporalProfileV1` binds one explicit target and one requested granularity to age convention, palace-cycle windows, canonical star/transformation occurrences, provenance, and the natal calculation digest. The shared preparation and validation pipeline accepts only approved Zhongzhou claim rules and exact oracle-backed temporal facts.

**Tech Stack:** TypeScript 5.7, `iztro` 2.5.8, `@js-temporal/polyfill` 0.5.1, Zod 3.24, AJV 8.17, Vitest 4.1, Python 3 independent-oracle extractor.

**Spec:** `docs/superpowers/specs/2026-09-01-inner-lens-full-upgrade-design.md`

## Global Constraints

- Complete Plans 1 and 2 before this plan; consume their report v2, runtime contracts, evidence index, validator, widget, and compatibility manifest unchanged.
- Use only `ziwei.school.zhongzhou.v1`; do not silently import another school's palace, transformation, age, or timing rules.
- The current Linden normalization is methodology guidance with quarantined interpretation content; do not activate quarantined meanings as authority.
- Every domain claim requires an exact owner-attested method-authority source citation plus one approved independent `normalization-safety-review`.
- Every temporal layer requires exact boundaries, canonical occurrence IDs, provenance, and a differential oracle that does not call `iztro` or import Inner Lens calculation code.
- If a source decision, school rule, or oracle result is unresolved, mark the capability unavailable and stop the plan rather than selecting a rule by preference.
- Keep health, wealth, relationship, career, and event language reflective and non-deterministic; never emit diagnosis, lifespan, guaranteed outcome, or professional advice.
- Add no interpretation prose, source narrative, vector database, statistical corpus, server-side LLM, persistence, or microservice.

## Dependencies

- Depends on Plan 1 foundation and Plan 2 runtime pipeline.
- Can execute after Plan 2 in parallel with Plan 3 only if they modify separate files; resolve generated-manifest changes by regeneration, never by hand-merging generated output.
- Produces the Ziwei capability and conformance fixtures required by Plan 5.

---

### Task 1: Record reviewed Zhongzhou domain and temporal claim rules

**Files:**
- Create: `standards/reviews/ziwei/zhongzhou-domain-claim-rules.yaml`
- Create: `standards/reviews/ziwei/zhongzhou-temporal-claim-rules.yaml`
- Create: `test/standards/ziwei-claim-review.test.ts`
- Modify: `standards/sources/source-register.yaml`
- Modify: `standards/activation/method-activation.yaml`
- Modify: `scripts/generate-omds.ts`
- Modify: `standards/method-cards/ziwei/` (add each claim rule's owner-attested method-authority source to the consuming method card's own `sources[]`)

**Interfaces:**
- Consumes: `claim-rule-review.schema.json`, current Ziwei method cards, source register, school profile, disputes, and owner-attested-authority-plus-normalization-safety-review activation rules from Plan 1.
- Produces: approved `ClaimRuleReviewRecord[]` and active claim-rule IDs owned by `ziwei.school.zhongzhou.v1`.

- [ ] **Step 1: Write failing review-completeness tests**

```ts
it("activates only claim rules with an owner-attested authority and an approved safety review", () => {
  const records = claimRuleReviewsFor("ziwei.school.zhongzhou.v1");
  expect(records.length).toBeGreaterThan(0);
  for (const record of records) {
    const authority = record.sourceRefs
      .map(({ sourceId }) => sourceRegistry.sourceRecords.get(sourceId))
      .find((source) => source?.role === "method-authority");
    expect(authority?.reviewStatus).toBe("owner-attested");
    expect(
      (authority?.attestationIds ?? []).some(
        (attestationId) => sourceRegistry.attestations.get(attestationId)?.revision === authority?.revision,
      ),
    ).toBe(true);
    expect(
      record.reviews.some(({ role, decision }) => role === "normalization-safety-review" && decision === "approved"),
    ).toBe(true);
    expect(record.reviews.every(({ decision }) => decision === "approved")).toBe(true);
  }
});

it("does not promote quarantined Linden interpretation text", () => {
  expect(activeZiweiRules().some(({ sourceRefs }) =>
    sourceRefs.some(({ sourceId }) => sourceId === "linden-ziwei-skill-quarantined-interpretation"),
  )).toBe(false);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/standards/ziwei-claim-review.test.ts`

Expected: FAIL because reviewed Zhongzhou claim rules are not registered.

- [ ] **Step 3: Define the exact review scope**

Domain candidates are limited to source-supported relationships among canonical palace, main/supporting star, status, transformation, body-palace, opposite-palace, and three-directions/four-rectifications facts. Temporal candidates are limited to source-supported long-cycle, annual, monthly, and daily activation relationships. Each accepted rule records `allowedObservation`, `requiredEvidenceGroups`, `counterChecks`, `prohibitedConclusions`, exact source locator, source revision, reviewer identities, review revisions, and decisions.

- [ ] **Step 4: Cite the owner-attested authority and record one independent review**

Cite the exact owner-attested `linden-ziwei-method-authority` source already registered in `source-register.yaml` for `ziwei.school.zhongzhou.v1`, by source ID and exact pinned revision. One independent reviewer, role `normalization-safety-review`, separately verifies school fidelity, prerequisites, counter-evidence, domain safety, and wording bounds against that exact citation. Do not invent reviewers, citations, meanings, or approval dates. If a candidate lacks an owner-attested authority citation or the approved safety review, omit it from the active rule set and record the affected method card as unavailable.

Citing the authority in the claim rule is not enough by itself: `assertCardOwnsAuthoritySource` in `src/standards/method-activation.ts` additionally requires that the consuming method card's OWN `sources[]` array (in `standards/method-cards/ziwei/`, separate from the claim rule's `sourceIds`) also lists `linden-ziwei-method-authority` at the identical pinned revision. Add that source ref to each method card a claim rule activates through — e.g. `sources: [{ sourceId: "linden-ziwei-method-authority", revision: "<pinned>", locator: "...", note: "..." }]` alongside the card's existing `linden-ziwei-doushu-skill` reference — in the same commit as the claim rule. Skipping this produces a runtime error like `Method authority source linden-ziwei-method-authority is not owned by ziwei.method.X.v1` at Step 5.

- [ ] **Step 5: Enforce activation and regenerate OMDS**

Make `generate-omds.ts` fail on unknown sources, an unattested or revision-mismatched method authority, unresolved dispute, non-Zhongzhou ownership, missing counterchecks, or a quarantined source. Update `method-activation.yaml` only for records that pass every condition.

Run: `npm run check:omds && npx vitest run test/standards/ziwei-claim-review.test.ts test/standards/method-activation.test.ts`

Expected: PASS. If no domain and temporal rules can be approved, stop this plan and report the external review blocker.

- [ ] **Step 6: Commit**

```bash
git add standards/reviews/ziwei standards/sources/source-register.yaml standards/activation/method-activation.yaml standards/method-cards/ziwei scripts/generate-omds.ts test/standards/ziwei-claim-review.test.ts
git commit -m "docs: approve Zhongzhou Ziwei claim rules"
```

---

### Task 2: Define the canonical Ziwei temporal profile

**Files:**
- Create: `src/calculators/ziwei/temporal-types.ts`
- Create: `standards/schemas/ziwei-temporal-profile.schema.json`
- Create: `test/ziwei/temporal-contract.test.ts`
- Modify: `src/calculators/ziwei/types.ts`
- Modify: `test/standards/system-result-contracts.test.ts`

**Interfaces:**
- Consumes: canonical `ZiweiProfile`, `TargetPeriodV2`, Zhongzhou school ID, time basis, timezone, and age convention.
- Produces: `ZiweiTemporalProfileV1`, `ZiweiTemporalOccurrence`, `ZiweiTemporalRelationFact`, `parseZiweiTemporalProfile(value)`.

- [ ] **Step 1: Write failing schema tests**

```ts
it("rejects a long-cycle window without an explicit age convention", () => {
  expect(() => parseZiweiTemporalProfile(temporalFixture({ ageConventionId: undefined })))
    .toThrow(/ageConventionId/);
});

it("rejects display star names as evidence identifiers", () => {
  const invalid = temporalFixture({ occurrences: [{ starId: "Thất Sát", layer: "annual" }] });
  expect(() => parseZiweiTemporalProfile(invalid)).toThrow(/canonical/i);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/ziwei/temporal-contract.test.ts`

Expected: FAIL because the temporal profile does not exist.

- [ ] **Step 3: Implement exact types**

```ts
export interface ZiweiTemporalOccurrence {
  occurrenceKey: string;
  layer: "natal" | "long-cycle" | "annual" | "monthly" | "daily";
  startInstant: string;
  endInstant: string;
  palaceId: CanonicalId;
  starId?: CanonicalId;
  transformationId?: CanonicalId;
  scopeIds: CanonicalId[];
}

export interface ZiweiTemporalProfileV1 {
  schemaVersion: "omds.ziwei-temporal-profile.v1";
  system: "ziwei";
  natalCalculationDigest: string;
  schoolProfileId: "ziwei.school.zhongzhou.v1";
  target: TargetPeriodV2;
  timezone: string;
  timeBasis: TimeBasis;
  dayBoundaryConvention: DayBoundaryConvention;
  ageConventionId: CanonicalId;
  occurrences: ZiweiTemporalOccurrence[];
  relationFacts: ZiweiTemporalRelationFact[];
  provenance: SourceRef[];
}
```

Use half-open `[startInstant, endInstant)` windows. Require unique occurrence keys and canonical IDs registered for the selected school.

- [ ] **Step 4: Implement JSON Schema parity**

Reject overlapping same-layer windows, mixed-school IDs, unknown layers, label-only evidence, missing natal digest, missing source revision, and occurrences outside the requested target.

- [ ] **Step 5: Run tests**

Run: `npx vitest run test/ziwei/temporal-contract.test.ts test/standards/system-result-contracts.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/calculators/ziwei/temporal-types.ts src/calculators/ziwei/types.ts standards/schemas/ziwei-temporal-profile.schema.json test/ziwei/temporal-contract.test.ts test/standards/system-result-contracts.test.ts
git commit -m "feat: define canonical Ziwei temporal profile"
```

---

### Task 3: Implement Zhongzhou age and long-cycle boundaries

**Files:**
- Create: `src/calculators/ziwei/age-convention.ts`
- Create: `src/calculators/ziwei/long-cycle.ts`
- Create: `test/ziwei/age-convention.test.ts`
- Create: `test/ziwei/long-cycle.test.ts`
- Modify: `src/calculators/ziwei/static-tables.ts`

**Interfaces:**
- Consumes: normalized birth instant, sex/yin-yang direction facts, canonical natal palace sequence, target period, approved Zhongzhou boundary rules.
- Produces: `resolveZiweiAge(input): ZiweiAgeResult`, `calculateZiweiLongCycleWindows(input): ZiweiTemporalOccurrence[]`.

- [ ] **Step 1: Write failing boundary tests from approved fixtures**

```ts
it.each(approvedAgeBoundaryCases)("resolves $caseId", (fixture) => {
  expect(resolveZiweiAge(fixture.input)).toEqual(fixture.expectedAge);
});

it("changes long-cycle occurrence only at the approved boundary", () => {
  const fixture = approvedLongCycleBoundary("tuong-1991-cycle-35-36");
  expect(activeCycle(calculateAt(fixture.beforeInstant)).occurrenceKey)
    .not.toBe(activeCycle(calculateAt(fixture.atInstant)).occurrenceKey);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/ziwei/age-convention.test.ts test/ziwei/long-cycle.test.ts`

Expected: FAIL because age and long-cycle modules do not exist.

- [ ] **Step 3: Implement the approved convention exactly**

Keep civil age, traditional age, and cycle index as distinct fields. Never derive cycle boundaries from a displayed range such as `36–45`. Use the approved school rule to compute direction, first cycle, palace sequence, and exact activation instant. Preserve the rule ID and source locator in provenance.

- [ ] **Step 4: Fail closed on convention ambiguity**

Return `ZIWEI_AGE_CONVENTION_UNAVAILABLE` if the requested boundary is not covered by an approved rule. Do not choose January 1, lunar new year, birthday, or another transition convention by assumption.

- [ ] **Step 5: Run tests**

Run: `npx vitest run test/ziwei/age-convention.test.ts test/ziwei/long-cycle.test.ts test/ziwei-calculator.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/calculators/ziwei/age-convention.ts src/calculators/ziwei/long-cycle.ts src/calculators/ziwei/static-tables.ts test/ziwei/age-convention.test.ts test/ziwei/long-cycle.test.ts
git commit -m "feat: calculate Zhongzhou Ziwei long cycles"
```

---

### Task 4: Calculate annual, monthly, and daily Ziwei occurrences

**Files:**
- Create: `src/calculators/ziwei/temporal-calculator.ts`
- Create: `src/calculators/ziwei/temporal-adapter.ts`
- Create: `test/ziwei/temporal-calculator.test.ts`
- Create: `test/ziwei/temporal-relations.test.ts`
- Modify: `src/calculators/ziwei-calculator.ts`
- Modify: `standards/method-cards/ziwei/timing-v1.yaml`

**Interfaces:**
- Consumes: canonical natal profile, explicit `TargetPeriodV2`, requested granularity, approved Zhongzhou runtime tables.
- Produces: `calculateZiweiTemporalProfile(input): Promise<ZiweiTemporalProfileV1>` and occurrence-aware relation facts.

- [ ] **Step 1: Write failing granularity and occurrence tests**

```ts
it.each(["annual", "monthly", "daily"] as const)("emits only %s target occurrences", async (granularity) => {
  const result = await calculateZiweiTemporalProfile(temporalInput(granularity));
  const targetLayers = result.occurrences.filter(({ layer }) => !["natal", "long-cycle"].includes(layer));
  expect(new Set(targetLayers.map(({ layer }) => layer))).toEqual(new Set([granularity]));
});

it("binds every temporal relation to participating occurrence keys", async () => {
  const result = await calculateZiweiTemporalProfile(temporalInput("annual"));
  expect(result.relationFacts.every(({ occurrenceKeys }) => occurrenceKeys.length >= 2)).toBe(true);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/ziwei/temporal-calculator.test.ts test/ziwei/temporal-relations.test.ts`

Expected: FAIL because temporal calculation is absent.

- [ ] **Step 3: Implement one-granularity calculation**

Resolve one user-supplied target only. Compute the enclosing long-cycle plus exactly one of annual, monthly, or daily. Convert `iztro` output at the adapter boundary into canonical IDs and occurrence keys. Never expose library objects, display labels, or library prose as evidence.

- [ ] **Step 4: Derive source-keyed structural relations**

Emit only relations listed in the approved runtime tables: palace co-location, opposition, approved three-directions/four-rectifications membership, transformation ownership, and temporal-to-natal activation. Every relation records participant occurrence keys, relation rule ID, activation layer, and provenance. Do not assign meaning or favorable/unfavorable polarity in calculation code.

- [ ] **Step 5: Run tests**

Run: `npx vitest run test/ziwei/temporal-calculator.test.ts test/ziwei/temporal-relations.test.ts test/ziwei-calculator.test.ts test/ziwei-contract.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/calculators/ziwei/temporal-calculator.ts src/calculators/ziwei/temporal-adapter.ts src/calculators/ziwei-calculator.ts standards/method-cards/ziwei/timing-v1.yaml test/ziwei/temporal-calculator.test.ts test/ziwei/temporal-relations.test.ts
git commit -m "feat: calculate canonical Ziwei temporal facts"
```

---

### Task 5: Build an independent Ziwei temporal oracle

**Files:**
- Create: `scripts/oracles/extract-ziwei-temporal.py`
- Create: `conformance/ziwei-temporal/README.md`
- Create: `conformance/ziwei-temporal/oracle-manifest.json`
- Create: `conformance/ziwei-temporal/approved-cases.json`
- Create: `test/conformance/ziwei-temporal-oracle.test.ts`
- Modify: `package.json`

**Interfaces:**
- Consumes: a reviewed non-`iztro`, non-Inner-Lens oracle pinned by repository URL, revision, invocation, school configuration, and fixture license record.
- Produces: immutable oracle cases and `npm run check:ziwei-temporal-oracle`.

- [ ] **Step 1: Write a failing manifest-independence test**

```ts
it("pins an independent oracle and reproducible extraction command", () => {
  expect(oracleManifest.primaryCalculator).not.toMatch(/iztro|inner-lens/i);
  expect(oracleManifest.revision).toMatch(/^[0-9a-f]{40}$/);
  expect(oracleManifest.command).toBe("python3 scripts/oracles/extract-ziwei-temporal.py");
  expect(oracleManifest.schoolProfileId).toBe("ziwei.school.zhongzhou.v1");
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/conformance/ziwei-temporal-oracle.test.ts`

Expected: FAIL because no approved independent oracle is pinned.

- [ ] **Step 3: Approve and pin the oracle before writing fixtures**

Independent review confirms that the oracle implements the same Zhongzhou rules and time conventions. The extractor must run in an isolated environment and may write only normalized JSON to stdout. If no independent implementation can cover a temporal layer, mark that layer unavailable and stop this plan; do not use `iztro` twice as both implementation and oracle.

- [ ] **Step 4: Generate boundary and differential cases**

Cover both direction branches, cycle boundaries, age-boundary dates, leap lunar months if supported by the approved convention, year/month/day boundaries in `Asia/Ho_Chi_Minh`, transformation placement, and the 1991 chart used in acceptance. Commit oracle inputs, expected canonical facts, source revision, and SHA-256 fixture digest; do not commit narrative interpretations.

- [ ] **Step 5: Compare the production engine with fixtures**

Run: `npm run check:ziwei-temporal-oracle && npx vitest run test/conformance/ziwei-temporal-oracle.test.ts test/ziwei/temporal-calculator.test.ts`

Expected: PASS with exact canonical equality. A mismatch is a release blocker, not a tolerated variance.

- [ ] **Step 6: Commit**

```bash
git add scripts/oracles/extract-ziwei-temporal.py conformance/ziwei-temporal package.json test/conformance/ziwei-temporal-oracle.test.ts
git commit -m "test: add independent Ziwei temporal oracle"
```

---

### Task 6: Expose `calculate_ziwei_temporal_profile`

**Files:**
- Create: `src/tools/ziwei-temporal-profile.ts`
- Create: `test/ziwei-temporal-profile-tool.test.ts`
- Modify: `src/server/create-server.ts`
- Modify: `src/interpretation/runtime/prepare-interpretation.ts`
- Modify: `conformance/mcp/expected-tools.json`
- Modify: `test/mcp-tool-schema.test.ts`
- Modify: `test/http.test.ts`

**Interfaces:**
- Consumes: canonical natal result, explicit target, requested granularity, and `calculateZiweiTemporalProfile`.
- Produces: MCP tool `calculate_ziwei_temporal_profile` and preparation support for `temporalResult?: ZiweiTemporalProfileV1`.

- [ ] **Step 1: Write failing tool tests**

```ts
it("returns canonical Ziwei annual facts for an explicit year", async () => {
  const result = await ziweiTemporalProfileTool(annualToolInput("2026"));
  expect(result.structuredContent.schemaVersion).toBe("omds.ziwei-temporal-profile.v1");
  expect(result.structuredContent.target).toMatchObject({ granularity: "annual", value: "2026" });
});

it("rejects a target inferred from the server clock", async () => {
  expect((await ziweiTemporalProfileTool(inputWithoutTarget())).isError).toBe(true);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/ziwei-temporal-profile-tool.test.ts test/mcp-tool-schema.test.ts`

Expected: FAIL because the tool is not registered.

- [ ] **Step 3: Implement strict schemas and safe errors**

Require the exact natal result from the current conversation, an explicit target, and one granularity. Return `ZIWEI_TEMPORAL_UNAVAILABLE`, `ZIWEI_TEMPORAL_ORACLE_MISSING`, or `ZIWEI_TEMPORAL_INPUT_INVALID` without echoing raw exceptions.

- [ ] **Step 4: Register and integrate preparation**

Register the tool as read-only, closed-world, and non-destructive. `prepare_interpretation` verifies the temporal profile's natal digest, school, target, and compatibility bundle before adding its paths to the evidence index. A missing profile keeps requested timing unavailable.

- [ ] **Step 5: Run transport tests**

Run: `npx vitest run test/ziwei-temporal-profile-tool.test.ts test/interpretation/prepare-interpretation.test.ts test/mcp-tool-schema.test.ts test/http.test.ts test/plugin/mcp-conformance.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/tools/ziwei-temporal-profile.ts src/server/create-server.ts src/interpretation/runtime/prepare-interpretation.ts conformance/mcp/expected-tools.json test/ziwei-temporal-profile-tool.test.ts test/mcp-tool-schema.test.ts test/http.test.ts test/plugin/mcp-conformance.test.ts
git commit -m "feat: expose Ziwei temporal profile tool"
```

---

### Task 7: Activate the Zhongzhou Skill and report-v2 path

**Files:**
- Modify: `standards/method-cards/ziwei/verify-chart-v1.yaml`
- Modify: `standards/method-cards/ziwei/global-star-system-v1.yaml`
- Modify: `standards/method-cards/ziwei/life-body-axis-v1.yaml`
- Modify: `standards/method-cards/ziwei/palace-network-v1.yaml`
- Modify: `standards/method-cards/ziwei/four-transformations-v1.yaml`
- Modify: `standards/method-cards/ziwei/domain-analysis-v1.yaml`
- Modify: `standards/method-cards/ziwei/timing-v1.yaml`
- Modify: `standards/activation/method-activation.yaml`
- Modify: `skills/interpret-ziwei/SKILL.md`
- Modify: `skills/interpret-ziwei/references/method-pack.md`
- Create: `test/skills/ziwei-full-capability.test.ts`
- Create: `conformance/reports/ziwei-full-capability.valid.json`
- Create: `conformance/reports/ziwei-unsupported-claim.invalid.json`

**Interfaces:**
- Consumes: approved claim rules, oracle-backed temporal facts, runtime manifest, preparer, report validator.
- Produces: regenerated Ziwei Skill and accepted/rejected report-v2 fixtures.

- [ ] **Step 1: Write failing Skill and report tests**

```ts
it("requires prepare, reason, validate, then render", () => {
  expect(extractWorkflow(ziweiSkill)).toEqual([
    "calculate_ziwei_chart",
    "calculate_ziwei_temporal_profile",
    "prepare_interpretation",
    "validate_interpretation_report",
    "render_validated_report",
  ]);
});

it("rejects an uncited palace-domain claim", async () => {
  const result = await validateFixture("ziwei-unsupported-claim.invalid.json");
  expect(result.errors).toContainEqual(expect.objectContaining({ code: "CLAIM_RULE_NOT_ALLOWED" }));
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/skills/ziwei-full-capability.test.ts test/plugin/report-conformance.test.ts`

Expected: FAIL until cards, Skill, and fixtures are regenerated.

- [ ] **Step 3: Update cards and regenerate the Skill**

Each card names exact prerequisites, allowed claim-rule IDs, required evidence groups, counterchecks, temporal layers, domain-safety exclusions, and unavailable behavior. Generated Skill instructions require one explicit target and one granularity, one repair at most, and facts-only fallback after a second invalid report. Keep source prose out of generated Skill files.

- [ ] **Step 4: Add positive and adversarial report fixtures**

The valid fixture covers natal structure plus one annual target with claim/evidence bindings. The invalid fixture includes an uncited claim, display-path evidence, unsupported school mixing, and a diagnosis-like conclusion; assert deterministic rejection codes.

- [ ] **Step 5: Run the full Ziwei slice**

Run: `npm run generate:omds && npm run generate:skills && npx vitest run test/skills/ziwei-full-capability.test.ts test/ziwei test/conformance/ziwei-temporal-oracle.test.ts test/plugin/report-conformance.test.ts`

Expected: PASS with no generated diff after a second generation run.

- [ ] **Step 6: Commit**

```bash
git add standards/method-cards/ziwei standards/activation/method-activation.yaml skills/interpret-ziwei test/skills/ziwei-full-capability.test.ts conformance/reports/ziwei-full-capability.valid.json conformance/reports/ziwei-unsupported-claim.invalid.json
git commit -m "feat: activate reviewed Zhongzhou Ziwei reports"
```

---

### Task 8: Prove Ziwei end-to-end behavior

**Files:**
- Create: `test/e2e/ziwei-interpretation-flow.test.ts`
- Create: `test/presentation/ziwei-report-widget.test.ts`
- Modify: `src/presentation/chart-app.ts`
- Modify: `test/plugin/widget-contract.test.ts`
- Modify: `docs/private-beta-implementation-status.md`

**Interfaces:**
- Consumes: Ziwei natal calculation, temporal tool, preparer, validator, renderer.
- Produces: an authoritative report-widget flow and fail-closed E2E proof.

- [ ] **Step 1: Write failing E2E tests**

```ts
it("renders only a validated Zhongzhou report", async () => {
  const flow = await runZiweiInterpretationFlow(approvedAnnualInput("2026"));
  expect(flow.validation.status).toBe("valid");
  expect(flow.widget.textContent).toContain("Bằng chứng");
  expect(flow.widget.querySelectorAll("[data-claim-rule-id]").length).toBeGreaterThan(0);
});

it("renders facts-only after the second invalid report", async () => {
  const flow = await runZiweiFailedRepairFlow();
  expect(flow.widget.getAttribute("data-report-mode")).toBe("facts-only");
  expect(flow.widget.textContent).not.toContain(forbiddenCandidateSentence);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/e2e/ziwei-interpretation-flow.test.ts test/presentation/ziwei-report-widget.test.ts`

Expected: FAIL until the widget consumes the validated Ziwei report.

- [ ] **Step 3: Wire the authoritative view**

Render natal/temporal headings, findings, counter-evidence, limitations, and evidence links from validated structured data only. Show source IDs and calculation digest in a collapsible provenance section. Do not render hidden candidate prose or a partial report.

- [ ] **Step 4: Update implementation status with measured evidence**

Record the exact test command, passing test count, oracle revision, active school, active temporal granularities, and any still-unavailable claim categories. Do not mark this plan complete while an oracle or required review remains unavailable.

- [ ] **Step 5: Run the Ziwei gate**

Run: `npm run check:omds && npm run generate:skills && npm run check:conformance && npx vitest run test/ziwei test/e2e/ziwei-interpretation-flow.test.ts test/presentation/ziwei-report-widget.test.ts test/plugin`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/presentation/chart-app.ts test/e2e/ziwei-interpretation-flow.test.ts test/presentation/ziwei-report-widget.test.ts test/plugin/widget-contract.test.ts docs/private-beta-implementation-status.md
git commit -m "test: prove Ziwei interpretation flow"
```

## Plan 4 completion gate

Run:

```bash
npm ci
npm run check:omds
npm run check:conformance
npm run check:ziwei-temporal-oracle
npx vitest run test/ziwei test/e2e/ziwei-interpretation-flow.test.ts test/presentation/ziwei-report-widget.test.ts
git diff --check
git status --short
```

Expected: all checks pass, the Zhongzhou review and independent-oracle records are approved, every advertised temporal granularity is active, and the worktree is clean. Do not publish until Plan 5 passes production and selected-App acceptance.

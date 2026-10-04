# Inner Lens Liuyao and Bazi Full Capability Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Activate reviewed domain-rich Liuyao and Bazi method packs and add oracle-backed Bazi long-cycle, annual, monthly, and daily facts plus complete Liuyao casting-time/question-horizon context.

**Architecture:** Liuyao remains cast-and-question scoped; Bazi receives a new canonical temporal profile separate from the natal profile. Both systems use claim-rule activation records gated on an exact owner-attested method-authority source citation plus one approved `normalization-safety-review`, independent oracle fixtures, the shared preparation/validation pipeline, and report v2.

**Tech Stack:** TypeScript 5.7, `@js-temporal/polyfill` 0.5.1, `lunar-typescript` 1.8.6, Zod 3.24, Vitest 4.1, Python 3 oracle extractors, pinned Yaomancy/YiGram/Bopo and approved astronomical calendar fixtures.

**Spec:** `docs/superpowers/specs/2026-09-01-inner-lens-full-upgrade-design.md`

## Global Constraints

- Plans 1 and 2 must be complete and green before this plan starts.
- Keep Liuyao bound to one confirmed question and casting context; do not turn it into a natal timeline.
- Use `liuyao.school.jingfang-zengshan.v1` and the three existing Bazi profiles only; never mix Bazi profiles.
- Domain-rich claims require an exact owner-attested method-authority source citation plus one approved independent `normalization-safety-review`.
- Current Jinchenma normalization explicitly excludes unsupported modern Ten-God domain meanings; do not activate those meanings until new source decisions approve them.
- Every active temporal layer requires canonical IDs, exact boundaries, provenance, and an independent oracle.
- Without an oracle or completed review, the layer/card remains unavailable and this plan is incomplete.
- Never infer favorable transformation, force, wealth, profession, relationship outcome, diagnosis, or guaranteed event from labels alone.

## Dependencies

- Consumes `InterpretationContextV1`, report v2, runtime manifest, compatibility manifest, evidence index, preparer, validator, and report widget from Plans 1–2.
- Produces Liuyao/Bazi active capabilities and fixtures consumed by Plan 5.
- Ziwei remains unavailable beyond its Plan 2 structural baseline until Plan 4.

---

### Task 1: Record approved Liuyao and Bazi claim-rule decisions

**Files:**
- Create: `standards/reviews/liuyao/jingfang-zengshan-claim-rules.yaml`
- Create: `standards/reviews/bazi/ziping-domain-claim-rules.yaml`
- Create: `standards/reviews/bazi/strength-balancing-claim-rules.yaml`
- Create: `standards/reviews/bazi/climate-adjustment-claim-rules.yaml`
- Create: `standards/schemas/claim-rule-review.schema.json`
- Create: `test/standards/liuyao-bazi-claim-review.test.ts`
- Modify: `standards/sources/source-register.yaml`
- Modify: `standards/activation/method-activation.yaml`
- Modify: `scripts/generate-omds.ts`
- Modify: `standards/method-cards/liuyao-question-contract-v1.yaml`, `standards/method-cards/liuyao/`, `standards/method-cards/bazi/` (add each claim rule's owner-attested method-authority source to the consuming method card's own `sources[]`)

**Interfaces:**
- Consumes: existing source register, method cards, disputes, and the owner-attested-authority-plus-normalization-safety-review activation schema.
- Produces: source-backed `ClaimRuleReviewRecord[]` and active claim-rule IDs for Liuyao/Bazi.

- [ ] **Step 1: Write failing review-completeness tests**

```ts
it.each([
  "liuyao.school.jingfang-zengshan.v1",
  "bazi.school.ziping-structure.v1",
  "bazi.school.strength-balancing.v1",
  "bazi.school.climate-adjustment.v1",
])("has approved domain claim rules for %s", (schoolProfileId) => {
  const records = claimRuleReviews.filter((record) => record.schoolProfileId === schoolProfileId);
  expect(records.length).toBeGreaterThan(0);
  for (const record of records) {
    expect(record.sourceRefs.length).toBeGreaterThan(0);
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
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/standards/liuyao-bazi-claim-review.test.ts`

Expected: FAIL because no approved claim-rule review records exist.

- [ ] **Step 3: Add the exact review schema and candidate scope**

```ts
export interface ClaimRuleReviewRecord {
  claimRuleId: CanonicalId;
  methodCardId: CanonicalId;
  schoolProfileId: CanonicalId;
  domain: string;
  allowedObservation: string;
  requiredEvidenceGroups: string[];
  counterChecks: string[];
  prohibitedConclusions: string[];
  sourceRefs: SourceRef[];
  reviews: ReviewRecord[];
}
```

The Liuyao decision file covers only question contract, use-spirit selection, month/day strength, moving-line effects, combinations, tomb/storage, and bounded timing conditions already represented by existing cards. The Bazi files cover only meanings supported by an owner-attested method-authority citation and accepted by the independent normalization-safety reviewer for the selected profile; rejected candidate meanings remain absent and produce unavailable limitations.

- [ ] **Step 4: Cite the owner-attested authority and record one independent review**

Cite the exact owner-attested method-authority source already registered in `source-register.yaml` — `johnson-liuyao-method-authority` for `liuyao.school.jingfang-zengshan.v1`, and the matching `jinchenma94-bazi-method-authority` scope (base, `.strength-balancing`, or `.climate-adjustment`) for each Bazi profile — by source ID and exact pinned revision, and record a bounded Vietnamese `allowedObservation`, `requiredEvidenceGroups`, `counterChecks`, and `prohibitedConclusions` for each claim rule. One independent reviewer, role `normalization-safety-review`, verifies prerequisites, counterchecks, safety, and school isolation against that exact authority citation and records an `approved` or `rejected` decision. Do not use invented reviewer names, generic "traditional knowledge," transcript text, or model memory. If no owner-attested method-authority source supports a proposed Bazi domain mapping, leave that claim rule absent and keep the method activation unavailable.

If a claim rule needs method-authority scope beyond what is already registered as `owner-attested` in `source-register.yaml`, add it consistent with that scoped-attestation pattern; retain current repos in their existing calculation/reference roles.

Citing the authority in the claim rule is not enough by itself: `assertCardOwnsAuthoritySource` in `src/standards/method-activation.ts` additionally requires that the consuming method card's OWN `sources[]` array (in `standards/method-cards/**`, separate from the claim rule's `sourceIds`) also lists that same `*-method-authority` sourceId at the identical pinned revision. Add that source ref to each method card a claim rule activates through — e.g. `sources: [{ sourceId: "johnson-liuyao-method-authority", revision: "<pinned>", locator: "...", note: "..." }]` alongside the card's existing `johnson-liuyao-divination` reference — in the same commit as the claim rule. Skipping this produces a runtime error like `Method authority source johnson-liuyao-method-authority is not owned by liuyao.method.X.v1` at Step 5.

- [ ] **Step 5: Activate only approved rules and run OMDS checks**

Update activation records in the same commit. `generate-omds.ts` must reject a claim rule whose exact review record is missing, rejected, backed by an unattested or revision-mismatched method authority, source-unknown, or tied to an unresolved dispute.

Run: `npm run check:omds && npx vitest run test/standards/liuyao-bazi-claim-review.test.ts test/standards/method-activation.test.ts`

Expected: PASS. If any required profile has no approved domain claim rule, stop this plan and report the external review blocker rather than continuing.

- [ ] **Step 6: Commit**

```bash
git add standards/reviews standards/schemas/claim-rule-review.schema.json standards/sources/source-register.yaml standards/activation/method-activation.yaml standards/method-cards scripts/generate-omds.ts test/standards/liuyao-bazi-claim-review.test.ts
git commit -m "docs: approve Liuyao and Bazi claim rules"
```

---

### Task 2: Define canonical Bazi temporal profile contracts

**Files:**
- Create: `src/calculators/bazi/temporal-types.ts`
- Create: `standards/schemas/bazi-temporal-profile.schema.json`
- Create: `test/bazi/temporal-contract.test.ts`
- Modify: `src/calculators/bazi/types.ts`
- Modify: `test/standards/system-result-contracts.test.ts`

**Interfaces:**
- Consumes: canonical `BaziProfile`, `TargetPeriodV2`, selected Bazi school, time basis and day-boundary convention.
- Produces: `BaziTemporalProfileV1`, `BaziTemporalOccurrence`, `BaziTemporalRelationFact`, `parseBaziTemporalProfile(value)`.

- [ ] **Step 1: Write failing contract tests**

```ts
it("requires canonical stem and branch IDs at every emitted layer", () => {
  const invalid = temporalFixture({ annual: { label: "Bính Ngọ" } });
  expect(() => parseBaziTemporalProfile(invalid)).toThrow(/stemId/);
});

it("rejects integer-year-only luck boundaries", () => {
  const invalid = temporalFixture({ longCycle: { startYear: 2019, endYear: 2028 } });
  expect(() => parseBaziTemporalProfile(invalid)).toThrow(/startInstant/);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/bazi/temporal-contract.test.ts`

Expected: FAIL because the contract does not exist.

- [ ] **Step 3: Implement the canonical types**

```ts
export interface BaziTemporalOccurrence {
  occurrenceKey: string;
  layer: "natal" | "long-cycle" | "annual" | "monthly" | "daily";
  stemId: CanonicalId;
  branchId: CanonicalId;
  startInstant: string;
  endInstant: string;
}

export interface BaziTemporalProfileV1 {
  schemaVersion: "omds.bazi-temporal-profile.v1";
  system: "bazi";
  natalCalculationDigest: string;
  schoolProfileId: CanonicalId;
  target: TargetPeriodV2;
  timeBasis: TimeBasis;
  timezone: string;
  dayBoundaryConvention: DayBoundaryConvention;
  calendarConventionId: CanonicalId;
  occurrences: BaziTemporalOccurrence[];
  relationFacts: BaziTemporalRelationFact[];
  provenance: SourceRef[];
}
```

Require half-open `[startInstant, endInstant)` boundaries and unique occurrence keys.

- [ ] **Step 4: Add JSON Schema and system-result parity**

The schema must reject display labels in place of IDs, overlapping same-layer windows, missing provenance, missing natal digest, unknown temporal layers, and dates outside the requested target.

- [ ] **Step 5: Run tests**

Run: `npx vitest run test/bazi/temporal-contract.test.ts test/standards/system-result-contracts.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/calculators/bazi/temporal-types.ts src/calculators/bazi/types.ts standards/schemas/bazi-temporal-profile.schema.json test/bazi/temporal-contract.test.ts test/standards/system-result-contracts.test.ts
git commit -m "feat: define canonical Bazi temporal profile"
```

---

### Task 3: Calculate exact Bazi long-cycle and calendar boundaries

**Files:**
- Create: `src/calculators/bazi/solar-term-boundaries.ts`
- Create: `src/calculators/bazi/temporal-calculator.ts`
- Create: `test/bazi/solar-term-boundaries.test.ts`
- Create: `test/bazi/temporal-calculator.test.ts`
- Modify: `src/calculators/bazi-calculator.ts`
- Modify: `src/core/bazi-reflection.ts`

**Interfaces:**
- Consumes: canonical Bazi profile, exact normalized birth instant, target period, `lunar-typescript` solar terms.
- Produces: `calculateBaziTemporalProfile(input): Promise<BaziTemporalProfileV1>`, `solarTermWindow(target, timezone)`, `exactLuckCycleWindows(profile)`.

- [ ] **Step 1: Write failing boundary tests**

```ts
it("switches annual occurrence at the exact Li Chun instant", async () => {
  const boundary = approvedBoundary("li-chun-2026-asia-ho-chi-minh");
  const before = await calculateAt(boundary.beforeInstant);
  const after = await calculateAt(boundary.atInstant);
  expect(annual(before).branchId).not.toBe(annual(after).branchId);
});

it("emits only annual layers for a multi-year target", async () => {
  const profile = await calculateRange("2026", "2030", "annual");
  expect(profile.occurrences.some(({ layer }) => layer === "monthly" || layer === "daily")).toBe(false);
});
```

`approvedBoundary` reads the immutable oracle fixture added in Task 5; the test must not embed a timestamp copied from prose or model memory.

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/bazi/solar-term-boundaries.test.ts test/bazi/temporal-calculator.test.ts`

Expected: FAIL because exact temporal calculation is absent.

- [ ] **Step 3: Implement long-cycle and target granularity calculation**

Use `Temporal.Instant` and `Temporal.ZonedDateTime` for comparisons. Convert `lunar-typescript` term outputs once at the adapter boundary. Emit long-cycle windows that contain the target, annual windows at Li Chun, monthly windows at the selected Jie boundaries, and daily windows using the confirmed day-boundary convention. Never infer the current target from `Date.now()`.

- [ ] **Step 4: Replace legacy life-cycle context internals**

Keep `get_bazi_life_cycle_context` temporarily callable for compatibility, but implement it as a deprecated projection of `BaziTemporalProfileV1` at annual granularity. Add `calculationNotes` stating exact boundary behavior; do not expose it as report evidence.

- [ ] **Step 5: Run tests**

Run: `npx vitest run test/bazi/solar-term-boundaries.test.ts test/bazi/temporal-calculator.test.ts test/bazi-reflection.test.ts test/bazi-calculator.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/calculators/bazi/solar-term-boundaries.ts src/calculators/bazi/temporal-calculator.ts src/calculators/bazi-calculator.ts src/core/bazi-reflection.ts test/bazi/solar-term-boundaries.test.ts test/bazi/temporal-calculator.test.ts test/bazi-reflection.test.ts
git commit -m "feat: calculate exact Bazi temporal boundaries"
```

---

### Task 4: Derive occurrence-aware Bazi temporal relations

**Files:**
- Create: `src/calculators/bazi/temporal-relations.ts`
- Create: `test/bazi/temporal-relations.test.ts`
- Modify: `src/calculators/bazi/temporal-calculator.ts`
- Modify: `src/calculators/bazi/static-tables.ts`
- Modify: `standards/method-cards/bazi/timing-v1.yaml`

**Interfaces:**
- Consumes: ordered `BaziTemporalOccurrence[]` and source-backed relation tables.
- Produces: `deriveTemporalRelations(occurrences): BaziTemporalRelationFact[]`.

- [ ] **Step 1: Write failing occurrence-scope tests**

```ts
it("emits an annual relation only when the annual occurrence participates", () => {
  const relations = deriveTemporalRelations(fixtureOccurrences());
  expect(relations.filter(({ activationLayer }) => activationLayer === "annual")
    .every(({ occurrenceKeys }) => occurrenceKeys.some((key) => key.startsWith("annual:"))))
    .toBe(true);
});

it("does not collapse equal branches from different layers", () => {
  expect(deriveTemporalRelations(repeatedChenOccurrences()).map(({ occurrenceKeys }) => occurrenceKeys))
    .toContainEqual(["natal:year", "annual:2026"]);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/bazi/temporal-relations.test.ts`

Expected: FAIL because temporal relation derivation does not exist.

- [ ] **Step 3: Port the existing timing-card lookups into calculator-safe tables**

Move only mechanical pair/triple membership and control-cycle tables into `bazi/static-tables.ts`. Keep associated elements as metadata and `transformedElementId: null`. Preserve destruction as unavailable unless its source review changes.

- [ ] **Step 4: Implement layer-aware identities**

```ts
export interface BaziTemporalRelationFact {
  relationId: CanonicalId;
  occurrenceKeys: string[];
  participantIds: CanonicalId[];
  activationLayer: "long-cycle" | "annual" | "monthly" | "daily";
  associatedElementId: CanonicalId | null;
  transformedElementId: null;
}
```

Enumerate every distinct occurrence combination and sort the final list by activation layer, relation ID, and occurrence-key tuple.

- [ ] **Step 5: Run tests and regenerate cards**

Run: `npx vitest run test/bazi/temporal-relations.test.ts test/bazi/canonical-adapter.test.ts test/bazi/method-pack.test.ts && npm run generate:omds && npm run generate:skills && npm run check:omds && npm run check:skills`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/calculators/bazi/temporal-relations.ts src/calculators/bazi/temporal-calculator.ts src/calculators/bazi/static-tables.ts standards/method-cards/bazi/timing-v1.yaml skills/interpret-bazi test/bazi
git commit -m "feat: derive source-keyed Bazi temporal relations"
```

---

### Task 5: Add independent Bazi temporal oracle fixtures

**Files:**
- Create: `conformance/bazi-temporal/cases.json`
- Create: `conformance/bazi-temporal/disputes.json`
- Create: `conformance/bazi-temporal/oracles/sxtwl-approved.json`
- Create: `scripts/bazi-temporal-oracle-extractor.py`
- Create: `scripts/sync-bazi-temporal-oracles.ts`
- Create: `test/bazi/temporal-differential.test.ts`
- Create: `test/bazi/temporal-oracle-sync.test.ts`
- Modify: `standards/sources/source-register.yaml`
- Modify: `package.json`

**Interfaces:**
- Consumes: approved independent astronomical calendar implementation and canonical test cases.
- Produces: immutable oracle snapshots and `npm run check:bazi-temporal-oracles`.

- [ ] **Step 1: Write failing differential tests**

Create cases covering Li Chun ±1 second, every monthly Jie boundary ±1 second for one leap and one non-leap year, civil-midnight and Zi-hour day boundaries, three timezones, forward/reverse luck direction, and a multi-year annual range. Assert exact IDs and ISO boundaries, not display strings.

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/bazi/temporal-differential.test.ts test/bazi/temporal-oracle-sync.test.ts`

Expected: FAIL because approved snapshots and sync logic do not exist.

- [ ] **Step 3: Implement the isolated oracle extractor**

The Python script reads `cases.json` and writes normalized JSON containing source revision, input, boundary instants, stem/branch IDs, and no interpretations. It must not import Inner Lens TypeScript or reuse `lunar-typescript`. Record the exact oracle repository/revision and extractor environment in the snapshot.

- [ ] **Step 4: Implement read-only sync verification**

`sync-bazi-temporal-oracles.ts --check` verifies case coverage, revision pins, stable ordering, file hashes, and dispute classification. It never regenerates snapshots in check mode. Add the check to `check:conformance`.

- [ ] **Step 5: Resolve every difference**

Classify each mismatch as implementation defect, school/convention difference, input normalization difference, oracle defect, or unresolved dispute. Commit resolved fixtures with owner review. Any unresolved row keeps the affected granularity unavailable and fails this plan's completion gate.

Run: `npm run check:bazi-temporal-oracles && npx vitest run test/bazi/temporal-differential.test.ts test/bazi/temporal-oracle-sync.test.ts`

Expected: PASS with zero unresolved active-layer disputes.

- [ ] **Step 6: Commit**

```bash
git add conformance/bazi-temporal scripts/bazi-temporal-oracle-extractor.py scripts/sync-bazi-temporal-oracles.ts test/bazi/temporal-differential.test.ts test/bazi/temporal-oracle-sync.test.ts standards/sources/source-register.yaml package.json
git commit -m "test: verify Bazi timing against independent oracle"
```

---

### Task 6: Expose canonical Bazi temporal profiles

**Files:**
- Create: `src/tools/bazi-temporal.ts`
- Create: `test/bazi-temporal-tool.test.ts`
- Modify: `src/server/create-server.ts`
- Modify: `conformance/mcp/expected-tools.json`
- Modify: `src/interpretation/runtime/evidence-index.ts`
- Modify: `src/interpretation/runtime/prepare-interpretation.ts`
- Modify: `src/standards/generated/compatibility-manifest.ts`

**Interfaces:**
- Consumes: exact canonical Bazi profile and `TargetPeriodV2`.
- Produces: MCP tool `calculate_bazi_temporal_profile` and preparation support for `omds.bazi-temporal-profile.v1`.

- [ ] **Step 1: Write failing tool tests**

```ts
it("returns annual-only facts for a five-year range", async () => {
  const result = await calculateBaziTemporalProfileTool({
    baziProfile: await canonicalBaziProfile(),
    targetPeriod: { start: "2026", end: "2030", granularity: "annual" },
  });
  expect(result.structuredContent.schemaVersion).toBe("omds.bazi-temporal-profile.v1");
  expect(result.structuredContent.occurrences.some(({ layer }) => layer === "monthly")).toBe(false);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/bazi-temporal-tool.test.ts`

Expected: FAIL because the tool does not exist.

- [ ] **Step 3: Implement and register the tool**

Require the exact current-conversation Bazi profile. Validate that target precision matches granularity. Register read-only annotations and user-safe errors. Deprecate, but do not remove, `get_bazi_life_cycle_context` during this release.

- [ ] **Step 4: Extend preparation and evidence indexing**

`prepare_interpretation` accepts an optional exact `temporalResult` only when the reading contract has a target. Bind its natal digest to the profile digest. Index temporal occurrences and relations under their exact layers and reject any temporal result that does not match school, time basis, target, or oracle-approved compatibility manifest.

- [ ] **Step 5: Run tests**

Run: `npx vitest run test/bazi-temporal-tool.test.ts test/interpretation/prepare-interpretation.test.ts test/interpretation/evidence-index.test.ts test/http.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/tools/bazi-temporal.ts src/server/create-server.ts conformance/mcp/expected-tools.json src/interpretation/runtime src/standards/generated/compatibility-manifest.ts test/bazi-temporal-tool.test.ts test/http.test.ts
git commit -m "feat: expose canonical Bazi temporal profiles"
```

---

### Task 7: Complete Liuyao temporal context and oracle parity

**Files:**
- Create: `src/calculators/liuyao/temporal-context.ts`
- Create: `standards/schemas/liuyao-temporal-context.schema.json`
- Create: `test/liuyao/temporal-context.test.ts`
- Modify: `src/calculators/liuyao/types.ts`
- Modify: `src/calculators/liuyao-calculator.ts`
- Modify: `src/tools/liuyao.ts`
- Modify: `conformance/liuyao/cases.json`
- Modify: `conformance/liuyao/disputes.json`
- Modify: `scripts/sync-liuyao-oracles.ts`
- Modify: `test/liuyao/differential.test.ts`

**Interfaces:**
- Consumes: exact casting instant or timeless marker, confirmed question classification and time horizon, existing Ganzhi/Six-Spirits/void/strength facts.
- Produces: `LiuyaoTemporalContextV1` nested in canonical Liuyao output.

- [ ] **Step 1: Write failing context tests**

```ts
it("binds a timed cast to one confirmed question horizon", async () => {
  const result = await timedLiuyaoFixture();
  expect(result.temporalContext).toMatchObject({
    schemaVersion: "omds.liuyao-temporal-context.v1",
    granularity: "casting-moment",
    questionHorizon: "within-three-months",
  });
});

it("keeps time-dependent facts absent for a timeless manual chart", async () => {
  expect((await timelessLiuyaoFixture()).temporalContext).toMatchObject({
    castingInstant: null,
    monthPillar: null,
    dayPillar: null,
  });
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/liuyao/temporal-context.test.ts`

Expected: FAIL because the canonical context does not exist.

- [ ] **Step 3: Implement the temporal context**

Include casting instant, time basis, timezone, effective traditional date, canonical month/day pillar IDs, Six Spirits, void branches, strength-state provenance, and normalized question horizon. Do not calculate future natal-style month/day overlays from the horizon.

- [ ] **Step 4: Extend independent oracle coverage**

Add timed boundary cases for civil/apparent-solar selection, midnight, month boundary, void branches, Six Spirits, and strength states to Yaomancy/Bopo snapshots. YiGram remains static-table provenance. Every disagreement is recorded in `disputes.json`; zero unresolved active temporal rows are required.

- [ ] **Step 5: Run tests and oracle checks**

Run: `npx vitest run test/liuyao/temporal-context.test.ts test/liuyao/differential.test.ts test/liuyao/runtime-contract.test.ts && npx tsx scripts/sync-liuyao-oracles.ts --check`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/calculators/liuyao src/tools/liuyao.ts standards/schemas/liuyao-temporal-context.schema.json conformance/liuyao scripts/sync-liuyao-oracles.ts test/liuyao
git commit -m "feat: canonicalize Liuyao temporal context"
```

---

### Task 8: Activate Liuyao/Bazi Skills, reports, and end-to-end gates

**Files:**
- Modify: `standards/method-cards/liuyao/*.yaml`
- Modify: `standards/method-cards/bazi/*.yaml`
- Modify: `standards/activation/method-activation.yaml`
- Modify: `scripts/generate-plugin-skills.ts`
- Modify: `skills/interpret-liuyao/SKILL.md`
- Modify: `skills/interpret-liuyao/references/method-pack.md`
- Modify: `skills/interpret-bazi/SKILL.md`
- Modify: `skills/interpret-bazi/references/method-pack.md`
- Create: `conformance/reports/valid-liuyao-report-v2.json`
- Create: `conformance/reports/valid-bazi-report-v2.json`
- Create: `test/e2e-liuyao-bazi-interpretation.test.ts`
- Modify: `test/plugin/report-conformance.test.ts`
- Modify: `test/plugin/skills-forward.test.ts`

**Interfaces:**
- Consumes: approved claim rules, temporal profiles, preparation/validation/widget pipeline.
- Produces: active Liuyao and Bazi v2 interpretation flows.

- [ ] **Step 1: Add failing valid-report and fail-closed cases**

Create one natal/domain and one supported temporal report per system. Add negative cases for unsourced Ten-God meaning, Liuyao outcome guarantee, Bazi display-only year label, missing countercheck, and a claim from the wrong Bazi profile.

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/e2e-liuyao-bazi-interpretation.test.ts test/plugin/report-conformance.test.ts`

Expected: FAIL until cards, activation, Skills, and fixtures agree.

- [ ] **Step 3: Update cards from approved review records**

Every newly executable workflow clause cites its approved claim-rule ID and source decision. Preserve prohibited conclusions. Activate cards only when Task 1 reviews and Tasks 5/7 oracle records are present. Regenerate OMDS, runtime manifest, compatibility manifest, and Skills.

- [ ] **Step 4: Run full Liuyao/Bazi verification**

Run:

```bash
npm run generate:omds
npm run generate:runtime-manifest
npm run generate:compatibility
npm run generate:skills
npm run check:conformance
npm run check:bazi-temporal-oracles
npx tsx scripts/sync-liuyao-oracles.ts --check
npx vitest run test/e2e-liuyao-bazi-interpretation.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add standards/method-cards standards/activation skills scripts/generate-plugin-skills.ts src/standards/generated conformance/reports test/e2e-liuyao-bazi-interpretation.test.ts test/plugin
git commit -m "feat: activate reviewed Liuyao and Bazi interpretation"
```

## Plan 3 completion gate

Run:

```bash
npm ci
npm run check:conformance
npm run check:bazi-temporal-oracles
npx tsx scripts/sync-liuyao-oracles.ts --check
npm run test:e2e
git diff --check
git status --short
```

Expected: all checks pass, no unresolved active-layer disputes remain, all four Bazi/Liuyao school selections are covered, and the worktree is clean. Do not publish until Ziwei and final integration pass Plans 4–5.

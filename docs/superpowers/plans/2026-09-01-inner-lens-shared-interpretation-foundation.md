# Inner Lens Shared Interpretation Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Establish report v2, reading-contract, method-activation, runtime-safe manifest, compatibility, evidence-index, and fail-closed guidance foundations shared by Liuyao, Bazi, and Ziwei.

**Architecture:** Extend the build-time OMDS catalog with claim-rule ownership and reviewed activation records — Task 3 below originally specified a two-role `domain-owner`/`independent-method-review` scheme; that scheme was later superseded by Plan 2A ("Inner Lens Private Owner Attestation Authority"), which replaced it with a single `normalization-safety-review` role paired with a metadata-only, revision-pinned private owner attestation of method-authority sources (see `src/standards/types.ts`'s `ReviewRecord` and `src/standards/private-owner-attestation.ts` for the shipped contract) — then generate a prose-free runtime manifest for the stateless Worker. Preserve report v1 for historical fixtures while introducing `inner-lens.interpretation-report.v2` as the only report accepted by the later runtime pipeline.

**Tech Stack:** TypeScript 5.7, Zod 3.24, AJV 8.17, YAML 2.8, Vitest 4.1, Node.js 20.19+.

**Spec:** `docs/superpowers/specs/2026-09-01-inner-lens-full-upgrade-design.md`

## Global Constraints

- Keep one stateless Cloudflare Worker with internal modules and one Inner Lens Plugin.
- Add no server-side LLM, interpretation corpus, vector database, embeddings, database, user profile storage, conversation storage, or microservice.
- Complete only the existing executable school profiles; never mix profiles in one per-system report.
- Unreviewed mappings, unresolved disputes, and temporal layers without an independent oracle remain unavailable.
- Keep full method prose, source narratives, examples, and vendor materials out of every Worker runtime import graph.
- Use `inner-lens.interpretation-report.v2` for the new pipeline; keep v1 only for historical conformance during migration.
- Preserve the exact production MCP endpoint `https://inner.lens.io.vn/mcp`.
- Do not publish partial interpretation capability before Plan 5. A limitations-only Foundation Private Beta is permitted only through `2026-09-02-inner-lens-foundation-private-beta-release.md`, with all methods and system-specific temporal schemas unavailable.

## Dependencies

- Starts from `origin/main` at or after merge commit `fc402af`.
- Produces contracts and generated artifacts consumed by Plans 2–5.
- Do not begin Plan 2 until all Plan 1 tasks are merged and `npm run check:conformance` passes.

---

### Task 1: Add interpretation report v2 without breaking v1 fixtures

**Files:**
- Create: `standards/schemas/interpretation-report-v2.schema.json`
- Create: `src/reports/v2-types.ts`
- Create: `src/reports/validate-report-v2.ts`
- Create: `src/reports/json-report-validator.ts`
- Create: `test/plugin/report-v2-schema.test.ts`
- Modify: `references/report-contract.md`
- Modify: `scripts/generate-plugin-skills.ts`

**Interfaces:**
- Consumes: existing `CanonicalId`, `InputConfidence`, and AJV no-throw validation pattern from `src/reports/validate-report.ts`.
- Produces: `InterpretationReportV2`, `InterpretationReportScaffoldV2`, `ReadingContractV2`, `EvidenceRefV2`, `validateInterpretationReportV2(value: unknown): ValidationResult`.

- [ ] **Step 1: Write the failing schema tests**

```ts
import { describe, expect, it } from "vitest";
import { validateInterpretationReportV2 } from "../../src/reports/validate-report-v2.js";

const report = {
  schemaVersion: "inner-lens.interpretation-report.v2",
  calculationSchemaVersion: "omds.ziwei-profile.v1",
  system: "ziwei",
  schoolProfileIds: ["ziwei.school.zhongzhou.v1"],
  inputConfidence: "A",
  readingContract: {
    requestType: "natal",
    domains: ["life"],
    targetPeriod: null,
    language: "vi",
    schoolProfileId: "ziwei.school.zhongzhou.v1",
  },
  structuralDiagnosis: [],
  domainAnalysis: [],
  timeline: [],
  scenarios: [],
  recommendations: [],
  limitations: ["No active reviewed domain claim was requested."],
};

describe("interpretation report v2", () => {
  it("accepts an honest empty report with an explicit limitation", () => {
    expect(validateInterpretationReportV2(report)).toEqual({ valid: true, errors: [] });
  });

  it("rejects a material block without claim-rule ownership", () => {
    const invalid = structuredClone(report);
    invalid.domainAnalysis.push({ claimId: "claim-1", centralFinding: "unsupported" });
    expect(validateInterpretationReportV2(invalid).valid).toBe(false);
  });
});
```

- [ ] **Step 2: Run the focused test and verify RED**

Run: `npx vitest run test/plugin/report-v2-schema.test.ts`

Expected: FAIL because `src/reports/validate-report-v2.ts` does not exist.

- [ ] **Step 3: Add the v2 types and schema**

Define these exact public unions in `src/reports/v2-types.ts`:

```ts
export type TemporalLayerV2 =
  | "natal" | "long-cycle" | "annual" | "monthly" | "daily" | "casting-moment";
export type TargetGranularity = Exclude<TemporalLayerV2, "natal">;

export interface TargetPeriodV2 {
  start: string;
  end: string;
  granularity: TargetGranularity;
}

export interface ReadingContractV2 {
  requestType: "natal" | "question" | "cross-method";
  domains: string[];
  targetPeriod: TargetPeriodV2 | null;
  language: "vi" | "en";
  schoolProfileId: CanonicalId;
}

export interface EvidenceRefV2 {
  evidenceId: string;
  factPath: string;
  canonicalIds: CanonicalId[];
  methodCardId: CanonicalId;
  claimRuleId: CanonicalId;
  temporalLayer: TemporalLayerV2;
  provenanceRef: string;
}

export interface RecommendationV2 {
  kind: "leverage" | "protect" | "prepare" | "avoid" | "verify";
  text: string;
  evidenceClaimIds: string[];
}
```

Require every material block to contain `claimId`, `claimRuleId`, `supportingEvidence`, `counterEvidence`, `supportLevel`, and `limitations`. Require timeline entries and scenarios to cite `evidenceClaimIds`. Require report-level `recommendations` to contain either zero entries or exactly three entries with distinct categories. Define `InterpretationReportScaffoldV2` as the v2 header plus empty arrays and computed limitations; it is not assignable to `InterpretationReportV2` until the required active obligations are filled.

Keep `standards/schemas/interpretation-report.schema.json`, `src/reports/types.ts`, and `validateInterpretationReport` unchanged for v1 compatibility.

- [ ] **Step 4: Implement the no-throw AJV validator and regenerate the readable contract**

```ts
import reportV2Schema from "../../standards/schemas/interpretation-report-v2.schema.json" with { type: "json" };

export function validateInterpretationReportV2(value: unknown): ValidationResult {
  return validateJsonAgainstReportSchema(value, reportV2Schema, {
    forbiddenProperties: ["probability", "accuracyScore", "compatibilityScore", "eventLikelihood"],
  });
}
```

Extract the existing defensive JSON snapshot and forbidden-field traversal from `validate-report.ts` into a private shared helper in `src/reports/json-report-validator.ts`; both v1 and v2 validators must use it and retain identical no-throw behavior.

Update `scripts/generate-plugin-skills.ts` so `references/report-contract.md` documents v2 first and labels v1 historical. Do not delete v1 fixtures.

- [ ] **Step 5: Run focused and regression tests**

Run: `npx vitest run test/plugin/report-v2-schema.test.ts test/plugin/report-schema.test.ts test/plugin/report-conformance.test.ts`

Expected: PASS; v1 fixtures remain valid and the new v2 empty/unavailable report passes.

- [ ] **Step 6: Commit**

```bash
git add standards/schemas/interpretation-report-v2.schema.json src/reports references/report-contract.md scripts/generate-plugin-skills.ts test/plugin/report-v2-schema.test.ts
git commit -m "feat: add interpretation report v2 contract"
```

---

### Task 2: Add shared reading-contract and temporal-envelope contracts

**Files:**
- Create: `src/interpretation/runtime/contracts.ts`
- Create: `standards/schemas/interpretation-context.schema.json`
- Create: `standards/schemas/temporal-envelope.schema.json`
- Create: `test/interpretation/runtime-contracts.test.ts`
- Modify: `src/reports/v2-types.ts`
- Modify: `test/standards/schema-contracts.test.ts`

**Interfaces:**
- Consumes: `ReadingContractV2`, `TemporalLayerV2`, `CanonicalId`.
- Produces: `TemporalEnvelopeV1`, `TemporalAvailability`, `InterpretationContextV1`, `MethodPlanEntry`, `EvidenceIndexEntry` and corresponding Zod schemas.

- [ ] **Step 1: Write failing contract tests**

```ts
it("rejects a year range declared with daily granularity", () => {
  expect(() => parseReadingContract({
    requestType: "natal",
    domains: ["career"],
    targetPeriod: { start: "2026-01-01", end: "2030-12-31", granularity: "daily" },
    language: "vi",
    schoolProfileId: "bazi.school.ziping-structure.v1",
  })).toThrow(/granularity does not match target precision/);
});

it("accepts casting-moment only for Liuyao", () => {
  expect(() => parseTemporalEnvelope({
    system: "ziwei",
    target: { start: "2026-09-01T10:00:00", end: "2026-09-01T10:00:00", granularity: "casting-moment" },
  })).toThrow(/casting-moment is Liuyao-only/);
});
```

- [ ] **Step 2: Run the test and verify RED**

Run: `npx vitest run test/interpretation/runtime-contracts.test.ts`

Expected: FAIL because the runtime contract module does not exist.

- [ ] **Step 3: Implement exact shared contracts**

```ts
export interface EvidenceIndexEntry {
  evidenceId: string;
  factPath: string;
  canonicalIds: CanonicalId[];
  temporalLayer: TemporalLayerV2;
  provenanceRef: string;
  availability: "available" | "unavailable";
}

export interface MethodPlanEntry {
  methodCardId: CanonicalId;
  order: number;
  temporalLayer: TemporalLayerV2;
  status: "active" | "unavailable" | "disputed";
  prerequisites: Array<{ id: string; satisfied: boolean; reason: string | null }>;
  obligations: string[];
}

export interface TemporalEnvelopeV1 {
  schemaVersion: "omds.temporal-envelope.v1";
  system: "liuyao" | "bazi" | "ziwei";
  target: TargetPeriodV2;
  calendarConventionId: CanonicalId;
  schoolProfileId: CanonicalId;
  timeBasis: "civil" | "local-mean-solar" | "apparent-solar";
  layers: Array<Record<string, unknown>>;
  provenance: Array<Record<string, unknown>>;
}
```

Implement `parseReadingContract(value: unknown)` and `parseTemporalEnvelope(value: unknown)` with Zod. Enforce one granularity per request, exact ISO precision, `start <= end`, and `casting-moment` only for Liuyao.

- [ ] **Step 4: Add JSON Schema parity tests**

Add both new schemas to `test/standards/schema-contracts.test.ts` and assert the JSON Schema accepts and rejects the same fixtures as the Zod parser. The context schema must require a `calculationDigest`, selected school version, evidence index, method plan, temporal availability, report scaffold, and compatibility manifest version.

- [ ] **Step 5: Run tests**

Run: `npx vitest run test/interpretation/runtime-contracts.test.ts test/standards/schema-contracts.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/interpretation/runtime/contracts.ts src/reports/v2-types.ts standards/schemas/interpretation-context.schema.json standards/schemas/temporal-envelope.schema.json test/interpretation/runtime-contracts.test.ts test/standards/schema-contracts.test.ts
git commit -m "feat: define interpretation runtime contracts"
```

---

### Task 3: Add claim-rule and two-review activation records

> **Superseded by Plan 2A:** this task, as executed at the time, built the two-role `domain-owner`/`independent-method-review` scheme shown in Steps 1 and 3 below. Plan 2A ("Inner Lens Private Owner Attestation Authority") later replaced that scheme entirely: `ReviewRecord.role` is now the single literal `"normalization-safety-review"`, and method-authority source fidelity is established by a private owner attestation (`src/standards/private-owner-attestation.ts`) rather than a second review role. The Steps below are left as a historical record of what Task 3 originally built, not as a description of the current contract — consult `src/standards/types.ts` and `src/standards/method-activation.ts` for what actually ships today.

**Files:**
- Create: `standards/schemas/method-activation.schema.json`
- Create: `standards/activation/method-activation.yaml`
- Create: `src/standards/method-activation.ts`
- Create: `test/standards/method-activation.test.ts`
- Modify: `src/standards/types.ts`
- Modify: `scripts/generate-omds.ts`
- Modify: `standards/schemas/source-register.schema.json`

**Interfaces:**
- Consumes: generated method cards, schools, disputes, and source register.
- Produces: `MethodActivationRecord`, `ClaimRuleRecord`, `ReviewRecord`, `loadMethodActivationRegistry(rootDir)` and `assertMethodActivation(catalog, registry)`.

- [ ] **Step 1: Write failing activation tests**

Historical record of the original two-role RED test — superseded by Plan 2A, see the note above the Task heading. The current `ReviewRecord.role` is the single literal `"normalization-safety-review"`, so this exact test (and the `/independent-method-review/` assertion) no longer applies to the shipped contract.

```ts
it("requires two distinct approved reviewer roles before activation", () => {
  const record = activation({
    methodCardId: "ziwei.method.domain-analysis.v1",
    state: "active",
    reviews: [{ role: "domain-owner", reviewer: "owner-a", revision: "abc", decision: "approved" }],
  });
  expect(() => assertActivationRecord(record)).toThrow(/independent-method-review/);
});

it("keeps unresolved disputes unavailable", () => {
  expect(() => assertMethodActivation(catalogWithUnresolvedDispute, activeRegistry))
    .toThrow(/unresolved dispute cannot be active/);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/standards/method-activation.test.ts`

Expected: FAIL because activation contracts do not exist.

- [ ] **Step 3: Implement the activation schema and registry parser**

Historical record of the original two-role `ReviewRecord` — superseded by Plan 2A, see the note above the Task heading. The shipped `src/standards/types.ts` instead declares `role: "normalization-safety-review"` (a single literal, not a union), with method-authority source fidelity established separately by `src/standards/private-owner-attestation.ts`.

```ts
export interface ReviewRecord {
  role: "domain-owner" | "independent-method-review";
  reviewer: string;
  revision: string;
  decision: "approved" | "rejected";
}

export interface ClaimRuleRecord {
  id: CanonicalId;
  claimType: "structural" | "domain-reflection" | "timing-reflection" | "synthesis";
  temporalLayers: TemporalLayerV2[];
  sourceIds: string[];
}

export interface MethodActivationRecord {
  methodCardId: CanonicalId;
  methodVersion: number;
  state: "active" | "unavailable" | "disputed";
  claimRules: ClaimRuleRecord[];
  oracleRefs: string[];
  reviews: ReviewRecord[];
}
```

Initialize every existing method card in `standards/activation/method-activation.yaml` as `unavailable` unless its current reviewed structural procedure already has two recorded approvals in repository history. Do not invent reviewer identities. A later system plan changes a record to `active` only in the same commit that adds both real review records and required oracle references.

Extend the source-register schema so `role` is one of `method-authority`, `calculation-library`, `calculation-oracle`, `differential-oracle`, `static-tables`, `normalization-note`, or `dissent`.

- [ ] **Step 4: Integrate activation validation into OMDS generation**

Historical record of the original two-role validation list — superseded by Plan 2A, see the note above the Task heading. The shipped `generate-omds.ts`/`assertMethodActivation` instead reject duplicate claim-rule IDs, unknown method IDs, claim rules owned by two cards, an unattested or revision-mismatched method-authority source, active records with a rejected review, active temporal rules without oracle refs, and active methods tied to unresolved disputes; there is no "same reviewer in both roles" check because there is only one review role.

`generate-omds.ts --check` must reject duplicate claim-rule IDs, unknown method IDs, claim rules owned by two cards, same reviewer in both roles, active records with a rejected review, active temporal rules without oracle refs, and active methods tied to unresolved disputes.

- [ ] **Step 5: Run focused tests and OMDS check**

Run: `npx vitest run test/standards/method-activation.test.ts test/standards/source-register.test.ts test/standards/generator.test.ts && npm run check:omds`

Expected: PASS with all unapproved capabilities explicitly unavailable.

- [ ] **Step 6: Commit**

```bash
git add standards/schemas/method-activation.schema.json standards/schemas/source-register.schema.json standards/activation/method-activation.yaml src/standards/method-activation.ts src/standards/types.ts scripts/generate-omds.ts test/standards
git commit -m "feat: gate methods with claim rules and dual review"
```

---

### Task 4: Generate a prose-free runtime validation manifest

**Files:**
- Create: `scripts/generate-runtime-validation-manifest.ts`
- Create: `src/standards/generated/runtime-validation-manifest.ts`
- Create: `standards/schemas/runtime-validation-manifest.schema.json`
- Create: `test/standards/runtime-validation-manifest.test.ts`
- Modify: `package.json`
- Modify: `scripts/check-plugin-package.ts`

**Interfaces:**
- Consumes: generated OMDS catalog plus `method-activation.yaml`.
- Produces: `runtimeValidationManifest`, `RuntimeValidationManifestV1`, `getRuntimeMethod(methodCardId)`.

- [ ] **Step 1: Write the failing generator and forbidden-content tests**

```ts
it("contains ownership and obligations but no method prose", () => {
  const serialized = JSON.stringify(runtimeValidationManifest);
  expect(serialized).toContain("ziwei.method.domain-analysis.v1");
  expect(serialized).not.toContain("workflow");
  expect(serialized).not.toContain("sources");
  expect(serialized).not.toContain("traditional");
});

it("contains only canonical claim-rule ownership", () => {
  for (const method of runtimeValidationManifest.methods) {
    for (const claimRuleId of method.claimRuleIds) {
      expect(runtimeValidationManifest.claimRuleOwner[claimRuleId]).toBe(method.id);
    }
  }
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/standards/runtime-validation-manifest.test.ts`

Expected: FAIL because the generated manifest is absent.

- [ ] **Step 3: Implement the generator**

Emit only this shape:

```ts
export interface RuntimeMethodRecord {
  id: CanonicalId;
  version: number;
  system: InsightSystem;
  schoolProfileId: CanonicalId;
  order: number;
  state: "active" | "unavailable" | "disputed";
  requires: CanonicalId[];
  claimRuleIds: CanonicalId[];
  obligationIds: string[];
  temporalLayers: TemporalLayerV2[];
  requiredSafetyCategories: ProhibitedPracticeCategory[];
}
```

Serialize through a stable key sorter. The generator must fail if any emitted value contains source locators, workflow text, reference paths, prose safety bases, or vendor paths.

- [ ] **Step 4: Add scripts and package graph checks**

Add:

```json
"generate:runtime-manifest": "tsx scripts/generate-runtime-validation-manifest.ts --write",
"check:runtime-manifest": "tsx scripts/generate-runtime-validation-manifest.ts --check"
```

Include `check:runtime-manifest` after `check:omds`. Extend `check-plugin-package.ts` to inspect every Worker chunk and reject method-card workflow text, `standards/references`, and `standards/vendor`, while allowing only `src/standards/generated/runtime-validation-manifest.ts`.

- [ ] **Step 5: Run generation and checks**

Run: `npm run generate:runtime-manifest && npm run check:runtime-manifest && npx vitest run test/standards/runtime-validation-manifest.test.ts test/plugin/package-check.test.ts`

Expected: PASS and a clean second generation.

- [ ] **Step 6: Commit**

```bash
git add scripts/generate-runtime-validation-manifest.ts src/standards/generated/runtime-validation-manifest.ts standards/schemas/runtime-validation-manifest.schema.json test/standards/runtime-validation-manifest.test.ts package.json scripts/check-plugin-package.ts test/plugin/package-check.test.ts
git commit -m "feat: generate runtime-safe method manifest"
```

---

### Task 5: Add compatibility manifest and impact ownership

**Files:**
- Create: `compatibility/inner-lens-compatibility.yaml`
- Create: `standards/schemas/compatibility-manifest.schema.json`
- Create: `scripts/generate-compatibility-manifest.ts`
- Create: `src/standards/generated/compatibility-manifest.ts`
- Create: `test/standards/compatibility-manifest.test.ts`
- Modify: `package.json`
- Modify: `src/version.ts`

**Interfaces:**
- Consumes: current package version, calculation schemas, temporal schemas, school profiles, method activation registry, report v2, Skill package version, widget renderer version.
- Produces: `CompatibilityManifestV1`, `compatibilityManifest`, `assertCompatibleArtifactSet(actual)`.

- [ ] **Step 1: Write failing compatibility tests**

```ts
it("rejects an unpinned Ziwei method version", () => {
  expect(() => assertCompatibleArtifactSet({
    ...compatibilityManifest,
    methods: { ...compatibilityManifest.methods, "ziwei.method.domain-analysis.v1": 99 },
  })).toThrow(/compatibility mismatch/);
});

it("pins all four packaged Skills", () => {
  expect(Object.keys(compatibilityManifest.skills).sort()).toEqual([
    "interpret-bazi", "interpret-liuyao", "interpret-ziwei", "synthesize-metaphysics",
  ]);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/standards/compatibility-manifest.test.ts`

Expected: FAIL because compatibility artifacts do not exist.

- [ ] **Step 3: Implement the manifest generator**

The YAML source must pin exact versions for `worker`, `plugin`, `report`, `runtimeManifest`, `widget`, each calculator and temporal schema, every active school, every method, and all four Skills. Add impact ownership values `shared`, `liuyao`, `bazi`, `ziwei`, `synthesis`, and `widget` to each artifact record.

- [ ] **Step 4: Add read-only generation scripts**

Add `generate:compatibility` and `check:compatibility` scripts. Include the read-only check in `check:conformance`. Export the current Worker release version from `src/version.ts` and assert it equals the compatibility manifest.

- [ ] **Step 5: Run tests**

Run: `npm run generate:compatibility && npm run check:compatibility && npx vitest run test/standards/compatibility-manifest.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add compatibility standards/schemas/compatibility-manifest.schema.json scripts/generate-compatibility-manifest.ts src/standards/generated/compatibility-manifest.ts src/version.ts test/standards/compatibility-manifest.test.ts package.json
git commit -m "feat: pin Inner Lens artifact compatibility"
```

---

### Task 6: Build canonical evidence indexes and stable calculation digests

**Files:**
- Create: `src/interpretation/runtime/json-path.ts`
- Create: `src/interpretation/runtime/evidence-index.ts`
- Create: `src/interpretation/runtime/calculation-digest.ts`
- Create: `test/interpretation/evidence-index.test.ts`
- Create: `test/interpretation/calculation-digest.test.ts`
- Modify: `src/standards/ziwei-structural-evidence.ts`

**Interfaces:**
- Consumes: exact canonical Liuyao, Bazi, or Ziwei result and provenance arrays.
- Produces: `buildEvidenceIndex(system, canonicalResult): EvidenceIndexEntry[]`, `resolveFactPath(root, path)`, `calculationDigest(value): Promise<string>`.

- [ ] **Step 1: Write failing evidence-index tests**

```ts
it("indexes Ziwei star fields using exact array paths and canonical IDs", async () => {
  const profile = await canonicalZiweiFixture();
  const entries = buildEvidenceIndex("ziwei", profile);
  expect(entries).toContainEqual(expect.objectContaining({
    factPath: "palaces[0].stars[0].starId",
    canonicalIds: [profile.palaces[0]!.stars[0]!.starId],
    temporalLayer: "natal",
  }));
});

it("does not index display.decadal or display.ages", async () => {
  const entries = buildEvidenceIndex("ziwei", await canonicalZiweiFixture());
  expect(entries.some(({ factPath }) => factPath.startsWith("display."))).toBe(false);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/interpretation/evidence-index.test.ts test/interpretation/calculation-digest.test.ts`

Expected: FAIL because the modules do not exist.

- [ ] **Step 3: Implement strict path resolution and indexing**

Allow only identifiers and dense numeric array indices:

```ts
const FACT_PATH = /^(?:[A-Za-z][A-Za-z0-9]*)(?:\.[A-Za-z][A-Za-z0-9]*|\[(?:0|[1-9][0-9]*)\])*$/;
```

Index canonical fields from the canonical envelopes only. Derive `provenanceRef` from the exact source record index. Sort entries by `factPath`, then canonical ID. Throw on duplicate `evidenceId`, unresolved provenance, custom prototypes, sparse arrays, accessors, or cyclic input.

- [ ] **Step 4: Implement stable SHA-256 digesting**

Use `crypto.subtle.digest("SHA-256", bytes)` over recursively key-sorted, JSON-safe canonical data. Exclude `viewModel`, `overview`, and other presentation extras from the digest. Assert reordered object keys produce the same digest while any canonical fact change produces a different digest.

- [ ] **Step 5: Run tests**

Run: `npx vitest run test/interpretation/evidence-index.test.ts test/interpretation/calculation-digest.test.ts test/plugin/report-conformance.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/interpretation/runtime src/standards/ziwei-structural-evidence.ts test/interpretation
git commit -m "feat: index canonical evidence for reports"
```

---

### Task 7: Replace legacy semantic prompts with fail-closed routing

**Files:**
- Modify: `src/interpretation/overview.ts`
- Modify: `src/interpretation/bazi-brief.ts`
- Modify: `src/interpretation/ziwei-brief.ts`
- Modify: `src/interpretation/liuyao-brief.ts`
- Modify: `src/policies/conversation-policy.ts`
- Modify: `src/tools/profile.ts`
- Modify: `src/tools/liuyao.ts`
- Test: `test/bazi-brief.test.ts`
- Test: `test/ziwei-brief.test.ts`
- Test: `test/liuyao-brief.test.ts`
- Test: `test/conversation-policy.test.ts`
- Test: `test/plugin/conversation-policy.test.ts`

**Interfaces:**
- Consumes: `ReadingContractV2` and future `prepare_interpretation` routing.
- Produces: fact-only `overview` with `mappingStatus`, canonical school ID, and no semantic prompt authority.

- [ ] **Step 1: Replace tests that expect unsourced domain prompts**

```ts
it("marks a legacy domain mapping unavailable instead of prompting a meaning", () => {
  const overview = createZiweiInterpretationBrief(profile, "Nguyễn An");
  expect(overview.sections.find(({ domain }) => domain === "career")).toMatchObject({
    mappingStatus: "unavailable",
    mechanism: "unavailable-no-reviewed-canonical-mapping",
  });
  expect(JSON.stringify(overview)).not.toContain("môi trường làm việc phù hợp");
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/bazi-brief.test.ts test/ziwei-brief.test.ts test/liuyao-brief.test.ts test/conversation-policy.test.ts`

Expected: FAIL because the existing briefs still emit `allowedMeaning.prompt`.

- [ ] **Step 3: Implement fail-closed overview metadata**

Remove `allowedMeaning.prompt`. Add:

```ts
interface OverviewSection<D extends string> {
  domain: D;
  evidence: OverviewEvidence[];
  mechanism: "reviewed-method-card" | "unavailable-no-reviewed-canonical-mapping";
  mappingStatus: "available" | "unavailable";
  methodCardIds: string[];
}
```

Use canonical school IDs in `schoolDeclaration`. Existing facts remain display guidance only and never satisfy v2 evidence references.

- [ ] **Step 4: Replace runtime prose with routing-only instructions**

Update `conversation-policy.ts` to require `prepare_interpretation` after calculation and to prohibit direct interpretation from `overview`. Remove the instruction to cover every `overview.requiredDomains`. State that unavailable mappings remain unavailable and that no timing may be inferred from display values or the current clock.

- [ ] **Step 5: Run focused and policy tests**

Run: `npx vitest run test/bazi-brief.test.ts test/ziwei-brief.test.ts test/liuyao-brief.test.ts test/conversation-policy.test.ts test/plugin/conversation-policy.test.ts`

Expected: PASS with no unsourced person/domain prompts.

- [ ] **Step 6: Commit**

```bash
git add src/interpretation src/policies/conversation-policy.ts src/tools/profile.ts src/tools/liuyao.ts test/bazi-brief.test.ts test/ziwei-brief.test.ts test/liuyao-brief.test.ts test/conversation-policy.test.ts test/plugin/conversation-policy.test.ts
git commit -m "fix: fail closed on unsourced interpretation mappings"
```

---

### Task 8: Close the shared-foundation conformance gate

**Files:**
- Modify: `docs/architecture.md`
- Modify: `docs/connect-chatgpt.md`
- Modify: `test/plugin/ci-conformance.test.ts`
- Modify: `test/plugin/composed-gate-adversarial.test.ts`
- Modify: `test/plugin/skills-forward.test.ts`
- Modify: `package.json`

**Interfaces:**
- Consumes: all artifacts from Tasks 1–7.
- Produces: a clean, documented shared foundation ready for Plan 2.

- [ ] **Step 1: Add a failing composed-gate mutation**

Extend the adversarial fixture to inject method prose into `runtime-validation-manifest.ts`, activate a method with one reviewer, and point a v2 evidence ref into `display.decadal`. Assert `npm run check:conformance` rejects all three mutations without echoing injected secrets or raw content.

- [ ] **Step 2: Run the composed gate and verify RED**

Run: `npx vitest run test/plugin/composed-gate-adversarial.test.ts`

Expected: FAIL until all new read-only checks are wired into `check:conformance`.

- [ ] **Step 3: Wire the complete shared gate**

The command order must be:

```json
"check:conformance": "npm run check:omds && npm run check:runtime-manifest && npm run check:compatibility && npm run check:skills && npm run check:plugin && npm run build && npm run typecheck:contracts && npm run test"
```

Update architecture and connection docs with the prepare/validate/widget boundary, report v2 migration, and the statement that this plan does not yet enable full interpretation capability.

- [ ] **Step 4: Run the full gate from a clean dependency install**

Run: `npm ci && npm run check:conformance && npx tsx scripts/sync-liuyao-oracles.ts --check && git diff --check`

Expected: all commands PASS. Generated artifacts may be changed only by the explicit write-mode commands already committed in earlier tasks.

- [ ] **Step 5: Commit**

```bash
git add docs/architecture.md docs/connect-chatgpt.md test/plugin package.json
git commit -m "test: close shared interpretation foundation gate"
```

## Plan 1 completion gate

Run:

```bash
npm ci
npm run check:conformance
npx tsx scripts/sync-liuyao-oracles.ts --check
git diff --check
git status --short
```

Expected: all checks pass and `git status --short` is empty. Do not enable runtime interpretation tools until Plan 2 is implemented.

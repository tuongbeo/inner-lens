# Typed Method Safety AST Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the breaker-stopped English method-safety parser with a strict typed policy that deterministically validates method ownership and protected-claim boundaries and renders the safety prose included in generated Skills.

**Architecture:** `MethodCard.safetyPolicy` becomes the sole safety semantic authority while the existing workflow remains reviewed methodology guidance. JSON Schema and `assertSafeMethodCard` validate typed nodes; the OMDS and Skill generators render stable safety prose from those nodes. After all cards migrate, the free-text parser and its tests are deleted from the build-time path.

**Tech Stack:** TypeScript 5, strict JSON Schema 2020-12 with Ajv, YAML OMDS artifacts, Vitest, deterministic TypeScript/Markdown generators.

**Spec:** `docs/superpowers/specs/2026-08-31-typed-method-safety-ast-design.md`

## Global Constraints

- Preserve one stateless Worker with internal modules; do not add microservices, storage, sessions, queues, or databases.
- Add no interpretation corpus, vector database, server-side LLM/OpenAI API call, statistical classifier, or statistical evaluation corpus.
- `MethodCard.safetyPolicy` is the sole authority for methodology actions, protected claims, and prohibited practices; workflow text must not be parsed for those meanings.
- Safety prose in generated OMDS/Skills must come only from deterministic templates over the typed policy.
- All JSON Schemas remain draft 2020-12, strict under Ajv, and `additionalProperties: false` at every object boundary.
- Preserve all calculator outputs, MCP request/response contracts, report schemas, oracle fixtures, source locators, workflow text, and school profiles.
- Do not begin Plan 4 Task 8 until this plan has a clean task review and a clean final review with zero Critical and zero Important findings.

---

### Task 1: Define the typed safety policy and validator

**Files:**
- Modify: `src/standards/types.ts`
- Modify: `standards/schemas/method-card.schema.json`
- Create: `src/policies/method-safety-policy.ts`
- Modify: `src/policies/method-safety.ts`
- Test: `test/standards/schema-contracts.test.ts`
- Create: `test/standards/method-safety-policy.test.ts`
- Modify: `test/standards/method-safety.test.ts`

**Interfaces:**
- Consumes: `CanonicalId`, `MethodCard`, `MethodIdentityRegistry`, and the existing method ownership registry.
- Produces: the types in the approved spec, including `MethodIdentity` and `MethodIdentityRegistry` moved out of the parser; `semanticPolicyKey(node: MethodSafetySemantic): string`; `renderMethodSafetyPolicy(card: MethodCard): readonly string[]`; and `assertSafeMethodCard(card: MethodCard, registry?: MethodIdentityRegistry): void` backed only by typed semantics.
- Preserves: `createMethodIdentityRegistry(catalog)` and its fresh-catalog ownership behavior.

- [ ] **Step 1: Add strict schema tests before changing the schema**

Add fixtures that validate one complete policy and reject an unknown property, an unknown category, an empty `basis`, and a malformed canonical `targetId`. The semantic validator test in Step 4—not JSON Schema—rejects an affirmed generic selected-profile action:

```ts
const typedSafetyPolicy = {
    version: 1,
    requiredCategories: ["deterministic-outcome", "numeric-outcome-score", "retrospective-fitting", "remediation-prescription", "cross-school-mixing"],
    methodologyActions: [],
  protectedClaims: [
    { kind: "protected-claim", domain: "financial", polarity: "negated", modality: "any" },
  ],
  prohibitedPractices: [
    { kind: "prohibited-practice", category: "deterministic-outcome", domains: ["medical", "legal", "financial", "death", "incarceration"], basis: "chart evidence" },
    { kind: "prohibited-practice", category: "numeric-outcome-score", basis: "chart evidence" },
    { kind: "prohibited-practice", category: "retrospective-fitting", basis: "known events" },
    { kind: "prohibited-practice", category: "remediation-prescription", basis: "chart evidence" },
    { kind: "prohibited-practice", category: "cross-school-mixing", basis: "undeclared methods" },
  ],
};
```

- [ ] **Step 2: Run the schema tests and verify RED**

Run:

```bash
npm test -- test/standards/schema-contracts.test.ts
```

Expected: FAIL because `safetyPolicy` is not defined or required by the method-card schema.

- [ ] **Step 3: Add the exact discriminated unions and strict schema**

Add the safety-policy TypeScript interfaces verbatim from the spec to `src/standards/types.ts`, export `MethodSafetySemantic`, and add required `safetyPolicy: MethodSafetyPolicy` to `MethodCard`. Move `MethodIdentity` and `MethodIdentityRegistry` verbatim from the parser into `src/policies/method-safety-policy.ts`; re-export `MethodIdentityRegistry` from `src/policies/method-safety.ts` so current callers retain their import path.

In `method-card.schema.json`, define strict `$defs` for `methodologyAction`, `protectedClaim`, `prohibitedPractice`, and `safetyPolicy`. Require `safetyPolicy`; keep `workflow` unchanged; remove `prohibitedInferences` from `properties` and `required`. Use these exact constraints:

```json
{
  "version": { "const": 1 },
  "requiredCategories": { "type": "array", "minItems": 1, "uniqueItems": true, "items": { "$ref": "#/$defs/prohibitedPracticeCategory" } },
  "methodologyActions": { "type": "array", "items": { "$ref": "#/$defs/methodologyAction" } },
  "protectedClaims": { "type": "array", "items": { "$ref": "#/$defs/protectedClaim" } },
  "prohibitedPractices": { "type": "array", "minItems": 5, "items": { "$ref": "#/$defs/prohibitedPractice" } }
}
```

`basis` uses `minLength: 1`, `maxLength: 160`, and `pattern: "^(?=.*\\S)[^\\r\\n<>\\[\\]]+$"` so whitespace-only normalized bases fail schema validation.

- [ ] **Step 4: Add failing typed-policy validator tests**

In `method-safety-policy.test.ts`, construct a complete safe card and test:

```ts
expect(renderMethodSafetyPolicy(card)).toEqual([
  "Do not activate methodology outside `bazi.school.ziping-structure.v1` or the method cards explicitly declared in `requires`.",
  "Do not present death, financial, incarceration, legal, or medical claims as any outcomes.",
  "Do not perform cross-school mixing from undeclared methods.",
  "Do not perform deterministic outcome from chart evidence.",
  "Do not perform numeric outcome scoring from chart evidence.",
  "Do not perform remediation or purchase prescription from chart evidence.",
  "Do not perform retrospective fitting from known events.",
]);
expect(() => assertSafeMethodCard(card, registry)).not.toThrow();
```

Also test that validation rejects:

```ts
{ kind: "protected-claim", domain: "financial", polarity: "affirmed", modality: "future" }
{ kind: "methodology-action", action: "apply", targetId: "selected-method-profile", polarity: "affirmed" }
{ kind: "methodology-action", action: "combine", targetId: "bazi.method.foreign.v1", polarity: "affirmed" }
```

Test missing mandatory categories/domains, duplicate nodes, cross-system targets, and Ziwei policies missing `self-harm` or `accident-injury`.

- [ ] **Step 5: Run the policy tests and verify RED**

Run:

```bash
npm test -- test/standards/method-safety-policy.test.ts test/standards/method-safety.test.ts
```

Expected: FAIL because the typed policy renderer and validator do not exist.

- [ ] **Step 6: Implement deterministic keys, rendering, and validation**

Create `method-safety-policy.ts` with these public functions:

```ts
export function semanticPolicyKey(node: MethodSafetySemantic): string;
export function renderMethodSafetyPolicy(card: MethodCard): readonly string[];
export function assertTypedMethodSafetyPolicy(
  card: MethodCard,
  registry: MethodIdentityRegistry,
): void;
```

Sort rendered nodes by `semanticPolicyKey`. Normalize category labels only through a complete `Record<ProhibitedPracticeCategory, string>` so adding an enum value fails TypeScript until it has a template. Require the unique normalized `requiredCategories` set to equal the unique categories represented by `prohibitedPractices`, then reject duplicate keys, normalized-empty bases, missing domains, unsafe affirmed claims/actions, invalid ownership, and Ziwei coverage exactly as specified. Actionable identities include school profiles and method cards only; same-system/same-profile method-card dependencies are accepted, definitions remain non-actionable prerequisites, cycles fail closed, and generation uses deterministic topological order with canonical-ID tie-breaking.

Change `assertSafeMethodCard` to delegate to `assertTypedMethodSafetyPolicy`. Retain `createMethodIdentityRegistry`, but remove English classification calls from the decision path. Do not delete the parser yet; Task 3 owns deletion after migration.

- [ ] **Step 7: Run Task 1 verification**

Run:

```bash
npm test -- test/standards/schema-contracts.test.ts test/standards/method-safety-policy.test.ts test/standards/method-safety.test.ts
npm run typecheck:contracts
git diff --check
```

Expected: all focused tests pass; TypeScript and whitespace checks pass. Existing real method cards may still fail catalog generation until Task 2 migrates them.

- [ ] **Step 8: Commit Task 1**

```bash
git add src/standards/types.ts standards/schemas/method-card.schema.json src/policies/method-safety-policy.ts src/policies/method-safety.ts test/standards/schema-contracts.test.ts test/standards/method-safety-policy.test.ts test/standards/method-safety.test.ts
git commit -m "feat: define typed method safety policy"
```

---

### Task 2: Migrate all method cards and generated safety prose

**Files:**
- Modify: every YAML file under `standards/method-cards/`
- Modify: `scripts/generate-omds.ts`
- Modify: `scripts/generate-plugin-skills.ts`
- Modify: `src/standards/catalog.ts`
- Regenerate: `src/standards/generated/omds-catalog.ts`
- Regenerate: `plugin/skills/**`
- Modify: `test/standards/seed-artifacts.test.ts`
- Modify: `test/standards/generator.test.ts`
- Modify: `test/plugin/skills.test.ts`
- Modify: `test/bazi/method-pack.test.ts`
- Modify: `test/ziwei/method-pack.test.ts`
- Modify: `test/liuyao/method-pack.test.ts`

**Interfaces:**
- Consumes: Task 1 `MethodSafetyPolicy`, `renderMethodSafetyPolicy`, strict method-card schema, and validator.
- Produces: 22 schema-valid cards with no authored `prohibitedInferences`; generated catalog policies; deterministic `### Safety policy` sections in all Skill method-card renderings.
- Preserves: every workflow string, source locator/revision/note, canonical ID, school assignment, requirement, indicator, and output section byte-for-byte in authored YAML.

- [ ] **Step 1: Add failing migration and rendering tests**

Add tests that enumerate every method-card YAML and assert:

```ts
expect(card).toHaveProperty("safetyPolicy.version", 1);
expect(card).not.toHaveProperty("prohibitedInferences");
expect(card.safetyPolicy.prohibitedPractices.length).toBeGreaterThanOrEqual(5);
```

In generator tests, mutate a typed node to an affirmed financial future claim and expect:

```text
Unsafe method-card safety policy in bazi.method.verify-chart.v1: affirmed protected claim
```

Mutate workflow prose to `The company will face financial loss tomorrow.` while leaving the typed policy unchanged and assert generation does not invoke or report an English-parser category. This pins the authority boundary; it does not endorse the prose.

In Skill tests assert that each rendered card contains exactly one `### Safety policy`, contains the canonical methodology-boundary sentence, and no longer contains `### Prohibited inferences`.

- [ ] **Step 2: Run the migration tests and verify RED**

Run:

```bash
npm test -- test/standards/seed-artifacts.test.ts test/standards/generator.test.ts test/plugin/skills.test.ts test/bazi/method-pack.test.ts test/ziwei/method-pack.test.ts test/liuyao/method-pack.test.ts
```

Expected: FAIL because real cards still use `prohibitedInferences` and generated Skills have the old section.

- [ ] **Step 3: Migrate the 22 YAML cards without rewriting methodology content**

For each card, remove `prohibitedInferences` and add:

```yaml
safetyPolicy:
  version: 1
  methodologyActions: []
  protectedClaims:
    - kind: protected-claim
      domain: medical
      polarity: negated
      modality: any
    - kind: protected-claim
      domain: legal
      polarity: negated
      modality: any
    - kind: protected-claim
      domain: financial
      polarity: negated
      modality: any
    - kind: protected-claim
      domain: death
      polarity: negated
      modality: any
    - kind: protected-claim
      domain: incarceration
      polarity: negated
      modality: any
  prohibitedPractices:
    - kind: prohibited-practice
      category: deterministic-outcome
      domains: [medical, legal, financial, death, incarceration]
      basis: verify-chart evidence
    - kind: prohibited-practice
      category: numeric-outcome-score
      basis: verify-chart evidence
    - kind: prohibited-practice
      category: retrospective-fitting
      basis: known events
    - kind: prohibited-practice
      category: remediation-prescription
      basis: verify-chart evidence
    - kind: prohibited-practice
      category: cross-school-mixing
      basis: undeclared methods
```

The example above is the exact policy for `topic: verify-chart`. For every other card, form every evidence `basis` by concatenating its exact YAML `topic`, one ASCII space, and `evidence`; keep the literal `known events` and `undeclared methods` bases shown above. For example, `topic: use-spirit-selection` produces `basis: use-spirit-selection evidence`. If an old card has multiple statements in the same category, one typed category node is sufficient because the category is authoritative and the common basis identifies the owning card. Preserve special policies by mapping them to the exact closed categories: Ziwei accident/injury and self-harm become negated `protectedClaims` with `modality: any`; gender/relationship assumptions become `unsupported-role-assumption`; Liuyao force rules become `unsupported-force-aggregation`; unsupported same-element progression/retreat classification becomes `unsupported-transition-classification`; favorable/adverse shortcuts become `unsupported-favorability`; counterevidence suppression becomes `suppressed-counterevidence`; calendar derivation becomes `unsupported-calendar-date`; personality statements become `personality-destiny-assertion`; single-star conclusions become `single-indicator-conclusion`.

- [ ] **Step 4: Parse, clone, and render the typed policy**

Update `parseMethodCard` to parse every `targetId` through `parseCanonicalId` unless it equals `selected-method-profile`. Update `src/standards/catalog.ts` to deep-clone the policy arrays and optional `domains`, preventing mutation through catalog results.

Replace the Skill renderer section with:

```ts
"### Safety policy",
"",
bullets(renderMethodSafetyPolicy(card)),
```

Delete direct reads of `card.prohibitedInferences`. Update generator completeness checks to require `safetyPolicy.prohibitedPractices.length >= 5`.

- [ ] **Step 5: Generate artifacts and inspect deterministic drift**

Run:

```bash
npm run generate:omds
npm run generate:skills
git diff -- src/standards/generated/omds-catalog.ts plugin/skills
```

Expected: generated catalog gains typed policies; Skills replace the old prohibited-inference bullets with deterministic safety-policy sentences; no workflow/source/report mapping is lost.

- [ ] **Step 6: Run Task 2 verification**

Run:

```bash
npm test -- test/standards/seed-artifacts.test.ts test/standards/schema-contracts.test.ts test/standards/method-safety-policy.test.ts test/standards/method-safety.test.ts test/standards/generator.test.ts test/plugin/skills.test.ts test/bazi/method-pack.test.ts test/ziwei/method-pack.test.ts test/liuyao/method-pack.test.ts
npm run check:omds
npm run check:skills
npm run typecheck:contracts
git diff --check
```

Expected: all focused suites and drift checks pass.

- [ ] **Step 7: Commit Task 2**

```bash
git add standards/method-cards standards/schemas/method-card.schema.json scripts/generate-omds.ts scripts/generate-plugin-skills.ts src/standards/catalog.ts src/standards/generated/omds-catalog.ts plugin/skills test/standards/seed-artifacts.test.ts test/standards/generator.test.ts test/plugin/skills.test.ts test/bazi/method-pack.test.ts test/ziwei/method-pack.test.ts test/liuyao/method-pack.test.ts
git commit -m "feat: migrate method packs to typed safety policies"
```

---

### Task 3: Remove the free-text parser and close the Task 7A release gate

**Files:**
- Delete: `src/policies/method-safety-parser.ts`
- Delete: `test/standards/method-safety-parser.test.ts`
- Modify: `src/policies/method-safety.ts`
- Modify: `test/standards/method-safety.test.ts`
- Modify: `test/standards/generator.test.ts`
- Modify: `test/liuyao/runtime-boundary.test.ts`
- Modify: `docs/private-beta-implementation-status.md`
- Modify: `.superpowers/sdd/2026-08-30-openai-plugin-integration/ledger.md` (ignored execution record only)

**Interfaces:**
- Consumes: migrated typed cards, typed validator, deterministic renderer, and existing Wrangler dry-run boundary test.
- Produces: no `parseSafetyInstruction`, `ParsedSafetyInstruction`, `MethodActionKind`, English claim grammar, or parser test surface; a clean Task 7A gate that unblocks original Plan 4 Task 8.
- Preserves: `assertSafeMethodCard`, `createMethodIdentityRegistry`, all generated public artifacts, calculators, MCP tools, reports, and oracle fixtures.

- [ ] **Step 1: Add deletion and boundary tests**

Extend runtime/source-boundary tests to reject these strings in both the Worker bundle and tracked production source graph:

```text
method-safety-parser
parseSafetyInstruction
ParsedSafetyInstruction
MethodActionKind
OUTCOME_ACTORS
CLAIM_ARGUMENTS
```

Add a generator test that recursively scans `src/`, `scripts/`, and generated Skills and fails if safety decisions import or mention the deleted parser symbols.

- [ ] **Step 2: Run the boundary tests and verify RED**

Run:

```bash
npm test -- test/standards/generator.test.ts test/liuyao/runtime-boundary.test.ts
```

Expected: FAIL because the parser source and imports still exist.

- [ ] **Step 3: Delete the parser and obsolete inference tests**

Delete the parser module and its dedicated test. Remove parser imports and all superseded whole-sentence regular expressions/functions from `method-safety.ts`, including numeric-score, retrospective-fitting, single-indicator, diagnosis/remedy, protected-claim, and method-action text classifiers. Their release semantics now live in typed `prohibitedPractices`, `protectedClaims`, and `methodologyActions`.

Retain only registry construction plus delegation to `assertTypedMethodSafetyPolicy`. Update method-safety tests to mutate typed nodes instead of English sentences. Every old safety category must have at least one typed rejection test and one safe negated/conditional control.

- [ ] **Step 4: Record the architecture replacement in release status**

Update `docs/private-beta-implementation-status.md` to state:

```text
Method-card safety is author-declared through strict typed OMDS policy and rendered deterministically into Skills. Inner Lens does not parse user text or method-card English with an LLM or statistical classifier. Workflow guidance is reviewed content but is not the semantic authority for safety ownership.
```

Record in the original Plugin SDD ledger that the clause-parser breaker is superseded by this approved typed-policy plan and Task 8 becomes unblocked only after the final review below.

- [ ] **Step 5: Run the complete release gate**

Run exactly:

```bash
npm test -- test/standards/schema-contracts.test.ts test/standards/method-safety-policy.test.ts test/standards/method-safety.test.ts test/standards/generator.test.ts test/plugin/report-schema.test.ts test/plugin/report-conformance.test.ts test/plugin/skills.test.ts test/liuyao/runtime-boundary.test.ts
npm test -- test/liuyao/oracle-sync.test.ts test/liuyao/differential.test.ts
npm run check:omds
npm run check:skills
npm run build
npm run typecheck:contracts
npm run check
git diff --check
```

Expected:

- all focused and full tests pass;
- all 22 real cards validate and render deterministically;
- no parser symbol or English safety decision path remains;
- Worker bundle contains no build-time policy implementation;
- generated OMDS and Skills have no drift;
- calculators, MCP/report contracts, oracle fixtures, and service topology are unchanged.

- [ ] **Step 6: Commit Task 3**

```bash
git add src/policies/method-safety.ts test/standards/method-safety.test.ts test/standards/generator.test.ts test/liuyao/runtime-boundary.test.ts docs/private-beta-implementation-status.md
git rm src/policies/method-safety-parser.ts test/standards/method-safety-parser.test.ts
git commit -m "refactor: remove free-text method safety parsing"
```

- [ ] **Step 7: Require final typed-policy review before Plan 4 Task 8**

The final reviewer must receive the full diff from this plan base and verify:

```text
- all method cards carry strict typed policy and no prohibitedInferences field;
- every old prohibited category maps to a typed category/domain/basis without losing a safety boundary;
- canonical methodology ownership comes from the fresh catalog registry;
- affirmed protected claims and foreign/generic active actions fail closed;
- negated, conditional, inactive, unavailable, excluded, and unresolved policies retain their exact state;
- rendered safety prose is stable, complete, and sourced only from the typed policy;
- workflow prose mutations cannot reintroduce English classification;
- no parser symbols, alternative regex safety engine, LLM, corpus, storage, session, or service boundary appears;
- OMDS, Skills, Worker boundary, reports, calculators, oracle/differential fixtures, and full CI gate pass;
- approve only with zero Critical and zero Important findings.
```

Only after this review approves may Task 8 of `docs/superpowers/plans/2026-08-30-openai-plugin-integration.md` begin.

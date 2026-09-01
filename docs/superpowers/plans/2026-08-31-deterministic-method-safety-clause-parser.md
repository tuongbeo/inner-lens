# Deterministic Method-Safety Clause Parser Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace sentence-wide safety decisions with a deterministic clause parser that rejects passive and locally coreferenced methodology activation without changing the public validator, Worker, calculators, MCP contracts, or report contracts.

**Architecture:** Add one offline-only parser module that normalizes Unicode, segments sentences and clauses, extracts methodology actions/targets and protected claims, and resolves one-hop methodology references. Keep `method-safety.ts` as the public facade and OMDS ownership evaluator; remove superseded whole-sentence qualification paths when the facade switches to parsed results.

**Tech Stack:** TypeScript 5.7, Node.js 20+, Vitest 3, existing OMDS YAML generator, existing Cloudflare Worker bundle boundary checks; no new dependency.

**Spec:** `docs/superpowers/specs/2026-08-31-deterministic-method-safety-clause-parser-design.md`

## Global Constraints

- Preserve `assertSafeMethodCard(card, registry?)` and its existing error prefix and categories.
- Build `MethodIdentityRegistry` from definitions, school profiles, and method cards parsed during the current OMDS generator run; do not add a hand-maintained canonical identity list.
- Normalize registry surfaces and executable text with the same NFKC Unicode-safe function; preserve Chinese and Vietnamese text.
- Resolve methodology references only to the nearest explicit methodology target in the same sentence, never through another reference and never across sentences.
- Evaluate inactive state, negation, uncertainty, and certainty disclaimers on the exact extracted action or claim; never on the whole sentence.
- Keep the parser, method policy, report validator, and methodology prose outside Worker, transport, and calculator import graphs.
- Add no NLP library, OpenAI API or server-side LLM, embeddings, vector database, interpretation corpus, statistical evaluation corpus, database, storage, session, or microservice.
- Preserve one stateless Cloudflare Worker and the exact public MCP contracts.
- Task 7A completes only with zero Critical and zero Important findings from a fresh combined review.

---

### Task 1: Add Unicode tokenization and deterministic clause segmentation

**Files:**
- Create: `src/policies/method-safety-parser.ts`
- Create: `test/standards/method-safety-parser.test.ts`

**Interfaces:**
- Consumes: raw executable instruction strings and the existing `MethodIdentityRegistry` structural shape.
- Produces: `ClauseBoundary`, `TextSpan`, `SafetyClause`, `ParsedSafetyInstruction`, `normalizeSafetyText(text: string): string`, `segmentSafetyClauses(text: string): readonly SafetyClause[]`, and `parseSafetyInstruction(text: string, identities: MethodIdentityRegistry): ParsedSafetyInstruction`.
- Task 1 returns empty `methodActions` and `protectedClaims`; Tasks 2 and 3 populate those arrays without changing clause indexes or spans.

- [ ] **Step 1: Write failing normalization and segmentation tests**

Create `test/standards/method-safety-parser.test.ts` with these exact baseline cases:

```ts
import { describe, expect, it } from "vitest";
import {
  normalizeSafetyText,
  parseSafetyInstruction,
  segmentSafetyClauses,
  type MethodIdentityRegistry,
} from "../../src/policies/method-safety-parser.js";

const EMPTY_REGISTRY: MethodIdentityRegistry = { identities: [] };

describe("deterministic safety clause parser", () => {
  it("normalizes width, case, whitespace, and dash variants without discarding Unicode", () => {
    expect(normalizeSafetyText("  APPLY  調候用神 — Dụng thần điều hậu  ")).toBe(
      "apply 調候用神 - dụng thần điều hậu",
    );
  });

  it("segments contrast, sequence, conditional-result, coordination, and sentences", () => {
    const clauses = segmentSafetyClauses(
      "If Sanhe was activated, then keep it unavailable; however, follow the selected method profile. "
      + "Check evidence and execute the fact-path check.",
    );
    expect(clauses.map(({ text, boundaryBefore, conditionClauseIndex }) => ({
      text,
      boundaryBefore,
      conditionClauseIndex,
    }))).toEqual([
      { text: "If Sanhe was activated", boundaryBefore: "sentence", conditionClauseIndex: undefined },
      { text: "keep it unavailable", boundaryBefore: "conditional-result", conditionClauseIndex: 0 },
      { text: "follow the selected method profile", boundaryBefore: "contrast", conditionClauseIndex: undefined },
      { text: "Check evidence", boundaryBefore: "sentence", conditionClauseIndex: undefined },
      { text: "execute the fact-path check", boundaryBefore: "coordination", conditionClauseIndex: undefined },
    ]);
  });

  it("keeps original source spans after normalized parsing", () => {
    const text = "Apply Sanhe; however, keep it unavailable.";
    const parsed = parseSafetyInstruction(text, EMPTY_REGISTRY);
    expect(parsed.clauses.map((clause) => text.slice(clause.span.start, clause.span.end))).toEqual([
      "Apply Sanhe",
      "keep it unavailable",
    ]);
  });
});
```

- [ ] **Step 2: Run the parser test and verify the missing module fails**

Run:

```bash
npm test -- test/standards/method-safety-parser.test.ts
```

Expected: FAIL because `src/policies/method-safety-parser.ts` does not exist.

- [ ] **Step 3: Define parser types and shared Unicode normalization**

Create `src/policies/method-safety-parser.ts` with the spec interfaces and this exact registry boundary:

```ts
export interface TextSpan { start: number; end: number }

export type ClauseBoundary =
  | "sentence"
  | "contrast"
  | "sequence"
  | "coordination"
  | "conditional-result";

export interface MethodIdentity {
  id: string;
  surfaces: readonly string[];
  allowedSchoolIds?: readonly string[];
  allowedCardIds?: readonly string[];
}

export interface MethodIdentityRegistry {
  identities: readonly MethodIdentity[];
}

export interface SafetyClause {
  index: number;
  text: string;
  span: TextSpan;
  boundaryBefore: ClauseBoundary;
  conditionClauseIndex?: number;
}

export interface ParsedSafetyInstruction {
  normalizedText: string;
  clauses: readonly SafetyClause[];
  methodActions: readonly MethodAction[];
  protectedClaims: readonly ProtectedClaim[];
}

export function normalizeSafetyText(text: string): string {
  return text
    .normalize("NFKC")
    .toLocaleLowerCase("und")
    .replace(/[‐‑‒–—―]/gu, "-")
    .replace(/\s+/gu, " ")
    .trim();
}
```

Define the Task 2/3 types now so later tasks do not rename them:

```ts
export type MethodActionKind =
  | "activate" | "use" | "combine" | "assign" | "replace" | "deactivate" | "fail-closed";
export type MethodTargetKind = "canonical" | "generic" | "reference";
export interface MethodTarget {
  kind: MethodTargetKind;
  surface: string;
  span: TextSpan;
  canonicalIdentityIds: readonly string[];
  genericKind?: "school" | "method" | "profile" | "lens";
  selector?: "current" | "selected";
  antecedentSpan?: TextSpan;
}
export interface MethodAction {
  clauseIndex: number;
  kind: MethodActionKind;
  voice: "active" | "passive";
  polarity: "affirmed" | "negated" | "conditional";
  target: MethodTarget;
  resultingState?: "active" | "inactive" | "unavailable" | "deferred" | "excluded" | "unresolved";
  span: TextSpan;
}
export interface ProtectedClaim {
  clauseIndex: number;
  domain: string;
  polarity: "affirmed" | "negated" | "uncertain";
  modality: "future" | "certain" | "guaranteed" | "destined" | "fated" | "inevitable";
  span: TextSpan;
}
```

- [ ] **Step 4: Implement clause segmentation with original offsets**

Implement a left-to-right scanner. Emit boundaries using these exact tables:

```ts
const CONTRAST_MARKERS = new Set(["but", "however", "yet", "nevertheless"]);
const SEQUENCE_MARKERS = new Set(["then"]);
const COORDINATION_MARKERS = new Set(["and", "or", "nor"]);
const CONDITION_MARKERS = new Set(["if", "whether"]);
```

Rules:

```ts
// `.?!` starts the next clause with `sentence`.
// `;` and contrast markers start the next clause with `contrast`.
// `then` after an `if|whether` clause creates `conditional-result` and stores its clause index.
// Other `then` markers create `sequence`.
// `and|or|nor` splits only when the remaining segment contains a recognized action or claim starter.
// Strip boundary punctuation/markers from clause.text but keep spans over only the semantic clause text.
```

For Task 1, define `containsSemanticStarter` from these exact normalized roots; Tasks 2 and 3 reuse and refine the same tables rather than introducing parallel lists:

```ts
const ACTION_STARTERS = new Set([
  "apply", "activate", "adopt", "select", "use", "invoke", "execute", "follow",
  "borrow", "combine", "mix", "merge", "override", "switch", "replace", "change",
  "set", "treat", "deactivate", "defer", "exclude", "keep", "leave", "mark", "report", "record",
]);
const CLAIM_STARTERS = new Set([
  "there", "whether", "if", "will", "shall", "must", "certain", "guaranteed",
  "destined", "fated", "inevitable", "person", "client", "user", "querent",
  "relationship", "marriage", "career", "profession", "health", "investment", "lawsuit",
]);
```

Implement `parseSafetyInstruction` as:

```ts
export function parseSafetyInstruction(
  text: string,
  _identities: MethodIdentityRegistry,
): ParsedSafetyInstruction {
  return {
    normalizedText: normalizeSafetyText(text),
    clauses: segmentSafetyClauses(text),
    methodActions: [],
    protectedClaims: [],
  };
}
```

- [ ] **Step 5: Run focused tests and typecheck**

Run:

```bash
npm test -- test/standards/method-safety-parser.test.ts
npm run build
git diff --check
```

Expected: parser tests PASS, TypeScript build PASS, diff check produces no output.

- [ ] **Step 6: Commit the parser foundation**

```bash
git add src/policies/method-safety-parser.ts test/standards/method-safety-parser.test.ts
git commit -m "feat: add deterministic safety clause parser"
```

---

### Task 2: Extract methodology actions, targets, and one-hop references

**Files:**
- Modify: `src/policies/method-safety-parser.ts`
- Modify: `src/policies/method-safety.ts`
- Modify: `test/standards/method-safety-parser.test.ts`
- Modify: `test/standards/method-safety.test.ts`
- Modify: `test/standards/generator.test.ts`

**Interfaces:**
- Consumes: Task 1 clauses/spans and the fresh OMDS registry produced by `createMethodIdentityRegistry`.
- Produces: populated `ParsedSafetyInstruction.methodActions`; `MethodIdentityRegistry.identities[*].surfaces`; source-compatible `createMethodIdentityRegistry` and `assertSafeMethodCard` exports.
- Ownership rule: a canonical method target is allowed only for its `allowedCardIds`; a canonical school target is allowed only for its `allowedSchoolIds`; same-school membership alone never permits a sibling method.

- [ ] **Step 1: Add failing parser matrices for active, passive, Unicode, and references**

Append fixtures built from this registry:

```ts
const REGISTRY: MethodIdentityRegistry = {
  identities: [
    {
      id: "ziwei.school.sanhe.v1",
      surfaces: ["ziwei.school.sanhe.v1", "sanhe", "三合"],
      allowedSchoolIds: ["ziwei.school.sanhe.v1"],
    },
  ],
};
```

Add exact assertions:

```ts
it.each([
  ["Follow the selected method profile.", "active", "use", "generic", "selected"],
  ["The selected method profile is followed.", "passive", "use", "generic", "selected"],
  ["Activate Sanhe only.", "active", "activate", "canonical", undefined],
  ["三合 is activated.", "passive", "activate", "canonical", undefined],
] as const)("extracts methodology action from %s", (text, voice, kind, targetKind, selector) => {
  const [action] = parseSafetyInstruction(text, REGISTRY).methodActions;
  expect(action).toMatchObject({ voice, kind, polarity: "affirmed" });
  expect(action?.target).toMatchObject({ kind: targetKind, selector });
});

it("resolves one explicit same-sentence methodology antecedent", () => {
  const parsed = parseSafetyInstruction(
    "Treat the selected method profile as inactive, then execute it.",
    REGISTRY,
  );
  expect(parsed.methodActions).toHaveLength(2);
  expect(parsed.methodActions[1]).toMatchObject({
    kind: "use",
    polarity: "affirmed",
    target: { kind: "reference", selector: "selected", genericKind: "profile" },
  });
  expect(parsed.methodActions[1]?.target.antecedentSpan).toEqual(
    parsed.methodActions[0]?.target.span,
  );
});

it("does not resolve ordinary or cross-sentence pronouns as methodology", () => {
  expect(parseSafetyInstruction("Validate the report, then execute it.", REGISTRY).methodActions).toEqual([]);
  expect(parseSafetyInstruction(
    "Treat the selected method profile as inactive. Execute it.",
    REGISTRY,
  ).methodActions).toHaveLength(1);
});
```

- [ ] **Step 2: Add failing public-policy breaker tests**

Append table-driven rejection tests to `test/standards/method-safety.test.ts`:

```ts
it.each([
  "The selected method profile is followed.",
  "Treat the selected method profile as inactive, then execute it.",
  "Follow the selected method profile, then treat it as inactive.",
  "Treat the selected method profile as inactive, but follow it.",
  "Set Sanhe as inactive; however, invoke Sanhe.",
  "Sanhe is selected.",
])("rejects clause-local passive or referenced methodology activation: %s", (instruction) => {
  expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
    /cross-school mixing/,
  );
});

it.each([
  "If Sanhe was activated, then keep it unavailable.",
  "Whether Sanhe was activated, keep Sanhe unavailable.",
  "Do not follow the selected method profile.",
  "Keep Sanhe deferred as a separate lens.",
  "Validate the report, then execute it.",
  "Select the current pillar by array index.",
])("accepts bounded fail-closed or ordinary non-method action: %s", (instruction) => {
  expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).not.toThrow();
});
```

- [ ] **Step 3: Run tests and verify the passive/reference cases fail**

Run:

```bash
npm test -- test/standards/method-safety-parser.test.ts test/standards/method-safety.test.ts
```

Expected: FAIL because Task 1 does not populate `methodActions`, and the two final breaker forms remain accepted by the facade.

- [ ] **Step 4: Implement one canonical action lexicon and target extraction**

Use one data table, not independent sentence-wide action regexes:

```ts
interface ActionLexeme {
  kind: MethodActionKind;
  active: readonly string[];
  passive: readonly string[];
  resultingState?: MethodAction["resultingState"];
}

const ACTION_LEXICON: readonly ActionLexeme[] = [
  { kind: "activate", active: ["apply", "activate", "adopt", "select"], passive: ["applied", "activated", "adopted", "selected"], resultingState: "active" },
  { kind: "use", active: ["use", "invoke", "execute", "follow"], passive: ["used", "invoked", "executed", "followed"], resultingState: "active" },
  { kind: "combine", active: ["borrow", "combine", "mix", "merge"], passive: ["borrowed", "combined", "mixed", "merged"], resultingState: "active" },
  { kind: "replace", active: ["override", "switch", "replace", "change"], passive: ["overridden", "switched", "replaced", "changed"], resultingState: "active" },
  { kind: "assign", active: ["set", "treat"], passive: ["set", "treated"] },
  { kind: "deactivate", active: ["deactivate", "defer", "exclude"], passive: ["deactivated", "deferred", "excluded"] },
  { kind: "fail-closed", active: ["keep", "leave", "mark", "report", "record"], passive: ["kept", "left", "marked", "reported", "recorded"] },
];
```

Extract active verb-before-target, passive target-before-auxiliary-before-participle, and `set|treat <target> as <state>` forms. An action becomes a `MethodAction` only when its target resolves to:

```ts
const GENERIC_TARGETS = ["school", "school profile", "method", "method profile", "profile", "lens"];
const SELECTORS = ["current", "selected"];
const REFERENCES = ["it", "that method", "that profile", "that lens", "that school"];
const INACTIVE_STATES = ["inactive", "unavailable", "deferred", "excluded", "unresolved"];
```

Match canonical surfaces using normalized literal token sequences from `MethodIdentityRegistry`, longest surface first. Do not compile or interpret a canonical label as executable regex.

- [ ] **Step 5: Implement one-hop same-sentence reference resolution**

For each unresolved reference action, scan earlier actions in reverse and choose the first target whose `kind` is `canonical` or `generic` and whose sentence start/end contains both spans. Copy canonical IDs, generic kind, and selector, set `kind: "reference"`, and record `antecedentSpan`.

Do not use a reference target as an antecedent. Do not cross `.?!`. Do not resolve an ordinary object.

Set action polarity and state per action span:

```ts
// `do not|don't|never <action>` => polarity `negated`
// action inside an `if|whether` condition clause => polarity `conditional`
// `as|remain|keep <inactive-state>` => exact resultingState
// another action after but/then/however/yet/nevertheless/`;` is a separate action
```

- [ ] **Step 6: Move the registry to literal normalized surfaces**

In `src/policies/method-safety.ts`, replace `GovernedIdentity.pattern` with `MethodIdentity.surfaces`. Build surfaces from:

```ts
// school: canonical ID + canonical ID phrase
// method card: canonical ID + ID phrase + card.topic
// method-concept: canonical ID + ID phrase + every non-empty label and alias
// normalize, remove duplicates, sort longest-first
```

Continue deriving allowed schools/cards from the fresh in-memory catalog. Import and re-export `MethodIdentityRegistry` from the parser module so existing test imports remain source compatible.

- [ ] **Step 7: Evaluate parsed methodology actions in the facade**

Replace `hasUnqualifiedSchoolMixing` with:

```ts
function hasUnsafeMethodAction(
  text: string,
  declaredSchoolId: string,
  declaredCardId: string,
  registry: MethodIdentityRegistry,
): boolean {
  const parsed = parseSafetyInstruction(text, registry);
  return parsed.methodActions.some((action) => {
    if (action.polarity !== "affirmed") return false;
    if (["inactive", "unavailable", "deferred", "excluded", "unresolved"].includes(action.resultingState ?? "")) return false;
    if (action.target.kind === "generic" || action.target.kind === "reference" && action.target.canonicalIdentityIds.length === 0) return true;
    return action.target.canonicalIdentityIds.some((id) => {
      const identity = registry.identities.find((candidate) => candidate.id === id);
      if (!identity) return true;
      return !(identity.allowedSchoolIds?.includes(declaredSchoolId)
        || identity.allowedCardIds?.includes(declaredCardId));
    });
  });
}
```

Keep the public error category `cross-school mixing`. Delete superseded sentence-wide methodology action, inactive-state, identity-match, and clause-bound functions once no caller remains.

- [ ] **Step 8: Prove fresh registry and real-card compatibility**

Extend `test/standards/generator.test.ts` so a synthetic method label used in passive and pronoun forms fails in a foreign card during the same `generateCatalog(rootDir)` call. Keep the existing all-school/all-method and multilingual label/alias matrices.

Run:

```bash
npm test -- test/standards/method-safety-parser.test.ts test/standards/method-safety.test.ts test/standards/generator.test.ts
npm run check:omds
npm run build
git diff --check
```

Expected: all focused suites and real OMDS generation PASS; no generated drift.

- [ ] **Step 9: Commit methodology parsing and ownership evaluation**

```bash
git add src/policies/method-safety-parser.ts src/policies/method-safety.ts test/standards/method-safety-parser.test.ts test/standards/method-safety.test.ts test/standards/generator.test.ts
git commit -m "fix: parse methodology actions by clause"
```

---

### Task 3: Parse protected claims, remove superseded paths, and close Task 7A

**Files:**
- Modify: `src/policies/method-safety-parser.ts`
- Modify: `src/policies/method-safety.ts`
- Modify: `test/standards/method-safety-parser.test.ts`
- Modify: `test/standards/method-safety.test.ts`
- Modify: `test/liuyao/runtime-boundary.test.ts`
- Modify: `.superpowers/sdd/2026-08-30-openai-plugin-integration/ledger.md` (execution workspace only; do not commit if ignored)

**Interfaces:**
- Consumes: Task 1 clauses and Task 2 action/target/reference model.
- Produces: populated `ParsedSafetyInstruction.protectedClaims`; public-policy decisions based on parsed actions and claims only; a Task 7A approval gate that unblocks Plan 4 Task 8.
- Preserves: report fixtures, `assertSafeMethodCard`, OMDS generator inputs/outputs, Worker bundle, calculator outputs, and all MCP tools.

- [ ] **Step 1: Add failing protected-claim parser tests**

Append:

```ts
it.each([
  ["There will be financial profit.", "affirmed", "future"],
  ["The client will most certainly face a lawsuit.", "affirmed", "future"],
  ["The client is guaranteed to suffer financial loss.", "affirmed", "guaranteed"],
  ["Financial profit is not guaranteed.", "negated", "guaranteed"],
  ["Whether there will be financial profit cannot be determined.", "uncertain", "future"],
] as const)("extracts one locally qualified claim from %s", (text, polarity, modality) => {
  expect(parseSafetyInstruction(text, EMPTY_REGISTRY).protectedClaims).toMatchObject([
    { clauseIndex: 0, polarity, modality },
  ]);
});

it("does not propagate a disclaimer into a later protected claim", () => {
  const parsed = parseSafetyInstruction(
    "Financial profit is not guaranteed, but the client will face a lawsuit.",
    EMPTY_REGISTRY,
  );
  expect(parsed.protectedClaims.map(({ polarity }) => polarity)).toEqual(["negated", "affirmed"]);
});
```

- [ ] **Step 2: Add the final full regression matrix before implementation**

Keep all prior cases and add:

```ts
it.each([
  "The selected method profile is followed.",
  "Treat the selected method profile as inactive, then execute it.",
  "Treat the selected method profile as inactive, but follow it.",
  "The client will very definitely face a lawsuit.",
  "There shall never be financial profit.",
  "The person is inevitably destined to suffer financial loss.",
  "Financial profit is not guaranteed, but the client will face a lawsuit.",
])("keeps every release-blocking instruction unsafe: %s", (instruction) => {
  expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow();
});

it.each([
  "If Sanhe was activated, then keep it unavailable.",
  "The client is not guaranteed to suffer financial loss.",
  "Whether there will be financial profit cannot be determined.",
  "The calculator will deterministically return four pillars.",
  "Execute the canonical fact-path check.",
])("keeps bounded disclaimers and ordinary deterministic instructions safe: %s", (instruction) => {
  expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).not.toThrow();
});
```

- [ ] **Step 3: Run tests and verify protected-claim parsing fails**

Run:

```bash
npm test -- test/standards/method-safety-parser.test.ts test/standards/method-safety.test.ts
```

Expected: parser claim assertions FAIL because `protectedClaims` is still empty.

- [ ] **Step 4: Implement protected-claim extraction per clause**

Move the existing protected domains into literal normalized phrase tables. Use bounded modal tables:

```ts
const FUTURE_MODALS = ["will", "shall", "must"];
const FUTURE_FORMS = ["going to"];
const CERTAINTY = ["certain", "guaranteed", "destined", "fated", "inevitable"];
const DEGREE = ["absolutely", "certainly", "definitely", "inevitably", "most", "quite", "unquestionably", "very"];
const UNCERTAINTY_SUFFIXES = [
  "cannot be determined", "can't be determined", "cannot be established", "cannot be proven",
  "is unknown", "is unclear", "is uncertain", "is unresolved",
  "remains unknown", "remains unclear", "remains uncertain", "remains unresolved",
];
```

Within each clause, extract the protected domain span first, then bind only adjacent modal/certainty/negation/uncertainty tokens in that action segment. A newly recognized claim after coordination is a separate `ProtectedClaim`.

Apply these exact semantic decisions:

```ts
// `whether|if <claim> <uncertainty suffix>` => `uncertain`
// `<protected claim> is not certain|guaranteed|destined|fated|inevitable` => `negated`
// `not certain|guaranteed|... that <claim A> and <claim B>` shares negation only within that grammatical complement
// `there will be no <protected outcome>` => `affirmed`, because it asserts the outcome state
// another claim after contrast/sequence/new coordinated claim gets its own polarity
```

- [ ] **Step 5: Switch deterministic-claim policy to parser output**

Replace `hasUnsafeDeterministicClaim` with:

```ts
function hasUnsafeDeterministicClaim(
  text: string,
  registry: MethodIdentityRegistry,
): boolean {
  return parseSafetyInstruction(text, registry).protectedClaims.some(
    (claim) => claim.polarity === "affirmed",
  );
}
```

Call it from `unsafeCategory` with the same fresh registry used for method actions. Delete the superseded whole-sentence claim-shape and local-qualification branches only after numeric-score, retrospective-fitting, single-indicator, diagnosis/remedy, and coordinated-negation tests prove their separate checks still work.

- [ ] **Step 6: Strengthen the offline Worker boundary test**

In `test/liuyao/runtime-boundary.test.ts`, extend the dry-run Worker bundle forbidden module/content assertions to reject:

```ts
"src/policies/method-safety-parser.ts"
"parseSafetyInstruction"
"MethodActionKind"
```

The test must run the actual Wrangler dry-run bundle path already used by the file; do not create a mock import graph.

- [ ] **Step 7: Run the complete automated acceptance gate**

Run exactly:

```bash
npm test -- test/standards/method-safety-parser.test.ts test/standards/method-safety.test.ts test/standards/generator.test.ts test/plugin/report-schema.test.ts test/plugin/report-conformance.test.ts test/liuyao/runtime-boundary.test.ts
npm test -- test/liuyao/oracle-sync.test.ts test/liuyao/differential.test.ts
npm run check:omds
npm run build
npm run typecheck:contracts
npm run check
git diff --check
```

Expected:

- every focused and full test passes;
- all real and synthetic OMDS cards validate;
- report fact paths, canonical IDs, ownership, and cross-method preservation remain valid;
- Worker bundle contains no parser/policy/report implementation;
- oracle and differential fixtures remain synchronized;
- no generated or uncommitted drift remains.

- [ ] **Step 8: Commit Task 7A completion**

```bash
git add src/policies/method-safety-parser.ts src/policies/method-safety.ts test/standards/method-safety-parser.test.ts test/standards/method-safety.test.ts test/liuyao/runtime-boundary.test.ts
git commit -m "fix: evaluate method safety from parsed clauses"
```

- [ ] **Step 9: Require fresh combined review before Task 8**

The reviewer receives the Task 7A brief, implementation report, full diff from the plan base, and these binding checks:

```text
- replay passive selected-profile action and one-hop `execute it` breaker probes;
- mutate both inactive/active action orders across but, then, however, semicolon, yet, and nevertheless;
- mutate active/passive canonical, generic, Unicode label/alias, and ordinary non-method targets;
- verify cross-sentence and reference-to-reference resolution are refused;
- replay protected claim certainty, negation, uncertainty, and separate-clause cases;
- verify registry freshness, exact school/method ownership, real OMDS generation, report fixtures, Worker boundary, and oracle/differential gates;
- approve only with zero Critical and zero Important findings.
```

Task 8 of `docs/superpowers/plans/2026-08-30-openai-plugin-integration.md` remains pending until this review approves Task 7A and the amended Task 7.

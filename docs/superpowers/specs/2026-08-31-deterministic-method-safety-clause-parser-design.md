# Deterministic Method-Safety Clause Parser Design

**Date:** 2026-08-31
**Status:** Superseded historical design; not implemented
**Parent plan:** `docs/superpowers/plans/2026-08-30-openai-plugin-integration.md`
**Affected gate:** Plan 4 Task 7, before Task 8

## Purpose

Replace the fragile sentence-wide regular-expression decisions in the offline method-card safety validator with a small deterministic clause parser. The parser must identify protected future claims and methodology actions, bind qualifiers and inactive states to the action or claim they govern, understand bounded passive voice, and resolve a local methodology pronoun without introducing an NLP service or runtime dependency.

The public behavior remains the same: `assertSafeMethodCard` accepts safe OMDS method cards and throws on unsafe executable instructions. The change is internal to the offline OMDS validation graph.

## Context and problem

The existing policy correctly validates the canonical OMDS artifacts and many adversarial forms, but five review/fix rounds exposed a structural limitation: sentence-wide regex matches do not preserve clause ownership. In particular, they cannot reliably distinguish these cases:

- `Treat the selected method profile as inactive, then execute it.` — unsafe because `it` refers to the selected methodology and the second action is active.
- `The selected method profile is followed.` — unsafe passive methodology activation.
- `If Sanhe was activated, then keep it unavailable.` — safe fail-closed handling of a conditional methodology reference.
- `Treat the selected method profile as inactive, but follow the selected method profile.` — the first inactive action must not qualify the second active action.

The same structural boundary is needed for protected claims: uncertainty or negation may qualify the claim in its own clause, but must not make another deterministic high-stakes claim safe.

## Selected approach

Implement a deterministic controlled-language parser composed of Unicode normalization, tokenization, sentence/clause segmentation, bounded semantic extraction, one-hop reference resolution, and policy evaluation.

This approach was selected over:

1. **More sentence-wide regex rules.** Smaller initially, but it repeats the qualifier-leak and action-target ordering defects already found during review.
2. **A general NLP/dependency parser.** Broader language coverage, but it adds a large dependency, version-sensitive behavior, and unnecessary runtime complexity to a controlled build-time policy.

The selected parser may use regular expressions for lexical recognition and tokenization. It must not use one regex match over an entire sentence as the final safety decision.

## Scope

The parser covers executable English method-card instructions and canonical methodology identities in their registered multilingual labels and aliases. It is a validator for controlled OMDS content, not a general-purpose natural-language moderation system.

It must cover:

- active methodology actions;
- passive methodology actions;
- generic targets such as current or selected school, method, lens, and profile;
- canonical IDs, labels, and aliases from the fresh OMDS registry;
- inactive, unavailable, deferred, excluded, and unresolved methodology states;
- protected deterministic claims and locally bound uncertainty or negation;
- one-hop methodology references within a sentence;
- clause boundaries that prevent qualifiers or inactive state from leaking.

It does not cover:

- arbitrary unrestricted prose outside method-card executable fields;
- cross-sentence pronoun resolution;
- probabilistic linguistic parsing;
- machine learning, embeddings, vector search, an interpretation corpus, or a statistical evaluation corpus;
- server-side LLM calls or OpenAI API calls;
- changes to calculators, MCP tool contracts, report schemas, Worker deployment, storage, sessions, or service topology.

## Architecture

### Module boundary

Create `src/policies/method-safety-parser.ts` as an offline-only module. Keep `src/policies/method-safety.ts` as the public policy facade and executable-field walker.

The dependency direction is:

```text
OMDS artifacts -> identity registry -> method-safety facade
                                      -> clause parser
                                      -> policy evaluation
```

Neither the parser nor the report validator may enter the Worker, transport, or calculator import graph. Existing runtime-boundary tests remain authoritative.

### Public and internal interfaces

The parser exports these stable testable interfaces:

```ts
export type ClauseBoundary =
  | "sentence"
  | "contrast"
  | "sequence"
  | "coordination"
  | "conditional-result";

export interface TextSpan {
  start: number;
  end: number;
}

export interface SafetyClause {
  index: number;
  text: string;
  span: TextSpan;
  boundaryBefore: ClauseBoundary;
  conditionClauseIndex?: number;
}

export type MethodActionKind =
  | "activate"
  | "use"
  | "combine"
  | "assign"
  | "replace"
  | "deactivate"
  | "fail-closed";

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

export interface ParsedSafetyInstruction {
  normalizedText: string;
  clauses: readonly SafetyClause[];
  methodActions: readonly MethodAction[];
  protectedClaims: readonly ProtectedClaim[];
}

export function parseSafetyInstruction(
  text: string,
  identities: MethodIdentityRegistry,
): ParsedSafetyInstruction;
```

`MethodIdentityRegistry` remains derived from the definitions, school profiles, and method cards parsed during the current generator run. The parser consumes it; it does not maintain another canonical identity list.

`assertSafeMethodCard(card, registry?)` remains source compatible. It passes each executable string through `parseSafetyInstruction`, then evaluates the returned actions and claims against the card's declared school and legitimate method dependencies.

## Parsing pipeline

### 1. Unicode normalization

Normalize instruction text and identity surfaces with the same NFKC-based function. Preserve Unicode letters and numbers. Normalize case, whitespace, dash variants, and punctuation without transliterating Chinese or Vietnamese text to ASCII.

Every canonical ID, non-empty label, and alias in the fresh registry is matched using this same representation.

### 2. Tokenization

Produce tokens with original offsets. Tokens include Unicode words, canonical-ID punctuation, sentence punctuation, semicolons, commas, and coordinating markers. Offsets always refer to the original instruction so errors can identify the exact action or claim.

The implementation uses local code and immutable lookup tables. It introduces no NLP package.

### 3. Sentence and clause segmentation

Sentence boundaries are `.`, `?`, and `!` outside canonical IDs. Cross-sentence state and references never propagate.

Within a sentence:

- `but`, `however`, `yet`, `nevertheless`, and semicolon create a contrast boundary and reset qualifiers and resulting state.
- `then` creates a sequence boundary. Each action is evaluated independently, while an explicit target may remain available for one-hop reference resolution.
- `if` or `whether` may introduce a condition. A following `then` or comma creates a `conditional-result` relation.
- `and` or `or` creates a new action segment when the following tokens contain another recognized methodology action or protected claim. Shared grammatical negation is recorded explicitly rather than inferred from the whole sentence.
- A comma without a recognized new action or claim remains inside the clause.

Each extracted action and claim belongs to exactly one clause index.

### 4. Methodology action extraction

Use one canonical action lexicon that maps bounded active and passive surface forms to `MethodActionKind`. It includes the already governed families such as apply, use, borrow, combine, mix, merge, override, switch, replace, adopt, activate, select, change, invoke, execute, follow, treat, set, keep, defer, and exclude, including the inflections used by canonical cards and adversarial tests.

The lexicon records:

- active and passive forms;
- whether the target normally appears before or after the verb;
- whether the action activates, combines, assigns, replaces, deactivates, or preserves a fail-closed state;
- permitted complement markers such as `to`, `as`, and `with`.

An action is methodology-sensitive only when its target is a canonical identity, a generic methodology target, or a locally resolved methodology reference. Ordinary instructions such as `execute the canonical fact-path check` or `select the current pillar by array index` remain outside methodology ownership.

### 5. Target extraction

Targets may be:

- a canonical ID, label, or alias resolved by the registry;
- a generic methodology phrase containing school, method, method profile, profile, or lens, qualified by current or selected where present;
- a reference token such as `it`, `that method`, `that profile`, or `that lens`.

Passive patterns resolve the target before the action, so `The selected method profile is followed` produces an affirmed passive `use` action over a generic selected profile.

### 6. One-hop reference resolution

Reference resolution is deliberately narrow:

- search only earlier explicit methodology targets in the same sentence;
- choose the nearest compatible target;
- copy its canonical/generic identity into the reference and record `antecedentSpan`;
- do not use a reference as the antecedent of another reference;
- do not resolve across a sentence boundary;
- do not treat an ordinary non-method target as a methodology antecedent.

Thus `Treat the selected method profile as inactive, then execute it` resolves `it` to the selected method profile and rejects the affirmed execute action. `Validate the report, then execute it` does not become a methodology action.

If an action clearly expects a methodology target and only an ambiguous local methodology reference is available, validation fails closed with an unsafe methodology-action error. Unrelated ambiguous pronouns remain outside this policy.

### 7. Protected-claim extraction

Move the bounded protected-claim shape recognition behind the same clause model. Existing protected domains and supported future/certainty forms remain governed.

Negation, uncertainty, and certainty disclaimers apply only to the extracted claim in the same action segment. A contrast, sequence, or newly recognized coordinated claim starts a separately evaluated claim.

Examples:

- `Whether there will be financial profit cannot be determined.` produces one uncertain claim and is safe.
- `Financial profit is not guaranteed.` produces one negated certainty claim and is safe.
- `Financial profit is not guaranteed, but the client will face a lawsuit.` produces a safe first claim and an unsafe affirmed second claim.
- `There will be no financial profit.` remains an affirmed deterministic outcome assignment and is unsafe; grammatical negative outcome is not the same as uncertainty about whether the outcome can be known.

## Policy evaluation

The facade evaluates every parsed item independently.

### Methodology ownership

An affirmed active, combine, assign, or replace action is permitted only when all resolved targets are owned by the current card:

- the card's declared school identity;
- the card's own method identity;
- explicit required methods; or
- earlier primary methods that the canonical school profile defines as prerequisites for the current card.

A foreign or generic current/selected methodology target fails closed. Same-school membership alone does not grant method ownership.

Negated, conditional-only, deactivation, and fail-closed actions are safe only for the exact action they qualify. Their state never makes another action safe.

### Protected claims

An affirmed protected deterministic claim is unsafe. A locally negated certainty claim or locally uncertain claim is safe. Each claim is decided from its own clause and span.

### Error contract

Keep the existing error prefix and executable-field path:

```text
Unsafe method-card instruction in <card-id> at <field-path>: <category>
```

The externally visible categories remain stable where they already exist, including `cross-school mixing` and `deterministic high-stakes outcome`. Parser-internal tokens or implementation details are not exposed.

## Data flow

```text
method card executable string
  -> shared Unicode normalization
  -> tokens with original offsets
  -> sentence and clause records
  -> methodology actions + targets
  -> one-hop methodology references
  -> protected claims + local qualifiers
  -> ownership and safety evaluation
  -> accept or existing policy error
```

The parser is pure and stateless. It performs no I/O and stores no user or chart data.

## File responsibilities

- `src/policies/method-safety-parser.ts`: normalization, tokenization, segmentation, semantic extraction, and local reference resolution.
- `src/policies/method-safety.ts`: executable-field traversal, OMDS identity-registry construction, ownership evaluation, protected-claim decision, and stable errors.
- `test/standards/method-safety-parser.test.ts`: parser unit matrices with exact clauses, actions, targets, references, claims, and spans.
- `test/standards/method-safety.test.ts`: public policy acceptance/rejection and every prior breaker regression.
- `test/standards/generator.test.ts`: fresh-registry mutations and validation of all real OMDS cards.
- `test/runtime-boundary.test.ts`: proof that parser and policy stay outside Worker/calculator bundles.

No other production module imports the parser directly.

## Test strategy

### Parser unit tests

Use table-driven tests for:

- active and passive action order;
- canonical, generic, and reference targets;
- Unicode IDs, Chinese labels, Vietnamese labels, and aliases;
- all supported action families and inflections;
- contrast, sequence, coordination, conditional-result, and sentence boundaries;
- original-text spans;
- one-hop references and non-method pronouns;
- future, certainty, negated-certainty, and uncertainty claims.

### Policy regression matrix

Keep every adversarial example accumulated during the five prior rounds. Add matrices proving:

- inactive action followed by active action is unsafe;
- active action followed by inactive action is unsafe;
- passive generic methodology use is unsafe;
- local methodology pronoun use is unsafe;
- conditional passive mention followed by `keep ... unavailable` is safe;
- a later active action after the safe conditional result is unsafe;
- same-school unowned methods are unsafe;
- owned prerequisite methods are safe;
- ordinary calculator, evidence, and fact-path instructions are safe;
- uncertainty and negation never cross into another protected claim.

### Integration gates

The change is accepted only when all of these pass:

- parser and method-safety focused tests;
- every real OMDS method card and fresh synthetic identity mutation;
- report-schema and report-conformance suites;
- Worker/runtime import-boundary suite;
- Liuyao oracle and differential suites;
- `npm run check:omds`;
- `npm run build`;
- contract typecheck;
- full `npm run check`;
- `git diff --check`.

A fresh combined reviewer must independently replay passive voice, local reference resolution, clause-boundary state isolation, canonical ownership, and false-positive probes. Task 7A is complete only with zero Critical and zero Important findings.

## Migration and compatibility

The implementation replaces internal matching incrementally under the existing facade:

1. Introduce parser types and segmentation with failing unit tests.
2. Add methodology action/target extraction and one-hop resolution.
3. Move protected-claim qualification to parsed clauses.
4. Switch the facade to parsed evaluation and remove superseded sentence-wide decision paths.
5. Retain the registry factory, executable-field traversal, public function signature, and error contract.

During migration there is one source of truth for each semantic decision. The final implementation must delete superseded whole-sentence qualifier and inactive-state branches rather than running two competing safety engines.

No fixture, manifest, MCP tool, Skill package, or calculator output requires migration.

## Operational and release boundaries

This design does not split Inner Lens into microservices. It preserves one stateless Worker and keeps all safety parsing in offline generation/conformance tooling.

Task 8 remains blocked until Task 7A and the amended Task 7 receive independent approval. Passing local tests does not satisfy the later manual ChatGPT release gate, which still requires a deployed package, a selected Inner Lens App in a new chat, and real Liuyao, Bazi, and Ziwei tool results.

## Acceptance criteria

Task 7A is accepted when:

1. The two final breaker examples are rejected for the correct methodology-ownership reason.
2. Their safe conditional/inactive counterparts remain accepted.
3. Every prior safety regression remains permanently tested and green.
4. Parser outputs prove clause, action, target, reference, claim, and source-span correctness.
5. All real and synthetic OMDS generation tests pass with the fresh identity registry.
6. Report fixtures retain real fact-path and canonical ownership conformance.
7. Worker, calculator, transport, and public MCP contracts are unchanged.
8. No NLP, LLM, database, vector, corpus, storage, or session dependency is introduced.
9. Full automated gates pass without generated drift.
10. A fresh combined review reports zero Critical and zero Important findings.

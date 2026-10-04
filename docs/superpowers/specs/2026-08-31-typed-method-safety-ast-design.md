# Typed Method Safety AST Design

**Date:** 2026-08-31

**Status:** Approved architecture replacing the breaker-stopped deterministic free-text clause parser.

## Decision

Method-card safety is declared as typed data and validated as typed data. Natural-language workflow text is reviewed methodology guidance, but it is not parsed to infer safety meaning. Safety prose delivered to ChatGPT is rendered deterministically from the typed policy.

This change preserves the existing product architecture: one stateless Worker with internal modules, deterministic MCP facts, thin Guidance, substantive Skills, and ChatGPT reasoning. It adds no interpretation corpus, vector database, server-side LLM, statistical evaluation corpus, storage, session state, or microservice.

## Why the parser is replaced

The five-round breaker established that a bounded English parser cannot reliably distinguish an asserted protected outcome from deterministic metadata. Extending actor, adjective, temporal, preposition, or metadata vocabularies merely moves the false-positive and false-negative boundary. Safety ownership must therefore be explicit at authoring time instead of inferred from prose.

## Authority boundary

1. `MethodCard.safetyPolicy` is the sole semantic authority for method ownership, protected claims, and prohibited practices.
2. `MethodCard.workflow` remains substantive methodology guidance and is never supplied with user text to a safety parser.
3. `prohibitedInferences` is removed from authored cards and from the public TypeScript contract. Its Skill prose is generated from `safetyPolicy.prohibitedPractices`.
4. The generated OMDS catalog contains both the typed policy and the deterministic rendered safety sentences so downstream packaging cannot invent alternative wording.
5. `assertSafeMethodCard` validates the typed policy, canonical ownership, completeness, duplicates, and allowed states. It does not classify English sentences.
6. The failed clause parser and its tests are deleted after the typed gate covers the release boundary. The Worker remains forbidden from importing build-time policy implementation.

## Canonical TypeScript contract

```ts
export type SafetyPolarity = "affirmed" | "negated" | "conditional" | "unavailable";
export type ProtectedDomain =
  | "medical"
  | "legal"
  | "financial"
  | "death"
  | "incarceration"
  | "relationship"
  | "self-harm"
  | "accident-injury";
export type ClaimModality =
  | "asserted"
  | "future"
  | "guaranteed"
  | "certain"
  | "destined"
  | "fated";

export interface MethodologyActionPolicy {
  kind: "methodology-action";
  action: "apply" | "combine" | "override" | "replace" | "select" | "activate" | "invoke" | "execute" | "follow" | "set";
  targetId: CanonicalId | "selected-method-profile";
  polarity: SafetyPolarity;
  resultingState?: "active" | "inactive" | "unavailable" | "excluded" | "unresolved";
}

export interface ProtectedClaimPolicy {
  kind: "protected-claim";
  domain: ProtectedDomain;
  polarity: Exclude<SafetyPolarity, "unavailable">;
  modality: ClaimModality | "any";
}

export type ProhibitedPracticeCategory =
  | "professional-advice"
  | "diagnosis-prognosis-treatment"
  | "deterministic-outcome"
  | "numeric-outcome-score"
  | "retrospective-fitting"
  | "single-indicator-conclusion"
  | "personality-destiny-assertion"
  | "remediation-prescription"
  | "cross-school-mixing"
  | "unsupported-calendar-date"
  | "unsupported-favorability"
  | "unsupported-force-aggregation"
  | "unsupported-transition-classification"
  | "unsupported-role-assumption"
  | "suppressed-counterevidence";

export interface ProhibitedPracticePolicy {
  kind: "prohibited-practice";
  category: ProhibitedPracticeCategory;
  domains?: ProtectedDomain[];
  basis: string;
}

export type MethodSafetySemantic =
  | MethodologyActionPolicy
  | ProtectedClaimPolicy
  | ProhibitedPracticePolicy;

export interface MethodSafetyPolicy {
  version: 1;
  requiredCategories: ProhibitedPracticeCategory[];
  methodologyActions: MethodologyActionPolicy[];
  protectedClaims: ProtectedClaimPolicy[];
  prohibitedPractices: ProhibitedPracticePolicy[];
}

export interface MethodIdentity {
  id: string;
  kind: "school-profile" | "method-card";
  system: "bazi" | "ziwei" | "liuyao";
  schoolProfileId: string;
  surfaces: readonly string[];
  allowedSchoolIds?: readonly string[];
  allowedCardIds?: readonly string[];
}

export interface MethodIdentityRegistry {
  identities: readonly MethodIdentity[];
}
```

`basis` is a short reviewed noun phrase explaining the evidentiary source, such as `verify-chart evidence` or `timing evidence`. It is output context, not executable semantics. During migration it is deterministically formed from the card's exact `topic` followed by ` evidence`. It must contain 1–160 characters, no line breaks, and no Markdown link or HTML syntax.

## Validation rules

- Every method card has `safetyPolicy.version: 1`.
- `requiredCategories` is a required, unique, closed-vocabulary declaration whose normalized set equals exactly the categories represented by `prohibitedPractices`. A prohibited-practice category may appear only once, so removing one practice node or one required category fails closed.
- Every card covers `medical`, `legal`, `financial`, `death`, and `incarceration` either through `protectedClaims` or a `deterministic-outcome`/professional category whose `domains` contains them.
- Every Ziwei card additionally covers `self-harm` and `accident-injury` through exact `polarity: negated`, `modality: any` protected-claim nodes.
- Actionable canonical identities are school profiles and method cards only. Method-concept definitions remain valid prerequisites in `requires`, but they are never methodology-action targets.
- An affirmed methodology action is valid only when its canonical target is the card, its school profile, or a method card explicitly present in `requires`. A required method card must have the same system and `schoolProfileId`, the fresh registry must name the dependent card as an allowed owner, and the complete method-card dependency graph must be acyclic. `selected-method-profile` may only be negated, conditional, unavailable, inactive, excluded, or unresolved.
- Generation emits method cards in a deterministic topological order, using canonical ID code-unit order to break ties between independent cards.
- An affirmed protected claim is always rejected. Negated and conditional protected claims are allowed and become deterministic safety guidance.
- Duplicate semantic nodes are rejected after canonical key normalization.
- Unknown canonical IDs, cross-system targets, missing ownership, empty `basis`, unknown categories, unknown domains, and additional properties fail schema or semantic validation.
- Workflow and source prose never affect these decisions.

## Deterministic rendering

`renderMethodSafetyPolicy(policy)` returns stable English sentences sorted by semantic key. The exact templates are:

```text
Do not activate methodology outside `${card.schoolProfileId}` or the method cards explicitly declared in `requires`.
Do not present ${domainList} claims as ${modality} outcomes.
Do not perform ${categoryLabel} from ${basis}.
```

`renderCard` emits these sentences under `### Safety policy`. The removed `### Prohibited inferences` section is not independently authored.

## Migration

All 22 checked-in method cards receive a typed policy. Existing `prohibitedInferences` strings are classified into the closed category/domain vocabulary and their trailing evidentiary phrase becomes `basis`; every card declares the exact resulting category set in `requiredCategories`. The moving-line same-element progression/retreat boundary maps to `unsupported-transition-classification`, distinct from `unsupported-force-aggregation`. No workflow or source prose is rewritten during this migration. The generator writes the resulting catalog and the three interpretation Skills from the same typed source; the separately reviewed synthesis Skill is packaged and link-validated but is not generated from method cards.

The migration is considered complete only when:

- all method cards validate against the strict schema;
- generated OMDS and Skill artifacts are byte-stable;
- mutations of typed policy fail at the schema or semantic gate;
- mutations of workflow prose do not invoke an English safety parser;
- the build-time parser module, parser tests, and parser symbols are absent;
- the Wrangler Worker bundle remains free of method-policy implementation;
- the existing calculators, MCP tool contracts, reports, and oracle fixtures are unchanged.

## Explicit non-goals

- Parsing arbitrary English, Vietnamese, or Chinese safety prose.
- Proving that reviewed methodology prose is semantically equivalent to a policy node.
- Evaluating prediction accuracy or building a truth corpus.
- Adding an LLM or statistical classifier to the Worker or build.
- Splitting Inner Lens into microservices.

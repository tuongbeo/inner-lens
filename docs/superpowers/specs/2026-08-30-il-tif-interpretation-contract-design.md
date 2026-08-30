# IL-TIF interpretation contract design

## Context

The user supplied "Inner Lens Traceable Interpretation Framework" (IL-TIF v1.0), a Vietnamese-language framework describing how a Tử Vi/Bát Tự/Lục Hào interpretation system should structure itself: traceable evidence, school-profile discipline, a confidence model, cross-method conflict handling, and a ten-layer report structure (Reading Contract → Calculated Facts → Domain Analysis → Temporal Analysis → Scenario Analysis → Recommendations → Confidence & Limitations → Audit Trail).

IL-TIF assumes the interpreting system itself writes the final narrative report. Inner Lens does not: per `docs/architecture.md`, it is a stateless MCP server that "does not call an LLM, retain user profiles, create accounts, or persist conversation history." ChatGPT (the host) composes all prose, using only the current conversation. This spec's first and governing decision is therefore about *how* IL-TIF applies at all: not as a narrative-generation engine, but as a data/schema/policy layer that gives ChatGPT better-structured, more traceable material to compose from — continuing the existing pattern already established by `src/interpretation/overview.ts` (fact-only, evidence-addressable briefs) and `src/interpretation/response-contract.ts` (an offline quality-gate validator used only in `test/conversation-quality.test.ts`, never invoked live).

An earlier draft of this spec included a cited "rule corpus" (IL-TIF's Tier C) with a `get_interpretation_rules` tool, matched rules, and rule-derived confidence/conflict resolution. The user removed that mechanism entirely during review. This forced two downstream redesigns, recorded as decisions below: the confidence model can no longer be rule-based (no corpus to derive "signal convergence" from), and cross-method conflict handling can no longer auto-classify convergent/complementary/conflicting results (that classification needs an *interpreted direction* per method, which only a rule corpus or an LLM could supply — neither exists server-side). Both gaps are resolved by scoping the server's job down to what is honestly computable from facts alone, and shifting the rest to a policy contract that requires ChatGPT to do the interpretive part explicitly and disclosably.

## Decisions

1. **No rule corpus, no `get_interpretation_rules` tool, ever, in this initiative.** This was explicitly requested twice (first "bỏ corpus" — drop it from this delivery; then "bỏ hẳn cơ chế corpus" — remove the mechanism outright). Nothing in this spec creates `InterpretationRule`, a school→rule registry, or rule matching.

2. **Domain Evidence Matrix is repurposed from "validate rule evidence" to "validate existing brief evidence."** Each method's brief module (`bazi-brief.ts`, `ziwei-brief.ts`, `liuyao-brief.ts`) already emits `OverviewEvidence` with a `kind` field (`"day-master"`, `"ten-god"`, `"palace"`, `"star"`, `"mutagen"`, `"line"`, `"hexagram"`, `"pillar"`, `"five-element-count"`, `"body-palace"`). A new static matrix declares, per method and domain, which `kind` values are legal. A test iterates the matrix and asserts every kind actually emitted for a domain (using representative fixtures already used by the existing `*-brief.test.ts` files) is declared legal. This hardens IL-TIF §16.2's "no orphan evidence, no cross-domain leakage" concern without needing a corpus — it is a property test over data the system already produces.

3. **Confidence Model becomes Input Confidence grading (IL-TIF §14.1), not rule/signal confidence.** "Rule confidence" and "signal convergence" (IL-TIF §14.2/§14.3) are inseparable from a rule corpus and are dropped. What remains fully computable from data Inner Lens already has: the quality of the *input*, not the *interpretation*. A grade of `A`/`B`/`C`/`D` is derived deterministically from the existing time-normalization audit and place resolution, per method:
   - `A`: the effective time basis is fully resolved (civil, or local-mean-solar/apparent-solar with a resolved longitude) and `boundarySensitivity.materialChange` is `false`.
   - `B`: fully resolved, but `boundarySensitivity.materialChange` is `true` (the reading sits near a day/hour/branch boundary — still usable, but the model must disclose the sensitivity, which it already does today).
   - `C`: a reduced-precision signal specific to each method. For a birth chart, `validateSolarTimeSelection` already *rejects* (does not silently downgrade) a request for a non-civil basis with no longitude — so the real, observable C-grade signal is narrower: a birthplace name was supplied (`place` is present) but no longitude was resolved for it (`longitude` is `undefined`), so the effective basis is `civil` even though the user identified a specific birthplace. For a Liuyao cast, C is a cast with no casting time at all (`castingTime` is `null` — a manual/historical, structural-only chart).
   - `D`: reserved for a future "estimated/uncertain time" input path. Not reachable today — Zod validation already rejects incomplete birth/casting input before a calculator ever runs — and the grading function documents this rather than fabricating a codepath that cannot currently trigger.

   This is exposed as a new `inputConfidence: "A" | "B" | "C" | "D"` field, computed once and attached to the same structured result that already carries `boundarySensitivity` (Bazi/Ziwei profile results and the Liuyao casting-time audit). The core grading function itself is generic (`{ reducedPrecisionSignal: boolean; materialChange: boolean } → grade`); each call site computes its own method-specific `reducedPrecisionSignal` per the rule above.

4. **School Profile Specification becomes a static declaration string, not a rule-selection registry.** Since there is no corpus to select rules from, a "school profile" registry has no consumer. What is still worth doing cheaply: state, per method, which calculation convention is actually in effect, so Layer 0 (Reading Contract) is honestly satisfied. A single constant per method (e.g. Bazi: Ten God derivation via the pinned `lunar-typescript` Ziping-style convention; Ziwei: iztro's default configuration; Liuyao: Na Jia via the standard Jing Fang correspondence already implemented) is added as a `schoolDeclaration: string` field on each method's `Overview<D>`. No registry, no multiple selectable schools — just honest labeling of the one convention actually running.

5. **Layer 5 (Temporal) and Layer 6 (Scenario) get the same two-part mechanism Layer 4 (Domain) and the new Layer 7 (Recommendation, decision 6) already use: a runtime policy instruction in `conversation-policy.ts`, checked offline by an extended `response-contract.ts` validator.** Today only Layer 4 (`domains` + `evidenceIds`) and the disclaimer/action-count checks exist in `ResponsePlan`; Layer 5 and 6 have no mechanism at all. Two additions to `ResponsePlan<D>`:

   ```ts
   export interface TemporalLayer { level: "natal" | "long_cycle" | "annual" | "short_term"; label: string; evidenceIds: string[] }
   export interface ScenarioBranch { kind: "favorable" | "base" | "adverse"; trigger: string; evidenceIds: string[] }
   ```

   `validateResponsePlan` gains two checks: (a) if any `temporalLayers` entry has `level` other than `"natal"`, at least one `"natal"` entry must also be present (IL-TIF §3.3 — never let an annual/short-term claim stand without its natal-structure basis) — error code `temporal-layer-missing-natal-basis`; (b) `scenarios` must have exactly three entries, one of each `kind`, each with at least one `evidenceId` — error codes `scenario-count-not-three` / `scenario-kind-duplicated-or-missing` / `scenario-{kind}-unsupported-evidence`. `conversation-policy.ts` gains a new rule instructing the model to separate natal-structure statements from activation-period statements, and to always frame domain conclusions as three explicit branches (favorable/base/adverse) rather than a single predicted outcome.

6. **Layer 7 (Recommendations) gets a structured category, not just evidence-linked text.** `EvidenceLinkedAction` gains a required `category: "leverage" | "protect" | "prepare" | "avoid" | "verify"` field (IL-TIF §6 Layer 7). `validateResponsePlan` adds: with exactly three actions required (existing check), no two may share a `category` — error code `action-category-duplicated`. This is an accepted breaking change to `EvidenceLinkedAction`'s shape, same posture as the existing `interpretationBrief` → `overview` rename: no compatibility shim, since Inner Lens has no external integrators pinned to this internal validator's shape (it is not part of the live MCP tool contract; it is only imported by `test/conversation-quality.test.ts`).

7. **Common Domain Taxonomy and Method Router (IL-TIF §7.2/§11.1) are added as static lookup data, surfaced through the existing `get_service_capabilities` tool rather than a new tool.** These are read-only reference tables with no per-request computation:

   No existing type already spans all three systems (`src/core/contracts.ts` and `src/tools/*.ts` each spell out `"bazi" | "ziwei"` or handle Liuyao as a separate union member ad hoc). `domain-taxonomy.ts` becomes the one place `MethodId` is defined, imported by every other new module in this spec that needs it:

   ```ts
   export type MethodId = "bazi" | "ziwei" | "liuyao";

   export type CommonDomain = "self_operating_style" | "career_authority" | "wealth_resources"
     | "relationship_partnership" | "health_vitality" | "family_social" | "property_mobility" | "specific_decision_event";

   export const DOMAIN_TAXONOMY: ReadonlyArray<{
     commonDomain: CommonDomain;
     methodDomains: Partial<Record<MethodId, readonly string[]>>; // values are each method's own Domain enum members
   }> = [ /* one entry per CommonDomain, populated from BAZI_REQUIRED_DOMAINS / ZIWEI_REQUIRED_DOMAINS / LIUYAO_REQUIRED_DOMAINS plus IL-TIF's own §7.2 table */ ];

   export interface MethodRouterEntry { category: string; primaryMethods: MethodId[]; secondaryMethods?: MethodId[]; guidance: string }
   export const METHOD_ROUTER: readonly MethodRouterEntry[] = [ /* IL-TIF §11.1's table, encoded directly */ ];
   ```

   `get_service_capabilities`'s handler adds `domainTaxonomy: DOMAIN_TAXONOMY` and `methodRouter: METHOD_ROUTER` to its existing structured response. No new tool, no new confirmation flow.

8. **Liuyao Question Contract (IL-TIF §10.1/§7.3) is added as an *optional* structured field plus a non-blocking quality check — not a breaking change to the existing free-text `question` requirement.** A new optional shape:

   ```ts
   export interface LiuyaoQuestionClassification {
     domain: string; object: string; desiredOutcome: string; counterparty?: string; timeHorizon: string; decisionAlternatives?: string[];
   }
   ```

   accepted alongside the existing required `question: string` on `confirm_casting_details`/`cast_liuyao`. A new pure function `evaluateLiuyaoQuestionQuality(question, classification?)` returns `warnings: string[]` (e.g. `"time-horizon-missing"`, `"object-missing"`) when the combination of free text and (if supplied) classification doesn't cover IL-TIF §7.3's dimensions. Warnings are informational only, following the existing ambiguous-date gate's precedent of surfacing rather than blocking. This does not change casting behavior for a caller that omits the new field entirely.

9. **Cross-Method Protocol (IL-TIF §11) is added, scoped to what is honestly computable without a rule corpus or an LLM in the server.** The user asked for this to move from "deferred to a later phase" into this plan, but the corpus removal (decision 1) makes true automatic convergent/complementary/conflicting classification impossible: that classification requires knowing each method's *interpreted direction* for a domain, and Inner Lens evidence is deliberately fact-only. Confirmed scope with the user: the server computes **structural overlap only** — which common domains (via decision 7's taxonomy) have evidence contributed by more than one method in the current conversation — and a policy/validator contract requires ChatGPT to do and disclose the actual classification itself. Two parts:

   - **New tool `get_cross_method_overlap`**: stateless, takes the `Overview<D>` payloads ChatGPT already holds from prior `generate_personal_profile`/`cast_liuyao` calls in the same conversation (analogous to how `get_bazi_compatibility_context` already takes two raw profiles as direct input rather than reading server state). `MethodId` is imported from `domain-taxonomy.ts` (decision 7):
     ```ts
     export interface CrossMethodOverlapInput { method: MethodId; overview: { sections: Array<{ domain: string; evidence: Array<{ id: string }> }> } }
     export interface CrossMethodOverlapEntry { commonDomain: CommonDomain; contributingMethods: MethodId[]; evidenceRefs: Array<{ method: MethodId; evidenceIds: string[] }> }
     ```
     Output lists only common domains with `contributingMethods.length >= 2`. No `resultType` field — the tool does not and cannot know convergent from conflicting.
   - **Cross-Method Response Contract**: a *standalone* validator, separate from the existing per-method `ResponsePlan<D>`/`validateResponsePlan` (which stays intrinsically single-method — each call is already bound to one Domain type and one required-domains list, so bolting a multi-method claim onto it would not type-check cleanly). Added to `cross-method-overlap.ts`, since it directly consumes that module's own output as ground truth rather than trusting free-text:

     ```ts
     export interface CrossMethodClaim { commonDomain: CommonDomain; resultType: "convergent" | "complementary" | "conflicting"; sources: Array<{ method: MethodId; evidenceIds: string[] }> }
     export function validateCrossMethodClaims(overlap: CrossMethodOverlapEntry[], claims: CrossMethodClaim[]): ResponseContractResult {
       // error "cross-method-domain-not-classified": an overlap entry (>=2 contributing methods) has no matching claim by commonDomain
       // error "cross-method-claim-unsupported-evidence": a claim cites an evidenceId not present in that overlap entry's evidenceRefs for the claimed method
     }
     ```

     This requires every domain the tool flagged as overlapping to receive an explicit classification, and forbids fabricating evidence IDs the tool never reported. The existing `certaintyPatterns` array in `response-contract.ts` gains majority-voting phrase detection (`/hai trên ba|đa số các phương pháp|phần lớn các môn/iu` and an English equivalent) reused by the same `forbidden-certainty-claim` error code, directly implementing IL-TIF §11.2's "no majority voting" rule as a checkable pattern. `conversation-policy.ts` gains a rule instructing the model to call `get_cross_method_overlap` before combining results across methods for the same domain, and to always state its own convergent/complementary/conflicting judgment explicitly (satisfying `validateCrossMethodClaims`) rather than silently blending conclusions.

10. **Evaluation Framework (IL-TIF §16) is excluded from this initiative entirely, not merely deferred.** No golden-case corpus, blind review process, or prospective-prediction tracking is added here. The pre-existing, unrelated `HUMAN_REVIEW_RUBRIC`/`passesHumanReview` pair in `response-contract.ts` (a private-beta Ziwei-UI-specific human rubric, already shipped) is untouched — it predates this spec and is out of scope for it either way.

## Data model changes

### `src/interpretation/domain-evidence-matrix.ts` (new)

Static matrix (decision 2) keyed by method, each value a `Record<Domain, readonly string[]>` of legal `OverviewEvidence.kind` values, built from what `bazi-brief.ts`/`ziwei-brief.ts`/`liuyao-brief.ts` already emit today (no behavior change to those files' output — this only adds an assertion surface).

### `src/interpretation/input-confidence.ts` (new)

```ts
export type InputConfidenceGrade = "A" | "B" | "C" | "D";
export function computeInputConfidenceGrade(audit: { timeBasis: string; longitudeResolved: boolean; materialChange: boolean }): InputConfidenceGrade { /* decision 3 */ }
```

Wired into `src/tools/profile.ts` (Bazi/Ziwei) and `src/tools/liuyao.ts` (casting audit) alongside the existing `boundarySensitivity` field, as `inputConfidence`.

### `src/interpretation/overview.ts` and the three `*-brief.ts` modules

`Overview<D>` gains `schoolDeclaration: string` (decision 4); each brief module supplies its own static string.

### `src/interpretation/response-contract.ts`

Extended per decisions 5, 6, 9: `ResponsePlan<D>` gains `temporalLayers?`, `scenarios?` (single-method layers only — cross-method claims live in `cross-method-overlap.ts` instead, see below); `EvidenceLinkedAction.category` becomes required; `validateResponsePlan` gains the checks listed in decisions 5 and 6; `certaintyPatterns` gains majority-voting detection (decision 9).

### `src/interpretation/domain-taxonomy.ts` (new)

`MethodId`, `CommonDomain`, `DOMAIN_TAXONOMY`, `METHOD_ROUTER` (decision 7).

### `src/interpretation/cross-method-overlap.ts` (new) and `src/tools/cross-method-overlap.ts` (new)

Pure functions `computeCrossMethodOverlap(inputs: CrossMethodOverlapInput[]): CrossMethodOverlapEntry[]` and `validateCrossMethodClaims(overlap, claims): ResponseContractResult` (decision 9), plus the MCP tool wrapper registering `get_cross_method_overlap`, following the existing `src/tools/reflection.ts` pattern (plain input validation, `structuredContent` + JSON text fallback, user-safe error messages). `validateCrossMethodClaims` is an offline check (used in tests, same as the rest of `response-contract.ts`'s validators), not invoked by the live tool handler.

### `src/interpretation/liuyao-brief.ts` and `src/tools/liuyao.ts`

`LiuyaoQuestionClassification` type and `evaluateLiuyaoQuestionQuality` (decision 8), accepted as an optional field on the existing casting input schemas.

### `src/tools/create-server.ts` (`get_service_capabilities` handler)

Response gains `domainTaxonomy` and `methodRouter` fields (decision 7).

### `src/policies/conversation-policy.ts`

New/extended rules for: temporal-layer separation and mandatory three-branch scenarios (decision 5); recommendation categories (decision 6, if not already implied by existing action-count rule); calling `get_cross_method_overlap` before cross-method synthesis and disclosing the resultType classification explicitly (decision 9); the per-method `schoolDeclaration` should be relayed when interpreting (decision 4).

## Non-goals (explicit)

- No rule corpus, no cited traditional-text rule records, no `get_interpretation_rules` tool (decision 1).
- No server-side narrative generation; ChatGPT remains the sole author of prose, in every layer.
- No automatic convergent/complementary/conflicting classification; the server only detects structural overlap (decision 9).
- No golden-case corpus, blind review workflow, or prospective-prediction tracking (decision 10).
- No changes to the existing Ziwei-specific `HUMAN_REVIEW_RUBRIC`/`passesHumanReview` pair.

## Errata (post-implementation, found during final review)

1. **Decision 5's scenario cardinality is per-reading, not per-domain.** The original decision 5 text read as if every domain conclusion gets its own three-branch scenario set; `ResponsePlan.scenarios` and its validator are a single flat array of exactly three entries for the whole plan. `TEMPORAL_AND_SCENARIO_RULE`'s policy wording was softened to say "the reading's central conclusion," not "every domain conclusion," to match the actual mechanism.
2. **Decision 8 landed on `cast_liuyao`/`calculate_liuyao_chart`, not `confirm_casting_details`/`cast_liuyao`.** `confirm_casting_details` only mints a time-bound confirmation token and has no use for question-quality classification; the optional `classification` field and `questionQualityWarnings` output correctly live on the two chart-calculation tools instead.
3. **`computeCrossMethodOverlap` counts distinct contributing methods, not raw input entries.** The final whole-branch review found that two input entries for the same method were miscounted as two contributors; fixed to deduplicate by method (merging evidence ids for repeated entries) before applying the `>=2` threshold.

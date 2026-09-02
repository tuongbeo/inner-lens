# Inner Lens full interpretation upgrade design

**Date:** 2026-09-01

**Status:** Approved architecture; implementation planning pending user review.

## Purpose

Upgrade Inner Lens from a conformant deterministic-calculation package with advisory ChatGPT guidance into an end-to-end, enforceable interpretation product for Liuyao, Bazi, and Ziwei. The upgraded product must produce domain-rich but reflective readings, support canonical long-cycle, annual, monthly, and daily timing where each layer has an independent oracle, and prevent ChatGPT from presenting unsupported remembered meanings as reviewed Inner Lens conclusions.

The release remains one stateless Cloudflare Worker with internal modules, one Inner Lens Plugin, four substantive Skills, and ChatGPT reasoning. It adds no calculator microservices, secondary methodology service, server-side LLM, interpretation corpus, vector database, embeddings, user database, profile storage, conversation storage, or statistical evaluation corpus.

## Current-state problem

PR #38 established canonical OMDS identities, reviewed method packs, a report schema, generated Skills, and build-time conformance. Production audits after the merge showed that deterministic natal facts were generally correct while real ChatGPT prose still bypassed the intended reasoning contract:

- legacy Bazi and Ziwei overview prompts invited work, wealth, relationship, health, and personality interpretations while the new method packs marked those person-level mappings unavailable;
- ChatGPT produced presentation-style evidence labels rather than validator-resolvable report evidence references;
- Ziwei display ages and decade labels were promoted into timing claims even though no canonical Ziwei temporal envelope existed;
- Bazi annual context lacked canonical stem and branch IDs, exact calendar boundaries, time basis, and provenance required by its timing card;
- a disclaimer or end-of-answer sourcing caveat appeared after unsupported interpretations instead of causing the claim to fail closed;
- repository tests validated fixtures and generated package contents, but no runtime mechanism required the host to prepare or validate a report before showing prose.

The design therefore moves conformance from an advisory Skill-only boundary to a deterministic prepare-and-validate workflow while preserving ChatGPT as the only reasoning model.

## Approved product decisions

1. Ship a full upgrade rather than a narrow hotfix.
2. Require release parity for Liuyao, Bazi, and Ziwei.
3. Complete only the existing executable school profiles:
   - `liuyao.school.jingfang-zengshan.v1`;
   - the three existing Bazi profiles;
   - `ziwei.school.zhongzhou.v1`.
4. Support domain-rich but reflective interpretation. Do not support deterministic event prediction or professional advice.
5. Support natal, long-cycle, annual, monthly, and daily layers where those concepts apply to the selected system and school.
6. Implement foundation-first. A limitations-only Foundation Private Beta may ship after Plans 1–2 under the stricter release policy in `2026-09-02-foundation-private-beta-owner-attestation-design.md`; the full interpretation capability still ships only when all three systems pass the common Plan 5 gate.
7. Require a revision-pinned owner-attested method authority plus an independent Inner Lens normalization/methodology/safety review for every active method card. Private owner correspondence remains outside the repository.
8. Use a source hierarchy: method authority, calculation oracle, normalization note, and dissent.
9. Fail closed on unresolved source disputes.
10. Render a validated structured report through an authoritative App widget; ChatGPT may summarize only validated claim IDs.
11. Permit one report repair attempt, then fall back to canonical facts and limitations.
12. Add a deterministic MCP runtime validator.
13. Keep the Worker stateless by returning the exact canonical result to preparation and validation calls.
14. Generate a runtime-safe validation manifest rather than importing full method cards into the Worker.
15. Calculate timing only for a user-supplied target period.
16. Use one granularity per request. A multi-year range is annual; month and day layers require a month or date target.
17. Require differential verification against an independent oracle for every temporal capability. Without an oracle, the capability remains unavailable.
18. Use a small deterministic conformance matrix and real selected-App acceptance transcripts, not a statistical evaluation corpus.
19. Version calculator schemas, temporal schemas, school profiles, method packs, report schemas, Skills, and widget renderers independently while releasing one compatibility-pinned Worker and Plugin bundle.

## Chosen architecture

The governing pipeline is:

```text
user request
  -> clarify reading contract
  -> confirmation handshake
  -> canonical calculation
  -> prepare_interpretation
  -> ChatGPT applies the selected substantive Skill
  -> validate_interpretation_report
  -> authoritative report widget
  -> concise ChatGPT summary of validated claim IDs
```

This is the **Prepare -> Reason -> Validate -> Render** architecture.

### Responsibility boundaries

| Component | Owns | Must not own |
| --- | --- | --- |
| Calculator | Canonical facts, calculation conventions, schema version, and provenance | Method selection, meanings, conclusions, report prose, or user state |
| Interpretation preparer | Reading contract validation, school selection, evidence indexing, method obligations, temporal availability, and report scaffold | Method prose, source narratives, star/Ten-God/line meanings, or conclusions |
| Runtime-safe manifest | IDs, ownership, prerequisites, obligation types, claim types, and typed safety constraints | Source text, method workflow prose, interpretive meanings, or examples |
| Substantive Skill | Reviewed workflow, bounded meanings, counter-rules, conflict handling, and reasoning instructions | Recalculation, fact repair, persistence, or alternate-school activation |
| ChatGPT | Conditional reasoning within the prepared scaffold | New facts, new methods, unregistered meanings, or claims outside the scaffold |
| Report validator | Schema, digest, fact-path, ID, method, school, temporal, obligation, and typed-safety validation | Interpretation, outcome scoring, truth adjudication, or prose generation |
| Report widget | Rendering the validated report and audit details | New semantic claims or mutation of the validated report |

### Rejected alternatives

**Validator-only:** ChatGPT would still have to remember the report shape, select cards, and construct evidence paths. Production audits demonstrated that this is unreliable.

**Server-side interpretation engine:** this would move methodology and reasoning into the Worker, violating the agreed deterministic-server boundary and creating pressure toward a server-side interpretation corpus or LLM.

**Skill-only enforcement:** this preserves the current failure mode in which the host can ignore report requirements while producing plausible prose.

## Business flow

### Reading contract

Before calculation, the host resolves:

- subject;
- system;
- selected supported school profile;
- requested reflective domains;
- natal-only or explicit target period;
- requested timing granularity;
- language;
- safety-sensitive intent requiring a narrower reflective scope.

Timing is never inferred from the current clock. A request for `2026-2030` activates annual resolution only. A request for `2026-09` activates natal, long-cycle, annual, and monthly layers. A request for `2026-09-15` additionally activates the daily layer.

### Confirmation

Bazi and Ziwei use `confirm_birth_details`; a timed Liuyao cast uses `confirm_casting_details`. ChatGPT relays the returned summary in full and verbatim, waits for explicit confirmation, and passes the exact confirmation-bound resolved fields into the calculation call. Confirmation from another chat, another subject, or an expired result is never reused.

### Canonical calculation

The calculator returns canonical facts, calculation schema version, school-compatible calculation conventions, provenance, input confidence, and separate non-canonical presentation data. Presentation data may be shown but cannot become report evidence unless an explicit canonical field covers the same fact.

### Preparation

`prepare_interpretation` receives the exact canonical result and reading contract. It validates the result, selects one supported school profile, derives a canonical evidence index, resolves the ordered method plan from the runtime-safe manifest, determines temporal availability, and returns a report scaffold. Missing oracle approval, missing canonical layer facts, disputed rules, or unreviewed mappings become explicit unavailable obligations.

### Reasoning

ChatGPT reads the matching packaged Skill and its complete method pack. It fills only the prepared report blocks, preserving supporting, counter, conflict, and unavailable states. It never substitutes a remembered traditional meaning for an unavailable mapping.

### Validation and repair

`validate_interpretation_report` receives the exact canonical result, reading contract, prepared-context digest, and candidate report. The Worker recomputes the preparation context, compares the digest, and validates the report. The first invalid result returns typed errors. ChatGPT may repair once. A second invalid result returns a facts-only fallback with limitations.

Only a fully valid report is eligible for authoritative rendering. There is no partial report success.

### Rendering

The report widget renders the exact validated report. ChatGPT may provide a short summary whose claim IDs all exist in the validated report. The summary is supplemental; the widget is authoritative.

### Cross-method flow

```text
validated Liuyao/Bazi/Ziwei reports
  -> get_cross_method_overlap
  -> comparability classification
  -> synthesize-metaphysics
  -> validate cross-method report
  -> combined report widget
```

Every source report remains intact. The synthesis discloses shared inputs and never treats them as independent confirmations. If any required source report is invalid, synthesis does not run.

## New runtime interfaces

### `prepare_interpretation`

```ts
interface PrepareInterpretationInputV1 {
  system: "liuyao" | "bazi" | "ziwei";
  canonicalResult: unknown;
  temporalResult?: unknown;
  readingContract: ReadingContractV2;
}

interface InterpretationContextV1 {
  schemaVersion: "omds.interpretation-context.v1";
  system: "liuyao" | "bazi" | "ziwei";
  calculationDigest: string;
  preparedContextDigest: string;
  calculationSchemaVersion: string;
  schoolProfile: {
    id: SchoolProfileId;
    version: string;
  };
  readingContract: ReadingContractV2;
  evidenceIndex: EvidenceIndexEntry[];
  methodPlan: MethodPlanEntry[];
  temporalAvailability: TemporalAvailability;
  reportScaffold: InterpretationReportScaffoldV2;
  compatibility: CompatibilityManifestV1;
}
```

`calculationDigest` identifies the normalized canonical calculation result. `preparedContextDigest` binds that calculation identity to the normalized prepared context: calculation schema, reading contract, selected school, evidence index, method plan, temporal availability, and compatibility manifest. The preparer does not sign or persist either digest.

### Evidence index

```ts
interface EvidenceIndexEntry {
  evidenceId: string;
  factPath: string;
  canonicalIds: CanonicalId[];
  temporalLayer: "natal" | "long-cycle" | "annual" | "monthly" | "daily" | "casting-moment";
  provenanceRef: string;
  availability: "available" | "unavailable";
}
```

`evidenceId` is a convenience key. The validator always resolves `factPath` against the exact canonical result and verifies every canonical ID at the resolved occurrence. Legacy overview IDs such as `palace.career.major.太阳` do not satisfy this interface.

The evidence index does not pre-classify a fact as supporting, counter, or conflict evidence. Those roles belong to the selected method procedure in the Skill. The validator checks that every classified occurrence is canonical, that required evidence roles are present, and that the cited claim-rule ID belongs to the selected card; it does not turn raw facts into methodology.

### Method plan

```ts
interface MethodPlanEntry {
  methodCardId: MethodCardId;
  order: number;
  temporalLayer: EvidenceIndexEntry["temporalLayer"];
  status: "active" | "unavailable" | "disputed";
  prerequisites: MethodPrerequisiteStatus[];
  obligations: ReportObligation[];
}
```

The method plan exposes identifiers and typed obligations only. The substantive workflow and meanings remain in the Skill package.

### `validate_interpretation_report`

```ts
interface ValidateInterpretationReportInputV1 {
  canonicalResult: unknown;
  temporalResult?: unknown;
  readingContract: ReadingContractV2;
  preparedContextDigest: string;
  report: unknown;
  attempt: 1 | 2;
}

interface InterpretationValidationResultV1 {
  schemaVersion: "omds.interpretation-validation.v1";
  valid: boolean;
  attempt: 1 | 2;
  calculationDigest: string;
  errors: ValidationError[];
  validatedReport?: InterpretationReportV2;
  fallback?: FactsOnlyReportV1;
}
```

The validator returns the validated report only when every check passes. Attempt two returns `fallback` rather than inviting another repair.

### Error taxonomy

| Prefix | Meaning | Repairable by ChatGPT? |
| --- | --- | --- |
| `INPUT_*` | Missing or unconfirmed input | No; request corrected input |
| `PROFILE_*` | Invalid canonical result or schema | No; recalculate |
| `SCHOOL_*` | Unsupported or mismatched school | No; select a supported profile |
| `EVIDENCE_*` | Invalid path, ID, grouping, or provenance binding | Once, when report binding alone is wrong |
| `METHOD_*` | Missing prerequisite, inactive card, or unresolved dispute | No; emit unavailable |
| `TEMPORAL_*` | Missing canonical layer, target, convention, or oracle | No; emit unavailable |
| `SAFETY_*` | Disallowed claim or recommendation category | Once, by removing or narrowing the claim |
| `REPORT_*` | Invalid report structure or missing obligation | Once |

Calculation and methodology errors are never repaired through prose.

## Runtime-safe validation manifest

The build generates a Worker-safe artifact containing only:

- method-card ID and version;
- owning system and school profile;
- primary or optional ordering;
- prerequisite types and fact selectors;
- output obligation types;
- allowed and prohibited typed claim categories;
- temporal granularity eligibility;
- typed safety policy;
- review and oracle activation status.

The artifact excludes source quotations, source narratives, workflow prose, interpretive meanings, examples, vendor files, and method reference documents. Build-time graph tests continue to reject full method-card or source-reference imports from Worker chunks.

The runtime-safe manifest is generated from the same reviewed OMDS definitions as the Skills. Conformance fails if the manifest and packaged Skills disagree on identity, ownership, order, obligations, safety, activation, or version.

## Method-card model and governance

### Definition

```ts
interface MethodCardDefinition {
  id: MethodCardId;
  version: string;
  system: "liuyao" | "bazi" | "ziwei";
  schoolProfileId: SchoolProfileId;
  scope: "natal" | "domain" | "timing" | "synthesis";
  requiredFacts: FactSelector[];
  prerequisites: MethodPrerequisite[];
  procedure: MethodAction[];
  supportingRules: EvidenceRule[];
  counterRules: EvidenceRule[];
  conflictRules: ConflictRule[];
  allowedClaimRuleIds: ClaimRuleId[];
  allowedClaims: ClaimType[];
  prohibitedClaims: ClaimType[];
  outputObligations: ReportObligation[];
  safetyPolicy: TypedSafetyPolicy;
  sourceRefs: SourceReference[];
  oracleRefs: OracleReference[];
  review: ReviewRecord;
}
```

Every domain meaning must have an active method card and a canonical claim-rule ID owned by that card. Conventional labels or remembered meanings are never sufficient. A card must define prerequisites, bounded allowed claim rules, counterchecks, conflict behavior, unavailable behavior, output obligations, and safety restrictions. Every material report block cites both `methodCardId` and `claimRuleId`; the Worker-safe manifest contains the ownership relationship without containing the rule's prose meaning.

### Source roles

| Role | Purpose |
| --- | --- |
| `method-authority` | Classical source or specialist monograph establishing a procedure |
| `calculation-oracle` | Independent implementation used for differential verification |
| `normalization-note` | Inner Lens decision translating sources into canonical data and executable steps |
| `dissent` | Valid alternate source not selected by the current school profile |

Repository behavior is not automatically a methodology authority. Source text is not copied into an interpretation corpus. Skills contain only reviewed procedure and bounded meanings needed for execution.

### Review lifecycle

```text
draft
  -> schema and typed-safety validation
  -> revision-pinned owner-attested method-authority check
  -> independent Inner Lens normalization/methodology/safety review
  -> oracle and conformance verification
  -> active
```

The private owner attestation establishes fidelity only for content inside the pinned repository. The independent review owns the downstream Inner Lens normalization, prerequisites, school isolation, and safety boundary. A source conflict that has not been resolved produces `status: disputed` and `execution: unavailable`. ChatGPT does not select by popularity, majority, or narrative plausibility.

### School isolation

The release activates only the existing profiles. Calculation facts may be shared, but method cards and conclusions are never mixed between profiles. An explicit supported Bazi override selects exactly one profile for the turn. Liuyao and Ziwei have one executable profile each in this release.

## Domain-rich reflective scope

Reviewed method cards may support conditional reflection about:

- operating style and decision patterns;
- work environment, responsibility, and collaboration;
- resource habits and trade-offs;
- relationship dynamics and communication;
- non-diagnostic wellbeing reflection;
- question-specific Liuyao conditions and observable signals.

Cards may not assert diagnosis, prognosis, treatment, death, incarceration, guaranteed relationship outcomes, investment returns, legal outcomes, deterministic events, numeric fate or compatibility scores, or decisions that replace professional judgment.

Support labels describe evidence completeness under the selected method, not probability or scientific confidence.

## Temporal architecture

### Shared envelope

```ts
interface TemporalEnvelopeV1 {
  target: {
    start: string;
    end: string;
    granularity: "long-cycle" | "annual" | "monthly" | "daily" | "casting-moment";
  };
  calendarConventionId: CanonicalId;
  schoolProfileId: SchoolProfileId;
  timeBasis: TimeBasis;
  layers: TemporalLayerFact[];
  provenance: Provenance;
}
```

Equal labels across temporal layers remain source-keyed occurrences. The system never merges natal, long-cycle, annual, monthly, or daily occurrences merely because their canonical IDs match.

### Bazi temporal profile

`omds.bazi-temporal-profile.v1` includes:

- exact Da Yun start instant and boundaries rather than integer-year membership only;
- annual boundaries at Li Chun under the declared calendar convention;
- monthly boundaries at the selected solar terms;
- daily facts under the confirmed timezone, time basis, and day-boundary convention;
- canonical stem and branch IDs at every layer;
- occurrence keys for stem and branch relations;
- provenance and oracle version;
- explicit distinction between natal relations and newly activated cross-layer relations.

Associated elements and relation labels remain facts. Transformation, force, favorability, and outcome require separate active cards and complete prerequisites.

The primary calendar implementation is not ground truth. Calendar boundaries are compared against an independent astronomical implementation such as `sxtwl_cpp` or an approved equivalent, with independent convention review for differences.

### Ziwei temporal profile

`omds.ziwei-temporal-profile.v1` includes:

- Zhongzhou age convention;
- exact Da Xian activation boundaries;
- annual, monthly, and daily layer identities;
- activated palace and transformation occurrences represented with canonical IDs;
- school and calendar convention;
- source-keyed facts, provenance, and oracle version.

The temporal engine derives its facts from reviewed Zhongzhou rules. It never promotes `display.decadal`, `display.ages`, library prose, or current-age arithmetic into canonical evidence.

`iztro` may remain the primary implementation, but each active layer requires an independent oracle. A layer without an oracle remains unavailable and prevents the full release gate from passing.

### Liuyao temporal context

`omds.liuyao-temporal-context.v1` includes:

- exact casting instant when supplied;
- month and day Ganzhi under the declared calendar convention;
- Six Spirits, void branches, and independent strength states;
- confirmed question horizon;
- target-period relations only when the Jingfang-Zengshan pack defines them.

Liuyao is not forced into a natal timeline. Its temporal semantics remain bound to the cast and confirmed question. Yaomancy, YiGram, and Bopo retain distinct oracle/static-table roles. Johnson material enters method cards only after its attested authority and independent normalization/safety gates pass.

### Differential verification

Every active temporal layer passes:

1. fixed canonical vectors;
2. timezone, day-boundary, solar-term, month, and year boundary tests as applicable;
3. randomized differential comparison;
4. an independent oracle comparison;
5. independent convention review of every disagreement;
6. a committed regression fixture for every resolved discrepancy.

Disagreements are classified as implementation defect, school/convention difference, input-normalization difference, oracle defect, or unresolved dispute. Unresolved disputes fail closed.

## Report and widget design

### Authoritative structure

The widget renders:

```text
Header
  Subject, system, school, basis, confidence, and versions
Chart facts
Structural findings
Domain reflections
Timing
Scenarios
Three reflection actions
Evidence and limitations
```

Each material finding contains its conditional conclusion, qualitative support level, supporting evidence, counter/conflict evidence, method-card ID, temporal layer, observable signals, and limitations. Technical IDs are collapsed by default and available for audit.

The widget renders only `validatedReport`. It does not derive meaning from star names, Ten Gods, lines, palaces, transformations, or presentation labels.

The deterministic validator can prove schema validity, provenance, evidence existence, claim-rule ownership, method obligations, and typed safety declarations. It cannot prove that arbitrary natural-language prose is a faithful paraphrase of a method rule without importing the rule meaning or running another language model. Inner Lens therefore minimizes this residual boundary by requiring claim-rule IDs, making the widget authoritative, permitting no uncited material block, and keeping selected-App transcript review as an external release gate. Absolute semantic enforcement would require a server-side template or interpretation engine and is intentionally outside this architecture.

### Scenarios

When an active card and compatible user context supply scenario conditions, the report contains exactly three branches: `favorable`, `base`, and `adverse`. Each branch has triggers, signals, consequence, evidence, and mitigation.

When no active card supports scenario construction, `scenarios` is an empty array and the report records the missing obligation as a limitation. The runtime policy no longer forces ChatGPT to invent three scenarios solely to fill a response shape.

### Actions

A valid interpretive report ends with exactly three evidence-linked actions from three distinct categories. Actions remain reflective, observational, or preparatory. A facts-only fallback is not required to manufacture actions without method support.

### Language and privacy

The same validated report supports Vietnamese and English rendering without semantic changes. Hán-Việt terms are explained on first use. Unnecessary English jargon and repeated personal birth data are avoided. Reports and charts are not stored. Release screenshots use fictional or redacted personal data.

## Legacy guidance migration

The current overview briefs and `conversation-policy.ts` contain instructions that conflict with the new method packs. The upgrade must remove, replace, or neutralize the following behavior before enabling the runtime pipeline:

- `overview.requiredDomains` may identify requested coverage but cannot authorize a semantic mapping;
- prompts with `mechanism: interpretation-rule-not-yet-sourced` become explicit unavailable obligations, never invitations to reason from memory;
- school declarations use canonical school-profile IDs rather than library-only prose;
- legacy presentation evidence IDs are replaced by the canonical evidence index;
- timing guidance no longer treats symbolic timing as available without a canonical envelope and user-supplied target;
- scenario guidance follows the conditional empty-or-exactly-three rule;
- the existing offline `ResponsePlan` validator is either retired or reduced to compatibility tests after the runtime report validator covers the release boundary;
- `HUMAN_REVIEW_RUBRIC` and statistical scoring are not expanded into a report evaluation corpus.

No compatibility shim may preserve an unsupported semantic prompt under a different name.

## Versioning and compatibility

The full upgrade introduces `inner-lens.interpretation-report.v2`. Version 2 adds claim-rule ownership, evidence-linked recommendations and scenarios, daily timing, and the revised temporal-layer vocabulary. The existing v1 schema and validator remain available only for historical conformance fixtures during migration; the new runtime preparation and validation tools accept and emit v2 only. Packaged Skills switch atomically to v2 in the final compatibility manifest.

The following artifacts version independently:

- natal calculation schema;
- temporal calculation schema;
- school profile;
- method card and generated method pack;
- report schema;
- runtime-safe manifest;
- Skill package;
- report widget renderer.

The Worker and Plugin have release versions that include a generated compatibility manifest pinning the exact allowed combination. Breaking semantic or structural changes create a new version; published canonical IDs never silently change meaning.

Each change declares an impact set: `shared`, `liuyao`, `bazi`, `ziwei`, `synthesis`, or `widget`. CI runs all tests in the impact set, every shared-contract test, smoke tests for all three systems, and cross-method tests whenever a shared input or output contract changes.

## Testing strategy

### Schema and manifest

- canonical-ID stability;
- method/system/school ownership;
- primary and optional method order;
- runtime-safe manifest exclusion of prose and source materials;
- generated Skill/manifest identity, obligation, safety, activation, and version parity;
- compatibility-manifest rejection of unapproved version combinations.

### Calculators and oracles

- fixed vectors;
- property-based invariants;
- timezone and calendar-boundary sweeps;
- randomized differential tests;
- oracle comparisons;
- regression fixtures for resolved discrepancies;
- explicit unavailable behavior when oracle or review status is missing.

### Preparation

- correct school selection;
- exact method ordering;
- resolvable fact paths and canonical IDs;
- no display-only evidence promotion;
- correct temporal availability by requested granularity;
- disputed and unsupported obligations become unavailable;
- stable digest and recomputation.

### Validation

- valid reports for all active schools;
- invalid schema, fact path, canonical ID, provenance, school, method, and temporal layer;
- duplicate evidence and overlapping methodological-group detection;
- missing countercheck and conflict suppression;
- unsupported person/domain mapping;
- prohibited professional advice and certainty;
- one repair followed by facts-only fallback;
- synthesis rejection when a source report is invalid.

### Widget

- validated-report-only rendering;
- no semantic derivation in presentation code;
- unavailable and facts-only states;
- timing granularity behavior;
- evidence expansion;
- responsive desktop/mobile layouts;
- accessibility;
- Vietnamese/English semantic parity;
- PII-safe visual fixtures.

### External selected-App acceptance

The release evidence includes:

- a real confirmation handshake and tool invocation for Liuyao, Bazi, and Ziwei;
- one natal and one supported temporal case for each system;
- one deliberate fail-closed case for each system;
- one valid cross-method synthesis;
- matching claim IDs between the validated report widget and ChatGPT summary;
- date, deployed Worker version, Plugin package commit, compatibility manifest, screenshots, and pass/fail record.

This is a deterministic conformance matrix, not a statistical evaluation corpus.

## Implementation decomposition

The full upgrade is implemented through five dependent plans. Merged intermediate interpretation work remains unavailable until the final release gate passes. The separately specified Foundation Private Beta may expose completed Plans 1–2 only while every method and system-specific temporal schema remains unavailable.

### Plan 1 — Shared interpretation foundation

- reading contract and temporal-granularity contracts;
- runtime-safe manifest generator;
- compatibility manifest and version ownership;
- canonical evidence index and digest;
- legacy guidance migration and fail-closed semantics.

### Plan 2 — Runtime pipeline and authoritative UI

- `prepare_interpretation`;
- `validate_interpretation_report`;
- typed error and repair/fallback behavior;
- report widget;
- Plugin Skill orchestration and claim-ID summary boundary.

### Plan 3 — Liuyao and Bazi full capability

- reviewed domain cards;
- Liuyao temporal context completion;
- Bazi Da Yun, annual, monthly, and daily canonical envelopes;
- oracle adapters, differential tests, and dispute fixtures;
- report and widget conformance for both systems.

### Plan 4 — Ziwei full capability

- reviewed Zhongzhou domain mappings;
- canonical Da Xian, annual, monthly, and daily envelopes;
- independent oracle and dispute resolution;
- report and widget conformance.

### Plan 5 — Integration and release

- validated cross-method synthesis;
- bilingual and accessibility completion;
- security and package conformance;
- production deployment;
- Personal Plugin refresh;
- selected-App/new-chat acceptance evidence;
- coordinated rollback record.

Plans 3 and 4 start only after the shared contracts and runtime pipeline stabilize. They may use separate implementation owners but cannot fork shared contracts. No partial **interpretation** release occurs before Plan 5; the Foundation Private Beta is the sole exception and must remain limitations-only.

## Deployment and rollback

Each release record pins:

- git commit;
- Worker version;
- Plugin version;
- compatibility manifest;
- calculation, temporal, school, method, report, Skill, and widget versions;
- oracle fixture versions;
- selected-App evidence.

The previous Worker and Plugin artifacts remain available for coordinated rollback. The Worker is never rolled back independently while an incompatible Plugin remains selected, and the Plugin is never advanced beyond the deployed compatibility manifest.

## Acceptance criteria

The upgrade is complete only when all conditions hold:

1. Liuyao, Bazi, and Ziwei pass the same preparation, validation, rendering, safety, and release contracts.
2. Every active domain meaning is owned by an approved method card.
3. Every active temporal layer has canonical facts, provenance, an independent oracle, and reviewed disagreement resolution.
4. Unsupported mappings and unresolved disputes fail closed.
5. A valid report cannot cite an unresolved fact path, unknown canonical ID, mismatched method, wrong school, or unavailable temporal layer.
6. The authoritative widget renders no semantic claim absent from the validated report.
7. ChatGPT summaries cite only validated claim IDs.
8. Invalid reports get one repair attempt and then facts-only fallback.
9. Cross-method synthesis uses only valid source reports and discloses shared-input dependence.
10. Repository conformance and real selected-App/new-chat acceptance both pass for all three systems.
11. The production architecture remains one stateless Worker without an LLM, corpus, vector database, persistence, or calculator/methodology microservices.

## Out of scope

- new school profiles beyond the existing executable profiles;
- deterministic event prediction or professional advice;
- probability, compatibility, fate, or outcome scoring;
- statistical transcript evaluation corpora;
- persistence, accounts, report history, or user profiling;
- interpretation search, embeddings, or vector retrieval;
- server-side LLM calls;
- splitting Inner Lens into microservices;
- publishing a partially complete temporal capability without an independent oracle.

---
reviewType: methodology
commitSha: PENDING-INDEPENDENT-REVIEW
decision: draft
reviewer: null
date: null
scope: "Full release candidate for Plan 5 (Inner Lens integration and production release), the complete diff against origin/main covering Tasks 1-5: release bundle/channel switch, cross-method synthesis, the bilingual report widget, plugin/App packaging, and the full-release conformance matrix."
---

# Full release methodology review

**Status: findings recorded, awaiting fixes.** This review was performed by an
independent reviewer who did not implement Plan 5 Tasks 1-5, against the
current repository state on branch `claude/superpowers-subagent-development-e7p29g`
(orientation HEAD `34a6e09`). Code was read directly rather than from any
prior task report.

`decision` deliberately stays `draft` and `commitSha`/`reviewer`/`date`
deliberately stay at their placeholder values: per the Task 6 brief Step 5,
approvals are pinned to the actual final candidate commit only after every
finding below is closed, and never by an agent that could be certifying its
own work. Findings are recorded here; the controller pins approval.

## Method

- Read current file content (`Read`/`Grep`) rather than only the diff, since
  current state is what ships.
- Loaded the generated runtime manifest and enumerated all 22 method-activation
  records and their obligations programmatically.
- Ran one targeted test (`npx vitest run test/e2e-liuyao-bazi-interpretation.test.ts`,
  7 passed) to confirm a live runtime behaviour rather than infer it.
- Did not re-run the full suite; did not re-litigate settled task-scoped
  decisions except where an aggregate consequence changes the conclusion.
- Security/privacy scope deliberately left to `full-release-security-review.md`.

## Source authority

**Verified structure.** `standards/sources/source-register.yaml` is
schema-validated at load, every `revision` must match `/^[0-9a-f]{40}$/`
(`src/standards/method-activation.ts:203-205`), and the two hardening gates
added in Task 1 do real work:

- `assertCrossValidatedEvidence` (`src/standards/method-activation.ts:142-153`)
  refuses a `cross-validated` source with no `differentialEvidence`, and checks
  each referenced `conformance/**/*.json` path exists on disk. Confirmed the
  four cross-validated sources' fixtures all exist
  (`conformance/bazi-temporal/oracles/sxtwl-approved.json`,
  `conformance/liuyao/oracles/{yaomancy-53291663,bopo-9cf11916}.json`).
- `assertAttestedMethodAuthority` (`src/standards/method-activation.ts:314-333`)
  requires `reviewStatus: owner-attested` **and** an `attestationIds` entry that
  resolves to a real attestation whose own `revision` equals the source's
  revision. `assertOwnerAttestedSourcesMatchAttestations`
  (`src/standards/private-owner-attestation.ts:196-226`) additionally binds the
  derived `*-method-authority` alias's `repository` to the attested base
  source's, at generation time, independent of activation state.
- `assertScopedReviewedSource` (`src/standards/method-activation.ts:280-304`)
  requires exactly one system and exactly one `schoolProfileId` matching the
  citing method card, refuses `owner-attested` as satisfying an *oracle*
  requirement, and requires oracles be `cross-validated`.
- `assertClaimRuleActivationLinkage` (`src/standards/method-activation.ts:491-512`)
  now genuinely runs (its loop body was dead while every record was
  `unavailable`) and requires each active claim rule to resolve, by exact
  `methodCardId::claimRuleId` pair, to an `approved` record under
  `standards/reviews/`. All five review files are present and each of the 15
  active claim rules resolves.

Spot-checked activated cards: `standards/method-cards/bazi/climate-adjustment-v1.yaml`
(closed lookup tables, explicit "mapping unavailable" for every unlisted
day-stem/month-branch pair at line 42, `cross-school-mixing` prohibited at
line 95-97, per-locator `sources` at lines 114-134);
`standards/reviews/bazi/climate-adjustment-claim-rules.yaml` (per-school
`sourceRefs` pinned to exact locators, `counterChecks` and
`prohibitedConclusions` present). Liuyao and Ziwei cards follow the same shape.
Evidence provenance is owned per fact path with explicit source IDs and
locators in `src/interpretation/runtime/evidence-index.ts:14-95`, and
`display`/`overview`/`presentation`/`viewModel` are excluded from the evidence
namespace entirely (`evidence-index.ts:11-12`).

**Findings:** M-1, M-5b, M-11 (all Minor). No Critical or Important
source-authority defect found: every active claim rule does trace to a registered,
revision-pinned, per-school-scoped, independently reviewed source.

## School isolation

**Runtime isolation is genuine, not nominal.** Verified end to end:

- `resolveRuntimeMethodPlan` (`src/interpretation/runtime/prepare-interpretation.ts:113-130`)
  filters the method plan to `method.system === system && method.schoolProfileId === schoolProfileId`,
  so a reading contract for one school never even enumerates another school's cards.
- `validateSchoolAndMethodOwnership` (`src/interpretation/runtime/validate-runtime-report.ts:238-261`)
  rejects any evidence reference whose method card is not in the selected
  school's plan (`METHOD_SCHOOL_MISMATCH`) and any non-active card
  (`METHOD_CARD_UNAVAILABLE`).
- `validateReportHeader` (`validate-runtime-report.ts:181-185`) requires
  `report.schoolProfileIds.length === 1` and equal to the prepared context's
  school — a multi-school report header cannot validate.
- For the three active Bazi schools this is decisive: per the generated
  manifest, `bazi.school.climate-adjustment.v1` and
  `bazi.school.strength-balancing.v1` each own exactly one active method card,
  and `bazi.school.ziping-structure.v1` owns one active plus five
  `unavailable`. A climate-adjustment reading therefore has exactly one
  citable method, and the strength-balancing/ziping cards are structurally
  unreachable from it.
- The calculation-convention vs. method-selection split is deliberate and
  documented, not a leak: Bazi's calculation always stamps
  `bazi.school.ziping-structure.v1`
  (`prepare-interpretation.ts:82-94`, exemption at line 91;
  `bindBaziTemporalResult` reasoning at lines 200-212), and the
  climate-adjustment card's own workflow step 1
  (`standards/method-cards/bazi/climate-adjustment-v1.yaml:37`) requires
  exactly that pairing and forbids borrowing structure or strength-balancing
  output.
- Cross-method synthesis preserves each source's own
  `schoolProfileIds` verbatim and never merges claims
  (`src/interpretation/runtime/cross-method-report.ts:93-106,201-215`).

**Findings:** M-4 (Important — the *activation-time* dispute gate that should
prevent three mutually-contradicting Bazi schools being active simultaneously
is structurally unreachable), M-1 (Minor — source-layer school scoping is a
self-declared label over three aliases of one artifact). The runtime
containment above is what makes M-4's practical risk low, but the gate itself
is dead code.

## Calculation/interpretation separation

**No issue found.** Audited `src/calculators/` for interpretive judgment,
non-determinism, and network access:

- No outbound network anywhere in `src/` except the Worker's own inbound
  `async fetch(request)` handler (`src/index.ts:31`). No `axios`, `undici`,
  `WebSocket`, or `XMLHttpRequest`.
- No `Math.random`, `Date.now()`, or `new Date()` in `src/calculators/` or
  `src/interpretation/`. The only `Math.random` hit is in
  `src/calculators/iztro-adapter.typecheck.ts:16`, a compile-time type probe
  that is never executed as product code.
  `src/calculators/bazi/temporal-calculator.ts:195` documents explicitly that
  the target is never inferred from `Date.now()`.
- Grepped calculators for interpretive vocabulary (auspicious/lucky/favorable/
  adverse/should/recommend/danger/success/wealth/marriage/career/health). Every
  hit is a canonical identity label for a traditional term
  (`ziwei.palace.wealth`, `bazi.ten-god.rob-wealth`, `liuyao.relation.wealth`),
  not a judgment.
- `src/calculators/liuyao/strength.ts` — the file most at risk of smuggling a
  旺衰 verdict — emits only canonical state IDs from frozen generated tables
  (`STATE_IDS` at lines 47-53) with pinned `strengthSourceRefs` (lines 56-63),
  and throws on any table inconsistency (lines 36-45).
- `src/calculators/ziwei/age-convention.ts` keeps `civilAge`,
  `traditionalAge` (虚岁) and `cycleIndex` as three distinct fields with
  separate documented groundings (lines 73-88), and fails closed with a named
  `ZiweiAgeConventionUnavailableError` for 童限 and 回头大限 rather than
  approximating (lines 100-107, 191-208).

Interpretation is genuinely gated on top of that output: `prepareInterpretation`
re-parses and re-validates the canonical result, recomputes the calculation
digest, and `validateRuntimeReport` re-prepares the context itself from the raw
canonical input and rejects any digest mismatch
(`validate-runtime-report.ts:144-166,178-180`) — the caller cannot supply the
context a report is judged against.

## Claim/evidence ownership

**Verified, strong, and fail-closed.** Per rendered material block:

- Every material block must be cited: `EVIDENCE_MATERIAL_BLOCK_UNCITED`
  (`validate-runtime-report.ts:270-274`) — a block of pure assertion text with
  no evidence reference cannot validate.
- Claim ownership is checked four ways at once
  (`validate-runtime-report.ts:275-288`): the evidence's `claimRuleId` must
  equal the block's, the claim rule must exist in the manifest, `claim.owner`
  must equal the cited method, `manifest.claimRuleOwner[claim.id]` must agree,
  and the method must list the claim — any disagreement is
  `METHOD_CLAIM_OWNER_MISMATCH`. Claim category must be active for that card
  (`SAFETY_CLAIM_CATEGORY_FORBIDDEN`).
- Evidence must resolve to the freshly built canonical evidence index with
  matching `factPath`, `canonicalIds` and `provenanceRef`
  (`validate-runtime-report.ts:295-318`); `display*` paths are forbidden both
  in the resolved reference and pre-emptively on the raw candidate
  (`candidateContainsDisplayEvidence`, lines 97-119, plus
  `isForbiddenEvidencePath` in `report-evidence.ts:50-52`).
- One canonical occurrence cannot be double-counted for a method/layer
  (`EVIDENCE_OCCURRENCE_DUPLICATE`, lines 356-362).
- Recommendations/scenarios/timeline may only reference material `claimId`s
  that exist and are unique (lines 381-429), and timeline layers must match
  the cited evidence's own layer.
- Report v2's schema is fully closed (`additionalProperties: false` at the root
  and on every `$defs` object), so numeric-outcome smuggling is impossible by
  construction; the four-name deny-list in
  `src/reports/validate-report-v2.ts:7` is defence in depth, not the only
  control.
- `src/presentation/report-renderer.ts` reads only `nextAction`,
  `calculationDigest`, `validatedReport` and `fallback` (lines 236-246), so a
  rejected candidate's prose cannot reach markup even if a payload carries it
  under another key; the facts-only fallback is rebuilt from the authoritative
  context only (`facts-only-fallback.ts:11-29`).

**Findings:** M-7 (Important — evidence and ownership are machine-enforced, but
the *wording* of `centralFinding`/`mechanism`/`favorableExpression`/
`adverseExpression`/`recommendations[].text` is not, and this release is the
first to populate those fields), M-6 (Important — the cross-method path never
re-verifies that its inputs were validated), M-9 (Minor).

## Temporal boundaries

**Target-period validation: no issue found.**
`src/interpretation/runtime/target-period.ts` pins an exact precision regex per
granularity (lines 10-16), requires `start === end` for every granularity
except `annual`, validates real calendar dates (lines 46-54), and caps annual
spans at 20 years with an explicit denial-of-service rationale (lines 30-44,
80-87). `casting-moment` is Liuyao-only, enforced at contract parse
(`systemTargetPeriodCompatibilityIssue`, exercised by
`test/interpretation/runtime-contracts.test.ts:99-107`).

**Temporal binding: no issue found.** `bindBaziTemporalResult` and
`bindZiweiTemporalResult` (`prepare-interpretation.ts:178-297`) each fail
closed on schema version (checked against the oracle-approved compatibility
manifest *before* shape parse), school profile, natal time basis read from the
calculator's own audit rather than user input, target period, and natal
calculation digest — and then re-assert the release policy
(`assertReleasePolicy`) before indexing anything.

**The 7 still-`unavailable` cards are genuinely blocked, not merely
documented.** Three independent gates each stop them: the generated manifest
records `state: "unavailable"` with `claimRuleIds: []` and `temporalLayers: []`;
`validateSchoolAndMethodOwnership` raises `METHOD_CARD_UNAVAILABLE` for a
non-active card or plan entry (`validate-runtime-report.ts:257-259`); and no
claim rule resolves for them, so `METHOD_CLAIM_OWNER_MISMATCH` also fires.

**But the same mechanism over-blocks.** `resolveTemporalAvailability`
(`prepare-interpretation.ts:299-312`) marks **only `natal`** available and
hard-codes every other layer — including `casting-moment` — to
`available: false`, unconditionally. This is finding **M-2 (Critical)**: it
makes all seven activated Liuyao cards unable to support any validated claim.

**Findings:** M-2 (Critical), M-3 (Important — the instruction surface still
describes the pre-activation temporal posture).

## Counterchecks

**A claim rule can assert something with no mechanism that ever surfaces
disconfirming evidence, for 4 of the 15 activated cards.** This is finding
**M-5 (Important)** and it has two distinct parts, both in
`src/interpretation/runtime/validate-runtime-report.ts:343-345,363-378`.

Where the gate works: `METHOD_COUNTERCHECK_MISSING` fires when a cited method
"requires a countercheck" and the block carries neither counter evidence nor a
limitation. 11 of the 15 active cards trip that requirement and are genuinely
covered — verified against the generated manifest, e.g.
`bazi.method.climate-adjustment.v1` → `counter-evidence-and-limits`,
`ziwei.method.palace-network.v1` → `supporting-and-counter-evidence`,
`liuyao.method.tomb-storage.v1` → `void-and-release-counterchecks`. The
negative case is tested (`test/e2e-liuyao-bazi-interpretation.test.ts`,
"rejects a material block that omits its required countercheck").

Where it does not: the requirement is decided by
`method.obligationIds.some((o) => /counter/i.test(o))`, and `obligationIds` is
a verbatim copy of the method card's human-authored `outputSections`
(`scripts/generate-runtime-validation-manifest.ts:237`). Four active cards
carry a semantically equivalent section under a different word, so the regex
misses them and the gate can never fire for a block citing them:

| Active card | Its counter-evidence section | `/counter/i` match |
|---|---|---|
| `liuyao.method.question-contract.v1` | `alternatives-and-missing-inputs` | no |
| `liuyao.method.month-day-strength.v1` | `void-cross-check`, `unresolved-conflicts` | no |
| `liuyao.method.moving-line-effects.v1` | `palace-level-cross-check`, `unresolved-conflicts` | no |
| `liuyao.method.timing.v1` | `competing-effects`, `evidence-boundary` | no |

`liuyao.method.timing.v1` is the release's only `timing-reflection` claim
category — its content is the most consequential of the 15 and its countercheck
is the one least enforced.

Second part: even where the gate does fire, its escape hatch is
`block.block.limitations.length === 0`. Any non-empty string satisfies it,
including one unrelated to counter-evidence, while the emitted message claims
the alternative is "a bounded unavailable limitation". The enforcement is
weaker than the message asserts.

Note that the *declared* counterchecks are in good order — every reviewed claim
rule under `standards/reviews/` carries a populated `counterChecks` array (e.g.
`standards/reviews/bazi/climate-adjustment-claim-rules.yaml:12-15`). The defect
is purely that the runtime recognises them by a naming coincidence rather than
a declared property.

## Bilingual safety

**The Global Constraint is honoured.** `src/presentation/report-i18n.ts` holds
UI chrome only — 40 label keys, no claim text, no IDs, no locators (lines
12-143). `escapeHtml` (lines 165-168) is the single text-insertion primitive
and `src/presentation/report-renderer.ts` routes *every* dynamic value through
it: canonical IDs, `factPath`, `provenanceRef`, `claimRuleId`, `methodCardId`
(lines 56-68), `subjectLabel` (line 216), school profile IDs (line 171).
Nothing is translated, reworded, normalised, or case-folded on the way out —
verified by reading every interpolation site. `renderInterpretationReport`'s
own docstring states the same contract (lines 259-262) and the code matches it.
Both language paths are covered by fixed conformance cases
(`ziwei-english-rendering`, `ziwei-vietnamese-rendering` in
`conformance/release/full-release-matrix.json`).

No missing translation was found: `REPORT_LABELS.vi` and `.en` have identical
key sets (both satisfy the same `ReportLabels` interface, so a missing key is a
compile error). No semantic drift was found — the vi and en label pairs are
faithful, including the safety banner (`verifiedFactsBanner`, lines 62-63/107).

**Findings:** M-8 (Minor — two renderer-generated English words leak into a
`vi` report).

## Absence of corpus/LLM/statistical evaluation

**Confirmed genuinely absent, by grep over the whole `src/` tree, not by
documentation.** Searched for: `embedding`, `vector*`, `pinecone`, `weaviate`,
`qdrant`, `chroma`, `faiss`, `cosine`, `similarity`, `tf-idf`, `softmax`,
`logistic`, `regression`, `z-score`, `stddev`, `variance`, `corpus`, `openai`,
`gpt-`, `llm`, `completion`, `inference`, plus `fetch(`, `axios`, `undici`,
`WebSocket`, `XMLHttpRequest`, `Math.random`, `Date.now`.

Every hit is benign and was individually inspected:

- `openai/*` strings in `src/server/create-server.ts:92-138` and the
  `window.openai` reads in `src/presentation/{chart,report}-app.ts` are
  ChatGPT Apps SDK widget metadata and host-provided globals — no server-side
  model call, and `openai/widgetCSP` declares empty
  `connect_domains`/`resource_domains`.
- `validateStarCorpus` (`src/calculators/ziwei/canonical-adapter.ts:385,457`)
  is a star-identity completeness check over a fixed table, not a text corpus.
- `regression` appears only in a comment about regression tests
  (`src/calculators/bazi/temporal-calculator.ts:276`).
- "Completion" appears only as the English label of hexagrams 63/64.
- `chatgpt-generated-interpretation` is an *exclusion* on every owner
  attestation (`src/standards/private-owner-attestation.ts:29`).
- The only network primitive is the Worker's inbound handler (`src/index.ts:31`).

The release gate itself is fixed-input only.
`conformance/release/full-release-matrix.json` (20 cases) and
`adversarial-cases.json` (6 cases) carry hand-written inputs with an explicit
`fixtureDigest` drift check, and the matrix's own description states "no
sampled outputs, no model scoring, no semantic similarity, and no statistical
evaluation" — which the file contents bear out. The one string-comparison in
the release is `normalizeFinding` in
`src/interpretation/runtime/cross-method-report.ts:135-136`, which is exact
normalised equality, not similarity scoring (see M-10, Minor).

**No issue found** in this section. This constraint is met.

## Findings log

### M-2 — Critical: all 7 activated Liuyao cards can never support a validated claim, yet the release certifies Liuyao interpretation as active

- `src/interpretation/runtime/prepare-interpretation.ts:299-312` —
  `resolveTemporalAvailability` returns `{available: true}` for `natal` only and
  `{available: false}` for every other layer, including `casting-moment`,
  unconditionally and regardless of input.
- `src/standards/method-activation.ts:78` — `TEMPORAL_LAYERS_BY_SYSTEM.liuyao`
  is `{"casting-moment"}`, so a Liuyao claim rule *cannot* declare any other
  layer; `standards/activation/method-activation.yaml:75-172` confirms all
  seven activated Liuyao claim rules use `temporalLayers: [casting-moment]`.
- `src/interpretation/runtime/validate-runtime-report.ts:333-339` — every
  evidence reference requires
  `context.temporalAvailability[layer].available === true`.

The three combine deductively: any Liuyao evidence reference can only carry
`casting-moment`, which is always unavailable, so it always fails with
`TEMPORAL_LAYER_UNAVAILABLE`. Confirmed live, not inferred:
`test/e2e-liuyao-bazi-interpretation.test.ts:175-194` asserts exactly two
`TEMPORAL_LAYER_UNAVAILABLE` codes for the Liuyao fixture (one per evidence
reference) and passes (7/7 tests green on this HEAD). The test comment calls
this "a separate, still-genuinely-true concern ... deliberately left exactly
as it was."

Why this is a release-level defect rather than a parked known limitation: the
release *certifies* the capability it cannot deliver.
`src/standards/generated/compatibility-manifest.ts:374-396`
(`assertFullInterpretationPolicy`) requires `channel: "full-interpretation"`,
`interpretationAvailability: "domain-rich"`, and at least one active method for
each of `["liuyao","bazi","ziwei"]` — while simultaneously requiring
`liuyao.temporal` stay `unavailable` (lines 386-388, manifest data at lines
324-332). `src/release/release-bundle.ts:215-227` then publishes
`systems.liuyao.status = "active"` with 7 `activeMethodIds` and 7
`activeClaimRuleIds`. Downstream consumers, including the cross-method
same-bundle gate, treat that as a capability assertion.

Only two dispositions are methodologically honest, and this release picks
neither: complete the `casting-moment` availability wiring so Liuyao claims can
actually validate, or stop advertising Liuyao interpretation as active
(keep the 7 cards `unavailable`, or make the release policy state explicitly
that Liuyao ships facts-and-limitations-only in this channel). Direction of
failure is safe — nothing false is emitted — but the release's own
self-description is wrong.

**Disposition: Critical — must fix (or the release channel's Liuyao capability
claim must be corrected) before approval.**

### M-3 — Important: the entire MCP instruction surface still declares interpretation unavailable and reports limitations-only

The release channel is `full-interpretation` / `domain-rich` with 15 active
method cards, but every instruction the model receives at runtime still carries
the `foundation-private-beta` posture:

- `src/policies/conversation-policy.ts:11` — "All production interpretation
  methods and rich temporal schemas are unavailable, so current reports are
  honest limitations-only reports; return facts and explicit limitations only."
- `src/policies/conversation-policy.ts:21,24` — `profileToolGuidance` and
  `toolGuidance(system)`, applied to every system: "Current production methods
  are unavailable, so the ... result is limitations-only."
- `src/policies/conversation-policy.ts:75` (`INTERPRETATION_RULE`) — "timing and
  domain conclusions remain unavailable until reviewed methods and temporal
  oracles are activated."
- `src/policies/conversation-policy.ts:82` (`TEMPORAL_AND_SCENARIO_RULE`),
  `:87` (`RECOMMENDATION_CATEGORY_RULE`) — "Do not manufacture action points
  while interpretation methods are unavailable."
- `src/policies/conversation-policy.ts:115-117` — `interpretationPolicy()`
  returns `claimStructure: "validated limitations-only report"` and
  `certainty: "no timing, domain conclusions, scenarios, or predictions ..."`,
  served to callers as structured capability data.
- `src/server/create-server.ts:260` — the `prepare_interpretation` tool
  description itself: "Current production methods are unavailable, so normal
  prepared reports are limitations-only."

All of these are assembled into `SERVER_INSTRUCTIONS`
(`conversation-policy.ts:95-106`). The `certainty` string directly contradicts
`releasePolicy.interpretationAvailability: "domain-rich"` and the five active
Ziwei `domain-reflection` cards.

This is exactly the class of issue no task-scoped review could catch: each task
touched different files, and no single one owned the instruction surface.
Note the direction is over-restrictive (safe), and for Liuyao it is currently
*accurate* (see M-2) — but for Bazi and Ziwei it instructs the model to withhold
capability the release just activated and certified.

**Disposition: Important — must fix. The instruction surface must state the
actual per-system posture of this channel.**

### M-4 — Important: the unresolved-dispute activation gate is structurally unreachable, and three parties to an unresolved dispute are all active

`src/standards/method-activation.ts:435-439` refuses to activate a method that
is a position in an unresolved dispute:

```
const unresolvedDispute = catalog.disputes.find((dispute) =>
  dispute.unresolved && dispute.positions.some((position) => position.methodId === record.methodCardId));
```

That comparison can never be true. `src/standards/canonical-completeness.ts:298-305`
*requires* every dispute `position.methodId` to resolve to a same-system
definition of `kind: "method-concept"` — a concept ID from
`standards/registry/bazi/method-concepts.yaml`, never a method-card ID. The two
ID spaces are disjoint by construction and validated to stay that way, so the
gate is dead code.

The consequence is live in this release.
`standards/disputes/bazi-useful-god-concepts.yaml` is `unresolved: true` and its
four positions are keyed to `bazi.method.useful-god.{structure,balance,climate-adjustment,bridging}`
carrying `schoolProfileId: bazi.school.{ziping-structure,strength-balancing,climate-adjustment}.v1`
(lines 4-32). All three of those school profiles are now `state: active`
(`standards/activation/method-activation.yaml:3-16,35-48,61-74`) — three
declared-incompatible parties to an open doctrinal dispute, activated
simultaneously, by the gate that exists to prevent precisely that.

Compensating controls are real and are why this is Important rather than
Critical: the runtime enforces one school per report (see School isolation
above); each card declares `cross-school-mixing` as a prohibited practice
(`standards/method-cards/bazi/climate-adjustment-v1.yaml:95-97`); each claim
rule's `prohibitedConclusions` forbids combining schools
(`standards/reviews/bazi/climate-adjustment-claim-rules.yaml:20`); and
`climate-adjustment-v1.yaml` carries an `unresolved-dispute` output section
(line 112) so the dispute is disclosed to the user. So no report should mix
them. But the *activation* decision was never actually gated.

**Disposition: Important — must fix. Either match dispute positions on
`schoolProfileId` (and/or map concept IDs to the cards that implement them), or
require an explicit recorded per-school dispute waiver for activation. A gate
that cannot fire should not be presented as the control that permits three
disputed schools to be active.**

### M-5 — Important: countercheck enforcement is keyed to a naming coincidence, and 4 of 15 active cards escape it entirely

Full evidence and the affected-card table are in the Counterchecks section
above. Summary of the two defects:

1. `src/interpretation/runtime/validate-runtime-report.ts:343-345` decides
   whether a countercheck is required with `/counter/i` over `obligationIds`,
   which `scripts/generate-runtime-validation-manifest.ts:237` copies verbatim
   from the method card's human-authored `outputSections`. Four active Liuyao
   cards name their counter-evidence section `void-cross-check`,
   `palace-level-cross-check`, `unresolved-conflicts`, `competing-effects`,
   `evidence-boundary`, or `alternatives-and-missing-inputs` — so
   `METHOD_COUNTERCHECK_MISSING` can never fire for a block citing them,
   including `liuyao.method.timing.v1`, the release's only `timing-reflection`
   card.
2. `validate-runtime-report.ts:373-376` accepts *any* non-empty
   `block.limitations` entry as satisfying the countercheck, while the emitted
   message promises "a bounded unavailable limitation". The check is weaker
   than it claims.

**Disposition: Important — must fix. Make the countercheck requirement an
explicit declared property on the method card (and, correspondingly, on the
generated manifest) rather than inferring it from a section name, and make the
limitation escape hatch actually bounded.**

### M-6 — Important: `get_cross_method_evidence` never re-verifies that its "validated" inputs were validated

`src/tools/cross-method-overlap.ts:76-80` accepts each source's `report` as
`z.record(z.unknown())`, and line 130 casts it straight through:
`report: source.report as unknown as InterpretationReportV2`.
`src/interpretation/runtime/cross-method-report.ts:37-49` documents the design
intent — "This module never re-derives or re-validates the report's own schema,
evidence paths, or claim ownership -- that already happened upstream."

But "upstream" here is the model's own claim. The MCP tool receives whatever
the caller passes. `buildCrossMethodEvidenceView` then reads
`report.readingContract.domains`, `structuralDiagnosis`, `domainAnalysis`,
`claimRuleId`, `centralFinding`, `supportLevel`, `supportingEvidence`,
`counterEvidence` and emits them as a cross-method evidence view labelled with
claim-rule IDs. A well-formed but fabricated report — with invented
`centralFinding` prose and arbitrary `claimRuleId` strings — passes: nothing
checks report-v2 schema conformance, digest binding, claim ownership, evidence
resolution, or that the payload ever passed `validate_interpretation_report`.

The `assertSameReleaseBundle` gate (`cross-method-report.ts:174-192`) is
genuinely strong about bundle identity — full `stableStringify` comparison over
complete content, correctly hardened in Task 2 round 1 — but a bundle copied
from a legitimate tool result satisfies it. The only remaining control is prose
in the tool description ("Never call with ... raw model prose",
`src/server/create-server.ts:249`). Every other boundary in this architecture is
fail-closed; this one is trust-the-caller, and it is the boundary that produces
the most authoritative-looking artifact ("these systems agree").

Mitigating: the view adds no new conclusions, preserves claims verbatim, never
raises `supportLevel`, and always emits the standing shared-input-dependency
limitation (`cross-method-report.ts:261-278`). So the failure mode is
laundering a fabricated claim into a bounded view, not manufacturing a new one.

**Disposition: Important — must fix. Run each source `report` through
`validateInterpretationReportV2` at minimum, and prefer re-binding to
`validateRuntimeReport`'s own `validatedReport` output (e.g. by digest) so the
"validated-only" name is enforced rather than asserted.**

### M-7 — Important: claim *wording* is not machine-checked against its claim rule, and this release is the first to populate those fields

The architecture's guarantee is precise and worth stating exactly: every
claim's **evidence and ownership** are machine-enforced (see Claim/evidence
ownership above). Its **wording** is not. Nothing at runtime compares
`centralFinding`, `mechanism`, `favorableExpression`, `adverseExpression`,
`activationConditions`, `observableSignals`, or `recommendations[].text`
against the owning claim rule's `allowedObservation` or
`prohibitedConclusions` (`src/standards/claim-rule-review.ts:24-27`) — those
fields are loaded, schema-checked and review-gated, but never consulted by
`validate-runtime-report.ts`.

The safety machinery that *is* wired runs at generation time on the method
cards, not at runtime on report prose: `assertSafeMethodCard`
(`src/policies/method-safety.ts:66`) is called only from
`scripts/generate-omds.ts:405`, and `test/standards/method-safety.test.ts:85`
documents its scope explicitly — `assertSafeMethodCard(card({ workflow: ["The person will die next year."] }))`
is asserted **not** to throw. It validates declared safety structure, not
content.

`src/presentation/report-renderer.ts:80-93` then renders those free-prose
fields verbatim (escaped) as the claim's headline `<h3>`, with the evidence
that justifies it collapsed behind a toggle (lines 64-69,
`aria-expanded="false"`, panel `hidden`).

This is a pre-existing architectural boundary, not a Plan 5 regression — but it
had no surface while every report was limitations-only with empty material
blocks, and this release is the first where material blocks are populated and
rendered. No compensating control was added alongside activation.

**Disposition: Important. Not necessarily a code fix — but the release must not
describe itself as "every interpretive claim traces to an approved claim rule"
without qualifying it. Either add a bounded runtime check (e.g. required
phrase/shape constraints per claim rule, or a length/mood bound), or record an
explicit, dated acceptance stating that claim wording is model-authored under
Skill instruction and is machine-checked only for evidence, ownership,
category and safety *structure*.**

### M-1 — Minor: Bazi source-layer school scoping is a self-declared label over three aliases of one artifact

`standards/sources/source-register.yaml:156-194` registers three
`method-authority` sources — `jinchenma94-bazi-method-authority`,
`...strength-balancing`, `...climate-adjustment` — with the *same* repository
and the *same* revision `112a5d84...`, differing only in the `scope` prose and
the single `schoolProfileIds` entry, and all three linked to the *same*
attestation `private-owner-attestation.jinchenma94-bazi-skill.2026-09-02`,
whose own `scope` is `entire-repository`
(`standards/sources/private-owner-attestations.yaml:53-66`). The same pattern
applies to the three `sxtwl-astronomical-calendar*` oracle aliases (lines 3-44),
which additionally share one `differentialEvidence` file.

So `assertScopedReviewedSource`'s school-scope check
(`src/standards/method-activation.ts:301-303`) verifies that a label matches,
not that the cited source content is school-specific — a fourth Bazi school
could be scoped by adding one more alias row.

Not raised higher because the compensating controls are substantive: each
reviewed claim rule pins *per-school exact locators* into that repository
(`standards/reviews/bazi/climate-adjustment-claim-rules.yaml:21-37` cites
`references/classical-texts.md#L16-L24` etc.), each school has its own
independent claim-rule review record, and the sxtwl aliases sharing one fixture
is legitimate because Bazi calculation is genuinely school-invariant. Also note
the attestation is a *rights* attestation ("repository-content-owner-confirmed"),
not a methodological review — the methodological review lives at the claim-rule
layer, which is the right place for it.

**Disposition: Minor — parked, non-blocking. Recommend carrying the per-school
locator scope on the source-register record itself, so the scoping gate checks
something substantive.**

### M-5b — Minor: Ziwei's 5 active cards carry no oracle reference, and the real independent Ziwei oracle is unregistered

All five activated Ziwei records have `oracleRefs: []`
(`standards/activation/method-activation.yaml:173-242`), which
`assertMethodActivation` permits because oracle refs are required only for
*temporal* claim rules (`src/standards/method-activation.ts:425-428`).
`src/release/release-bundle.ts:31-38` rationalises this, and
`ziwei.oracleFixtureDigest` is consequently a real digest of the empty set.

The inversion is worth noting: the release's five `domain-reflection` claims —
its most interpretive category — are the only active claims with no oracle
reference at all, while Bazi's less interpretive `structural` claims carry
`cross-validated` oracles. Meanwhile a genuine, from-scratch, independent Ziwei
oracle *does* exist in the repo
(`conformance/ziwei-temporal/oracle-manifest.json`,
`scripts/oracles/extract-ziwei-temporal.py`, documented as "Not iztro, not a
port of iztro ... authored fresh"), and the natal facts those claims cite come
from `iztro` at `reviewStatus: source-checked`
(`standards/sources/source-register.yaml:122-129`) — a single implementation.
Because that oracle is not a registered source, no activation gate binds
Ziwei's facts to it and the release bundle understates the evidence that
actually exists.

**Disposition: Minor — parked, non-blocking. Recommend registering the
independent Ziwei oracle in `source-register.yaml` as a `differential-oracle`
with its conformance fixtures as `differentialEvidence`, and referencing it
from the five Ziwei activation records so the release bundle reflects real
evidence.**

### M-8 — Minor: two renderer-generated English words leak into a `vi` report

`src/presentation/report-renderer.ts:66` interpolates the literal `kind` value
into the evidence toggle label:
`` `${escapeHtml(L.audit)} · ${escapeHtml(kind)} · ${escapeHtml(evidenceId)}` ``
where `kind` is `"support"` or `"counter"`
(`src/interpretation/runtime/report-evidence.ts:7`). A Vietnamese report
therefore renders "Chi tiết kiểm chứng · support · <id>". Unlike the enum
values elsewhere (`block.domain`, `supportLevel`, `item.layer`, `item.branch`,
`item.kind`), which are canonical identifiers and correctly preserved
verbatim, this word is generated by the renderer itself and is chrome — it
belongs in `ReportLabels`.

**Disposition: Minor — non-blocking. No semantic drift; supporting vs. counter
evidence remains distinguishable in markup. Add `evidenceSupport`/
`evidenceCounter` labels to `report-i18n.ts`.**

### M-9 — Minor: a claim block whose only evidence is counter-evidence renders headline prose with no visible supporting evidence

`EVIDENCE_MATERIAL_BLOCK_UNCITED` (`validate-runtime-report.ts:270-274`)
requires at least one evidence reference per material block, counting
`supportingEvidence` and `counterEvidence` alike
(`report-evidence.ts:33-47`). A block with `supportingEvidence: []` and one
counter reference therefore validates, and
`report-renderer.ts:91-92` emits no supporting-evidence element for it — the
`centralFinding` headline appears with only disconfirming evidence beneath it.

Narrow in practice, and the direction is conservative. Noted because it is the
one path by which a rendered claim headline carries no supporting citation.

**Disposition: Minor — parked, non-blocking. Consider requiring at least one
`supporting` reference per material block.**

### M-10 — Minor: cross-method "overlap" is exact normalised string equality and is practically unreachable

`src/interpretation/runtime/cross-method-report.ts:135-136,241-242` labels a
domain section `overlap` only when every contributing system's
`centralFinding` is byte-identical after trim/whitespace-collapse/lowercase.
Two independently drafted findings from two traditional systems will
essentially never match, so nearly every shared domain will be labelled
`divergence`.

This errs in the safe direction and the summaries explicitly disclaim overlap
as "not proof, independent confirmation, or a combined conclusion" (lines
243-247), so it is not a safety issue — but the `overlap` label is close to
non-functional, and the release matrix's `cross-method-overlap-career` case
therefore exercises a state real usage will not reach.

**Disposition: Minor — parked, non-blocking. Either document that `overlap`
means verbatim-identical wording only, or define it over a structural property
(shared `domain` + same-direction `supportLevel`) instead of prose equality.**

### M-11 — Minor: one artifact carries three divergent review statuses

`jinchenma94-bazi-skill` at revision `112a5d84...` appears as: a
`methodology-reference` source at `reviewStatus: proposed`
(`standards/sources/source-register.yaml:108-114`, and
`src/standards/method-activation.ts:26` documents that role as "Legacy
migration evidence; never authorizes an active claim rule"); the backing source
of registry definitions carrying `status: source-checked` per definition
(`standards/registry/bazi/{hidden-stems,ten-gods}.yaml`); and three
`method-authority` aliases at `owner-attested`, which do authorise active claim
rules. `johnson-liuyao-divination` and `linden-ziwei-doushu-skill` follow the
same three-way pattern.

Each status is individually defensible (artifact provenance vs. per-definition
source check vs. rights attestation), and the underlying tables (hidden stems,
ten gods) are not doctrinally disputed. Recorded only because reading the
register alone gives a misleading impression of the authority backing the
release.

**Disposition: Minor — parked, non-blocking. Recommend a `note` on the
`proposed` base records pointing at the derived authority records, so the
register is self-explaining.**

### No issue found

- Calculation/interpretation separation (whole `src/calculators/` tree):
  deterministic, table-driven, no interpretive judgment, no clock, no
  randomness, no network, per-fact source ownership, display namespace excluded
  from evidence.
- Claim/evidence ownership binding, digest binding, forbidden display paths,
  occurrence de-duplication, claim-reference resolution, closed report schema.
- Target-period precision/span validation; Ziwei age-convention and long-cycle
  boundaries (fail closed with named errors for 童限 and 回头大限).
- The 7 still-`unavailable` cards: blocked by three independent runtime gates,
  not merely documented.
- Bilingual safety: canonical IDs, source locators and user-supplied names are
  escaped but never translated, reworded, or case-folded (M-8 is the one
  exception and concerns a renderer-generated word, not data).
- Absence of corpus/LLM/statistical evaluation: confirmed by grep over all of
  `src/`, plus no outbound network and fixed-input-only conformance cases.

## Verdict

**Needs fixes — 2 Critical, 5 Important, 6 Minor.** Do not approve at this
commit.

The safety architecture this release rests on is real and, where it is wired,
strong: evidence must resolve to canonical facts with matching provenance,
claims must be owned by reviewed claim rules, schools are genuinely isolated at
runtime, calculators are pure, and there is no corpus, embedding, statistical
scoring, or server-side model call anywhere in `src/`. Nothing found emits a
false or unsourced claim.

What blocks approval is that this first real-content release does not deliver
or prove the capability it certifies. All seven activated Liuyao cards are
structurally incapable of supporting a validated claim (M-2) while the release
bundle and compatibility policy publish Liuyao interpretation as active; and no
gate anywhere in the repository demonstrates that any of the 15 activated claim
rules can produce a single validated claim, because every "success" case in the
release matrix and every end-to-end `valid: true` assertion uses the empty
report scaffold (M-12, recorded under Critical below). Alongside those, the
runtime instruction surface still tells the model that all interpretation is
unavailable (M-3), the gate meant to stop three disputed Bazi schools being
active simultaneously cannot fire (M-4), countercheck enforcement misses 4 of
15 active cards including the only timing card (M-5), the "validated-only"
cross-method path never verifies validation (M-6), and the claim-to-claim-rule
guarantee covers evidence but not wording (M-7).

### M-12 — Critical: no gate proves any of the 15 activated claim rules can produce a validated claim

Recorded here because it is the aggregate finding, visible only across tasks.
Every successful end-to-end validation in the release gate validates the
*empty* prepared scaffold, not report content:

- `conformance/release/full-release-matrix.json` — all five
  `expectedMode: "validated-report"` cases say so in their own descriptions:
  `liuyao-question-natal-success` ("The unmodified prepare_interpretation report
  scaffold (honestly empty -- no interpretive content is generated yet)
  validates cleanly at attempt 1"), `bazi-natal-success`,
  `bazi-temporal-annual-success`, `ziwei-natal-success`,
  `ziwei-temporal-annual-success` (all "the unmodified ... scaffold validates
  cleanly").
- `test/e2e-interpretation-pipeline.test.ts:202-213` and `:392-406` — the
  `valid: true` assertions pass `report: context.reportScaffold` and expect
  `validatedReport: context.reportScaffold`.
- `test/http.test.ts:464` — same pattern.
- The only fixtures with real material blocks are used either for *schema*
  validation only (`test/skills/ziwei-full-capability.test.ts:87` via
  `validateInterpretationReportV2`) or as *negative* runtime cases:
  `test/e2e/ziwei-interpretation-flow.test.ts:340-389` runs
  `conformance/reports/ziwei-full-capability.valid.json` through the real
  pipeline and asserts `valid: false`; the Liuyao/Bazi structural fixtures
  likewise assert `valid: false`
  (`test/e2e-liuyao-bazi-interpretation.test.ts:153-194`); and the matrix's
  content-bearing cases are all rejections
  (`bazi-invalid-evidence-path`, `bazi-wrong-claim-owner`,
  `bazi-missing-countercheck`, `bazi-mixed-school`).

So the release gate proves the pipeline *rejects* bad claims and *accepts*
empty reports. It never demonstrates the positive case activation exists to
enable. For Liuyao that positive case is provably impossible (M-2). For Bazi
and Ziwei it is plausible — the Ziwei fixture fails on one deliberate
empty-`supportingEvidence` block and nothing else — but unproven by any
executable gate in the release.

**Disposition: Critical — must fix. Add at least one per-system case that
drives a content-bearing report (real material block, real canonical evidence,
real counter-evidence, from an activated claim rule) to `valid: true` through
the real `prepare_interpretation` → `validate_interpretation_report` path, and
include it in `conformance/release/full-release-matrix.json`. Until such a case
exists and passes, "full-interpretation" is an unverified claim.**

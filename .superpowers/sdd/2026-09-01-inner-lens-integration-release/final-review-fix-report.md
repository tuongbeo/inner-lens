# Plan 5 final whole-branch review — fix round

Branch: `claude/superpowers-subagent-development-e7p29g`
Base commit at start: `90ae0d3` (`docs: record Plan 5 final whole-branch review findings`)
Date: 2026-09-04

Scope: the 2 Critical and 5 Important findings from the final whole-branch review. The review's
Minor findings (stale byte-identity claim in the methodology doc, `stableStringify` duplication,
one stale "remaining 7 cards" test comment, report-v1/schema-only fixtures citing unavailable
cards) were explicitly parked and are **not** addressed here. `docs/reviews/*` were not touched.

Activation state this round describes (unchanged by it, read from
`standards/activation/method-activation.yaml` via the generated runtime validation manifest):
**12 active method cards** — 7 Liuyao (`casting-moment`), 1 Bazi
(`bazi.method.strength-balancing.v1`, `natal`), 4 Ziwei (`natal`). No card was activated,
deactivated, added, or re-scoped. No claim rule was added or changed.

---

## C-1 (Critical) — Skill instructions told the model interpretation was unavailable

### Root cause

The stale sentence was **generated**, not hand-written, and it was **unconditional**: step 5 of
`runtimeSequence()` in `scripts/generate-plugin-skills.ts` was a single hard-coded string literal
shared by all three systems, ending "Draft a limitations-only report because all production methods
are unavailable in the current manifest." The generator had **no access to activation state at
all** — it only ever read the OMDS catalog (`src/standards/generated/omds-catalog.ts`), which
carries method cards and school profiles but *not* `state: active | unavailable`. So there was no
branch to update; the capability to express per-system activation had to be added.

### Change

- `scripts/generate-plugin-skills.ts:1-20` — imports `runtimeValidationManifest` from
  `src/standards/generated/runtime-validation-manifest.js`, with a comment recording *why* that
  artifact and not another: it is the same generated artifact the Worker's own instruction surface
  reads activation from (`activationPosture()` in `src/policies/conversation-policy.ts`), so a
  Skill instruction and a tool description cannot disagree. `check:runtime-manifest` regenerates
  it before `check:skills` runs inside `check:conformance`.
- `scripts/generate-plugin-skills.ts:266-282` — new `activeCardIds(system)` (prepared method-plan
  order), `systemCardCount(system)`, `profileOwnsActiveCard(profileId)`.
- `scripts/generate-plugin-skills.ts:697-728` — new `draftInstruction(system)` replaces the literal
  and branches on activation state; `runtimeSequence()` now calls it (line ~736).

### Exact generated wording (per system)

Everything before the branch is unchanged from the previous text (report contract link, digest
binding, prepared-limitation membership rule, "Preserve unavailable or disputed methods and layers
as limitations"), and the trailing "Never fabricate a material claim, timeline, scenario, or
recommendation to fill the schema." is unchanged. The replaced sentence is now:

**Liuyao** (`skills/interpret-liuyao/SKILL.md:14`):

> The current manifest activates 7 of 7 `liuyao` method cards (`liuyao.method.question-contract.v1`,
> `liuyao.method.use-spirit-selection.v1`, `liuyao.method.month-day-strength.v1`,
> `liuyao.method.moving-line-effects.v1`, `liuyao.method.combinations.v1`,
> `liuyao.method.tomb-storage.v1`, `liuyao.method.timing.v1`): attempt a real interpretation with
> them. For every `active` card in the prepared `methodPlan`, emit a material block only where that
> card's own reviewed claim rule and the prepared evidence index genuinely support one, citing the
> exact `evidenceId`, `factPath`, `canonicalIds`, `methodCardId`, `claimRuleId`, `temporalLayer`,
> and `provenanceRef` the prepared context returned, with real supporting and counter evidence.
> Where an active card's claim rule is not satisfied by the prepared evidence, keep that obligation
> an explicit limitation instead of a block — exactly as for every temporal layer the prepared
> context reports as unavailable.

**Bazi** (`skills/interpret-bazi/SKILL.md:12`): identical, with
"activates 1 of 8 `bazi` method cards (`bazi.method.strength-balancing.v1`): attempt a real
interpretation with **it**" and the tail "… exactly as for the remaining 7 `bazi` cards the
manifest does not activate and every temporal layer the prepared context reports as unavailable."

**Ziwei** (`skills/interpret-ziwei/SKILL.md:14`): identical, with
"activates 4 of 7 `ziwei` method cards (`ziwei.method.global-star-system.v1`,
`ziwei.method.life-body-axis.v1`, `ziwei.method.four-transformations.v1`,
`ziwei.method.domain-analysis.v1`)" and "… the remaining 3 `ziwei` cards …".

A zero-active branch also exists (currently unreachable, since all three systems have active
cards): "No reviewed `<system>` method card is active in the current manifest, so the only report
available is the prepared scaffold's own facts and prepared limitations; add no material block,
timeline entry, scenario, or recommendation." It exists so a future deactivation degrades honestly
instead of instructing an impossible attempt.

**What this does not do:** it adds no claim rule, no card, no new evidence path, no new report
field, and no new temporal layer. Every gate it names (`active` status in the prepared
`methodPlan`, reviewed claim-rule ownership, prepared-evidence citation with the exact
`evidenceId`/`factPath`/`canonicalIds`/`provenanceRef`, prepared-limitation membership) is a gate
`validate_interpretation_report` already machine-enforces. The reference for "what a real attempt
looks like" is the `content-bearing-report` positive path in
`conformance/release/full-release-matrix.json`, which the pipeline already validates at attempt 1.

### Tests

- **Inverted** `test/plugin/skills-forward.test.ts` (was line 238, single assertion requiring
  `/limitations-only report.*all production methods are unavailable/i`). Read in full first: this
  is a data-driven forward contract over the numbered steps, so the inversion keeps the
  neighbouring duties (`only active claim rules and evidence`, `unavailable or disputed …
  limitations`, `never fabricate a material claim`) intact and adds, in their place:
  the exact `The current manifest activates N of M \`<system>\` method cards` string with **N and M
  read from the runtime manifest, not pinned in the test**; every active card ID named in the step;
  `attempt a real interpretation`; the claim-rule-and-prepared-evidence gate on a material block;
  the per-obligation limitation duty; and `!/limitations-only report/i`. New helpers
  `activeMethodCards()` / `systemMethodCards()` at the top of that file.
- **Extended** `test/policies/instruction-accuracy.test.ts` (Task 6's anti-drift gate; read in full
  first and matched to its existing mechanical style — it asserts a *class* of stale claim rather
  than snapshotting wording). Four new cases, all reading the **shipped artifacts from disk**
  rather than generator output:
  - "never claims interpretation is unavailable or limitations-only in any packaged Skill (C-1)" —
    runs the existing `UNAVAILABILITY_CLAIMS` regexes over all four `skills/*/SKILL.md` files
    (and asserts the set of four Skill directories, so a new Skill cannot escape the gate).
  - "states each system Skill's real active method count and names every active card (C-1)" —
    counts and IDs from the runtime manifest; also requires the per-obligation limitation duty and
    the no-fabrication clause to still be present, so accuracy cannot be bought by dropping
    honesty.
  - "declares only Skill default schools that own an active method card (C-2)" — see below.
  - the two plugin-manifest cases under I-1 below.
- Verified the gate actually bites: both stale strings (the Skill sentence and the old plugin
  `longDescription`) match `UNAVAILABILITY_CLAIMS`, so a regenerated-stale file fails.

Regenerated with `npm run generate:skills` (the real command per `package.json`);
`npm run check:skills` is clean.

---

## C-2 (Critical) — default Bazi school owned zero active cards

### Judgment call (the important one)

I chose `bazi.school.strength-balancing.v1`, as the finding proposed, but implemented it in the
**generator's runtime-selection layer, not in the OMDS standards data**. Reasoning:

1. The declared default is derived, not written: it came from `selectionRole: "default"` in
   `standards/schools/bazi-ziping-structure-v1.yaml`. Flipping that YAML would have been an edit to
   **reviewed standards content**, and it would contradict two reviewed statements that are still
   accurate: `standards/schools/bazi-strength-balancing-v1.yaml`'s own reviewed source note
   ("Strength balancing remains an opt-in proposed position in the unresolved useful-god dispute"),
   and the Task-6-approved dispute waiver in `standards/activation/method-activation.yaml`, whose
   compensating-control rationale rests on strength-balancing being "activated as a separately
   selectable school lens, never as a resolution of that dispute". Changing which position OMDS
   *declares* the house default is a methodology decision; this round is a documentation/instruction
   accuracy fix and is explicitly not allowed to expand or re-decide what Tasks 1–6 approved.
2. So the fix targets exactly what the finding is about — the school a no-override reading actually
   selects, as instructed to the model — and derives it from activation state, with the reason
   stated in the generated text itself.

Both generated surfaces now say, in prose, that the default follows activation state and resolves
nothing in `bazi.dispute.useful-god-concepts`.

### Change

- `scripts/generate-plugin-skills.ts:284-330` — `skillDefaultProfileId(catalog, system)`: the
  OMDS-declared default when that profile owns ≥1 active card, otherwise the first executable
  profile that does, otherwise (no active card anywhere in the system) the declared default, with
  the zero-active drafting branch above handling the honesty. `selectableOverrideIds(...)` returns
  every other executable profile, so the override list is derived from the same choice rather than
  from `selectionRole` (which would otherwise have listed the new default as its own override).
- `skills/interpret-bazi/SKILL.md:16` now reads: "When no supported override is explicit, select
  `bazi.school.strength-balancing.v1` — the one Bazi school whose method card the current manifest
  activates. That default follows activation state only; it resolves nothing in the unresolved
  `bazi.dispute.useful-god-concepts` and never overrules another position. When
  `bazi.school.ziping-structure.v1` or `bazi.school.climate-adjustment.v1` is explicit, select
  exactly that profile for this turn; the current manifest activates no card in either, so that
  turn keeps their obligations explicit limitations. …"
- `skills/interpret-bazi/references/method-pack.md:7` — the same substitution in the
  runtime-selectable preamble; the section headings now label `strength-balancing` "Default profile
  when no explicit override" and the other two "Explicit override profile". Section order is
  unchanged (still `SYSTEM_CONFIG` order), so `assertMethodReferenceFidelity` needed no change and
  no card-order churn was introduced.
- `renderMethodReference`'s non-selected profile headings and `systemBoundary("bazi")` now use the
  same computed default instead of `selectionRole`/hard-coded "Zi Ping" (these paths render only
  fixed-selected packages used in tests, but leaving a second stale default in the generator would
  have re-created the same defect class).
- Liuyao and Ziwei output is byte-identical apart from the C-1 sentence: their declared defaults
  (`liuyao.school.jingfang-zengshan.v1`, `ziwei.school.zhongzhou.v1`) do own active cards, so the
  preference order returns them unchanged.

### Tests

- `test/plugin/skills.test.ts` — new **regression test** "declares only default schools that own at
  least one active method card": for each system it extracts the declared default from the shipped
  entrypoint (`The system default is …` / `When no supported override is explicit, select …`) and
  asserts, against `runtimeValidationManifest`, that it owns ≥1 `state: active` card and is a real
  non-deferred profile of that system. Plus "prefers the catalog-declared default when that school
  owns an active card", which pins the actual precedence: liuyao/ziwei follow the catalog, while
  Bazi's catalog default is asserted to still be `ziping-structure` **with zero active cards** and
  the Skill asserted not to send a no-override reading there.
- The pre-existing "packages one runtime-selectable Bazi Skill…" case was inverted from
  `ziping-structure` to `strength-balancing` and now also requires the dispute-neutrality sentence.
- The pre-existing catalog-role derivation case was renamed ("default and override") and kept: it
  mutates the cloned catalog so strength-balancing is the declared default and still passes,
  proving the two mechanisms agree when they can.
- `test/policies/instruction-accuracy.test.ts` carries the same default-school invariant over the
  on-disk Skills, so it is enforced from both the generator and the shipped artifact.

---

## I-1 (Important) — plugin manifest advertised the retired beta

- `.codex-plugin/plugin.json:16` `longDescription` rewritten: names the **full-interpretation**
  channel, states "12 reviewed method cards are active (7 Liuyao, 1 Bazi, 4 Ziwei)", says a report
  can carry real claims each owned by a reviewed claim rule and cited to canonical evidence, and
  still states that every remaining card, every forecast layer, and the rich temporal schemas
  **stay unavailable and are reported as explicit limitations rather than filled in**. Keeps the
  one-repair validator sentence, the authoritative-widget sentence, and
  "non-guaranteed, non-professional, and not predictions".
- `.codex-plugin/plugin.json:21-23` — all three `defaultPrompt` entries changed from "authoritative
  limitations-only widget" to "authoritative validated report widget" (117/120/114 chars, under the
  128 cap).
- `test/plugin/manifest.test.ts:103` (prompt loop) inverted: now requires
  `/authoritative validated report widget/i` and `!/limitations-only/i`.
- `test/plugin/manifest.test.ts:123-125` inverted: was `/production interpretation methods/i` +
  `/rich temporal schemas/i` + `/limitations-only/i`; now `/full-interpretation/i` +
  `/reviewed method cards are active/i` + `/rich temporal schemas/i` + `/stay unavailable/i` +
  `!/limitations-only/i` + `!/Foundation Private Beta/i`. Every other assertion in that case
  (deterministic, three system names, generated Skills, report v2, validator, authoritative widget,
  non-guaranteed, non-professional, the no-overselling negative) is untouched.
- `test/policies/instruction-accuracy.test.ts` additionally gates the manifest copy: no
  `UNAVAILABILITY_CLAIMS` match and no "Foundation Private Beta" in `description`,
  `shortDescription`, `longDescription`, or any `defaultPrompt`; and the stated per-system counts
  are **parsed out of `longDescription` and compared to the runtime manifest**, so the "12 (7/1/4)"
  numbers cannot go stale silently. It also still requires the unavailability half of the sentence,
  so an accurate count cannot become overselling.

## I-2 (Important) — `docs/connect-chatgpt.md` internally contradictory

- Heading `## Foundation Private Beta package` → `## Full-interpretation package`; `0.3.0` → `1.0.0`;
  the "deterministic facts only and a limitations-only report boundary, not a full interpretation
  service" sentence replaced by the accurate boundary: the **Worker** returns deterministic facts
  only, and every interpretive claim is drafted outside it and admitted only by
  `validate_interpretation_report`. (The phrase "deterministic facts only" is retained
  deliberately — `test/plugin/manifest.test.ts:187` requires it, and it is still true of the
  Worker.)
- New paragraph naming `standards/activation/method-activation.yaml` as authoritative and listing
  the 12 active cards, including that `bazi.school.strength-balancing.v1` is therefore the school a
  no-override Bazi reading selects; keeps the "do not infer a prediction, targeted timing, or an
  unreviewed mapping" prohibition and the "activating anything further requires its own reviewed
  work" sentence.
- The validator paragraph: "permits only a limitations-only report or a calculated-facts-only
  fallback" → admits a candidate only when every material claim is owned by an active reviewed
  claim rule and cited to prepared canonical evidence at an available layer, otherwise one repair
  then the facts-only fallback.
- Deleted the "All Plan 3–4 production methods and all system-specific temporal schemas remain
  unavailable in this release" paragraph (its still-true half is now in the activation paragraph).
- **Line ~106, the consequential one** (the acceptance criterion for the Task 8 selected-App gate,
  not run this session): "verify the foundation behavior remains limitations-only or falls back to
  calculated facts only" → verify a validated report whose every material claim is owned by an
  activated card's reviewed claim rule and cited to canonical evidence, with explicit limitations
  for whatever the manifest leaves unavailable; real interpretive content is **expected** for
  Liuyao and Ziwei and for Bazi via `strength-balancing`; a facts-only result passes **only** when
  the validator itself returned that fallback after rejecting a candidate twice; and a report
  carrying no claim at all for a system whose cards are active is now explicitly **a failure of
  that gate, not a pass**.
- The "Automated repository gate" and "Generated-artifact maintenance" sections (pinned by
  `test/plugin/ci-conformance.test.ts`) were not touched.

## I-3 (Important) — `docs/private-beta-implementation-status.md`

Added a dated, blockquoted **superseded banner** at the top (per the finding, not a rewrite —
the rewrite is Task 8's when real deployment runs): states it is superseded as of 2026-09-04 on
this branch, that everything below describes the `0.3.0` foundation-private-beta candidate where
every card was deliberately unavailable, that the release is now `1.0.0` on **full-interpretation**
with the 12 active cards enumerated, that forecast layers and rich temporal schemas *do* remain
unavailable, and that the authoritative current state is
`standards/activation/method-activation.yaml`, `compatibility/inner-lens-compatibility.yaml`, and
the two approved reviews under `docs/reviews/` (linked). Adds "(historical; see the banner above)"
to the candidate-scope line. All historical content below is intact.

## I-4 (Important) — `README.md`

- `## Private-beta package` → `## Release package`; added a paragraph stating version `1.0.0`, the
  **full-interpretation** channel, the authoritative activation file, the 12 active cards (with the
  Bazi default-school consequence), and what stays unavailable and is reported as limitations.
- The "The Foundation Private Beta additionally requires …, limitations-only preparation, …"
  paragraph (line ~48, immediately before Task 4's `check:full-release` description) now reads
  "Releasing additionally requires …" with "limitations-only preparation" dropped and the
  selected-App expectation stated as a validated, claim-rule-owned, evidence-cited report, linking
  to the corrected `docs/connect-chatgpt.md` gate section.
- The Documents link to `docs/private-beta-implementation-status.md` is annotated as historical and
  points at the authoritative current sources, so a reader following `README.md:64` (the live link
  I-3 is about) is warned before opening it.

## I-5 (Important) — cross-method matrix cases bypassed the hardened tool boundary

- `conformance/release/full-release-matrix.json` — both cross-method cases (`kind`-only inputs
  before) now carry `kind`, `domain`, and two full `sources` entries with the real calculator input,
  school, requested domains, target period, and claim spec, in the same shape as the
  `content-bearing-report` cases; both `fixtureDigest` values recomputed with the matrix's own
  algorithm (verified by reproducing every pre-existing case's digest before editing, and by the
  matrix's own `pins every case's fixtureDigest` test). The file-level `description` no longer names
  `buildCrossMethodEvidenceView` as the exercised surface.
  - `cross-method-overlap-career`: Liuyao (`liuyao.claim.question-contract-scope.v1` on
    `liuyao.method.question-contract.v1`) + Bazi (`bazi.claim.strength-balancing-evidence.v1` on
    `bazi.method.strength-balancing.v1`, school `bazi.school.strength-balancing.v1`), both under
    domain `career` with an identical central finding. The previous
    `bazi.school.ziping-structure.v1` / fabricated-claim citation is gone.
  - `cross-method-divergence-wellbeing`: Bazi (same active card) + Ziwei
    (`ziwei.claim.life-body-axis.v1` on `ziwei.method.life-body-axis.v1`), domain `wellbeing`,
    differing central findings.
- `test/conformance/full-release-matrix.test.ts` — extracted
  `validatedContentBearingReport(system, input)` from `runContentBearingReport` (which now asserts
  on top of it), so a cross-method source is the validator's own `validatedReport` from the real
  `prepare_interpretation` → `validate_interpretation_report` transport path. `runCrossMethod` is
  now async and calls the **real registered `get_cross_method_evidence` MCP tool over the real
  transport** (`src/tools/cross-method-overlap.ts`'s `getValidatedCrossMethodEvidence`, i.e. through
  `assertReportIsValidatedShape`), asserting: no tool error, the source systems, an
  `overlap`/`divergence` section for the expected domain carrying exactly the two source systems
  and their two claim-rule IDs, the standing `limitation` section still present, and the absence of
  the opposite section kind for that domain. It also asserts each cited card is `state: active` and
  owned by the source's declared school before building. The hand-written `crossMethodBlock` /
  `crossMethodReport` / `crossMethodOverlapSources` / `crossMethodDivergenceSources` helpers and the
  direct `buildCrossMethodEvidenceView` import are deleted.
- `test/tools/cross-method-evidence-validation.test.ts` — new case "rejects a claim citing a
  reverted, now-unavailable method card": asserts `bazi.method.ziping-structure.v1` is
  `unavailable` in the manifest and that a source citing it (with the matching school and evidence
  refs) is refused with "not owned by an active method card". This is the direct evidence that the
  old matrix fixtures were bypassing a boundary that would have rejected them.

---

## Verification

- `npm run generate:skills` (write) then `npm run check:skills` — clean, no drift.
- `npm run check:omds`, `check:runtime-manifest`, `check:compatibility`, `check:plugin` — all pass
  ("Plugin package conformance passed").
- `npx vitest run test` — 129 files, 2277 tests, all passing (includes the inverted and new gates).
- `npm run check:full-release` — run once, in the foreground, to completion: **pass** (result
  recorded in the commit message / handoff).
- Confirmed by hand that both retired strings (`"Draft a limitations-only report because all
  production methods are unavailable in the current manifest."` and the old plugin
  `longDescription`) match `UNAVAILABILITY_CLAIMS`, i.e. the extended anti-drift gate would fail if
  either came back.

## Not done (deliberate)

- No deploy, no production network call, no `git tag` (Tasks 7–9 territory).
- No activation change, no new claim rule, card, evidence path, or report field.
- `docs/reviews/*` untouched.
- Other stale docs the review did not list (`docs/architecture.md`,
  `docs/deploy-cloudflare.md`, `docs/site-release-checklist.md`,
  `docs/test-plan-three-systems.md`, `docs/report-contract.md`) still describe the
  foundation-private-beta posture. They are out of this round's scope but are the same defect class
  as I-2/I-3/I-4 and should be swept in Task 8's documentation pass.
- The review's Minor findings remain parked.

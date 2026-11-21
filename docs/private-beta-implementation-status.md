# Foundation Private Beta implementation status

> **Superseded as of 2026-09-04 (Plan 5, branch
> `claude/superpowers-subagent-development-e7p29g`).** Everything below describes
> the `0.3.0` **foundation-private-beta** candidate, where every method card was
> deliberately `unavailable`. That is no longer the current state. This branch
> moved the release to version `1.0.0` on the **full-interpretation** channel
> (`releasePolicy.interpretationAvailability: domain-rich`) with **12 active
> reviewed method cards**: all 7 Liuyao cards at the casting moment, 1 Bazi card
> (`bazi.method.strength-balancing.v1`) and 4 Ziwei cards at the natal layer.
> Forecast layers (long-cycle, annual, monthly, daily) and the rich temporal
> schemas do remain unavailable.
>
> For the authoritative current state, read
> `standards/activation/method-activation.yaml` (the activation record itself),
> `compatibility/inner-lens-compatibility.yaml` (the release policy), and the two
> approved reviews of that release,
> [methodology](reviews/full-release-methodology-review.md) and
> [security](reviews/full-release-security-review.md). Do not treat any
> availability, channel, version, or method-state statement below as current.
> This file is retained as the historical record of the `0.3.0` release boundary
> and is scheduled for a full rewrite when the real deployment work runs.

Last reviewed: 2026-09-04
Candidate scope: Inner Lens `0.3.0` `foundation-private-beta` (historical; see the banner above)

This document records the release boundary for the Foundation Private Beta. It
separates repository conformance from preview, production, and selected-App
evidence. It does not claim that the candidate is deployed or released.

## Release boundary

The `0.3.0` candidate is a **foundation-private-beta** release with
**limitations-only** interpretation availability. It retains one stateless
Cloudflare Worker, the deterministic Liuyao, Bazi, and Ziwei calculators, the
four packaged Skills, and the prepare/validate/render safety boundary. Those
components can calculate and present canonical facts, validate a
limitations-only report, or fail closed to calculated facts only.

This is not a full-interpretation release. Every Plan 3–4 production method
remains unavailable, and every system-specific temporal schema remains
unavailable. No current output may be presented as a domain-rich
interpretation, prediction, targeted timing analysis, or other material claim
inferred from calculator facts or display labels.

| Area | Candidate state | Evidence still required |
| --- | --- | --- |
| Release policy | `0.3.0`, channel `foundation-private-beta`, availability `limitations-only`; all methods and temporal schemas are unavailable. | Preserve that policy in every candidate and release check. |
| Deterministic Worker | One stateless Worker exposes deterministic Liuyao, Bazi, and Ziwei facts and the existing chart resources. | Exercise the exact deployed version separately. |
| Report boundary | Preparation and validation accept only the foundation limitations path; the authoritative report resource renders a validated limitations-only report or a facts-only fallback. | Do not treat local validation as method activation or App proof. |
| Plugin and App mapping | The committed Plugin maps Inner Lens to `plugin_asdk_app_6a8cf17622b081919d6a8b27deed4004`. | A mapping is not selected-App evidence; prove real tool results separately for all three systems. |
| Repository conformance | `check:conformance`, the read-only Liuyao oracle check, and a clean diff are the local candidate gate. | Run them on the exact committed candidate and retain the result with the PR/CI evidence. |
| Preview | Git-connected non-production branches upload preview versions automatically. | Smoke-test and record a preview when it is used for formal acceptance. |
| Production | A successful `main` build automatically runs `npm run deploy`. | Record the deployed version and smoke-test the exact production endpoint. |
| Selected App | No selected-App evidence is recorded. | In separate new chats with Inner Lens selected, obtain one real tool result each for Liuyao, Bazi, and Ziwei. |

## Private owner attestation (Plan 2A)

Plan 2A — the private owner attestation migration — is complete. Every method
authority source that previously depended on an external per-card
domain-owner review now carries a metadata-only, revision-pinned private
attestation (`standards/sources/private-owner-attestations.yaml`,
`src/standards/private-owner-attestation.ts`), and OMDS generation
(`scripts/generate-omds.ts`), the plugin package checker
(`scripts/check-plugin-package.ts`), and, while it existed, CI
(`.github/workflows/conformance.yml`, via
`scripts/check-private-owner-attestations.ts`; both GitHub workflows were later
removed, so that script now runs only when invoked by hand) all fail closed if a source's
pinned revision ever drifts away from its attestation, or if any attestation
field or the attestation register itself leaks into distributed Worker or
Plugin content.

This removes the **external per-card source-fidelity blocker**: a
method-authority source no longer needs a separate outside domain-owner
review to establish that the project owner verified its authorship and
rights. It does **not** activate any method, prove a calculation, or complete
a temporal schema. Every record in
`standards/activation/method-activation.yaml` remains `state: unavailable`,
and activation additionally requires the claim-rule and normalization-safety
review work described in Plan 3/4 before any method can move to `active`.

## Plan 4 (Ziwei full capability) measured evidence

Plan 4 built and independently verified a complete Ziwei temporal capability
(claim rules, a temporal contract/calculator/oracle/MCP tool, and the
Zhongzhou Skill's content) end to end, and this task (Task 8, Plan 4's final
task) proved the full interpretation flow -- calculate, confirm, temporal
calculation, `prepare_interpretation`, `validate_interpretation_report`, and
the published report widget -- over the real MCP transport, using genuine
Ziwei natal/temporal calculations and the Task 7 conformance fixtures. **This
delivers a fully-built, independently-reviewed Ziwei temporal capability
with all content wired and ready, sitting behind the
`foundation-private-beta` channel gate. It does not make Ziwei an active
capability**: every Ziwei method in
`standards/activation/method-activation.yaml` still carries `state:
unavailable`, unchanged by this task, matching the exact same posture Plan 3
left Liuyao/Bazi in and Plan 4's own Tasks 1-7 already established for
Ziwei.

- Exact test command and passing count (2026-09-04, this candidate):
  `npm run check:conformance` -- passed, including `npm run
  test:interpretation-pipeline` (1 file, 6 tests), `npm run test:worker`
  (119 files, 2093 tests, includes this task's
  `test/e2e/ziwei-interpretation-flow.test.ts`,
  `test/presentation/ziwei-report-widget.test.ts`, and the extended
  `test/plugin/widget-contract.test.ts`), and `npm run test:site` (14
  files, 152 tests). `npm run check:ziwei-temporal-oracle` -- passed
  separately: 16 differential cases, 14 exact match, 2 known/documented
  discrepancies (pre-existing, from Plan 4 Tasks 3 and 5 -- the long-cycle
  boundary-instant convention and one leap-month-split fixture case; both
  already reconciled in `conformance/ziwei-temporal/README.md` and
  `test/ziwei/age-convention.test.ts`), 0 unexplained mismatches.
- Ziwei temporal oracle revision: independent calendar substrate `sxtwl_cpp`
  pinned at `9c89b820b6fbf4edde6b5f9134962dd81a4a8a68`
  (`conformance/ziwei-temporal/oracle-manifest.json`), the same independent
  dependency already reused, not newly reviewed, from the Bazi temporal
  plan's own oracle.
- Reviewed school: `ziwei.school.zhongzhou.v1` (its claim rules were
  reviewed and approved in Plan 4 Task 1; its Skill content was activated in
  Task 7). **Active school: none** -- the release-channel policy keeps
  every method `unavailable`, so no school is active for rendered
  interpretation.
- Calculated (not active) temporal granularities: natal, long-cycle,
  annual, monthly, and daily Ziwei temporal facts are all deterministically
  calculable (Plan 4 Tasks 3-6); Ziwei has no `casting-moment` granularity.
  **Oracle verification is narrower than "every granularity" would imply.**
  Three disclosed gaps remain (full detail in
  `conformance/ziwei-temporal/README.md`'s "Still open" section and
  "Documented assumptions"); all three are pre-existing `iztro` behaviors
  that Plan 4's differential work surfaced, not defects Plan 4 introduced,
  and closing them is follow-up work, not resolved here:
  - No monthly or daily oracle fixture exists at all. All 16 committed
    oracle cases are natal/long-cycle/age-boundary/boundary-pair/annual/
    placement kinds; only the shared content-generation mechanism (the
    `.horoscope()` call path) inherits confidence from the annual case --
    the monthly/daily-specific window-boundary functions have zero fixture
    coverage.
  - Monthly/daily window-*boundary* logic specifically (`lunarMonthWindow`/
    `civilDayWindow` in `src/calculators/ziwei/temporal-calculator.ts`) is
    separately unverified from the content-generation path it bounds -- see
    that file's docstrings on those functions for the precise scope of what
    is and is not covered.
  - Leap-month chart construction has zero independent verification in
    production. For the `leap-month-1990-05-10-boundary` oracle case, the
    entire Ziwei layer (palace stems/branches, five-element bureau, all
    palace stars, birth-year transformations) is a registered
    `KNOWN_DISCREPANCIES` entry in `scripts/check-ziwei-temporal-oracle.ts`
    -- production's leap-month behavior is corroborated only by reading
    `iztro`'s own source comment, not cross-checked against anything
    independent. Leap lunar years occur roughly 7 times per 19 years, and
    getting this wrong produces a wholly different chart.

  **Active temporal granularities for interpretation: none** --
  `prepare_interpretation`'s real `temporalAvailability` reports every
  non-natal layer as unavailable for every request, and
  `validate_interpretation_report` always returns an honestly empty
  `structuralDiagnosis`/`domainAnalysis` for a genuine request while the
  channel holds (verified live in
  `test/e2e/ziwei-interpretation-flow.test.ts`).
- **Prerequisites for activating Ziwei temporal interpretation** (Ziwei
  temporal *calculation* is fully built and verified; this is about
  *interpretation* only): three independent reasons currently keep the
  entire Task 2-6 temporal stack unreachable from every interpretation
  path, plus one related architectural limitation to fix alongside them --
  recorded here as named blockers for whichever future task activates this
  capability, not resolved by this note:
  1. No generated Skill step ever calls
     `calculate_ziwei_temporal_profile`. `test/skills/
     ziwei-full-capability.test.ts` locks the exact `confirm` / `calculate`
     / `prepare_interpretation` / `read_complete_method_pack` /
     `draft_report_v2` / `validate_interpretation_report` / `render_widget`
     workflow sequence, which has no temporal-calculation step in it.
  2. Zero approved Ziwei claim rules permit any non-natal temporal layer --
     `standards/reviews/ziwei/` holds only domain claim rules. This was
     Task 1's correct-at-the-time decision (no canonical temporal envelope
     existed yet when Task 1 ran), but that rationale expired once Task 2
     shipped the temporal contract; nobody has since authored the temporal
     claim rules.
  3. `resolveTemporalAvailability`
     (`src/interpretation/runtime/prepare-interpretation.ts`) reports every
     non-natal temporal layer as unavailable for every request,
     independent of the two reasons above.
  4. Related architectural limitation, to fix alongside #2 above (both
     touch the same schema/contract layer): the temporal contract's schema
     currently allows only one natal/self occurrence per layer -- there is
     no natal exemption on the same-layer-overlap check, unlike a sibling
     check that does have one. This limits structural temporal-relation
     derivation to what can be expressed between the Life palace and a
     temporal layer; an arbitrary other natal palace or star cannot
     currently anchor such a relation. The underlying evidence remains
     separately citable via the evidence index regardless.
- Still-unavailable claim categories (mirrors
  `conformance/reports/ziwei-full-capability.valid.json`'s own limitations):
  `ziwei.method.verify-chart.v1`, `ziwei.method.global-star-system.v1`,
  `ziwei.method.life-body-axis.v1`, `ziwei.method.palace-network.v1`,
  `ziwei.method.four-transformations.v1`, `ziwei.method.domain-analysis.v1`,
  and `ziwei.method.timing.v1` -- every Ziwei production method card.

## What the candidate does not activate

- Plan 3–4 production interpretation methods are unavailable.
- System-specific temporal schemas are unavailable.
- The foundation validator does not authorize rich interpretation, targeted
  timing, predictions, or unsourced mappings.
- A successful build, `/health`, MCP `initialize`, or `tools/list` does not
  prove a deployed release or selected-App behavior.
- Private owner attestation (Plan 2A, above) establishes source authority
  only; it does not by itself activate a method, prove a calculation, or
  complete a temporal schema.

## Required evidence before release completion

1. Run the clean repository gate against the exact committed candidate:

   ```bash
   npm ci
   npx tsx scripts/check-private-owner-attestations.ts
   npm run check:conformance
   npx tsx scripts/sync-liuyao-oracles.ts --check
   git diff --check
   ```

2. Use the automatically uploaded branch preview for pre-merge transport checks
   when formal preview acceptance is required, and record only metadata.
3. Merge the reviewed candidate to `main`; after Workers Builds completes
   `npm run deploy`, record the deployed version and rollback target and run the
   production transport smoke test.
4. With the production App selected, run three separate new-chat checks: one
   real Liuyao tool result, one real Bazi tool result, and one real Ziwei tool
   result. Record only the bounded metadata required by the release record,
   never chat transcripts or personal/casting inputs.

The Foundation Private Beta is complete only when the exact candidate passes the
repository gate, the relevant deployment evidence is recorded, and all three
selected-App checks pass. Until then, the release record remains explicitly
pending.

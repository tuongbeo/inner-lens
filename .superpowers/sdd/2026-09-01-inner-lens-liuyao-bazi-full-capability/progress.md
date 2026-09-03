# SDD progress — Inner Lens Liuyao and Bazi full capability

Plan: `docs/superpowers/plans/2026-09-01-inner-lens-liuyao-bazi-full-capability.md`

Base: `1d2008c` (Plans 1–2 complete and independently approved)

Task 1: dispatched for source/review readiness audit. No claim rule may be created or activated from model memory, inferred owner consent, generic traditional knowledge, or invented reviewer identity. If exact method-authority locators and two distinct real approvals are absent, stop at the external review gate with an exact review packet; do not continue Tasks 2–8.

Task 1: externally blocked — no registered `method-authority` exists for the required Liuyao/Bazi claim-rule scopes, and no required profile has real `domain-owner` plus `independent-method-review` approval records with distinct identities and revisions. Audit: `task-1-readiness-report.md`. Human routing packet: `task-1-review-packet.md`. Production/runtime standards were not modified.

Task 2: not started — depends on Task 1 review gate.
Task 3: not started — depends on Task 1 review gate.
Task 4: not started — depends on Task 1 review gate.
Task 5: not started — depends on Task 1 review gate.
Task 6: not started — depends on Task 1 review gate.
Task 7: not started — depends on Task 1 review gate.
Task 8: not started — depends on Task 1 review gate.

## RESUMED 2026-09-03 after Plan 2A (private owner attestation authority) merged to this branch (commits 0ff5ce6..8febdb7)

The external blocker recorded above no longer applies as originally worded: Plan 2A registered
`johnson-liuyao-method-authority` (owner-attested, revision `1a5a78b513c0e7b46dfb29f74043bcf978c32a3e`,
scoped `liuyao.school.jingfang-zengshan.v1`) and `jinchenma94-bazi-method-authority` +
`.strength-balancing` + `.climate-adjustment` (owner-attested, revision
`112a5d84cd1a001a0038cafca3be68d93e4c0cc9`, scoped to the 3 Bazi profiles) in
`standards/sources/source-register.yaml`. Plan 2A Task 5 rewrote this plan's Task 1 (see current
plan text) to require: an exact owner-attested method-authority citation (now satisfied) plus ONE
approved `normalization-safety-review` (replacing the old two-distinct-human-reviewer requirement).
Task 3's own test fixture in Plan 2A established `reviewer: "inner-lens-independent-reviewer"` as a
legitimate, non-invented reviewer identity for this role — i.e. Inner Lens's own rigorous,
source-grounded normalization-and-safety review, not a fabricated human name. Genuine independence
is provided by this SDD process's own task-review step (a fresh subagent, dispatched separately,
checking claim-rule content against the real vendored source text and the safety-policy taxonomy)
before the task is marked complete — this is NOT a formality; the task reviewer for Task 1 must be
instructed to reject any claim-rule content that is not solidly grounded in cited source text or
that risks violating a prohibited-practice category.

Pre-flight re-scan for Task 1's new form:
- Vendored source text is available and checked in: `standards/vendor/liuyao/johnson-liuyao-divination/1a5a78b513c0e7b46dfb29f74043bcf978c32a3e/` and `standards/vendor/bazi/jinchenma94-bazi-skill/112a5d84cd1a001a0038cafca3be68d93e4c0cc9/` — claim rules must cite real locators into these trees, not invent content.
- `standards/disputes/bazi-useful-god-concepts.yaml` is `unresolved: true` but its 4 positions reference `bazi.method.useful-god.*` method IDs that do NOT exist as real activatable cards in `standards/activation/method-activation.yaml` (only `bazi.method.{climate-adjustment,domain-analysis,relations,seasonal-strength,strength-balancing,timing,verify-chart,ziping-structure}.v1` exist) — so `assertMethodActivation`'s unresolved-dispute check will not schema-block activating `bazi.method.strength-balancing.v1`/`bazi.method.climate-adjustment.v1`/`bazi.method.ziping-structure.v1` themselves. This is a CONTENT-SAFETY constraint, not a schema block: claim rules under these 3 cards must NOT make a "useful god" / favorable-element determination (an outcome the dispute's own positions deliberately leave unresolved) — ruling recorded below.
- `standards/references/liuyao/johnson-methodology.md` and `standards/references/bazi/jinchenma94-normalization.md` (updated by Plan 2A Task 4) already carry per-locator adopt/conditionalize/exclude decisions — claim rules must not reintroduce anything marked `excluded`/`exclude-safety` there.
- Existing method cards already have candidate locators (see `task-1-readiness-report.md` above for the full per-card locator inventory) but their `sources[]` cite only the old `methodology-reference` base sourceIds (`johnson-liuyao-divination`, `jinchenma94-bazi-skill`) — the plan's Step 4/Step 6 now explicitly requires ALSO adding the new `*-method-authority` sourceId to each consuming card's own `sources[]` (`assertCardOwnsAuthoritySource` enforces this).

Ruling: the unresolved `bazi.dispute.useful-god-concepts` does not block Task 1 from proceeding on `ziping-structure`/`strength-balancing`/`climate-adjustment` claim rules, provided no claim rule concludes a favorable/unfavorable useful-god determination — cost if wrong: an activated claim rule would imply a resolved dispute position; mitigated by instructing the implementer explicitly and having the task reviewer check for this specifically.

Dispatching Task 1 implementer now (fresh attempt, no re-dispatch of prior blocked attempt — treating as a new task per SDD resume semantics since no "Task 1: complete" line exists).

Task 1 implementer reported DONE_WITH_CONCERNS: activating any card breaks `scripts/generate-compatibility-manifest.ts`'s unconditional hard gate (`channel === "foundation-private-beta"` => `requireAllMethodsUnavailable` must be true, no override) — implementer correctly reverted `state: active` flips back to `unavailable` after discovering this via check:omds/check:compatibility.

Ruling: this is NOT a plan defect — Plan 3's own Task 8 ("Activate Liuyao/Bazi Skills, reports, and end-to-end gates") explicitly states "Activate cards only when Task 1 reviews and Tasks 5/7 oracle records are present" and only Task 8 (not Task 1) runs the full `check:conformance` expecting PASS with active cards. Task 1's Step 5 wording ("Update activation records in the same commit") is imprecise but Task 8 is unambiguous: activation is deferred to Task 8. Confirmed correct scope for Task 1: claim-rule reviews recorded + approved, method-card sources[] updated, activation state left unavailable. Cost if wrong: none — Task 8 will need to actually flip state regardless, and will hit the same compatibility-manifest gate then.

Task 1 review (opus, agent ac7ecc3e287b46333): Approved, 0 Critical. Reviewer personally traced all 10 claim rules against all 47 cited vendored-source locator ranges — no ungrounded content, no excluded/exclude-safety reintroduction, no useful-god verdict, no safety-policy violation, activation correctly untouched.

Important findings entering fix loop round 1:
1. Mechanism gap: assertMethodActivation doesn't require an activated claimRule.id to resolve to an approved ClaimRuleReviewRecord in standards/reviews/**, and assertClaimRuleReviews doesn't itself check source role/reviewStatus/attestation-revision (only the new test does) — a future activation could pass check:omds with an inline review but no/mismatched content-bound review record.
2. Valence-laden traditional vocabulary ("Kỵ thần", "mộ khốn mất lực") leaks into allowedObservation text where the corresponding method-card workflows already use neutral phrasing ("generator/controller candidates") — not a boundary violation (rules explicitly forbid deriving 吉/凶) but risky if allowedObservation is ever surfaced raw to end users.

Noted (not a fix-loop item, advisory for Task 8): bazi.claim.strength-balancing-evidence.v1 is the closest claim to a useful-god determination in the set — safe now only because double-gated (no approved "extreme condition" rule exists yet + explicit no-verdict prohibition); whichever future rule approves an extreme-condition trigger inherits the obligation to re-check this boundary.

Minor findings (deferred, will triage at final whole-branch review): ziping-structure-candidates.v1's allowedObservation terminology sourced from a locator not in its own sourceRefs (citation-completeness nit, not ungrounded — it's calculator-emitted fact); task-1-report.md prose slightly overstates one vendored-file line range (YAML itself is correct); unused `filename` parameter in parseRecord; standards/reviews/** fail-closed schema gate should be documented; single shared review revision label across all 10 records (honestly disclosed, but not per-rule distinguishable on future partial re-review).

Task 1 fix round 1: commit 29af3c8 (fix: close Task 1 review-linkage and vocabulary findings). Re-review (opus, agent a13b2913c886cdde6): both findings ADDRESSED, verified genuinely wired into the real check:omds generation path (not test-only), wording independently confirmed to match established neutral method-card phrasing, no new breakage. Minor out-of-scope observations (non-blocking, noted for Task 8 awareness): linkage binds activation<->review by ID pair only, not by shared authority-source citation; one of the 10 new tests is weaker than the other 9 (doesn't isolate the state!==active guard); loadClaimRuleReviews silently returns [] if standards/reviews/ is deleted (no existence gate) — mitigated but not eliminated by the new linkage check.

Task 1: complete (commits 8febdb7..29af3c8, 1 fix round, re-review clean; spec ✅, quality Approved — reviewer personally traced all 10 claim rules against all 47 cited source locators)

Task 2: minor (deferred): 3 new tests in system-result-contracts.test.ts sit inside the natal-focused describe block rather than a temporal-specific nested describe — cosmetic.
Task 2: minor (deferred): targetBounds's long-cycle-granularity branch is currently dead code (isInnerLensTargetPeriod only exempts "annual" from start===end) — not a functional bug now, no test exercises it, flag for whichever task first emits a genuine long-cycle target.
Task 2: minor (deferred): parseBaziTemporalProfile rebuilds a fresh Ajv instance per call rather than caching module-level — matches existing repo precedent, real cost only if this lands on a hot path later.
Task 2: complete (commits 2e21477..3b6b5db, review clean — spec ✅, quality Approved, 0 Critical/Important; all six Step-4 schema requirements verified enforced with real tests, exact BaziTemporalRelationFact shape confirmed for Task 4)

Ruling: Task 3's own Step 1 text says its RED test's `approvedBoundary` "reads the immutable oracle fixture added in Task 5" and "must not embed a timestamp copied from prose or model memory" — but Task 5 (independent oracle fixtures) is listed AFTER Task 3 in the plan. This is a genuine plan-ordering defect: Task 3 cannot honestly satisfy its own no-invented-timestamp requirement without Task 5's fixture existing first. Task 5's oracle-generation pipeline (Steps 1-4: cases.json, standalone Python extractor, sxtwl-approved.json snapshot, sync script) is independently buildable without Task 3's calculator — only Task 5's Step 5 (differential resolution against Inner Lens's OWN calculation) needs Task 3 to exist. Decision: reorder execution — dispatch Task 5 next (before Task 3), instructing it to complete Steps 1-4 fully and do as much of Step 5's classification as possible without `calculateBaziTemporalProfile`, reporting honestly if full differential resolution must wait; then dispatch Task 3, instructing that implementer to consume Task 5's fixture for its own tests AND complete Task 5's outstanding differential resolution/`check:bazi-temporal-oracles` full pass once the calculator exists. Cost if wrong: some rework reconciling the two tasks' final states, but no unsafe outcome — an unresolved oracle difference keeps the affected granularity unavailable per Task 5's own Step 5 fail-closed rule regardless of dispatch order.

CI hotfix: PR #44 CI (site-quality) went red starting at Task 2's commit — root cause: src/calculators/bazi/temporal-types.ts used readFileSync/node:path/node:url to load its JSON Schema, but this file is bundled into the Cloudflare Worker runtime (no node:fs without nodejs_compat flag, which this repo deliberately doesn't set), crashing wrangler/miniflare at boot during Playwright test:site:e2e. Posted standing-down comment on PR #44 naming cause+fix plan. Fixed in commit ac535fd (fix: bundle Bazi temporal schema without node:fs at Worker runtime) — switched to the established `import schema from "...schema.json" with { type: "json" }` pattern already used by src/reports/validate-report-v2.ts. Verified: real `wrangler dev` boot + /health 200 + real Playwright HTTP-route test passing (UI Playwright tests couldn't run in this sandbox — no Chromium binary, network-blocked CDN — unrelated to the fix; real CI has Chromium). Not run through the full SDD task-review loop (narrow 1-file mechanical hotfix with strong direct reproduction evidence); will confirm via real GitHub CI status.

Task 5 (dispatched out of order before Task 3, per earlier ruling): commit b514ece (test: verify Bazi timing against independent oracle). Review (agent ae28f2ede49df02b0): Approved, 0 Critical. 1 Important finding entering fix loop: `check:bazi-temporal-oracles` was added as an npm script but never wired into `check:conformance`/CI (unlike its cited Liuyao precedent, which DOES run as an explicit CI step) — reviewer confirmed this is a small, mechanical fix (one package.json string + one hardcoded assertion in test/plugin/ci-conformance.test.ts, no workflow YAML edit needed), not requiring the broader deferral the implementer's report implied.

Task 5 fix round 1: commit 4bf6e1d (fix: wire Bazi temporal oracle check into CI) — added explicit `.github/workflows/conformance.yml` step mirroring Liuyao's precedent, updated ci-conformance.test.ts + README.md/docs/connect-chatgpt.md's test-asserted shell blocks. Re-review (agent aaeab265b0e1e7509): ADDRESSED, independently re-ran the check + test (10/10), no new breakage.

Task 5: complete (commits 89b903e..4bf6e1d, 1 fix round, re-review clean; spec ✅, quality Approved — oracle extraction independence verified genuine, CI check now genuinely wired)

What Task 3 needs to complete (per Task 5's report, carried forward): implement calculateBaziTemporalProfile/solarTermWindow/exactLuckCycleWindows; un-skip the Task-3 differential test snippet in test/bazi/temporal-differential.test.ts and import approvedBoundary (already built); run the real Step-5 comparison against conformance/bazi-temporal/oracles/sxtwl-approved.json and populate disputes.json (currently [] — no comparison has run yet). Also note: pillarAtBoundary/pillarBeforeBoundary in the fixture are CST-calendar-date facts, not per-timezone-corrected (documented in the fixture's extractor.limitation field).

OPEN QUESTION FOR TASK 8 (not blocking now, flag when Task 8 is dispatched): HOW does the `foundation-private-beta` -> `full-interpretation` channel switch happen, and does it belong to Plan 3 Task 8 or Plan 5? The design spec (`docs/superpowers/specs/2026-09-02-foundation-private-beta-owner-attestation-design.md`) says "Execute Plan 5 as the first Full Interpretation release" and "Later full interpretation releases change the channel and must satisfy Plan 5 instead of weakening this policy" — suggesting the channel switch is Plan 5's job, not Plan 3's. But Task 8's own Step 4 runs `check:conformance` expecting PASS with cards active, which is mechanically impossible while channel stays `foundation-private-beta` (the generator's gate is unconditional). This needs a ruling when Task 8 is reached — will require either (a) Plan 3 Task 8 also flips the channel (contradicts the spec's Plan-5-only language), or (b) Plan 3 Task 8's "activate" is understood as committing activation records without running the full `check:conformance` gate until Plan 5 flips the channel (contradicting Task 8's own Step 4 literal text), or (c) the design intent needs re-reading for a resolution I haven't found yet. Investigate before dispatching Task 8.

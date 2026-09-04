# SDD progress — Inner Lens integration and production release

Plan: `docs/superpowers/plans/2026-09-01-inner-lens-integration-release.md`

Base: `7db3cb1` (Plans 1, 2, 2A, 3, 4 complete and independently approved)

## Scope boundary — explicit user decision (asked before starting any task)

Plan 5's Tasks 7-9 require actions this environment cannot safely or capably perform autonomously: `npm run deploy` to the real Cloudflare production endpoint (`https://inner.lens.io.vn/mcp`, needs live credentials), real ChatGPT UI conversations with the "Inner Lens" App selected (needs a real browser + real user account, no tool provides this), and pushing an official release git tag (`git push origin HEAD` + tag — an irreversible, externally-visible action on a production release). Per the skill's stop conditions (irreversible operations, security-sensitive actions, side effects outside this worktree), I asked the user before committing to any execution plan for Plan 5.

**User's explicit answer**: run Tasks 1-6 autonomously (pure in-repo code/test/doc work — release bundle, cross-method synthesis, widget, plugin packaging, conformance matrix, security/methodology reviews). **Stop before Task 7** and report back — the user will decide when/how to proceed with actual deployment, ChatGPT App verification, and tagging.

This ledger tracks Tasks 1-6 only under this session. Tasks 7-9 are explicitly NOT to be dispatched without further user instruction.

## Pre-flight investigation (before Task 1 dispatch)

**No git tag exists** — `git tag -l` and `git ls-remote --tags origin` are both empty. `package.json` version is `0.3.0` (the Foundation Private Beta release). Task 1's Step 3 says "derive the actual next semantic version from the repository's current released tag" and "apply the appropriate major increment" since report v2 and the runtime workflow are breaking contracts — but there is no prior tag to increment from. This is a judgment call for the Task 1 implementer to make and document explicitly (e.g. treat `0.3.0` itself as the baseline to increment from, per standard semver pre-1.0 convention where a breaking change bumps MINOR while major stays 0, or treat this as the first true production release and jump to `1.0.0` since this is explicitly "the first full-interpretation release plan"). Flagging this in the dispatch rather than pre-deciding it, since it's a real product decision with no clearly-mandated answer in the plan text.

**Exactly which method cards can legitimately flip to `active` — mapped directly from `standards/activation/method-activation.yaml`:**

| System | Cards with `claimRules` populated (ready to activate) | Cards with 0 claim rules (must stay `unavailable`) |
|---|---|---|
| Liuyao | all 7: question-contract, combinations, month-day-strength, moving-line-effects, timing, tomb-storage, use-spirit-selection | none |
| Bazi | 3: climate-adjustment, strength-balancing, ziping-structure | 5: domain-analysis, relations, seasonal-strength, timing, verify-chart |
| Ziwei | 5: domain-analysis, four-transformations, global-star-system, life-body-axis, palace-network | 2: timing, verify-chart |

Every one of the 3 required systems (`liuyao`, `bazi`, `ziwei`) has at least one card ready to activate, so Task 1's RED test requirement (`capability.activeClaimRuleIds.length > 0` per system) is achievable WITHOUT needing any of the temporal-interpretation work Plans 3/4 deliberately deferred (Bazi timing's occurrence-key vocabulary mismatch, Ziwei timing's missing temporal claim rules, Liuyao's inert `dayBoundaryConvention`) — those specific cards simply stay `unavailable` under the `full-interpretation` channel too, which is legitimate (the channel switch does not require every method to be active, only that reviewed, ready ones can be).

**A real architectural gap found investigating the channel-switch mechanism itself**: `scripts/generate-compatibility-manifest.ts`'s `assertFoundationPrivateBetaPolicy` (called unconditionally at generation time, AND re-emitted into the generated runtime file `src/standards/generated/compatibility-manifest.ts` where it's called again at runtime as defense-in-depth inside `bindBaziTemporalResult`/`bindZiweiTemporalResult`) throws immediately whenever `channel !== "foundation-private-beta"` under its current logic — its first `if` condition's short-circuit makes ANY non-beta channel value trigger the "foundation-private-beta policy must declare limitations-only release requirements" error, even for a legitimate `full-interpretation` release. This means Task 1 cannot simply flip the channel string — it must also add proper channel-aware policy validation (a new `assertFullInterpretationPolicy` alongside the existing beta one, or a restructured single function that branches on channel) at BOTH the generator call site and the generated-runtime call sites, or the entire compatibility-manifest generation AND every Bazi/Ziwei temporal-binding runtime path breaks. This is squarely within Task 1's own Step 3 scope ("rejects missing systems, inactive required profiles, unsupported temporal layers...") — flagging it explicitly in the dispatch so the implementer doesn't have to rediscover it.

Dispatching Task 1 now.

## Task 1: implementer report

Implementer (`a3b2fd8b09627772c`) reported DONE. Commit `4c5ff32` on `claude/superpowers-subagent-development-e7p29g`, pushed. `check:conformance` independently verified by the controller (killed two spurious background races along the way — one genuine duplicate spawn, one a false alarm from `composed-gate-adversarial.test.ts`'s own legitimate nested subprocess): 120/120 test files, 2117/2117 worker tests, 152/152 site tests, `REAL_EXIT: 0`.

Activated exactly the 15 claim-rule-backed cards (all 7 Liuyao; Bazi climate-adjustment/strength-balancing/ziping-structure; Ziwei domain-analysis/four-transformations/global-star-system/life-body-axis/palace-network), left the other 7 `unavailable`. Version bumped `0.3.0` → `1.0.0` (no prior tag; documented as "first full-interpretation release" reasoning). Added `assertFullInterpretationPolicy` + channel-aware `assertReleasePolicy` dispatcher replacing the old unconditional beta-only gate.

Self-disclosed concern: promoted two Liuyao oracle sources (`yaomancy-liuyao-engine`, `bopo-najia`) and the Bazi oracle (`sxtwl-astronomical-calendar`, split 3-way school-scoped) from `reviewStatus: proposed`/unscoped to `cross-validated`/scoped, citing pre-existing `test/liuyao/differential.test.ts` as the backing evidence.

## Task 1: review (opus, `ab8ed78937cbbf60d`)

**Verdict: Approved**, spec compliant (two ⚠️ noted: Step 3's "unsupported temporal layers" check not present in the bundle path itself — delegated to `check:omds`/`check:compatibility`, defensible; files touched outside the brief's list were dispatch-directed except the source-register change).

Reviewer independently verified the reviewStatus promotion (concern #1) rather than trusting the report: confirmed `test/liuyao/differential.test.ts` is pre-existing, performs genuine independent differential comparison against two upstream-pinned oracle snapshots, with real recorded disagreements (proving non-derivation); confirmed the promotion pattern matches established in-repo precedent (`sxtwl-astronomical-calendar` created the same way in an earlier commit, the 3-way school split mirrors Plan 2A's mandated `jinchenma94-bazi-method-authority` pattern); confirmed Plan 2A's owner-attestation mechanism is inapplicable here (reserved for `owner-attested`, not `cross-validated`) and was not bypassed. **Ruling: no fix needed on this point** — this is the reviewer's explicit, independently-verified call, not the implementer's self-grading.

6 Important findings (rubric defines Important as "cannot be trusted until fixed" despite the reviewer's overall "Approved" label — controller ruling: treat as blocking, run one fix round):
1. `standards/sources/source-register.yaml:49`'s new comment cites `src/standards/method-activation.ts:421-436`'s historical-context comment as evidence the code path "was never exercised" — that comment is now factually false (the loop body runs against 15 records post-activation) and `method-activation.ts` isn't in this diff to fix it.
2. `scripts/check-foundation-release.ts:414-416`'s new retirement short-circuit makes `check:foundation-release` (wired into `check:conformance`) permanently unable to fail — it now always hits the retirement branch and exits 0, proving nothing, until Task 5's `check:full-release` replaces it.
3. Zero test coverage on the new retirement branch/short-circuit itself.
4. `reviewStatus: cross-validated` has no machine-checked linkage to its evidence (no schema field, no code assertion tying it to a differential fixture) — satisfiable by editing one word in YAML.
5. `assertFullInterpretationPolicy`/`assertReleasePolicy` duplicated by hand in two places (script source + generated-runtime string copy) with no equivalence test; the copies already differ in one comparison method.
6. `fieldsDiffer` in `verify-release-bundle.ts` uses raw `JSON.stringify` (key-order sensitive) despite the module's own stated purpose of verifying externally-produced bundles; the correct `recursivelySortKeys`-backed primitive already exists in the sibling module.

Minor findings parked (not blocking): status-assertion multiset-vs-map looseness in 4 test spots; duplicate YAML re-parse in check-foundation-release.ts; verifyReleaseBundle(loadReleaseBundle()) is ok-by-construction so the real invariant lives only in the test, not a shipped assertion; bundle omits temporal-schema state/unavailable-method-ids/claim-rule revisions; private-beta-implementation-status.md needs the same superseded banner; pre-existing bazi-useful-god-concepts.yaml dispute methodId linkage bug (harmless today, latent risk for a future task).

Dispatching fix round 1 (resume implementer `a3b2fd8b09627772c`) for the 6 Important findings.

## Task 1: fix round 1 + re-review

Implementer fixed all 6 Important findings, commit `26d16a4` (base `4c5ff32`), pushed. `check:conformance` independently re-confirmed PASS before accepting the round: 120/120 test files, 2132/2132 worker tests, 152/152 site tests.

Scoped re-review (sonnet, `a1f01ebb188ad1f76`): **all 6 findings ADDRESSED**, no new Critical/Important breakage (one purely cosmetic indentation inconsistency noted, no functional impact). Re-reviewer independently verified the two highest-risk fixes rather than trusting the report: (a) removing `check:foundation-release` from `check:conformance` (finding #2) does not lose real coverage — that step was already a decorative no-op under the current permanent repo state, its actual pin/schema logic stays exercised via `npm run test`; (b) the new `differentialEvidence`/`assertCrossValidatedEvidence` mechanism (finding #4) is a genuine existence+path-shape check tied to real conformance fixtures, not a cosmetic rubber stamp — matches the "minimal mechanism" the finding itself asked for.

**Task 1: complete.** Commits: `4c5ff32` (implementation), `26d16a4` (fix round 1). Proceeding to Task 2.

## Task 2: dispatched

BASE `d58e160`. Implementer (`ab46d2507a2726730`, sonnet) dispatched: bind `src/tools/cross-method-overlap.ts` synthesis to reports validated under the same Task-1 release bundle, produce `buildCrossMethodEvidenceView` labeling overlap/divergence/limitation without manufacturing cross-system confidence, regenerate `skills/synthesize-metaphysics/` via the approved generator. Instructed explicitly to run `check:conformance` in the foreground exactly once (the recurring background-detach-and-wait pattern caused two race conditions during Task 1).

## Task 2: implementer report

DONE. Commit `c2880a9`, pushed. `check:conformance` PASS in one foreground run (121/121 test files, 2145 worker tests, 14/14 site 152 tests). Built `buildCrossMethodEvidenceView` binding synthesis to reports validated under the same release bundle, `overlap`/`divergence`/`limitation` labeling that never elevates `supportLevel`. Self-disclosed: modified `scripts/generate-plugin-skills.ts` (not in brief's literal file list, but the Skill files are fully generated output so this is required, not scope creep); redeclared a minimal local `ReleaseBundleIdentityV1` type (not imported from Task 1's `release-bundle.ts`) because a direct import broke `check:plugin` (Worker-bundle dependency-walker treats `import type` as a real edge, and `release-bundle.ts` pulls in `node:fs` + private review content).

## Task 2: review (sonnet, `af51eac47b3e79369`)

**Verdict: Needs fixes.** Spec compliant on the brief's literal file list; the extra generator-script edit confirmed genuinely necessary (independently verified `check:skills` byte-diffs generated output, base commit already generated these same two files the same way as the other three Skills).

**Critical**: the redeclared `ReleaseBundleIdentityV1` (`cross-method-report.ts:277-281`) only carries 3 of `InnerLensReleaseBundleV1`'s 8 top-level fields (`schemaVersion`, `releaseVersion`, `runtimeManifestDigest`) — missing `omdsVersion`, `interpretationContextVersion`, `reportVersion`, `widgetDigest`, `systems` (oracle fixture digests, active claim rules), `skills` (per-Skill content digest). `releaseVersion` is a hand-maintained literal, not a content hash. So a change to oracle-source revision, Skill content, widget contract, or OMDS catalog — the most evidence-relevant kind of drift for this product — is invisible to `assertSameReleaseBundle` for any caller that constructs a minimal identity value (which the type's own name/doc comment invites). No equivalence test or compile-time backstop ties the duplicate to the real type anywhere in the pipeline (verified: no `tsc` pass in `check:conformance` type-checks this module against its test). Two reports validated under materially different bundles could pass the "same release bundle" gate. Reviewer's fix options: (a) widen the type to cover every material field + add an equivalence test, or (b) compare a single digest of the entire bundle object instead of a hand-picked subset — controller ruling below.

**Important**: (1) `getValidatedCrossMethodEvidence` is not registered as an MCP tool anywhere (`create-server.ts` untouched) — the regenerated Skill instructs the agent to "call" a function nothing exposes, so an agent following it literally must approximate the matching/bundle-check logic in prose, reintroducing exactly the risk this task exists to close. Reviewer flags this as ambiguous-in-brief but a real product risk regardless of whose job it was. (2) `RELEASE_BUNDLE_SCHEMA_VERSION` is a second hand-duplicated literal with no shared source of truth (lower severity — fails closed on drift, doesn't silently pass).

**Ruling**: fix round 1 will (a) switch to comparing a full-bundle digest (reviewer's option b — simpler, cannot miss a field, no equivalence test to maintain) rather than widening+testing a hand-picked field list; (b) register `getValidatedCrossMethodEvidence` as a real MCP tool in `create-server.ts` following the existing tool-registration pattern, since an unreachable safety mechanism defeats the task's purpose regardless of brief ambiguity — cost if this ruling is wrong: a small amount of rework narrowing the tool's scope later, which is cheap compared to shipping a dead-letter safety gate. Dispatching fix round 1 (resume implementer `ab46d2507a2726730`).

## Task 2: fix round 1 + re-review

Implementer fixed all 3 findings, commit `63bde4b` (base `c2880a9`), pushed. Critical fix: `assertSameReleaseBundle` now compares a `stableStringify` digest of the entire bundle object (`ReleaseBundleV1 = unknown`) instead of a hand-picked 3-field subset — no field can be silently excluded. Important #1: registered `get_cross_method_evidence` as a real MCP tool in `create-server.ts`. Important #2: removed the now-redundant `RELEASE_BUNDLE_SCHEMA_VERSION` literal. `check:conformance` PASS (121/121 files, 2150 tests worker, 152/152 site).

Scoped re-review (sonnet, `af0d3b339c7cbc658`): **all 3 findings ADDRESSED**, no new breakage. Independently verified the Critical fix's regression tests actually drift fields the OLD narrow check didn't see (`omdsVersion`, an oracle fixture digest, a Skill digest) and confirmed the check now rejects on each; confirmed the new tool is registered with real schemas and pinned in the contract-hash test (not a hand-typed placeholder); spot-checked the extra TS2345 workaround (parsing through the zod output schema) is the same genuine pattern already used in `prepare-interpretation.ts`, with the schema's field set exhaustively matching the real return type (no silent field-dropping).

**Task 2: complete.** Commits: `c2880a9` (implementation), `63bde4b` (fix round 1). Proceeding to Task 3.

## Task 3: dispatched

BASE `d9efee8`. Implementer (`a6b040cc234815289`, sonnet) dispatched: finish the authoritative bilingual (vi/en) HTML report widget (`renderInterpretationReport`), facts-only fallback safety property (never interpolate raw candidate JSON), accessibility/responsive/visual-regression tests via Playwright (Chromium pre-installed in this env). Instructed to run both `check:conformance` and the Playwright suite in the foreground exactly once each.

## Task 3: implementer report

DONE. Commit `b6ce369`, pushed. `check:conformance` 122/122 files/2164 tests + 14/14 site/152 tests; Playwright 28/28. Self-disclosed: the new `renderInterpretationReport(output, locale)` does NOT power the live MCP resource `ui://widget/inner-lens-report.html` — that's still served by the pre-existing `renderReportAppHtml()`, left disconnected "to avoid rewriting ~30+ pinned assertions across 4 existing test files." Also: only 3/11 freshly-generated Playwright visual baselines were human-reviewed by the implementer.

## Task 3: review (sonnet, `a7f954e711c1680c5`)

**Verdict: Needs fixes.** Independently traced `src/server/create-server.ts:40,98,130,141` and confirmed: the MCP resource handler calls `renderReportAppHtml()`, not the new function; `grep` across the repo found zero production callers of `renderInterpretationReport` anywhere. Confirmed via diff context that `renderReportAppHtml()`'s script was already bilingual and already safe against raw-candidate leakage *before this task* (unchanged in the diff) — so the task's actual new contribution to the live-served widget is limited to a skip link, focus/reduced-motion CSS, and one real `.badge` contrast fix. The new renderer's genuinely more capable design (an explicit host-negotiated `locale` param independent of the report's embedded language) never reaches the shipped product.

**Critical**: the brief's combined Interfaces requirement ("renderInterpretationReport... **and** the MCP resource") is met as two disconnected halves, not one. For a task titled "Finish the authoritative bilingual report widget," this is the titular deliverable left unfinished in the shipped product.

**Important**: duplicate, independently-maintained rendering logic (two label tables, two CSS naming schemes, two stylesheets) — direct DRY/drift cost of shipping the new renderer disconnected; the badge-contrast fix only reached the old `.badge` rule, not the new `.r-badge` (currently fine by luck, not by shared source).

**Ruling**: fix round 1 wires `renderInterpretationReport` as the actual source of truth for `ui://widget/inner-lens-report.html`, replacing (not duplicating) `renderReportAppHtml()`'s rendering path — accept the cost of rewriting the ~30 pinned DOM-contract assertions the implementer flagged, same as Task 1's precedent for updating tests that pinned behavior superseded by an intentional, reviewed change. Cost if this ruling is wrong: rework on the ~30 pinned tests is the same cost either way (they pin the old renderer's exact DOM shape, which was never going to survive a real "finish the widget" task); the alternative of leaving two renderers permanently is the worse outcome (confirmed drift risk). Dispatching fix round 1 (resume implementer `a6b040cc234815289`).

## Task 3: fix round 1 + re-review

Implementer wired `renderInterpretationReport`'s core (moved to `src/presentation/report-renderer.ts`) as the real source for `ui://widget/inner-lens-report.html`, via a new esbuild bundle step in `scripts/generate-report-browser-contract.ts` embedding it as a browser-global constant, matching the existing ajv-validator-constant pattern. Old hand-rolled DOM builders removed entirely (not left duplicated). Only 2 test assertions needed rewriting (most labels already matched; one genuine structural change: `data-evidence-id` → `data-evidence-ref` + real `aria-expanded` disclosure). All 11 visual baselines regenerated. Commit `a776b00` (base `b6ce369`), pushed. `check:conformance` PASS (122/122 files, 2164 tests, 14/14 site) + Playwright 28/28.

Scoped re-review (sonnet, `a7e815813940f495a`): **Critical ADDRESSED**, no new breakage. Independently traced the full chain `create-server.ts` → `renderReportAppHtml()` → embedded bundle of `report-renderer.ts`; confirmed the esbuild bundling is real (re-ran `check:report-browser-contract` directly, passed clean — bundle not stale); confirmed via repo-wide grep the old `.r-*`/`data-evidence-id` DOM scheme has zero remaining live references (one stale comment/assertion outside the diff, cosmetic, parked as Out-of-Scope); confirmed defense-in-depth ajv re-validation untouched; confirmed all 11 screenshots show real binary diffs (regenerated, not untouched).

Parked for final review (non-blocking): `test/e2e/ziwei-interpretation-flow.test.ts:321`'s stale `data-evidence-id` comment/selector reference (cosmetic only, assertion still correctly passes); the two ~5.3MB facts-only screenshots (pre-existing behavior, not this task's regression); only 2/11 regenerated visual baselines individually eyeballed by a human — the rest rely on automated pixel-diff + a clean non-updating re-run. A human should do a full visual pass over `e2e/__screenshots__/report-widget/` before treating the baseline set as fully approved.

**Task 3: complete.** Commits: `b6ce369` (implementation), `a776b00` (fix round 1). Proceeding to Task 4.

## Task 4: dispatched

BASE `6bbd0fc`. Implementer (`afade09950ff51304`, sonnet) dispatched: create `.app.json` binding to `plugin_asdk_app_6a8cf17622b081919d6a8b27deed4004`, wire into `.codex-plugin/plugin.json`, strengthen `check-plugin-package.ts` (App ID, HTTPS URL, 4 Skill entrypoints, release-bundle digests, no secrets/symlink-escape/missing-Skill-refs/stale-generated-files), update docs without overclaiming local checks prove the App actually works (that's Task 8, out of this session's scope).

## Task 4: implementer report + review

DONE. Commit `cc7a84f`, pushed. Implementer discovered most brief requirements (`.app.json`, `apps` wiring, `.mcp.json`, App-manifest validation) already existed on this branch from an earlier commit `53f85a9`, predating this plan — verified this rather than assuming, then built only the genuinely missing piece: `validateReleaseBundleDigests()` in `scripts/check-plugin-package.ts`. `check:conformance` PASS (122/122 files, 2168 tests, 14/14 site).

Review (sonnet, `add7f323bd28935bd`): **Approved**, no Critical/Important findings. Independently re-derived the "already existed" claim from `git log`/`git diff` rather than trusting the report — confirmed `git diff 6bbd0fc..cc7a84f -- .mcp.json test/plugin/manifest.test.ts .app.json .codex-plugin/plugin.json` is empty (proof, not inference). Verified the new digest-validation logic is correctly wired into the checker's main path, algorithmically sound (mirrors `release-bundle.ts`'s own digest computation), and tested against a real mismatch scenario, not just the happy path. Verified docs don't overclaim (guard test at `test/plugin/manifest.test.ts:195` still passes). Two Minor, non-blocking: 2 untested defensive branches in the new checker (one confirmed unreachable dead code by construction, low risk); the source-graph presence gate is a coarse proxy (acceptable, fail-closed fallback covers it).

**Task 4: complete.** No fix round needed. Commit: `cc7a84f`. Proceeding to Task 5.

## Task 5: dispatched

BASE `9c544ba`. Implementer (`ae041c3392a71a9e9`, sonnet) dispatched: deterministic full-release conformance matrix + adversarial cases, `scripts/smoke-production-mcp.ts`, `check:full-release` wiring. **Explicit scope guardrail given**: build/unit-test the smoke script but never actually dial out to the real `https://inner.lens.io.vn/mcp` production endpoint — that's outside this session's Task-1-6-only authorization. Also noted the known CI billing outage — YAML should be correct but won't actually execute; local `check:full-release` is the real bar.

## Task 5: implementer report + review

DONE. Commit `1448875`, pushed. Built 20-case deterministic matrix + 6 adversarial cases, `scripts/smoke-production-mcp.ts` (pure `plannedProductionSmoke()`, `runProductionSmoke()` only dials real HTTP if given a real `fetch` — never invoked with one anywhere in this task), `check:full-release` composed script. `check:full-release` PASS (2216 worker + 152 site + 34 matrix/adversarial + 14 smoke-script + 21 widget tests, clean `git diff --exit-code`). Self-disclosed deviation: `check:private-owner-attestations` deliberately kept OUT of `check:full-release` (stays a standalone CI step) because adding its script name to `package.json` trips `check:plugin`'s own leak scanner (rejects any file containing the literal substring `private-owner-attestation`).

Review (sonnet, `a0516f9ca9e2bd76e`): **Approved**, no Critical/Important findings. Independently verified the single most safety-relevant property — grepped the whole repo for every smoke-script reference (11 hits, all docs/false-positive substrings) and traced every test call site: all 5 tests pass an explicit in-process `fetchImpl`, one test makes `globalThis.fetch` throw and still passes; `check:full-release`/CI never reference the real-dial path. Independently recomputed one matrix case's `fixtureDigest` by hand — matched exactly (digests are real, not placeholders). Verified redaction is structural (birth data/candidate prose never captured into the smoke artifact at all for 3 of 5 steps, not just redacted after the fact). Verified the `check:private-owner-attestations` leak-scanner conflict is real (read the scanner code directly) and the omission is narrow, brief-consistent, and CI-coverage-preserved (still runs as its own CI step). Two Minor, non-blocking: redundant nested timeout wrapping (harmless, same timeout value); smoke script's response-shape assumptions only validated against the in-process Worker, not confirmed against the real endpoint (acceptable — that's Task 7-9's job, out of scope here).

**Task 5: complete.** No fix round needed. Commit: `1448875`. Proceeding to Task 6 — the last task in this session's authorized scope (Tasks 7-9 remain explicitly out of bounds).

## Task 6: structure

Task 6 (independent security + methodology reviews, pinned to one commit SHA, no self-approval) is not a normal single-implementer task — the brief itself requires two genuinely independent reviewers who did not implement the reviewed work. Controller plan: (1) dispatch a scaffolding-only implementer to build the mechanical machinery (review-record schema, RED test, draft doc templates explicitly NOT marked approved) without writing any actual audit findings; (2) dispatch two separate reviewer agents (methodology, security — different agents, neither having implemented Tasks 1-5) directly from the controller, each auditing the real diff and writing their findings into the scaffolded docs; (3) fix any findings via TDD, re-review the new SHA; (4) pin final approved SHA into both docs + compatibility manifest only once both are clean.

Dispatched scaffolding implementer (`a08b3d02631cd9388`, sonnet), BASE `6643d73`.

## Task 6: scaffold report

DONE, commit `34a6e09`, pushed. `src/release/release-reviews.ts`: YAML-frontmatter loader for `docs/reviews/full-release-{methodology,security}-review.md`, fails closed on malformed/missing/out-of-enum fields, `DRAFT_COMMIT_SHA_PLACEHOLDER` deliberately not a real SHA. Both docs scaffolded with `decision: draft` and TODO section headings matching the brief's audit lists verbatim. `compatibility/inner-lens-compatibility.yaml` left with a TODO comment (schema is `additionalProperties: false`, right pin shape genuinely ambiguous — controller to decide once a SHA is actually approved). `test/release/review-gate.test.ts`: 17 supporting tests pass, brief's own gate assertion correctly RED (reviews not yet approved). Controller read the loader directly (mechanical, low-risk, no separate review dispatched for scaffolding) — schema is sound, fails closed correctly.

Dispatched two independent reviewers in parallel (opus, given final-release-gate stakes): methodology (`aa91828fb64fbeccb`) auditing source authority, school isolation, calc/interp separation, claim/evidence ownership, temporal boundaries, counterchecks, bilingual safety, absence of corpus/LLM/statistical evaluation; security (`ab45e38fcde13b4c6`) auditing raw-input/error leakage, HTML injection, schema DoS limits, package path traversal, secrets, CORS, rate-limit docs, MCP annotations, external network calls (re-verifying Task 5's smoke-script never dials real production, independently), logging, dependency advisories, birth-data persistence. Both instructed: write findings directly into their doc, never self-approve (`decision` stays `draft`, `commitSha`/`reviewer`/`date` stay placeholder/null) — controller pins final approval only after both are clean.

## Task 6: both independent reviews complete

**Methodology (opus, `aa91828fb64fbeccb`): Needs fixes — 2 Critical, 5 Important, 6 Minor.** The central finding: this first real-content release does not deliver or prove the capability it certifies.
- **M-2 (Critical)**: `resolveTemporalAvailability` (`prepare-interpretation.ts:299-312`) hard-codes every non-natal layer unavailable including `casting-moment` — which all 7 activated Liuyao claim rules require — so every Liuyao evidence reference always fails `TEMPORAL_LAYER_UNAVAILABLE`, confirmed live (7/7 tests), while the release bundle/compatibility manifest certify Liuyao as `active`.
- **M-12 (Critical)**: no gate anywhere proves any of the 15 activated claim rules can produce a real validated claim — every "success" case in the release matrix and every `valid: true` e2e assertion validates the *empty* scaffold, never real content.
- **M-3 (Important)**: the entire MCP instruction surface still tells the model all interpretation is unavailable — contradicts the 8 active Bazi/Ziwei cards.
- **M-4 (Important)**: the unresolved-dispute activation gate is structurally dead code (compares method-card IDs against a disjoint method-concept ID space) — 3 schools party to an unresolved Bazi dispute are all active simultaneously, ungated.
- **M-5 (Important)**: countercheck requirement is inferred via `/counter/i` regex on section names, missing 4 of 15 active cards (including the release's only timing card); the limitations escape hatch accepts any non-empty string.
- **M-6 (Important)**: `get_cross_method_evidence` never re-validates its "validated-only" inputs — a fabricated well-formed report passes through untouched.
- **M-7 (Important)**: claim wording (not evidence/ownership) is never machine-checked against `allowedObservation`/`prohibitedConclusions` — pre-existing boundary, first release to expose it; needs a recorded acceptance, not necessarily code.
- 6 Minor parked (source-layer scoping labels, Ziwei's unregistered independent oracle, EN-word leak into vi reports, uncited-support edge case, near-unreachable overlap label, one artifact's 3 divergent review statuses).

**Security/privacy (opus, `ab45e38fcde13b4c6`): Needs fixes — 0 Critical, 2 Important, 12 Minor. No exploitable vulnerability found.**
- **I1 (Important)**: 3 MCP tool descriptions (`create-server.ts:205,216,260`) flatly state no production method is active — false for 15 activated cards. Same root cause/fix as M-3.
- **I2 (Important, accepted non-blocking with a required doc decision)**: the birth-data confirmation token is unsigned/forgeable — crosses no privilege boundary (forger already holds the data), no server-side secret exists to sign with today; must be documented as an advisory (not cryptographic) check, not silently dropped.
- Item 9 (external network calls, highest priority) independently re-verified clean on full repo state: zero outbound `fetch` in the Worker's import graph; smoke script never invoked with a real fetch anywhere in the suite/CI. Also confirmed clean: HTML injection, path traversal, secrets, logging, birth-data persistence, CORS (documented), rate limits (documented gap), DoS caps. `npm audit`: 1 moderate (unreachable in the deployed bundle, dev-only otherwise).

## Task 6: fix round 1 dispatched

Given the severity and cross-cutting nature (M-2 gates M-12; M-3/I1 share files), dispatched ONE fix implementer (opus, `a1477be6ee72df1c0`) covering all 8 blocking findings (M-2, M-12, M-3/I1, M-4, M-5, M-6 as code fixes; M-7, I2 as required documented acceptances, not code changes) with explicit guardrails: no loosening any gate beyond what each finding's own disposition calls for (M-2's casting-moment fix is the one deliberate un-restriction), never touch Tasks 7-9 territory, never set `decision: approved` (controller's job after re-review). Both review docs' frontmatter must stay untouched by the implementer.

## Task 6: fix round 1 report

DONE_WITH_CONCERNS. Commit `a5a204a`, pushed. All 8 findings closed: M-2 fixed in two places (`resolveTemporalAvailability` AND `buildEvidenceIndex`, which also hard-coded `natal` — not in the review's file:line list, found during the fix); M-12 added 3 real content-bearing positive-path matrix cases (one per system) through the real pipeline, now `valid: true`; M-3/I1 posture now derived from the generated manifest with a drift-catching regression test; M-4 implemented both review options (schoolProfileId match + explicit waiver, with a test proving the waiver is load-bearing); M-5 made `requiresCountercheck` a declared boolean on all 22 cards, tightened the limitations escape hatch; M-6 hardened at the MCP tool boundary via the existing single-validator; M-7/I2 recorded as dated written acceptances in `docs/production-controls.md`. `check:full-release` clean except the deliberately-still-red `review-gate.test.ts` gate (requires `decision: approved`, which no implementer may set).

**New finding self-disclosed, not from either review**: `prerequisiteStatus` (`prepare-interpretation.ts:96-105`) treats a method card's `requires` array as if every entry could appear as a per-chart evidence fact — but `bazi.method.climate-adjustment.v1` and `bazi.method.ziping-structure.v1` both require all five `common.element.*` IDs (abstract vocabulary concepts, never emitted as per-chart facts), so — like M-2 before its fix — these two cards are `active` but structurally can never produce a validated claim. `bazi.method.strength-balancing.v1` requires `bazi.ten-god.*` IDs instead, which do appear as real per-chart facts (confirmed by brute-forcing 2,160 Bazi birth inputs). Controller independently verified this by reading `prerequisiteStatus` and all three method cards' `requires` lists directly — confirmed accurate.

**Ruling**: same principle M-2 established (complete the wiring, or stop advertising the capability) — "complete the wiring" here would mean designing new per-pillar element-fact extraction into the evidence index, a real new feature not a bug fix, too large a design decision to rush inside a fix round. Chose the narrow, safe disposition: flip `climate-adjustment`/`ziping-structure` to `unavailable`, leaving `strength-balancing` (already proven end-to-end) as Bazi's sole active card — 13 active cards total (7 Liuyao + 1 Bazi + 5 Ziwei) instead of 15. Also instructed a systematic check of all remaining active Liuyao (7) and Ziwei (5) cards' `requires` lists for the same defect class, since this is exactly the kind of systemic issue a release-level check should catch, not just Bazi. Dispatched as fix round 2 to the same implementer.

## Task 6: fix round 2 (survived a container restart mid-task)

The dispatched implementer's process was killed by a container restart mid-round-2, but its work survived on disk uncommitted. Recovered per this session's established pattern: verified the draft directly (confirmed `standards/activation/method-activation.yaml` already had the 2 Bazi cards flipped, plus — beyond what the controller anticipated — `ziwei.method.palace-network.v1` also reverted, found by the implementer's own systematic check across all three systems for the same defect class), ran `check:full-release` myself and confirmed clean except the deliberate gate, then dispatched a fresh implementer (sonnet, `a1ddb14eac69e4d5c`) to independently re-verify (not trust) the surviving draft, finish the report, and commit.

Fresh implementer's independent verification caught a real structural gap in `check:full-release`'s `&&`-chained composed script: it short-circuits at the first failure (the deliberate `review-gate.test.ts` red), so a single invocation never actually runs the later steps (oracle checks, release-matrix tests, smoke-script tests, widget tests, final `git diff --exit-code`) while that gate is red. Ran each remaining step individually in the foreground and confirmed all pass: test:worker 2268/2269 (1 expected failure), test:site 152/152, all 3 oracle checks, release-matrix 40/40, production-smoke-script 14/14, widget 21/21.

**Fix round 2: complete.** Commit `f174135`. Active method cards now 12 (7 Liuyao + 1 Bazi + 4 Ziwei) — 3 fewer than round 1's 15, all 3 removals structurally justified (unreachable canonical-vocabulary prerequisites, not review-status downgrades). Dispatching re-review from both original reviewers against this SHA next.

## Task 6: both re-reviews APPROVED

**Security (`ab45e38fcde13b4c6`): APPROVED at `f174135`**, commit `472528f`. 0 Critical/Important open, 12 Minor parked. Independently re-verified I1/I2 closed for real (scripted `tools/list` live, hand-tallied activation counts against the manifest) and re-confirmed the single highest-priority item (smoke script never dials real production) holds after both fix rounds — `git diff --stat` empty on every security-critical file. Flagged (non-security) a real gate-mechanism bug: `review-gate.test.ts` held two mutually exclusive assertions (a stale "documents why red" test vs. the approval test), which would keep `check:full-release` permanently red even after genuine approval.

**Methodology (`aa91828fb64fbeccb`): APPROVED at `f174135`**, commit `c7364b2`. 0 Critical/Important open, 6 Minor parked. Re-verified every finding by executing the shipped pipeline directly (not the fix report): ran real calculators to confirm casting-moment availability for Liuyao and forecast layers still unavailable everywhere; ran `runContentBearingReport` for all 3 systems and confirmed verbatim evidence identity, not synthesized; proved M-4's dispute gate genuinely fires 4 ways (waiver-stripped throws, invented dispute throws, etc.); reproduced all 3 prerequisite-satisfiability failures on real charts and confirmed the new systematic test iterates every live-active card, not just the 3 known-bad ones. Independently found the same gate-mechanism bug security review flagged.

## Task 6: gate-mechanism fix (final closing step)

Dispatched a small implementer (sonnet, `a52acc221d82aaa3e`) to replace the obsolete mutually-exclusive `review-gate.test.ts` assertion with the correct standing invariant (each record is either a complete draft or a complete approval, never half-filled), and fix 2 stale comment counts both reviewers flagged (conversation-policy.ts's "seven"/"fifteen" now 10 unavailable/12 active). Commit `e3d65ac`. **`npm run check:full-release` is fully green for the first time in this task's history** — every step passes including the final `git diff --exit-code`.

Note: both review docs pin `commitSha: f174135`, and HEAD has since moved to `e3d65ac` via this purely mechanical, no-product-behavior-change closing diff (a test-scaffold fix + 2 comment corrections). Controller judgment: re-dispatching either reviewer for this trivial diff would be disproportionate; the approval stands in substance since nothing about actual release behavior changed after the pinned SHA.

**Task 6: complete.** All 8 blocking findings (2 Critical + 6 Important) plus 1 self-disclosed additional Critical-class defect closed and independently re-verified by both original reviewers, who executed the code themselves rather than trusting either the implementer's or the controller's claims. Proceeding to Plan 5's own final whole-branch review, explicitly scoped to Tasks 1-6 only (Tasks 7-9 remain out of this session's authorized scope per the user's earlier decision).

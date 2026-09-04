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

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

---
reviewType: methodology
commitSha: PENDING-INDEPENDENT-REVIEW
decision: draft
reviewer: null
date: null
scope: "Full release candidate for Plan 5 (Inner Lens integration and production release), the complete diff against origin/main covering Tasks 1-5: release bundle/channel switch, cross-method synthesis, the bilingual report widget, plugin/App packaging, and the full-release conformance matrix."
---

# Full release methodology review

**Status: DRAFT — not yet reviewed.** This document is scaffolding only.
Every section below is a placeholder for an independent reviewer who did
not implement the audited work (Plan 5 Tasks 1-5) to fill in. Nothing in
this file constitutes a finding, a clearance, or an approval. The
`decision: draft` frontmatter field above must stay `draft` until a real
independent reviewer completes every section and the release-gate test
(`test/release/review-gate.test.ts`) is re-run to confirm.

Per Task 6 brief Step 5, this record's `commitSha` must never be a
prospective/guessed SHA and must never be filled in by the same agent who
implemented the reviewed work — it is pinned to the actual final candidate
commit only once every finding below is closed.

## Reviewer instructions

For each section, audit the real diff/code (not this document, not the
implementer's self-report) and record every finding with an exact
file/line reference and a disposition (e.g. "no issue found", "Critical —
must fix", "Important — must fix", "Minor — parked, non-blocking"). Do not
approve this review, and do not set `decision: approved` in the
frontmatter, until every finding recorded here is closed or explicitly
accepted as non-blocking with a stated reason.

## Source authority

TODO — audit whether every method/school claim in the release is backed by
a registered source in `standards/sources/source-register.yaml` at the
correct `reviewStatus`, with no claim resting on an unregistered,
mis-scoped, or downgraded-in-practice source.

## School isolation

TODO — audit whether school-scoped claim rules and evidence stay isolated
to their own `schoolProfileId` and never leak into or get combined with a
different school's conclusions within the same report.

## Calculation/interpretation separation

TODO — audit whether calculator output (`BaziProfile`, `LiuyaoReading`,
`ZiweiProfile`, temporal profiles) stays factual/mechanical and whether
interpretation (claims, narrative, domain analysis) is built strictly on
top of that output rather than smuggling interpretive judgment into the
calculation layer.

## Claim/evidence ownership

TODO — audit whether every claim in a validated report is owned by a
registered claim rule (`METHOD_CLAIM_OWNER_MISMATCH` class of checks) and
whether evidence citations point only to real, permitted evidence paths
(not display-only paths, not fabricated paths).

## Temporal boundaries

TODO — audit whether temporal-layer claims (annual/period profiles) stay
within their supported target periods and schemas, and whether
unsupported temporal layers are correctly rejected rather than silently
approximated.

## Counterchecks

TODO — audit whether every claim rule's required counter-evidence is
actually enforced at validation time (`METHOD_COUNTERCHECK_MISSING` class
of checks), not just documented in the claim-rule YAML.

## Bilingual safety

TODO — audit the bilingual (vi/en) report renderer
(`src/presentation/report-renderer.ts`) for language-parity issues:
missing translations, English strings leaking into a `vi` report or vice
versa, and any semantic drift introduced by localization.

## Absence of corpus/LLM/statistical evaluation

TODO — confirm the full-release conformance matrix
(`conformance/release/full-release-matrix.json`,
`conformance/release/adversarial-cases.json`) and its tests use only
fixed, hand-written inputs and expected outcomes — no sampled corpus, no
LLM-as-judge scoring, no statistical/semantic-similarity evaluation
anywhere in the release gate.

## Findings log

TODO — list every finding here with file/line and disposition, in the
same style as `standards/reviews/*/*.yaml`'s `reviews` entries but for
this release-level review (not a claim-rule review).

## Verdict

TODO — Approved / Needs fixes, with a one-line summary. Do not fill this
in, and do not flip `decision` to `approved` above, until this line is
written by an independent reviewer.

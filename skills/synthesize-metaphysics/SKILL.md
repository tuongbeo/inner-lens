---
name: synthesize-metaphysics
description: Synthesize two or three completed Inner Lens system reports when a user requests a traceable cross-method comparison.
---

# Synthesize Inner Lens reports

Use this Skill only with two or three already completed, schema-valid reports from different systems among Liuyao, Bazi, and Ziwei. Do not call calculation tools or reinterpret a source report to repair missing input.

1. Read [the synthesis contract](references/synthesis-contract.md).
2. Apply its input and comparability gates before comparing findings. A failed gate becomes a top-level `not-comparable` limitation and no relationship block.
3. Comparable findings receive exactly one of `convergence`, `complementarity`, or `conflict`; derive it only from the source reports' reading contract, findings, conditions, actions, counter-evidence, and limitations rather than a requested label or hidden metadata.
4. Copy every used evidence reference unchanged, retain every source school profile and limitation, and disclose shared input and derived-time dependencies. For a failed comparison, preserve the source blocks as source evidence without turning them into relationship blocks.
5. Emit `inner-lens.interpretation-report.v1` with `system: cross-method`. Add only conditional relationship synthesis; never add chart facts or method conclusions.
6. Merge recommendations only when their real-world actions are compatible and their exact kind, text, conditions, and safety boundaries are preserved. Treat opposed actions as conflict only when they concern the same explicit bounded action, referent, activation condition, domain, and window. Otherwise retain source-identifiable scenario branches with source system, school, and method evidence.

Do not majority-vote across systems. Remember that shared inputs do not create independent evidence, and preserve disagreements without choosing a winner.

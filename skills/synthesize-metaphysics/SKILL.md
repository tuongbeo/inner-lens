---
name: synthesize-metaphysics
description: Synthesize two or three completed Inner Lens system reports when a user requests a traceable cross-method comparison.
---

# Synthesize Inner Lens reports

Use this Skill only with two or three already completed, schema-valid reports from different systems among Liuyao, Bazi, and Ziwei. Do not call calculation tools or reinterpret a source report to repair missing input.

1. Read [the synthesis contract](references/synthesis-contract.md).
2. Apply its input and comparability gates before comparing findings. Return `not-comparable` when the question, domain, time window, input identity, time basis, or evidence is not sufficiently aligned.
3. For each aligned finding, use exactly one relationship label: `convergence`, `complementarity`, `conflict`, or `not-comparable`.
4. Copy every used evidence reference unchanged, retain every source school profile and limitation, and disclose shared input and derived-time dependencies.
5. Emit `inner-lens.interpretation-report.v1` with `system: cross-method`. Add only conditional relationship synthesis; never add chart facts or method conclusions.
6. Merge recommendations only when their real-world actions are compatible and safety-bounded. Otherwise retain separate scenario branches.

Do not majority-vote across systems. Remember that shared inputs do not create independent evidence, and preserve disagreements without choosing a winner.

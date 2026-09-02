---
name: synthesize-metaphysics
description: Compare already validated Inner Lens system reports when a user requests a bounded, traceable cross-method evidence view.
---

# Synthesize validated Inner Lens reports

Use this Skill only with two or three per-system `validatedReport` payloads returned by `validate_interpretation_report` in the same current conversation. Each source must be `valid: true`, have `nextAction: render-validated`, and represent a distinct system among Liuyao, Bazi, and Ziwei. If fewer than two qualifying sources remain, stop with an explicit limitation.

1. Read [the complete synthesis contract](references/synthesis-contract.md).
2. Never treat a facts-only `fallback`, a `repair-once` result, or an unvalidated draft as a validated source. Never use remembered traditional meaning or a source from another conversation.
3. Present only bounded overlaps and differences already linked to source claim IDs, evidence, and limitations. Preserve the source system, school, reading contract, target period, claim IDs, evidence references, counter-evidence, and limitations without reinterpretation.
4. Do not call `prepare_interpretation` or `validate_interpretation_report` for synthesis, and do not call calculation, chart, or export tools. The report-v2 validator is system-owned; this Plan 2 Skill does not produce its own validated cross-method report v2.
5. No compatibility verdict, score, prediction, recommendation, or remembered traditional meaning. Do not vote, rank, merge conflicting claims, invent a bridge, or claim independent confirmation from shared inputs.

Plan 5 owns validated-only cross-method synthesis. Until then, this Skill is a metadata and evidence view over already validated system reports only.

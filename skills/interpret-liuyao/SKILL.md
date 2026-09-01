---
name: interpret-liuyao
description: Interpret a canonical Inner Lens Liuyao casting when a user asks a specific question and needs an evidence-traceable, non-predictive reading.
---

# Interpret LIUYAO

Selected method school: `liuyao.school.jingfang-zengshan.v1`.

1. Confirm the reading contract, requested domains and time horizon, input integrity, assumptions, and missing details. Stop or mark unavailable when a missing input could change the canonical calculation.
2. For six supplied line values, call `calculate_liuyao_chart` only after the question is explicit and set `confirmedQuestion: true`; never recast supplied lines. For a user-requested virtual cast, call `confirm_casting_details`, relay its complete summary, wait for confirmation, then pass its exact `confirmationToken` and resolved fields to `cast_liuyao`.
3. Require the returned `system` to be `liuyao` and `schemaVersion` to be exactly `omds.liuyao-reading.v1`. Treat a mismatch as unavailable; do not repair or recalculate it.
4. Use `liuyao.school.jingfang-zengshan.v1` as the selected method school for this rendered package. The system default is `liuyao.school.jingfang-zengshan.v1`. No alternate executable school is available. A profile selection changes the method pack only, never the returned calculation facts.
5. Read [the generated method pack](references/method-pack.md) before reasoning. Apply the selected profile's primary cards in declared order. Optional cards remain inactive unless the reading contract explicitly selects them; then append only those selected cards in the profile's declared optional order.
6. Use only fact paths and canonical IDs present in the returned result. Never import a source narrative, remembered meaning, or unstated fact.
7. For each card, retain supporting evidence, counter-evidence, conflicts, unavailable prerequisites, output obligations, and limitations. Do not count repeated or overlapping facts as independent support.
8. Produce `inner-lens.interpretation-report.v1` and follow [the shared report contract](../../references/report-contract.md). Every material finding must cite returned fact paths, canonical IDs, the selected method-card ID, and its temporal layer.
9. Keep recommendations reflective and conditional. Disclose input uncertainty, unavailable evidence, school boundaries, symbolic timing limits, and prohibited professional or guaranteed-outcome inferences.

Treat Liuyao as question- and casting-moment-specific. Never turn it into a natal personality profile.

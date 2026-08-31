---
name: interpret-bazi
description: Interpret a canonical Inner Lens Bazi profile when a user requests a school-declared, evidence-traceable natal or timing reflection.
---

# Interpret BAZI

Selected method school: `bazi.school.ziping-structure.v1`.

1. Confirm the reading contract, requested domains and time horizon, input integrity, assumptions, and missing details. Stop or mark unavailable when a missing input could change the canonical calculation.
2. Call `generate_personal_profile` with `system: "bazi"` and the confirmed birth details.
3. Require the returned `system` to be `bazi` and `schemaVersion` to be exactly `omds.bazi-profile.v1`. Treat a mismatch as unavailable; do not repair or recalculate it.
4. Use `bazi.school.ziping-structure.v1` as the selected method school for this rendered package. The system default is `bazi.school.ziping-structure.v1`. An override is supported only when the user explicitly selects one of: `bazi.school.strength-balancing.v1`, `bazi.school.climate-adjustment.v1`. A profile selection changes the method pack only, never the returned calculation facts.
5. Read [the generated method pack](references/method-pack.md) before reasoning. Apply the selected profile's primary cards in declared order. Optional cards remain inactive unless the reading contract explicitly selects them; then append only those selected cards in the profile's declared optional order.
6. Use only fact paths and canonical IDs present in the returned result. Never import a source narrative, remembered meaning, or unstated fact.
7. For each card, retain supporting evidence, counter-evidence, conflicts, unavailable prerequisites, output obligations, and limitations. Do not count repeated or overlapping facts as independent support.
8. Produce `inner-lens.interpretation-report.v1` and follow [the shared report contract](../shared/references/report-contract.md). Every material finding must cite returned fact paths, canonical IDs, the selected method-card ID, and its temporal layer.
9. Keep recommendations reflective and conditional. Disclose input uncertainty, unavailable evidence, school boundaries, symbolic timing limits, and prohibited professional or guaranteed-outcome inferences.

Keep structure, strength balancing, climate adjustment, and bridging as separate unresolved positions. The default Zi Ping profile must not silently activate an opt-in lens; bridging has no executable pack and remains unavailable.

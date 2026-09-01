---
name: interpret-bazi
description: Interpret a canonical Inner Lens Bazi profile when a user requests a school-declared, evidence-traceable natal or timing reflection.
---

# Interpret BAZI

1. Confirm the reading contract, requested domains and time horizon, input integrity, assumptions, and missing details. Stop or mark unavailable when a missing input could change the canonical calculation.
2. Call `confirm_birth_details` with `system: "bazi"`, relay its complete summary, and wait for confirmation. Then call `generate_personal_profile` with the exact `confirmationToken`, resolved fields, and confirmed birth details.
3. Require the returned `system` to be `bazi` and `schemaVersion` to be exactly `omds.bazi-profile.v1`. Treat a mismatch as unavailable; do not repair or recalculate it.
4. Resolve method selection from the reading contract before loading cards. When no supported override is explicit, select `bazi.school.ziping-structure.v1`. When `bazi.school.strength-balancing.v1` or `bazi.school.climate-adjustment.v1` is explicit, select exactly that profile for this turn. Reject any other override as unavailable. Selection changes only the method pack, never returned calculation facts, and profiles never mix.
5. Read [the generated method pack](references/method-pack.md) before reasoning. Execute only the selected profile section. Apply its primary cards in declared order. Optional cards remain inactive unless the reading contract explicitly selects them; then append only those selected cards in declared optional order.
6. Use only fact paths and canonical IDs present in the returned result. Never import a source narrative, remembered meaning, or unstated fact.
7. For each executed card, retain supporting evidence, counter-evidence, conflicts, unavailable prerequisites, mapped output obligations, and limitations. Do not count repeated or overlapping facts as independent support.
8. Produce `inner-lens.interpretation-report.v1` and follow [the shared report contract](../../references/report-contract.md). Every material finding must cite returned fact paths, canonical IDs, the selected method-card ID, and its temporal layer.
9. Keep recommendations reflective and conditional. Disclose input uncertainty, unavailable evidence, school boundaries, symbolic timing limits, and prohibited professional or guaranteed-outcome inferences.

Keep structure, strength balancing, climate adjustment, and bridging as separate unresolved positions. The selected profile cannot silently activate another lens; bridging has no executable pack and remains unavailable.

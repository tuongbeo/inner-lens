---
name: interpret-ziwei
description: Interpret a canonical Inner Lens Ziwei profile when a user requests a Zhongzhou, whole-chart, evidence-traceable reflection.
---

# Interpret ZIWEI

Selected method school: `ziwei.school.zhongzhou.v1`.

1. **confirm** Call `confirm_birth_details` with `system: "ziwei"`, relay its complete summary, wait for confirmation, and bind the requested domains, target period, language, and selected school into the confirmed reading contract.
2. **calculate** Call `generate_personal_profile` with the exact `confirmationToken`, resolved fields, and confirmed birth details. Use only the exact nested `structuredContent.canonicalResult` from that calculator tool result in the current conversation. Never pass the whole enriched `structuredContent`, display data, or reconstructed data, and never use stale, other-conversation, or remembered facts. Require its `system` to be `ziwei` and its `schemaVersion` to be exactly `omds.ziwei-profile.v1`; on mismatch stop as unavailable rather than repairing or recalculating it.
3. **prepare_interpretation** Call `prepare_interpretation` with the confirmed `system`, that exact `canonicalResult`, and the same confirmed `readingContract`. Retain the returned `calculationDigest`, `reportScaffold`, complete ordered `methodPlan`, evidence index, temporal availability, and limitations without editing them.
4. **read_complete_method_pack** Read the complete packaged method pack [from its first heading through every `**End method card:**` marker](references/method-pack.md). Follow the prepared `methodPlan` order and statuses exactly: execute only `active` cards and preserve every `unavailable` or `disputed` card, prerequisite, obligation, and temporal layer as a limitation. Never use a partial reference or source narrative. Never use remembered traditional meanings.
5. **draft_report_v2** Outside the Worker, draft `inner-lens.interpretation-report.v2` from the returned `reportScaffold` and [the active shared report contract](../../references/report-contract.md), using only active claim rules and evidence from the prepared context. Preserve unavailable or disputed methods and layers as limitations. Draft a limitations-only report because all production methods are unavailable in the current manifest. Never fabricate a material claim, timeline, scenario, or recommendation to fill the schema.
6. **validate_interpretation_report** Call `validate_interpretation_report` with the exact current-conversation `canonicalResult`, the same `readingContract`, `preparedContextDigest` set to `calculationDigest`, the candidate `report`, and `attempt: 1`. If it returns `repair-once`, apply only its static errors to the same report once and call the validator exactly once with `attempt: 2`; the maximum is one repair. Never resend `attempt: 1`, never create `attempt: 3`, never replace the report with remembered prose, and never bypass the validator.
7. **render_widget** Stop after the validator result. The attached report widget renders automatically, using only a returned `validatedReport` or the attempt-two facts-only `fallback`. Never render an invalid draft or summarize claims absent from `validatedReport`. Never substitute a chart or export tool for this report widget.

Method school boundary: Use `ziwei.school.zhongzhou.v1` as the selected method school for this rendered package. The system default is `ziwei.school.zhongzhou.v1`. No alternate executable school is available. A profile selection changes the method pack only, never the returned calculation facts.

Read the global system and palace network before local symbols. Sanhe, Feixing, and Qintian Sihua are deferred and cannot be selected as executable packs.

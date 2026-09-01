# Task 6 report — runtime-validated Skill routing

## Scope

Atomically regenerated all four checked-in Skills through `scripts/generate-plugin-skills.ts` so the three system Skills now own the complete Plan 2 runtime interpretation flow and the synthesis Skill consumes only already validated same-conversation system reports.

This task changes Skill instructions, their generator, forward conformance fixtures, and plugin tests only. It does not change calculator behavior, the nested canonical-result contract, preparation or validation runtime code, the report widget, compatibility v3, method/temporal activation, plugin mapping, MCP endpoint, release version 0.2.1, deployment, or server guidance prose.

## RED

The pre-change focused baseline passed 4 files / 155 tests. New forward and package assertions then produced 30 intended failures because the generated system Skills still described the historical report-v1 flow, synthesis was manually owned and accepted legacy report-v1 inputs, and the generator did not own all four Skill directories atomically.

The RED cases required the exact seven-step system route, current-conversation nested canonical input, complete method-pack traversal, report v2, literal attempts 1 then 2 with one repair maximum, automatic validated/fallback widget terminals, and the preflight-approved same-conversation synthesis boundary.

## GREEN behavior

- Every system Skill follows one ordered route: confirm birth/casting inputs, calculate, extract only the current tool result's exact `structuredContent.canonicalResult`, call `prepare_interpretation`, read the complete packaged method pack in prepared-plan order, draft `inner-lens.interpretation-report.v2`, call `validate_interpretation_report` with attempt 1 and at most one repaired attempt 2, then allow the attached report widget to render only the authoritative `validatedReport` or attempt-2 `fallback`.
- The Skills reject whole enriched calculator outputs, display projections, reconstructed or remembered facts, and stale or other-conversation canonical results. They preserve the prepared digest, scaffold, evidence, temporal state, limitations, method order, and each method's active/unavailable/disputed status.
- Drafting is limited to active claim rules and their prepared evidence. The currently shipped all-unavailable method set therefore yields an explicit limitations-only candidate rather than fabricated material claims, timelines, scenarios, or recommendations.
- Literal attempt 1 may be repaired only from the validator's static errors and resubmitted once as attempt 2. The Skills never resend attempt 1, create attempt 3, bypass validation, or render the invalid candidate.
- The synthesis Skill accepts two or three distinct-system `validatedReport` envelopes already produced in the same current conversation. It rejects fallback, repair, unvalidated, remembered, and cross-conversation inputs; reports bounded source-linked agreements and differences only; and does not fabricate or validate a standalone cross-method report-v2 artifact.
- The generator now owns all four Skill entrypoints and the synthesis reference in one output map. `generate:skills` and `check:skills` therefore switch or reject drift across the complete package together while preserving exactly the existing four Skill directories and their reference topology.
- Report-v1 fixtures remain explicitly historical test/reference material only. No active Skill route asks for or validates report v1.

## Forward mutation coverage

The conformance gate rejects missing, reordered, and duplicated route steps; stale or cross-conversation data; whole enriched result forwarding; partial method packs; invented unavailable claims; repeated attempt 1; attempt 3; invalid-draft rendering; chart/export substitution; remembered meanings; validator bypass; unvalidated/fallback synthesis inputs; and fabricated cross-method v2 validation.

Generator freshness and package tests additionally reject manual synthesis drift while distinguishing generated-source drift from package-policy violations.

## Verification

```text
npm run generate:skills
npm run check:skills
```

Both generation commands passed with all four Skills generator-owned and fresh.

```text
npx vitest run test/plugin/skills.test.ts test/plugin/skills-forward.test.ts \
  test/plugin/synthesis-skill.test.ts test/plugin/package-check.test.ts
```

Output: 4 files passed, 177 tests passed.

```text
npx vitest run test/plugin
```

Output: 13 files passed, 313 tests passed.

```text
npm run check
```

Output: generated-artifact/Skill freshness, plugin package conformance, Worker and site builds, and contract typecheck passed; Worker coverage passed 93 files / 1,465 tests and site coverage passed 14 files / 152 tests.

```text
npm run build:worker
npm run typecheck:contracts
git diff --check
```

All passed.

## Release boundary

This is the atomic Skill routing switch only. The stateless Worker continues to validate literal attempts rather than remembering global repair history; the generated Skills own the one-repair orchestration rule. No production method or temporal source becomes available, no release version changes, and no deployment or selected-App acceptance is claimed.

Commit message: `feat: route Skills through runtime report validation`.

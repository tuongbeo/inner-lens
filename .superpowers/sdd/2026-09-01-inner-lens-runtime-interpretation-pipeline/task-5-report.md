# Task 5 report — authoritative report widget

## Scope

Implemented only Plan 2 Task 5 plus the two preflight-authorized contract changes that must ship atomically with it:

- Added the distinct `ui://widget/inner-lens-report.html` Skybridge resource and attached it only to `validate_interpretation_report`.
- Added `language: "vi" | "en"` to `FactsOnlyReportV1`, derived only from the freshly prepared `readingContract.language`.
- Promoted `reportWidget` to active renderer version 1 and advanced the compatibility source, schema, generator, and generated contract to v3.

The existing chart app source, chart URI/version/template ownership, calculation behavior, report-v2 schema, runtime validation semantics, attempt protocol, Skills, method activation, temporal activation, package/Worker/plugin release versions, network/persistence boundaries, and deployment state remain unchanged.

## RED

The first focused run failed for the intended missing behavior:

```text
npx vitest run test/report-app.test.ts test/plugin/widget-contract.test.ts \
  test/validate-interpretation-report-tool.test.ts test/mcp-tool-schema.test.ts \
  test/standards/compatibility-manifest.test.ts
```

Observed failures included missing `report-view-model.ts` and `report-app.ts`, no report resource/template, no facts-only language, and compatibility still pinned to v2 with `reportWidget` unavailable.

Two later RED/GREEN refinements proved that the renderer initially omitted visible limitation badges and rejected the valid current limitations-only report. Tests then required the complete reading-contract header and explicit unavailable states for empty structural/domain/timeline/scenario/action sections.

## GREEN behavior

- `createReportViewModel` accepts the typed validation-result union, copies only the selected validated report or facts-only fallback, returns a neutral repair state, and rejects both/neither/action-payload mismatches.
- The report shell renders only `render-validated` and `render-facts-only` payloads. `repair-once` exposes a bounded bilingual no-report status with no claim or fallback section.
- Validated reports render the complete structural header, structural and domain claims, timeline, all three scenarios, exactly three actions when present, limitations, claim IDs, and `<details>` audit disclosure for every evidence reference.
- The currently valid limitations-only report remains renderable: empty material/timeline/scenario/action sections are marked unavailable instead of gaining invented content.
- Facts-only results render header metadata, canonical fact groups, time-basis unavailability, and validation limitations. They expose no interpretation, scenario, timeline, recommendation, or action section.
- EN/VI labels use only `validatedReport.readingContract.language` or the new authoritative fallback language field. No language is inferred from prose or subject labels.
- Dynamic text uses DOM `textContent`; hostile image/script-like strings remain inert text. The widget has no network calls, external assets, storage, cookies, telemetry, evaluation, or dynamic imports, and its MCP CSP keeps both domain lists empty.
- The complete Ziwei fixture parses through `interpretationValidationResultSchema`, which invokes the sole report-v2 structural boundary. Its material blocks have complete claim/evidence references and explicitly state that the fixture is not evidence of production method activation.
- Compatibility v3 derives and pins `reportWidget.version` from `REPORT_WIDGET_RENDERER_VERSION = 1`; freshness and mutation tests reject stale/missing report renderer pins. The chart renderer source has no diff and remains separately pinned to version 1.

## Verification

Focused widget, fallback, MCP, compatibility, chart, and schema gate:

```text
npx vitest run test/report-app.test.ts test/plugin/widget-contract.test.ts \
  test/validate-interpretation-report-tool.test.ts test/mcp-tool-schema.test.ts \
  test/standards/compatibility-manifest.test.ts test/chart-app.test.ts \
  test/chart-widget.test.ts test/interpretation/runtime-contracts.test.ts \
  test/standards/schema-contracts.test.ts
```

Output before the final two report-only additions: 9 files passed, 106 tests passed. The final `test/report-app.test.ts` run passed all 12 tests.

```text
npm run typecheck:contracts
npm run build:worker
npm run check:compatibility
npm run check
```

Output: contract typecheck, Worker build, and compatibility freshness passed. Full conformance passed 93 Worker files / 1,345 tests and 14 site files / 152 tests; it also completed the site build, generated-artifact/Skill checks, and plugin package conformance.

```text
npx wrangler deploy --dry-run --outdir <temporary-directory>
git diff --check
```

Output: Wrangler bundled the configured Worker and 57 site assets successfully without deployment; diff check passed.

## Release boundary

This task does not claim that any production method card or temporal layer is available, does not switch the generated Skills, does not bump release version 0.2.1, and does not deploy or complete selected-App acceptance. Compatibility v3 records the new checked-in report renderer shape only.

Commit message: `feat: render validated interpretation reports`.

## Fix round 1 — authoritative browser boundary

Independent review found that the browser dispatcher treated the validation-result discriminant as sufficient and therefore could render mutated payloads that the authoritative runtime union rejects. RED tests reproduced all reported cases against the actual widget DOM: a hostile result schema version, attempt 99, errors on a valid result, an unexpected stale report candidate, duplicate material claim IDs, an unexpected nested report key, invalid target-period semantics, unresolved claim links, malformed fallback structure, and invalid globals following a previously rendered report. Additional RED assertions required the report schema version in both the pure view model and DOM, plus bounded wrapping for a schema-valid 100,000-character token.

The fix adds a deterministic generated browser validator derived from `interpretationValidationResultSchema` and the canonical report-v2 JSON Schema. The generator compiles a closed-world AJV standalone validator, checks the generated artifact for freshness in the conformance chain, and reuses the shared target-period validator for runtime-only semantics. Browser dispatch now accepts only the exact direct result or exact `structuredContent` wrapper, validates the complete selected result/report/fallback structure, enforces render-relevant reference and uniqueness invariants, clears the old DOM before every update, and renders only a bounded unavailable status for invalid input. The report schema version is visible in the header. Global min-width, max-width, and word-wrapping constraints cover every dynamic descendant without changing inert text rendering.

Fix-round verification passed 9 focused files / 119 tests, the 23-test report-app suite including every reviewer mutation, both conformance-gate metadata tests, contract typecheck, Worker build, and generated-browser-contract freshness. Full `npm run check` passed 93 Worker files / 1,356 tests and 14 site files / 152 tests. Wrangler dry-run read 57 assets and reported 2,958.14 KiB upload / 607.24 KiB gzip; compared with the pre-fix dry-run this generated authoritative boundary adds 152.66 KiB raw / 18.57 KiB gzip. `git diff --check` remained clean. Chart rendering, Skills, method/temporal activation, release version 0.2.1, deployment, network, persistence, external loading, evaluation, and dynamic imports remain unchanged.

## Fix round 2 — bundle-stable targets and payload semantics

Review found three browser-boundary gaps. First, serializing the compiled target predicate with `.toString()` was not bundle-safe: Wrangler/esbuild injected an undefined `__name` reference into the embedded function whenever a non-null target reached the widget. Second, the report postcheck did not yet cover all cross-field invariants derivable from the returned report alone. Third, the facts-only postcheck preserved only digest and uniqueness basics rather than the deterministic builder's tuple, ordering, namespace, layer, and limitation rules.

RED now exercises the actual bundled component, not only the TypeScript module. All three real server-validated targeted outputs—Bazi and Ziwei annual ranges plus a Liuyao casting moment—returned `Report unavailable` before the fix. The first expanded actual-DOM run observed 53 expected failures across target/system combinations and report/fallback mutations; a later focused RED added two failures for an empty facts-only group set.

The generator now emits a browser-safe target predicate from explicit target-precision pattern data shared with the runtime. No compiled function source is serialized, and the bundled HTML regression rejects any `__name` helper reference. Report postchecks now enforce the system/calculation tuple, system/target compatibility, requested-domain membership, unique material claims and global evidence IDs, canonical-ID validity/uniqueness/system namespace, stable method ownership per claim rule, consistent block references, server-equivalent duplicate occurrence groups, resolved rendered claim links, and timeline/evidence layer consistency. Facts-only postchecks enforce system/school and system/calculation tuples, nonempty ordered unique groups, system-compatible layers, ordered unique facts/evidence, canonical-ID constraints, digest equality, and the exact time-basis-dependent limitation set. Invalid `openai:set_globals` updates clear the previous report or facts before showing the bounded unavailable status.

These browser checks deliberately stop at invariants available in the returned payload. The server validator remains authoritative for resolution against the current canonical evidence index and provenance, method/claim ownership and production activation, and temporal availability in the freshly prepared context. The widget makes no independent capability or method-activation claim.

Final report-app coverage is 108 tests, including bundled target rendering, all three real server-built facts-only fallbacks, direct invalid payloads, and the same mutation families through `set_globals`. The focused widget/runtime/chart/compatibility matrix passed 9 files / 214 tests. Generated-contract freshness, contract typecheck, and Worker build passed. Full `npm run check` passed 93 Worker files / 1,441 tests and 14 site files / 152 tests. Wrangler dry-run read 57 assets and reported 2,962.58 KiB upload / 608.51 KiB gzip, adding 4.44 KiB raw / 1.27 KiB gzip over fix round 1. Chart rendering, report template ownership, compatibility v3, Skills, method/temporal activation, release version 0.2.1, and deployment remain unchanged.

## Fix round 3 — material blocks require evidence

Review isolated one remaining report-contained server invariant: report v2 structurally permits an `exploratory` material block with empty supporting and counter evidence when it carries a limitation, but the authoritative server rejects every uncited material block with `EVIDENCE_MATERIAL_BLOCK_UNCITED`. Two true bundled-DOM RED tests proved that this shape rendered both as initial output and after replacing a previously valid report through `openai:set_globals`.

The browser postcheck now requires at least one supporting or counter evidence reference for every structural-diagnosis and domain-analysis block, regardless of support level or limitations. No other server-only boundary changed. Both RED tests pass, the report suite passes 110 tests, and the focused matrix passes 9 files / 216 tests. Generated-contract freshness, contract typecheck, and Worker build pass. Full `npm run check` passes 93 Worker files / 1,443 tests and 14 site files / 152 tests. Wrangler dry-run reads 57 assets at 2,962.61 KiB upload / 608.52 KiB gzip. Chart/template/compatibility v3, Skills, activation, release version 0.2.1, and deployment remain unchanged.

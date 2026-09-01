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

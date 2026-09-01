# Plan 2 whole-review fix wave 1 report

## Scope

Addressed only whole-review findings 1 and 2 from `whole-fix-1-brief.md`:

- bind every report v2 to the freshly recomputed preparation context through a required `calculationDigest`;
- require exact membership of every limitation in the freshly rebuilt report scaffold while allowing additional schema-valid bounded limitations and nonsemantic reordering.

The report identifier remains `inner-lens.interpretation-report.v2`. Repository evidence shows this contract is still staged for the later integration release, whose plan owns the breaking release/package increment. Package, plugin, Worker, compatibility-manifest, and renderer versions remain unchanged.

## RED

The implementation followed vertical RED/GREEN slices at the agreed public seams:

1. The shared report-v2 schema rejected a report containing `calculationDigest` and accepted one without it: 10 expected failures in `test/plugin/report-v2-schema.test.ts`.
2. Preparation returned a scaffold with no digest: one expected failure in `test/interpretation/prepare-interpretation.test.ts`.
3. JSON Schema accepted a context whose scaffold digest differed from the context digest while Zod rejected it: one expected parity failure in `test/standards/schema-contracts.test.ts`.
4. A limitations-only report from Bazi context A validated against distinct Bazi context B when the caller supplied B's digest; a marker-bearing report digest also validated: two expected replay failures in `test/interpretation/runtime-report-validation.test.ts`.
5. Removing a prepared limitation validated successfully: one expected required-limitation failure. The expanded all-system matrix then exposed the empty-list case returning only a schema error instead of the static required-limitation error.
6. A validated report/result digest mismatch passed the strong result schema and rendered initially and after `openai:set_globals`: three expected browser-contract failures.
7. Generated system Skills did not state the exact report digest and prepared-limitation membership rules: three expected Skill-forward failures.
8. Compatibility checking accepted report-schema content drift when the v2 identifier stayed unchanged: one expected freshness failure.

## GREEN

- `InterpretationReportHeaderV2` and the report-v2 JSON Schema require `calculationDigest` without changing the v2 identifier.
- Preparation copies the freshly calculated digest into `reportScaffold.calculationDigest`. The context Zod contract and the strict JSON-Schema extension require scaffold/context digest equality.
- Runtime validation compares both the caller's `preparedContextDigest` and `report.calculationDigest` with the freshly recomputed context. Replay and marker-bearing mismatches return only static `REPORT_DIGEST_MISMATCH` errors.
- Required scaffold limitations use exact string membership. Missing one or all entries returns one static `REPORT_REQUIRED_LIMITATION_MISSING` error without echoing candidate text. Array order is ignored; an additional schema-valid bounded limitation remains accepted.
- The strong validation-result schema, view-model boundary, generated browser schema, and widget postcheck all require validated-report/result digest equality. The fixture and three-system E2E assert that equality.
- Generated system Skills and the shared report reference require copying the exact prepared digest and preserving every exact prepared limitation. Generator freshness owns all checked-in Skill bytes.
- The generated compatibility module now pins the report-v2 schema SHA-256, so content drift is stale even when the schema identifier remains v2.
- Actual MCP attempt 1 returns `repair-once` for a required-limitation failure; attempt 2 returns the authoritative facts-only fallback. Neither response echoes the replacement marker.

## Verification

Focused runtime/schema/widget/Skill/E2E matrix:

```text
8 files passed, 249 tests passed
```

Actual validator-tool suite:

```text
1 file passed, 17 tests passed
```

Full Worker suite:

```text
94 files passed, 1,487 tests passed
```

Complete `npm run check`:

```text
OMDS/runtime/compatibility/browser/Skill/plugin freshness passed
Worker and site builds passed
contract typecheck passed
interpretation-pipeline E2E: 5 tests passed
Worker: 94 files / 1,487 tests passed
site: 14 files / 152 tests passed
```

Additional three-system E2E:

```text
1 file passed, 5 tests passed
```

Wrangler 4.86.0 dry run:

```text
57 assets read
2,965.58 KiB upload / 608.94 KiB gzip
no bindings
dry-run exit successful
```

`git diff --check`, generated checks, plugin package conformance, Worker build, site build, and contract typecheck all exited 0.

## Scope audit

No Bazi school selection, Ziwei canonical parsing, conversation guidance prose, method card, temporal activation, chart widget, deployment, endpoint, App mapping, or release version changed. The sole MCP contract hash update records the intentional added scaffold digest in `prepare_interpretation` output.

## Commit

```text
fix: bind report v2 to prepared context
```

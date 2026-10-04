# Plan 2 final-review fix wave 5 report

Base: `414f05f`

Commit message: `fix: bind validators to prepared contexts`

## RED evidence

- The first focused run produced nine intended failures: the prepared-context digest module and field were absent, all three Bazi reading schools shared one undefined prepared identity, domain/target changes were not bound, the validator MCP schema rejected `temporalResult`, the direct forwarding seam was absent, and public E2E still advertised compatibility v3.
- The compatibility-focused RED run produced five intended failures: v3 remained current, no prepared-runtime contract hashes existed, and mutations to the interpretation-context schema plus both interpretation tool schemas were not detected.
- The first full conformance run exposed two fixture-composition failures because the new digest module was not yet in the Git index used by `git ls-files`, plus the two intentionally changed public tool contract hashes. Staging the owned new files and updating only the two changed pins closed those failures; the scoped rerun passed 2 files / 8 tests.

## Implemented contract

- Added a deterministic SHA-256 `preparedContextDigest`, normalized with recursively sorted object keys while preserving array order and rejecting non-JSON input.
- Kept `calculationDigest` exclusively as the canonical calculator-result identity and report-v2/fallback/result digest.
- Bound prepared identity to the calculation digest and schema, reading contract, selected school/version, evidence index, complete ordered method plan, temporal availability, and the full compatibility bundle. The digest field itself is excluded.
- Added required `preparedContextDigest` to the TypeScript, strict Zod, generated public MCP output, and checked-in JSON Schema contracts.
- Changed runtime validation to compare validator input only against `context.preparedContextDigest`; report and result digests remain bound to `context.calculationDigest`.
- Added optional closed-world `temporalResult` to the public validator input. The request is descriptor-snapshotted before the first await, passed unchanged to runtime validation, and the same snapshot is passed to attempt-two fallback preparation. Nested accessors remain rejected without invocation.
- Promoted the staged compatibility bundle atomically to `omds.compatibility-manifest.v4` / version 4. It pins five exact SHA-256 contracts: the interpretation-context schema and the input/output boundaries of both interpretation tools. Report v2, report widget v1, package/Plugin/Worker 0.2.1 remain unchanged.
- Regenerated all four Skills atomically. Each system Skill retains both returned digests, keeps `calculationDigest` in report v2, passes the returned `preparedContextDigest` exactly to validation, forwards optional exact `temporalResult`, and explicitly forbids substituting one digest for the other.
- Added the approved historical Plan 2 Task 6 amendment: standalone validated cross-method report v2 was intentionally deferred to Plan 5.

## Verification evidence

- Focused expanded matrix: 17 files / 455 tests passed.
- Digest/validator/Skills scoped matrix: 3 files / 101 tests passed.
- Composed-policy rerun after the full-gate findings: 2 files / 8 tests passed.
- Double-generation idempotence: both passes produced identical diff SHA-256 `c5b197db0a9a414d8abd9633fa3ceaf82c47b39aa7c9acc0916e44b1a3444836`.
- `npm run check`: 96 Worker files / 1,521 tests and 14 site files / 152 tests passed, including generation freshness, Plugin package conformance, Worker/site builds, contract typecheck, and the 6-test interpretation-pipeline E2E.
- Explicit `npm run test:e2e`: 1 file / 5 tests passed.
- Explicit `npm run test:interpretation-pipeline`: 1 file / 6 tests passed.
- Wrangler 4.86.0 dry-run: 57 assets; 2,968.92 KiB upload / 609.75 KiB gzip; temporary output moved to Trash.
- `git diff --check` passed before commit.

## Preserved boundaries

No method, claim, source, temporal parser/calculator/evidence layer, report-v2 shape, widget behavior/version, calculator/static table, server interpretation, corpus, model, persistence, vector database, statistical evaluation, service split, App mapping, endpoint, deployment, push, or selected-App claim was added.

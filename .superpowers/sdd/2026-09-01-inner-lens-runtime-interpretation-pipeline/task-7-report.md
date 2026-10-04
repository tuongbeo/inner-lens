# Task 7 report — runtime pipeline E2E and conformance

## Scope

Closed the Plan 2 repository gate with a real three-system MCP business-flow suite, a dedicated conformance command, narrow legacy-E2E canonical-projection assertions, and current architecture/ChatGPT connection documentation.

This task changes tests, package command composition, and documentation only. It does not change calculators, preparation/validation runtime behavior, widget implementation, generated Skills, compatibility artifacts, method or temporal activation, release version 0.2.1, MCP endpoint, plugin/App mapping, deployment, or selected-App state.

## RED

The new exact command-chain tests failed because `test:interpretation-pipeline` did not exist and `check:conformance` did not run it. The first pipeline run also exposed and corrected a test-side compatibility-schema literal before the behavioral suite reached green.

After composing the new command, the full gate found one expected pre-commit harness condition: the adversarial clean-repository fixture uses `git ls-files`, so the untracked new test was absent in its temporary repository and the child gate stopped at “No test files found.” Staging the new test made that fixture match the eventual commit; the unchanged adversarial harness then passed both tests and continued to prove its intended mutation failures.

## Public MCP proof

- The suite calls `tools/list`, `resources/list`, `resources/read`, and `tools/call` through the Worker MCP endpoint. It does not call preparation, validation, or report-render helpers directly.
- Exact metadata proves `validate_interpretation_report` is the sole owner of `ui://widget/inner-lens-report.html`; `prepare_interpretation` has no output template; and Bazi, Ziwei, randomized Liuyao, and supplied-line Liuyao calculation tools retain `ui://widget/inner-lens-chart.html`.
- The report resource is read through MCP and its returned Skybridge HTML is executed with each actual validation result. No synthetic widget fixture substitutes for production resource proof.
- Bazi and Ziwei relay the exact confirmation token and resolved longitude from `confirm_birth_details`. Liuyao supplies an explicitly confirmed question and preserves the six input lines in bottom-to-top order.
- Every calculation exposes a nested canonical projection. Preparation rejects the whole enriched result and accepts only `structuredContent.canonicalResult` from that exact response.
- All three preparations preserve unavailable production methods and the requested annual or casting-moment temporal layer. Their report-v2 scaffold contains limitations but no structural/domain claims, timeline, scenarios, or recommendations.
- Attempt 1 validates that exact limitations-only scaffold as `render-validated`, and the actual resource renders every material/action section unavailable with zero claim nodes.
- For every system, an invalid candidate returns `repair-once` without fallback or validated report on attempt 1, then `render-facts-only` without a validated report on attempt 2. The actual resource renders canonical facts and no claims, timeline, scenarios, or actions.
- A separate stale-digest journey proves authoritative digest recomputation and facts-only rendering. Candidate prose, a secret-shaped marker, method-workflow prose, Skill-instruction keys, generated method-pack fields, and server-reasoning fields do not appear in MCP call results.

## Command and legacy coverage

`test:interpretation-pipeline` runs exactly `vitest run test/e2e-interpretation-pipeline.test.ts`. `check:conformance` invokes it after build/contract checks and before the complete Worker/site suite. Both exact-chain meta tests enforce that order.

The existing `test:e2e` journey remains focused on calculation behavior but now asserts that Bazi, Ziwei, and Liuyao each expose a separate exact canonical projection without presentation/policy enrichment. The full pipeline is not duplicated there.

## Documentation truth

`docs/architecture.md` and `docs/connect-chatgpt.md` now describe registered prepare/validate tools, compatibility v3, the authoritative report widget, and the generated v2 Skill flow. They also state that all production method cards and system temporal schemas remain unavailable pending Plans 3–4, so current validation is limitations-only and invalid input falls back to calculated facts.

The production endpoint remains `https://inner.lens.io.vn/mcp`; the repository still has no registered App/connector mapping or `.app.json`. Local test success is explicitly separated from deployment, plugin/App installation, selected-App invocation, and ChatGPT acceptance.

## Verification

```text
npm ci
```

Passed; 822 packages installed. The package manager reported the existing audit summary of 16 vulnerabilities (3 low, 2 moderate, 11 high); no dependency or lockfile change was made.

```text
npx vitest run test/plugin/composed-gate-adversarial.test.ts
```

Output: 1 file passed, 2 tests passed.

```text
npm run check:conformance
```

Output: every generated-artifact/package/build/contract gate passed; Worker coverage passed 94 files / 1,472 tests and site coverage passed 14 files / 152 tests. The dedicated pipeline suite passed inside this chain before the full suite.

```text
npm run test:e2e
npm run test:interpretation-pipeline
npm run build:worker
npm run build:site
npm run typecheck:contracts
```

Output: legacy MCP E2E passed 1 file / 5 tests; runtime pipeline E2E passed 1 file / 5 tests; Worker/site builds and contract typecheck passed.

```text
npx wrangler deploy --dry-run --outdir <temporary-directory>
```

Wrangler 4.86.0 read 57 assets and bundled successfully at 2,962.61 KiB raw / 608.52 KiB gzip with no bindings; dry-run exited without deployment.

## Release boundary

The repository proves a stateless, one-Worker pipeline through local MCP transport and the actual published report resource. It does not add server-side LLM/OpenAI clients, a corpus/vector database/database/session state/network reasoning, literal attempt memory, method activation, temporal capability, versioning, deployment, App mapping, or selected-App evidence.

Commit message: `test: close runtime interpretation pipeline gate`.

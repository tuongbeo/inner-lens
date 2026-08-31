# Task 8 report — CI and release verification checklist

## Outcome

Task 8 is implemented on `codex/inner-lens-plan-implementation` from base `442551f78f5a713d20cbe49e2a0021713cd55d9b`.

The repository now has a package checker, composed `check:conformance`, read-only Node 20 CI, permanent carry-forward regressions, and documentation separating automated repository conformance from the external selected-App/new-chat gate. No deployment, App registration, or real ChatGPT invocation was performed or claimed.

## RED/GREEN evidence

### Package checker

Initial RED:

```bash
npm test -- test/plugin/package-check.test.ts
```

Vitest could not resolve `../../scripts/check-plugin-package.js` because the checker did not exist. A minimal exported `checkPluginPackage(rootDir)` returning an empty result made the starter test GREEN (1 test).

Behavioral RED then added controlled package-directory mutations. The minimal checker produced 8 expected failures for malformed/missing manifests, non-production MCP and credentials, extra/invalid Skills, broken links and generated drift, unregistered App surfaces, and OpenAI/vector/database runtime dependencies.

Behavioral GREEN:

```bash
npm test -- test/plugin/package-check.test.ts
```

Result: 1 file / 9 tests passed. The checker now validates JSON shapes and required fields, manifest references, one credential-free production HTTPS MCP URL, exactly four named Skills, frontmatter, all packaged local links, generated files, App IDs and references, secrets, and forbidden runtime dependencies. Its CLI prints all unique errors and exits nonzero.

A final fail-closed review added a mixed `.app.json` fixture with one valid ID and one App entry lacking an ID. It failed against the first implementation, then passed after the checker was tightened to require every packaged App entry to contain a valid registered ID.

### CI contract

RED:

```bash
npm test -- test/plugin/ci-conformance.test.ts
```

Both tests failed as expected: `check:plugin` was absent and `.github/workflows/conformance.yml` did not exist.

GREEN:

```bash
npm test -- test/plugin/ci-conformance.test.ts test/plugin/package-check.test.ts
```

Result: 2 files / 11 tests passed. Existing `check:skills` remains unchanged. `check:conformance` composes OMDS, Skills, package validation, build, and all tests. CI uses Node 20, `npm ci`, conformance, oracle sync `--check`, and `git diff --exit-code`, with only `contents: read` and no secrets.

### Carry-forward closures

The underlying branches already existed and were independently reviewed, so no production change was needed. Permanent tests now pin:

- malformed-percent-encoding Skill links;
- directory-target Skill links;
- JSON-RPC `2.0` and exact request ID on all successful Liuyao/Bazi/Ziwei helper calls;
- explicit `cast_liuyao` mixed-batch response and notification suppression.

Focused GREEN: `test/plugin/skills.test.ts` passed 26 tests; `test/plugin/mcp-conformance.test.ts` passed 9 tests.

## Files changed

- `.github/workflows/conformance.yml`
- `scripts/check-plugin-package.ts`
- `test/plugin/package-check.test.ts`
- `test/plugin/ci-conformance.test.ts`
- `test/plugin/skills.test.ts`
- `test/plugin/mcp-conformance.test.ts`
- `package.json`
- `docs/connect-chatgpt.md`
- `docs/private-beta-implementation-status.md`

`package-lock.json` did not change because no dependency was added or changed.

## Verification

Focused gate:

```bash
npm test -- test/plugin/manifest.test.ts test/plugin/ci-conformance.test.ts test/plugin/package-check.test.ts test/plugin/skills.test.ts test/plugin/mcp-conformance.test.ts
npm run build
npm run check:plugin
git diff --check
```

Result: 5 files / 51 tests passed; build, package conformance, and diff check passed.

Full Task 8 / Plan 4 automated gate:

```bash
npm ci
npm run generate:omds
npx tsx scripts/generate-plugin-skills.ts --write
npm run check:conformance
npx tsx scripts/sync-liuyao-oracles.ts --check
git diff --check
```

Result:

- clean install: 191 packages added, 192 audited, 0 vulnerabilities;
- OMDS and Skill generation/drift passed;
- package conformance and TypeScript build passed;
- 45 test files / 802 tests passed;
- Liuyao oracle sync `--check` passed;
- no generated or whitespace drift remained.

## Commits

- `1d65728` — `feat: validate Inner Lens plugin package`
- `f389349` — `ci: enforce Inner Lens plugin conformance`
- `51ff417` — `docs: align beta status with Task 8 gate`
- `557509c` — `docs: record Task 8 verification`
- `6997792` — `fix: require IDs for every packaged App`

The full gate was rerun after the final App-ID fix with the same 45-file / 802-test result. This report is committed separately after verification.

## Scope and residual risks

- The single stateless Worker is unchanged. No Worker/tool/calculator implementation, OpenAI API client, LLM call, vector/database client, storage, session, corpus, or microservice was added.
- `.app.json` and `apps` remain absent because no registered App or connector ID exists in scope.
- Deployment, edge controls, App registration, selected-App/new-chat Liuyao/Bazi/Ziwei invocations, report-v1 screenshots, and release-issue evidence remain external gates.
- `initialize`, `tools/list`, configuration, and local conformance do not prove the external release gate.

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

### Independent review fix round 1

Independent review at `a1b6864` found 4 Important and 1 Minor issues. The fix round began with 12 expected adversarial failures across the package and Skill suites:

- hidden fifth Skill plus secret-bearing non-Markdown content;
- token-shaped content in approved package metadata;
- `mariadb`, `@lancedb/lancedb`, and an unknown peer runtime client;
- missing approved runtime dependencies and malformed `devDependencies`;
- escaping `.mcp.json` symlink;
- MCP query/header credentials and extra fields;
- regex-shaped fabricated App registration;
- missing and escaping reference-style links;
- raw secret-shaped inline-link target echo through the API and real CLI.

GREEN implementation:

- bounds the release surface to the exact current directories and files, including dot-prefixed entries;
- rejects every unapproved directory, regular file, special entry, and symlink with ordinal/category diagnostics;
- requires regular, non-symlink, root-confined manifests and package metadata;
- scans every approved package file, including `package.json` and `package-lock.json`, for credential fields and token-shaped values;
- permits exactly `@modelcontextprotocol/sdk`, `iztro`, `lunar-typescript`, and `zod` across runtime dependency fields while structurally validating build-only `devDependencies`;
- requires the exact one-server `.mcp.json` object and exact `https://inner.lens.io.vn/mcp` URL;
- rejects `apps` and `.app.json` entirely until separately reviewed registration exists;
- explicitly rejects reference-style Markdown links and fingerprints inline targets rather than echoing them;
- corrects the stale Bazi/Ziwei transport-success TODO.

Focused GREEN after the fix: 4 files / 50 tests passed, plus TypeScript build and the real package CLI. The Node 20 focused gate later passed 5 files / 59 tests.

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
- `package-lock.json`
- `docs/connect-chatgpt.md`
- `docs/private-beta-implementation-status.md`

Fix round 2 also updates `scripts/generate-plugin-skills.ts` so CommonMark autolinks are part of the local-link release boundary.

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
- `a1b6864` — `docs: finalize Task 8 evidence`
- `04da821` — `fix: fail closed on plugin package surfaces`
- `989c6c7` — `docs: correct personal profile test status`
- `28188bc` — `fix: close plugin package bypasses`
- `300bd78` — `fix: pin Node 20 compatible Wrangler`
- `981a4bf` — `test: preserve API key separator coverage`
- `b26ed7c` — `fix: reject textual credential declarations`
- `924f697` — `fix: recognize quoted credential declarations`

The initial full gate was rerun after the App-ID fix with 45 files / 802 tests. Fix round 1 increased the final suite to 45 files / 810 tests. This report is committed separately after verification.

## Fix round 1 verification

Official clean-tree gate:

```bash
npm ci
npm run generate:omds
npx tsx scripts/generate-plugin-skills.ts --write
npm run check:conformance
npx tsx scripts/sync-liuyao-oracles.ts --check
git diff --check
git diff --exit-code
```

Result: PASS; 191 packages installed, 0 vulnerabilities, 45 files / 810 tests passed, and package/build/generator/oracle/diff checks were clean.

Node 20 focused gate:

```bash
npx --yes node@20 --version
npx --yes node@20 ./node_modules/vitest/vitest.mjs run test/plugin/manifest.test.ts test/plugin/ci-conformance.test.ts test/plugin/package-check.test.ts test/plugin/skills.test.ts test/plugin/mcp-conformance.test.ts
npx --yes node@20 --import tsx scripts/check-plugin-package.ts
```

Result: PASS on Node `v20.20.2`; 5 files / 59 tests and the checker CLI passed.

Committed adversarial clean-clone gate:

```bash
git clone <reviewed-worktree> <temporary-clone>
# Commit skills/.unreviewed/SKILL.md and token-bearing skills/.unreviewed/release.env.
npm ci
npm run check:conformance
```

Result: expected FAIL at `check:plugin`. It reported the hidden directory, two unapproved regular files, and the fifth Skill inventory using safe ordinal/category diagnostics; the token marker was not printed. The committed clone had no diff before or after the run and was moved to Trash afterward.

## Fix round 2 verification

### RED

The round began by adding isolated regressions before implementation:

```bash
npm test -- test/plugin/package-check.test.ts test/plugin/ci-conformance.test.ts test/plugin/skills.test.ts
```

Result: expected RED, 12 failed / 64 total tests. The failing branches were the Wrangler pin, hidden-file and hidden-directory categories, npm-alias and local-file substitutions, package-lock root/resolution provenance, camelCase and separator-normalized credentials, and URI/mailto/email CommonMark autolinks. The isolated Skill fixture test was already GREEN and did not write tracked/root Skill files. A separate preservation regression then demonstrated that `X-API-Key` was not yet recognized after canonicalization (1 focused expected failure).

### GREEN implementation

- `wrangler` is exact-pinned to `4.86.0`. Official npm package metadata declares `engines.node: >=20.3.0`; sampled `4.87.0` and later declare Node 22. Wrangler's peer requires `@cloudflare/workers-types ^4.20260426.1`, so that dev-only type package is exact-pinned to `4.20260426.1` as well.
- Runtime dependency policy now requires the exact reviewed pairs `@modelcontextprotocol/sdk: ^1.0.0`, `iztro: 2.5.8`, `lunar-typescript: 1.8.6`, and `zod: ^3.24.0`. It also validates the lockfile root map and exact direct npm-registry tarball resolutions plus SHA-512 integrity, rejecting aliases, file/link/workspace/git/http substitutions without echoing their values.
- Credential keys are canonicalized across camelCase and separators and compared against a narrow reviewed set. Plain-valued `accessToken`, `privateKey`, `clientSecret`, API-key spellings, and `X-API-Key` reject; ordinary metadata such as `tokenBudgetDescription` remains allowed.
- URI, mailto, and email CommonMark autolinks reject with source plus ordinal/category only. Inline and autolink targets remain absent from API and CLI diagnostics.
- Package-surface tests independently cover exact-four inventory, an extra regular file, a hidden dot file, a hidden directory, a nested symlink, a symlinked `skills` root, a required-manifest symlink, and a FIFO special entry on supported platforms. Each test asserts its own error category.
- The generator CLI drift regression copies the complete `skills`, `references`, and `standards/schemas` fixture to a temporary directory, mutates only that fixture, confirms `--check` is read-only, and confirms the tracked root byte is unchanged.

Focused GREEN after implementation:

```bash
npm test -- test/plugin/package-check.test.ts test/plugin/ci-conformance.test.ts test/plugin/skills.test.ts test/liuyao/runtime-boundary.test.ts
npm run check:plugin
npm run build
git diff --check
```

Result: 4 files / 94 tests passed before the final `X-API-Key` preservation case; the final package suite passed 33 tests. Wrangler `4.86.0` completed the real dry-run Worker bundle test.

### Official normal-host and genuine Node 20 gates

The identical official sequence passed on the normal host and with a real Node 20 runtime first on `PATH`:

```bash
npm ci
npm run check:conformance
npx tsx scripts/sync-liuyao-oracles.ts --check
git diff --exit-code
```

For the Node 20 run, both `node -p process.version` and `npm exec -- node -p process.version` reported `v20.19.5`; `process.execPath` pointed at the isolated Node 20 binary. Thus npm, Vitest, TypeScript, TSX, and Wrangler subprocesses inherited Node 20 rather than only being launched by a Node 20 parent. Both complete runs passed 45 test files; the pre-final preservation run passed 829 tests, and the final post-change rerun passed 830 tests. Package CLI, build, generated OMDS/Skill drift, oracle sync, Wrangler dry run, and repository diff were clean.

### Committed clean-clone bypass attempt

A clean clone at `300bd78` committed adversarial changes as temporary clone commit `b82aad261f070e937fc676681d522db20a64adc8`: an approved name using `npm:mariadb`, another using a local `file:` source, plain `accessToken` and `privateKey` fields, and a mailto autolink. `npm run check:plugin` exited 1 and reported only safe dependency ordinals/categories, the autolink ordinal, and the credential-file category. None of the dependency source strings, field values, or autolink target appeared in output. The adversarial commit and files remained outside the project branch.

### Dependency advisory note

`npm audit --omit=dev` reports zero production vulnerabilities. The exact Node 20-compatible Wrangler development tree currently reports six npm advisories (one low, five high) in Wrangler/Miniflare tooling transitive packages. Newer sampled Wrangler releases move to Node 22, so resolving those dev-only advisories is a future CI-runtime upgrade decision rather than broadening this Task 8 fix.

## Fix round 3 verification

### RED

```bash
npm test -- test/plugin/package-check.test.ts
```

Result: expected RED, 9 failed / 43 total tests. Six failures reproduced plain, non-token-shaped credential declarations in the manual synthesis Skill frontmatter, its separately reviewed synthesis reference, generated Bazi and Liuyao surfaces, a generated Ziwei reference, and the shared report reference. Three failures reproduced empty, malformed-base64, and decoded-wrong-length `sha512-` lock integrity values. The hardened FIFO test exercised `mkfifo` successfully on macOS and reached the special-entry branch.

### GREEN implementation

- Every approved textual package file is now scanned line by line for declaration/assignment syntax only. The narrow key predicate canonicalizes camelCase and separators and recognizes the reviewed credential forms, including `accessToken`, `access_token`, `privateKey`, `clientSecret`, `X-API-Key`, and `OPENAI_API_KEY`. Diagnostics include only file and declaration ordinal; neither keys' values nor injected lines are echoed.
- Ordinary Markdown metadata such as `tokenBudgetDescription:` and prose discussing an access-token budget remain accepted. The checker does not infer secret semantics from general prose.
- Direct runtime lock entries now require an exact `sha512-` SRI whose digest has canonical standard base64 spelling and decodes to exactly 64 bytes. Empty, malformed, and wrong-length digests reject; the current lock passes.
- The FIFO regression skips only on Windows. On supported Unix hosts, `mkfifo` must return status zero before the special-entry assertion, so setup failure cannot satisfy the test.

Focused GREEN:

```bash
npm test -- test/plugin/package-check.test.ts test/plugin/ci-conformance.test.ts test/plugin/skills.test.ts test/liuyao/runtime-boundary.test.ts
npm run check:plugin
npm run build
git diff --check
```

Result: 4 files / 105 tests passed. All six textual-declaration mutations rejected through both the exported checker API and the real CLI without marker disclosure. Wrangler's real dry-run runtime-boundary test passed.

Normal-host and genuine Node 20 official gates:

```bash
npm ci
npm run check:conformance
npx tsx scripts/sync-liuyao-oracles.ts --check
git diff --exit-code
```

Result: PASS twice; 45 files / 840 tests on the normal host and on genuine Node `v20.19.5`. For the Node 20 run, both the shell and `npm exec` reported `v20.19.5`, with `process.execPath` inside the isolated Node 20 runtime. Package CLI, build, OMDS/Skill drift, Wrangler dry run, oracle sync, and repository diff all passed.

## Fix round 4 verification

### RED

```bash
npm test -- test/plugin/package-check.test.ts
```

Result: expected RED, 8 failed / 52 total tests. The failures reproduced double- and single-quoted YAML keys, nested/list/inline YAML map keys, `export` and `env` assignments, and whitespace-separated export syntax in the approved manual synthesis Skill. The newly added missing-padding SRI mutation was already GREEN against the round-3 canonical decoder, permanently closing that coverage gap.

### GREEN implementation

- The line-oriented declaration grammar accepts bare, single-quoted, or double-quoted map keys after optional Markdown list/quote markers, while reusing the same narrow canonical credential-key predicate.
- Shell-style assignments accept optional `export` or `env` prefixes and whitespace around the assignment operator.
- Explicit inline YAML maps are scanned only after `{` or `,`; arbitrary prose remains outside the grammar. Nested and list mappings remain line-oriented declarations.
- API and real CLI regressions cover the exact `"accessToken": plain` and `export OPENAI_API_KEY=plain` review cases plus adjacent quoted, nested, list, inline, `env`, and whitespace variants. Diagnostics contain neither the declaration nor its injected value.
- Quoted and exported `tokenBudgetDescription` metadata and ordinary access-token prose remain accepted.
- A valid 64-byte base64 digest with its required `==` padding removed now has a permanent rejection test alongside the empty, malformed, and wrong-length SRI cases.

Focused GREEN:

```bash
npm test -- test/plugin/package-check.test.ts test/plugin/ci-conformance.test.ts test/plugin/skills.test.ts test/liuyao/runtime-boundary.test.ts
npm run check:plugin
npm run build
git diff --check
```

Result: 4 files / 114 tests passed, including the real Wrangler dry-run boundary. The current package CLI and TypeScript build passed.

Normal-host and genuine Node 20 official gates:

```bash
npm ci
npm run check:conformance
npx tsx scripts/sync-liuyao-oracles.ts --check
git diff --exit-code
```

Result: PASS twice; 45 files / 849 tests on the normal host and on genuine Node `v20.19.5`. The Node 20 shell and npm subprocess both reported `v20.19.5` from the isolated runtime. Package CLI, build, Wrangler dry run, OMDS/Skill drift, oracle sync, and repository diff passed.

## Scope and residual risks

- The single stateless Worker is unchanged. No Worker/tool/calculator implementation, OpenAI API client, LLM call, vector/database client, storage, session, corpus, or microservice was added.
- `.app.json` and `apps` remain absent because no registered App or connector ID exists in scope.
- Deployment, edge controls, App registration, selected-App/new-chat Liuyao/Bazi/Ziwei invocations, report-v1 screenshots, and release-issue evidence remain external gates.
- `initialize`, `tools/list`, configuration, and local conformance do not prove the external release gate.

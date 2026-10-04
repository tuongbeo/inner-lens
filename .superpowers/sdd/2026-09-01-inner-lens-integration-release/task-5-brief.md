### Task 5: Add the deterministic full-release conformance matrix

**Files:**
- Create: `conformance/release/full-release-matrix.json`
- Create: `conformance/release/adversarial-cases.json`
- Create: `test/conformance/full-release-matrix.test.ts`
- Create: `test/conformance/full-release-adversarial.test.ts`
- Create: `scripts/smoke-production-mcp.ts`
- Create: `test/release/production-smoke-script.test.ts`
- Modify: `package.json`
- Modify: `wrangler.jsonc`
- Modify: `.github/workflows/conformance.yml`

**Interfaces:**
- Consumes: all canonical calculators, temporal profiles, oracle fixtures, preparer, validator, widget, plugin package.
- Produces: `npm run check:full-release` and a bounded deterministic release matrix.

- [ ] **Step 1: Write a failing matrix-coverage test**

```ts
it.each(["liuyao", "bazi", "ziwei"] as const)("covers %s success and fail-closed paths", (system) => {
  const cases = releaseMatrix.cases.filter((entry) => entry.system === system);
  expect(cases.some(({ expectedMode }) => expectedMode === "validated-report")).toBe(true);
  expect(cases.some(({ expectedMode }) => expectedMode === "facts-only")).toBe(true);
  expect(cases.every(({ fixtureDigest }) => /^sha256:[0-9a-f]{64}$/.test(fixtureDigest))).toBe(true);
});

it("defines the complete privacy-safe production smoke sequence", async () => {
  expect((await plannedProductionSmoke()).map(({ operation }) => operation)).toEqual([
    "health",
    "initialize",
    "tools/list",
    "resources/list",
    "calculator-smoke",
    "prepare-smoke",
    "invalid-report-smoke",
  ]);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/conformance/full-release-matrix.test.ts test/conformance/full-release-adversarial.test.ts test/release/production-smoke-script.test.ts`

Expected: FAIL because the matrix and release command do not exist.

- [ ] **Step 3: Build the small deterministic matrix**

Include each system's natal success, supported temporal success, invalid canonical evidence path, wrong claim-rule owner, missing countercheck, mixed school, unsupported target, first invalid/repair request, second invalid/facts-only, English rendering, and Vietnamese rendering. Include one cross-method overlap and one divergence case. Use fixed inputs and content digests; do not add sampled outputs, model scoring, semantic similarity, or statistical evaluation.

Implement `smoke-production-mcp.ts` against an explicit endpoint argument. It uses synthetic published fixtures, verifies health, MCP initialization, exact tools/resources, one calculator per system, preparation, and deterministic invalid-report rejection. It redacts request bodies, emits only schema/release/status metadata, and never logs birth names or candidate prose. Add `smoke:production` to `package.json`; the command defaults to `https://inner.lens.io.vn/mcp` but accepts an explicit preview endpoint.

- [ ] **Step 4: Wire the CI command**

Add `check:full-release` to run OMDS/Skill/plugin generation checks, oracle checks, contract typecheck, targeted conformance, the smoke-script contract test, unit/integration tests, build, widget tests, and `git diff --exit-code`. CI must upload no birth data or candidate prose and must fail on any unavailable required capability. Pin release metadata in `wrangler.jsonc` without adding secrets.

- [ ] **Step 5: Run locally**

Run: `npm ci && npm run check:full-release && git diff --check`

Expected: PASS and a clean generated-artifact diff.

- [ ] **Step 6: Commit**

```bash
git add conformance/release test/conformance/full-release-matrix.test.ts test/conformance/full-release-adversarial.test.ts scripts/smoke-production-mcp.ts test/release/production-smoke-script.test.ts package.json package-lock.json wrangler.jsonc .github/workflows/conformance.yml
git commit -m "test: add full release conformance gate"
```

---


# Inner Lens Integration and Production Release Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Integrate the reviewed Liuyao, Bazi, and Ziwei capabilities into one compatibility-pinned Inner Lens release, preserve the complete four-Skill plugin, deploy the stateless Worker, and prove real selected-App ChatGPT invocation for all three systems.

**Architecture:** One Cloudflare Worker exposes deterministic calculation, preparation, validation, and rendering tools. A compatibility manifest pins independently versioned standards, claim rules, Skills, schemas, oracle fixtures, and widget assets. ChatGPT supplies reasoning through the matching substantive Skill; only validator-approved report v2 reaches the authoritative widget, otherwise the product renders deterministic facts-only output.

**Tech Stack:** TypeScript 5.7, MCP SDK, Cloudflare Workers/Wrangler 4.86, Vitest 4.1, Playwright 1.62, JSDOM, AJV 8.17, Zod 3.24, Codex plugin manifest, ChatGPT App connection.

**Spec:** `docs/superpowers/specs/2026-09-01-inner-lens-full-upgrade-design.md`

## Global Constraints

- Complete Plans 1–4 and their required real reviews/oracles before starting release integration.
- Keep one stateless Worker with internal modules; do not split microservices.
- Preserve all four existing Skills under `skills/`; update them only through the approved generator and never replace their identities.
- Preserve production MCP endpoint `https://inner.lens.io.vn/mcp`.
- Bind the personal plugin to `plugin_asdk_app_6a8cf17622b081919d6a8b27deed4004` through `.app.json` and add `"apps": "./.app.json"` to `.codex-plugin/plugin.json`.
- A release is incomplete until a new ChatGPT conversation with the Inner Lens App selected invokes a real tool and receives a real result for Liuyao, Bazi, and Ziwei.
- Health, `initialize`, `tools/list`, local tests, deployment success, or App review status alone are not release proof.
- No interpretation corpus, vector database, statistical evaluation corpus, server-side LLM, persistence, hidden current-time target, or generated professional advice.
- Do not deploy while any required claim rule, oracle, compatibility entry, report schema, or generated artifact is stale or unavailable.

## Dependencies

- Consumes all outputs and green gates from Plans 1–4.
- This is the first `full-interpretation` release plan; Plans 1–4 may be merged behind unavailable flags but must not be advertised as the full upgrade before this plan passes. The `0.3.0` Foundation Private Beta (`foundation-private-beta` channel) is a rollback-compatible predecessor, not proof that any method or temporal capability is active.
- Produces the release tag, Cloudflare deployment, personal marketplace package, selected-App transcripts, and rollback record.

---

### Task 1: Compose the three-system release contract

**Files:**
- Create: `src/release/release-bundle.ts`
- Create: `src/release/verify-release-bundle.ts`
- Create: `test/release/release-bundle.test.ts`
- Modify: `package.json`
- Modify: `package-lock.json`
- Modify: `.codex-plugin/plugin.json`
- Modify: `compatibility/inner-lens-compatibility.yaml`
- Modify: `src/standards/generated/compatibility-manifest.ts`
- Modify: `scripts/generate-omds.ts`

**Interfaces:**
- Consumes: report v2, interpretation-context v1, Liuyao/Bazi/Ziwei canonical and temporal schema versions, active claim-rule revisions, oracle fixture digests, four Skill digests, widget digest.
- Produces: `InnerLensReleaseBundleV1`, `loadReleaseBundle()`, `verifyReleaseBundle(bundle): ReleaseBundleVerification`.

- [ ] **Step 1: Write failing completeness tests**

```ts
it.each(["liuyao", "bazi", "ziwei"] as const)("pins the complete %s capability", (system) => {
  const capability = releaseBundle.systems[system];
  expect(capability.status).toBe("active");
  expect(capability.oracleFixtureDigest).toMatch(/^sha256:[0-9a-f]{64}$/);
  expect(capability.activeClaimRuleIds.length).toBeGreaterThan(0);
  expect(capability.skillDigest).toMatch(/^sha256:[0-9a-f]{64}$/);
});

it("rejects independently valid but incompatible artifacts", () => {
  const result = verifyReleaseBundle(bundleWithOldReportSchema());
  expect(result.errors).toContainEqual(expect.objectContaining({ code: "BUNDLE_SCHEMA_MISMATCH" }));
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/release/release-bundle.test.ts`

Expected: FAIL because no full release bundle exists.

- [ ] **Step 3: Implement an exact compatibility record**

```ts
export interface InnerLensReleaseBundleV1 {
  schemaVersion: "inner-lens.release-bundle.v1";
  releaseVersion: string;
  omdsVersion: string;
  interpretationContextVersion: "omds.interpretation-context.v1";
  reportVersion: "inner-lens.interpretation-report.v2";
  runtimeManifestDigest: string;
  widgetDigest: string;
  systems: Record<"liuyao" | "bazi" | "ziwei", SystemReleaseCapabilityV1>;
  skills: Record<"synthesize-metaphysics" | "interpret-liuyao" | "interpret-bazi" | "interpret-ziwei", SkillReleaseEntryV1>;
}
```

Derive the actual next semantic version from the repository's current released tag; because report v2 and the runtime workflow are breaking contracts, apply the appropriate major increment. Set that same version in `package.json`, `package-lock.json`, `.codex-plugin/plugin.json`, and the compatibility manifest before computing the bundle. The generator computes digests from canonical serialized content and rejects missing systems, inactive required profiles, unsupported temporal layers, missing owner-attested authority or normalization-safety-review records, stale oracle digests, stale Skill output, or report-v1 runtime wiring.

- [ ] **Step 4: Regenerate twice and prove idempotence**

Run: `npm run generate:omds && shasum -a 256 src/standards/generated/compatibility-manifest.ts > /tmp/inner-lens-generation.sha256 && npm run generate:omds && shasum -a 256 src/standards/generated/compatibility-manifest.ts | cmp - /tmp/inner-lens-generation.sha256`

Expected: the second generation makes no additional change; bundle verification passes.

- [ ] **Step 5: Run tests**

Run: `npx vitest run test/release/release-bundle.test.ts test/standards/compatibility-manifest.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/release package.json package-lock.json .codex-plugin/plugin.json compatibility/inner-lens-compatibility.yaml src/standards/generated/compatibility-manifest.ts scripts/generate-omds.ts test/release/release-bundle.test.ts
git commit -m "feat: compose full interpretation release bundle"
```

---

### Task 2: Enforce validated-only cross-method synthesis

**Files:**
- Create: `src/interpretation/runtime/cross-method-report.ts`
- Create: `test/interpretation/cross-method-report.test.ts`
- Modify: `src/tools/cross-method-overlap.ts`
- Modify: `skills/synthesize-metaphysics/SKILL.md`
- Modify: `skills/synthesize-metaphysics/references/synthesis-contract.md`
- Modify: `test/plugin/synthesis-skill.test.ts`

**Interfaces:**
- Consumes: two or three `InterpretationReportV2` values already accepted by `validate_interpretation_report` under one release bundle.
- Produces: `buildCrossMethodEvidenceView(input): CrossMethodEvidenceViewV1`; does not produce a new divination conclusion.

- [ ] **Step 1: Write failing synthesis tests**

```ts
it("accepts only reports validated under the same release bundle", () => {
  expect(() => buildCrossMethodEvidenceView(mixedBundleReports())).toThrow(/release bundle/i);
});

it("labels overlap and divergence without converting them into proof", () => {
  const view = buildCrossMethodEvidenceView(validatedThreeSystemReports());
  expect(view.sections.map(({ kind }) => kind)).toEqual(expect.arrayContaining(["overlap", "divergence", "limitation"]));
  expect(JSON.stringify(view)).not.toMatch(/therefore.*will|chắc chắn|định mệnh/i);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/interpretation/cross-method-report.test.ts test/plugin/synthesis-skill.test.ts`

Expected: FAIL because legacy synthesis is not report-v2 bound.

- [ ] **Step 3: Implement evidence-only synthesis**

Match blocks by explicit user domain and validated claim-rule metadata. Preserve each system's school, target, evidence, counter-evidence, confidence qualifier, and limitations. Label agreement as `overlap` and disagreement as `divergence`; never raise confidence because multiple traditional systems use similar words.

- [ ] **Step 4: Regenerate the router Skill**

The router requires separate canonical calculation and validation for each selected system before synthesis. It must never cite raw model prose, an invalid report, or a report from a different release bundle. Keep all four Skill directories intact.

- [ ] **Step 5: Run tests**

Run: `npm run generate:skills && npx vitest run test/interpretation/cross-method-report.test.ts test/plugin/synthesis-skill.test.ts test/cross-method-overlap.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/interpretation/runtime/cross-method-report.ts src/tools/cross-method-overlap.ts skills/synthesize-metaphysics test/interpretation/cross-method-report.test.ts test/plugin/synthesis-skill.test.ts
git commit -m "feat: bind cross-method synthesis to validated reports"
```

---

### Task 3: Finish the authoritative bilingual report widget

**Files:**
- Modify: `src/presentation/report-app.ts`
- Create: `src/presentation/report-i18n.ts`
- Create: `test/presentation/report-app.test.ts`
- Create: `e2e/report-widget.spec.ts`
- Create: `e2e/report-widget.visual.spec.ts`
- Modify: `src/presentation/chart-app.ts`
- Modify: `test/plugin/widget-contract.test.ts`
- Modify: `playwright.config.ts`

**Interfaces:**
- Consumes: `ValidatedInterpretationOutputV1` containing either `validatedReport` or `fallback`.
- Produces: `renderInterpretationReport(output, locale): string` and the MCP resource `ui://widget/inner-lens-report.html`.

- [ ] **Step 1: Write failing semantic and safety tests**

```ts
it.each(["vi", "en"] as const)("renders a complete accessible %s report", (locale) => {
  const document = renderDocument(validatedOutputFixture(), locale);
  expect(document.querySelector("main")).not.toBeNull();
  expect(document.querySelectorAll("[data-evidence-ref]").length).toBeGreaterThan(0);
  expect(document.querySelectorAll("button").length).toBeGreaterThan(0);
  expect(document.body.textContent).not.toContain("undefined");
});

it("never renders invalid candidate prose in fallback mode", () => {
  const html = renderInterpretationReport(invalidAttemptTwoFixture(), "vi");
  expect(html).not.toContain(invalidAttemptTwoFixture().candidateMarker);
  expect(html).toContain("Chỉ hiển thị dữ kiện đã xác minh");
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/presentation/report-app.test.ts test/plugin/widget-contract.test.ts`

Expected: FAIL until the shared renderer exists.

- [ ] **Step 3: Implement validated and facts-only views**

Use one visual hierarchy for identity/target, findings, supporting evidence, counter-evidence, limitations, action prompts, and provenance. Translate UI chrome only; preserve canonical IDs, source locators, and user-supplied names exactly. Show the validation status and calculation digest. Never interpolate raw candidate JSON into HTML.

- [ ] **Step 4: Add accessibility, responsive, and visual tests**

Test keyboard traversal, focus visibility, semantic headings, expandable evidence, 320/768/1280 px widths, long Vietnamese text, English parity, reduced motion, light/dark contrast, facts-only state, and each system's report. Store deterministic screenshots in `e2e/__screenshots__/report-widget/`.

- [ ] **Step 5: Run presentation gates**

Run: `npx vitest run test/presentation/report-app.test.ts test/plugin/widget-contract.test.ts && npx playwright test e2e/report-widget.spec.ts e2e/report-widget.visual.spec.ts`

Expected: PASS with reviewed visual diffs.

- [ ] **Step 6: Commit**

```bash
git add src/presentation/report-app.ts src/presentation/report-i18n.ts src/presentation/chart-app.ts test/presentation/report-app.test.ts test/plugin/widget-contract.test.ts e2e/report-widget.spec.ts e2e/report-widget.visual.spec.ts e2e/__screenshots__/report-widget playwright.config.ts
git commit -m "feat: render authoritative interpretation reports"
```

---

### Task 4: Package the complete personal plugin and App mapping

**Files:**
- Create: `.app.json`
- Modify: `.codex-plugin/plugin.json`
- Modify: `.mcp.json`
- Modify: `scripts/check-plugin-package.ts`
- Modify: `test/plugin/manifest.test.ts`
- Modify: `test/plugin/package-check.test.ts`
- Modify: `README.md`
- Modify: `docs/connect-chatgpt.md`

**Interfaces:**
- Consumes: four generated Skills, production MCP URL, App connection ID, release bundle.
- Produces: an installable personal plugin rooted at the repository.

- [ ] **Step 1: Write failing package assertions**

```ts
it("maps the existing Inner Lens App connection", () => {
  expect(appManifest).toEqual({
    apps: {
      "inner-lens": {
        id: "plugin_asdk_app_6a8cf17622b081919d6a8b27deed4004",
        category: "Lifestyle",
        required: true,
      },
    },
  });
  expect(pluginManifest.apps).toBe("./.app.json");
});

it("preserves production MCP and exactly four Skill identities", () => {
  expect(mcpManifest.mcpServers["inner-lens"].url).toBe("https://inner.lens.io.vn/mcp");
  expect(discoverSkillIds()).toEqual([
    "interpret-bazi",
    "interpret-liuyao",
    "interpret-ziwei",
    "synthesize-metaphysics",
  ]);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/plugin/manifest.test.ts test/plugin/package-check.test.ts`

Expected: FAIL because `.app.json` and the `apps` manifest entry are absent on this branch.

- [ ] **Step 3: Create the exact App mapping and preserve MCP configuration**

```json
{
  "apps": {
    "inner-lens": {
      "id": "plugin_asdk_app_6a8cf17622b081919d6a8b27deed4004",
      "category": "Lifestyle",
      "required": true
    }
  }
}
```

Add `"apps": "./.app.json"` beside `skills` and `mcpServers` in `.codex-plugin/plugin.json`. Keep `.mcp.json` at the production endpoint. Do not recreate or rename Skill directories.

- [ ] **Step 4: Strengthen package validation and connection documentation**

Make the checker validate the exact App ID, production HTTPS URL, four Skill entrypoints, release-bundle digests, no secret files, no symlink escape, no missing Skill references, and no stale generated file. Document personal marketplace installation and a new-chat selected-App test; do not claim `.app.json` alone proves installation or authorization.

- [ ] **Step 5: Run package gates**

Run: `npm run check:skills && npm run check:plugin && npx vitest run test/plugin/manifest.test.ts test/plugin/package-check.test.ts test/plugin/skills.test.ts test/plugin/skills-forward.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add .app.json .codex-plugin/plugin.json .mcp.json scripts/check-plugin-package.ts test/plugin/manifest.test.ts test/plugin/package-check.test.ts README.md docs/connect-chatgpt.md
git commit -m "feat: package Inner Lens personal plugin"
```

---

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

### Task 6: Perform independent security and methodology release reviews

**Files:**
- Create: `docs/reviews/full-release-methodology-review.md`
- Create: `docs/reviews/full-release-security-review.md`
- Create: `test/release/review-gate.test.ts`
- Modify: `compatibility/inner-lens-compatibility.yaml`

**Interfaces:**
- Consumes: the release candidate commit and complete diff against `origin/main`.
- Produces: two independent review records pinned to one commit SHA and a release-gate decision.

- [ ] **Step 1: Write a failing review-gate test**

```ts
it("requires methodology and security approval for the same release candidate", () => {
  expect(releaseReviews.map(({ reviewType }) => reviewType).sort()).toEqual(["methodology", "security"]);
  expect(new Set(releaseReviews.map(({ commitSha }) => commitSha)).size).toBe(1);
  expect(releaseReviews.every(({ decision }) => decision === "approved")).toBe(true);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/release/review-gate.test.ts`

Expected: FAIL because independent reviews are absent.

- [ ] **Step 3: Run the methodology review**

Assign an agent/reviewer who did not implement the reviewed tasks. Audit source authority, school isolation, calculation/interpretation separation, claim/evidence ownership, temporal boundaries, counterchecks, bilingual safety, and absence of corpus/LLM/statistical evaluation. Record every finding with file/line and disposition. Fix findings through TDD, rerun the affected gate, and request re-review of the new SHA.

- [ ] **Step 4: Run the security/privacy review**

Assign a different reviewer. Audit raw-input/error leakage, HTML injection, schema denial-of-service limits, package path traversal, secret inclusion, CORS assumptions, rate-limit documentation, MCP annotations, external network calls, logging, dependency advisories, and birth-data persistence. Fix findings through regression tests and rerun the gate.

- [ ] **Step 5: Pin approvals to the final candidate**

Update both records and the compatibility manifest with the same actual commit SHA only after all findings are closed. Do not write a prospective SHA or self-approval.

Run: `npx vitest run test/release/review-gate.test.ts && npm run check:full-release`

Expected: PASS.

- [ ] **Step 6: Commit the review gate**

```bash
git add docs/reviews/full-release-methodology-review.md docs/reviews/full-release-security-review.md test/release/review-gate.test.ts compatibility/inner-lens-compatibility.yaml
git commit -m "docs: approve full interpretation release"
```

---

### Task 7: Deploy the immutable Cloudflare release and verify MCP transport

**Files:**
- Create: `docs/releases/inner-lens-full-upgrade-deployment.md`
- Create: `test/release/deployment-record.test.ts`

**Interfaces:**
- Consumes: the approved release commit, reviewed smoke script, Cloudflare environment configuration, production endpoint.
- Produces: versioned Worker deployment, production smoke evidence, deployment/rollback record.

- [ ] **Step 1: Write a failing deployment-record test**

```ts
it("records immutable deployment and rollback versions", () => {
  expect(deploymentRecord).toMatchObject({
    endpoint: "https://inner.lens.io.vn/mcp",
    releaseVersion: releaseBundle.releaseVersion,
    commitSha: reviewedCommitSha,
    smokeStatus: "passed",
  });
  expect(deploymentRecord.workerVersionId).not.toBe(deploymentRecord.rollbackWorkerVersionId);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/release/deployment-record.test.ts`

Expected: FAIL because no deployment record exists.

- [ ] **Step 3: Upload a preview version and run the full gate**

Run: `npm run check:full-release && npm run preview`

Record the returned immutable version ID in `docs/releases/inner-lens-full-upgrade-deployment.md`. Copy the literal preview URL printed by the immediately preceding Wrangler command and pass that exact value to `npm run smoke:production -- --endpoint`. Require every reviewed smoke operation to pass before promotion; do not save the preview URL as an unresolved environment variable.

- [ ] **Step 4: Promote and verify production**

Run: `npm run deploy && npm run smoke:production`

Expected: production reports the intended release bundle and every smoke check passes. Record UTC deployment time, reviewed commit SHA, Worker version ID, endpoint, exact smoke command, and result. Record the immediately previous Worker version as the exact rollback target.

- [ ] **Step 5: Validate the completed deployment record**

Run: `npx vitest run test/release/deployment-record.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit deployment evidence**

```bash
git add docs/releases/inner-lens-full-upgrade-deployment.md test/release/deployment-record.test.ts
git commit -m "ops: record full interpretation deployment"
```

---

### Task 8: Install the personal marketplace plugin and prove selected-App invocation

**Files:**
- Create: `docs/releases/inner-lens-chatgpt-acceptance.md`
- Create: `conformance/chatgpt/selected-app-acceptance.schema.json`
- Create: `test/release/chatgpt-acceptance-record.test.ts`
- Modify: `docs/private-beta-implementation-status.md`

**Interfaces:**
- Consumes: installed personal marketplace package, selected `Inner Lens` App, production MCP release.
- Produces: four real new-chat acceptance transcripts: Liuyao, Bazi, Ziwei, and one invalid-report/facts-only path.

- [ ] **Step 1: Write a failing acceptance-record test**

```ts
it.each(["liuyao", "bazi", "ziwei", "facts-only"] as const)("records a real %s selected-App run", (scenario) => {
  const record = acceptanceRecord.scenarios.find((entry) => entry.id === scenario);
  expect(record).toMatchObject({ appSelected: true, endpoint: "https://inner.lens.io.vn/mcp" });
  expect(record?.conversationId).toMatch(/^[0-9a-f-]{36}$/);
  expect(record?.toolCalls.length).toBeGreaterThan(0);
  expect(record?.releaseBundleDigest).toBe(releaseBundleDigest);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/release/chatgpt-acceptance-record.test.ts`

Expected: FAIL because no real selected-App sessions have been recorded.

- [ ] **Step 3: Install or refresh the personal marketplace package**

Use the repository plugin folder containing `.codex-plugin/plugin.json`, `.app.json`, `.mcp.json`, and the four existing Skill directories. Confirm the UI shows the `Inner Lens` plugin and the mapped App connection. If installation or authorization fails, stop and record the exact external gate; do not substitute a raw MCP-only chat.

- [ ] **Step 4: Run four new-chat acceptance scenarios**

For each scenario, create a new ChatGPT conversation, explicitly select the Inner Lens App, and use non-sensitive published fixtures. Verify real tool-call result IDs and structured content, not assistant narration alone. Liuyao must use one confirmed question/casting context; Bazi and Ziwei must calculate natal plus one explicit supported target; facts-only must submit a second invalid report and display no candidate prose.

- [ ] **Step 5: Record sanitized evidence and close status**

Write actual conversation IDs, timestamps, called tools, schema versions, release-bundle digest, validator status, widget mode, and pass/fail. Store no authentication token and no personal birth data. Update private-beta status only after all four pass.

Run: `npx vitest run test/release/chatgpt-acceptance-record.test.ts && npm run check:full-release`

Expected: PASS.

- [ ] **Step 6: Commit acceptance evidence**

```bash
git add docs/releases/inner-lens-chatgpt-acceptance.md conformance/chatgpt/selected-app-acceptance.schema.json test/release/chatgpt-acceptance-record.test.ts docs/private-beta-implementation-status.md
git commit -m "test: prove ChatGPT selected-App release"
```

---

### Task 9: Tag the release and verify rollback readiness

**Files:**
- Create: `docs/releases/inner-lens-full-upgrade-release-notes.md`
- Create: `test/release/release-notes.test.ts`

**Interfaces:**
- Consumes: deployed version, selected-App acceptance, review records, compatibility bundle.
- Produces: one aligned semantic version, release notes, annotated Git tag, tested rollback procedure.

- [ ] **Step 1: Write failing version-parity tests**

```ts
it("uses one release version across package, plugin, bundle, and notes", () => {
  expect(new Set([
    packageJson.version,
    pluginManifest.version,
    compatibilityManifest.releaseVersion,
    releaseNotes.version,
  ]).size).toBe(1);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/release/release-notes.test.ts`

Expected: FAIL until the final version and notes are aligned.

- [ ] **Step 3: Verify the preselected version and write final notes**

Read the version selected in Task 1 and verify package, plugin, compatibility bundle, deployed Worker metadata, and selected-App acceptance all report it unchanged. Write release notes listing active schools/layers, safety boundaries, migration from report v1, known unavailable claims, oracle revisions, deployment version, and rollback version. Do not change code or release metadata after production acceptance.

- [ ] **Step 4: Test rollback without changing production traffic**

Use the Cloudflare version recorded in Task 7 to verify it remains addressable and document the exact promotion command. Do not perform rollback when production acceptance is passing; test resolution and permissions only.

- [ ] **Step 5: Run final clean-room verification**

Run: `npm ci && npm run check:full-release && git diff --check && git status --short`

Expected: every gate passes; only the intended version/release-note changes remain before commit.

- [ ] **Step 6: Commit and tag**

```bash
git add docs/releases/inner-lens-full-upgrade-release-notes.md test/release/release-notes.test.ts
git commit -m "release: ship full interpretation upgrade"
git tag -a "v$(node -p 'require("./package.json").version')" -m "Inner Lens full interpretation upgrade"
```

- [ ] **Step 7: Push the reviewed commit and tag**

Run: `git push origin HEAD && git push origin "v$(node -p 'require("./package.json").version')"`

Expected: branch and tag point to the exact commit whose full-release, review, deployment, and selected-App records passed.

## Plan 5 completion gate

Run:

```bash
npm ci
npm run check:full-release
npm run smoke:production
npx vitest run test/release
git diff --check
git status --short
```

Then verify the annotated tag resolves to `HEAD`, the production Worker reports the same release-bundle digest, the personal plugin still contains all four Skill identities, and all four selected-App acceptance scenarios remain passed. Only then mark the full upgrade released.

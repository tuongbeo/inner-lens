# Inner Lens Foundation Private Beta Release Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Release the completed Plan 1–2 deterministic calculation and report-validation foundation as Inner Lens `0.3.0` private beta while keeping every interpretation method and system-specific temporal schema unavailable.

**Architecture:** A compatibility-pinned Worker and four-Skill Plugin advertise an explicit `foundation-private-beta` channel. The release accepts confirmed inputs, returns deterministic canonical facts, prepares and validates limitations-only report v2, and renders only validated limitations or facts-only fallback; it cannot activate domain-rich or temporal interpretation.

**Tech Stack:** TypeScript 5.7, Node.js 20.19+, Zod 3.24, AJV 8.17, Vitest 4.1, MCP SDK, Cloudflare Workers/Wrangler 4.86, Codex Plugin manifest, ChatGPT App connection.

**Spec:** `docs/superpowers/specs/2026-09-02-foundation-private-beta-owner-attestation-design.md`

## Global Constraints

- Start from the completed Plan 2 boundary `1d2008c`; exclude unfinished Plan 3 implementation changes from the release candidate.
- Release exactly version `0.3.0` with channel `foundation-private-beta` and interpretation availability `limitations-only`.
- Preserve one stateless Worker, all four existing Skills, and production MCP endpoint `https://inner.lens.io.vn/mcp`.
- Bind the Plugin App mapping to `plugin_asdk_app_6a8cf17622b081919d6a8b27deed4004`.
- Every method in `standards/activation/method-activation.yaml` and every system-specific temporal schema in compatibility must remain `unavailable`.
- Do not describe the release as full interpretation, domain-rich interpretation, prediction, or temporal analysis.
- Do not commit private owner correspondence, user birth data, casting questions, ChatGPT transcript contents, credentials, or Cloudflare tokens.
- Uploading a preview and promoting production are external mutations; obtain the user's explicit authorization immediately before each action. Disable automatic and rebuild-based production deployment for this release path.
- A successful build, health response, MCP initialize, or tools/list is not sufficient release proof. Record one real selected-App/new-chat result for Liuyao, Bazi, and Ziwei.

## Dependencies

- Consumes the generated compatibility v4 manifest, report v2, runtime manifest v2, preparer, validator, facts-only fallback, report widget, and generated Skills completed through `1d2008c`.
- Produces a separately tagged Foundation Private Beta and rollback record.
- Does not satisfy or replace the later Full Interpretation Plan 5.

## File structure

- `compatibility/inner-lens-compatibility.yaml`: source of truth for release channel and artifact versions.
- `standards/schemas/compatibility-manifest.schema.json`: validates the release policy shape.
- `scripts/generate-compatibility-manifest.ts`: enforces Foundation Private Beta invariants and generates TypeScript.
- `src/standards/generated/compatibility-manifest.ts`: generated runtime-safe release metadata.
- `.app.json`: maps the existing Inner Lens MCP connection without containing credentials.
- `.codex-plugin/plugin.json`: declares Plugin version, App mapping, four Skills, and limitations-only copy.
- `standards/releases/foundation-private-beta-0.3.0.yaml`: immutable repository and external acceptance record.
- `standards/schemas/foundation-release-record.schema.json`: validates the release record.
- `scripts/check-foundation-release.ts`: checks local evidence and validates recorded external evidence after execution.
- `scripts/smoke-foundation-release.ts`: reads the recorded preview/production URL and performs exact health and MCP transport calls.
- `test/release/foundation-private-beta.test.ts`: release-policy and evidence tests.

---

### Task 1: Add an explicit Foundation Private Beta compatibility policy

**Files:**
- Modify: `standards/schemas/compatibility-manifest.schema.json`
- Modify: `compatibility/inner-lens-compatibility.yaml`
- Modify: `scripts/generate-compatibility-manifest.ts`
- Modify: `src/standards/generated/compatibility-manifest.ts`
- Modify: `test/standards/compatibility-manifest.test.ts`

**Interfaces:**
- Consumes: compatibility v4 methods, temporal schemas, calculators, Skills, Worker and Plugin versions.
- Produces: `ReleasePolicyV1` and `assertFoundationPrivateBetaPolicy(manifest): void`.

- [ ] **Step 1: Write failing release-policy tests**

```ts
it("pins the limitations-only foundation release", () => {
  expect(compatibilityManifest.releasePolicy).toEqual({
    channel: "foundation-private-beta",
    interpretationAvailability: "limitations-only",
    requiredSystems: ["liuyao", "bazi", "ziwei"],
    requireAllMethodsUnavailable: true,
    requireAllTemporalSchemasUnavailable: true,
  });
});

it("rejects any active method in the foundation channel", () => {
  expect(() => assertFoundationPrivateBetaPolicy(manifestWithActiveMethod()))
    .toThrow(/foundation-private-beta.*method.*unavailable/i);
});
```

- [ ] **Step 2: Run the focused test and verify RED**

Run: `npx vitest run test/standards/compatibility-manifest.test.ts`

Expected: FAIL because compatibility v4 has no `releasePolicy` field or invariant checker.

- [ ] **Step 3: Implement the exact policy contract**

```ts
export interface ReleasePolicyV1 {
  channel: "foundation-private-beta" | "full-interpretation";
  interpretationAvailability: "limitations-only" | "domain-rich";
  requiredSystems: readonly ["liuyao", "bazi", "ziwei"];
  requireAllMethodsUnavailable: boolean;
  requireAllTemporalSchemasUnavailable: boolean;
}
```

Add the exact policy from the test to the YAML. In `assertFoundationPrivateBetaPolicy`, require all calculator entries active, every method unavailable, every temporal schema unavailable, and all four Skills active. Do not infer the channel from version numbers or descriptions.

- [ ] **Step 4: Regenerate and verify GREEN**

Run: `npm run generate:compatibility && npx vitest run test/standards/compatibility-manifest.test.ts`

Expected: PASS and the generated TypeScript contains the exact policy.

- [ ] **Step 5: Commit**

```bash
git add standards/schemas/compatibility-manifest.schema.json compatibility/inner-lens-compatibility.yaml scripts/generate-compatibility-manifest.ts src/standards/generated/compatibility-manifest.ts test/standards/compatibility-manifest.test.ts
git commit -m "feat: declare foundation private beta policy"
```

---

### Task 2: Version the Worker and complete the App mapping

**Files:**
- Create: `.app.json`
- Modify: `package.json`
- Modify: `package-lock.json`
- Modify: `.codex-plugin/plugin.json`
- Modify: `compatibility/inner-lens-compatibility.yaml`
- Modify: `.mcp.json`
- Modify: `test/plugin/manifest.test.ts`
- Modify: `test/plugin-connection.test.ts`
- Modify: `test/plugin/package-check.test.ts`

**Interfaces:**
- Consumes: Plugin name `inner-lens`, four Skill directories, MCP server key `inner-lens`, existing App connection ID.
- Produces: one version-`0.3.0` Plugin mapped to the production MCP connection.

- [ ] **Step 1: Write failing mapping and version tests**

```ts
it("maps the existing App connection without changing the endpoint", () => {
  const mapping = JSON.parse(readFileSync(".app.json", "utf8"));
  expect(mapping.apps["inner-lens"]).toEqual({
    id: "plugin_asdk_app_6a8cf17622b081919d6a8b27deed4004",
    category: "Lifestyle",
    required: true,
  });
  expect(plugin.apps).toBe("./.app.json");
  expect(mcp.mcpServers["inner-lens"].url).toBe("https://inner.lens.io.vn/mcp");
});

it("pins version 0.3.0 across package, plugin, and compatibility", () => {
  expect(new Set([pkg.version, plugin.version, compatibility.worker.version, compatibility.plugin.version]))
    .toEqual(new Set(["0.3.0"]));
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/plugin/manifest.test.ts test/plugin-connection.test.ts test/plugin/package-check.test.ts`

Expected: FAIL because `.app.json` is absent and the current version is `0.2.1`.

- [ ] **Step 3: Add the exact App mapping and private-beta copy**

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

Set every release version to `0.3.0`. Add `"apps": "./.app.json"` to the Plugin manifest. Keep all four Skills. Set the long description to state that deterministic facts, validation, and facts-only fallback are active while all production interpretation methods and rich temporal schemas are unavailable.

- [ ] **Step 4: Regenerate and run package tests**

Run: `npm install --package-lock-only --ignore-scripts && npm run generate:compatibility && npm run check:plugin && npx vitest run test/plugin/manifest.test.ts test/plugin-connection.test.ts test/plugin/package-check.test.ts`

Expected: PASS; no endpoint, Skill identity, or connection ID drift.

- [ ] **Step 5: Commit**

```bash
git add .app.json .mcp.json .codex-plugin/plugin.json package.json package-lock.json compatibility/inner-lens-compatibility.yaml src/standards/generated/compatibility-manifest.ts test/plugin/manifest.test.ts test/plugin-connection.test.ts test/plugin/package-check.test.ts
git commit -m "feat: package foundation private beta plugin"
```

---

### Task 3: Add an immutable foundation release record and checker

**Files:**
- Create: `standards/schemas/foundation-release-record.schema.json`
- Create: `standards/releases/foundation-private-beta-0.3.0.yaml`
- Create: `scripts/check-foundation-release.ts`
- Create: `scripts/smoke-foundation-release.ts`
- Create: `test/release/foundation-private-beta.test.ts`
- Modify: `package.json`

**Interfaces:**
- Consumes: compatibility manifest, package/plugin versions, current git commit, external preview/production evidence when recorded.
- Produces: `loadFoundationReleaseRecord(rootDir): FoundationReleaseRecordV1`, `assertFoundationReleaseRecord(record, phase): void`, and `runFoundationSmoke({ endpoint, fetchImpl }): Promise<FoundationSmokeResult>` where phase is `candidate | preview | production`.

- [ ] **Step 1: Write failing phase-aware tests**

```ts
it("accepts a candidate with external gates pending", () => {
  expect(() => assertFoundationReleaseRecord(candidateRecord(), "candidate")).not.toThrow();
});

it("requires three real selected-App results before production acceptance", () => {
  expect(() => assertFoundationReleaseRecord(productionRecord({ selectedApp: [] }), "production"))
    .toThrow(/liuyao.*bazi.*ziwei/i);
});

it("accepts preview transport evidence without claiming App acceptance", () => {
  expect(() => assertFoundationReleaseRecord(previewTransportRecord(), "preview")).not.toThrow();
});

it("rejects transcript bodies and personal data", () => {
  expect(() => assertFoundationReleaseRecord(recordWithTranscriptBody(), "candidate"))
    .toThrow(/metadata only/i);
});

it("calls health, initialize, tools/list, and all three calculators", async () => {
  const result = await runFoundationSmoke({ endpoint: "https://preview.example.test", fetchImpl });
  expect(result.calls.map(({ id }) => id)).toEqual([
    "health", "initialize", "tools-list", "liuyao", "bazi", "ziwei",
  ]);
  expect(result.calls.every(({ passed }) => passed)).toBe(true);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/release/foundation-private-beta.test.ts`

Expected: FAIL because the schema, loader, and checker do not exist.

- [ ] **Step 3: Implement the exact record**

The YAML records `schemaVersion`, `releaseVersion`, `channel`, `candidateCommit`, `compatibilityDigest`, and three external sections with status `pending | passed | failed`. A selected-App entry contains only `system`, `conversationEvidenceRef`, `toolName`, `observedResultKind`, and `verifiedAt`; it must not contain a prompt, response, name, birth date, question, or tool arguments. Candidate phase requires external sections pending. Preview phase requires preview identifiers and passed transport smoke while App evidence remains pending because the fixed App connection targets production. Production phase requires the production version to equal the accepted preview version, a distinct rollback version, promotion time, production transport smoke, and three selected-App entries. The smoke script reads the endpoint from this YAML, sends deterministic non-personal fixture inputs through health, initialize, tools/list, and each system's calculation → limitations-only preparation → report-validation path, and writes no response bodies.

- [ ] **Step 4: Add the composed command and verify GREEN**

Add `"check:foundation-release": "tsx scripts/check-foundation-release.ts --phase candidate"` and include it in `check:conformance` only while the compatibility channel is `foundation-private-beta`.

Run: `npm run check:foundation-release && npx vitest run test/release/foundation-private-beta.test.ts`

Expected: PASS with all external states pending and no false release claim.

- [ ] **Step 5: Commit**

```bash
git add standards/schemas/foundation-release-record.schema.json standards/releases/foundation-private-beta-0.3.0.yaml scripts/check-foundation-release.ts scripts/smoke-foundation-release.ts test/release/foundation-private-beta.test.ts package.json
git commit -m "test: define foundation release evidence"
```

---

### Task 4: Prove clean repository conformance and create the release PR

**Files:**
- Modify: `docs/private-beta-implementation-status.md`
- Modify: `docs/connect-chatgpt.md`
- Modify: `docs/deploy-cloudflare.md`
- Modify: `docs/site-release-checklist.md`
- Test: `.github/workflows/conformance.yml`

**Interfaces:**
- Consumes: exact `0.3.0` candidate and Tasks 1–3 gates.
- Produces: reviewed PR whose commit is the only allowed preview candidate.

Cloudflare branch builds may run repository checks, but automatic preview and
production deploy commands stay disabled. A merge must not run `wrangler deploy`
or otherwise change production traffic.

- [ ] **Step 1: Update documentation assertions**

Document `foundation-private-beta`, limitations-only behavior, three-system selected-App requirement, separate production authorization, and the fact that Plan 3–4 methods remain unavailable. Remove any sentence claiming Plans 3–4 are complete if the activation manifest remains unavailable.

- [ ] **Step 2: Run a clean-install release gate**

Run: `npm ci && npm run check:conformance && npx tsx scripts/sync-liuyao-oracles.ts --check && git diff --check`

Expected: every command passes; generated files are unchanged after checks.

- [ ] **Step 3: Verify the exact candidate diff**

Run: `git diff --stat origin/main...HEAD && git diff --check origin/main...HEAD && git status --short`

Expected: only intended Plan 1–2 foundation release and planning/metadata changes appear; the worktree is clean after the documentation commit.

- [ ] **Step 4: Commit documentation**

```bash
git add docs/private-beta-implementation-status.md docs/connect-chatgpt.md docs/deploy-cloudflare.md docs/site-release-checklist.md
git commit -m "docs: prepare foundation private beta release"
```

- [ ] **Step 5: Push and open a PR**

Run: `git push -u origin codex/inner-lens-foundation-private-beta-0.3.0`

Expected: GitHub CI runs `npm ci`, conformance, oracle sync, and clean-diff checks on the exact pushed SHA. Do not merge until every required check passes and the PR diff confirms no active method or temporal schema.

---

### Task 5: Upload and accept an unpromoted Cloudflare preview

**Files:**
- Modify after evidence exists: `standards/releases/foundation-private-beta-0.3.0.yaml`

**Interfaces:**
- Consumes: merged or reviewed candidate SHA and explicit user authorization to upload a preview.
- Produces: one accepted Cloudflare preview version with metadata-only smoke evidence.

- [ ] **Step 1: Obtain explicit preview-upload authorization**

Ask the user to authorize `npm run preview` for the exact candidate SHA. Stop if authorization is not explicit.

- [ ] **Step 2: Upload the preview**

Run: `npm run preview`

Expected: Wrangler returns an unpromoted Worker version ID and preview URL; production traffic is unchanged.

- [ ] **Step 3: Verify transport on the exact preview**

Run: `npx tsx scripts/smoke-foundation-release.ts --release-record standards/releases/foundation-private-beta-0.3.0.yaml --target preview`

Expected: all calls return valid JSON-RPC envelopes; preparation exposes all method/temporal capabilities as unavailable and the validator accepts only limitations-only output or facts-only fallback.

- [ ] **Step 4: Record preview metadata and validate**

Record the candidate SHA, preview version, preview URL, UTC verification time, and smoke evidence references. Do not record request or response bodies.

Run: `tsx scripts/check-foundation-release.ts --phase preview`

Expected: PASS for preview transport acceptance while selected-App and production fields remain explicitly pending.

---

### Task 6: Promote the exact preview and verify production transport

**Files:**
- Modify: `standards/releases/foundation-private-beta-0.3.0.yaml`

**Interfaces:**
- Consumes: accepted preview version, recorded rollback version, and separate explicit production-promotion authorization.
- Produces: exact production deployment and transport evidence; selected-App status remains pending.

- [ ] **Step 1: Obtain explicit production authorization**

Present the accepted preview version, candidate SHA, preview transport results, and immediately previous production version. Stop unless the user explicitly authorizes promotion.

- [ ] **Step 2: Promote the exact accepted version**

With Wrangler `4.86.0`, whose local `versions deploy --help` documents
`--version-id` and `--percentage`, promote the accepted Cloudflare version
without rebuilding or uploading a different commit:

```bash
npm run promote:foundation -- --version-id <accepted-preview-version-id> --percentage 100 --yes
```

Expected: `https://inner.lens.io.vn/health` and `https://inner.lens.io.vn/mcp` serve the exact accepted version.

- [ ] **Step 3: Run production transport smoke**

Run: `npx tsx scripts/smoke-foundation-release.ts --release-record standards/releases/foundation-private-beta-0.3.0.yaml --target production`

Expected: health, initialize, tools/list, and all three calculation → limitations-only preparation → report-validation sequences pass against the production URL.

- [ ] **Step 4: Record production and rollback metadata**

Record production version ID, promotion UTC time, exact candidate SHA, rollback version ID, and transport evidence reference. The production version ID must equal the accepted preview version ID, and the rollback ID must differ from it. Keep selected-App status pending.

Run: `tsx scripts/check-foundation-release.ts --phase production`

Expected: FAIL only on the three intentionally pending selected-App records; all deployment and transport fields pass.

---

### Task 7: Prove selected-App calls, finalize the release, and tag rollback

**Files:**
- Modify: `standards/releases/foundation-private-beta-0.3.0.yaml`
- Modify: `docs/private-beta-implementation-status.md`

**Interfaces:**
- Consumes: installed/refreshed version-`0.3.0` Plugin, selected Inner Lens App bound to production, production transport evidence, and rollback version.
- Produces: metadata-only Liuyao/Bazi/Ziwei App evidence, annotated tag `v0.3.0-foundation-private-beta`, and final release record.

- [ ] **Step 1: Install or refresh the complete Plugin**

Install the package containing `.app.json`, `.mcp.json`, `.codex-plugin/plugin.json`, and all four existing `skills/` directories. Verify the displayed Plugin version is `0.3.0`.

- [ ] **Step 2: Run the Liuyao scenario in a new chat**

Select Inner Lens, complete question/casting confirmation, invoke a real Liuyao calculation, and verify that the result is a genuine tool result followed by limitations-only or facts-only output. Record only the conversation evidence reference, tool name, result kind, and UTC time.

- [ ] **Step 3: Run the Bazi scenario in a separate new chat**

Select Inner Lens, complete birth-detail confirmation, invoke a real Bazi calculation, and verify the same fail-closed behavior. Record metadata only.

- [ ] **Step 4: Run the Ziwei scenario in a separate new chat**

Select Inner Lens, complete birth-detail confirmation, invoke a real Ziwei calculation, and verify the same fail-closed behavior. Record metadata only.

- [ ] **Step 5: Validate and commit the production record**

Run: `tsx scripts/check-foundation-release.ts --phase production && npm run check:conformance && git diff --check`

Expected: PASS only when all three distinct systems have real tool-result evidence and no transcript content is present.

```bash
git add standards/releases/foundation-private-beta-0.3.0.yaml docs/private-beta-implementation-status.md
git commit -m "docs: record foundation private beta release"
```

- [ ] **Step 6: Tag the exact accepted commit**

Run: `git tag -a v0.3.0-foundation-private-beta -m "Inner Lens 0.3.0 Foundation Private Beta" && git push origin v0.3.0-foundation-private-beta`

Expected: the tag resolves to the commit whose production record, compatibility policy, Plugin version, selected-App evidence, and rollback target all pass validation.

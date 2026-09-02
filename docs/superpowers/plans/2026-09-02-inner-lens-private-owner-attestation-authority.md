# Inner Lens Private Owner Attestation Authority Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace per-card external owner review with revision-pinned, privacy-preserving repository-owner attestations while retaining independent Inner Lens normalization, safety, school-isolation, and calculation-oracle gates.

**Architecture:** A public metadata-only attestation register binds five upstream repositories to their exact source-register revisions without storing private correspondence or owner identity. Method activation accepts an attested `method-authority` only when an independent normalization-and-safety review approves the exact Inner Lens card; calculation and temporal correctness remain separately oracle-gated.

**Tech Stack:** TypeScript 5.7, YAML 2.8, AJV 8.17, Zod 3.24, Vitest 4.1, OMDS generators and compatibility manifest.

**Spec:** `docs/superpowers/specs/2026-09-02-foundation-private-beta-owner-attestation-design.md`

## Global Constraints

- Commit no private message, screenshot, owner identity, account handle, email address, chat identifier, filesystem evidence path, birth data, or casting question.
- Record exactly five attestations: Yaomancy `53291663a4c733c4cbdfa174a8d3075475c07fd3`, YiGram `0bb53f14c1cd379afeeccaa5a3dbb8531686ffe9`, Johnson `1a5a78b513c0e7b46dfb29f74043bcf978c32a3e`, Jinchenma `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`, and Linden `a842dd65dabdc4ce42ec9688b88ae876858a9977`.
- The attestation scope is the entire pinned repository; it excludes downstream derivatives, Inner Lens normalization, ChatGPT output, and future revisions.
- The project owner is the private evidence custodian. CI verifies metadata consistency, not private correspondence.
- Owner attestation is source-fidelity evidence only. It cannot activate a card without an independent normalization-and-safety approval.
- Preserve source roles used for calculation and testing. Add a separate scoped method-authority record when one repository serves more than one role.
- Do not activate any method or temporal schema in this plan; Plans 3 and 4 own activation after authority migration.
- Do not add a production engine, corpus, vector database, server-side LLM, persistence, or microservice.

## Dependencies

- May begin after the Foundation Private Beta release branch is cut; it must not alter the already tagged `0.3.0` artifact.
- Consumes the source register, method activation schema/loader, OMDS method cards, source normalizations, generated runtime manifest, and compatibility generator.
- Produces the authority and review gates consumed by the revised Plan 3 and Plan 4 Task 1.

## File structure

- `standards/sources/private-owner-attestations.yaml`: non-sensitive attestation metadata.
- `standards/schemas/private-owner-attestation.schema.json`: closed schema prohibiting free-form private evidence.
- `src/standards/private-owner-attestation.ts`: loader and revision/scope validation.
- `standards/sources/source-register.yaml`: separate calculation/static/oracle and method-authority records.
- `standards/schemas/source-register.schema.json`: links sources to attestation IDs and admits `owner-attested` review status.
- `standards/schemas/method-activation.schema.json`: replaces per-card domain-owner approval with one independent normalization-and-safety approval.
- `src/standards/method-activation.ts`: enforces attested authority plus independent review.
- `test/standards/private-owner-attestation.test.ts`: privacy, revision, count, and future-revision tests.
- `test/standards/method-activation.test.ts`: semantic activation tests.

---

### Task 1: Define the metadata-only private attestation contract

**Files:**
- Create: `standards/schemas/private-owner-attestation.schema.json`
- Create: `standards/sources/private-owner-attestations.yaml`
- Create: `src/standards/private-owner-attestation.ts`
- Create: `scripts/check-private-owner-attestations.ts`
- Create: `test/standards/private-owner-attestation.test.ts`

**Interfaces:**
- Consumes: source IDs and pinned revisions from `source-register.yaml`.
- Produces: `PrivateOwnerAttestationV1`, `loadPrivateOwnerAttestations(rootDir)`, `assertPrivateOwnerAttestations(attestations, sources): void`, and a zero-on-success CLI checker.

- [ ] **Step 1: Write failing schema and privacy tests**

```ts
it("records exactly five revision-pinned private attestations", () => {
  const records = loadPrivateOwnerAttestations(process.cwd());
  expect(records).toHaveLength(5);
  expect(records.map(({ sourceId }) => sourceId).sort()).toEqual([
    "jinchenma94-bazi-skill",
    "johnson-liuyao-divination",
    "linden-ziwei-doushu-skill",
    "yaomancy-liuyao-engine",
    "yigram-najia-rules",
  ]);
});

it.each(["ownerName", "email", "message", "screenshot", "evidencePath", "conversationId"])(
  "rejects private field %s",
  (field) => expect(() => parseAttestations(attestationWith({ [field]: "private" }))).toThrow(),
);

it("rejects a future revision inheriting an old attestation", () => {
  expect(() => assertPrivateOwnerAttestations(attestations, sourcesWithChangedJohnsonRevision()))
    .toThrow(/revision mismatch/i);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/standards/private-owner-attestation.test.ts`

Expected: FAIL because the schema, register, and loader do not exist.

- [ ] **Step 3: Implement the closed contract**

```ts
export interface PrivateOwnerAttestationV1 {
  attestationId: string;
  sourceId: string;
  revision: string;
  attestorRole: "repository-owner";
  visibility: "private";
  evidenceCustodian: "project-owner";
  scope: "entire-repository";
  assertion: "repository-content-owner-confirmed";
  excludes: readonly [
    "external-derivative-content",
    "inner-lens-normalization",
    "chatgpt-generated-interpretation",
    "future-unpinned-revisions",
  ];
  acceptedOn: "2026-09-02";
}
```

Use `additionalProperties: false`. Require all four exclusions in the declared order, a full 40-character revision, unique `attestationId`, unique `sourceId`, and exact revision equality with the attested source record. A derived method-authority record may reuse the attestation only when its repository and revision exactly equal the attested source; its role-specific source ID does not need to equal the attestation's original source ID. The CLI invokes the same loader and assertions and prints only the count and source IDs.

- [ ] **Step 4: Add the exact five metadata records**

Use IDs `private-owner-attestation.<sourceId>.2026-09-02`. Do not include a private evidence reference, hash of message content, owner name, or free-form note.

- [ ] **Step 5: Run and verify GREEN**

Run: `npx vitest run test/standards/private-owner-attestation.test.ts && git grep -nE "ownerName|email|message|screenshot|conversationId" -- standards/sources/private-owner-attestations.yaml`

Expected: Vitest PASS and `git grep` returns no match.

- [ ] **Step 6: Commit**

```bash
git add standards/schemas/private-owner-attestation.schema.json standards/sources/private-owner-attestations.yaml src/standards/private-owner-attestation.ts scripts/check-private-owner-attestations.ts test/standards/private-owner-attestation.test.ts
git commit -m "feat: register private owner attestations"
```

---

### Task 2: Link attestation metadata to scoped source-authority records

**Files:**
- Modify: `standards/schemas/source-register.schema.json`
- Modify: `standards/sources/source-register.yaml`
- Modify: `src/standards/method-activation.ts`
- Modify: `test/standards/source-register.test.ts`
- Modify: `test/standards/private-owner-attestation.test.ts`

**Interfaces:**
- Consumes: `PrivateOwnerAttestationV1` records from Task 1.
- Produces: source fields `attestationIds: string[]` and review status `owner-attested`; separate method-authority entries for Johnson, Jinchenma, Linden, and scoped Yaomancy methodology.

- [ ] **Step 1: Write failing source-link tests**

```ts
it("keeps calculation roles separate from attested method authority", () => {
  expect(source("yaomancy-liuyao-engine").role).toBe("calculation-oracle");
  expect(source("yaomancy-liuyao-method-authority")).toMatchObject({
    role: "method-authority",
    revision: "53291663a4c733c4cbdfa174a8d3075475c07fd3",
    reviewStatus: "owner-attested",
    systems: ["liuyao"],
    schoolProfileIds: ["liuyao.school.jingfang-zengshan.v1"],
  });
});

it.each([
  "johnson-liuyao-method-authority",
  "jinchenma94-bazi-method-authority",
  "linden-ziwei-method-authority",
])("requires an exact private attestation for %s", (sourceId) => {
  expect(source(sourceId).attestationIds).toHaveLength(1);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/standards/source-register.test.ts test/standards/private-owner-attestation.test.ts`

Expected: FAIL because the schema has no attestation link or `owner-attested` status.

- [ ] **Step 3: Extend the source schema without collapsing roles**

Add optional `attestationIds` with unique non-empty strings and add `owner-attested` to `reviewStatus`. Require at least one attestation ID when review status is `owner-attested`. Retain `cross-validated` for calculation/differential oracles; do not treat attestation as oracle validation.

- [ ] **Step 4: Add scoped authority records**

Create separate records pointing to the same repository/revision:

- `yaomancy-liuyao-method-authority` scoped to `liuyao.school.jingfang-zengshan.v1`;
- `johnson-liuyao-method-authority` scoped to `liuyao.school.jingfang-zengshan.v1`;
- `jinchenma94-bazi-method-authority` as three separate source records, one for each Bazi profile, because the source schema permits exactly one school per record;
- `linden-ziwei-method-authority` scoped to `ziwei.school.zhongzhou.v1`.

Keep YiGram as static tables with an attestation link and its existing calculation-review lifecycle; do not replace calculation review status with owner attestation and do not promote it to interpretation authority. Apply the same separation to the original Yaomancy calculation-oracle record. Keep Bopo unattested and oracle-only.

- [ ] **Step 5: Run and verify GREEN**

Run: `npx vitest run test/standards/source-register.test.ts test/standards/private-owner-attestation.test.ts test/standards/method-activation.test.ts`

Expected: PASS; no role or school ambiguity.

- [ ] **Step 6: Commit**

```bash
git add standards/schemas/source-register.schema.json standards/sources/source-register.yaml src/standards/method-activation.ts test/standards/source-register.test.ts test/standards/private-owner-attestation.test.ts
git commit -m "feat: scope owner-attested method authorities"
```

---

### Task 3: Replace per-card domain-owner review with attested authority

**Files:**
- Modify: `standards/schemas/method-activation.schema.json`
- Modify: `src/standards/types.ts`
- Modify: `src/standards/method-activation.ts`
- Modify: `test/standards/method-activation.test.ts`
- Modify: `scripts/generate-runtime-validation-manifest.ts`
- Modify: `test/standards/runtime-validation-manifest.test.ts`

**Interfaces:**
- Consumes: owner-attested method-authority source records and exact method-card source references.
- Produces: review role `normalization-safety-review` and semantic gate `assertAttestedMethodAuthority`.

- [ ] **Step 1: Replace the activation fixture and write RED tests**

```ts
const reviews = [{
  role: "normalization-safety-review",
  reviewer: "inner-lens-independent-reviewer",
  revision: "method-card-review-revision",
  decision: "approved",
}];

it("accepts one independent review backed by owner-attested authority", () => {
  expect(() => assertMethodActivation(catalog, registry([activation({ reviews })]))).not.toThrow();
});

it("rejects owner attestation without normalization-safety review", () => {
  expect(() => assertMethodActivation(catalog, registry([activation({ reviews: [] })])))
    .toThrow(/normalization-safety-review/i);
});

it("rejects review approval when authority revision is unattested", () => {
  expect(() => assertMethodActivation(catalog, registryWithMismatchedAttestation()))
    .toThrow(/attested authority revision/i);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/standards/method-activation.test.ts test/standards/runtime-validation-manifest.test.ts`

Expected: FAIL because activation still requires `domain-owner` and `independent-method-review`.

- [ ] **Step 3: Implement the new gate**

Change the review-role enum to only `normalization-safety-review` for new records. An active card must have at least one approved review of this role and no rejected review. For every claim rule, resolve each `sourceId` to a `method-authority` whose status is `owner-attested`, whose attestation revision matches, whose system and school equal the method card, and whose revision equals the method card source reference. The runtime manifest contains only activation state and claim ownership; it must not contain attestation metadata or reviewer identity.

- [ ] **Step 4: Retain negative oracle behavior**

Keep existing requirements that temporal oracle refs are `calculation-oracle` or `differential-oracle`, cross-validated, same-system, same-school, independently revised, and exact-pinned. `owner-attested` must never satisfy an oracle requirement.

- [ ] **Step 5: Run and verify GREEN**

Run: `npx vitest run test/standards/method-activation.test.ts test/standards/runtime-validation-manifest.test.ts test/standards/private-owner-attestation.test.ts`

Expected: PASS for attested authority plus independent review; PASS for every negative mismatch case.

- [ ] **Step 6: Commit**

```bash
git add standards/schemas/method-activation.schema.json src/standards/types.ts src/standards/method-activation.ts scripts/generate-runtime-validation-manifest.ts test/standards/method-activation.test.ts test/standards/runtime-validation-manifest.test.ts
git commit -m "refactor: bind method activation to owner attestations"
```

---

### Task 4: Migrate normalization provenance without activating methods

**Files:**
- Modify: `standards/references/liuyao/johnson-methodology.md`
- Modify: `standards/references/bazi/jinchenma94-normalization.md`
- Modify: `standards/references/ziwei/linden-normalization.md`
- Modify: `standards/activation/method-activation.yaml`
- Modify: `test/standards/method-activation.test.ts`
- Modify: `test/plugin/skills.test.ts`

**Interfaces:**
- Consumes: scoped attested authorities and normalization decisions.
- Produces: explicit provenance notes distinguishing owner-confirmed repository content from Inner Lens normalization; activation states remain unavailable.

- [ ] **Step 1: Write the fail-closed migration test**

```ts
it("does not activate methods during authority migration", () => {
  const registry = loadMethodActivationRegistry(process.cwd());
  expect(registry.records.every(({ state }) => state === "unavailable")).toBe(true);
});

it("labels source fidelity separately from Inner Lens normalization", () => {
  for (const filename of normalizationFiles) {
    const text = readFileSync(filename, "utf8");
    expect(text).toMatch(/owner-attested repository content/i);
    expect(text).toMatch(/does not attest Inner Lens normalization/i);
  }
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/standards/method-activation.test.ts test/plugin/skills.test.ts`

Expected: FAIL until normalization documents record the new boundary.

- [ ] **Step 3: Update provenance wording**

For each normalization register, state that the complete pinned repository content is privately owner-attested, while every adopt/conditionalize/separate/exclude decision is an Inner Lens decision requiring independent review. Do not add owner names or message details. Preserve all current quarantine and cross-school isolation decisions.

- [ ] **Step 4: Verify no accidental activation or Skill claim**

Run: `npm run generate:omds && npm run generate:runtime-manifest && npm run generate:skills && npx vitest run test/standards/method-activation.test.ts test/plugin/skills.test.ts`

Expected: PASS; all method activation states remain unavailable and generated Skills remain limitations-only.

- [ ] **Step 5: Commit**

```bash
git add standards/references/liuyao/johnson-methodology.md standards/references/bazi/jinchenma94-normalization.md standards/references/ziwei/linden-normalization.md standards/activation/method-activation.yaml test/standards/method-activation.test.ts test/plugin/skills.test.ts src/standards/generated skills
git commit -m "docs: separate source fidelity from normalization"
```

---

### Task 5: Update Plan 3 and Plan 4 activation tasks

**Files:**
- Modify: `docs/superpowers/plans/2026-09-01-inner-lens-liuyao-bazi-full-capability.md`
- Modify: `docs/superpowers/plans/2026-09-01-inner-lens-ziwei-full-capability.md`
- Modify: `docs/superpowers/plans/2026-09-01-inner-lens-integration-release.md`
- Modify: `docs/superpowers/specs/2026-09-01-inner-lens-full-upgrade-design.md`

**Interfaces:**
- Consumes: completed attestation authority gate from Tasks 1–4.
- Produces: executable Plan 3/4 Task 1 instructions with no external owner-review blocker; Plan 5 remains the full interpretation release.

- [ ] **Step 1: Replace obsolete dependencies**

In Plan 3 and Plan 4 headers, replace “two-review” and “domain-owner approval” with: exact owner-attested method-authority locator plus one approved `normalization-safety-review`. Preserve independent temporal-oracle requirements.

- [ ] **Step 2: Rewrite Plan 3 Task 1 acceptance**

Require Liuyao/Bazi claim rules to cite scoped authority records, exact vendored locators, allowed observations, prerequisites, counterchecks, prohibited conclusions, and one independent review. Remove instructions to contact or invent domain owners. Keep absent or unsafe meanings unavailable.

- [ ] **Step 3: Rewrite Plan 4 Task 1 acceptance**

Apply the same gate to Zhongzhou. Preserve quarantine of Linden auxiliary-school material and require iztro `algorithm: "zhongzhou"` provenance for calculation compatibility.

- [ ] **Step 4: Preserve the release distinction**

Update Plan 5 to identify itself as the first `full-interpretation` release and to treat `0.3.0` Foundation Private Beta as the rollback-compatible predecessor, not as proof that any method or temporal capability is active.

- [ ] **Step 5: Run documentation consistency checks**

Run: `rg -n "two-review|domain-owner review|No partial public release|sole public release" docs/superpowers && rg -n "foundation-private-beta|normalization-safety-review|owner-attested" docs/superpowers`

Expected: obsolete requirements do not remain in the active five-plan path; the replacement terms appear in the design and affected plans.

- [ ] **Step 6: Commit**

```bash
git add docs/superpowers/specs/2026-09-01-inner-lens-full-upgrade-design.md docs/superpowers/plans/2026-09-01-inner-lens-liuyao-bazi-full-capability.md docs/superpowers/plans/2026-09-01-inner-lens-ziwei-full-capability.md docs/superpowers/plans/2026-09-01-inner-lens-integration-release.md
git commit -m "docs: rebase capability plans on owner attestations"
```

---

### Task 6: Close authority conformance and compatibility impact

**Files:**
- Modify: `scripts/generate-omds.ts`
- Modify: `scripts/generate-compatibility-manifest.ts`
- Modify: `scripts/check-plugin-package.ts`
- Modify: `.github/workflows/conformance.yml`
- Modify: `test/plugin/ci-conformance.test.ts`
- Modify: `test/plugin/package-check.test.ts`
- Modify: `docs/private-beta-implementation-status.md`

**Interfaces:**
- Consumes: attestation schema/register, source register, method activation registry, generated Skills and runtime manifest.
- Produces: one composed conformance gate that detects private-data leakage, stale attestations, authority drift, generated drift, and accidental activation.

- [ ] **Step 1: Write failing composed-gate tests**

```ts
it("fails when a source revision changes without a new attestation", () => {
  expect(runConformance(fixtureWithUpstreamRevisionDrift())).toMatchObject({ exitCode: 1 });
});

it("keeps attestation metadata out of Worker and Plugin generated output", () => {
  expect(workerBundleText()).not.toMatch(/evidenceCustodian|repository-content-owner-confirmed/);
  expect(generatedSkillText()).not.toMatch(/evidenceCustodian|repository-content-owner-confirmed/);
});
```

- [ ] **Step 2: Run and verify RED**

Run: `npx vitest run test/plugin/ci-conformance.test.ts test/plugin/package-check.test.ts`

Expected: FAIL because the composed gate does not yet validate attestations or leakage.

- [ ] **Step 3: Add deterministic checks**

Make OMDS generation load and validate the attestation register before source/method generation. Make compatibility generation include only the effect of activation state, not private metadata. Make the package checker reject attestation field names or the attestation YAML inside distributed Plugin content. Add `npx tsx scripts/check-private-owner-attestations.ts` to CI before generation drift checks.

- [ ] **Step 4: Run the complete gate**

Run: `npm ci && npm run check:conformance && npx tsx scripts/sync-liuyao-oracles.ts --check && git diff --exit-code && git diff --check`

Expected: PASS from a clean install; no generated drift and no private metadata in bundles.

- [ ] **Step 5: Record status and commit**

Document that private owner attestation removes the external per-card source-fidelity blocker but does not activate methods, prove calculations, or complete temporal schemas.

```bash
git add scripts/generate-omds.ts scripts/generate-compatibility-manifest.ts scripts/check-plugin-package.ts .github/workflows/conformance.yml test/plugin/ci-conformance.test.ts test/plugin/package-check.test.ts docs/private-beta-implementation-status.md
git commit -m "test: enforce owner-attestation conformance"
```

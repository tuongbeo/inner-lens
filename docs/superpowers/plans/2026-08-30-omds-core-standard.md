# OMDS Core Standard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Establish the Open Metaphysics Definition Standard (OMDS) inside Inner Lens with stable canonical IDs, machine-validated schemas, pinned provenance, first-class school profiles, and method cards that describe reasoning procedure without storing interpretations.

**Architecture:** OMDS source artifacts live under `standards/` as JSON/YAML that humans can review. A build-time generator validates those artifacts and emits typed, immutable TypeScript under `src/standards/generated/`; the Cloudflare runtime imports only generated TypeScript and never reads the filesystem. This plan defines contracts only: deterministic calculators produce facts, Skills consume method cards, and ChatGPT performs interpretation.

**Tech Stack:** TypeScript 5.7, Node.js 20+, Zod 3.24, AJV 8, YAML 2, Vitest 3, Cloudflare Workers

**Spec:** `docs/architecture.md`

## Global Constraints

- Preserve the stateless request flow `ChatGPT -> MCP tool -> input validation -> InsightService -> CalculatorPort -> structured result -> ChatGPT`.
- Do not add an interpretation corpus, vector database, server-side LLM, statistical evaluation corpus, persistence, accounts, or sessions.
- Canonical IDs are language-neutral, lowercase, dot-separated, immutable identifiers; labels and aliases are data, never identity.
- Every school-specific assertion must name exactly one `schoolProfileId`; unresolved disagreements remain parallel views and are never majority-voted.
- Runtime code may import generated TypeScript only; YAML parsing, AJV validation, and source synchronization are development/build operations.
- Every task follows red-green-refactor TDD and ends with a focused commit.

## Dependency Position

This is plan 1 of 4. Plans 2-4 consume the exact interfaces introduced here:

```text
OMDS core
  -> Liuyao pilot
    -> Bazi + Ziwei method packs
      -> OpenAI Plugin integration and conformance
```

## File Map

| Path | Responsibility |
| --- | --- |
| `standards/schemas/*.schema.json` | Reviewable JSON Schema contracts for OMDS artifacts |
| `standards/sources/source-register.yaml` | Pinned upstream identities, revisions, role, scope, and review status |
| `standards/registry/common/*.yaml` | Canonical common concepts shared by all systems |
| `standards/schools/*.yaml` | First-class, versioned school profiles and mixing rules |
| `standards/method-cards/*.yaml` | Procedural reasoning cards with fact requirements and safety bounds |
| `src/standards/types.ts` | Runtime-safe OMDS TypeScript contracts |
| `src/standards/canonical-id.ts` | Canonical ID parser and constructor |
| `src/standards/catalog.ts` | Read-only lookup API over generated artifacts |
| `src/standards/generated/omds-catalog.ts` | Deterministic generated catalog committed to Git |
| `scripts/generate-omds.ts` | Build-time loader, validator, uniqueness checker, and code generator |
| `test/standards/*.test.ts` | Schema, generator, catalog, and invariant tests |

---

### Task 1: Add OMDS build dependencies and scripts

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Create: `test/standards/tooling.test.ts`

**Interfaces:**
- Consumes: existing `npm run build`, `npm run test`, and `npm run check` scripts.
- Produces: `npm run generate:omds`, `npm run check:omds`, and dev dependencies `ajv@^8.17.1`, `ajv-formats@^3.0.1`, `yaml@^2.8.1`, `tsx@^4.20.5`.

- [ ] **Step 1: Write the failing tooling contract test**

```ts
import { describe, expect, it } from "vitest";
import packageJson from "../../package.json";

describe("OMDS tooling", () => {
  it("generates and validates OMDS before the normal project check", () => {
    expect(packageJson.scripts["generate:omds"]).toBe("tsx scripts/generate-omds.ts --write");
    expect(packageJson.scripts["check:omds"]).toBe("tsx scripts/generate-omds.ts --check");
    expect(packageJson.scripts.check).toBe("npm run check:omds && npm run build && npm run test");
  });
});
```

- [ ] **Step 2: Run the test and verify the missing scripts fail**

Run: `npm test -- test/standards/tooling.test.ts`

Expected: FAIL because `generate:omds` and `check:omds` are undefined.

- [ ] **Step 3: Install exact dependency ranges and update scripts**

Run:

```bash
npm install --save-dev ajv@^8.17.1 ajv-formats@^3.0.1 yaml@^2.8.1 tsx@^4.20.5
npm pkg set 'scripts.generate:omds=tsx scripts/generate-omds.ts --write'
npm pkg set 'scripts.check:omds=tsx scripts/generate-omds.ts --check'
npm pkg set 'scripts.check=npm run check:omds && npm run build && npm run test'
```

- [ ] **Step 4: Run the focused test**

Run: `npm test -- test/standards/tooling.test.ts`

Expected: PASS with one tooling contract test.

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json test/standards/tooling.test.ts
git commit -m "build: add OMDS validation tooling"
```

### Task 2: Define canonical ID and OMDS TypeScript contracts

**Files:**
- Create: `src/standards/canonical-id.ts`
- Create: `src/standards/types.ts`
- Create: `test/standards/canonical-id.test.ts`

**Interfaces:**
- Consumes: `InsightSystem` from `src/core/contracts.ts`.
- Produces: `CanonicalId`, `parseCanonicalId(value: string): CanonicalId`, `makeCanonicalId(system, kind, slug): CanonicalId`, `SourceRef`, `DefinitionRecord`, `SchoolProfile`, `MethodCard`, and `OmdsCatalogData`.

- [ ] **Step 1: Write failing canonical ID tests**

```ts
import { describe, expect, it } from "vitest";
import { makeCanonicalId, parseCanonicalId } from "../../src/standards/canonical-id.js";

describe("canonical IDs", () => {
  it("accepts stable dot-separated IDs", () => {
    expect(parseCanonicalId("liuyao.relation.parents")).toBe("liuyao.relation.parents");
    expect(makeCanonicalId("ziwei", "star", "ju-men")).toBe("ziwei.star.ju-men");
  });

  it.each(["Ziwei.star.jumen", "bazi..jia", "liuyao.role.world!", "star.jumen"])(
    "rejects %s",
    (value) => expect(() => parseCanonicalId(value)).toThrow(`Invalid canonical ID: ${value}`),
  );
});
```

- [ ] **Step 2: Run the focused test and verify import failure**

Run: `npm test -- test/standards/canonical-id.test.ts`

Expected: FAIL because `src/standards/canonical-id.ts` does not exist.

- [ ] **Step 3: Implement the parser and the shared contracts**

```ts
// src/standards/canonical-id.ts
import type { InsightSystem } from "../core/contracts.js";

export type CanonicalId = string & { readonly __canonicalId: unique symbol };
const CANONICAL_ID = /^(common|bazi|ziwei|liuyao)\.[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)+$/;

export function parseCanonicalId(value: string): CanonicalId {
  if (!CANONICAL_ID.test(value)) throw new Error(`Invalid canonical ID: ${value}`);
  return value as CanonicalId;
}

export function makeCanonicalId(system: InsightSystem | "common", kind: string, slug: string): CanonicalId {
  return parseCanonicalId(`${system}.${kind}.${slug}`);
}
```

Define the following exact contracts in `src/standards/types.ts`:

```ts
import type { InsightSystem } from "../core/contracts.js";
import type { CanonicalId } from "./canonical-id.js";

export type ReviewStatus = "proposed" | "source-checked" | "cross-validated" | "deprecated";
export type RuleStatus = "core" | "school-specific" | "interpretive-extension" | "experimental";

export interface SourceRef {
  sourceId: string;
  locator: string;
  revision: string;
  note: string;
}

export interface DefinitionRecord {
  id: CanonicalId;
  system: InsightSystem | "common";
  kind: string;
  labels: Record<string, string>;
  aliases: Record<string, string[]>;
  status: ReviewStatus;
  sources: SourceRef[];
}

export interface SchoolProfile {
  id: CanonicalId;
  system: InsightSystem;
  version: 1;
  primaryMethods: CanonicalId[];
  optionalMethods: CanonicalId[];
  prohibitedMixing: CanonicalId[];
  disputes: Array<{ topic: CanonicalId; position: string; unresolved: boolean }>;
  sources: SourceRef[];
}

export interface MethodCard {
  id: CanonicalId;
  system: InsightSystem;
  schoolProfileId: CanonicalId;
  version: 1;
  topic: string;
  status: RuleStatus;
  requires: CanonicalId[];
  workflow: string[];
  supportingIndicators: CanonicalId[];
  counterIndicators: CanonicalId[];
  prohibitedInferences: string[];
  outputSections: string[];
  sources: SourceRef[];
}

export interface OmdsCatalogData {
  definitions: DefinitionRecord[];
  schools: SchoolProfile[];
  methodCards: MethodCard[];
}
```

- [ ] **Step 4: Run unit tests and type-check**

Run: `npm test -- test/standards/canonical-id.test.ts && npm run build`

Expected: both commands PASS.

- [ ] **Step 5: Commit**

```bash
git add src/standards/canonical-id.ts src/standards/types.ts test/standards/canonical-id.test.ts
git commit -m "feat: define OMDS canonical contracts"
```

### Task 3: Add JSON Schemas for definitions, schools, and method cards

**Files:**
- Create: `standards/schemas/source-ref.schema.json`
- Create: `standards/schemas/definition.schema.json`
- Create: `standards/schemas/school-profile.schema.json`
- Create: `standards/schemas/method-card.schema.json`
- Create: `test/standards/schema-contracts.test.ts`

**Interfaces:**
- Consumes: field names and enums from `src/standards/types.ts`.
- Produces: JSON Schema 2020-12 documents with `$id` values `https://inner.lens/omds/schemas/{source-ref|definition|school-profile|method-card}.schema.json`.

- [ ] **Step 1: Write a failing schema meta-validation test**

```ts
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import { describe, expect, it } from "vitest";

const schemaNames = ["source-ref", "definition", "school-profile", "method-card"] as const;

describe("OMDS JSON Schemas", () => {
  it.each(schemaNames)("%s is a strict JSON Schema 2020-12 document", (name) => {
    const schema = JSON.parse(readFileSync(`standards/schemas/${name}.schema.json`, "utf8"));
    const ajv = new Ajv2020({ strict: true });
    expect(() => ajv.compile(schema)).not.toThrow();
    expect(schema.additionalProperties).toBe(false);
  });
});
```

- [ ] **Step 2: Run the test and verify missing schemas fail**

Run: `npm test -- test/standards/schema-contracts.test.ts`

Expected: FAIL with `ENOENT` for `standards/schemas/source-ref.schema.json`.

- [ ] **Step 3: Create all four complete schemas**

Use `$defs.canonicalId` with this exact pattern in each root schema:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$defs": {
    "canonicalId": {
      "type": "string",
      "pattern": "^(common|bazi|ziwei|liuyao)\\.[a-z0-9]+(?:-[a-z0-9]+)*(?:\\.[a-z0-9]+(?:-[a-z0-9]+)*)+$"
    }
  }
}
```

Set `required` to every non-optional TypeScript field, `additionalProperties: false` at every object level, `uniqueItems: true` for ID arrays, `minItems: 1` for `sources`, `requires`, `workflow`, `prohibitedInferences`, and `outputSections`, and copy all enum literals exactly from `src/standards/types.ts`. Reference `source-ref.schema.json` with its absolute `$id`, not a filesystem-relative reference.

- [ ] **Step 4: Run schema and TypeScript checks**

Run: `npm test -- test/standards/schema-contracts.test.ts && npm run build`

Expected: PASS with four schema cases and no TypeScript errors.

- [ ] **Step 5: Commit**

```bash
git add standards/schemas test/standards/schema-contracts.test.ts
git commit -m "feat: add OMDS artifact schemas"
```

### Task 4: Create the pinned source register

**Files:**
- Create: `standards/sources/source-register.yaml`
- Create: `standards/schemas/source-register.schema.json`
- Create: `test/standards/source-register.test.ts`

**Interfaces:**
- Consumes: `source-ref.schema.json` conventions.
- Produces: unique `sourceId` entries with `repository`, 40-character `revision`, `role`, `scope`, `upstreamStatus`, and `reviewStatus`.

- [ ] **Step 1: Write the failing source-register test**

```ts
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";

describe("OMDS source register", () => {
  it("pins every adopted upstream to a full Git revision", () => {
    const register = parse(readFileSync("standards/sources/source-register.yaml", "utf8"));
    expect(register.sources).toHaveLength(7);
    expect(new Set(register.sources.map((source: { sourceId: string }) => source.sourceId)).size).toBe(7);
    for (const source of register.sources) expect(source.revision).toMatch(/^[0-9a-f]{40}$/);
  });
});
```

- [ ] **Step 2: Run the test and verify the register is absent**

Run: `npm test -- test/standards/source-register.test.ts`

Expected: FAIL with `ENOENT` for `standards/sources/source-register.yaml`.

- [ ] **Step 3: Add the complete register with current pinned revisions**

```yaml
version: 1
sources:
  - sourceId: yaomancy-liuyao-engine
    repository: https://github.com/yaomancy/liuyao-engine
    revision: 53291663a4c733c4cbdfa174a8d3075475c07fd3
    role: calculation-oracle
    scope: liuyao deterministic chart facts and JSON contract
    upstreamStatus: maintained
    reviewStatus: proposed
  - sourceId: yigram-najia-rules
    repository: https://github.com/AdrienSterling/yigram-najia-rules
    revision: 0bb53f14c1cd379afeeccaa5a3dbb8531686ffe9
    role: static-tables
    scope: najia palace six-relatives shi-ying and use-spirit tables
    upstreamStatus: unaudited-draft
    reviewStatus: proposed
  - sourceId: bopo-najia
    repository: https://github.com/bopo/najia
    revision: 9cf119169d7eb8e48febc05274aebf3f7106d647
    role: differential-oracle
    scope: independent najia palace six-relatives six-spirits and shi-ying implementation
    upstreamStatus: maintained
    reviewStatus: proposed
  - sourceId: johnson-liuyao-divination
    repository: https://github.com/Johnson-Jia/liuyao-divination
    revision: 1a5a78b513c0e7b46dfb29f74043bcf978c32a3e
    role: methodology-reference
    scope: question classification use-spirit strength moving-lines combinations tomb-storage and timing
    upstreamStatus: maintained
    reviewStatus: proposed
  - sourceId: jinchenma94-bazi-skill
    repository: https://github.com/jinchenma94/bazi-skill
    revision: 112a5d84cd1a001a0038cafca3be68d93e4c0cc9
    role: methodology-reference
    scope: Bazi workflow reference taxonomy and deterministic tables
    upstreamStatus: maintained
    reviewStatus: proposed
  - sourceId: linden-ziwei-doushu-skill
    repository: https://github.com/Linden-TR/ziwei-doushu-skill
    revision: a842dd65dabdc4ce42ec9688b88ae876858a9977
    role: methodology-reference
    scope: Zhongzhou-first Ziwei workflow taxonomy and patterns
    upstreamStatus: maintained
    reviewStatus: proposed
  - sourceId: iztro
    repository: https://github.com/SylarLong/iztro
    revision: 1ba89cca577c6d5d46754d6f49b6b51467c577d1
    role: calculation-library
    scope: Ziwei chart structure stars palaces transformations and timing
    upstreamStatus: maintained
    reviewStatus: proposed
```

Create `source-register.schema.json` with these exact enums: `role` is one of `calculation-oracle`, `static-tables`, `differential-oracle`, `methodology-reference`, `calculation-library`; `upstreamStatus` is one of `maintained`, `unaudited-draft`, `archived`; `reviewStatus` is one of `proposed`, `source-checked`, `cross-validated`, `rejected`. Set `minItems: 1`; uniqueness is enforced by the generator in Task 6.

- [ ] **Step 4: Run the focused test**

Run: `npm test -- test/standards/source-register.test.ts`

Expected: PASS with seven unique pinned sources.

- [ ] **Step 5: Commit**

```bash
git add standards/sources standards/schemas/source-register.schema.json test/standards/source-register.test.ts
git commit -m "docs: register pinned OMDS sources"
```

### Task 5: Seed common definitions, school profiles, and one method-card fixture

**Files:**
- Create: `standards/registry/common/five-elements.yaml`
- Create: `standards/registry/common/heavenly-stems.yaml`
- Create: `standards/registry/common/earthly-branches.yaml`
- Create: `standards/schools/liuyao-jingfang-zengshan-v1.yaml`
- Create: `standards/schools/bazi-ziping-structure-v1.yaml`
- Create: `standards/schools/ziwei-zhongzhou-v1.yaml`
- Create: `standards/method-cards/liuyao-question-contract-v1.yaml`
- Create: `test/standards/seed-artifacts.test.ts`

**Interfaces:**
- Consumes: all four schemas and source IDs from Tasks 3-4.
- Produces: canonical IDs for 5 elements, 10 stems, 12 branches, 3 school profiles, and `liuyao.method.question-contract.v1`.

- [ ] **Step 1: Write a failing seed-invariant test**

```ts
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";

const load = (path: string) => parse(readFileSync(path, "utf8"));

describe("OMDS seed artifacts", () => {
  it("defines complete common cycles and explicit school separation", () => {
    expect(load("standards/registry/common/five-elements.yaml").definitions).toHaveLength(5);
    expect(load("standards/registry/common/heavenly-stems.yaml").definitions).toHaveLength(10);
    expect(load("standards/registry/common/earthly-branches.yaml").definitions).toHaveLength(12);
    expect(load("standards/schools/bazi-ziping-structure-v1.yaml").prohibitedMixing).toContain(
      "bazi.method.useful-god.climate-adjustment",
    );
  });
});
```

- [ ] **Step 2: Run the test and verify seed files are absent**

Run: `npm test -- test/standards/seed-artifacts.test.ts`

Expected: FAIL on the first missing registry file.

- [ ] **Step 3: Add complete seed data**

Use these exact canonical ID sets:

```text
common.element.wood common.element.fire common.element.earth common.element.metal common.element.water
common.stem.jia common.stem.yi common.stem.bing common.stem.ding common.stem.wu
common.stem.ji common.stem.geng common.stem.xin common.stem.ren common.stem.gui
common.branch.zi common.branch.chou common.branch.yin common.branch.mao common.branch.chen common.branch.si
common.branch.wu common.branch.wei common.branch.shen common.branch.you common.branch.xu common.branch.hai
```

Each definition includes `labels` for `zh-Hant`, `zh-Hans`, `vi`, and `en`; an empty array is allowed per locale in `aliases`; `status: source-checked`; and at least one `SourceRef`. Use `sourceId: jinchenma94-bazi-skill` for common cycles, with a precise repository-relative locator and the pinned revision from Task 4.

Create school profiles with these exact IDs:

```text
liuyao.school.jingfang-zengshan.v1
bazi.school.ziping-structure.v1
ziwei.school.zhongzhou.v1
```

The Bazi profile must prohibit implicit mixing with `bazi.method.useful-god.balance`, `bazi.method.useful-god.climate-adjustment`, and `bazi.method.useful-god.bridging`. The Ziwei profile must prohibit `ziwei.method.qintian-sihua` unless explicitly activated. The Liuyao profile must require Jingfang Najia, eight-palace, Shi-Ying, use-spirit, month/day strength, and moving-change methods.

Create `liuyao.method.question-contract.v1` with workflow steps `classify-domain`, `identify-object`, `record-desired-outcome`, `record-counterparty`, `record-time-horizon`, and `record-decision-alternatives`; prohibit personality profiling and conclusions before use-spirit selection.

- [ ] **Step 4: Run seed and schema tests**

Run: `npm test -- test/standards/seed-artifacts.test.ts test/standards/schema-contracts.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add standards/registry/common standards/schools standards/method-cards test/standards/seed-artifacts.test.ts
git commit -m "feat: seed OMDS definitions and school profiles"
```

### Task 6: Build the deterministic OMDS generator

**Files:**
- Create: `scripts/generate-omds.ts`
- Create: `src/standards/generated/omds-catalog.ts`
- Create: `test/standards/generator.test.ts`

**Interfaces:**
- Consumes: `standards/**/*.yaml`, `standards/schemas/*.schema.json`, AJV, YAML.
- Produces: `generateCatalog(rootDir: string): OmdsCatalogData`, `renderCatalogModule(data: OmdsCatalogData): string`, CLI flags `--write` and `--check`, and generated export `omdsCatalogData`.

- [ ] **Step 1: Write failing generator tests**

```ts
import { describe, expect, it } from "vitest";
import { generateCatalog, renderCatalogModule } from "../../scripts/generate-omds.js";

describe("OMDS generator", () => {
  it("loads valid artifacts in canonical ID order", async () => {
    const catalog = await generateCatalog(process.cwd());
    const ids = catalog.definitions.map((entry) => entry.id);
    expect(ids).toEqual([...ids].sort());
    expect(catalog.schools.map((entry) => entry.id)).toContain("ziwei.school.zhongzhou.v1");
  });

  it("renders byte-stable TypeScript", async () => {
    const catalog = await generateCatalog(process.cwd());
    expect(renderCatalogModule(catalog)).toBe(renderCatalogModule(catalog));
  });
});
```

- [ ] **Step 2: Run the test and verify the generator import fails**

Run: `npm test -- test/standards/generator.test.ts`

Expected: FAIL because `scripts/generate-omds.ts` does not exist.

- [ ] **Step 3: Implement validation, invariants, and stable rendering**

The generator must perform these exact checks before rendering:

```ts
const allIds = [...definitions, ...schools, ...methodCards].map((entry) => entry.id);
if (new Set(allIds).size !== allIds.length) throw new Error("Duplicate canonical ID");

for (const card of methodCards) {
  if (!schools.some((school) => school.id === card.schoolProfileId)) {
    throw new Error(`Unknown schoolProfileId ${card.schoolProfileId} in ${card.id}`);
  }
}
```

Compile all schemas with AJV 2020 in strict mode and `ajv-formats`. Walk registry, school, and method-card directories in lexicographic order. Parse YAML, validate each artifact against the correct schema, parse every ID through `parseCanonicalId`, recursively sort object keys, append one newline, and render:

```ts
import type { OmdsCatalogData } from "../types.js";

export const omdsCatalogData = /* stable JSON */ as unknown as OmdsCatalogData;
```

`--write` writes `src/standards/generated/omds-catalog.ts`. `--check` compares the rendered bytes with the committed file and exits non-zero with `OMDS generated catalog is stale; run npm run generate:omds` on mismatch.

- [ ] **Step 4: Generate and verify the catalog**

Run: `npm run generate:omds && npm test -- test/standards/generator.test.ts && npm run check:omds`

Expected: generated file is created, both generator tests PASS, and check reports no drift.

- [ ] **Step 5: Commit**

```bash
git add scripts/generate-omds.ts src/standards/generated/omds-catalog.ts test/standards/generator.test.ts
git commit -m "feat: generate validated OMDS catalog"
```

### Task 7: Expose a read-only runtime catalog and close the architecture contract

**Files:**
- Create: `src/standards/catalog.ts`
- Create: `test/standards/catalog.test.ts`
- Modify: `docs/architecture.md`

**Interfaces:**
- Consumes: `omdsCatalogData`, `CanonicalId`, `DefinitionRecord`, `SchoolProfile`, `MethodCard`.
- Produces: `OmdsCatalog`, `createOmdsCatalog(data?: OmdsCatalogData): OmdsCatalog`, and singleton `omdsCatalog` with exact methods `getDefinition`, `getSchoolProfile`, `getMethodCard`, and `listMethodCards`.

- [ ] **Step 1: Write the failing catalog API test**

```ts
import { describe, expect, it } from "vitest";
import { omdsCatalog } from "../../src/standards/catalog.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";

describe("OMDS runtime catalog", () => {
  it("finds profiles and filters method cards without filesystem access", () => {
    const school = omdsCatalog.getSchoolProfile(parseCanonicalId("liuyao.school.jingfang-zengshan.v1"));
    expect(school.system).toBe("liuyao");
    expect(omdsCatalog.listMethodCards({ system: "liuyao", schoolProfileId: school.id })).toHaveLength(1);
  });

  it("fails closed for an unknown ID", () => {
    expect(() => omdsCatalog.getDefinition(parseCanonicalId("common.element.aether"))).toThrow(
      "Unknown OMDS definition: common.element.aether",
    );
  });
});
```

- [ ] **Step 2: Run the focused test and verify the catalog import fails**

Run: `npm test -- test/standards/catalog.test.ts`

Expected: FAIL because `src/standards/catalog.ts` does not exist.

- [ ] **Step 3: Implement immutable indexed lookup**

```ts
export interface OmdsCatalog {
  getDefinition(id: CanonicalId): DefinitionRecord;
  getSchoolProfile(id: CanonicalId): SchoolProfile;
  getMethodCard(id: CanonicalId): MethodCard;
  listMethodCards(filter: { system: InsightSystem; schoolProfileId: CanonicalId }): readonly MethodCard[];
}
```

Build private `Map` indexes once in `createOmdsCatalog`, freeze returned records and arrays, and throw `Unknown OMDS {kind}: {id}` instead of returning `undefined`. Do not import `node:fs`, `yaml`, or `ajv` anywhere under `src/`.

Append an `OMDS boundary` section to `docs/architecture.md` stating:

```text
OMDS standardizes calculated fact identities, provenance, school declarations, and reasoning procedure.
It does not contain prewritten interpretations, embeddings, user cases, outcome labels, or probability scores.
Calculators emit deterministic facts; Skills select method cards; ChatGPT reasons and writes the response.
```

- [ ] **Step 4: Run the complete plan gate**

Run: `npm run generate:omds && npm run check`

Expected: OMDS check, TypeScript build, and the full Vitest suite PASS.

- [ ] **Step 5: Commit**

```bash
git add src/standards/catalog.ts test/standards/catalog.test.ts docs/architecture.md
git commit -m "feat: expose immutable OMDS catalog"
```

## Plan 1 Completion Gate

Run:

```bash
npm ci
npm run generate:omds
npm run check
git diff --check
```

The plan is complete only when generated output is byte-stable, all source revisions are pinned, no duplicate canonical ID exists, all school references resolve, no runtime module imports filesystem/YAML/AJV, and the full existing suite remains green.

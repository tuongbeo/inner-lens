# Liuyao Deterministic Pilot Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver a production Liuyao calculator that emits canonical, interpretation-free facts and a substantive Jingfang-Zengshan method pack, cross-checked against Yaomancy, YiGram, and Bopo and informed by Johnson-Jia methodology.

**Architecture:** Keep the existing `CalculatorPort` and replace the minimal hexagram-only internals with focused pure TypeScript modules for cast normalization, palace/Najia, Six Relations, Six Spirits, Shi-Ying, hidden lines, Xun Kong, and month/day strength markers. Checked-in fixtures generated from pinned upstream revisions are development oracles; no Python process or network call runs in production. Method cards remain OMDS artifacts consumed by Skills later, never executable server-side interpretation rules.

**Tech Stack:** TypeScript 5.7, lunar-typescript 1.8, Zod 3.24, Vitest 3, OMDS generated catalog, Cloudflare Workers

**Spec:** `docs/superpowers/plans/2026-08-30-omds-core-standard.md`

## Global Constraints

- Complete plan 1 and merge its interfaces before starting this plan.
- Preserve `CalculatorPort.calculate(request): Promise<CalculationResult>` and bottom-to-top line order.
- Add `castAt` and `timezone` only as explicit Liuyao input; never infer the casting timestamp from server time.
- YiGram data remains labeled `upstream-unaudited-draft` until Inner Lens source review changes its own status.
- Yaomancy and Bopo are independent oracles; disagreement creates a checked-in dispute fixture and fails conformance, never a majority vote.
- Do not emit auspiciousness, predictions, certainty, advice, prewritten interpretations, or prose conclusions from calculator modules.
- Do not run Python, clone repositories, or access the network in runtime or normal CI.

## Dependency Position

This is plan 2 of 4. It consumes OMDS core and establishes the first complete pattern that plan 3 repeats for Bazi and Ziwei.

## File Map

| Path | Responsibility |
| --- | --- |
| `src/calculators/liuyao/*.ts` | Small deterministic calculation units |
| `src/calculators/liuyao-calculator.ts` | `CalculatorPort` orchestration only |
| `standards/registry/liuyao/*.yaml` | Canonical Liuyao definitions and reviewed tables |
| `standards/method-cards/liuyao/*.yaml` | Jingfang-Zengshan reasoning workflow |
| `conformance/liuyao/oracles/*.json` | Checked-in outputs from pinned external implementations |
| `scripts/sync-liuyao-oracles.ts` | Explicit developer-only oracle refresh command |
| `test/liuyao/*.test.ts` | Module, contract, differential, and no-interpretation tests |

---

### Task 1: Extend the Liuyao request and result contracts

**Files:**
- Modify: `src/core/contracts.ts`
- Create: `src/calculators/liuyao/types.ts`
- Modify: `src/tools/liuyao.ts`
- Create: `test/liuyao/contracts.test.ts`

**Interfaces:**
- Consumes: `CanonicalId`, `SourceRef`, and existing `LiuyaoLineValue`.
- Produces: `LiuyaoDetails.castAt?: string`, `LiuyaoDetails.timezone?: string`, `LiuyaoReading`, `LiuyaoLineFact`, `HexagramFact`, `GanzhiContext`, and canonical tool input fields.

- [ ] **Step 1: Write the failing contract test**

```ts
import { describe, expect, it } from "vitest";
import { calculateLiuyao } from "../../src/tools/liuyao.js";

describe("Liuyao contract", () => {
  it("returns a versioned canonical fact envelope", async () => {
    const response = await calculateLiuyao({
      lines: [7, 7, 7, 7, 7, 7],
      castAt: "2026-08-30T14:30:00+07:00",
      timezone: "Asia/Ho_Chi_Minh",
    });
    expect(response.structuredContent).toMatchObject({
      system: "liuyao",
      schemaVersion: "omds.liuyao-reading.v1",
      schoolProfileId: "liuyao.school.jingfang-zengshan.v1",
      lineOrder: "bottom-to-top",
    });
  });
});
```

- [ ] **Step 2: Run the test and verify the old result shape fails**

Run: `npm test -- test/liuyao/contracts.test.ts`

Expected: FAIL because `schemaVersion` and `schoolProfileId` are absent.

- [ ] **Step 3: Define exact canonical fact types and input validation**

```ts
export interface LiuyaoLineFact {
  position: 1 | 2 | 3 | 4 | 5 | 6;
  value: LiuyaoLineValue;
  polarityId: CanonicalId;
  changing: boolean;
  stemId: CanonicalId;
  branchId: CanonicalId;
  elementId: CanonicalId;
  relationId: CanonicalId;
  spiritId: CanonicalId;
  roleIds: CanonicalId[];
  stateIds: CanonicalId[];
  hiddenLine: HiddenLineFact | null;
}

export interface HiddenLineFact {
  sourcePosition: 1 | 2 | 3 | 4 | 5 | 6;
  stemId: CanonicalId;
  branchId: CanonicalId;
  elementId: CanonicalId;
  relationId: CanonicalId;
}

export interface GanzhiPillarFact {
  stemId: CanonicalId;
  branchId: CanonicalId;
}

export interface GanzhiContext {
  year: GanzhiPillarFact;
  month: GanzhiPillarFact;
  day: GanzhiPillarFact;
  hour: GanzhiPillarFact;
  voidBranchIds: [CanonicalId, CanonicalId];
}

export interface HexagramFact {
  id: CanonicalId;
  kingWenNumber: number;
  binary: string;
  lowerTrigramId: CanonicalId;
  upperTrigramId: CanonicalId;
  palaceId: CanonicalId;
  palaceElementId: CanonicalId;
  generationId: CanonicalId;
  worldLine: 1 | 2 | 3 | 4 | 5 | 6;
  responseLine: 1 | 2 | 3 | 4 | 5 | 6;
}

export interface LiuyaoReading extends CalculationResult {
  system: "liuyao";
  schemaVersion: "omds.liuyao-reading.v1";
  schoolProfileId: CanonicalId;
  lineOrder: "bottom-to-top";
  primary: HexagramFact;
  changed: HexagramFact | null;
  lines: LiuyaoLineFact[];
  ganzhi: GanzhiContext | null;
  provenance: SourceRef[];
}
```

At the same time, replace the old required `rawProfile` field in `CalculationResult` with this additive migration base so Bazi and Ziwei continue compiling until plan 3 migrates them:

```ts
export interface CalculationResult extends Record<string, unknown> {
  system: InsightSystem;
  schemaVersion?: string;
  schoolProfileId?: CanonicalId;
  rawProfile?: Record<string, unknown>;
  display?: Record<string, unknown>;
  assumptions: string[];
  provenance?: SourceRef[];
}
```

`LiuyaoReading` makes `schemaVersion`, `schoolProfileId`, and `provenance` required and does not populate `rawProfile`. Plan 3 makes the same fields required for Bazi/Ziwei and removes their legacy `rawProfile` use after their adapters are complete.

Add ISO datetime validation with `z.string().datetime({ offset: true })`; require `timezone` when `castAt` is supplied and reject a lone timezone. Preserve the optional question as echoed context only.

- [ ] **Step 4: Run the focused test and existing transport tests**

Run: `npm test -- test/liuyao/contracts.test.ts test/liuyao-calculator.test.ts test/http.test.ts`

Expected: new contract test and existing Liuyao/HTTP tests PASS after adapting their assertions to the canonical envelope.

- [ ] **Step 5: Commit**

```bash
git add src/core/contracts.ts src/calculators/liuyao/types.ts src/tools/liuyao.ts test/liuyao/contracts.test.ts test/liuyao-calculator.test.ts test/http.test.ts
git commit -m "feat: define canonical Liuyao reading contract"
```

### Task 2: Import and normalize YiGram static tables

**Files:**
- Create: `standards/vendor/liuyao/yigram-tables.json`
- Create: `standards/registry/liuyao/hexagrams.yaml`
- Create: `standards/registry/liuyao/trigrams.yaml`
- Create: `standards/registry/liuyao/relations.yaml`
- Create: `standards/registry/liuyao/roles-states.yaml`
- Create: `scripts/import-yigram-tables.ts`
- Create: `test/liuyao/static-tables.test.ts`

**Interfaces:**
- Consumes: YiGram `tables.json` at revision `0bb53f14c1cd379afeeccaa5a3dbb8531686ffe9`.
- Produces: `importYigramTables(input: unknown): OmdsLiuyaoStaticData`, 64 canonical hexagrams, 8 trigrams, 5 line-relation categories, world/response roles, and generation/state IDs.

- [ ] **Step 1: Check in the pinned source file and write a failing importer test**

Fetch once during implementation:

```bash
curl --fail --location https://raw.githubusercontent.com/AdrienSterling/yigram-najia-rules/0bb53f14c1cd379afeeccaa5a3dbb8531686ffe9/tables.json --output standards/vendor/liuyao/yigram-tables.json
```

Then write:

```ts
import source from "../../standards/vendor/liuyao/yigram-tables.json";
import { describe, expect, it } from "vitest";
import { importYigramTables } from "../../scripts/import-yigram-tables.js";

describe("YiGram table importer", () => {
  it("normalizes all 64 hexagrams without upgrading audit status", () => {
    const result = importYigramTables(source);
    expect(result.hexagrams).toHaveLength(64);
    expect(result.auditStatus).toBe("upstream-unaudited-draft");
    expect(result.hexagrams.find((item) => item.id === "liuyao.hexagram.01")).toMatchObject({
      palaceId: "liuyao.palace.qian",
      worldLine: 6,
      responseLine: 3,
    });
  });
});
```

- [ ] **Step 2: Run the test and verify the importer is missing**

Run: `npm test -- test/liuyao/static-tables.test.ts`

Expected: FAIL because `scripts/import-yigram-tables.ts` does not exist.

- [ ] **Step 3: Implement strict import and emit reviewable OMDS YAML**

Define the importer result before implementing the mappings:

```ts
export interface OmdsLiuyaoStaticData {
  sourceId: "yigram-najia-rules";
  revision: "0bb53f14c1cd379afeeccaa5a3dbb8531686ffe9";
  auditStatus: "upstream-unaudited-draft";
  hexagrams: HexagramFact[];
  definitions: DefinitionRecord[];
  najiaByTrigram: Record<string, Array<{ stemId: CanonicalId; branchId: CanonicalId; elementId: CanonicalId }>>;
}
```

Reject missing `version`, `audit_status`, any non-binary six-character key, duplicate King Wen number, invalid world/response distance, or unknown branch. Map hexagrams to zero-padded IDs `liuyao.hexagram.01` through `liuyao.hexagram.64`; map relations to `parents`, `siblings`, `offspring`, `wealth`, and `official-ghost`, retaining any upstream neutral/self marker as its own canonical definition. Generate YAML in canonical ID order and attach the pinned `SourceRef` to every record.

- [ ] **Step 4: Run importer, OMDS generation, and the focused test**

Run: `npx tsx scripts/import-yigram-tables.ts --write && npm run generate:omds && npm test -- test/liuyao/static-tables.test.ts && npm run check:omds`

Expected: importer test PASS, exactly 64 hexagrams are generated, and OMDS has no stale output.

- [ ] **Step 5: Commit**

```bash
git add standards/vendor/liuyao standards/registry/liuyao scripts/import-yigram-tables.ts test/liuyao/static-tables.test.ts src/standards/generated/omds-catalog.ts
git commit -m "feat: import reviewed Liuyao static tables"
```

### Task 3: Split and implement palace, Najia, Shi-Ying, and Six Relations

**Files:**
- Create: `src/calculators/liuyao/hexagrams.ts`
- Create: `src/calculators/liuyao/najia.ts`
- Create: `src/calculators/liuyao/relations.ts`
- Create: `src/calculators/liuyao/assemble-lines.ts`
- Modify: `src/calculators/liuyao-calculator.ts`
- Create: `test/liuyao/najia.test.ts`

**Interfaces:**
- Consumes: six normalized line values and generated OMDS Liuyao tables.
- Produces: `deriveHexagrams(lines): { primary: HexagramFact; changed: HexagramFact | null }`, `assignNajia(hexagram, dayStemId): NajiaAssignment[]`, `deriveRelation(palaceElementId, lineElementId): CanonicalId`, and `assembleLines(input): LiuyaoLineFact[]`.

- [ ] **Step 1: Write failing landmark tests**

```ts
import { describe, expect, it } from "vitest";
import { deriveHexagrams } from "../../src/calculators/liuyao/hexagrams.js";

describe("Jingfang palace and Shi-Ying", () => {
  it.each([
    [[7, 7, 7, 7, 7, 7], "liuyao.hexagram.01", 6, 3],
    [[7, 7, 7, 8, 8, 8], "liuyao.hexagram.11", 3, 6],
  ] as const)("maps %j", (lines, id, worldLine, responseLine) => {
    expect(deriveHexagrams([...lines])).toMatchObject({ primary: { id, worldLine, responseLine } });
  });
});
```

- [ ] **Step 2: Run the test and verify module absence**

Run: `npm test -- test/liuyao/najia.test.ts`

Expected: FAIL because `hexagrams.ts` does not exist.

- [ ] **Step 3: Implement focused pure modules**

Use this exact assignment type:

```ts
export interface NajiaAssignment {
  position: 1 | 2 | 3 | 4 | 5 | 6;
  stemId: CanonicalId;
  branchId: CanonicalId;
  elementId: CanonicalId;
}
```

Move the current trigram/King Wen logic out of `liuyao-calculator.ts`. Perform all table lookup by canonical ID. Assign `liuyao.role.world` and `liuyao.role.response` using the primary hexagram positions. For changed-line Six Relations, follow the primary palace element; this prevents the historical Bopo bug where changed relations were derived from the changed hexagram palace.

The orchestrator becomes:

```ts
const { primary, changed } = deriveHexagrams(request.liuyao.lines);
const lines = assembleLines({ values: request.liuyao.lines, primary, changed, ganzhi });
return buildLiuyaoReading({ request, primary, changed, lines, ganzhi });
```

- [ ] **Step 4: Run module and regression tests**

Run: `npm test -- test/liuyao/najia.test.ts test/liuyao-calculator.test.ts`

Expected: PASS, including Qian and Tai Shi-Ying landmarks and existing changing-line behavior.

- [ ] **Step 5: Commit**

```bash
git add src/calculators/liuyao src/calculators/liuyao-calculator.ts test/liuyao/najia.test.ts test/liuyao-calculator.test.ts
git commit -m "feat: compute canonical Liuyao line facts"
```

### Task 4: Add explicit casting-time Ganzhi, Six Spirits, Xun Kong, hidden lines, and strength markers

**Files:**
- Create: `src/calculators/liuyao/ganzhi.ts`
- Create: `src/calculators/liuyao/six-spirits.ts`
- Create: `src/calculators/liuyao/hidden-lines.ts`
- Create: `src/calculators/liuyao/strength.ts`
- Create: `test/liuyao/ganzhi.test.ts`
- Create: `test/liuyao/advanced-facts.test.ts`

**Interfaces:**
- Consumes: explicit `castAt`, IANA timezone string, `lunar-typescript`, primary palace chart, and line branches.
- Produces: `computeGanzhiContext(castAt, timezone): GanzhiContext`, `spiritSequence(dayStemId): readonly CanonicalId[]`, `deriveHiddenLines(primary, visibleRelations): HiddenLineFact[]`, and `deriveStrengthStates(line, ganzhi): CanonicalId[]`.

- [ ] **Step 1: Write failing deterministic time tests**

```ts
import { describe, expect, it } from "vitest";
import { computeGanzhiContext } from "../../src/calculators/liuyao/ganzhi.js";

describe("Liuyao Ganzhi context", () => {
  it("computes the pinned Yaomancy example", () => {
    expect(computeGanzhiContext("2026-06-29T14:30:00+08:00", "Asia/Shanghai")).toMatchObject({
      year: { stemId: "common.stem.bing", branchId: "common.branch.wu" },
      month: { stemId: "common.stem.jia", branchId: "common.branch.wu" },
      day: { stemId: "common.stem.jia", branchId: "common.branch.xu" },
      hour: { stemId: "common.stem.xin", branchId: "common.branch.wei" },
      voidBranchIds: ["common.branch.shen", "common.branch.you"],
    });
  });
});
```

- [ ] **Step 2: Run and verify missing module failure**

Run: `npm test -- test/liuyao/ganzhi.test.ts`

Expected: FAIL because `ganzhi.ts` does not exist.

- [ ] **Step 3: Implement only deterministic markers**

Use `lunar-typescript` with the supplied offset-bearing instant; validate that the IANA timezone resolves and that its wall time matches the supplied offset at that instant. Six Spirits begin from the day stem according to the reviewed table. Xun Kong is a branch membership marker. Strength emits only canonical states such as `liuyao.state.month-supported`, `liuyao.state.month-broken`, `liuyao.state.day-supported`, `liuyao.state.day-clashed`, and `liuyao.state.void`; it does not combine them into a score or verdict. Hidden lines compare the palace base hexagram relations with visible relations and preserve their palace-derived Najia assignments.

- [ ] **Step 4: Run fact tests and the full Liuyao subset**

Run: `npm test -- test/liuyao/ganzhi.test.ts test/liuyao/advanced-facts.test.ts test/liuyao-calculator.test.ts`

Expected: PASS; the Yaomancy time example is exact and missing `castAt` yields `ganzhi: null` rather than server-time facts.

- [ ] **Step 5: Commit**

```bash
git add src/calculators/liuyao test/liuyao/ganzhi.test.ts test/liuyao/advanced-facts.test.ts test/liuyao-calculator.test.ts
git commit -m "feat: add deterministic Liuyao time facts"
```

### Task 5: Add pinned differential oracle fixtures

**Files:**
- Create: `conformance/liuyao/cases.json`
- Create: `conformance/liuyao/oracles/yaomancy-53291663.json`
- Create: `conformance/liuyao/oracles/bopo-9cf11916.json`
- Create: `conformance/liuyao/disputes.json`
- Create: `scripts/sync-liuyao-oracles.ts`
- Create: `test/liuyao/differential.test.ts`

**Interfaces:**
- Consumes: 64 static hexagrams plus 16 moving-line/time landmark cases; pinned Yaomancy and Bopo repositories.
- Produces: normalized oracle fixtures with `sourceId`, `revision`, `generatedAt`, `caseId`, and fact subsets; `normalizeYaomancy`, `normalizeBopo`, and `compareOracleCase` functions.

- [ ] **Step 1: Write the failing differential test**

```ts
import cases from "../../conformance/liuyao/cases.json";
import yaomancy from "../../conformance/liuyao/oracles/yaomancy-53291663.json";
import bopo from "../../conformance/liuyao/oracles/bopo-9cf11916.json";
import { describe, expect, it } from "vitest";
import { compareOracleCase } from "../../scripts/sync-liuyao-oracles.js";

describe("Liuyao differential conformance", () => {
  it.each(cases)("matches pinned oracles for $caseId", async (testCase) => {
    const differences = await compareOracleCase(testCase, { yaomancy, bopo });
    expect(differences).toEqual([]);
  });
});
```

- [ ] **Step 2: Run and verify fixtures/modules are absent**

Run: `npm test -- test/liuyao/differential.test.ts`

Expected: FAIL on missing conformance files.

- [ ] **Step 3: Generate fixtures in an isolated temporary directory**

`scripts/sync-liuyao-oracles.ts --write` must create a temporary directory, clone exact revisions with detached HEAD, run each upstream's documented Python entry point, normalize only deterministic fields, write JSON with sorted keys, and delete the temporary directory. `--check` must be offline: it reads committed fixtures, validates revision metadata and stable ordering, and compares them without cloning or network access. It must never modify `node_modules`, package dependencies, or runtime code. Populate `disputes.json` as an array; each entry requires `caseId`, `field`, `innerLens`, `yaomancy`, `bopo`, `sourceNotes`, and `resolutionStatus`. The test fails whenever `resolutionStatus !== "resolved"`.

- [ ] **Step 4: Run differential and no-drift gates**

Run: `npx tsx scripts/sync-liuyao-oracles.ts --check && npm test -- test/liuyao/differential.test.ts`

Expected: all cases match their applicable oracle facts and no unresolved dispute exists.

- [ ] **Step 5: Commit**

```bash
git add conformance/liuyao scripts/sync-liuyao-oracles.ts test/liuyao/differential.test.ts
git commit -m "test: add pinned Liuyao differential oracles"
```

### Task 6: Build the Jingfang-Zengshan method pack from Johnson-Jia references

**Files:**
- Create: `standards/references/liuyao/johnson-methodology.md`
- Create: `standards/method-cards/liuyao/use-spirit-selection-v1.yaml`
- Create: `standards/method-cards/liuyao/month-day-strength-v1.yaml`
- Create: `standards/method-cards/liuyao/moving-line-effects-v1.yaml`
- Create: `standards/method-cards/liuyao/combinations-v1.yaml`
- Create: `standards/method-cards/liuyao/tomb-storage-v1.yaml`
- Create: `standards/method-cards/liuyao/timing-v1.yaml`
- Create: `test/liuyao/method-pack.test.ts`

**Interfaces:**
- Consumes: `liuyao.school.jingfang-zengshan.v1`, canonical facts from Tasks 2-4, Johnson-Jia revision `1a5a78b513c0e7b46dfb29f74043bcf978c32a3e`.
- Produces: six substantive `MethodCard` records plus a source-normalization note that records retained, conditionalized, and excluded claims.

- [ ] **Step 1: Write the failing method-pack coverage test**

```ts
import { describe, expect, it } from "vitest";
import { omdsCatalog } from "../../src/standards/catalog.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";

describe("Jingfang-Zengshan method pack", () => {
  it("covers the full reasoning sequence without conclusions", () => {
    const cards = omdsCatalog.listMethodCards({
      system: "liuyao",
      schoolProfileId: parseCanonicalId("liuyao.school.jingfang-zengshan.v1"),
    });
    expect(cards.map((card) => card.topic).sort()).toEqual([
      "combinations", "month-day-strength", "moving-line-effects", "question-contract",
      "timing", "tomb-storage", "use-spirit-selection",
    ]);
    for (const card of cards) expect(card.prohibitedInferences.length).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 2: Run and verify missing-card failure**

Run: `npm test -- test/liuyao/method-pack.test.ts`

Expected: FAIL because only `question-contract` exists.

- [ ] **Step 3: Write exact method cards and normalization record**

Every card must name required canonical facts, ordered workflow, counter-checks, output sections, and `SourceRef.locator` pointing to an exact Johnson-Jia repository path. Rewrite absolute outcomes as conditional procedures: `if indicators X and Y are present, evaluate Z; also check counter-indicators A and B`. Exclude medical diagnosis, guaranteed timing, fate certainty, remediation purchases, and using past events to tune the chart. The reference note must use a table with columns `upstream locator`, `decision`, `OMDS card`, and `reason`; every inspected upstream methodology file gets a row.

- [ ] **Step 4: Regenerate and run method-pack tests**

Run: `npm run generate:omds && npm test -- test/liuyao/method-pack.test.ts && npm run check:omds`

Expected: PASS with seven cards total for the school and no stale catalog.

- [ ] **Step 5: Commit**

```bash
git add standards/references/liuyao standards/method-cards/liuyao src/standards/generated/omds-catalog.ts test/liuyao/method-pack.test.ts
git commit -m "feat: add Liuyao Jingfang-Zengshan method pack"
```

### Task 7: Enforce an interpretation-free calculator boundary

**Files:**
- Create: `test/liuyao/no-interpretation.test.ts`
- Modify: `docs/architecture.md`
- Modify: `docs/private-beta-implementation-status.md`

**Interfaces:**
- Consumes: canonical `LiuyaoReading` and method cards.
- Produces: a regression gate proving server output contains facts/provenance only and documentation distinguishing calculator facts from Skill methodology.

- [ ] **Step 1: Write the failing boundary test**

```ts
import { describe, expect, it } from "vitest";
import { LiuyaoCalculator } from "../../src/calculators/liuyao-calculator.js";

const prohibitedKeys = /prediction|verdict|auspicious|inauspicious|probability|confidence|advice|interpretation/i;

function keysOf(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(keysOf);
  if (!value || typeof value !== "object") return [];
  return Object.entries(value).flatMap(([key, child]) => [key, ...keysOf(child)]);
}

describe("Liuyao calculator boundary", () => {
  it("contains no interpretation fields at any depth", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: { lines: [6, 7, 8, 9, 8, 7], castAt: "2026-08-30T14:30:00+07:00", timezone: "Asia/Ho_Chi_Minh" },
    });
    expect(keysOf(result).join(" ")).not.toMatch(prohibitedKeys);
  });
});
```

- [ ] **Step 2: Run the test against the current result**

Run: `npm test -- test/liuyao/no-interpretation.test.ts`

Expected: FAIL if any legacy narrative field remains.

- [ ] **Step 3: Remove narrative keys and document the completed pilot boundary**

Keep `assumptions` limited to calculation conventions, rename any ambiguous `confidence` field to a factual status such as `inputCompleteness`, and document the chain `explicit input -> deterministic fact -> canonical ID -> method card -> ChatGPT reasoning`. State that method cards are not sent by calculators and are packaged into Skills in plan 4.

- [ ] **Step 4: Run the complete Liuyao gate**

Run: `npm run generate:omds && npm run check && npx tsx scripts/sync-liuyao-oracles.ts --check && git diff --check`

Expected: OMDS, build, full Vitest, oracle no-drift, and whitespace checks PASS.

- [ ] **Step 5: Commit**

```bash
git add test/liuyao/no-interpretation.test.ts docs/architecture.md docs/private-beta-implementation-status.md src/calculators/liuyao-calculator.ts
git commit -m "test: enforce deterministic Liuyao boundary"
```

## Plan 2 Completion Gate

Run:

```bash
npm ci
npm run generate:omds
npm run check
npx tsx scripts/sync-liuyao-oracles.ts --check
git diff --check
```

The pilot is complete only when all 64 static charts and the moving/time landmarks match pinned applicable oracle facts, unresolved disputes are zero, every line fact uses canonical IDs, missing casting time produces no fabricated Ganzhi context, and calculator output contains no interpretation field.

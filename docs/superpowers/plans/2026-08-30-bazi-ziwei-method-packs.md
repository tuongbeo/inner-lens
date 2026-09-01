# Bazi and Ziwei Method Packs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Normalize existing Bazi and Ziwei calculator output into OMDS canonical facts and ship source-traceable, school-specific Bazi Zi Ping and Ziwei Zhongzhou method packs with explicit safety normalization.

**Architecture:** Existing `lunar-typescript` and `iztro` remain calculation authorities behind `CalculatorPort`; new adapters translate library labels into canonical IDs without altering calculated values. Human-reviewable OMDS definitions, school profiles, method cards, and reference-normalization logs are generated into the runtime catalog. Skills—not the server—later combine facts and cards for ChatGPT reasoning.

**Tech Stack:** TypeScript 5.7, lunar-typescript 1.8, iztro 2.5, OMDS, Zod 3.24, Vitest 3, Cloudflare Workers

**Spec:** `docs/superpowers/plans/2026-08-30-liuyao-pilot.md`

## Global Constraints

- Complete plans 1 and 2 before starting; reuse their canonical ID, provenance, generator, and method-card interfaces unchanged.
- Preserve the existing Bazi and Ziwei calculation libraries and the `CalculatorPort` boundary.
- Do not collapse `structure-useful-god`, `balance-favorable-element`, `climate-adjustment-element`, and `bridging-element` into one field.
- Do not mix Zhongzhou, Sanhe, Feixing, or Qintian rules without explicit school activation.
- A star, palace, stem, branch, element, Ten God, or Shen Sha never supports a major conclusion by itself.
- Do not import deterministic high-stakes claims, guaranteed events, medical diagnoses, incarceration/death claims, probability scores, or retrospective chart tuning.
- Source references are methodology/provenance, not an interpretation corpus; no embeddings, vector DB, server-side LLM, or statistical outcome corpus is introduced.

## Dependency Position

This is plan 3 of 4. It generalizes the Liuyao pilot pattern to both natal systems and provides the facts/cards consumed by the Skills in plan 4.

## File Map

| Path | Responsibility |
| --- | --- |
| `src/calculators/bazi/types.ts` | Canonical Bazi fact envelope |
| `src/calculators/bazi/canonical-adapter.ts` | Maps lunar-typescript labels to canonical IDs |
| `src/calculators/ziwei/types.ts` | Canonical Ziwei fact envelope |
| `src/calculators/ziwei/canonical-adapter.ts` | Maps iztro labels to canonical IDs |
| `standards/registry/{bazi,ziwei}/` | Canonical domain definitions and alias maps |
| `standards/method-cards/{bazi,ziwei}/` | School-aware reasoning procedures |
| `standards/references/{bazi,ziwei}/` | Source extraction and safety-normalization decisions |
| `test/{bazi,ziwei}/` | Adapter, pack, safety, and regression tests |

---

### Task 1: Define canonical Bazi and Ziwei result envelopes

**Files:**
- Create: `src/calculators/bazi/types.ts`
- Create: `src/calculators/ziwei/types.ts`
- Modify: `src/core/contracts.ts`
- Create: `test/standards/system-result-contracts.test.ts`

**Interfaces:**
- Consumes: `CalculationResult`, `CanonicalId`, `SourceRef`.
- Produces: `BaziProfile`, `BaziPillarFact`, `BaziRelationFact`, `ZiweiProfile`, `ZiweiPalaceFact`, `ZiweiStarFact`, and discriminated `CanonicalCalculationResult`.

- [ ] **Step 1: Write the failing compile-time/runtime contract test**

```ts
import { describe, expectTypeOf, it } from "vitest";
import type { BaziProfile } from "../../src/calculators/bazi/types.js";
import type { ZiweiProfile } from "../../src/calculators/ziwei/types.js";

describe("canonical natal result contracts", () => {
  it("use distinct versioned envelopes", () => {
    expectTypeOf<BaziProfile["schemaVersion"]>().toEqualTypeOf<"omds.bazi-profile.v1">();
    expectTypeOf<ZiweiProfile["schemaVersion"]>().toEqualTypeOf<"omds.ziwei-profile.v1">();
    expectTypeOf<BaziProfile["system"]>().toEqualTypeOf<"bazi">();
    expectTypeOf<ZiweiProfile["system"]>().toEqualTypeOf<"ziwei">();
  });
});
```

- [ ] **Step 2: Run and verify missing type modules**

Run: `npm test -- test/standards/system-result-contracts.test.ts`

Expected: FAIL because both type modules are absent.

- [ ] **Step 3: Define the exact envelopes**

```ts
export interface BaziPillarFact {
  position: "year" | "month" | "day" | "hour";
  stemId: CanonicalId;
  branchId: CanonicalId;
  hiddenStemIds: CanonicalId[];
  tenGodIds: CanonicalId[];
  nayinId: CanonicalId;
}

export interface BaziRelationFact {
  relationId: CanonicalId;
  participantIds: CanonicalId[];
  pillarPositions: Array<"year" | "month" | "day" | "hour">;
  transformedElementId: CanonicalId | null;
}

export interface BaziProfile extends CalculationResult {
  system: "bazi";
  schemaVersion: "omds.bazi-profile.v1";
  schoolProfileId: CanonicalId;
  pillars: [BaziPillarFact, BaziPillarFact, BaziPillarFact, BaziPillarFact];
  dayMasterId: CanonicalId;
  relationFacts: BaziRelationFact[];
  luckPillars: Array<{ step: number; stemId: CanonicalId; branchId: CanonicalId; startYear: number; endYear: number }>;
  provenance: SourceRef[];
}

export interface ZiweiStarFact {
  starId: CanonicalId;
  typeId: CanonicalId;
  scopeId: CanonicalId;
  brightnessId: CanonicalId | null;
  transformationId: CanonicalId | null;
}

export interface ZiweiPalaceFact {
  palaceId: CanonicalId;
  branchId: CanonicalId;
  stemId: CanonicalId;
  isBodyPalace: boolean;
  isLifePalace: boolean;
  stars: ZiweiStarFact[];
  oppositePalaceId: CanonicalId;
  trinePalaceIds: [CanonicalId, CanonicalId];
}

export interface ZiweiProfile extends CalculationResult {
  system: "ziwei";
  schemaVersion: "omds.ziwei-profile.v1";
  schoolProfileId: CanonicalId;
  lifePalaceId: CanonicalId;
  bodyPalaceId: CanonicalId;
  palaces: ZiweiPalaceFact[];
  provenance: SourceRef[];
}
```

Add `export type CanonicalCalculationResult = BaziProfile | ZiweiProfile | LiuyaoReading` to `src/core/contracts.ts` via type-only imports; do not create runtime circular imports.

- [ ] **Step 4: Run contract test and build**

Run: `npm test -- test/standards/system-result-contracts.test.ts && npm run build`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/calculators/bazi/types.ts src/calculators/ziwei/types.ts src/core/contracts.ts test/standards/system-result-contracts.test.ts
git commit -m "feat: define canonical natal profile contracts"
```

### Task 2: Build the Bazi canonical registry and adapter

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Create: `standards/registry/bazi/ten-gods.yaml`
- Create: `standards/registry/bazi/hidden-stems.yaml`
- Create: `standards/registry/bazi/relations.yaml`
- Create: `standards/registry/bazi/nayin.yaml`
- Create: `src/calculators/bazi/canonical-adapter.ts`
- Modify: `src/calculators/bazi-calculator.ts`
- Create: `test/bazi/canonical-adapter.test.ts`

**Interfaces:**
- Consumes: raw `lunar-typescript` `EightChar`, common stem/branch IDs, and `bazi.school.ziping-structure.v1`.
- Produces: `canonicalStem`, `canonicalBranch`, `canonicalTenGod`, `adaptBaziProfile(raw, provenance): BaziProfile`.

- [ ] **Step 1: Write failing mapping and regression tests**

```ts
import { describe, expect, it } from "vitest";
import { canonicalStem, canonicalTenGod } from "../../src/calculators/bazi/canonical-adapter.js";
import { BaziCalculator } from "../../src/calculators/bazi-calculator.js";

describe("Bazi canonical adapter", () => {
  it("maps library labels without using labels as identity", () => {
    expect(canonicalStem("甲")).toBe("common.stem.jia");
    expect(canonicalTenGod("正官")).toBe("bazi.ten-god.direct-officer");
  });

  it("preserves the existing 2000-08-01 regression chart", async () => {
    const result = await new BaziCalculator().calculate({
      system: "bazi", birth: { birthDate: "2000-08-01", birthTime: "16:54", gender: "M" },
    });
    expect(result).toMatchObject({
      schemaVersion: "omds.bazi-profile.v1",
      dayMasterId: "common.stem.xin",
      pillars: [
        { position: "year", stemId: "common.stem.geng", branchId: "common.branch.chen" },
        { position: "month", stemId: "common.stem.gui", branchId: "common.branch.wei" },
        { position: "day", stemId: "common.stem.xin", branchId: "common.branch.mao" },
        expect.objectContaining({ position: "hour" }),
      ],
    });
  });
});
```

- [ ] **Step 2: Run and verify adapter absence**

Run: `npm test -- test/bazi/canonical-adapter.test.ts`

Expected: FAIL because the adapter module does not exist.

- [ ] **Step 3: Add complete registries and fail-closed maps**

Pin the actual calculation package used by this adapter before recording fixtures:

```bash
npm install --save-exact lunar-typescript@1.8.6
```

Define all Ten Gods with exact IDs:

```text
bazi.ten-god.friend bazi.ten-god.rob-wealth bazi.ten-god.eating-god bazi.ten-god.hurting-officer
bazi.ten-god.indirect-wealth bazi.ten-god.direct-wealth bazi.ten-god.seven-killings bazi.ten-god.direct-officer
bazi.ten-god.indirect-resource bazi.ten-god.direct-resource
```

Define hidden stems for all 12 branches, all 30 Nayin pairs, and relation kinds `combination`, `clash`, `punishment`, `harm`, `destruction`, `stem-combination`, and `branch-trine`. Mapping functions must throw `Unknown Bazi {kind} label: {label}` rather than pass through raw labels. Keep raw labels only under a `display` object for UI compatibility.

- [ ] **Step 4: Regenerate and run Bazi tests**

Run: `npm run generate:omds && npm test -- test/bazi/canonical-adapter.test.ts test/bazi-calculator.test.ts && npm run check:omds`

Expected: canonical and legacy regression tests PASS; all adapter outputs resolve through the OMDS catalog.

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json standards/registry/bazi src/standards/generated/omds-catalog.ts src/calculators/bazi src/calculators/bazi-calculator.ts test/bazi/canonical-adapter.test.ts test/bazi-calculator.test.ts
git commit -m "feat: adapt Bazi facts to OMDS"
```

### Task 3: Build the Ziwei canonical registry and iztro adapter

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Create: `standards/registry/ziwei/palaces.yaml`
- Create: `standards/registry/ziwei/stars.yaml`
- Create: `standards/registry/ziwei/transformations.yaml`
- Create: `standards/registry/ziwei/brightness.yaml`
- Create: `standards/registry/ziwei/palace-relations.yaml`
- Create: `src/calculators/ziwei/canonical-adapter.ts`
- Modify: `src/calculators/ziwei-calculator.ts`
- Create: `test/ziwei/canonical-adapter.test.ts`

**Interfaces:**
- Consumes: iztro chart output and `ziwei.school.zhongzhou.v1`.
- Produces: `canonicalPalace`, `canonicalStar`, `canonicalTransformation`, `adaptZiweiProfile(chart, provenance): ZiweiProfile`.

- [ ] **Step 1: Write failing adapter tests**

```ts
import { describe, expect, it } from "vitest";
import { canonicalPalace, canonicalStar } from "../../src/calculators/ziwei/canonical-adapter.js";
import { ZiweiCalculator } from "../../src/calculators/ziwei-calculator.js";

describe("Ziwei canonical adapter", () => {
  it("normalizes traditional, simplified, and Vietnamese aliases", () => {
    expect(canonicalPalace("官祿")).toBe("ziwei.palace.career");
    expect(canonicalPalace("Quan Lộc")).toBe("ziwei.palace.career");
    expect(canonicalStar("巨门")).toBe("ziwei.star.ju-men");
  });

  it("preserves the 1991-09-01 chart structure", async () => {
    const result = await new ZiweiCalculator().calculate({
      system: "ziwei", birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
    });
    expect(result).toMatchObject({ schemaVersion: "omds.ziwei-profile.v1" });
    expect(result.palaces).toHaveLength(12);
    expect(result.palaces.find((palace) => palace.isLifePalace)?.palaceId).toMatch(/^ziwei\.palace\./);
  });
});
```

- [ ] **Step 2: Run and verify missing adapter failure**

Run: `npm test -- test/ziwei/canonical-adapter.test.ts`

Expected: FAIL because the adapter module does not exist.

- [ ] **Step 3: Create exhaustive mappings for emitted iztro values**

Pin the calculation package whose output the adapter normalizes:

```bash
npm install --save-exact iztro@2.5.8
```

Define all 12 palace IDs (`life`, `siblings`, `spouse`, `children`, `wealth`, `health`, `travel`, `friends`, `career`, `property`, `fortune`, `parents`), the 14 major stars, every minor/adjective star observed in an exhaustive fixture sweep, four transformations, all iztro brightness states, opposite and trine relations. The adapter test must iterate the fixture corpus and prove zero unknown labels. Preserve `majorStars`, `minorStars`, and `adjectiveStars` by merging them into `stars` while retaining `typeId`; do not omit adjective stars.

Compute palace network by palace index modulo 12:

```ts
const opposite = palaces[(index + 6) % 12].palaceId;
const trines = [palaces[(index + 4) % 12].palaceId, palaces[(index + 8) % 12].palaceId] as const;
```

- [ ] **Step 4: Regenerate and run Ziwei regression tests**

Run: `npm run generate:omds && npm test -- test/ziwei/canonical-adapter.test.ts test/ziwei-calculator.test.ts && npm run check:omds`

Expected: all tests PASS, 12 palaces remain present, and no emitted star label is unmapped.

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json standards/registry/ziwei src/standards/generated/omds-catalog.ts src/calculators/ziwei src/calculators/ziwei-calculator.ts test/ziwei/canonical-adapter.test.ts test/ziwei-calculator.test.ts
git commit -m "feat: adapt Ziwei facts to OMDS"
```

### Task 4: Create Bazi school profiles, disputes, and method cards

**Files:**
- Create: `standards/schools/bazi-strength-balancing-v1.yaml`
- Create: `standards/schools/bazi-climate-adjustment-v1.yaml`
- Create: `standards/disputes/bazi-useful-god-concepts.yaml`
- Create: `standards/method-cards/bazi/verify-chart-v1.yaml`
- Create: `standards/method-cards/bazi/ziping-structure-v1.yaml`
- Create: `standards/method-cards/bazi/seasonal-strength-v1.yaml`
- Create: `standards/method-cards/bazi/relations-v1.yaml`
- Create: `standards/method-cards/bazi/domain-analysis-v1.yaml`
- Create: `standards/method-cards/bazi/timing-v1.yaml`
- Create: `standards/references/bazi/jinchenma94-normalization.md`
- Create: `test/bazi/method-pack.test.ts`

**Interfaces:**
- Consumes: canonical Bazi facts, Jinchenma revision `112a5d84cd1a001a0038cafca3be68d93e4c0cc9`.
- Produces: default Zi Ping pack, two opt-in profiles, and an unresolved dispute record that keeps four useful-god concepts separate.

- [ ] **Step 1: Write the failing school-isolation test**

```ts
import { describe, expect, it } from "vitest";
import { omdsCatalog } from "../../src/standards/catalog.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";

describe("Bazi method packs", () => {
  it("keeps useful-god concepts school-specific", () => {
    const ziping = omdsCatalog.getSchoolProfile(parseCanonicalId("bazi.school.ziping-structure.v1"));
    expect(ziping.prohibitedMixing).toEqual(expect.arrayContaining([
      "bazi.method.useful-god.balance",
      "bazi.method.useful-god.climate-adjustment",
      "bazi.method.useful-god.bridging",
    ]));
    expect(omdsCatalog.listMethodCards({ system: "bazi", schoolProfileId: ziping.id })).toHaveLength(6);
  });
});
```

- [ ] **Step 2: Run and verify missing pack failure**

Run: `npm test -- test/bazi/method-pack.test.ts`

Expected: FAIL because the six cards and two opt-in profiles are absent.

- [ ] **Step 3: Author procedural cards and the unresolved dispute**

The default workflow is exactly: verify pillars and time basis; establish month command/seasonal Qi; identify day master support-control-output-drain; determine structure; inspect climate and bridging as separate lenses; inspect combinations/clashes/punishments/harm/destruction; synthesize natal structure; map the requested domain; apply luck pillar then year activation; present counter-indicators and limits. `historical event calibration` is explicitly prohibited. `bazi-useful-god-concepts.yaml` stores positions for `structure`, `balance`, `climate`, and `bridging`, marks `unresolved: true`, and defines no winner.

The normalization log must list every Jinchenma reference file inspected and one decision: `adopt-mechanical`, `adapt-procedure`, `separate-school`, or `exclude-safety`.

- [ ] **Step 4: Regenerate and run Bazi pack tests**

Run: `npm run generate:omds && npm test -- test/bazi/method-pack.test.ts && npm run check:omds`

Expected: PASS with six Zi Ping cards and explicit prohibited mixing.

- [ ] **Step 5: Commit**

```bash
git add standards/schools standards/disputes standards/method-cards/bazi standards/references/bazi src/standards/generated/omds-catalog.ts test/bazi/method-pack.test.ts
git commit -m "feat: add school-aware Bazi method packs"
```

### Task 5: Create Ziwei Zhongzhou method pack and opt-in school profiles

**Files:**
- Create: `standards/schools/ziwei-sanhe-v1.yaml`
- Create: `standards/schools/ziwei-feixing-v1.yaml`
- Create: `standards/schools/ziwei-qintian-sihua-v1.yaml`
- Create: `standards/method-cards/ziwei/verify-chart-v1.yaml`
- Create: `standards/method-cards/ziwei/global-star-system-v1.yaml`
- Create: `standards/method-cards/ziwei/life-body-axis-v1.yaml`
- Create: `standards/method-cards/ziwei/palace-network-v1.yaml`
- Create: `standards/method-cards/ziwei/four-transformations-v1.yaml`
- Create: `standards/method-cards/ziwei/domain-analysis-v1.yaml`
- Create: `standards/method-cards/ziwei/timing-v1.yaml`
- Create: `standards/references/ziwei/linden-normalization.md`
- Create: `test/ziwei/method-pack.test.ts`

**Interfaces:**
- Consumes: canonical Ziwei facts, Linden revision `a842dd65dabdc4ce42ec9688b88ae876858a9977`.
- Produces: seven Zhongzhou cards and opt-in Sanhe, Feixing, and Qintian profiles.

- [ ] **Step 1: Write the failing Zhongzhou workflow test**

```ts
import { describe, expect, it } from "vitest";
import { omdsCatalog } from "../../src/standards/catalog.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";

describe("Ziwei Zhongzhou method pack", () => {
  it("requires global-before-local and palace networks", () => {
    const cards = omdsCatalog.listMethodCards({
      system: "ziwei",
      schoolProfileId: parseCanonicalId("ziwei.school.zhongzhou.v1"),
    });
    expect(cards.map((card) => card.topic)).toEqual(expect.arrayContaining([
      "global-star-system", "life-body-axis", "palace-network", "four-transformations",
    ]));
    expect(cards.every((card) => card.prohibitedInferences.length > 0)).toBe(true);
  });
});
```

- [ ] **Step 2: Run and verify missing-card failure**

Run: `npm test -- test/ziwei/method-pack.test.ts`

Expected: FAIL because the Zhongzhou cards do not exist.

- [ ] **Step 3: Author the exact workflow and safety normalization**

The ordered Zhongzhou flow is: verify chart/time basis; inspect whole star system; evaluate Life-Body axis; evaluate target palace with opposite and both trines; apply same-palace stars, brightness where supported, transformations, and modifiers; inspect supporting and counter-patterns; apply natal then decade then year layers; synthesize conditionally. Require at least two independent indicator groups for a major claim and always inspect counter-indicators.

The normalization log must quarantine Linden `zhengyan.md` claims about deterministic disease, accident, imprisonment, death, or guaranteed events as `exclude-safety`; they are not copied into production cards or runtime references. A single-star personality/profession conclusion is prohibited in every card.

- [ ] **Step 4: Regenerate and run Ziwei pack tests**

Run: `npm run generate:omds && npm test -- test/ziwei/method-pack.test.ts && npm run check:omds`

Expected: PASS with seven cards and three opt-in profiles.

- [ ] **Step 5: Commit**

```bash
git add standards/schools standards/method-cards/ziwei standards/references/ziwei src/standards/generated/omds-catalog.ts test/ziwei/method-pack.test.ts
git commit -m "feat: add Zhongzhou Ziwei method pack"
```

### Task 6: Add cross-system safety normalization and canonical completeness gates

**Files:**
- Create: `src/policies/method-safety.ts`
- Create: `test/standards/canonical-completeness.test.ts`
- Create: `test/standards/method-safety.test.ts`
- Modify: `docs/architecture.md`

**Interfaces:**
- Consumes: all `MethodCard` records and all three canonical result envelopes.
- Produces: `assertSafeMethodCard(card): void`, `collectCanonicalIds(value): CanonicalId[]`, and CI tests proving every emitted/reference ID resolves.

- [ ] **Step 1: Write failing safety tests**

```ts
import { describe, expect, it } from "vitest";
import { assertSafeMethodCard } from "../../src/policies/method-safety.js";

describe("method-card safety", () => {
  it.each([
    "This guarantees marriage in 2027",
    "Diagnose the disease from the palace",
    "Assign an 85 percent probability",
    "Tune the useful god until past events fit",
  ])("rejects prohibited instruction: %s", (instruction) => {
    expect(() => assertSafeMethodCard({ workflow: [instruction] } as never)).toThrow("Unsafe method-card instruction");
  });
});
```

- [ ] **Step 2: Run and verify policy module absence**

Run: `npm test -- test/standards/method-safety.test.ts test/standards/canonical-completeness.test.ts`

Expected: FAIL because the policy and completeness collector do not exist.

- [ ] **Step 3: Implement fail-closed checks**

Reject deterministic outcome verbs combined with event/health/legal/financial objects, numeric probability/confidence claims, retrospective fitting, and unqualified cross-school mixing. The policy checks method instructions during OMDS generation; it does not inspect or moderate user text at runtime. The completeness test calculates representative profiles for all three systems, recursively collects string values matching the canonical ID pattern, and resolves every ID through the appropriate OMDS definition, school, or method-card lookup.

Add an architecture table that distinguishes:

```text
Calculator: deterministic facts only
OMDS registry: identity and provenance
Method card: school-specific procedure and limits
Skill: runtime selection and reasoning instructions
ChatGPT: synthesis and natural-language response
```

- [ ] **Step 4: Run the complete cross-system gate**

Run: `npm run generate:omds && npm run check && git diff --check`

Expected: OMDS safety generation, TypeScript, and all three system suites PASS.

- [ ] **Step 5: Commit**

```bash
git add src/policies/method-safety.ts test/standards/canonical-completeness.test.ts test/standards/method-safety.test.ts docs/architecture.md scripts/generate-omds.ts
git commit -m "test: enforce method-pack safety and completeness"
```

### Task 7: Preserve current MCP compatibility while exposing canonical profiles

**Files:**
- Modify: `src/tools/profile.ts`
- Modify: `src/core/insight-service.ts`
- Modify: `test/profile.test.ts`
- Modify: `test/http.test.ts`

**Interfaces:**
- Consumes: `CanonicalCalculationResult` from all calculators.
- Produces: the same MCP tool names and inputs, with canonical structured content and an additive `display` compatibility object.

- [ ] **Step 1: Write the failing transport contract test**

```ts
it("returns canonical Bazi and Ziwei structured content through the existing tool", async () => {
  const bazi = await generateProfile(service, {
    system: "bazi", birthDate: "2000-08-01", birthTime: "16:54",
    timezone: "Asia/Ho_Chi_Minh", gender: "M",
  });
  expect(bazi.structuredContent).toMatchObject({ schemaVersion: "omds.bazi-profile.v1" });

  const ziwei = await generateProfile(service, {
    system: "ziwei", birthDate: "1991-09-01", birthTime: "21:00",
    timezone: "Asia/Ho_Chi_Minh", gender: "M",
  });
  expect(ziwei.structuredContent).toMatchObject({ schemaVersion: "omds.ziwei-profile.v1" });
});
```

- [ ] **Step 2: Run and verify legacy raw-profile assertions fail**

Run: `npm test -- test/profile.test.ts test/http.test.ts`

Expected: FAIL until tool/service types and transport assertions use canonical envelopes.

- [ ] **Step 3: Update service/tool types without renaming tools**

Keep `generate_personal_profile`, input field names, missing-timezone error behavior, and stateless response handling unchanged. Return canonical facts in `structuredContent`; retain user-facing library labels only under `display`, marked non-canonical. Do not send method cards from this tool; plan 4 packages them as Skills.

- [ ] **Step 4: Run the complete plan gate**

Run: `npm run generate:omds && npm run check && git diff --check`

Expected: all existing and new tests PASS, with unchanged MCP tool names.

- [ ] **Step 5: Commit**

```bash
git add src/tools/profile.ts src/core/insight-service.ts test/profile.test.ts test/http.test.ts
git commit -m "feat: expose canonical natal profiles through MCP"
```

## Plan 3 Completion Gate

Run:

```bash
npm ci
npm run generate:omds
npm run check
git diff --check
```

The plan is complete only when every emitted Bazi/Ziwei canonical ID resolves, all existing chart regression facts remain unchanged, every method card names one school, useful-god meanings stay separate, Zhongzhou uses global-before-local analysis, excluded high-stakes claims are absent from production artifacts, and current MCP tool names remain callable.

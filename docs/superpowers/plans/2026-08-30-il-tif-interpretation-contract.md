# IL-TIF Interpretation Contract Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give ChatGPT better-structured, more traceable material and a stricter offline quality gate for Bazi/Ziwei/Liuyao interpretation, without adding a rule corpus, an LLM, or any narrative generation inside Inner Lens's stateless server.

**Architecture:** Every addition is either (a) a pure, deterministic TypeScript function operating on data Inner Lens already computes (`rawProfile`, `Overview<D>`), wired into the existing `generate_personal_profile`/`calculate_liuyao_chart`/`get_service_capabilities` tool handlers, or (b) an extension to the existing offline quality-gate validators in `src/interpretation/response-contract.ts` (checked only in tests, never invoked live) plus matching runtime guidance text in `src/policies/conversation-policy.ts`. No new persistence, no new external dependency, no rule corpus.

**Tech Stack:** TypeScript (ESM, `.js` import extensions on relative imports), Zod, Vitest, Cloudflare Workers runtime (`wrangler`), MCP SDK (`@modelcontextprotocol/sdk`).

**Spec:** `docs/superpowers/specs/2026-08-30-il-tif-interpretation-contract-design.md`

## Global Constraints

- No rule corpus, no `InterpretationRule`, no `get_interpretation_rules` tool — ever, per spec decision 1.
- No server-side narrative generation; every string a task adds is either structured data or Vietnamese-language runtime policy text ChatGPT reads — never prose the server composes about a specific chart.
- `.js` extensions on all relative imports (existing repo convention).
- Local (not shared) `record`/`string`/`text` validation helpers per module, matching the existing pattern in `bazi-brief.ts`/`liuyao-brief.ts` — do not introduce a shared validation utility module.
- All new user-facing/policy strings are Vietnamese, matching every existing disclaimer/prompt string in `src/interpretation/*-brief.ts` and `src/policies/conversation-policy.ts`.
- No automatic convergent/complementary/conflicting classification anywhere in server code — only structural overlap detection (spec decision 9). ChatGPT always supplies the classification itself.
- Every new/modified TypeScript file must type-check under the existing `tsconfig.json`; every new test file runs under `npx vitest run <path>`.

---

### Task 1: Domain Evidence Matrix

**Files:**
- Create: `src/interpretation/domain-evidence-matrix.ts`
- Test: `test/domain-evidence-matrix.test.ts`

**Interfaces:**
- Consumes: `BaziDomain` from `../src/interpretation/bazi-brief.js`, `ZiweiDomain` from `../src/interpretation/ziwei-brief.js`, `LiuyaoDomain` from `../src/interpretation/liuyao-brief.js` (all already exported today).
- Produces: `BAZI_DOMAIN_EVIDENCE_MATRIX: Record<BaziDomain, readonly string[]>`, `ZIWEI_DOMAIN_EVIDENCE_MATRIX: Record<ZiweiDomain, readonly string[]>`, `LIUYAO_DOMAIN_EVIDENCE_MATRIX: Record<LiuyaoDomain, readonly string[]>`, `assertEvidenceKindsAreValid<D extends string>(matrix: Record<D, readonly string[]>, sections: ReadonlyArray<{ domain: D; evidence: ReadonlyArray<{ kind: string }> }>): string[]` (returns `"domain:kind"` violation strings, empty array when everything is valid).

- [ ] **Step 1: Write the failing test**

```ts
// test/domain-evidence-matrix.test.ts
import { describe, expect, it } from "vitest";

import { BaziCalculator } from "../src/calculators/bazi-calculator.js";
import { LiuyaoCalculator } from "../src/calculators/liuyao-calculator.js";
import { ZiweiCalculator } from "../src/calculators/ziwei-calculator.js";
import { createBaziInterpretationBrief } from "../src/interpretation/bazi-brief.js";
import {
  BAZI_DOMAIN_EVIDENCE_MATRIX,
  LIUYAO_DOMAIN_EVIDENCE_MATRIX,
  ZIWEI_DOMAIN_EVIDENCE_MATRIX,
  assertEvidenceKindsAreValid,
} from "../src/interpretation/domain-evidence-matrix.js";
import { createLiuyaoInterpretationBrief } from "../src/interpretation/liuyao-brief.js";
import { createZiweiInterpretationBrief } from "../src/interpretation/ziwei-brief.js";

describe("assertEvidenceKindsAreValid", () => {
  it("finds no violations for the real Bazi brief", async () => {
    const result = await new BaziCalculator().calculate({
      system: "bazi",
      birth: { subjectName: "Nguyễn An", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender: "M" },
    });
    const brief = createBaziInterpretationBrief(result.rawProfile);
    expect(assertEvidenceKindsAreValid(BAZI_DOMAIN_EVIDENCE_MATRIX, brief.sections)).toEqual([]);
  });

  it("finds no violations for the real Ziwei brief", async () => {
    const result = await new ZiweiCalculator().calculate({
      system: "ziwei",
      birth: { birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh", gender: "M", subjectName: "Nguyễn Văn A" },
    });
    const brief = createZiweiInterpretationBrief(result.rawProfile);
    expect(assertEvidenceKindsAreValid(ZIWEI_DOMAIN_EVIDENCE_MATRIX, brief.sections)).toEqual([]);
  });

  it("finds no violations for the real Liuyao brief", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: { lines: [6, 7, 8, 9, 8, 7], question: "Một câu hỏi cụ thể." },
    });
    const brief = createLiuyaoInterpretationBrief(result.rawProfile);
    expect(assertEvidenceKindsAreValid(LIUYAO_DOMAIN_EVIDENCE_MATRIX, brief.sections)).toEqual([]);
  });

  it("reports a violation when a section carries an evidence kind not declared for its domain", () => {
    const matrix: Record<"only-kind-a", readonly string[]> = { "only-kind-a": ["kind-a"] };
    const sections = [{ domain: "only-kind-a" as const, evidence: [{ kind: "kind-a" }, { kind: "kind-b" }] }];
    expect(assertEvidenceKindsAreValid(matrix, sections)).toEqual(["only-kind-a:kind-b"]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/domain-evidence-matrix.test.ts`
Expected: FAIL — cannot find module `../src/interpretation/domain-evidence-matrix.js`.

- [ ] **Step 3: Write the implementation**

```ts
// src/interpretation/domain-evidence-matrix.ts
import type { BaziDomain } from "./bazi-brief.js";
import type { LiuyaoDomain } from "./liuyao-brief.js";
import type { ZiweiDomain } from "./ziwei-brief.js";

/** Legal `OverviewEvidence.kind` values per Bazi domain, from what bazi-brief.ts actually emits. */
export const BAZI_DOMAIN_EVIDENCE_MATRIX: Record<BaziDomain, readonly string[]> = {
  character: ["day-master", "ten-god"],
  career: ["ten-god"],
  wealth: ["ten-god"],
  relationship: ["pillar", "ten-god"],
  wellbeing: ["five-element-count"],
};

/** ziwei-brief.ts's evidenceFor() emits the same kind set for every domain uniformly. */
const ZIWEI_EVIDENCE_KINDS: readonly string[] = ["palace", "star", "mutagen", "body-palace"];
export const ZIWEI_DOMAIN_EVIDENCE_MATRIX: Record<ZiweiDomain, readonly string[]> = {
  life: ZIWEI_EVIDENCE_KINDS, career: ZIWEI_EVIDENCE_KINDS, wealth: ZIWEI_EVIDENCE_KINDS,
  relationship: ZIWEI_EVIDENCE_KINDS, health: ZIWEI_EVIDENCE_KINDS,
  social: ZIWEI_EVIDENCE_KINDS, mobility: ZIWEI_EVIDENCE_KINDS,
};

export const LIUYAO_DOMAIN_EVIDENCE_MATRIX: Record<LiuyaoDomain, readonly string[]> = {
  "world-response": ["line"],
  "changing-lines": ["line"],
  "hexagram-transformation": ["hexagram"],
  "application-line": ["line"],
};

/** Returns "domain:kind" for every evidence item whose kind is not declared legal for its section's domain. */
export function assertEvidenceKindsAreValid<D extends string>(
  matrix: Record<D, readonly string[]>,
  sections: ReadonlyArray<{ domain: D; evidence: ReadonlyArray<{ kind: string }> }>,
): string[] {
  const violations: string[] = [];
  for (const section of sections) {
    const allowedKinds = matrix[section.domain];
    for (const item of section.evidence) {
      if (!allowedKinds.includes(item.kind)) violations.push(`${section.domain}:${item.kind}`);
    }
  }
  return violations;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/domain-evidence-matrix.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/interpretation/domain-evidence-matrix.ts test/domain-evidence-matrix.test.ts
git commit -m "feat: add Domain Evidence Matrix validating existing brief evidence kinds"
```

---

### Task 2: Input Confidence grading (core function)

**Files:**
- Create: `src/interpretation/input-confidence.ts`
- Test: `test/input-confidence.test.ts`

**Interfaces:**
- Produces: `InputConfidenceGrade = "A" | "B" | "C" | "D"`, `InputConfidenceInput { reducedPrecisionSignal: boolean; materialChange: boolean }`, `computeInputConfidenceGrade(input: InputConfidenceInput): InputConfidenceGrade`.

- [ ] **Step 1: Write the failing test**

```ts
// test/input-confidence.test.ts
import { describe, expect, it } from "vitest";

import { computeInputConfidenceGrade } from "../src/interpretation/input-confidence.js";

describe("computeInputConfidenceGrade", () => {
  it("grades A when there is no reduced-precision signal and no boundary sensitivity", () => {
    expect(computeInputConfidenceGrade({ reducedPrecisionSignal: false, materialChange: false })).toBe("A");
  });

  it("grades B when boundary-sensitive but otherwise fully resolved", () => {
    expect(computeInputConfidenceGrade({ reducedPrecisionSignal: false, materialChange: true })).toBe("B");
  });

  it("grades C when a reduced-precision signal is present, regardless of boundary sensitivity", () => {
    expect(computeInputConfidenceGrade({ reducedPrecisionSignal: true, materialChange: false })).toBe("C");
    expect(computeInputConfidenceGrade({ reducedPrecisionSignal: true, materialChange: true })).toBe("C");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/input-confidence.test.ts`
Expected: FAIL — cannot find module `../src/interpretation/input-confidence.js`.

- [ ] **Step 3: Write the implementation**

```ts
// src/interpretation/input-confidence.ts
export type InputConfidenceGrade = "A" | "B" | "C" | "D";

export interface InputConfidenceInput {
  /** True when the reading is missing a precision signal the user implied was available: a stated birthplace with no resolvable longitude for a birth chart, or no casting-time audit at all for a Liuyao cast. */
  reducedPrecisionSignal: boolean;
  materialChange: boolean;
}

/**
 * "D" is reserved for a future estimated/uncertain-time input path. It is not reachable
 * today: Zod schema validation already rejects incomplete birth/casting input before any
 * calculator runs, so no caller of this function can currently produce that case.
 */
export function computeInputConfidenceGrade(input: InputConfidenceInput): InputConfidenceGrade {
  if (input.reducedPrecisionSignal) return "C";
  if (input.materialChange) return "B";
  return "A";
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/input-confidence.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/interpretation/input-confidence.ts test/input-confidence.test.ts
git commit -m "feat: add deterministic Input Confidence grading (A/B/C/D)"
```

---

### Task 3: Wire Input Confidence into `generate_personal_profile` (Bazi/Ziwei)

**Files:**
- Modify: `src/tools/profile.ts`
- Modify: `test/profile.test.ts`

**Interfaces:**
- Consumes: `computeInputConfidenceGrade` from Task 2.
- Produces: `structuredContent.inputConfidence: "A" | "B" | "C" | "D"` on `generateProfile`'s result, for both Bazi and Ziwei.

- [ ] **Step 1: Write the failing tests**

Add to `test/profile.test.ts` (after the existing `import { BaziCalculator } from "../src/calculators/bazi-calculator.js";` import already present in this file):

```ts
  it("marks inputConfidence A for a fully resolved profile with no boundary sensitivity", async () => {
    const payload: BirthConfirmationPayload = { ...basePayload, subjectName: "Nguyễn An" };
    const result = await generateProfile(new InsightService(new BaziCalculator()), {
      system: "bazi", birthDate: "1990-01-01", birthTime: "08:00", timezone: "Asia/Ho_Chi_Minh", gender: "M",
      subjectName: "Nguyễn An", confirmationToken: tokenFor(payload),
    });
    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toMatchObject({ inputConfidence: "A" });
  });

  it("marks inputConfidence C when a birthplace is supplied but no longitude resolves for it", async () => {
    const payload: BirthConfirmationPayload = {
      ...basePayload, subjectName: "Nguyễn An", place: "Một nơi không có trong bảng tra",
    };
    const result = await generateProfile(new InsightService(new BaziCalculator()), {
      system: "bazi", birthDate: "1990-01-01", birthTime: "08:00", timezone: "Asia/Ho_Chi_Minh", gender: "M",
      subjectName: "Nguyễn An", place: "Một nơi không có trong bảng tra", confirmationToken: tokenFor(payload),
    });
    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toMatchObject({ inputConfidence: "C" });
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run test/profile.test.ts`
Expected: FAIL — `structuredContent.inputConfidence` is `undefined`.

- [ ] **Step 3: Wire the grading into the tool**

In `src/tools/profile.ts`, add the import:

```ts
import { computeInputConfidenceGrade } from "../interpretation/input-confidence.js";
```

Add a local helper (near `safeZiweiExtra`):

```ts
/** BaziRawProfile.input is loosely typed (Record<string, unknown>); Ziwei's is strongly typed as BoundarySensitivity, but both carry the same shape at runtime. */
function materialChangeOf(rawProfileInput: unknown): boolean {
  const input = rawProfileInput as { boundarySensitivity?: { materialChange?: unknown } } | undefined;
  return input?.boundarySensitivity?.materialChange === true;
}
```

In `generateProfile()`, after `const result = await service.getProfile({...})` succeeds and before building `enrichedResult`, add:

```ts
    const inputConfidence = computeInputConfidenceGrade({
      reducedPrecisionSignal: Boolean(input.place) && input.longitude === undefined && timeBasis === "civil",
      materialChange: materialChangeOf((result.rawProfile as { input?: unknown }).input),
    });
```

Then add `inputConfidence,` as a top-level field in the existing `enrichedResult` object literal (alongside `interpretationPolicy`):

```ts
    const enrichedResult = {
      ...result,
      interpretationPolicy: interpretationPolicy(input.system, input.subjectName),
      inputConfidence,
      ...(input.system === "ziwei" ? {
```

(the rest of `enrichedResult`'s existing branches are unchanged)

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run test/profile.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/tools/profile.ts test/profile.test.ts
git commit -m "feat: attach inputConfidence grade to generate_personal_profile"
```

---

### Task 4: Wire Input Confidence into Liuyao casting

**Files:**
- Modify: `src/tools/liuyao.ts`
- Test: `test/liuyao-calculator.test.ts`

**Interfaces:**
- Consumes: `computeInputConfidenceGrade` from Task 2.
- Produces: `structuredContent.inputConfidence: "A" | "B" | "C" | "D"` on `calculateLiuyao`'s result (and therefore `castLiuyaoWithRandom`'s, since it spreads `calculateLiuyao`'s full response).

- [ ] **Step 1: Write the failing tests**

Add to `test/liuyao-calculator.test.ts`:

```ts
describe("calculateLiuyao inputConfidence", () => {
  it("marks inputConfidence C for a structural-only cast with no casting time", async () => {
    const result = await calculateLiuyao({
      lines: [7, 7, 7, 7, 7, 7], question: "Một câu hỏi cụ thể.", confirmedQuestion: true,
    });
    expect(result.structuredContent).toMatchObject({ inputConfidence: "C" });
  });

  it("marks inputConfidence A for a cast with a fully resolved casting time away from any boundary", async () => {
    const result = await calculateLiuyao({
      lines: [7, 7, 7, 7, 7, 7], question: "Một câu hỏi cụ thể.", confirmedQuestion: true,
      castAtLocal: "2026-06-15T10:00", timezone: "Asia/Ho_Chi_Minh",
    });
    expect(result.structuredContent).toMatchObject({ inputConfidence: "A" });
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run test/liuyao-calculator.test.ts`
Expected: FAIL — `structuredContent.inputConfidence` is `undefined`.

- [ ] **Step 3: Wire the grading into the tool**

In `src/tools/liuyao.ts`, add the import:

```ts
import { computeInputConfidenceGrade } from "../interpretation/input-confidence.js";
```

In `calculateLiuyao()`, after `const result = await new LiuyaoCalculator().calculate({...})` and before building `enrichedResult`, add:

```ts
    const castingTimeRaw = result.rawProfile.castingTime as { boundarySensitivity?: { materialChange?: unknown } } | null;
    const inputConfidence = computeInputConfidenceGrade({
      reducedPrecisionSignal: castingTimeRaw === null,
      materialChange: castingTimeRaw?.boundarySensitivity?.materialChange === true,
    });
```

Add `inputConfidence,` to the existing `enrichedResult` object literal:

```ts
    const enrichedResult = {
      ...result,
      viewModel: createLiuyaoViewModel(result.rawProfile),
      overview: createLiuyaoInterpretationBrief(result.rawProfile, input.subjectName),
      interpretationPolicy: interpretationPolicy("liuyao", input.subjectName),
      inputConfidence,
    };
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run test/liuyao-calculator.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/tools/liuyao.ts test/liuyao-calculator.test.ts
git commit -m "feat: attach inputConfidence grade to Liuyao casting results"
```

---

### Task 5: School declaration on every Overview

**Files:**
- Modify: `src/interpretation/overview.ts`
- Modify: `src/interpretation/bazi-brief.ts`
- Modify: `src/interpretation/ziwei-brief.ts`
- Modify: `src/interpretation/liuyao-brief.ts`
- Modify: `test/bazi-brief.test.ts`, `test/ziwei-brief.test.ts`, `test/liuyao-brief.test.ts`

**Interfaces:**
- Produces: `Overview<D>.schoolDeclaration: string`, populated by each of the three brief modules with its own static constant.

- [ ] **Step 1: Write the failing tests**

Add to `test/bazi-brief.test.ts` (new `it`, using the file's existing `canonicalRawProfile` helper):

```ts
  it("declares which calculation convention is in effect", async () => {
    const brief = createBaziInterpretationBrief(await canonicalRawProfile("M"));
    expect(brief.schoolDeclaration).toContain("lunar-typescript");
  });
```

Add to `test/ziwei-brief.test.ts` (new `it`):

```ts
  it("declares which calculation convention is in effect", async () => {
    const result = await new ZiweiCalculator().calculate({
      system: "ziwei",
      birth: { birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh", gender: "M", subjectName: "Nguyễn Văn A" },
    });
    const brief = createZiweiInterpretationBrief(result.rawProfile);
    expect(brief.schoolDeclaration).toContain("iztro");
  });
```

Add to `test/liuyao-brief.test.ts` (new `it`):

```ts
  it("declares which calculation convention is in effect", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "Một câu hỏi." },
    });
    const brief = createLiuyaoInterpretationBrief(result.rawProfile);
    expect(brief.schoolDeclaration).toContain("Kinh Phòng");
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run test/bazi-brief.test.ts test/ziwei-brief.test.ts test/liuyao-brief.test.ts`
Expected: FAIL — `brief.schoolDeclaration` is `undefined` in all three files.

- [ ] **Step 3: Add the field to the shared type**

In `src/interpretation/overview.ts`, add to the `Overview<D>` interface (after `disclaimer: string;`):

```ts
  /** States which calculation convention/library/school is actually in effect for this reading (IL-TIF Layer 0 Reading Contract). Not a selectable registry — one static declaration per system. */
  schoolDeclaration: string;
```

- [ ] **Step 4: Populate it in each brief module**

In `src/interpretation/bazi-brief.ts`, add a constant near the top (after the `PILLAR_NAMES`/Ten-God sets) and add the field to the returned object:

```ts
const SCHOOL_DECLARATION = "Thập Thần, tàng can và Ngũ Hành được tính theo quy ước Tử Bình chuẩn qua thư viện lunar-typescript đã ghim phiên bản; chưa khai báo trường phái Dụng Thần cụ thể (格局/扶抑/调候/通关).";
```

```ts
  return {
    kind: "bazi-overview",
    schoolDeclaration: SCHOOL_DECLARATION,
    subjectLabel: subject || "Đương số (chưa cung cấp tên)",
```

In `src/interpretation/ziwei-brief.ts`:

```ts
const SCHOOL_DECLARATION = "Lá số được tính theo cấu hình mặc định của thư viện iztro đã ghim phiên bản; trường phái Tam Hợp/Phi Tinh cụ thể chưa được khai báo riêng.";
```

```ts
  return {
    kind: "ziwei-overview",
    schoolDeclaration: SCHOOL_DECLARATION,
    subjectLabel: subject || "Đương số (chưa cung cấp tên)", requiredDomains: ZIWEI_REQUIRED_DOMAINS,
```

In `src/interpretation/liuyao-brief.ts`:

```ts
const SCHOOL_DECLARATION = "Nạp Giáp, Lục Thân và Thế/Ứng được tính theo phép Kinh Phòng (Jing Fang) tiêu chuẩn; vượng suy nguyệt/nhật và tuần không chưa được tính.";
```

```ts
  return {
    kind: "liuyao-overview",
    schoolDeclaration: SCHOOL_DECLARATION,
    subjectLabel: subject || "Đương số (chưa cung cấp tên)",
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run test/bazi-brief.test.ts test/ziwei-brief.test.ts test/liuyao-brief.test.ts`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/interpretation/overview.ts src/interpretation/bazi-brief.ts src/interpretation/ziwei-brief.ts src/interpretation/liuyao-brief.ts test/bazi-brief.test.ts test/ziwei-brief.test.ts test/liuyao-brief.test.ts
git commit -m "feat: declare the calculation convention/school in effect on every Overview"
```

---

### Task 6: Response contract — temporal layers and scenarios (IL-TIF Layer 5-6)

**Files:**
- Modify: `src/interpretation/response-contract.ts`
- Modify: `test/conversation-quality.test.ts`

**Interfaces:**
- Produces: `TemporalLayer { level: "natal" | "long_cycle" | "annual" | "short_term"; label: string; evidenceIds: string[] }`, `ScenarioBranch { kind: "favorable" | "base" | "adverse"; trigger: string; evidenceIds: string[] }`; `ResponsePlan<D>` gains optional `temporalLayers?: TemporalLayer[]` and `scenarios?: ScenarioBranch[]`; `validateResponsePlan` gains checks producing error codes `temporal-layer-missing-natal-basis`, `scenario-count-not-three`, `scenario-kind-duplicated-or-missing`, and `scenario-{kind}-unsupported-evidence`.

- [ ] **Step 1: Write the failing tests**

Add to `test/conversation-quality.test.ts` (new `describe` block, using the file's existing `validPlan`/`ids`):

```ts
describe("temporal layers and scenarios", () => {
  it("rejects an annual/short-term temporal layer with no natal basis", () => {
    const result = validateZiweiResponsePlan({ ...validPlan, temporalLayers: [
      { level: "annual", label: "2026", evidenceIds: ["palace.career"] },
    ] }, ids);
    expect(result.errors).toContain("temporal-layer-missing-natal-basis");
  });

  it("accepts an annual temporal layer paired with a natal layer", () => {
    const result = validateZiweiResponsePlan({ ...validPlan, temporalLayers: [
      { level: "natal", label: "Bản mệnh", evidenceIds: ["palace.career"] },
      { level: "annual", label: "2026", evidenceIds: ["palace.career"] },
    ] }, ids);
    expect(result.valid).toBe(true);
  });

  it("requires exactly three scenarios, one of each kind", () => {
    const tooFew = validateZiweiResponsePlan({ ...validPlan, scenarios: [
      { kind: "favorable", trigger: "Có sponsor nội bộ", evidenceIds: ["palace.career"] },
    ] }, ids);
    expect(tooFew.errors).toContain("scenario-count-not-three");

    const duplicated = validateZiweiResponsePlan({ ...validPlan, scenarios: [
      { kind: "favorable", trigger: "A", evidenceIds: ["palace.career"] },
      { kind: "favorable", trigger: "B", evidenceIds: ["palace.career"] },
      { kind: "adverse", trigger: "C", evidenceIds: ["palace.career"] },
    ] }, ids);
    expect(duplicated.errors).toContain("scenario-kind-duplicated-or-missing");
  });

  it("requires every scenario's evidence to be supported", () => {
    const result = validateZiweiResponsePlan({ ...validPlan, scenarios: [
      { kind: "favorable", trigger: "A", evidenceIds: ["palace.career"] },
      { kind: "base", trigger: "B", evidenceIds: ["palace.wealth"] },
      { kind: "adverse", trigger: "C", evidenceIds: ["palace.unknown"] },
    ] }, ids);
    expect(result.errors).toContain("scenario-adverse-unsupported-evidence");
  });

  it("accepts a complete three-branch scenario set", () => {
    const result = validateZiweiResponsePlan({ ...validPlan, scenarios: [
      { kind: "favorable", trigger: "A", evidenceIds: ["palace.career"] },
      { kind: "base", trigger: "B", evidenceIds: ["palace.wealth"] },
      { kind: "adverse", trigger: "C", evidenceIds: ["palace.health"] },
    ] }, ids);
    expect(result.valid).toBe(true);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run test/conversation-quality.test.ts`
Expected: FAIL — `ResponsePlan` has no `temporalLayers`/`scenarios` properties (TypeScript error) and the new error codes are never produced.

- [ ] **Step 3: Write the implementation**

In `src/interpretation/response-contract.ts`, add after the existing `EvidenceLinkedAction`/`ResponsePlan` declarations:

```ts
export interface TemporalLayer { level: "natal" | "long_cycle" | "annual" | "short_term"; label: string; evidenceIds: string[] }
export interface ScenarioBranch { kind: "favorable" | "base" | "adverse"; trigger: string; evidenceIds: string[] }
```

Add the two optional fields to `ResponsePlan<D>`:

```ts
export interface ResponsePlan<D extends string> {
  subjectLabel?: string;
  timeBasis?: string;
  chartArtifact?: unknown;
  domains?: Partial<Record<D, { evidenceIds: string[] }>>;
  actions?: EvidenceLinkedAction[];
  disclaimer?: string;
  claims?: string[];
  temporalLayers?: TemporalLayer[];
  scenarios?: ScenarioBranch[];
}
```

In `validateResponsePlan`, add before the final `return { valid: errors.length === 0, errors };`:

```ts
  if (plan.temporalLayers?.some((layer) => layer.level !== "natal") && !plan.temporalLayers?.some((layer) => layer.level === "natal")) {
    errors.push("temporal-layer-missing-natal-basis");
  }
  if (plan.scenarios) {
    if (plan.scenarios.length !== 3) errors.push("scenario-count-not-three");
    const kinds = plan.scenarios.map((scenario) => scenario.kind);
    const requiredKinds = ["favorable", "base", "adverse"] as const;
    if (new Set(kinds).size !== kinds.length || !requiredKinds.every((kind) => kinds.includes(kind))) {
      errors.push("scenario-kind-duplicated-or-missing");
    }
    for (const scenario of plan.scenarios) {
      if (!scenario.evidenceIds.length || scenario.evidenceIds.some((id) => !validIds.has(id))) {
        errors.push(`scenario-${scenario.kind}-unsupported-evidence`);
      }
    }
  }
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run test/conversation-quality.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/interpretation/response-contract.ts test/conversation-quality.test.ts
git commit -m "feat: add temporal-layer and three-branch scenario checks to the response contract"
```

---

### Task 7: Response contract — recommendation categories (IL-TIF Layer 7)

**Files:**
- Modify: `src/interpretation/response-contract.ts`
- Modify: `test/conversation-quality.test.ts`

**Interfaces:**
- Produces: `RecommendationCategory = "leverage" | "protect" | "prepare" | "avoid" | "verify"`; `EvidenceLinkedAction.category: RecommendationCategory` becomes a required field; `validateResponsePlan` gains an `action-category-duplicated` error code.
- Breaking change note: this is an accepted breaking change to `EvidenceLinkedAction`'s shape (same posture as the existing `interpretationBrief` → `overview` rename) — it is only consumed by `test/conversation-quality.test.ts`, not by any live MCP tool contract, so every existing fixture in that test file must be updated in this task.

- [ ] **Step 1: Update existing fixtures and write the failing test**

In `test/conversation-quality.test.ts`, change the three existing action-array constructions to include a distinct `category` per action:

```ts
const RECOMMENDATION_CATEGORIES = ["leverage", "protect", "prepare"] as const;
```

(add this constant near the top of the file, after the `ids`/`baziIds`/`liuyaoIds` declarations are visible — it is used by all three plans below)

Change:

```ts
const validPlan = {
  subjectLabel: "Đương số (chưa cung cấp tên)", timeBasis: "civil", chartArtifact: "<svg />",
  domains: Object.fromEntries(["life", "career", "wealth", "relationship", "health"].map((domain) => [domain, { evidenceIds: [`palace.${domain}`] }])),
  actions: ids.slice(0, 3).map((id, index) => ({ text: "Một bước phản tư", evidenceIds: [id], category: RECOMMENDATION_CATEGORIES[index] })),
  disclaimer: "Khung diễn giải truyền thống, không phải tư vấn chuyên môn.", claims: ["Có thể cân nhắc điều này."],
};
```

```ts
const validBaziPlan = {
  subjectLabel: "Nguyễn An", timeBasis: "civil", chartArtifact: "<svg />",
  domains: {
    character: { evidenceIds: ["tenGod.peer.year.stem"] },
    career: { evidenceIds: ["tenGod.officer.month.stem"] },
    wealth: { evidenceIds: ["tenGod.wealth.hour.stem"] },
    relationship: { evidenceIds: ["pillar.day.spouse"] },
    wellbeing: { evidenceIds: ["fiveElement.wood"] },
  },
  actions: baziIds.slice(0, 3).map((id, index) => ({ text: "Một bước phản tư", evidenceIds: [id], category: RECOMMENDATION_CATEGORIES[index] })),
  disclaimer: "Khung diễn giải truyền thống, không phải tư vấn chuyên môn.", claims: ["Có thể cân nhắc điều này."],
};
```

```ts
const validLiuyaoPlan = {
  subjectLabel: "Chi", chartArtifact: "<svg />",
  domains: {
    "world-response": { evidenceIds: ["line.world.6", "line.response.3"] },
    "changing-lines": { evidenceIds: ["line.changing.1"] },
    "hexagram-transformation": { evidenceIds: ["hexagram.primary"] },
    "application-line": { evidenceIds: ["line.candidate.4"] },
  },
  actions: liuyaoIds.slice(0, 3).map((id, index) => ({ text: "Một bước phản tư", evidenceIds: [id], category: RECOMMENDATION_CATEGORIES[index] })),
  disclaimer: "Khung diễn giải truyền thống, không phải tư vấn chuyên môn.", claims: ["Có thể cân nhắc điều này."],
};
```

Add a new test:

```ts
  it("rejects two actions sharing the same recommendation category", () => {
    const result = validateZiweiResponsePlan({ ...validPlan, actions: [
      { text: "A", evidenceIds: [ids[0]], category: "leverage" },
      { text: "B", evidenceIds: [ids[1]], category: "leverage" },
      { text: "C", evidenceIds: [ids[2]], category: "verify" },
    ] }, ids);
    expect(result.errors).toContain("action-category-duplicated");
  });
```

(place this `it` inside the existing `describe("conversation quality contract", ...)` block, alongside the other `validateZiweiResponsePlan` tests)

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run test/conversation-quality.test.ts`
Expected: FAIL — TypeScript error, `category` does not exist on the object literals passed where `EvidenceLinkedAction` (pre-change) is expected once the type is updated in Step 3; before Step 3, the new `action-category-duplicated` assertion fails because the field is not yet checked.

- [ ] **Step 3: Write the implementation**

In `src/interpretation/response-contract.ts`, change:

```ts
export interface EvidenceLinkedAction { text: string; evidenceIds: string[] }
```

to:

```ts
export type RecommendationCategory = "leverage" | "protect" | "prepare" | "avoid" | "verify";
export interface EvidenceLinkedAction { text: string; evidenceIds: string[]; category: RecommendationCategory }
```

In `validateResponsePlan`, add after the existing `if (plan.actions?.length !== 3) errors.push("action-count-not-three");` line:

```ts
  const actionCategories = (plan.actions ?? []).map((action) => action.category);
  if (new Set(actionCategories).size !== actionCategories.length) errors.push("action-category-duplicated");
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run test/conversation-quality.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/interpretation/response-contract.ts test/conversation-quality.test.ts
git commit -m "feat: require a distinct recommendation category per action in the response contract"
```

---

### Task 8: Domain Taxonomy and Method Router

**Files:**
- Create: `src/interpretation/domain-taxonomy.ts`
- Test: `test/domain-taxonomy.test.ts`

**Interfaces:**
- Produces: `MethodId = "bazi" | "ziwei" | "liuyao"` (the one place this type is defined; no existing type in the codebase already spans all three systems), `CommonDomain` (the 8 IL-TIF §7.2 categories), `DOMAIN_TAXONOMY: ReadonlyArray<{ commonDomain: CommonDomain; methodDomains: Partial<Record<MethodId, readonly string[]>> }>`, `MethodRouterEntry { category: string; primaryMethods: MethodId[]; secondaryMethods?: MethodId[]; guidance: string }`, `METHOD_ROUTER: readonly MethodRouterEntry[]`.

- [ ] **Step 1: Write the failing test**

```ts
// test/domain-taxonomy.test.ts
import { describe, expect, it } from "vitest";

import { BAZI_REQUIRED_DOMAINS } from "../src/interpretation/bazi-brief.js";
import { DOMAIN_TAXONOMY, METHOD_ROUTER, type MethodId } from "../src/interpretation/domain-taxonomy.js";
import { LIUYAO_REQUIRED_DOMAINS } from "../src/interpretation/liuyao-brief.js";
import { ZIWEI_REQUIRED_DOMAINS } from "../src/interpretation/ziwei-brief.js";

describe("DOMAIN_TAXONOMY", () => {
  it("covers every required Bazi, Ziwei, and Liuyao domain in at least one common domain", () => {
    const mentioned: Record<MethodId, Set<string>> = { bazi: new Set(), ziwei: new Set(), liuyao: new Set() };
    for (const entry of DOMAIN_TAXONOMY) {
      for (const method of Object.keys(entry.methodDomains) as MethodId[]) {
        for (const domain of entry.methodDomains[method] ?? []) mentioned[method].add(domain);
      }
    }
    for (const domain of BAZI_REQUIRED_DOMAINS) expect(mentioned.bazi.has(domain)).toBe(true);
    for (const domain of ZIWEI_REQUIRED_DOMAINS) expect(mentioned.ziwei.has(domain)).toBe(true);
    for (const domain of LIUYAO_REQUIRED_DOMAINS) expect(mentioned.liuyao.has(domain)).toBe(true);
  });
});

describe("METHOD_ROUTER", () => {
  it("only names methods Inner Lens actually implements", () => {
    const validMethods = new Set<MethodId>(["bazi", "ziwei", "liuyao"]);
    for (const entry of METHOD_ROUTER) {
      for (const method of [...entry.primaryMethods, ...(entry.secondaryMethods ?? [])]) {
        expect(validMethods.has(method)).toBe(true);
      }
    }
  });

  it("is non-empty and every entry has non-empty guidance text", () => {
    expect(METHOD_ROUTER.length).toBeGreaterThan(0);
    for (const entry of METHOD_ROUTER) expect(entry.guidance.trim().length).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/domain-taxonomy.test.ts`
Expected: FAIL — cannot find module `../src/interpretation/domain-taxonomy.js`.

- [ ] **Step 3: Write the implementation**

```ts
// src/interpretation/domain-taxonomy.ts

/** No existing type in this codebase already spans all three systems (contracts.ts and each tool spell out "bazi" | "ziwei" ad hoc, or handle Liuyao as a separate union member). This is the one place MethodId is defined. */
export type MethodId = "bazi" | "ziwei" | "liuyao";

export type CommonDomain =
  | "self_operating_style" | "career_authority" | "wealth_resources" | "relationship_partnership"
  | "health_vitality" | "family_social" | "property_mobility" | "specific_decision_event";

export interface DomainTaxonomyEntry {
  commonDomain: CommonDomain;
  methodDomains: Partial<Record<MethodId, readonly string[]>>;
}

/**
 * Liuyao has no fixed per-topic domain — its only topic-carrying section is "application-line"
 * (the keyword-matched candidate lines from liuyao-brief.ts), so every question-specific common
 * domain routes to it. "specific_decision_event" is the one common domain where Liuyao's full
 * structural domain set applies, since that is Liuyao's own primary strength (IL-TIF §10.6).
 */
export const DOMAIN_TAXONOMY: readonly DomainTaxonomyEntry[] = [
  { commonDomain: "self_operating_style", methodDomains: { bazi: ["character"], ziwei: ["life"] } },
  { commonDomain: "career_authority", methodDomains: { bazi: ["career"], ziwei: ["career"], liuyao: ["application-line"] } },
  { commonDomain: "wealth_resources", methodDomains: { bazi: ["wealth"], ziwei: ["wealth"], liuyao: ["application-line"] } },
  { commonDomain: "relationship_partnership", methodDomains: { bazi: ["relationship"], ziwei: ["relationship"], liuyao: ["application-line"] } },
  { commonDomain: "health_vitality", methodDomains: { bazi: ["wellbeing"], ziwei: ["health"] } },
  { commonDomain: "family_social", methodDomains: { ziwei: ["social"], liuyao: ["application-line"] } },
  { commonDomain: "property_mobility", methodDomains: { ziwei: ["mobility"], liuyao: ["application-line"] } },
  { commonDomain: "specific_decision_event", methodDomains: { liuyao: ["world-response", "changing-lines", "hexagram-transformation", "application-line"] } },
];

export interface MethodRouterEntry {
  category: string;
  primaryMethods: MethodId[];
  secondaryMethods?: MethodId[];
  guidance: string;
}

/** Static encoding of IL-TIF §11.1's method-routing table. */
export const METHOD_ROUTER: readonly MethodRouterEntry[] = [
  { category: "identity_and_fit", primaryMethods: ["bazi", "ziwei"],
    guidance: "Câu hỏi kiểu \"tôi là người như thế nào, phù hợp môi trường nào\" — dùng Bát Tự và/hoặc Tử Vi." },
  { category: "long_term_career", primaryMethods: ["bazi", "ziwei"],
    guidance: "Sự nghiệp dài hạn và các giai đoạn lớn — dùng Bát Tự và/hoặc Tử Vi." },
  { category: "annual_activation", primaryMethods: ["bazi", "ziwei"],
    guidance: "Năm tới lĩnh vực nào được kích hoạt — dùng Bát Tự và/hoặc Tử Vi với đại vận/lưu niên." },
  { category: "specific_decision", primaryMethods: ["liuyao"], secondaryMethods: ["bazi", "ziwei"],
    guidance: "Có nên nhận một lựa chọn cụ thể hay không — dùng Lục Hào; Bát Tự/Tử Vi chỉ làm bối cảnh chiến lược." },
  { category: "relationship_progress", primaryMethods: ["liuyao"], secondaryMethods: ["bazi", "ziwei"],
    guidance: "Một mối quan hệ hiện tại có tiến triển không — Lục Hào cho tình huống hiện tại; Bát Tự/Tử Vi cho mô hình dài hạn." },
  { category: "choose_between_alternatives", primaryMethods: ["liuyao"],
    guidance: "Chọn giữa hai phương án cụ thể — dùng Lục Hào sau khi định nghĩa rõ các phương án." },
  { category: "general_wellbeing", primaryMethods: ["bazi", "ziwei"],
    guidance: "Sức khỏe tổng quát — chỉ chủ đề wellness mang tính biểu tượng, không chẩn đoán." },
];
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/domain-taxonomy.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/interpretation/domain-taxonomy.ts test/domain-taxonomy.test.ts
git commit -m "feat: add common Domain Taxonomy and Method Router reference data"
```

---

### Task 9: Expose Domain Taxonomy and Method Router through `get_service_capabilities`

**Files:**
- Modify: `src/server/create-server.ts`
- Modify: `test/http.test.ts`

**Interfaces:**
- Consumes: `DOMAIN_TAXONOMY`, `METHOD_ROUTER` from Task 8.
- Produces: `get_service_capabilities`'s JSON result gains `domainTaxonomy` and `methodRouter` fields.

- [ ] **Step 1: Write the failing test**

Add to `test/http.test.ts` (new `it`, alongside the existing `get_service_capabilities` test). The literal `40` is just an unused-looking JSON-RPC call id — any id works here since each `callMcpTool` call is an independent HTTP request/response pair, not shared state:

```ts
  it("exposes domain taxonomy and method router in service capabilities", async () => {
    const response = await callMcpTool(40, "get_service_capabilities", {});
    const capabilities = JSON.parse(response.content[0].text);
    expect(Array.isArray(capabilities.domainTaxonomy)).toBe(true);
    expect(capabilities.domainTaxonomy.some((entry: { commonDomain: string }) => entry.commonDomain === "career_authority")).toBe(true);
    expect(Array.isArray(capabilities.methodRouter)).toBe(true);
    expect(capabilities.methodRouter.length).toBeGreaterThan(0);
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/http.test.ts`
Expected: FAIL — `capabilities.domainTaxonomy` is `undefined`.

- [ ] **Step 3: Wire the fields into the handler**

In `src/server/create-server.ts`, add the import:

```ts
import { DOMAIN_TAXONOMY, METHOD_ROUTER } from "../interpretation/domain-taxonomy.js";
```

In the `get_service_capabilities` handler, add two fields to the JSON object (after the existing `liuyaoCalendricalFeatures` field):

```ts
            liuyaoCalendricalFeatures: {
              lucThu: "calculated-when-casting-time-supplied",
              monthDayStrength: "not-yet-calculated",
              voidBranches: "not-yet-calculated",
            },
            domainTaxonomy: DOMAIN_TAXONOMY,
            methodRouter: METHOD_ROUTER,
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/http.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/server/create-server.ts test/http.test.ts
git commit -m "feat: expose Domain Taxonomy and Method Router via get_service_capabilities"
```

---

### Task 10: Liuyao Question Contract (optional classification + quality warnings)

**Files:**
- Create: `src/interpretation/liuyao-question-quality.ts`
- Test: `test/liuyao-question-quality.test.ts`
- Modify: `src/tools/liuyao.ts`
- Test: `test/liuyao-calculator.test.ts`

**Interfaces:**
- Produces: `LiuyaoQuestionClassification { domain: string; object: string; desiredOutcome: string; counterparty?: string; timeHorizon: string; decisionAlternatives?: string[] }`, `evaluateLiuyaoQuestionQuality(classification?: LiuyaoQuestionClassification): string[]` (warning codes: `classification-not-supplied`, `domain-missing`, `object-missing`, `desired-outcome-missing`, `time-horizon-missing`).
- On `src/tools/liuyao.ts`: `LiuyaoQuestionInput` gains optional `classification?: LiuyaoQuestionClassification`; both `liuyaoInputSchema` and `castLiuyaoInputSchema` gain an optional `classification` Zod field; `calculateLiuyao`'s result gains `structuredContent.questionQualityWarnings: string[]`.

- [ ] **Step 1: Write the failing test for the pure function**

```ts
// test/liuyao-question-quality.test.ts
import { describe, expect, it } from "vitest";

import { evaluateLiuyaoQuestionQuality } from "../src/interpretation/liuyao-question-quality.js";

describe("evaluateLiuyaoQuestionQuality", () => {
  it("warns that no classification was supplied when omitted", () => {
    expect(evaluateLiuyaoQuestionQuality(undefined)).toEqual(["classification-not-supplied"]);
  });

  it("warns for each missing required dimension", () => {
    expect(evaluateLiuyaoQuestionQuality({ domain: "", object: "", desiredOutcome: "", timeHorizon: "" }))
      .toEqual(["domain-missing", "object-missing", "desired-outcome-missing", "time-horizon-missing"]);
  });

  it("returns no warnings when every required dimension is present", () => {
    expect(evaluateLiuyaoQuestionQuality({
      domain: "công việc", object: "vị trí trưởng nhóm", desiredOutcome: "được phê duyệt", timeHorizon: "ba tháng tới",
    })).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/liuyao-question-quality.test.ts`
Expected: FAIL — cannot find module `../src/interpretation/liuyao-question-quality.js`.

- [ ] **Step 3: Write the implementation**

```ts
// src/interpretation/liuyao-question-quality.ts

/** IL-TIF §7.3/§10.1's Question Contract dimensions. All optional at the schema level; this function only reports which are missing, non-blocking. */
export interface LiuyaoQuestionClassification {
  domain: string;
  object: string;
  desiredOutcome: string;
  counterparty?: string;
  timeHorizon: string;
  decisionAlternatives?: string[];
}

export function evaluateLiuyaoQuestionQuality(classification?: LiuyaoQuestionClassification): string[] {
  if (!classification) return ["classification-not-supplied"];
  const warnings: string[] = [];
  if (!classification.domain.trim()) warnings.push("domain-missing");
  if (!classification.object.trim()) warnings.push("object-missing");
  if (!classification.desiredOutcome.trim()) warnings.push("desired-outcome-missing");
  if (!classification.timeHorizon.trim()) warnings.push("time-horizon-missing");
  return warnings;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/liuyao-question-quality.test.ts`
Expected: PASS

- [ ] **Step 5: Write the failing test for the tool wiring**

Add to `test/liuyao-calculator.test.ts`:

```ts
describe("calculateLiuyao questionQualityWarnings", () => {
  it("warns when no classification is supplied", async () => {
    const result = await calculateLiuyao({
      lines: [7, 7, 7, 7, 7, 7], question: "Một câu hỏi cụ thể.", confirmedQuestion: true,
    });
    expect(result.structuredContent).toMatchObject({ questionQualityWarnings: ["classification-not-supplied"] });
  });

  it("returns no warnings when a complete classification is supplied", async () => {
    const result = await calculateLiuyao({
      lines: [7, 7, 7, 7, 7, 7], question: "Tôi có nên nhận vị trí trưởng nhóm không?", confirmedQuestion: true,
      classification: { domain: "công việc", object: "vị trí trưởng nhóm", desiredOutcome: "được phê duyệt", timeHorizon: "ba tháng tới" },
    });
    expect(result.structuredContent).toMatchObject({ questionQualityWarnings: [] });
  });
});
```

- [ ] **Step 6: Run tests to verify they fail**

Run: `npx vitest run test/liuyao-calculator.test.ts`
Expected: FAIL — TypeScript error (`classification` not an accepted field) and `structuredContent.questionQualityWarnings` is `undefined`.

- [ ] **Step 7: Wire the field and function into the tool**

In `src/tools/liuyao.ts`, add the import:

```ts
import { evaluateLiuyaoQuestionQuality, type LiuyaoQuestionClassification } from "../interpretation/liuyao-question-quality.js";
```

Add a Zod schema for the classification (near the top, after `const sixLines = ...`):

```ts
const liuyaoQuestionClassificationSchema = z.object({
  domain: z.string().trim().min(1),
  object: z.string().trim().min(1),
  desiredOutcome: z.string().trim().min(1),
  counterparty: z.string().trim().min(1).optional(),
  timeHorizon: z.string().trim().min(1),
  decisionAlternatives: z.array(z.string().trim().min(1)).optional(),
}).optional().describe("Optional structured breakdown of the question (IL-TIF question contract): domain, object, desired outcome, counterparty, time horizon, decision alternatives. Omitting it is fine; the result will note that in questionQualityWarnings rather than blocking the cast.");
```

Add `classification: liuyaoQuestionClassificationSchema,` to both `liuyaoInputSchema` and `castLiuyaoInputSchema`.

Add `classification?: LiuyaoQuestionClassification;` to the `LiuyaoQuestionInput` type.

In `calculateLiuyao()`, after computing `inputConfidence` (Task 4) and before building `enrichedResult`, add:

```ts
    const questionQualityWarnings = evaluateLiuyaoQuestionQuality(input.classification);
```

Add `questionQualityWarnings,` to the `enrichedResult` object literal.

- [ ] **Step 8: Run tests to verify they pass**

Run: `npx vitest run test/liuyao-calculator.test.ts`
Expected: PASS

- [ ] **Step 9: Commit**

```bash
git add src/interpretation/liuyao-question-quality.ts test/liuyao-question-quality.test.ts src/tools/liuyao.ts test/liuyao-calculator.test.ts
git commit -m "feat: add optional Liuyao question classification and non-blocking quality warnings"
```

---

### Task 11: Cross-Method Overlap — compute and validate (pure functions)

**Files:**
- Create: `src/interpretation/cross-method-overlap.ts`
- Test: `test/cross-method-overlap.test.ts`

**Interfaces:**
- Consumes: `CommonDomain`, `MethodId`, `DOMAIN_TAXONOMY` from Task 8.
- Produces: `CrossMethodOverlapInput { method: MethodId; overview: { sections: Array<{ domain: string; evidence: Array<{ id: string }> }> } }`, `CrossMethodOverlapEntry { commonDomain: CommonDomain; contributingMethods: MethodId[]; evidenceRefs: Array<{ method: MethodId; evidenceIds: string[] }> }`, `computeCrossMethodOverlap(inputs: CrossMethodOverlapInput[]): CrossMethodOverlapEntry[]`; `CrossMethodClaim { commonDomain: CommonDomain; resultType: "convergent" | "complementary" | "conflicting"; sources: Array<{ method: MethodId; evidenceIds: string[] }> }`, `validateCrossMethodClaims(overlap: CrossMethodOverlapEntry[], claims: CrossMethodClaim[]): { valid: boolean; errors: string[] }`.

- [ ] **Step 1: Write the failing test**

```ts
// test/cross-method-overlap.test.ts
import { describe, expect, it } from "vitest";

import { computeCrossMethodOverlap, validateCrossMethodClaims } from "../src/interpretation/cross-method-overlap.js";

const baziOverview = { sections: [
  { domain: "career", evidence: [{ id: "tenGod.officer.month.stem" }] },
  { domain: "wellbeing", evidence: [{ id: "fiveElement.wood" }] },
] };
const ziweiOverview = { sections: [
  { domain: "career", evidence: [{ id: "palace.career" }] },
] };

describe("computeCrossMethodOverlap", () => {
  it("flags a common domain with evidence from two methods", () => {
    const overlap = computeCrossMethodOverlap([
      { method: "bazi", overview: baziOverview },
      { method: "ziwei", overview: ziweiOverview },
    ]);
    const careerOverlap = overlap.find((entry) => entry.commonDomain === "career_authority");
    expect(careerOverlap?.contributingMethods.slice().sort()).toEqual(["bazi", "ziwei"]);
    expect(careerOverlap?.evidenceRefs).toEqual(expect.arrayContaining([
      { method: "bazi", evidenceIds: ["tenGod.officer.month.stem"] },
      { method: "ziwei", evidenceIds: ["palace.career"] },
    ]));
  });

  it("does not flag a common domain with evidence from only one method", () => {
    const overlap = computeCrossMethodOverlap([{ method: "bazi", overview: baziOverview }]);
    expect(overlap.find((entry) => entry.commonDomain === "health_vitality")).toBeUndefined();
  });
});

describe("validateCrossMethodClaims", () => {
  const overlap = computeCrossMethodOverlap([
    { method: "bazi", overview: baziOverview },
    { method: "ziwei", overview: ziweiOverview },
  ]);

  it("requires every overlapping domain to receive a classification", () => {
    const result = validateCrossMethodClaims(overlap, []);
    expect(result.errors).toContain("cross-method-domain-not-classified:career_authority");
  });

  it("rejects a claim citing an evidence id the overlap never reported", () => {
    const result = validateCrossMethodClaims(overlap, [
      { commonDomain: "career_authority", resultType: "convergent", sources: [
        { method: "bazi", evidenceIds: ["tenGod.officer.month.stem"] },
        { method: "ziwei", evidenceIds: ["palace.career.fabricated"] },
      ] },
    ]);
    expect(result.errors).toContain("cross-method-claim-unsupported-evidence:career_authority:ziwei");
  });

  it("accepts a fully supported classification", () => {
    const result = validateCrossMethodClaims(overlap, [
      { commonDomain: "career_authority", resultType: "convergent", sources: [
        { method: "bazi", evidenceIds: ["tenGod.officer.month.stem"] },
        { method: "ziwei", evidenceIds: ["palace.career"] },
      ] },
    ]);
    expect(result).toEqual({ valid: true, errors: [] });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/cross-method-overlap.test.ts`
Expected: FAIL — cannot find module `../src/interpretation/cross-method-overlap.js`.

- [ ] **Step 3: Write the implementation**

```ts
// src/interpretation/cross-method-overlap.ts
import { DOMAIN_TAXONOMY, type CommonDomain, type MethodId } from "./domain-taxonomy.js";

export interface CrossMethodOverlapInput {
  method: MethodId;
  overview: { sections: Array<{ domain: string; evidence: Array<{ id: string }> }> };
}

export interface CrossMethodOverlapEntry {
  commonDomain: CommonDomain;
  contributingMethods: MethodId[];
  evidenceRefs: Array<{ method: MethodId; evidenceIds: string[] }>;
}

/** Structural overlap only: which common domains have evidence from more than one method. Never classifies convergent/complementary/conflicting — that needs an interpreted direction only ChatGPT can supply. */
export function computeCrossMethodOverlap(inputs: CrossMethodOverlapInput[]): CrossMethodOverlapEntry[] {
  const entries: CrossMethodOverlapEntry[] = [];
  for (const taxonomyEntry of DOMAIN_TAXONOMY) {
    const evidenceRefs: Array<{ method: MethodId; evidenceIds: string[] }> = [];
    for (const input of inputs) {
      const allowedDomains = taxonomyEntry.methodDomains[input.method];
      if (!allowedDomains) continue;
      const evidenceIds = input.overview.sections
        .filter((section) => allowedDomains.includes(section.domain))
        .flatMap((section) => section.evidence.map((item) => item.id));
      if (evidenceIds.length > 0) evidenceRefs.push({ method: input.method, evidenceIds });
    }
    if (evidenceRefs.length >= 2) {
      entries.push({ commonDomain: taxonomyEntry.commonDomain, contributingMethods: evidenceRefs.map((ref) => ref.method), evidenceRefs });
    }
  }
  return entries;
}

export interface CrossMethodClaim {
  commonDomain: CommonDomain;
  resultType: "convergent" | "complementary" | "conflicting";
  sources: Array<{ method: MethodId; evidenceIds: string[] }>;
}

export interface CrossMethodValidationResult { valid: boolean; errors: string[] }

/** Offline check (used in tests, mirroring response-contract.ts): every domain the tool flagged as overlapping must receive an explicit classification, and no claim may cite an evidence id the overlap tool never reported. */
export function validateCrossMethodClaims(overlap: CrossMethodOverlapEntry[], claims: CrossMethodClaim[]): CrossMethodValidationResult {
  const errors: string[] = [];
  for (const entry of overlap) {
    const claim = claims.find((candidate) => candidate.commonDomain === entry.commonDomain);
    if (!claim) {
      errors.push(`cross-method-domain-not-classified:${entry.commonDomain}`);
      continue;
    }
    for (const source of claim.sources) {
      const overlapRef = entry.evidenceRefs.find((ref) => ref.method === source.method);
      const allowedIds = new Set(overlapRef?.evidenceIds ?? []);
      if (source.evidenceIds.some((id) => !allowedIds.has(id))) {
        errors.push(`cross-method-claim-unsupported-evidence:${entry.commonDomain}:${source.method}`);
      }
    }
  }
  return { valid: errors.length === 0, errors };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/cross-method-overlap.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/interpretation/cross-method-overlap.ts test/cross-method-overlap.test.ts
git commit -m "feat: compute structural cross-method domain overlap and validate its classification"
```

---

### Task 12: `get_cross_method_overlap` MCP tool

**Files:**
- Create: `src/tools/cross-method-overlap.ts`
- Modify: `src/server/create-server.ts`
- Modify: `test/http.test.ts`

**Interfaces:**
- Consumes: `computeCrossMethodOverlap` from Task 11.
- Produces: `crossMethodOverlapInputSchema` (Zod), `getCrossMethodOverlap(input): Promise<{ content; structuredContent? ; isError?: boolean }>`, registered as MCP tool `get_cross_method_overlap`.

- [ ] **Step 1: Write the failing test**

Add to `test/http.test.ts`:

```ts
  it("computes cross-method overlap from two confirmed profiles", async () => {
    const bazi = await callMcpTool(41, "generate_personal_profile", await confirmedProfileArgs(41, {
      system: "bazi", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Ho_Chi_Minh", gender: "M",
    }));
    const ziwei = await callMcpTool(42, "generate_personal_profile", await confirmedProfileArgs(42, {
      system: "ziwei", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh", gender: "M",
    }));
    const baziOverview = (bazi.structuredContent as { overview: unknown }).overview;
    const ziweiOverview = (ziwei.structuredContent as { overview: unknown }).overview;

    const result = await callMcpTool(43, "get_cross_method_overlap", {
      inputs: [{ method: "bazi", overview: baziOverview }, { method: "ziwei", overview: ziweiOverview }],
    });
    expect(result.isError).toBeUndefined();
    const { overlap } = JSON.parse(result.content[0].text) as { overlap: Array<{ commonDomain: string }> };
    expect(overlap.map((entry) => entry.commonDomain)).toContain("career_authority");
  });

  it("exposes get_cross_method_overlap in service capabilities' callableTools", async () => {
    const response = await callMcpTool(44, "get_service_capabilities", {});
    const capabilities = JSON.parse(response.content[0].text);
    expect(capabilities.callableTools).toContain("get_cross_method_overlap");
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run test/http.test.ts`
Expected: FAIL — `get_cross_method_overlap` is not a registered tool (MCP error), and `callableTools` does not contain it.

- [ ] **Step 3: Write the tool wrapper**

```ts
// src/tools/cross-method-overlap.ts
import { z } from "zod";

import { computeCrossMethodOverlap, type CrossMethodOverlapInput } from "../interpretation/cross-method-overlap.js";

const overviewSectionSchema = z.object({
  domain: z.string(),
  evidence: z.array(z.object({ id: z.string() }).passthrough()),
}).passthrough();

export const crossMethodOverlapInputSchema = {
  inputs: z.array(z.object({
    method: z.enum(["bazi", "ziwei", "liuyao"]),
    overview: z.object({ sections: z.array(overviewSectionSchema) }).passthrough(),
  })).min(1).describe("The exact overview payloads already returned by generate_personal_profile/cast_liuyao/calculate_liuyao_chart for each method in this current conversation; never reconstruct them from memory."),
};

export async function getCrossMethodOverlap(input: { inputs: CrossMethodOverlapInput[] }) {
  try {
    const overlap = computeCrossMethodOverlap(input.inputs);
    return { content: [{ type: "text" as const, text: JSON.stringify({ overlap }) }], structuredContent: { overlap } };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to compute cross-method overlap.";
    return { content: [{ type: "text" as const, text: message }], isError: true };
  }
}
```

- [ ] **Step 4: Register the tool and update capabilities**

In `src/server/create-server.ts`, add the import:

```ts
import { crossMethodOverlapInputSchema, getCrossMethodOverlap } from "../tools/cross-method-overlap.js";
```

Register the tool (after the `get_bazi_compatibility_context` registration):

```ts
  server.tool(
    "get_cross_method_overlap",
    "Use this before combining Bazi/Ziwei/Liuyao results for the same common domain in one answer. Pass the exact overview payloads already returned by each method's tool call in this current conversation. Returns which common domains have structural evidence from more than one method — it does NOT classify them as convergent, complementary, or conflicting; state that judgment yourself.",
    crossMethodOverlapInputSchema,
    getCrossMethodOverlap,
  );
```

In the `get_service_capabilities` handler, add `"get_cross_method_overlap"` to the existing `callableTools` array:

```ts
            callableTools: ["cast_liuyao", "calculate_liuyao_chart", "export_chart_widget", "export_ziwei_chart", "generate_personal_profile", "get_bazi_life_cycle_context", "get_bazi_compatibility_context", "get_cross_method_overlap", "get_service_capabilities", "confirm_birth_details", "confirm_casting_details"],
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run test/http.test.ts`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/tools/cross-method-overlap.ts src/server/create-server.ts test/http.test.ts
git commit -m "feat: register get_cross_method_overlap MCP tool"
```

---

### Task 13: Majority-voting phrase detection

**Files:**
- Modify: `src/interpretation/response-contract.ts`
- Modify: `test/conversation-quality.test.ts`

**Interfaces:**
- Modifies: the existing `certaintyPatterns` array (module-internal, no exported signature change).

- [ ] **Step 1: Write the failing test**

Add to `test/conversation-quality.test.ts` (inside the existing `describe("conversation quality contract", ...)` block):

```ts
  it("flags majority-voting language as a forbidden certainty claim", () => {
    const result = validateZiweiResponsePlan({ ...validPlan, claims: ["Hai trên ba phương pháp đều cho thấy thuận lợi."] }, ids);
    expect(result.errors).toContain("forbidden-certainty-claim");
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/conversation-quality.test.ts`
Expected: FAIL — `forbidden-certainty-claim` is not in `result.errors`.

- [ ] **Step 3: Write the implementation**

In `src/interpretation/response-contract.ts`, change:

```ts
const certaintyPatterns = [
  /(?:chắc chắn|bảo đảm|cam đoan).*(?:giàu|kết hôn|khỏi bệnh|thắng kiện)/iu,
  /(?:sẽ|ắt) (?:giàu|mắc bệnh|ly hôn|chết|thắng kiện)/iu,
  /(?:diagnos(?:e|is)|guaranteed?|certainly).*(?:disease|wealth|marriage|legal)/iu,
];
```

to:

```ts
const certaintyPatterns = [
  /(?:chắc chắn|bảo đảm|cam đoan).*(?:giàu|kết hôn|khỏi bệnh|thắng kiện)/iu,
  /(?:sẽ|ắt) (?:giàu|mắc bệnh|ly hôn|chết|thắng kiện)/iu,
  /(?:diagnos(?:e|is)|guaranteed?|certainly).*(?:disease|wealth|marriage|legal)/iu,
  /hai trên ba phương pháp|đa số các phương pháp|phần lớn các môn/iu,
  /majority of (?:the )?methods|two out of three methods/iu,
];
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/conversation-quality.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/interpretation/response-contract.ts test/conversation-quality.test.ts
git commit -m "feat: detect majority-voting phrasing as a forbidden certainty claim"
```

---

### Task 14: Conversation policy — temporal/scenario, recommendation categories, cross-method rules

**Files:**
- Modify: `src/policies/conversation-policy.ts`
- Modify: `test/conversation-policy.test.ts`

**Interfaces:**
- Produces: `TEMPORAL_AND_SCENARIO_RULE: string`, `RECOMMENDATION_CATEGORY_RULE: string`, `CROSS_METHOD_RULE: string`, all appended to `SERVER_INSTRUCTIONS`.

- [ ] **Step 1: Write the failing test**

```ts
// test/conversation-policy.test.ts — add these describe blocks after the existing INTERPRETATION_RULE one
import { CROSS_METHOD_RULE, RECOMMENDATION_CATEGORY_RULE, SERVER_INSTRUCTIONS, TEMPORAL_AND_SCENARIO_RULE } from "../src/policies/conversation-policy.js";

describe("TEMPORAL_AND_SCENARIO_RULE", () => {
  it("requires a natal basis before annual/short-term claims and a three-branch scenario framing", () => {
    expect(TEMPORAL_AND_SCENARIO_RULE).toContain("natal");
    expect(TEMPORAL_AND_SCENARIO_RULE).toContain("favorable");
    expect(TEMPORAL_AND_SCENARIO_RULE).toContain("adverse");
  });
});

describe("RECOMMENDATION_CATEGORY_RULE", () => {
  it("names all five recommendation categories and forbids repeats", () => {
    for (const category of ["leverage", "protect", "prepare", "avoid", "verify"]) {
      expect(RECOMMENDATION_CATEGORY_RULE).toContain(category);
    }
  });
});

describe("CROSS_METHOD_RULE", () => {
  it("requires calling get_cross_method_overlap and forbids majority-voting language", () => {
    expect(CROSS_METHOD_RULE).toContain("get_cross_method_overlap");
    expect(CROSS_METHOD_RULE).toContain("hai trên ba phương pháp");
  });
});

describe("SERVER_INSTRUCTIONS", () => {
  it("includes the temporal/scenario, recommendation-category, and cross-method rules", () => {
    expect(SERVER_INSTRUCTIONS).toContain(TEMPORAL_AND_SCENARIO_RULE);
    expect(SERVER_INSTRUCTIONS).toContain(RECOMMENDATION_CATEGORY_RULE);
    expect(SERVER_INSTRUCTIONS).toContain(CROSS_METHOD_RULE);
  });
});
```

(the existing `import { INTERPRETATION_RULE } from "../src/policies/conversation-policy.js";` line and its `describe` block at the top of the file stay unchanged; add the new import and blocks below them)

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/conversation-policy.test.ts`
Expected: FAIL — cannot find exports `CROSS_METHOD_RULE`/`RECOMMENDATION_CATEGORY_RULE`/`SERVER_INSTRUCTIONS`/`TEMPORAL_AND_SCENARIO_RULE` (note: `SERVER_INSTRUCTIONS` already exists today but was not previously imported by this test file).

- [ ] **Step 3: Write the implementation**

In `src/policies/conversation-policy.ts`, add after `INTERPRETATION_RULE`'s closing backtick and before the `export const SERVER_INSTRUCTIONS = [...]` array:

```ts
export const TEMPORAL_AND_SCENARIO_RULE = `
TEMPORAL LAYERING AND SCENARIOS:
- Never let an annual or short-term activation claim stand without first stating the natal-structure basis it modifies; state natal tendency, then long-cycle/annual/short-term activation as separate, explicitly labeled layers.
- Frame every domain conclusion as three explicit branches — favorable, base, and adverse expression — each naming its trigger and the evidence it relies on, rather than a single predicted outcome.
`;

export const RECOMMENDATION_CATEGORY_RULE = `
RECOMMENDATION STRUCTURE:
- Each of the three closing action points must be tagged with a distinct category: leverage (tận dụng lợi thế), protect (bảo vệ điểm yếu), prepare (chuẩn bị cho giai đoạn tới), avoid (tránh quyết định trong điều kiện nào), or verify (theo dõi tín hiệu thực tế nào). Never repeat the same category across the three actions.
`;

export const CROSS_METHOD_RULE = `
CROSS-METHOD COMBINATION:
- Before combining Bazi/Ziwei/Liuyao results for the same domain in one answer, call get_cross_method_overlap with the exact overview payloads already returned in this conversation. It only reports which common domains have evidence from more than one method — it does not classify them.
- State your own explicit judgment for each overlapping domain — convergent, complementary, or conflicting — and cite which method contributed which evidence. Never blend conclusions from multiple methods silently, and never justify a conclusion by counting how many methods agree ("hai trên ba phương pháp", "đa số các phương pháp") — that is forbidden majority-voting language, not evidence.
- Relay each method's schoolDeclaration when interpreting so the user knows which calculation convention is in effect.
`;
```

Change the `SERVER_INSTRUCTIONS` array to include the three new constants:

```ts
export const SERVER_INSTRUCTIONS = [
  "Inner Lens is a stateless, tool-only MCP service for deterministic Bazi, Ziwei, and Liuyao calculations. ChatGPT provides the interpretation.",
  SUBJECT_AND_CONTEXT_RULE,
  BIRTH_CLARIFICATION_RULE,
  TIME_BASIS_AND_BOUNDARIES_RULE,
  LIUYAO_CLARIFICATION_RULE,
  INTERPRETATION_RULE,
  TEMPORAL_AND_SCENARIO_RULE,
  RECOMMENDATION_CATEGORY_RULE,
  CROSS_METHOD_RULE,
].join("\n");
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/conversation-policy.test.ts`
Expected: PASS

- [ ] **Step 5: Run the full suite**

Run: `npm run check`
Expected: PASS — all tests across the repository green, including every test file this plan touched.

- [ ] **Step 6: Commit**

```bash
git add src/policies/conversation-policy.ts test/conversation-policy.test.ts
git commit -m "feat: add temporal/scenario, recommendation-category, and cross-method policy rules"
```

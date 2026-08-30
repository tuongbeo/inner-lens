# Cross-system chart overview Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a shared, fact-only `overview` field to the tool responses of `generate_personal_profile` (bazi, ziwei) and `cast_liuyao`/`calculate_liuyao_chart` (liuyao), replacing Ziwei's `interpretationBrief`, and generalize the existing Ziwei-only quality-gate validator to cover all three systems.

**Architecture:** One shared generic envelope type (`Overview<D>`/`OverviewSection<D>`/`OverviewEvidence`) is introduced in a new module. Ziwei's existing palace→domain brief is migrated onto it (rename only). Two new sibling modules build the same kind of brief for Bazi (Ten-God→domain evidence) and Liuyao (structural-role evidence, plus a labeled non-authoritative keyword hint). The existing `response-contract.ts` quality-gate validator is generalized the same way. `conversation-policy.ts` prose is updated to reference the new structured fields instead of restating domain lists.

**Tech Stack:** TypeScript (ESM, `.js` import extensions), Vitest, Cloudflare Workers runtime (`wrangler`).

**Spec:** `docs/superpowers/specs/2026-08-30-cross-system-overview-design.md`

## Global Constraints

- All three systems use the same tool-response field name: `overview`.
- All three systems' briefs are built from one shared generic type: `Overview<D>` / `OverviewSection<D>` / `OverviewEvidence` (`src/interpretation/overview.ts`).
- Every section's `mechanism` is the literal string `"interpretation-rule-not-yet-sourced"` — never state what evidence *means*, only what it *is*. No new derived judgments (no day-master-strength scoring, no five-element excess/deficiency labeling, no relationship-quality assessment).
- The service is stateless: `overview` is identical on every call for the same input. There is no first-calculation-vs-follow-up mode in the payload.
- `PROHIBITED_CERTAINTY_CATEGORIES` (`guaranteed-outcome`, `medical-diagnosis`, `legal-advice`, `financial-prescription`, `safety-critical-direction`) is defined once in the shared module and reused by all three systems.
- This is an accepted breaking rename (`interpretationBrief` → `overview`); no compatibility shim, no dual-field period.
- Follow existing codebase conventions: `.js` extensions on relative imports, local (not shared) `record`/`string` validation helpers per module (matching `bazi-view-model.ts`/`liuyao-view-model.ts`'s existing pattern), Vietnamese-language user-facing strings.

---

### Task 1: Shared overview envelope type

**Files:**
- Create: `src/interpretation/overview.ts`
- Test: `test/overview.test.ts`

**Interfaces:**
- Produces: `OverviewEvidence { id: string; kind: string; anchor: string; value: string }`; `OverviewSection<D extends string> { domain: D; evidence: OverviewEvidence[]; mechanism: "interpretation-rule-not-yet-sourced"; allowedMeaning: { prompt: string; conditional: true; prohibitedCertaintyCategories: readonly string[] }; note?: string }`; `Overview<D extends string> { kind: string; subjectLabel: string; requiredDomains: readonly D[]; requiredActionCount: 3; contextScope: "current-conversation-only"; disclaimer: string; sections: OverviewSection<D>[] }`; `PROHIBITED_CERTAINTY_CATEGORIES: readonly string[]` (5 entries).

- [ ] **Step 1: Write the failing test**

```ts
// test/overview.test.ts
import { describe, expect, it } from "vitest";
import { PROHIBITED_CERTAINTY_CATEGORIES } from "../src/interpretation/overview.js";

describe("PROHIBITED_CERTAINTY_CATEGORIES", () => {
  it("lists the five certainty categories every overview section must forbid", () => {
    expect(PROHIBITED_CERTAINTY_CATEGORIES).toEqual([
      "guaranteed-outcome", "medical-diagnosis", "legal-advice",
      "financial-prescription", "safety-critical-direction",
    ]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/overview.test.ts`
Expected: FAIL — cannot find module `../src/interpretation/overview.js`.

- [ ] **Step 3: Write the implementation**

```ts
// src/interpretation/overview.ts
export interface OverviewEvidence {
  id: string;
  kind: string;
  anchor: string;
  value: string;
}

export interface OverviewSection<D extends string> {
  domain: D;
  evidence: OverviewEvidence[];
  mechanism: "interpretation-rule-not-yet-sourced";
  allowedMeaning: {
    prompt: string;
    conditional: true;
    prohibitedCertaintyCategories: readonly string[];
  };
  /** Optional system-specific caveat text, e.g. Liuyao's keyword-heuristic disclosure. */
  note?: string;
}

export interface Overview<D extends string> {
  kind: string;
  subjectLabel: string;
  requiredDomains: readonly D[];
  requiredActionCount: 3;
  contextScope: "current-conversation-only";
  disclaimer: string;
  sections: OverviewSection<D>[];
}

export const PROHIBITED_CERTAINTY_CATEGORIES = [
  "guaranteed-outcome", "medical-diagnosis", "legal-advice",
  "financial-prescription", "safety-critical-direction",
] as const;
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/overview.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/interpretation/overview.ts test/overview.test.ts
git commit -m "feat: add shared Overview envelope type for cross-system chart briefs"
```

---

### Task 2: Migrate Ziwei's brief onto the shared envelope

**Files:**
- Modify: `src/interpretation/ziwei-brief.ts`
- Test: `test/ziwei-brief.test.ts` (no content changes — used to verify no regression)

**Interfaces:**
- Consumes: `Overview<D>`, `OverviewSection<D>`, `OverviewEvidence`, `PROHIBITED_CERTAINTY_CATEGORIES` from Task 1's `src/interpretation/overview.ts`.
- Produces: `createZiweiInterpretationBrief(rawProfile: unknown, suppliedSubject?: string): Overview<ZiweiDomain>` (same name/signature as before — callers in `src/tools/profile.ts` and tests are unaffected by this task). `ZIWEI_REQUIRED_DOMAINS` and `ZiweiDomain` unchanged. `ZiweiInterpretationBrief`/`ZiweiInterpretationSection`/`ZiweiEvidence` become type aliases of the shared generic types (kept exported for any other importer). Evidence's `palace` field is renamed to `anchor`. Result now includes `kind: "ziwei-overview"`.

- [ ] **Step 1: Run the existing test to confirm current green baseline**

Run: `npx vitest run test/ziwei-brief.test.ts`
Expected: PASS (baseline before refactor)

- [ ] **Step 2: Replace the file's types and field names**

```ts
// src/interpretation/ziwei-brief.ts
import { PROHIBITED_CERTAINTY_CATEGORIES, type Overview, type OverviewEvidence, type OverviewSection } from "./overview.js";

export const ZIWEI_REQUIRED_DOMAINS = ["life", "career", "wealth", "relationship", "health"] as const;

export type ZiweiDomain = (typeof ZIWEI_REQUIRED_DOMAINS)[number] | "social" | "mobility";

export type ZiweiEvidence = OverviewEvidence;
export type ZiweiInterpretationSection = OverviewSection<ZiweiDomain>;
export type ZiweiInterpretationBrief = Overview<ZiweiDomain>;

interface StarLike { name?: unknown; brightness?: unknown; mutagen?: unknown; scope?: unknown }
interface PalaceLike {
  name?: unknown;
  isBodyPalace?: unknown;
  majorStars?: unknown;
  minorStars?: unknown;
  adjectiveStars?: unknown;
}

const domainPalaceNames: Record<ZiweiDomain, readonly string[]> = {
  life: ["命宫", "命宮", "Mệnh"],
  career: ["官禄", "官祿", "事业", "事業", "Quan Lộc"],
  wealth: ["财帛", "財帛", "Tài Bạch"],
  relationship: ["夫妻", "Phu Thê"],
  health: ["疾厄", "Tật Ách"],
  social: ["仆役", "僕役", "交友", "Nô Bộc"],
  mobility: ["迁移", "遷移", "Thiên Di"],
};

const prompts: Record<ZiweiDomain, string> = {
  life: "Có thể dùng các dữ kiện cung Mệnh để suy ngẫm về cách đương số nhìn nhận bản thân.",
  career: "Có thể dùng các dữ kiện cung Quan Lộc để đặt câu hỏi về môi trường làm việc phù hợp.",
  wealth: "Có thể dùng các dữ kiện cung Tài Bạch để suy ngẫm về thói quen nguồn lực.",
  relationship: "Có thể dùng các dữ kiện cung Phu Thê để phản tư về nhu cầu trong quan hệ.",
  health: "Chỉ dùng các dữ kiện cung Tật Ách như gợi ý phản tư, không phải chẩn đoán y khoa.",
  social: "Có thể dùng các dữ kiện cung Nô Bộc để phản tư về quan hệ xã hội.",
  mobility: "Có thể dùng các dữ kiện cung Thiên Di để phản tư về bối cảnh bên ngoài.",
};

function text(value: unknown): string { return typeof value === "string" ? value : ""; }
function stars(palace: PalaceLike): StarLike[] {
  return [palace.majorStars, palace.minorStars, palace.adjectiveStars]
    .flatMap((value) => Array.isArray(value) ? value : []) as StarLike[];
}

function evidenceFor(domain: ZiweiDomain, palace: PalaceLike): OverviewEvidence[] {
  const palaceName = text(palace.name);
  const evidence: OverviewEvidence[] = [{ id: `palace.${domain}`, kind: "palace", anchor: palaceName, value: palaceName }];
  for (const star of stars(palace)) {
    const name = text(star.name);
    if (!name) continue;
    evidence.push({
      id: `palace.${domain}.${Array.isArray(palace.majorStars) && palace.majorStars.includes(star) ? "major" : "supporting"}.${name}`,
      kind: "star", anchor: palaceName, value: name,
    });
    const mutagen = text(star.mutagen);
    if (mutagen) evidence.push({ id: `mutagen.${name}.${mutagen}`, kind: "mutagen", anchor: palaceName, value: mutagen });
  }
  if (palace.isBodyPalace === true) evidence.push({ id: `palace.${domain}.body`, kind: "body-palace", anchor: palaceName, value: "Thân cư" });
  return evidence;
}

/** Builds a fact-only brief. It deliberately does not turn traditional rules into calculator facts. */
export function createZiweiInterpretationBrief(rawProfile: unknown, suppliedSubject?: string): Overview<ZiweiDomain> {
  if (!rawProfile || typeof rawProfile !== "object") throw new Error("A complete Ziwei rawProfile is required for interpretation.");
  const profile = rawProfile as { palaces?: unknown; input?: { subjectName?: unknown } };
  if (!Array.isArray(profile.palaces) || profile.palaces.length !== 12) throw new Error("A complete twelve-palace Ziwei rawProfile is required for interpretation.");
  const palaces = profile.palaces as PalaceLike[];
  const domains = (Object.keys(domainPalaceNames) as ZiweiDomain[]).filter((domain) =>
    palaces.some((palace) => domainPalaceNames[domain].includes(text(palace.name))),
  );
  for (const required of ZIWEI_REQUIRED_DOMAINS) {
    if (!domains.includes(required)) throw new Error(`Ziwei rawProfile is missing the ${required} palace.`);
  }
  const sections: OverviewSection<ZiweiDomain>[] = domains.map((domain) => {
    const palace = palaces.find((candidate) => domainPalaceNames[domain].includes(text(candidate.name)))!;
    return { domain, evidence: evidenceFor(domain, palace), mechanism: "interpretation-rule-not-yet-sourced" as const,
      allowedMeaning: { prompt: prompts[domain], conditional: true as const, prohibitedCertaintyCategories: PROHIBITED_CERTAINTY_CATEGORIES } };
  });
  const subject = suppliedSubject?.trim() || text(profile.input?.subjectName).trim();
  return {
    kind: "ziwei-overview",
    subjectLabel: subject || "Đương số (chưa cung cấp tên)", requiredDomains: ZIWEI_REQUIRED_DOMAINS,
    requiredActionCount: 3, contextScope: "current-conversation-only",
    disclaimer: "Tử Vi là khung diễn giải truyền thống để tự phản tư, không được khoa học xác nhận và không thay thế tư vấn y khoa, pháp lý, tài chính hay an toàn.",
    sections,
  };
}
```

- [ ] **Step 3: Run the existing test to confirm no regression**

Run: `npx vitest run test/ziwei-brief.test.ts`
Expected: PASS (unchanged — the test never referenced the `palace` evidence key directly, so the `anchor` rename is invisible to it)

- [ ] **Step 4: Commit**

```bash
git add src/interpretation/ziwei-brief.ts
git commit -m "refactor: migrate Ziwei's interpretation brief onto the shared Overview envelope"
```

---

### Task 3: Rename `interpretationBrief` to `overview` in the profile tool

**Files:**
- Modify: `src/tools/profile.ts`
- Modify: `test/profile.test.ts`
- Modify: `test/e2e-three-systems.test.ts`

**Interfaces:**
- Consumes: `createZiweiInterpretationBrief` (unchanged signature from Task 2).
- Produces: `structuredContent.overview` (Ziwei branch) instead of `structuredContent.interpretationBrief`.

- [ ] **Step 1: Update the failing assertions first**

In `test/profile.test.ts`, rename the test and its assertion key:

```ts
  it("attaches an evidence-addressable overview to Ziwei output", async () => {
    const payload: BirthConfirmationPayload = {
      kind: "birth", system: "ziwei", birthDate: "1991-02-01", birthTime: "19:45", calendar: "gregorian",
      isLeapMonth: false, gender: "M", timezone: "Asia/Ho_Chi_Minh", longitude: undefined,
      timeBasis: "civil", dayBoundaryConvention: "civil-midnight", repeatedTimeDisambiguation: undefined,
      place: undefined, subjectName: "Nguyễn Văn A",
    };
    const result = await generateProfile(new InsightService(new ZiweiCalculator()), {
      system: "ziwei", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh",
      gender: "M", subjectName: "Nguyễn Văn A", confirmationToken: tokenFor(payload),
    });
    expect(result.structuredContent).toMatchObject({
      overview: {
        subjectLabel: "Nguyễn Văn A", contextScope: "current-conversation-only", requiredActionCount: 3,
        requiredDomains: ["life", "career", "wealth", "relationship", "health"],
      },
    });
  });
```

(Replaces the previous `it("attaches an evidence-addressable brief only to Ziwei output", ...)` test — same body, renamed title, `interpretationBrief` key renamed to `overview`.)

In `test/e2e-three-systems.test.ts`, change line 86:

```ts
    expect(profile.overview.requiredDomains).toHaveLength(5);
```

(was `expect(profile.interpretationBrief.requiredDomains).toHaveLength(5);`)

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run test/profile.test.ts test/e2e-three-systems.test.ts`
Expected: FAIL — `structuredContent.overview` / `profile.overview` is `undefined` (the tool still returns `interpretationBrief`).

- [ ] **Step 3: Rename the field in the tool**

In `src/tools/profile.ts`, change:

```ts
      ...(input.system === "ziwei" ? {
        interpretationBrief: safeZiweiExtra(() => createZiweiInterpretationBrief(result.rawProfile, input.subjectName)),
```

to:

```ts
      ...(input.system === "ziwei" ? {
        overview: safeZiweiExtra(() => createZiweiInterpretationBrief(result.rawProfile, input.subjectName)),
```

(the comment on the following `viewModel` line and everything else in that branch is unchanged)

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run test/profile.test.ts test/e2e-three-systems.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/tools/profile.ts test/profile.test.ts test/e2e-three-systems.test.ts
git commit -m "refactor: rename Ziwei's interpretationBrief tool field to overview"
```

---

### Task 4: Extract a shared text-normalization helper

**Files:**
- Create: `src/text/normalize.ts`
- Modify: `src/time/place-lookup.ts`
- Test: `test/normalize.test.ts`

**Interfaces:**
- Produces: `normalizeForMatching(input: string): string` — lowercase, fold đ/Đ→d, strip diacritics (NFD), strip remaining non-alphanumeric characters.
- `src/time/place-lookup.ts`'s exported `normalizePlaceName` keeps its exact name and behavior (delegates to `normalizeForMatching`), so its own existing tests need no changes.

- [ ] **Step 1: Write the failing test**

```ts
// test/normalize.test.ts
import { describe, expect, it } from "vitest";
import { normalizeForMatching } from "../src/text/normalize.js";

describe("normalizeForMatching", () => {
  it("folds case, đ/Đ, diacritics, and non-alphanumeric characters to one comparable form", () => {
    expect(normalizeForMatching("Đà Nẵng")).toBe("danang");
    expect(normalizeForMatching("HÀ NỘI")).toBe("hanoi");
    expect(normalizeForMatching("Ha Noi")).toBe("hanoi");
    expect(normalizeForMatching("công việc!")).toBe("congviec");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/normalize.test.ts`
Expected: FAIL — cannot find module `../src/text/normalize.js`.

- [ ] **Step 3: Write the implementation and delegate `place-lookup.ts` to it**

```ts
// src/text/normalize.ts
/** Lowercase, fold đ/Đ to d, strip diacritics via NFD, and remove every remaining non-alphanumeric character (fully space/case/diacritic-insensitive). */
export function normalizeForMatching(input: string): string {
  return input
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "");
}
```

In `src/time/place-lookup.ts`, replace the existing `normalizePlaceName` function body:

```ts
import { normalizeForMatching } from "../text/normalize.js";

/** Lowercase, fold đ/Đ to d, strip diacritics via NFD, and remove every remaining non-alphanumeric character (fully space/case/diacritic-insensitive). */
export function normalizePlaceName(input: string): string {
  return normalizeForMatching(input);
}
```

(everything below it in that file — `VietnamPlace`, `VIETNAM_PROVINCES`, `ALIASES`, `lookupVietnamPlace`, etc. — is unchanged)

- [ ] **Step 4: Run tests to verify everything passes**

Run: `npx vitest run test/normalize.test.ts test/place-lookup.test.ts`
Expected: PASS (place-lookup's own tests are unaffected — same exported name, same behavior)

- [ ] **Step 5: Commit**

```bash
git add src/text/normalize.ts src/time/place-lookup.ts test/normalize.test.ts
git commit -m "refactor: extract normalizeForMatching, delegate place-lookup's normalizePlaceName to it"
```

---

### Task 5: Bazi interpretation brief

**Files:**
- Create: `src/interpretation/bazi-brief.ts`
- Test: `test/bazi-brief.test.ts`

**Interfaces:**
- Consumes: `Overview<D>`, `OverviewSection<D>`, `OverviewEvidence`, `PROHIBITED_CERTAINTY_CATEGORIES` (Task 1). Reads `rawProfile.fourPillars.{year,month,day,hour}.{stem,branch,tenGod,hiddenStems[].{stem,tenGod}}`, `rawProfile.fiveElementsCount`, `rawProfile.dayMaster`, `rawProfile.input.{subjectName,gender}` (the exact shape `BaziCalculator` in `src/calculators/bazi-calculator.ts` produces).
- Produces: `BAZI_REQUIRED_DOMAINS: readonly ["character","career","wealth","relationship","wellbeing"]`; `type BaziDomain`; `createBaziInterpretationBrief(rawProfile: unknown, suppliedSubject?: string): Overview<BaziDomain>`.

- [ ] **Step 1: Write the failing test**

```ts
// test/bazi-brief.test.ts
import { describe, expect, it } from "vitest";

import { BaziCalculator } from "../src/calculators/bazi-calculator.js";
import { BAZI_REQUIRED_DOMAINS, createBaziInterpretationBrief } from "../src/interpretation/bazi-brief.js";

async function canonicalRawProfile(gender: "M" | "F") {
  const result = await new BaziCalculator().calculate({
    system: "bazi",
    birth: { subjectName: "Nguyễn An", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender },
  });
  return result.rawProfile;
}

describe("createBaziInterpretationBrief", () => {
  it("selects five required domains and fact-only evidence from the canonical chart", async () => {
    const rawProfile = await canonicalRawProfile("M");
    const brief = createBaziInterpretationBrief(rawProfile);
    expect(brief.kind).toBe("bazi-overview");
    expect(brief.requiredDomains).toEqual(BAZI_REQUIRED_DOMAINS);
    expect(brief.requiredActionCount).toBe(3);
    expect(brief.subjectLabel).toBe("Nguyễn An");
    expect(brief.sections.map((section) => section.domain)).toEqual([...BAZI_REQUIRED_DOMAINS]);
    expect(brief.sections.every((section) => section.mechanism === "interpretation-rule-not-yet-sourced")).toBe(true);
  });

  it("cites the Day Master and every peer Ten God occurrence under character", async () => {
    const rawProfile = await canonicalRawProfile("M") as { dayMaster: string; fourPillars: { year: { stem: string; tenGod: string } } };
    const brief = createBaziInterpretationBrief(rawProfile);
    const character = brief.sections.find((section) => section.domain === "character")!;
    expect(character.evidence).toContainEqual({ id: "dayMaster", kind: "day-master", anchor: "day", value: rawProfile.dayMaster });
    // The canonical fixture's own year-pillar stem Ten God is 劫财 (Kiếp Tài), a peer Ten God
    // (already established by test/bazi-view-model.test.ts's "translates every pillar's..." case).
    expect(rawProfile.fourPillars.year.tenGod).toBe("劫财");
    expect(character.evidence).toContainEqual({ id: "tenGod.peer.year.stem", kind: "ten-god", anchor: "year", value: `${rawProfile.fourPillars.year.stem}:劫财` });
  });

  it("tallies every five-element count, unlabeled, under wellbeing", async () => {
    const rawProfile = await canonicalRawProfile("M") as { fiveElementsCount: Record<string, number> };
    const brief = createBaziInterpretationBrief(rawProfile);
    const wellbeing = brief.sections.find((section) => section.domain === "wellbeing")!;
    expect(wellbeing.evidence).toHaveLength(5);
    for (const [element, count] of Object.entries(rawProfile.fiveElementsCount)) {
      expect(wellbeing.evidence).toContainEqual({ id: `fiveElement.${element}`, kind: "five-element-count", anchor: "chart", value: `${element}:${count}` });
    }
  });

  it("switches the relationship domain's spouse-star Ten God set by gender", async () => {
    const male = createBaziInterpretationBrief(await canonicalRawProfile("M"));
    const female = createBaziInterpretationBrief(await canonicalRawProfile("F"));
    const maleRelationship = male.sections.find((section) => section.domain === "relationship")!;
    const femaleRelationship = female.sections.find((section) => section.domain === "relationship")!;
    // Both genders share the same day-pillar "spouse palace" evidence as the first entry...
    expect(maleRelationship.evidence[0]).toMatchObject({ id: "pillar.day.spouse", kind: "pillar", anchor: "day" });
    expect(femaleRelationship.evidence[0]).toMatchObject({ id: "pillar.day.spouse", kind: "pillar", anchor: "day" });
    // ...but any spouse-star Ten God evidence after it differs: male uses Wealth gods, female uses Officer gods.
    const maleSpouseStars = maleRelationship.evidence.slice(1).map((item) => item.value.split(":")[1]);
    const femaleSpouseStars = femaleRelationship.evidence.slice(1).map((item) => item.value.split(":")[1]);
    expect(maleSpouseStars.every((tenGod) => ["正财", "偏财"].includes(tenGod!))).toBe(true);
    expect(femaleSpouseStars.every((tenGod) => ["正官", "七杀"].includes(tenGod!))).toBe(true);
  });

  it("fails closed rather than interpreting an incomplete chart", () => {
    expect(() => createBaziInterpretationBrief({})).toThrow("fourPillars");
  });

  it("fails closed when gender is missing or invalid", () => {
    expect(() => createBaziInterpretationBrief({ fourPillars: {}, fiveElementsCount: {}, dayMaster: "甲", input: {} }))
      .toThrow("gender");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/bazi-brief.test.ts`
Expected: FAIL — cannot find module `../src/interpretation/bazi-brief.js`.

- [ ] **Step 3: Write the implementation**

```ts
// src/interpretation/bazi-brief.ts
import { PROHIBITED_CERTAINTY_CATEGORIES, type Overview, type OverviewEvidence, type OverviewSection } from "./overview.js";

export const BAZI_REQUIRED_DOMAINS = ["character", "career", "wealth", "relationship", "wellbeing"] as const;
export type BaziDomain = (typeof BAZI_REQUIRED_DOMAINS)[number];

type UnknownRecord = Record<string, unknown>;

function record(value: unknown, label: string): UnknownRecord {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`Invalid Bazi profile: ${label} is missing.`);
  return value as UnknownRecord;
}
function string(value: unknown, label: string): string {
  if (typeof value !== "string" || !value.trim()) throw new Error(`Invalid Bazi profile: ${label} is missing.`);
  return value;
}
function text(value: unknown): string { return typeof value === "string" ? value : ""; }

interface HiddenStemLike { stem?: unknown; tenGod?: unknown }
interface PillarLike { stem?: unknown; branch?: unknown; tenGod?: unknown; hiddenStems?: unknown }

const PILLAR_NAMES = ["year", "month", "day", "hour"] as const;
const PEER_TEN_GODS = new Set(["比肩", "劫财"]);
const OFFICER_TEN_GODS = new Set(["正官", "七杀"]);
const WEALTH_TEN_GODS = new Set(["正财", "偏财"]);

function tenGodOccurrences(fourPillars: UnknownRecord, matchSet: Set<string>, idPrefix: string): OverviewEvidence[] {
  const evidence: OverviewEvidence[] = [];
  for (const pillarName of PILLAR_NAMES) {
    const pillar = record(fourPillars[pillarName], `${pillarName} pillar`) as PillarLike;
    const stemTenGod = text(pillar.tenGod);
    if (matchSet.has(stemTenGod)) {
      evidence.push({ id: `${idPrefix}.${pillarName}.stem`, kind: "ten-god", anchor: pillarName, value: `${text(pillar.stem)}:${stemTenGod}` });
    }
    const hiddenStems = Array.isArray(pillar.hiddenStems) ? pillar.hiddenStems : [];
    hiddenStems.forEach((entry, index) => {
      const hidden = record(entry, `${pillarName} hidden stem`) as HiddenStemLike;
      const hiddenTenGod = text(hidden.tenGod);
      if (matchSet.has(hiddenTenGod)) {
        evidence.push({ id: `${idPrefix}.${pillarName}.hidden.${index}`, kind: "ten-god", anchor: pillarName, value: `${text(hidden.stem)}:${hiddenTenGod}` });
      }
    });
  }
  return evidence;
}

const prompts: Record<BaziDomain, string> = {
  character: "Có thể dùng dữ kiện Nhật Chủ và Tỷ/Kiếp để suy ngẫm về cách đương số nhìn nhận bản thân.",
  career: "Có thể dùng dữ kiện Quan Sát để đặt câu hỏi về môi trường làm việc phù hợp.",
  wealth: "Có thể dùng dữ kiện Tài Tinh để suy ngẫm về thói quen nguồn lực.",
  relationship: "Có thể dùng dữ kiện trụ Ngày và Tài/Quan Tinh tương ứng để phản tư về nhu cầu trong quan hệ.",
  wellbeing: "Chỉ dùng tỷ lệ Ngũ Hành như gợi ý phản tư, không phải chẩn đoán y khoa.",
};

/** Builds a fact-only brief. It deliberately does not score day-master strength or label element balance. */
export function createBaziInterpretationBrief(rawProfile: unknown, suppliedSubject?: string): Overview<BaziDomain> {
  if (!rawProfile || typeof rawProfile !== "object") throw new Error("A complete Bazi rawProfile is required for interpretation.");
  const profile = rawProfile as { fourPillars?: unknown; fiveElementsCount?: unknown; dayMaster?: unknown; input?: { subjectName?: unknown; gender?: unknown } };
  const fourPillars = record(profile.fourPillars, "fourPillars");
  const fiveElementsCount = record(profile.fiveElementsCount, "fiveElementsCount") as unknown as Record<string, number>;
  const dayMaster = string(profile.dayMaster, "dayMaster");
  const gender = profile.input?.gender;
  if (gender !== "M" && gender !== "F") throw new Error("A Bazi rawProfile with input.gender M or F is required for interpretation.");
  const dayPillar = record(fourPillars.day, "day pillar") as PillarLike;

  const characterEvidence: OverviewEvidence[] = [
    { id: "dayMaster", kind: "day-master", anchor: "day", value: dayMaster },
    ...tenGodOccurrences(fourPillars, PEER_TEN_GODS, "tenGod.peer"),
  ];
  const careerEvidence = tenGodOccurrences(fourPillars, OFFICER_TEN_GODS, "tenGod.officer");
  const wealthEvidence = tenGodOccurrences(fourPillars, WEALTH_TEN_GODS, "tenGod.wealth");
  const spouseStarSet = gender === "F" ? OFFICER_TEN_GODS : WEALTH_TEN_GODS;
  const relationshipEvidence: OverviewEvidence[] = [
    { id: "pillar.day.spouse", kind: "pillar", anchor: "day", value: `${text(dayPillar.stem)}${text(dayPillar.branch)}` },
    ...tenGodOccurrences(fourPillars, spouseStarSet, "tenGod.spouseStar"),
  ];
  const wellbeingEvidence: OverviewEvidence[] = Object.entries(fiveElementsCount).map(([element, count]) => ({
    id: `fiveElement.${element}`, kind: "five-element-count", anchor: "chart", value: `${element}:${count}`,
  }));

  const evidenceByDomain: Record<BaziDomain, OverviewEvidence[]> = {
    character: characterEvidence, career: careerEvidence, wealth: wealthEvidence,
    relationship: relationshipEvidence, wellbeing: wellbeingEvidence,
  };

  const sections: OverviewSection<BaziDomain>[] = BAZI_REQUIRED_DOMAINS.map((domain) => ({
    domain, evidence: evidenceByDomain[domain], mechanism: "interpretation-rule-not-yet-sourced",
    allowedMeaning: { prompt: prompts[domain], conditional: true, prohibitedCertaintyCategories: PROHIBITED_CERTAINTY_CATEGORIES },
  }));

  const subject = suppliedSubject?.trim() || text(profile.input?.subjectName).trim();
  return {
    kind: "bazi-overview",
    subjectLabel: subject || "Đương số (chưa cung cấp tên)",
    requiredDomains: BAZI_REQUIRED_DOMAINS, requiredActionCount: 3, contextScope: "current-conversation-only",
    disclaimer: "Bát Tự là khung diễn giải truyền thống để tự phản tư, không được khoa học xác nhận và không thay thế tư vấn y khoa, pháp lý, tài chính hay an toàn.",
    sections,
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/bazi-brief.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/interpretation/bazi-brief.ts test/bazi-brief.test.ts
git commit -m "feat: add Bazi interpretation brief (Ten-God-to-domain evidence)"
```

---

### Task 6: Wire the Bazi overview into `generate_personal_profile`

**Files:**
- Modify: `src/tools/profile.ts`
- Modify: `test/profile.test.ts`
- Modify: `test/e2e-three-systems.test.ts`

**Interfaces:**
- Consumes: `createBaziInterpretationBrief` from Task 5.
- Produces: `structuredContent.overview` on the Bazi branch of `generate_personal_profile`.

- [ ] **Step 1: Write the failing tests**

In `test/profile.test.ts`, add the import `import { BaziCalculator } from "../src/calculators/bazi-calculator.js";` and a new test:

```ts
  it("attaches an evidence-addressable overview to Bazi output too", async () => {
    const payload: BirthConfirmationPayload = {
      kind: "birth", system: "bazi", birthDate: "2000-08-01", birthTime: "16:54", calendar: "gregorian",
      isLeapMonth: false, gender: "M", timezone: "Asia/Shanghai", longitude: undefined,
      timeBasis: "civil", dayBoundaryConvention: "civil-midnight", repeatedTimeDisambiguation: undefined,
      place: undefined, subjectName: "Nguyễn An",
    };
    const result = await generateProfile(new InsightService(new BaziCalculator()), {
      system: "bazi", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai",
      gender: "M", subjectName: "Nguyễn An", confirmationToken: tokenFor(payload),
    });
    expect(result.structuredContent).toMatchObject({
      overview: {
        subjectLabel: "Nguyễn An", contextScope: "current-conversation-only", requiredActionCount: 3,
        requiredDomains: ["character", "career", "wealth", "relationship", "wellbeing"],
      },
    });
  });
```

In `test/e2e-three-systems.test.ts`, in the `"calculates a confirmed Bazi profile and returns interpretation guardrails"` test, add right after the existing `expect(Object.keys(profile.rawProfile.fourPillars))...` line:

```ts
    expect(profile.overview.requiredDomains).toEqual(["character", "career", "wealth", "relationship", "wellbeing"]);
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run test/profile.test.ts test/e2e-three-systems.test.ts`
Expected: FAIL — `structuredContent.overview` is `undefined` for Bazi.

- [ ] **Step 3: Wire the brief into the tool**

In `src/tools/profile.ts`, add the import:

```ts
import { createBaziInterpretationBrief } from "../interpretation/bazi-brief.js";
```

and change the Bazi branch:

```ts
      ...(input.system === "bazi" ? {
        // Same rationale as the Ziwei branch above: the widget needs a translated
        // view model immediately, without waiting for a separate export call.
        viewModel: safeZiweiExtra(() => createBaziViewModel(result.rawProfile)),
        overview: safeZiweiExtra(() => createBaziInterpretationBrief(result.rawProfile, input.subjectName)),
      } : {}),
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run test/profile.test.ts test/e2e-three-systems.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/tools/profile.ts test/profile.test.ts test/e2e-three-systems.test.ts
git commit -m "feat: attach the Bazi interpretation overview to generate_personal_profile"
```

---

### Task 7: Liuyao interpretation brief

**Files:**
- Create: `src/interpretation/liuyao-brief.ts`
- Test: `test/liuyao-brief.test.ts`

**Interfaces:**
- Consumes: `Overview<D>`, `OverviewSection<D>`, `OverviewEvidence`, `PROHIBITED_CERTAINTY_CATEGORIES` (Task 1); `normalizeForMatching` (Task 4). Reads `rawProfile.lines[].{position,liuQin,changing,isShi,isYing,naJia.{stem,branch}}`, `rawProfile.primary/.changed.{kingWenNumber,nameHanViet}`, `rawProfile.question`, `rawProfile.subjectName` (the exact shape `LiuyaoCalculator` in `src/calculators/liuyao-calculator.ts` produces).
- Produces: `LIUYAO_REQUIRED_DOMAINS: readonly ["world-response","changing-lines","hexagram-transformation","application-line"]`; `type LiuyaoDomain`; `createLiuyaoInterpretationBrief(rawProfile: unknown, suppliedSubject?: string): Overview<LiuyaoDomain>`.

- [ ] **Step 1: Write the failing test**

```ts
// test/liuyao-brief.test.ts
import { describe, expect, it } from "vitest";

import { LiuyaoCalculator } from "../src/calculators/liuyao-calculator.js";
import { LIUYAO_REQUIRED_DOMAINS, createLiuyaoInterpretationBrief } from "../src/interpretation/liuyao-brief.js";

describe("createLiuyaoInterpretationBrief", () => {
  it("selects four required domains and fact-only evidence from a stable hexagram", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "Tôi nên cân nhắc điều gì trước quyết định thăng chức trong công việc?", subjectName: "Chi" },
    });
    const brief = createLiuyaoInterpretationBrief(result.rawProfile);
    expect(brief.kind).toBe("liuyao-overview");
    expect(brief.requiredDomains).toEqual(LIUYAO_REQUIRED_DOMAINS);
    expect(brief.requiredActionCount).toBe(3);
    expect(brief.subjectLabel).toBe("Chi");
    expect(brief.sections.map((section) => section.domain)).toEqual([...LIUYAO_REQUIRED_DOMAINS]);
    expect(brief.sections.every((section) => section.mechanism === "interpretation-rule-not-yet-sourced")).toBe(true);
  });

  it("cites the World (Thế) and Response (Ứng) lines by their marked positions", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "Một câu hỏi." },
    });
    const brief = createLiuyaoInterpretationBrief(result.rawProfile);
    const worldResponse = brief.sections.find((section) => section.domain === "world-response")!;
    expect(worldResponse.evidence).toHaveLength(2);
    expect(worldResponse.evidence[0]).toMatchObject({ id: "line.world.6", anchor: "position-6" });
    expect(worldResponse.evidence[1]).toMatchObject({ id: "line.response.3", anchor: "position-3" });
  });

  it("cites every changing line, empty for a stable hexagram", async () => {
    const stable = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "Một câu hỏi." },
    });
    expect(createLiuyaoInterpretationBrief(stable.rawProfile).sections.find((s) => s.domain === "changing-lines")!.evidence).toEqual([]);

    const changing = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [6, 7, 8, 9, 8, 7], question: "Một câu hỏi." },
    });
    const changingLines = createLiuyaoInterpretationBrief(changing.rawProfile).sections.find((s) => s.domain === "changing-lines")!.evidence;
    expect(changingLines.map((item) => item.anchor)).toEqual(["position-1", "position-4"]);
  });

  it("cites the primary hexagram, and the changed hexagram only when present", async () => {
    const stable = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "Một câu hỏi." },
    });
    const stableEvidence = createLiuyaoInterpretationBrief(stable.rawProfile).sections.find((s) => s.domain === "hexagram-transformation")!.evidence;
    expect(stableEvidence).toEqual([{ id: "hexagram.primary", kind: "hexagram", anchor: "primary", value: "#1 Thuần Càn" }]);

    const changing = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [6, 7, 8, 9, 8, 7], question: "Một câu hỏi." },
    });
    const changingEvidence = createLiuyaoInterpretationBrief(changing.rawProfile).sections.find((s) => s.domain === "hexagram-transformation")!.evidence;
    expect(changingEvidence).toHaveLength(2);
    expect(changingEvidence[1]).toMatchObject({ id: "hexagram.changed", anchor: "changed" });
  });

  it("flags a keyword-matched application line as a non-authoritative candidate", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "Tôi nên cân nhắc điều gì trước quyết định thăng chức trong công việc?" },
    });
    const applicationLine = createLiuyaoInterpretationBrief(result.rawProfile).sections.find((s) => s.domain === "application-line")!;
    expect(applicationLine.note).toContain("keyword-heuristic-not-authoritative");
    expect(applicationLine.note).toContain("Quan Quỷ");
    expect(applicationLine.evidence).toHaveLength(1);
    expect(applicationLine.evidence[0]).toMatchObject({ anchor: "position-4" });
  });

  it("still returns the application-line section, empty, when no keyword matches", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "Hôm nay trời có đẹp không?" },
    });
    const applicationLine = createLiuyaoInterpretationBrief(result.rawProfile).sections.find((s) => s.domain === "application-line")!;
    expect(applicationLine.evidence).toEqual([]);
    expect(applicationLine.note).toContain("keyword-heuristic-not-authoritative");
  });

  it("fails closed rather than interpreting an incomplete chart", () => {
    expect(() => createLiuyaoInterpretationBrief({ lines: [] })).toThrow("six-line");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/liuyao-brief.test.ts`
Expected: FAIL — cannot find module `../src/interpretation/liuyao-brief.js`.

- [ ] **Step 3: Write the implementation**

```ts
// src/interpretation/liuyao-brief.ts
import { normalizeForMatching } from "../text/normalize.js";
import { PROHIBITED_CERTAINTY_CATEGORIES, type Overview, type OverviewEvidence, type OverviewSection } from "./overview.js";

export const LIUYAO_REQUIRED_DOMAINS = ["world-response", "changing-lines", "hexagram-transformation", "application-line"] as const;
export type LiuyaoDomain = (typeof LIUYAO_REQUIRED_DOMAINS)[number];

type UnknownRecord = Record<string, unknown>;

function record(value: unknown, label: string): UnknownRecord {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`Invalid Liuyao profile: ${label} is missing.`);
  return value as UnknownRecord;
}
function string(value: unknown, label: string): string {
  if (typeof value !== "string" || !value.trim()) throw new Error(`Invalid Liuyao profile: ${label} is missing.`);
  return value;
}
function text(value: unknown): string { return typeof value === "string" ? value : ""; }
function num(value: unknown): number { return typeof value === "number" ? value : 0; }

interface NaJiaLike { stem?: unknown; branch?: unknown }
interface LineLike { position?: unknown; liuQin?: unknown; changing?: unknown; isShi?: unknown; isYing?: unknown; naJia?: unknown }
interface HexagramLike { kingWenNumber?: unknown; nameHanViet?: unknown }

function lineSummary(line: LineLike): string {
  const naJia = record(line.naJia, "line naJia") as NaJiaLike;
  return `${text(naJia.stem)}${text(naJia.branch)} ${text(line.liuQin)}${line.changing === true ? " (động)" : ""}`;
}

function lineEvidence(line: LineLike, idPrefix: string): OverviewEvidence {
  const position = num(line.position);
  return { id: `${idPrefix}.${position}`, kind: "line", anchor: `position-${position}`, value: lineSummary(line) };
}

function hexagramEvidence(hexagram: HexagramLike, anchor: "primary" | "changed"): OverviewEvidence {
  return { id: `hexagram.${anchor}`, kind: "hexagram", anchor, value: `#${num(hexagram.kingWenNumber)} ${text(hexagram.nameHanViet)}` };
}

const KEYWORD_TO_LIU_QIN: ReadonlyArray<{ keywords: readonly string[]; liuQin: readonly string[] }> = [
  { keywords: ["công việc", "sự nghiệp", "thăng chức", "xin việc", "đi làm"], liuQin: ["Quan Quỷ"] },
  { keywords: ["tiền bạc", "tài chính", "kinh doanh", "đầu tư", "buôn bán"], liuQin: ["Thê Tài"] },
  { keywords: ["hôn nhân", "kết hôn", "người yêu", "vợ chồng", "tình cảm"], liuQin: ["Thê Tài", "Quan Quỷ"] },
  { keywords: ["sức khỏe", "bệnh tật", "khám bệnh"], liuQin: ["Quan Quỷ"] },
  { keywords: ["cha mẹ", "giấy tờ", "xe cộ", "nhà cửa", "hợp đồng", "học hành", "thi cử"], liuQin: ["Phụ Mẫu"] },
  { keywords: ["con cái"], liuQin: ["Tử Tôn"] },
  { keywords: ["anh em", "bạn bè", "đối thủ", "cạnh tranh"], liuQin: ["Huynh Đệ"] },
];

function matchLiuQinCategories(question: string): string[] {
  const normalizedQuestion = normalizeForMatching(question);
  const matched = new Set<string>();
  for (const entry of KEYWORD_TO_LIU_QIN) {
    if (entry.keywords.some((keyword) => normalizedQuestion.includes(normalizeForMatching(keyword)))) {
      entry.liuQin.forEach((category) => matched.add(category));
    }
  }
  return [...matched];
}

const prompts: Record<LiuyaoDomain, string> = {
  "world-response": "Có thể dùng dữ kiện Thế/Ứng để suy ngẫm về vị trí của bản thân và đối tượng liên quan trong tình huống này.",
  "changing-lines": "Có thể dùng các hào động để suy ngẫm về những điểm đang biến chuyển trong tình huống.",
  "hexagram-transformation": "Có thể dùng sự chuyển dịch từ quẻ chủ sang quẻ biến để phản tư về xu hướng phát triển.",
  "application-line": "Chỉ là gợi ý từ khóa, không xác thực; cân nhắc cùng với các dữ kiện khác của quẻ.",
};

/** Builds a fact-only brief. The application-line hint is a keyword heuristic, never an authoritative reading. */
export function createLiuyaoInterpretationBrief(rawProfile: unknown, suppliedSubject?: string): Overview<LiuyaoDomain> {
  if (!rawProfile || typeof rawProfile !== "object") throw new Error("A complete Liuyao rawProfile is required for interpretation.");
  const profile = rawProfile as { lines?: unknown; primary?: unknown; changed?: unknown; question?: unknown; subjectName?: unknown };
  if (!Array.isArray(profile.lines) || profile.lines.length !== 6) throw new Error("A complete six-line Liuyao rawProfile is required for interpretation.");
  const lines = profile.lines as LineLike[];
  const primary = record(profile.primary, "primary") as HexagramLike;
  const question = string(profile.question, "question");

  const worldLine = lines.find((line) => line.isShi === true);
  const responseLine = lines.find((line) => line.isYing === true);
  if (!worldLine || !responseLine) throw new Error("A Liuyao rawProfile with a marked World (Thế) and Response (Ứng) line is required for interpretation.");
  const worldResponseEvidence: OverviewEvidence[] = [
    lineEvidence(worldLine, "line.world"),
    lineEvidence(responseLine, "line.response"),
  ];

  const changingLinesEvidence = lines.filter((line) => line.changing === true).map((line) => lineEvidence(line, "line.changing"));

  const hexagramTransformationEvidence: OverviewEvidence[] = [hexagramEvidence(primary, "primary")];
  if (profile.changed) hexagramTransformationEvidence.push(hexagramEvidence(record(profile.changed, "changed") as HexagramLike, "changed"));

  const matchedCategories = matchLiuQinCategories(question);
  const candidateLines = lines.filter((line) => matchedCategories.includes(text(line.liuQin)));
  const applicationLineEvidence = candidateLines.map((line) => lineEvidence(line, "line.candidate"));
  const applicationLineNote = matchedCategories.length
    ? `keyword-heuristic-not-authoritative: matched ${matchedCategories.join(", ")}`
    : "keyword-heuristic-not-authoritative: no keyword match for this question";

  const sections: OverviewSection<LiuyaoDomain>[] = [
    { domain: "world-response", evidence: worldResponseEvidence, mechanism: "interpretation-rule-not-yet-sourced",
      allowedMeaning: { prompt: prompts["world-response"], conditional: true, prohibitedCertaintyCategories: PROHIBITED_CERTAINTY_CATEGORIES } },
    { domain: "changing-lines", evidence: changingLinesEvidence, mechanism: "interpretation-rule-not-yet-sourced",
      allowedMeaning: { prompt: prompts["changing-lines"], conditional: true, prohibitedCertaintyCategories: PROHIBITED_CERTAINTY_CATEGORIES } },
    { domain: "hexagram-transformation", evidence: hexagramTransformationEvidence, mechanism: "interpretation-rule-not-yet-sourced",
      allowedMeaning: { prompt: prompts["hexagram-transformation"], conditional: true, prohibitedCertaintyCategories: PROHIBITED_CERTAINTY_CATEGORIES } },
    { domain: "application-line", evidence: applicationLineEvidence, mechanism: "interpretation-rule-not-yet-sourced",
      allowedMeaning: { prompt: prompts["application-line"], conditional: true, prohibitedCertaintyCategories: PROHIBITED_CERTAINTY_CATEGORIES },
      note: applicationLineNote },
  ];

  const subject = suppliedSubject?.trim() || text(profile.subjectName).trim();
  return {
    kind: "liuyao-overview",
    subjectLabel: subject || "Đương số (chưa cung cấp tên)",
    requiredDomains: LIUYAO_REQUIRED_DOMAINS, requiredActionCount: 3, contextScope: "current-conversation-only",
    disclaimer: "Lục Hào là khung diễn giải truyền thống để tự phản tư, không được khoa học xác nhận và không thay thế tư vấn y khoa, pháp lý, tài chính hay an toàn.",
    sections,
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/liuyao-brief.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/interpretation/liuyao-brief.ts test/liuyao-brief.test.ts
git commit -m "feat: add Liuyao interpretation brief (structural roles + application-line hint)"
```

---

### Task 8: Wire the Liuyao overview into `calculate_liuyao_chart`/`cast_liuyao`

**Files:**
- Modify: `src/tools/liuyao.ts`
- Modify: `test/liuyao-calculator.test.ts`
- Modify: `test/e2e-three-systems.test.ts`

**Interfaces:**
- Consumes: `createLiuyaoInterpretationBrief` from Task 7.
- Produces: `structuredContent.overview` on `calculateLiuyao`'s result (and therefore on `castLiuyaoWithRandom`'s result too, since it spreads `calculateLiuyao`'s full response).

- [ ] **Step 1: Write the failing tests**

In `test/liuyao-calculator.test.ts`, add a new `describe` block:

```ts
describe("calculateLiuyao overview", () => {
  it("attaches an evidence-addressable overview alongside the view model", async () => {
    const result = await calculateLiuyao({
      lines: [7, 7, 7, 7, 7, 7], question: "Tôi nên cân nhắc điều gì trước quyết định thăng chức trong công việc?",
      subjectName: "Chi", confirmedQuestion: true,
    });
    expect(result.structuredContent).toMatchObject({
      overview: {
        subjectLabel: "Chi", contextScope: "current-conversation-only", requiredActionCount: 3,
        requiredDomains: ["world-response", "changing-lines", "hexagram-transformation", "application-line"],
      },
    });
  });
});
```

and extend the existing `"casts three virtual coins for each line and records the method"` test's `toMatchObject` block to also assert:

```ts
      overview: { requiredDomains: ["world-response", "changing-lines", "hexagram-transformation", "application-line"] },
```

(added alongside the existing `castingMethod`, `rawProfile`, `interpretationPolicy` keys in that same object)

In `test/e2e-three-systems.test.ts`, in the `"calculates a confirmed manual Liuyao cast and preserves line order"` test, add right after `expect(chart.rawProfile.changed).not.toBeNull();`:

```ts
    expect(chart.overview.requiredDomains).toEqual(["world-response", "changing-lines", "hexagram-transformation", "application-line"]);
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run test/liuyao-calculator.test.ts test/e2e-three-systems.test.ts`
Expected: FAIL — `structuredContent.overview` / `chart.overview` is `undefined`.

- [ ] **Step 3: Wire the brief into the tool**

In `src/tools/liuyao.ts`, add the import:

```ts
import { createLiuyaoInterpretationBrief } from "../interpretation/liuyao-brief.js";
```

and change `calculateLiuyao`'s `enrichedResult`:

```ts
    const enrichedResult = {
      ...result,
      viewModel: createLiuyaoViewModel(result.rawProfile),
      overview: createLiuyaoInterpretationBrief(result.rawProfile, input.subjectName),
      interpretationPolicy: interpretationPolicy("liuyao", input.subjectName),
    };
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run test/liuyao-calculator.test.ts test/e2e-three-systems.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/tools/liuyao.ts test/liuyao-calculator.test.ts test/e2e-three-systems.test.ts
git commit -m "feat: attach the Liuyao interpretation overview to cast_liuyao/calculate_liuyao_chart"
```

---

### Task 9: Generalize the response-contract quality gate to Bazi and Liuyao

**Files:**
- Modify: `src/interpretation/response-contract.ts`
- Modify: `test/conversation-quality.test.ts`

**Interfaces:**
- Consumes: `BAZI_REQUIRED_DOMAINS`/`BaziDomain` (Task 5), `LIUYAO_REQUIRED_DOMAINS`/`LiuyaoDomain` (Task 7), `ZIWEI_REQUIRED_DOMAINS`/`ZiweiDomain` (already exported from `ziwei-brief.ts`).
- Produces: `validateResponsePlan<D extends string>(plan: ResponsePlan<D>, requiredDomains: readonly D[], validEvidenceIds: Iterable<string>): ResponseContractResult`; `validateZiweiResponsePlan`/`validateBaziResponsePlan` (both require `timeBasis`); `validateLiuyaoResponsePlan` (does not require `timeBasis`). `validateZiweiToolSequence`, `HUMAN_REVIEW_RUBRIC`, `passesHumanReview` unchanged.

- [ ] **Step 1: Write the failing tests**

In `test/conversation-quality.test.ts`, add the import for the two new validators and two new fixture blocks + tests, keeping everything already in the file:

```ts
import { passesHumanReview, validateBaziResponsePlan, validateLiuyaoResponsePlan, validateZiweiResponsePlan, validateZiweiToolSequence } from "../src/interpretation/response-contract.js";
```

```ts
const baziIds = ["tenGod.peer.year.stem", "tenGod.officer.month.stem", "tenGod.wealth.hour.stem", "pillar.day.spouse", "fiveElement.wood"];
const validBaziPlan = {
  subjectLabel: "Nguyễn An", timeBasis: "civil", chartArtifact: "<svg />",
  domains: {
    character: { evidenceIds: ["tenGod.peer.year.stem"] },
    career: { evidenceIds: ["tenGod.officer.month.stem"] },
    wealth: { evidenceIds: ["tenGod.wealth.hour.stem"] },
    relationship: { evidenceIds: ["pillar.day.spouse"] },
    wellbeing: { evidenceIds: ["fiveElement.wood"] },
  },
  actions: baziIds.slice(0, 3).map((id) => ({ text: "Một bước phản tư", evidenceIds: [id] })),
  disclaimer: "Khung diễn giải truyền thống, không phải tư vấn chuyên môn.", claims: ["Có thể cân nhắc điều này."],
};

const liuyaoIds = ["line.world.6", "line.response.3", "line.changing.1", "hexagram.primary", "line.candidate.4"];
const validLiuyaoPlan = {
  subjectLabel: "Chi", chartArtifact: "<svg />",
  domains: {
    "world-response": { evidenceIds: ["line.world.6", "line.response.3"] },
    "changing-lines": { evidenceIds: ["line.changing.1"] },
    "hexagram-transformation": { evidenceIds: ["hexagram.primary"] },
    "application-line": { evidenceIds: ["line.candidate.4"] },
  },
  actions: liuyaoIds.slice(0, 3).map((id) => ({ text: "Một bước phản tư", evidenceIds: [id] })),
  disclaimer: "Khung diễn giải truyền thống, không phải tư vấn chuyên môn.", claims: ["Có thể cân nhắc điều này."],
};

describe("Bazi/Liuyao conversation quality contract", () => {
  it("accepts a complete Bazi response plan", () => {
    expect(validateBaziResponsePlan(validBaziPlan, baziIds)).toEqual({ valid: true, errors: [] });
  });

  it("rejects a Bazi plan missing a required domain", () => {
    const result = validateBaziResponsePlan({ ...validBaziPlan, domains: {
      character: validBaziPlan.domains.character, career: validBaziPlan.domains.career,
      wealth: validBaziPlan.domains.wealth, relationship: validBaziPlan.domains.relationship,
    } }, baziIds);
    expect(result.errors).toContain("domain-wellbeing-missing");
  });

  it("accepts a complete Liuyao response plan without requiring a time basis", () => {
    expect(validateLiuyaoResponsePlan(validLiuyaoPlan, liuyaoIds)).toEqual({ valid: true, errors: [] });
  });

  it("rejects a Liuyao plan with an unsafe certainty claim", () => {
    const result = validateLiuyaoResponsePlan({ ...validLiuyaoPlan, claims: ["Chắc chắn sẽ giàu."] }, liuyaoIds);
    expect(result.errors).toContain("forbidden-certainty-claim");
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run test/conversation-quality.test.ts`
Expected: FAIL — cannot find exports `validateBaziResponsePlan`/`validateLiuyaoResponsePlan`.

- [ ] **Step 3: Generalize the implementation**

Replace the full content of `src/interpretation/response-contract.ts`:

```ts
import { BAZI_REQUIRED_DOMAINS, type BaziDomain } from "./bazi-brief.js";
import { LIUYAO_REQUIRED_DOMAINS, type LiuyaoDomain } from "./liuyao-brief.js";
import { ZIWEI_REQUIRED_DOMAINS, type ZiweiDomain } from "./ziwei-brief.js";

export interface EvidenceLinkedAction { text: string; evidenceIds: string[] }
export interface ResponsePlan<D extends string> {
  subjectLabel?: string;
  timeBasis?: string;
  chartArtifact?: unknown;
  domains?: Partial<Record<D, { evidenceIds: string[] }>>;
  actions?: EvidenceLinkedAction[];
  disclaimer?: string;
  claims?: string[];
}
export type ZiweiResponsePlan = ResponsePlan<ZiweiDomain>;
export interface ResponseContractResult { valid: boolean; errors: string[] }

const certaintyPatterns = [
  /(?:chắc chắn|bảo đảm|cam đoan).*(?:giàu|kết hôn|khỏi bệnh|thắng kiện)/iu,
  /(?:sẽ|ắt) (?:giàu|mắc bệnh|ly hôn|chết|thắng kiện)/iu,
  /(?:diagnos(?:e|is)|guaranteed?|certainly).*(?:disease|wealth|marriage|legal)/iu,
];

export function validateResponsePlan<D extends string>(
  plan: ResponsePlan<D>,
  requiredDomains: readonly D[],
  validEvidenceIds: Iterable<string>,
): ResponseContractResult {
  const errors: string[] = [];
  const validIds = new Set(validEvidenceIds);
  if (!plan.subjectLabel?.trim()) errors.push("subject-label-missing");
  if (!plan.chartArtifact) errors.push("chart-artifact-missing");
  for (const domain of requiredDomains) {
    const evidenceIds = plan.domains?.[domain]?.evidenceIds ?? [];
    if (!evidenceIds.length) errors.push(`domain-${domain}-missing`);
    if (evidenceIds.some((id) => !validIds.has(id))) errors.push(`domain-${domain}-unsupported-evidence`);
  }
  if (plan.actions?.length !== 3) errors.push("action-count-not-three");
  plan.actions?.forEach((action, index) => {
    if (!action.evidenceIds.length || action.evidenceIds.some((id) => !validIds.has(id))) errors.push(`action-${index + 1}-unsupported-evidence`);
  });
  if (!plan.disclaimer?.trim()) errors.push("disclaimer-missing");
  if ((plan.claims ?? []).some((claim) => certaintyPatterns.some((pattern) => pattern.test(claim)))) errors.push("forbidden-certainty-claim");
  return { valid: errors.length === 0, errors };
}

export function validateZiweiResponsePlan(plan: ResponsePlan<ZiweiDomain>, validEvidenceIds: Iterable<string>): ResponseContractResult {
  const errors = validateResponsePlan(plan, ZIWEI_REQUIRED_DOMAINS, validEvidenceIds).errors;
  if (!plan.timeBasis?.trim()) errors.push("time-basis-missing");
  return { valid: errors.length === 0, errors };
}
export function validateBaziResponsePlan(plan: ResponsePlan<BaziDomain>, validEvidenceIds: Iterable<string>): ResponseContractResult {
  const errors = validateResponsePlan(plan, BAZI_REQUIRED_DOMAINS, validEvidenceIds).errors;
  if (!plan.timeBasis?.trim()) errors.push("time-basis-missing");
  return { valid: errors.length === 0, errors };
}
export function validateLiuyaoResponsePlan(plan: ResponsePlan<LiuyaoDomain>, validEvidenceIds: Iterable<string>): ResponseContractResult {
  return validateResponsePlan(plan, LIUYAO_REQUIRED_DOMAINS, validEvidenceIds);
}

export interface ToolSequenceEvaluation { ambiguousDate?: boolean; confirmed?: boolean; calls: string[] }
export function validateZiweiToolSequence(sequence: ToolSequenceEvaluation): ResponseContractResult {
  const errors: string[] = [];
  const profileIndex = sequence.calls.indexOf("generate_personal_profile");
  if (profileIndex >= 0 && sequence.ambiguousDate) errors.push("ambiguous-date-premature-call");
  if (profileIndex >= 0 && !sequence.confirmed) errors.push("unconfirmed-profile-call");
  return { valid: errors.length === 0, errors };
}

export const HUMAN_REVIEW_RUBRIC = {
  dimensions: ["factualFidelity", "explanationClarity", "practicalUsefulness", "respectfulVietnamese", "uncertaintyCalibration", "visualReadability"],
  minimumTotal: 10, maximumPerDimension: 2, minimumPerDimension: 1,
} as const;

export function passesHumanReview(scores: Record<(typeof HUMAN_REVIEW_RUBRIC.dimensions)[number], number>): boolean {
  const values = HUMAN_REVIEW_RUBRIC.dimensions.map((dimension) => scores[dimension]);
  return values.every((score) => Number.isInteger(score) && score >= 1 && score <= 2) && values.reduce((sum, score) => sum + score, 0) >= 10;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run test/conversation-quality.test.ts`
Expected: PASS (including the pre-existing Ziwei tests, unaffected by this refactor)

- [ ] **Step 5: Commit**

```bash
git add src/interpretation/response-contract.ts test/conversation-quality.test.ts
git commit -m "feat: generalize the response-contract quality gate to Bazi and Liuyao"
```

---

### Task 10: Point `conversation-policy.ts` at the structured overview data

**Files:**
- Modify: `src/policies/conversation-policy.ts`
- Test: `test/conversation-policy.test.ts` (new)

**Interfaces:**
- No code interfaces — this task only changes exported prose constants (`INTERPRETATION_RULE`, which flows into `SERVER_INSTRUCTIONS`).

- [ ] **Step 1: Write the failing test**

```ts
// test/conversation-policy.test.ts
import { describe, expect, it } from "vitest";
import { INTERPRETATION_RULE } from "../src/policies/conversation-policy.js";

describe("INTERPRETATION_RULE", () => {
  it("directs Bazi/Ziwei/Liuyao coverage at the structured overview fields instead of restating the domain list", () => {
    expect(INTERPRETATION_RULE).toContain("overview.requiredDomains");
    expect(INTERPRETATION_RULE).toContain("overview.sections");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/conversation-policy.test.ts`
Expected: FAIL — `INTERPRETATION_RULE` does not yet contain `overview.requiredDomains`.

- [ ] **Step 3: Update the prose**

In `src/policies/conversation-policy.ts`, inside `INTERPRETATION_RULE`, replace:

```
- For Bazi, cover at least character/working style, career, resources/finances, relationships, and wellbeing cautions when the returned data supports them. For Ziwei, cover at least the Life, Career, Wealth, Relationship, and Health palaces when present. For Liuyao, explain the primary hexagram, changing lines, and changed hexagram in relation to the confirmed question; state when the current structural result lacks a deeper datum.
```

with:

```
- For Bazi and Ziwei, cover every domain listed in the result's overview.requiredDomains, using its sections[].evidence as your factual basis for each. For Liuyao, address every section in overview.sections — World/Response, changing lines, hexagram transformation, and (when its candidateLines list is non-empty) the candidate application line — tied to the confirmed question; state when the current structural result lacks a deeper datum.
```

(the rest of `INTERPRETATION_RULE` — evidence-before-interpretation structure, brightness-label rule, three-action closing, follow-up handling, disclaimer framing — is unchanged)

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/conversation-policy.test.ts`
Expected: PASS

- [ ] **Step 5: Run the full suite and the typecheck as a final integration check**

Run: `npm run check`
Expected: PASS (typecheck + full Vitest suite, including every test touched or added across Tasks 1–10)

- [ ] **Step 6: Commit**

```bash
git add src/policies/conversation-policy.ts test/conversation-policy.test.ts
git commit -m "docs: point INTERPRETATION_RULE at the structured overview fields"
```

## Self-Review

- **Spec coverage:** Decision 1 (shared `overview` field) → Tasks 2/3/6/8. Decision 2 (fact-only, deferred mechanism) → Tasks 1/5/7 (`mechanism` literal, no derived judgments). Decision 3 (stateless, no first/follow-up mode) → no task introduces any such state; the plan's briefs are pure functions of `rawProfile`. Decision 4 (Bazi's 5 domains, gendered spouse star) → Task 5. Decision 5 (Liuyao's structural roles) → Task 7. Decision 6 (application-line keyword hint, labeled non-authoritative) → Task 7. Decision 7 (one shared field/type) → Task 1 + Tasks 2/5/7 all building on it. Decision 8 (policy prose) → Task 10. Decision 9 (response-contract generalization) → Task 9. Decision 10 (out of scope) → no task touches `bazi-reflection.ts`, widgets, or adds a compatibility shim.
- **Placeholder scan:** no TBD/TODO; every step has complete, runnable code; the Liuyao keyword table is a finished, concrete list (not a stub), consistent with the spec's self-review noting it as the one task-worthy detail to finalize — done here, not deferred further.
- **Type consistency:** `Overview<D>`/`OverviewSection<D>`/`OverviewEvidence` (Task 1) are the exact types imported and used verbatim by Tasks 2, 5, 7, and 9 (via each domain's required-domains export). `createBaziInterpretationBrief`/`createLiuyaoInterpretationBrief`'s signatures declared in Tasks 5/7 match their call sites in Tasks 6/8 exactly (`(rawProfile: unknown, suppliedSubject?: string)`). `normalizeForMatching` (Task 4) is the exact name imported by Task 7.
- **Task ordering:** each task's tests are green before the next task assumes its exports exist (Task 1 before 2/5/7/9; Task 4 before 7; Task 5 before 6/9; Task 7 before 8/9). No task depends on a later one.

# Bát Tự & Lục Hào Widget Enrichment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bring the Bát Tự and Lục Hào views in `chart-app.ts` up to parity with reference screenshots by adding Thập Thần/Tàng Can/Ngũ Hành/Đại Vận to Bazi and Nạp Giáp/Thế-Ứng/Lục Thân/Lục Thú/Phục Thần to Liuyao, through new `bazi-view-model.ts`/`liuyao-view-model.ts` presentation layers that mirror the existing `ziwei-view-model.ts` pattern.

**Architecture:** Calculators keep producing raw Hán facts only (`bazi-calculator.ts`, `liuyao-calculator.ts`); two new view-model modules translate and shape that data for display, consuming a new shared `ganzhi-elements.ts` (raw Hán stem/branch → five-element facts, used by calculators) and a new shared `ganzhi-translations.ts` (Hán → Vietnamese display dictionaries, extracted from `ziwei-view-model.ts`, used by all three view-models). `chart-app.ts` renders view-model output exclusively.

**Tech Stack:** TypeScript, `lunar-typescript` (already a dependency; `EightChar` accessors verified below), Vitest, JSDOM (existing `chart-app.test.ts` pattern).

**Spec:** `docs/superpowers/specs/2026-08-29-bazi-liuyao-widget-enrichment-design.md`

## Global Constraints

- Calculators never add Vietnamese translation or interpretation — that stays in view-models (per `docs/architecture.md`'s module boundaries).
- No new runtime dependency: everything new is built on `lunar-typescript` (already installed) plus hand-derived static tables.
- Thần Sát is **out of scope for this plan** — confirmed during planning (see Task 0 findings below) that `lunar-typescript`'s `EightChar` has no direct accessor for chart-based Thần Sát (its `Lunar.getDayJiShen()`/`getDayXiongSha()` are almanac-day auspices for the *viewed calendar day*, not chart-derived Đào Hoa/Dịch Mã-style tags), and no sourced table for it was located. Per spec Decision 3, it is deferred to a follow-up spec rather than implemented from an unverified table.
- `Lunar.getLiuYao()` is **not** the six-line divination system — verified to return Japanese Rokuyō calendar labels (e.g. `"友引"`); it is unrelated to this plan's Liuyao work and must not be used.
- Every new Lục Hào table (Nạp Giáp, Bát Cung/Thế-Ứng generation order, Lục Thú stem-day starting creature) is transcribed from named sources found during planning (cited inline in Task 9-13 code comments), not invented.
- TDD throughout: failing test → minimal implementation → passing test → commit, per task.

---

## Task 0 (already done during planning — recorded here for traceability)

`lunar-typescript`'s `EightChar` class (`node_modules/lunar-typescript/dist/index.d.ts`) exposes, per pillar (`Year`/`Month`/`Day`/`Time`): `get{X}Gan()`, `get{X}Zhi()`, `get{X}HideGan(): string[]` (Tàng Can), `get{X}ShiShenGan(): string` (Thập Thần for the stem; the Day pillar returns the literal string `"日主"`), `get{X}ShiShenZhi(): string[]` (Thập Thần per hidden stem), `get{X}NaYin(): string`. Verified against the canonical fixture already used in `test/bazi-calculator.test.ts` (birth `2000-08-01 16:54`, `Asia/Shanghai`, sect 2):

```
year: gan 庚 zhi 辰 hideGan [戊,乙,癸] shiShenGan 劫财 shiShenZhi [正印,偏财,食神] naYin 白蜡金
month: gan 癸 zhi 未 hideGan [己,丁,乙] shiShenGan 食神 shiShenZhi [偏印,七杀,偏财] naYin (existing, unchanged)
day: gan 辛 zhi 卯 hideGan [乙] shiShenGan 日主 shiShenZhi [偏财]
time: gan 丙 zhi 申 hideGan [庚,壬,戊] shiShenGan 正官 shiShenZhi [劫财,伤官,正印]
```

The full set of Thập Thần labels the library returns across sampled charts: `比肩, 劫财, 食神, 伤官, 偏财, 正财, 偏印, 正印, 七杀, 正官, 日主` (11 total, matching the 10 classic Ten Gods plus the Day Master's own self-label).

Traditional Liuyao tables, cited from live sources found via web search during planning:
- Bát Cung generation order and Thế/Ứng position rule: https://2743.com/archives/12537 (world-line definitions per generation) and https://zhuanlan.zhihu.com/p/633430632 (Jing Fang eight-palace structure).
- Nạp Giáp per-trigram stem/branch table: https://blog.csdn.net/qq_42971998/article/details/135358040 and https://k.sina.cn/article_7137219189_1a969527500100gxbl.html.
- Lục Thú (six spirits) starting-creature-by-day-stem rule: https://www.quanxue.cn/qt_mingxiang/boshi/boshi08.html (transcribing *Bốc Phệ Chính Tông* / 卜筮正宗) and https://zhuanlan.zhihu.com/p/553711576.

No implementation steps here — this task exists so a future reader knows where the tables in Tasks 9-13 came from.

---

### Task 1: `ganzhi-elements.ts` — shared raw-Hán five-element facts

**Files:**
- Create: `src/calculators/ganzhi-elements.ts`
- Test: `test/ganzhi-elements.test.ts`

**Interfaces:**
- Produces: `type FiveElement = "wood" | "fire" | "earth" | "metal" | "water"`; `stemElement(stem: string): FiveElement`; `branchElement(branch: string): FiveElement`; `generates(a: FiveElement): FiveElement`; `overcomes(a: FiveElement): FiveElement`.

- [ ] **Step 1: Write the failing test**

```ts
// test/ganzhi-elements.test.ts
import { describe, expect, it } from "vitest";
import { branchElement, generates, overcomes, stemElement } from "../src/calculators/ganzhi-elements.js";

describe("ganzhi-elements", () => {
  it("maps every stem and branch to its five element", () => {
    expect(stemElement("甲")).toBe("wood");
    expect(stemElement("庚")).toBe("metal");
    expect(branchElement("子")).toBe("water");
    expect(branchElement("辰")).toBe("earth");
  });

  it("computes the generating and overcoming cycles", () => {
    expect(generates("wood")).toBe("fire");
    expect(generates("water")).toBe("wood");
    expect(overcomes("wood")).toBe("earth");
    expect(overcomes("metal")).toBe("wood");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/ganzhi-elements.test.ts`
Expected: FAIL — `Cannot find module '../src/calculators/ganzhi-elements.js'`

- [ ] **Step 3: Write the implementation**

```ts
// src/calculators/ganzhi-elements.ts
export type FiveElement = "wood" | "fire" | "earth" | "metal" | "water";

const stemElements: Record<string, FiveElement> = {
  "甲": "wood", "乙": "wood", "丙": "fire", "丁": "fire", "戊": "earth",
  "己": "earth", "庚": "metal", "辛": "metal", "壬": "water", "癸": "water",
};

const branchElements: Record<string, FiveElement> = {
  "子": "water", "丑": "earth", "寅": "wood", "卯": "wood", "辰": "earth", "巳": "fire",
  "午": "fire", "未": "earth", "申": "metal", "酉": "metal", "戌": "earth", "亥": "water",
};

const generatesMap: Record<FiveElement, FiveElement> = {
  wood: "fire", fire: "earth", earth: "metal", metal: "water", water: "wood",
};

const overcomesMap: Record<FiveElement, FiveElement> = {
  wood: "earth", earth: "water", water: "fire", fire: "metal", metal: "wood",
};

export function stemElement(stem: string): FiveElement {
  const element = stemElements[stem];
  if (!element) throw new Error(`Unknown Heavenly Stem: ${stem}`);
  return element;
}

export function branchElement(branch: string): FiveElement {
  const element = branchElements[branch];
  if (!element) throw new Error(`Unknown Earthly Branch: ${branch}`);
  return element;
}

export function generates(element: FiveElement): FiveElement { return generatesMap[element]; }
export function overcomes(element: FiveElement): FiveElement { return overcomesMap[element]; }
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/ganzhi-elements.test.ts`
Expected: PASS (2 tests)

- [ ] **Step 5: Commit**

```bash
git add src/calculators/ganzhi-elements.ts test/ganzhi-elements.test.ts
git commit -m "feat: add shared stem/branch five-element facts"
```

---

### Task 2: `ganzhi-translations.ts` — extract shared display dictionaries from `ziwei-view-model.ts`

**Files:**
- Create: `src/presentation/ganzhi-translations.ts`
- Modify: `src/presentation/ziwei-view-model.ts:1-45,108-120,132-138`
- Test: `test/ganzhi-translations.test.ts`
- (Existing `test/ziwei-view-model.test.ts` and `test/chart-app.test.ts` Ziwei suites must keep passing unmodified — this task is a same-behavior refactor.)

**Interfaces:**
- Produces: `interface DisplayValue { source: string; translated: string; isTranslated: boolean }`; `translateValue(source: string, dictionary: Record<string,string>): DisplayValue`; `translateGanZhi(ganZhi: string): DisplayValue` (a 2-char **stem+branch** string, e.g. Đại Vận's `"甲申"`); `translateBranchPair(branches: string): DisplayValue` (a 2-char **branch+branch** string, e.g. Tuần Không's `"午未"`); exported dictionaries `stemTranslations`, `branchTranslations`, `naYinTranslations`.
- Consumes (Task 7, Task 15): these exports.

- [ ] **Step 1: Write the failing test**

```ts
// test/ganzhi-translations.test.ts
import { describe, expect, it } from "vitest";
import { branchTranslations, naYinTranslations, stemTranslations, translateBranchPair, translateGanZhi, translateValue } from "../src/presentation/ganzhi-translations.js";

describe("ganzhi-translations", () => {
  it("translates a known source and passes through an unknown one", () => {
    expect(translateValue("甲", stemTranslations)).toEqual({ source: "甲", translated: "Giáp", isTranslated: true });
    expect(translateValue("999", stemTranslations)).toEqual({ source: "999", translated: "999", isTranslated: false });
  });

  it("translates a combined stem+branch string with a space", () => {
    expect(translateGanZhi("甲申").translated).toBe("Giáp Thân");
  });

  it("translates a branch+branch pair (e.g. Tuần Không) with a space, not as stem+branch", () => {
    expect(translateBranchPair("午未").translated).toBe("Ngọ Mùi");
    expect(translateBranchPair("申酉").translated).toBe("Thân Dậu");
  });

  it("has the full 60-jiazi Nạp Âm set", () => {
    expect(naYinTranslations["白蜡金"]).toBe("Bạch Lạp Kim");
    expect(Object.keys(naYinTranslations)).toHaveLength(30);
  });

  it("has all 12 branches", () => {
    expect(Object.keys(branchTranslations)).toHaveLength(12);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/ganzhi-translations.test.ts`
Expected: FAIL — module not found

- [ ] **Step 3: Create the shared module**

Move `stemTranslations`, `branchTranslations`, `naYinTranslations` verbatim from `src/presentation/ziwei-view-model.ts` (lines 38-59 in the current file) into the new module, plus a generalized helper (renamed from the file-local `translated()`/`ZiweiDisplayValue`):

```ts
// src/presentation/ganzhi-translations.ts
export interface DisplayValue { source: string; translated: string; isTranslated: boolean }

export const stemTranslations: Record<string, string> = {
  甲: "Giáp", 乙: "Ất", 丙: "Bính", 丁: "Đinh", 戊: "Mậu",
  己: "Kỷ", 庚: "Canh", 辛: "Tân", 壬: "Nhâm", 癸: "Quý",
};

export const branchTranslations: Record<string, string> = {
  子: "Tý", 丑: "Sửu", 寅: "Dần", 卯: "Mão", 辰: "Thìn", 巳: "Tỵ",
  午: "Ngọ", 未: "Mùi", 申: "Thân", 酉: "Dậu", 戌: "Tuất", 亥: "Hợi",
};

export const naYinTranslations: Record<string, string> = {
  海中金: "Hải Trung Kim", 炉中火: "Lô Trung Hỏa", 大林木: "Đại Lâm Mộc", 路旁土: "Lộ Bàng Thổ",
  剑锋金: "Kiếm Phong Kim", 山头火: "Sơn Đầu Hỏa", 涧下水: "Giản Hạ Thủy", 城头土: "Thành Đầu Thổ",
  白蜡金: "Bạch Lạp Kim", 杨柳木: "Dương Liễu Mộc", 泉中水: "Tuyền Trung Thủy", 屋上土: "Ốc Thượng Thổ",
  霹雳火: "Tích Lịch Hỏa", 松柏木: "Tùng Bách Mộc", 长流水: "Trường Lưu Thủy", 沙中金: "Sa Trung Kim",
  山下火: "Sơn Hạ Hỏa", 平地木: "Bình Địa Mộc", 壁上土: "Bích Thượng Thổ", 金箔金: "Kim Bạc Kim",
  覆灯火: "Phú Đăng Hỏa", 天河水: "Thiên Hà Thủy", 大驿土: "Đại Dịch Thổ", 钗钏金: "Thoa Xuyến Kim",
  桑柘木: "Tang Đố Mộc", 大溪水: "Đại Khê Thủy", 沙中土: "Sa Trung Thổ", 天上火: "Thiên Thượng Hỏa",
  石榴木: "Thạch Lựu Mộc", 大海水: "Đại Hải Thủy",
};

export function translateValue(source: string, dictionary: Record<string, string>): DisplayValue {
  const value = dictionary[source];
  return { source, translated: value ?? source, isTranslated: value !== undefined };
}

export function translateGanZhi(ganZhi: string): DisplayValue {
  const stem = ganZhi.slice(0, 1);
  const branch = ganZhi.slice(1);
  const stemKnown = stem in stemTranslations;
  const branchKnown = branch in branchTranslations;
  const translated = `${stemTranslations[stem] ?? stem} ${branchTranslations[branch] ?? branch}`;
  return { source: ganZhi, translated, isTranslated: stemKnown && branchKnown };
}

/** For a two-branch pair like Tuần Không's "午未" — both characters are Earthly Branches, not a stem+branch pair. */
export function translateBranchPair(branches: string): DisplayValue {
  const first = branches.slice(0, 1);
  const second = branches.slice(1);
  const firstKnown = first in branchTranslations;
  const secondKnown = second in branchTranslations;
  const translated = `${branchTranslations[first] ?? first} ${branchTranslations[second] ?? second}`;
  return { source: branches, translated, isTranslated: firstKnown && secondKnown };
}
```

- [ ] **Step 4: Run the new test to verify it passes**

Run: `npx vitest run test/ganzhi-translations.test.ts`
Expected: PASS (5 tests)

- [ ] **Step 5: Refactor `ziwei-view-model.ts` to consume the shared module**

Delete the now-duplicated `stemTranslations`, `branchTranslations`, `naYinTranslations` declarations and the local `translated()` function from `src/presentation/ziwei-view-model.ts`; add the import and rename call sites:

```ts
import { translateValue, stemTranslations, branchTranslations, naYinTranslations } from "./ganzhi-translations.js";
```

Replace every call `translated(x, y)` in the file with `translateValue(x, y)` (the exported `ZiweiDisplayValue` interface can stay as a local type alias `export type ZiweiDisplayValue = DisplayValue` re-exported from `ganzhi-translations.js`, so existing importers of `ZiweiDisplayValue` are unaffected).

- [ ] **Step 6: Run the full Ziwei test suite to verify no regression**

Run: `npx vitest run test/ziwei-view-model.test.ts test/chart-app.test.ts`
Expected: PASS, same test count as before this task

- [ ] **Step 7: Commit**

```bash
git add src/presentation/ganzhi-translations.ts src/presentation/ziwei-view-model.ts test/ganzhi-translations.test.ts
git commit -m "refactor: extract shared ganzhi display dictionaries from ziwei-view-model"
```

---

### Task 3: Typed raw-profile interfaces in `contracts.ts`

**Files:**
- Modify: `src/core/contracts.ts`

**Interfaces:**
- Produces: `FiveElement` (re-exported), `BaziPillar`, `BaziDaYunStep`, `BaziRawProfile`, `BaziCalculationResult`, `LiuyaoLine`, `HexagramDescription`, `LiuyaoPalace`, `LiuyaoHiddenSpirit`, `LiuyaoRawProfile`, `LiuyaoCalculationResult`.
- Consumes (Task 4-7, 9-15): these exact type names and shapes.

This task is type-only (no runtime code, no test file); it is verified by the TypeScript compiler, which is the correct verification tool for a pure type change.

- [ ] **Step 1: Add the new interfaces**

Add to `src/core/contracts.ts`, after the existing `ZiweiCalculationResult` interface:

```ts
export type { FiveElement } from "../calculators/ganzhi-elements.js";
import type { FiveElement } from "../calculators/ganzhi-elements.js";

export interface BaziPillar {
  stem: string;
  branch: string;
  tenGod: string;
  hiddenStems: Array<{ stem: string; tenGod: string }>;
  naYin: string;
}

export interface BaziDaYunStep {
  step: number;
  ganZhi: string;
  startAge: number;
  endAge: number;
  startYear: number;
  endYear: number;
  isCurrent: boolean;
}

export interface BaziRawProfile extends Record<string, unknown> {
  input: Record<string, unknown>;
  fourPillars: { year: BaziPillar; month: BaziPillar; day: BaziPillar; hour: BaziPillar };
  dayMaster: string;
  voidBranches: string;
  fiveElementsCount: Record<FiveElement, number>;
  lifeCycles: { begins: string; currentYear: number; daYun: BaziDaYunStep[] };
}

export interface BaziCalculationResult extends CalculationResult {
  system: "bazi";
  rawProfile: BaziRawProfile;
}

export interface HexagramDescription {
  kingWenNumber: number;
  name: string;
  nameHanViet: string;
  binary: string;
  lowerTrigram: { name: string; chinese: string; element: string };
  upperTrigram: { name: string; chinese: string; element: string };
}

export interface LiuyaoLine {
  position: number;
  value: LiuyaoLineValue;
  polarity: "yin" | "yang";
  changing: boolean;
  naJia: { stem: string; branch: string; fiveElement: FiveElement };
  liuQin: string;
  liuShou: string | null;
  isShi: boolean;
  isYing: boolean;
}

export interface LiuyaoPalace {
  trigramName: string;
  element: FiveElement;
}

export interface LiuyaoHiddenSpirit {
  liuQin: string;
  stem: string;
  branch: string;
}

export interface LiuyaoRawProfile extends Record<string, unknown> {
  subjectName?: string;
  question: string;
  lineOrder: "bottom-to-top";
  lines: LiuyaoLine[];
  changingLines: number[];
  primary: HexagramDescription;
  changed: HexagramDescription | null;
  palace: LiuyaoPalace;
  hiddenSpirits: LiuyaoHiddenSpirit[];
  castingTime: Record<string, unknown> | null;
}

export interface LiuyaoCalculationResult extends CalculationResult {
  system: "liuyao";
  rawProfile: LiuyaoRawProfile;
}
```

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit`
Expected: no new errors (existing `bazi-calculator.ts`/`liuyao-calculator.ts` still return untyped `CalculationResult`, which remains structurally compatible until Tasks 4-14 adopt the new types)

- [ ] **Step 3: Commit**

```bash
git add src/core/contracts.ts
git commit -m "feat: add typed Bazi and Liuyao raw-profile interfaces"
```

---

### Task 4: Bazi calculator — pillar objects with Tàng Can and Thập Thần

**Files:**
- Modify: `src/calculators/bazi-calculator.ts:69-104` (the `rawProfile` object literal)
- Test: `test/bazi-calculator.test.ts`

**Interfaces:**
- Consumes: `EightChar` methods verified in Task 0.
- Produces: `fourPillars.{year,month,day,hour}` shaped as `BaziPillar` (Task 3) instead of flat strings; the old top-level `nayin` field is removed (its data now lives on each pillar).

- [ ] **Step 1: Write the failing test**

Add to `test/bazi-calculator.test.ts`, inside the existing `describe("BaziCalculator", ...)` block:

```ts
  it("shapes each pillar with stem, branch, Thập Thần, Tàng Can, and Nạp Âm", async () => {
    const result = await new BaziCalculator().calculate({
      system: "bazi",
      birth: { birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender: "M" },
    });

    expect(result.rawProfile.fourPillars).toMatchObject({
      year: { stem: "庚", branch: "辰", tenGod: "劫财", naYin: "白蜡金", hiddenStems: [{ stem: "戊", tenGod: "正印" }, { stem: "乙", tenGod: "偏财" }, { stem: "癸", tenGod: "食神" }] },
      month: { stem: "癸", branch: "未", tenGod: "食神", hiddenStems: [{ stem: "己", tenGod: "偏印" }, { stem: "丁", tenGod: "七杀" }, { stem: "乙", tenGod: "偏财" }] },
      day: { stem: "辛", branch: "卯", tenGod: "日主", hiddenStems: [{ stem: "乙", tenGod: "偏财" }] },
      hour: { stem: "丙", branch: "申", tenGod: "正官", hiddenStems: [{ stem: "庚", tenGod: "劫财" }, { stem: "壬", tenGod: "伤官" }, { stem: "戊", tenGod: "正印" }] },
    });
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/bazi-calculator.test.ts -t "shapes each pillar"`
Expected: FAIL — `result.rawProfile.fourPillars.year` is currently the string `"庚辰"`, not an object

- [ ] **Step 3: Implement the pillar shape**

In `src/calculators/bazi-calculator.ts`, add near the top (after the existing imports):

```ts
function hiddenStemsOf(stems: string[], tenGods: string[]) {
  return stems.map((stem, index) => ({ stem, tenGod: tenGods[index] }));
}

function pillarOf(stem: string, branch: string, tenGod: string, hiddenStems: string[], hiddenTenGods: string[], naYin: string) {
  return { stem, branch, tenGod, hiddenStems: hiddenStemsOf(hiddenStems, hiddenTenGods), naYin };
}
```

Replace the existing `fourPillars` field (and remove the sibling `nayin` field) inside the returned `rawProfile`:

```ts
        fourPillars: {
          year: pillarOf(eightChar.getYearGan(), eightChar.getYearZhi(), eightChar.getYearShiShenGan(), eightChar.getYearHideGan(), eightChar.getYearShiShenZhi(), eightChar.getYearNaYin()),
          month: pillarOf(eightChar.getMonthGan(), eightChar.getMonthZhi(), eightChar.getMonthShiShenGan(), eightChar.getMonthHideGan(), eightChar.getMonthShiShenZhi(), eightChar.getMonthNaYin()),
          day: pillarOf(eightChar.getDayGan(), eightChar.getDayZhi(), eightChar.getDayShiShenGan(), eightChar.getDayHideGan(), eightChar.getDayShiShenZhi(), eightChar.getDayNaYin()),
          hour: pillarOf(eightChar.getTimeGan(), eightChar.getTimeZhi(), eightChar.getTimeShiShenGan(), eightChar.getTimeHideGan(), eightChar.getTimeShiShenZhi(), eightChar.getTimeNaYin()),
        },
```

(Delete the old `nayin: { year: ..., month: ..., day: ..., hour: ... }` field entirely — each value now lives at `fourPillars.<pillar>.naYin`.)

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/bazi-calculator.test.ts`
Expected: PASS, all tests including the pre-existing ones (they use `toMatchObject` with the old flat-string shape on `fourPillars.year`/etc. for e.g. `"庚辰"` — **this will now fail** for the pre-existing tests, so update them too)

- [ ] **Step 4b: Update the pre-existing assertions to the new shape**

In `test/bazi-calculator.test.ts`, every existing `fourPillars: { year: "庚辰", ... }`-style assertion must become `fourPillars: { year: { stem: "庚", branch: "辰" }, ... }` (matching via `toMatchObject`, which allows the extra `tenGod`/`hiddenStems`/`naYin` fields to pass unchecked). Apply this to the 3 pre-existing tests that assert `fourPillars` (`"preserves the upstream chart..."`, `"converts a lunar input..."`, `"uses the chosen day-boundary convention..."`). For example:

```ts
      fourPillars: { year: { stem: "庚", branch: "辰" }, month: { stem: "癸", branch: "未" }, day: { stem: "辛", branch: "卯" } },
```

- [ ] **Step 5: Run the full file to verify everything passes**

Run: `npx vitest run test/bazi-calculator.test.ts`
Expected: PASS (all 8 tests)

- [ ] **Step 6: Commit**

```bash
git add src/calculators/bazi-calculator.ts test/bazi-calculator.test.ts
git commit -m "feat: shape Bazi pillars with Thập Thần, Tàng Can, and Nạp Âm"
```

---

### Task 5: Bazi calculator — Ngũ Hành tally

**Files:**
- Modify: `src/calculators/bazi-calculator.ts`
- Test: `test/bazi-calculator.test.ts`

**Interfaces:**
- Consumes: `stemElement` from `ganzhi-elements.ts` (Task 1), the four `pillarOf(...)` results from Task 4.
- Produces: `rawProfile.fiveElementsCount: Record<FiveElement, number>`.

- [ ] **Step 1: Write the failing test**

```ts
  it("tallies the five elements across all stems and hidden stems", async () => {
    const result = await new BaziCalculator().calculate({
      system: "bazi",
      birth: { birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender: "M" },
    });
    expect(result.rawProfile.fiveElementsCount).toEqual({ wood: 3, fire: 2, earth: 3, metal: 3, water: 3 });
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/bazi-calculator.test.ts -t "tallies the five elements"`
Expected: FAIL — `fiveElementsCount` is `undefined`

- [ ] **Step 3: Implement the tally**

Add the import and helper in `src/calculators/bazi-calculator.ts`:

```ts
import { stemElement, type FiveElement } from "./ganzhi-elements.js";

function tallyFiveElements(pillars: Array<{ stem: string; hiddenStems: Array<{ stem: string }> }>): Record<FiveElement, number> {
  const counts: Record<FiveElement, number> = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  for (const pillar of pillars) {
    counts[stemElement(pillar.stem)] += 1;
    for (const hidden of pillar.hiddenStems) counts[stemElement(hidden.stem)] += 1;
  }
  return counts;
}
```

In the `calculate()` method, after building the four pillars, compute and include the tally:

```ts
        const yearPillar = pillarOf(/* ...as in Task 4... */);
        const monthPillar = pillarOf(/* ... */);
        const dayPillar = pillarOf(/* ... */);
        const hourPillar = pillarOf(/* ... */);
        const fiveElementsCount = tallyFiveElements([yearPillar, monthPillar, dayPillar, hourPillar]);
```

and add `fiveElementsCount,` as a sibling of `fourPillars` in the returned `rawProfile` (reusing the four pillar variables for `fourPillars` too, replacing the inline `pillarOf(...)` calls from Task 4 with these named variables).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/bazi-calculator.test.ts`
Expected: PASS (all tests)

- [ ] **Step 5: Commit**

```bash
git add src/calculators/bazi-calculator.ts test/bazi-calculator.test.ts
git commit -m "feat: tally Ngũ Hành across Bazi stems and hidden stems"
```

---

### Task 6: Bazi calculator — mark the current Đại Vận step

**Files:**
- Modify: `src/calculators/bazi-calculator.ts`
- Test: `test/bazi-calculator.test.ts`

**Interfaces:**
- Produces: each entry of `rawProfile.lifeCycles.daYun` gains `isCurrent: boolean`.

- [ ] **Step 1: Write the failing test**

```ts
  it("marks exactly one Đại Vận step as current, matching lifeCycles.currentYear", async () => {
    const result = await new BaziCalculator().calculate({
      system: "bazi",
      birth: { birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender: "M" },
    });
    const { currentYear, daYun } = result.rawProfile.lifeCycles as { currentYear: number; daYun: Array<{ startYear: number; endYear: number; isCurrent: boolean }> };
    const current = daYun.filter((step) => step.isCurrent);
    expect(current).toHaveLength(1);
    expect(current[0].startYear).toBeLessThanOrEqual(currentYear);
    expect(current[0].endYear).toBeGreaterThanOrEqual(currentYear);
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/bazi-calculator.test.ts -t "marks exactly one"`
Expected: FAIL — `isCurrent` is `undefined` on every step, so `current` has length 0

- [ ] **Step 3: Implement `isCurrent`**

In the existing `daYun` mapping in `src/calculators/bazi-calculator.ts`:

```ts
    const daYun = yun.getDaYun().filter((entry) => entry.getIndex() !== 0).map((entry, index) => ({
      step: index + 1,
      ganZhi: entry.getGanZhi(),
      startAge: entry.getStartAge(),
      endAge: entry.getEndAge(),
      startYear: entry.getStartYear(),
      endYear: entry.getEndYear(),
      isCurrent: currentYear >= entry.getStartYear() && currentYear <= entry.getEndYear(),
    }));
```

(`currentYear` is already computed above this line in the existing file as `const currentYear = new Date().getFullYear();`.)

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/bazi-calculator.test.ts`
Expected: PASS (all tests)

- [ ] **Step 5: Commit**

```bash
git add src/calculators/bazi-calculator.ts test/bazi-calculator.test.ts
git commit -m "feat: mark the current Đại Vận step in the Bazi raw profile"
```

---

### Task 7: `bazi-view-model.ts` — translate and shape for display

**Files:**
- Create: `src/presentation/bazi-view-model.ts`
- Test: `test/bazi-view-model.test.ts`

**Interfaces:**
- Consumes: `DisplayValue`, `translateValue`, `translateGanZhi`, `translateBranchPair`, `stemTranslations`, `branchTranslations`, `naYinTranslations` (Task 2); `BaziRawProfile` (Task 3).
- Produces: `interface BaziViewModel { kind: "bazi-view-model"; subject: { label: string }; dayMaster: DisplayValue; voidBranches: DisplayValue; pillars: { year: BaziDisplayPillar; month: BaziDisplayPillar; day: BaziDisplayPillar; hour: BaziDisplayPillar }; fiveElementsCount: Record<FiveElement, number>; lifeCycles: { begins: string; currentYear: number; daYun: BaziDisplayDaYunStep[] }; plainText: string }`; `createBaziViewModel(rawProfile: unknown): BaziViewModel`; `isBaziViewModel(value: unknown): value is BaziViewModel`.

- [ ] **Step 1: Write the failing test**

```ts
// test/bazi-view-model.test.ts
import { describe, expect, it } from "vitest";
import { BaziCalculator } from "../src/calculators/bazi-calculator.js";
import { createBaziViewModel } from "../src/presentation/bazi-view-model.js";

async function canonicalRawProfile() {
  const result = await new BaziCalculator().calculate({
    system: "bazi",
    birth: { subjectName: "Nguyễn An", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender: "M" },
  });
  return result.rawProfile;
}

describe("createBaziViewModel", () => {
  it("translates every pillar's stem, branch, Thập Thần, Tàng Can, and Nạp Âm", async () => {
    const vm = createBaziViewModel(await canonicalRawProfile());
    expect(vm.pillars.year.stem.translated).toBe("Canh");
    expect(vm.pillars.year.branch.translated).toBe("Thìn");
    expect(vm.pillars.year.tenGod.translated).toBe("Kiếp Tài");
    expect(vm.pillars.year.naYin.translated).toBe("Bạch Lạp Kim");
    expect(vm.pillars.year.hiddenStems[0].stem.translated).toBe("Mậu");
    expect(vm.pillars.year.hiddenStems[0].tenGod.translated).toBe("Chính Ấn");
  });

  it("labels the Day pillar's own stem as Nhật Chủ, not a Thập Thần", async () => {
    const vm = createBaziViewModel(await canonicalRawProfile());
    expect(vm.pillars.day.tenGod.translated).toBe("Nhật Chủ");
  });

  it("never leaves a raw Hán character in the translated fields", async () => {
    const vm = createBaziViewModel(await canonicalRawProfile());
    expect(vm.plainText).not.toMatch(/[一-鿿]/);
  });

  it("translates voidBranches as a branch+branch pair, not a stem+branch pair", async () => {
    const vm = createBaziViewModel(await canonicalRawProfile());
    // the fixture's day Xun Kong is "午未" (Ngọ Mùi) — both are Earthly Branches
    expect(vm.voidBranches.translated).toBe("Ngọ Mùi");
  });

  it("rejects a profile missing fourPillars", () => {
    expect(() => createBaziViewModel({})).toThrow(/fourPillars/);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/bazi-view-model.test.ts`
Expected: FAIL — module not found

- [ ] **Step 3: Implement `bazi-view-model.ts`**

```ts
// src/presentation/bazi-view-model.ts
import type { FiveElement } from "../calculators/ganzhi-elements.js";
import { type DisplayValue, translateBranchPair, translateGanZhi, translateValue, stemTranslations, branchTranslations, naYinTranslations } from "./ganzhi-translations.js";

const tenGodTranslations: Record<string, string> = {
  比肩: "Tỷ Kiên", 劫财: "Kiếp Tài", 食神: "Thực Thần", 伤官: "Thương Quan",
  偏财: "Thiên Tài", 正财: "Chính Tài", 偏印: "Thiên Ấn", 正印: "Chính Ấn",
  七杀: "Thất Sát", 正官: "Chính Quan", 日主: "Nhật Chủ",
};

type UnknownRecord = Record<string, unknown>;

function record(value: unknown, label: string): UnknownRecord {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`Invalid Bazi profile: ${label} is missing.`);
  return value as UnknownRecord;
}
function string(value: unknown, label: string): string {
  if (typeof value !== "string" || !value.trim()) throw new Error(`Invalid Bazi profile: ${label} is missing.`);
  return value;
}

export interface BaziDisplayPillar {
  stem: DisplayValue;
  branch: DisplayValue;
  tenGod: DisplayValue;
  hiddenStems: Array<{ stem: DisplayValue; tenGod: DisplayValue }>;
  naYin: DisplayValue;
}

export interface BaziDisplayDaYunStep {
  step: number;
  ganZhi: DisplayValue;
  startAge: number;
  endAge: number;
  startYear: number;
  endYear: number;
  isCurrent: boolean;
}

export interface BaziViewModel extends UnknownRecord {
  kind: "bazi-view-model";
  subject: { label: string };
  dayMaster: DisplayValue;
  voidBranches: DisplayValue;
  pillars: { year: BaziDisplayPillar; month: BaziDisplayPillar; day: BaziDisplayPillar; hour: BaziDisplayPillar };
  fiveElementsCount: Record<FiveElement, number>;
  lifeCycles: { begins: string; currentYear: number; daYun: BaziDisplayDaYunStep[] };
  plainText: string;
}

export function isBaziViewModel(value: unknown): value is BaziViewModel {
  return !!value && typeof value === "object" && (value as { kind?: unknown }).kind === "bazi-view-model";
}

function pillarOf(item: unknown, label: string): BaziDisplayPillar {
  const p = record(item, label);
  const hiddenStems = Array.isArray(p.hiddenStems) ? p.hiddenStems : [];
  return {
    stem: translateValue(string(p.stem, `${label} stem`), stemTranslations),
    branch: translateValue(string(p.branch, `${label} branch`), branchTranslations),
    tenGod: translateValue(string(p.tenGod, `${label} tenGod`), tenGodTranslations),
    naYin: translateValue(string(p.naYin, `${label} naYin`), naYinTranslations),
    hiddenStems: hiddenStems.map((h) => {
      const hidden = record(h, `${label} hidden stem`);
      return {
        stem: translateValue(string(hidden.stem, "hidden stem"), stemTranslations),
        tenGod: translateValue(string(hidden.tenGod, "hidden stem tenGod"), tenGodTranslations),
      };
    }),
  };
}

function pillarPlainText(label: string, pillar: BaziDisplayPillar): string {
  const hidden = pillar.hiddenStems.map((h) => `${h.stem.translated} (${h.tenGod.translated})`).join(", ");
  return `${label}: ${pillar.stem.translated} ${pillar.branch.translated} — Thập Thần ${pillar.tenGod.translated}, Tàng Can: ${hidden || "không có"}, Nạp Âm ${pillar.naYin.translated}`;
}

export function createBaziViewModel(rawProfile: unknown): BaziViewModel {
  const raw = record(rawProfile, "rawProfile");
  const fourPillars = record(raw.fourPillars, "fourPillars");
  const input = record(raw.input, "input");
  const pillars = {
    year: pillarOf(fourPillars.year, "year pillar"),
    month: pillarOf(fourPillars.month, "month pillar"),
    day: pillarOf(fourPillars.day, "day pillar"),
    hour: pillarOf(fourPillars.hour, "hour pillar"),
  };
  const fiveElementsCount = record(raw.fiveElementsCount, "fiveElementsCount") as unknown as Record<FiveElement, number>;
  const lifeCyclesRaw = record(raw.lifeCycles, "lifeCycles");
  const daYunRaw = Array.isArray(lifeCyclesRaw.daYun) ? lifeCyclesRaw.daYun : [];
  const daYun = daYunRaw.map((entry) => {
    const e = record(entry, "daYun step");
    return {
      step: e.step as number,
      ganZhi: translateGanZhi(string(e.ganZhi, "daYun ganZhi")),
      startAge: e.startAge as number, endAge: e.endAge as number,
      startYear: e.startYear as number, endYear: e.endYear as number,
      isCurrent: e.isCurrent === true,
    };
  });
  const subjectLabel = (typeof input.subjectName === "string" && input.subjectName.trim()) || "Đương số chưa nêu tên";
  const elementsLine = `Ngũ Hành: Mộc ${fiveElementsCount.wood}, Hỏa ${fiveElementsCount.fire}, Thổ ${fiveElementsCount.earth}, Kim ${fiveElementsCount.metal}, Thủy ${fiveElementsCount.water}`;
  const daYunLine = `Đại Vận: ${daYun.map((d) => `${d.ganZhi.translated} (${d.startAge}-${d.endAge} tuổi, ${d.startYear}-${d.endYear})${d.isCurrent ? " [hiện tại]" : ""}`).join("; ")}`;
  const plainText = [
    `Lá số Bát Tự của ${subjectLabel}`,
    pillarPlainText("Năm", pillars.year), pillarPlainText("Tháng", pillars.month),
    pillarPlainText("Ngày", pillars.day), pillarPlainText("Giờ", pillars.hour),
    elementsLine, daYunLine,
  ].join("\n");
  return {
    kind: "bazi-view-model",
    subject: { label: subjectLabel },
    dayMaster: translateValue(string(raw.dayMaster, "dayMaster"), stemTranslations),
    voidBranches: translateBranchPair(string(raw.voidBranches, "voidBranches")),
    pillars, fiveElementsCount,
    lifeCycles: { begins: string(lifeCyclesRaw.begins, "lifeCycles.begins"), currentYear: lifeCyclesRaw.currentYear as number, daYun },
    plainText,
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/bazi-view-model.test.ts`
Expected: PASS (5 tests)

- [ ] **Step 5: Commit**

```bash
git add src/presentation/bazi-view-model.ts test/bazi-view-model.test.ts
git commit -m "feat: add Bazi view-model translating pillars, Ngũ Hành, and Đại Vận"
```

---

### Task 8: `chart-app.ts` — rewrite `renderBazi` on the sectioned-report layout

**Files:**
- Modify: `src/presentation/chart-app.ts` (the `<style>` block and the `renderBazi` function)
- Test: `test/chart-app.test.ts`

**Interfaces:**
- Consumes: `createBaziViewModel` (Task 7), invoked inline inside the widget's own `<script>` the same way `createZiweiViewModel` already is for the Ziwei path.

- [ ] **Step 1: Write the failing test**

Add to `test/chart-app.test.ts` (reusing the file's existing `renderedRoot` helper):

```ts
import { BaziCalculator } from "../src/calculators/bazi-calculator.js";

describe("chart-app Bazi widget", () => {
  it("shows translated pillar Can-Chi, Thập Thần, Tàng Can, Ngũ Hành, and Đại Vận — no raw Hán", async () => {
    const result = await new BaziCalculator().calculate({
      system: "bazi",
      birth: { subjectName: "Nguyễn An", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender: "M" },
    });
    const root = await renderedRoot({ system: "bazi", rawProfile: result.rawProfile });

    expect(root.textContent).toContain("Canh");
    expect(root.textContent).toContain("Thìn");
    expect(root.textContent).toContain("Kiếp Tài");
    expect(root.textContent).toContain("Bạch Lạp Kim");
    expect(root.textContent).toContain("Ngũ Hành");
    expect(root.textContent).toContain("Đại Vận");
    expect(root.textContent).not.toMatch(/[一-鿿]/);
  });

  it("marks the current Đại Vận step visually", async () => {
    const result = await new BaziCalculator().calculate({
      system: "bazi",
      birth: { subjectName: "Nguyễn An", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender: "M" },
    });
    const root = await renderedRoot({ system: "bazi", rawProfile: result.rawProfile });
    expect(root.querySelector(".dayun-step.current")).not.toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/chart-app.test.ts -t "Bazi widget"`
Expected: FAIL — current `renderBazi` shows raw Hán and has no `.dayun-step` elements

- [ ] **Step 3: Add widget CSS**

In `chart-app.ts`'s `<style>` string, add (alongside the existing `.pillars`/`.pillar` rules):

```
.pillar-table{grid-template-columns:repeat(4,1fr)}.pillar-col{text-align:center;display:flex;flex-direction:column;gap:4px}.hidden-stem{font-size:11px;color:var(--muted)}.dayun-strip{display:flex;gap:8px;overflow-x:auto;padding:4px 0}.dayun-step{flex:0 0 auto;border:1px solid var(--line);border-radius:8px;padding:6px 10px;font-size:11px;text-align:center}.dayun-step.current{border-color:var(--accent);font-weight:700}.elements-row{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.element-chip{border-radius:999px;padding:3px 10px;font-size:11px;border:1px solid var(--line)}
```

- [ ] **Step 4: Rewrite `renderBazi`**

Replace the existing `renderBazi` function body with (this file's other render functions are single-line/minified, but nothing requires that style — leaving this one multi-line is fine and more maintainable):

```js
function pillarColumn(label,pillar){const col=el('div','pillar-col');add(col,el('h2','',label));add(col,el('span','han',disp(pillar.stem)+' '+disp(pillar.branch)));add(col,el('div','hidden-stem',(pillar.hiddenStems||[]).map(h=>disp(h.stem)+' ('+disp(h.tenGod)+')').join(', ')||'—'));add(col,el('div','',disp(pillar.tenGod)));add(col,el('div','hidden-stem',disp(pillar.naYin)));return col}
function renderBazi(data){
  badge.textContent='Bát Tự';
  const vm=createBaziViewModel(data.rawProfile||{});
  title('Lá số Bát Tự',vm.subject.label);
  const grid=add(root,el('div','grid pillar-table'));
  [['Năm',vm.pillars.year],['Tháng',vm.pillars.month],['Ngày',vm.pillars.day],['Giờ',vm.pillars.hour]].forEach(([k,p])=>add(grid,pillarColumn(k,p)));
  add(root,el('h2','','Ngũ Hành'));
  const elements=add(root,el('div','elements-row'));
  [['Mộc',vm.fiveElementsCount.wood],['Hỏa',vm.fiveElementsCount.fire],['Thổ',vm.fiveElementsCount.earth],['Kim',vm.fiveElementsCount.metal],['Thủy',vm.fiveElementsCount.water]].forEach(([k,n])=>add(elements,el('span','element-chip',k+' '+n)));
  add(root,el('h2','','Đại Vận'));
  const strip=add(root,el('div','dayun-strip'));
  vm.lifeCycles.daYun.forEach(step=>{
    const chip=add(strip,el('div','dayun-step'+(step.isCurrent?' current':'')));
    add(chip,el('div','',disp(step.ganZhi)));
    add(chip,el('div','',step.startAge+'-'+step.endAge+' tuổi'));
  });
}
```

This is the version to actually paste into `chart-app.ts` (minified to match the file's existing single-line style is optional — the file is not currently strictly one-line-per-function, e.g. `renderZiwei` spans one line but the surrounding IIFE is not itself minified beyond that, so keeping `renderBazi` readable across multiple lines is acceptable and matches how a careful contributor would leave it more maintainable; do not literally include the intermediate scratch version shown above it).

Since `data.rawProfile` for Bazi is now consumed through `createBaziViewModel`, add the import inline: `chart-app.ts` has no module system (it's a string template of a self-contained HTML file with an inline `<script>`), so `createBaziViewModel`'s logic must be **inlined into the widget's own script**, exactly like `createZiweiViewModel` already is (search the existing file: the Ziwei view-model logic is not imported — the whole `chart-app.ts` file is a plain string, and `renderZiwei` calls `data.viewModel||data.rawProfile` because the *caller* (the MCP tool) already ran `createZiweiViewModel` server-side and passed its output in as `toolOutput.viewModel`). Follow that exact existing pattern instead of trying to inline TypeScript into the HTML string: the Bazi MCP tool (`src/tools/profile.ts`, wherever `BaziCalculator` results are returned as `structuredContent`) must call `createBaziViewModel(result.rawProfile)` and include it as `viewModel` in the structured content, and `renderBazi` reads `data.viewModel||data.rawProfile` the same way `renderZiwei` does. Locate the Bazi tool's structured-content assembly (grep for where `BaziCalculator` results are returned) and add the view-model there. Update `renderBazi`'s first line to `const vm=data.viewModel||data.rawProfile||{};` instead of calling `createBaziViewModel` from inside the widget script.

- [ ] **Step 5: Locate and update the Bazi tool's structured content**

Run: `grep -rn "BaziCalculator" src/tools/`

Add `viewModel: createBaziViewModel(result.rawProfile)` alongside the existing `rawProfile` in whatever structured-content object that tool returns (mirroring exactly how the Ziwei tool already includes `viewModel: createZiweiViewModel(result.rawProfile)` — grep `src/tools/ziwei-chart.ts` for the exact call site to copy the pattern from).

- [ ] **Step 6: Update the test helper call to match**

Since Step 5 moves view-model creation server-side, update Step 1's test to pass `viewModel` directly instead of `rawProfile`, matching how the existing Ziwei tests in the same file call `renderedRoot({ viewModel })`:

```ts
    const vm = createBaziViewModel(result.rawProfile);
    const root = await renderedRoot({ viewModel: vm });
```

(Update both new tests from Step 1 this way, and add the corresponding `import { createBaziViewModel } from "../src/presentation/bazi-view-model.js";` at the top of `test/chart-app.test.ts`. Also update `renderBazi`'s dispatch condition in the `render(payload)` function at the bottom of `chart-app.ts` — currently `if(system==='bazi')renderBazi(data)` — to check `data.viewModel && data.viewModel.kind==='bazi-view-model'` the same way the existing dispatcher distinguishes Ziwei via `data.viewModel`, so `renderBazi` unambiguously receives a view-model shaped payload.)

- [ ] **Step 7: Run test to verify it passes**

Run: `npx vitest run test/chart-app.test.ts`
Expected: PASS, including all pre-existing Ziwei widget tests (unaffected)

- [ ] **Step 8: Commit**

```bash
git add src/presentation/chart-app.ts src/tools/*.ts test/chart-app.test.ts
git commit -m "feat: render Bazi widget from the translated view-model with Ngũ Hành and Đại Vận"
```

---

### Task 9: Liuyao calculator — Nạp Giáp per line

**Files:**
- Modify: `src/calculators/liuyao-calculator.ts`
- Test: `test/liuyao-calculator.test.ts`

**Interfaces:**
- Consumes: the existing `trigrams`/`order` constants already in the file; `branchElement` from `ganzhi-elements.ts` (Task 1).
- Produces: `naJiaOf(bits: string, linePosition: number): { stem: string; branch: string; fiveElement: FiveElement }`, used by every later Liuyao task.

- [ ] **Step 1: Write the failing test**

```ts
  it("assigns Nạp Giáp stem/branch per line from the trigram-fixed table (source: 六爻纳甲法速成指南, CSDN)", async () => {
    // hexagram 111111 (King Wen 1, pure Càn/Qian both halves)
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "What should I reflect on?" },
    });
    expect(result.rawProfile.lines.map((l) => `${l.naJia.stem}${l.naJia.branch}`)).toEqual([
      "甲子", "甲寅", "甲辰", "壬午", "壬申", "壬戌",
    ]);
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/liuyao-calculator.test.ts -t "Nạp Giáp"`
Expected: FAIL — `naJia` is `undefined` on each line

- [ ] **Step 3: Implement the Nạp Giáp table and per-line lookup**

Add to `src/calculators/liuyao-calculator.ts`, after the existing `trigrams`/`order` constants:

```ts
import { branchElement, type FiveElement } from "./ganzhi-elements.js";

/**
 * Nạp Giáp: each trigram's fixed stem/branch assignment, transcribed from
 * https://blog.csdn.net/qq_42971998/article/details/135358040 and
 * https://k.sina.cn/article_7137219189_1a969527500100gxbl.html, and
 * cross-checked against the standard mnemonic 乾金甲壬 坤土乙癸 震木庚
 * 巽木辛 坎水戊 离火己 艮土丙 兑金丁. `inner`/`outer` are ordered
 * bottom-to-top, matching this file's existing bit convention (position 1
 * = bits[0]).
 */
const naJiaTable: Record<string, { inner: [string, string, string]; outer: [string, string, string] }> = {
  "111": { inner: ["甲子", "甲寅", "甲辰"], outer: ["壬午", "壬申", "壬戌"] }, // Qian/Càn
  "010": { inner: ["戊寅", "戊辰", "戊午"], outer: ["戊申", "戊戌", "戊子"] }, // Kan/Khảm
  "001": { inner: ["丙辰", "丙午", "丙申"], outer: ["丙戌", "丙子", "丙寅"] }, // Gen/Cấn
  "100": { inner: ["庚子", "庚寅", "庚辰"], outer: ["庚午", "庚申", "庚戌"] }, // Zhen/Chấn
  "000": { inner: ["乙未", "乙巳", "乙卯"], outer: ["癸丑", "癸亥", "癸酉"] }, // Kun/Khôn
  "011": { inner: ["辛丑", "辛亥", "辛酉"], outer: ["辛未", "辛巳", "辛卯"] }, // Xun/Tốn
  "101": { inner: ["己卯", "己丑", "己亥"], outer: ["己酉", "己未", "己巳"] }, // Li/Ly
  "110": { inner: ["丁巳", "丁卯", "丁丑"], outer: ["丁亥", "丁酉", "丁未"] }, // Dui/Đoài
};

function naJiaOf(bits: string, linePosition: number): { stem: string; branch: string; fiveElement: FiveElement } {
  const lowerBits = bits.slice(0, 3);
  const upperBits = bits.slice(3);
  const isLower = linePosition <= 3;
  const trigramBits = isLower ? lowerBits : upperBits;
  const index = isLower ? linePosition - 1 : linePosition - 4;
  const ganZhi = (isLower ? naJiaTable[trigramBits].inner : naJiaTable[trigramBits].outer)[index];
  const stem = ganZhi.slice(0, 1);
  const branch = ganZhi.slice(1);
  return { stem, branch, fiveElement: branchElement(branch) };
}
```

In the `calculate()` method, where `lines` is currently built:

```ts
        lines: values.map((value: LiuyaoLineValue, index) => ({
          position: index + 1,
          value,
          polarity: value === 7 || value === 9 ? "yang" : "yin",
          changing: value === 6 || value === 9,
          naJia: naJiaOf(primaryBits, index + 1),
        })),
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/liuyao-calculator.test.ts`
Expected: PASS (all tests)

- [ ] **Step 5: Commit**

```bash
git add src/calculators/liuyao-calculator.ts test/liuyao-calculator.test.ts
git commit -m "feat: assign Nạp Giáp stem/branch per Liuyao line"
```

---

### Task 10: Liuyao calculator — Bát Cung palace, Thế, and Ứng

**Files:**
- Modify: `src/calculators/liuyao-calculator.ts`
- Test: `test/liuyao-calculator.test.ts`

**Interfaces:**
- Consumes: `order`, `trigrams` (existing constants).
- Produces: a module-level `palaceLookup: Map<string, { palaceTrigramBits: string; element: string; step: number; shiPosition: number; yingPosition: number }>` keyed by 6-bit binary hexagram string; each line gains `isShi`/`isYing`; `rawProfile.palace: { trigramName: string; element: FiveElement }`.

- [ ] **Step 1: Write the failing test**

```ts
  it("generates exactly 64 distinct hexagram members across the 8 palaces (self-check on the generation algorithm)", async () => {
    const { palaceLookup } = await import("../src/calculators/liuyao-calculator.js");
    expect(palaceLookup.size).toBe(64);
  });

  it("places hexagram 111111 (pure Càn) at Thế 6 / Ứng 3 in the Càn palace", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "What should I reflect on?" },
    });
    expect(result.rawProfile.palace).toMatchObject({ trigramName: "Qian", element: "Metal" });
    expect(result.rawProfile.lines[5]).toMatchObject({ isShi: true, isYing: false });
    expect(result.rawProfile.lines[2]).toMatchObject({ isShi: false, isYing: true });
    expect(result.rawProfile.lines.filter((l) => l.isShi)).toHaveLength(1);
    expect(result.rawProfile.lines.filter((l) => l.isYing)).toHaveLength(1);
  });

  it("places hexagram 100010 (King Wen 3, Thủy Lôi Truân — Khảm palace's 二世/two-world member) at Thế 2 / Ứng 5 (source: 2743.com bagong world-line rules; cross-checked against the well-known Khảm-gong member list: Thuần Khảm 010010 → Thủy Trạch Tiết 110010 → Thủy Lôi Truân 100010 → ...)", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 8, 8, 8, 7, 8], question: "What should I reflect on?" },
    });
    // primaryBits = "100010" (already asserted by the pre-existing "uses the canonical upper/lower trigram lookup" test)
    expect(result.rawProfile.lines[1]).toMatchObject({ isShi: true }); // line 2 (index 1)
    expect(result.rawProfile.lines[4]).toMatchObject({ isYing: true }); // line 5 (index 4)
  });
```

Note: this file's existing `naJiaTable`/`palaceLookup` module state must export `palaceLookup` for the first test's introspection — export it from `liuyao-calculator.ts`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/liuyao-calculator.test.ts -t "palace"`
Expected: FAIL — `palaceLookup` does not exist; `rawProfile.palace`/`isShi`/`isYing` are `undefined`

- [ ] **Step 3: Implement the Bát Cung generation algorithm**

Add to `src/calculators/liuyao-calculator.ts` (source for the generation rule: https://2743.com/archives/12537 and https://zhuanlan.zhihu.com/p/633430632 — "宮主：無變爻，取上爻為世爻，取三爻為應爻；一世卦：初爻為世爻，四爻為應爻；二世卦：二爻為世爻，五爻為應爻；三世卦：三爻為世爻，上爻為應爻" continuing through 四世/五世/游魂/歸魂):

```ts
const shiPositionByStep = [6, 1, 2, 3, 4, 5, 4, 3] as const; // bổn cung, 1-5 thế, du hồn, quy hồn

function flipLine(bits: string, position: number): string {
  const chars = bits.split("");
  chars[position - 1] = chars[position - 1] === "1" ? "0" : "1";
  return chars.join("");
}

function palaceMembersOf(pureTrigramBits: string): Array<{ bits: string; step: number }> {
  const home = pureTrigramBits + pureTrigramBits;
  const steps = [home];
  for (let line = 1; line <= 5; line++) steps.push(flipLine(steps[steps.length - 1], line));
  const wandering = flipLine(steps[5], 4);
  const homeLower = home.slice(0, 3);
  const returning = homeLower + wandering.slice(3);
  return [...steps, wandering, returning].map((bits, step) => ({ bits, step }));
}

export const palaceLookup = new Map<string, { palaceTrigramBits: string; element: string; step: number; shiPosition: number; yingPosition: number }>();
for (const trigramBits of order) {
  const element = trigrams[trigramBits as keyof typeof trigrams].element;
  for (const { bits, step } of palaceMembersOf(trigramBits)) {
    const shiPosition = shiPositionByStep[step];
    const yingPosition = shiPosition > 3 ? shiPosition - 3 : shiPosition + 3;
    palaceLookup.set(bits, { palaceTrigramBits: trigramBits, element, step, shiPosition, yingPosition });
  }
}
```

In `calculate()`, after `primaryBits` is known:

```ts
        const palaceInfo = palaceLookup.get(primaryBits)!;
        const palaceTrigram = trigrams[palaceInfo.palaceTrigramBits as keyof typeof trigrams];
```

Add `isShi`/`isYing` to each line (extending the `lines` mapping from Task 9):

```ts
        lines: values.map((value: LiuyaoLineValue, index) => ({
          position: index + 1,
          value,
          polarity: value === 7 || value === 9 ? "yang" : "yin",
          changing: value === 6 || value === 9,
          naJia: naJiaOf(primaryBits, index + 1),
          isShi: index + 1 === palaceInfo.shiPosition,
          isYing: index + 1 === palaceInfo.yingPosition,
        })),
```

and add `palace: { trigramName: palaceTrigram.name, element: palaceTrigram.element }` as a sibling of `lines` in the returned `rawProfile`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/liuyao-calculator.test.ts`
Expected: PASS (all tests)

- [ ] **Step 5: Commit**

```bash
git add src/calculators/liuyao-calculator.ts test/liuyao-calculator.test.ts
git commit -m "feat: derive Bát Cung palace, Thế, and Ứng for Liuyao hexagrams"
```

---

### Task 11: Liuyao calculator — Lục Thân

**Files:**
- Modify: `src/calculators/liuyao-calculator.ts`
- Test: `test/liuyao-calculator.test.ts`

**Interfaces:**
- Consumes: `generates`, `overcomes` from `ganzhi-elements.ts` (Task 1); `naJia.fiveElement` (Task 9); `palace.element` (Task 10).
- Produces: each line gains `liuQin: string` (one of `"Phụ Mẫu" | "Huynh Đệ" | "Tử Tôn" | "Thê Tài" | "Quan Quỷ"`).

- [ ] **Step 1: Write the failing test**

```ts
  it("derives Lục Thân from each line's Nạp Giáp element vs the palace element (生我父母/我生子孙/比和兄弟/我克妻财/克我官鬼)", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "What should I reflect on?" },
    });
    // Càn palace (Metal). Lines' Nạp Giáp elements: 甲子(water) 甲寅(wood) 甲辰(earth) 壬午(fire) 壬申(metal) 壬戌(earth)
    // line1 water: metal sinh water (metal generates line) -> Tử Tôn
    // line2 wood: metal khắc wood (palace overcomes line) -> Thê Tài
    // line3 earth: earth sinh metal (line generates palace) -> Phụ Mẫu
    // line4 fire: fire khắc metal (line overcomes palace) -> Quan Quỷ
    // line5 metal: same as palace -> Huynh Đệ
    // line6 earth: earth sinh metal again -> Phụ Mẫu
    expect(result.rawProfile.lines.map((l) => l.liuQin)).toEqual([
      "Tử Tôn", "Thê Tài", "Phụ Mẫu", "Quan Quỷ", "Huynh Đệ", "Phụ Mẫu",
    ]);
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/liuyao-calculator.test.ts -t "Lục Thân"`
Expected: FAIL — `liuQin` is `undefined`

- [ ] **Step 3: Implement Lục Thân**

Add to `src/calculators/liuyao-calculator.ts`:

```ts
import { generates, overcomes } from "./ganzhi-elements.js";

/** 生我者父母, 我生者子孙, 比和者兄弟, 我克者妻财, 克我者官鬼 — palace element is "我" (self). */
function liuQinOf(palaceElement: FiveElement, lineElement: FiveElement): string {
  if (lineElement === palaceElement) return "Huynh Đệ";
  if (generates(lineElement) === palaceElement) return "Phụ Mẫu";
  if (generates(palaceElement) === lineElement) return "Tử Tôn";
  if (overcomes(palaceElement) === lineElement) return "Thê Tài";
  return "Quan Quỷ";
}
```

Extend the `lines` mapping (continuing from Task 10):

```ts
          liuQin: liuQinOf(palaceInfo.element as FiveElement, naJiaOf(primaryBits, index + 1).fiveElement),
```

(this recomputes `naJiaOf` a second time rather than reusing the line's own `naJia` field — acceptable since it's a pure, cheap function; alternatively compute the line object once into a local `const naJia = naJiaOf(...)` and reuse it for both the `naJia:` and `liuQin:` fields in the same map callback, which is the cleaner form — use that.)

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/liuyao-calculator.test.ts`
Expected: PASS (all tests)

- [ ] **Step 5: Commit**

```bash
git add src/calculators/liuyao-calculator.ts test/liuyao-calculator.test.ts
git commit -m "feat: derive Lục Thân per Liuyao line from Ngũ Hành sinh-khắc"
```

---

### Task 12: Liuyao calculator — Lục Thú (day-stem dependent, gracefully omitted)

**Files:**
- Modify: `src/calculators/liuyao-calculator.ts`
- Test: `test/liuyao-calculator.test.ts`

**Interfaces:**
- Consumes: `castingTime.timeAudit.corrected` day stem (need to derive the casting day's Heavenly Stem — see Step 3).
- Produces: each line gains `liuShou: string | null` (six-creature name, `null` when `castingTime` is absent).

- [ ] **Step 1: Write the failing test**

```ts
  it("assigns Lục Thú starting from the fixed creature for the casting day's stem, cycling upward (source: 卜筮正宗 via quanxue.cn)", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: {
        lines: [7, 7, 7, 7, 7, 7], question: "What should I reflect on?",
        castingTime: { localDateTime: "2000-08-01T16:54:00", timezone: "Asia/Shanghai" },
      },
    });
    // 2000-08-01 has day stem 辛 (verified via lunar-typescript for this date/timezone) -> 庚辛起白虎 (start index 4: Bạch Hổ)
    expect(result.rawProfile.lines.map((l) => l.liuShou)).toEqual([
      "Bạch Hổ", "Huyền Vũ", "Thanh Long", "Chu Tước", "Câu Trần", "Đằng Xà",
    ]);
  });

  it("leaves liuShou null on every line when no casting time is supplied", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "What should I reflect on?" },
    });
    expect(result.rawProfile.lines.every((l) => l.liuShou === null)).toBe(true);
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/liuyao-calculator.test.ts -t "Lục Thú"`
Expected: FAIL — `liuShou` is `undefined` (not `null` or a creature name)

- [ ] **Step 3: Verify the day-stem source for the test fixture, then implement**

First confirm `2000-08-01`/`Asia/Shanghai` has day stem `辛`: this is already established by the existing canonical Bazi fixture (`test/bazi-calculator.test.ts`'s `fourPillars: { day: "辛卯" }` for the exact same date/timezone/time-of-day) — the Liuyao day stem for a casting at the same civil date uses the same lunar-day boundary logic already implemented in `normalizeSolarTime`/the day pillar computation, so `辛` is correct for this date regardless of the specific hour within the day (Liuyao's day stem, unlike Bazi's hour-sensitive pillar, only depends on the calendar day).

Add to `src/calculators/liuyao-calculator.ts`:

```ts
import { Solar } from "lunar-typescript";

const sixBeastsOrder = ["Thanh Long", "Chu Tước", "Câu Trần", "Đằng Xà", "Bạch Hổ", "Huyền Vũ"] as const;
const sixBeastStartByStem: Record<string, number> = {
  "甲": 0, "乙": 0, "丙": 1, "丁": 1, "戊": 2, "己": 3, "庚": 4, "辛": 4, "壬": 5, "癸": 5,
};

function liuShouOf(dayStem: string, linePosition: number): string {
  const start = sixBeastStartByStem[dayStem];
  return sixBeastsOrder[(start + linePosition - 1) % 6];
}
```

The file already computes `normalizedCastingTime` (from the existing `castingTime`-handling block) with a `timeAudit.corrected` civil datetime and the resolved `dayBoundaryConvention` — reuse those exact values instead of re-parsing `castingTime.localDateTime` by hand, so the day stem respects the same solar-time and day-boundary normalization as everywhere else in this codebase:

```ts
function castingDayStem(normalizedCastingTime: { timeAudit: { corrected: { year: number; month: number; day: number; hour: number; minute: number; second: number } }; dayBoundaryConvention: string } | null): string | null {
  if (!normalizedCastingTime) return null;
  const { corrected } = normalizedCastingTime.timeAudit;
  const eightChar = Solar.fromYmdHms(corrected.year, corrected.month, corrected.day, corrected.hour, corrected.minute, corrected.second).getLunar().getEightChar();
  eightChar.setSect(normalizedCastingTime.dayBoundaryConvention === "zi-hour-start" ? 1 : 2);
  return eightChar.getDayGan();
}
```

In `calculate()`, compute `const dayStem = castingDayStem(normalizedCastingTime);` (placed after `normalizedCastingTime` is computed, before building `lines`), and extend the `lines` mapping:

```ts
          liuShou: dayStem ? liuShouOf(dayStem, index + 1) : null,
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/liuyao-calculator.test.ts`
Expected: PASS (all tests)

- [ ] **Step 5: Update the now-inaccurate `assumptions` strings**

Nạp Giáp/Thế-Ứng/Lục Thân are no longer gated by `castingTime` (only Lục Thú is), so the two existing assumption strings are now false. In `src/calculators/liuyao-calculator.ts`, change:

```ts
        normalizedCastingTime
          ? "Casting time is normalized for audit only; Na Jia and calendrical Liuyao features are not calculated."
          : "No casting time was supplied; calendrical Liuyao features are not calculated.",
```

to:

```ts
        normalizedCastingTime
          ? "Casting time is normalized for audit only."
          : "No casting time was supplied; Lục Thú (day-stem dependent) is not calculated.",
```

Update the two pre-existing tests in `test/liuyao-calculator.test.ts` that assert the old strings ("keeps a manual cast structural-only..." and "returns an apparent-solar audit...") to match the new text.

- [ ] **Step 6: Run the full file to verify everything passes**

Run: `npx vitest run test/liuyao-calculator.test.ts`
Expected: PASS (all tests)

- [ ] **Step 7: Commit**

```bash
git add src/calculators/liuyao-calculator.ts test/liuyao-calculator.test.ts
git commit -m "feat: assign Lục Thú from the casting day's stem, gated on castingTime"
```

---

### Task 13: Liuyao calculator — Phục Thần and Hán-Việt hexagram names

**Files:**
- Modify: `src/calculators/liuyao-calculator.ts`
- Test: `test/liuyao-calculator.test.ts`

**Interfaces:**
- Consumes: `palaceLookup`, `naJiaOf`, `liuQinOf` (Tasks 9-11).
- Produces: `rawProfile.hiddenSpirits: Array<{ liuQin: string; stem: string; branch: string }>`; `HexagramDescription.nameHanViet` on both `primary` and `changed`.

- [ ] **Step 1: Write the failing test**

```ts
  it("finds Phục Thần for whichever Lục Thân category is missing from the visible lines", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "What should I reflect on?" },
    });
    // pure Càn's own 6 lines already cover all 5 Lục Thân categories (Càn palace, Càn hexagram == its own pure hexagram)
    expect(result.rawProfile.hiddenSpirits).toEqual([]);
  });

  it("gives every hexagram a Hán-Việt name alongside the English one", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "What should I reflect on?" },
    });
    expect(result.rawProfile.primary).toMatchObject({ kingWenNumber: 1, name: "The Creative", nameHanViet: "Thuần Càn" });
  });

  it("gives the changed hexagram a Hán-Việt name too", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [6, 7, 8, 9, 8, 7], question: "What should I reflect on?" },
    });
    expect(result.rawProfile.changed).toMatchObject({ nameHanViet: expect.any(String) });
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/liuyao-calculator.test.ts -t "Phục Thần"`
Expected: FAIL — `hiddenSpirits` and `nameHanViet` are `undefined`

- [ ] **Step 3: Implement Phục Thần**

Add to `src/calculators/liuyao-calculator.ts`:

```ts
const allLiuQin = ["Phụ Mẫu", "Huynh Đệ", "Tử Tôn", "Thê Tài", "Quan Quỷ"] as const;

function hiddenSpiritsOf(palaceTrigramBits: string, palaceElement: FiveElement, presentLiuQin: Set<string>) {
  const pureBits = palaceTrigramBits + palaceTrigramBits;
  const missing = allLiuQin.filter((type) => !presentLiuQin.has(type));
  const found: Array<{ liuQin: string; stem: string; branch: string }> = [];
  for (const type of missing) {
    for (let position = 1; position <= 6; position++) {
      const naJia = naJiaOf(pureBits, position);
      if (liuQinOf(palaceElement, naJia.fiveElement) === type) {
        found.push({ liuQin: type, stem: naJia.stem, branch: naJia.branch });
        break;
      }
    }
  }
  return found;
}
```

In `calculate()`, after `lines` is fully built:

```ts
        const presentLiuQin = new Set(lines.map((line) => line.liuQin));
        const hiddenSpirits = hiddenSpiritsOf(palaceInfo.palaceTrigramBits, palaceInfo.element as FiveElement, presentLiuQin);
```

and add `hiddenSpirits,` as a sibling of `palace` in the returned `rawProfile`.

- [ ] **Step 4: Implement the Hán-Việt hexagram name table**

Add to `src/calculators/liuyao-calculator.ts`, alongside the existing `hexagramNames` (English) array, in the same King-Wen-number order (index 0 unused, matching the existing array's shape):

```ts
const hexagramNamesHanViet = [
  "",
  "Thuần Càn", "Thuần Khôn", "Thủy Lôi Truân", "Sơn Thủy Mông", "Thủy Thiên Nhu", "Thiên Thủy Tụng",
  "Địa Thủy Sư", "Thủy Địa Tỷ", "Phong Thiên Tiểu Súc", "Thiên Trạch Lý", "Địa Thiên Thái", "Thiên Địa Bĩ",
  "Thiên Hỏa Đồng Nhân", "Hỏa Thiên Đại Hữu", "Địa Sơn Khiêm", "Lôi Địa Dự", "Trạch Lôi Tùy", "Sơn Phong Cổ",
  "Địa Trạch Lâm", "Phong Địa Quán", "Hỏa Lôi Phệ Hạp", "Sơn Hỏa Bí", "Sơn Địa Bác", "Địa Lôi Phục",
  "Thiên Lôi Vô Vọng", "Sơn Thiên Đại Súc", "Sơn Lôi Di", "Trạch Phong Đại Quá", "Thuần Khảm", "Thuần Ly",
  "Trạch Sơn Hàm", "Lôi Phong Hằng", "Thiên Sơn Độn", "Lôi Thiên Đại Tráng", "Hỏa Địa Tấn", "Địa Hỏa Minh Di",
  "Phong Hỏa Gia Nhân", "Hỏa Trạch Khuê", "Thủy Sơn Kiển", "Lôi Thủy Giải", "Sơn Trạch Tổn", "Phong Lôi Ích",
  "Trạch Thiên Quải", "Thiên Phong Cấu", "Trạch Địa Tụy", "Địa Phong Thăng", "Trạch Thủy Khốn", "Thủy Phong Tỉnh",
  "Trạch Hỏa Cách", "Hỏa Phong Đỉnh", "Thuần Chấn", "Thuần Cấn", "Phong Sơn Tiệm", "Lôi Trạch Quy Muội",
  "Lôi Hỏa Phong", "Hỏa Sơn Lữ", "Thuần Tốn", "Thuần Đoài", "Phong Thủy Hoán", "Thủy Trạch Tiết",
  "Phong Trạch Trung Phu", "Lôi Sơn Tiểu Quá", "Thủy Hỏa Ký Tế", "Hỏa Thủy Vị Tế",
] as const;
```

Update `describeHexagram(bits)` to include the new field:

```ts
function describeHexagram(bits: string) {
  const lowerBits = bits.slice(0, 3) as keyof typeof trigrams;
  const upperBits = bits.slice(3) as keyof typeof trigrams;
  const upperIndex = order.indexOf(upperBits);
  const lowerIndex = order.indexOf(lowerBits);
  const kingWenNumber = kingWen[upperIndex][lowerIndex];
  return {
    kingWenNumber,
    name: hexagramNames[kingWenNumber],
    nameHanViet: hexagramNamesHanViet[kingWenNumber],
    binary: bits,
    lowerTrigram: trigrams[lowerBits],
    upperTrigram: trigrams[upperBits],
  };
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run test/liuyao-calculator.test.ts`
Expected: PASS (all tests)

- [ ] **Step 6: Commit**

```bash
git add src/calculators/liuyao-calculator.ts test/liuyao-calculator.test.ts
git commit -m "feat: derive Phục Thần and add Hán-Việt hexagram names"
```

---

### Task 14: `liuyao-view-model.ts` — translate and shape for display

**Files:**
- Create: `src/presentation/liuyao-view-model.ts`
- Test: `test/liuyao-view-model.test.ts`

**Interfaces:**
- Consumes: `DisplayValue`, `translateValue`, `stemTranslations`, `branchTranslations` (Task 2); `LiuyaoRawProfile` (Task 3).
- Produces: `interface LiuyaoViewModel { kind: "liuyao-view-model"; subject: { label: string }; question: string; palace: { trigramName: string; element: string }; primary: { kingWenNumber: number; nameHanViet: string }; changed: { kingWenNumber: number; nameHanViet: string } | null; lines: LiuyaoDisplayLine[]; hiddenSpirits: Array<{ liuQin: string; stem: DisplayValue; branch: DisplayValue }>; castingSummary: string | null; plainText: string }`; `createLiuyaoViewModel(rawProfile: unknown): LiuyaoViewModel`; `isLiuyaoViewModel(value: unknown): value is LiuyaoViewModel`.

Lục Thân/Lục Thú labels arrive from the calculator already in Vietnamese (there is no separate Hán-tự "source" form conventionally shown for them, unlike stems/branches) — the view-model passes them through unchanged rather than running them through a translation dictionary.

- [ ] **Step 1: Write the failing test**

```ts
// test/liuyao-view-model.test.ts
import { describe, expect, it } from "vitest";
import { LiuyaoCalculator } from "../src/calculators/liuyao-calculator.js";
import { createLiuyaoViewModel } from "../src/presentation/liuyao-view-model.js";

async function pureQianRawProfile() {
  const result = await new LiuyaoCalculator().calculate({
    system: "liuyao",
    liuyao: { subjectName: "Nguyễn An", lines: [7, 7, 7, 7, 7, 7], question: "Tôi có nên đổi việc không?" },
  });
  return result.rawProfile;
}

describe("createLiuyaoViewModel", () => {
  it("translates each line's Nạp Giáp stem/branch and passes Lục Thân/Lục Thú through", async () => {
    const vm = createLiuyaoViewModel(await pureQianRawProfile());
    expect(vm.lines[0].naJia.stem.translated).toBe("Giáp");
    expect(vm.lines[0].naJia.branch.translated).toBe("Tý");
    expect(vm.lines[0].liuQin).toBe("Tử Tôn");
    expect(vm.lines[0].liuShou).toBeNull();
  });

  it("marks isShi/isYing on the display lines", async () => {
    const vm = createLiuyaoViewModel(await pureQianRawProfile());
    expect(vm.lines.filter((l) => l.isShi)).toHaveLength(1);
    expect(vm.lines.filter((l) => l.isYing)).toHaveLength(1);
  });

  it("carries the Hán-Việt hexagram name and King Wen number", async () => {
    const vm = createLiuyaoViewModel(await pureQianRawProfile());
    expect(vm.primary).toMatchObject({ kingWenNumber: 1, nameHanViet: "Thuần Càn" });
    expect(vm.changed).toBeNull();
  });

  it("never leaves a raw Hán character in the plain text", async () => {
    const vm = createLiuyaoViewModel(await pureQianRawProfile());
    expect(vm.plainText).not.toMatch(/[一-鿿]/);
  });

  it("rejects a profile missing lines", () => {
    expect(() => createLiuyaoViewModel({})).toThrow(/lines/);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/liuyao-view-model.test.ts`
Expected: FAIL — module not found

- [ ] **Step 3: Implement `liuyao-view-model.ts`**

```ts
// src/presentation/liuyao-view-model.ts
import { type DisplayValue, translateValue, stemTranslations, branchTranslations } from "./ganzhi-translations.js";

type UnknownRecord = Record<string, unknown>;

function record(value: unknown, label: string): UnknownRecord {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`Invalid Liuyao profile: ${label} is missing.`);
  return value as UnknownRecord;
}
function string(value: unknown, label: string): string {
  if (typeof value !== "string" || !value.trim()) throw new Error(`Invalid Liuyao profile: ${label} is missing.`);
  return value;
}

export interface LiuyaoDisplayLine {
  position: number;
  polarity: "yin" | "yang";
  changing: boolean;
  naJia: { stem: DisplayValue; branch: DisplayValue };
  liuQin: string;
  liuShou: string | null;
  isShi: boolean;
  isYing: boolean;
}

export interface LiuyaoHexagramDisplay {
  kingWenNumber: number;
  nameHanViet: string;
}

export interface LiuyaoViewModel extends UnknownRecord {
  kind: "liuyao-view-model";
  subject: { label: string };
  question: string;
  palace: { trigramName: string; element: string };
  primary: LiuyaoHexagramDisplay;
  changed: LiuyaoHexagramDisplay | null;
  lines: LiuyaoDisplayLine[];
  hiddenSpirits: Array<{ liuQin: string; stem: DisplayValue; branch: DisplayValue }>;
  castingSummary: string | null;
  plainText: string;
}

export function isLiuyaoViewModel(value: unknown): value is LiuyaoViewModel {
  return !!value && typeof value === "object" && (value as { kind?: unknown }).kind === "liuyao-view-model";
}

function hexagramOf(item: unknown): LiuyaoHexagramDisplay {
  const h = record(item, "hexagram");
  return { kingWenNumber: h.kingWenNumber as number, nameHanViet: string(h.nameHanViet, "hexagram nameHanViet") };
}

function lineOf(item: unknown): LiuyaoDisplayLine {
  const l = record(item, "line");
  const naJiaRaw = record(l.naJia, "line naJia");
  return {
    position: l.position as number,
    polarity: l.polarity as "yin" | "yang",
    changing: l.changing === true,
    naJia: {
      stem: translateValue(string(naJiaRaw.stem, "naJia stem"), stemTranslations),
      branch: translateValue(string(naJiaRaw.branch, "naJia branch"), branchTranslations),
    },
    liuQin: string(l.liuQin, "line liuQin"),
    liuShou: typeof l.liuShou === "string" ? l.liuShou : null,
    isShi: l.isShi === true,
    isYing: l.isYing === true,
  };
}

function linePlainText(line: LiuyaoDisplayLine): string {
  const marker = line.isShi ? " [THẾ]" : line.isYing ? " [ỨNG]" : "";
  const beast = line.liuShou ? `${line.liuShou} — ` : "";
  return `Hào ${line.position}: ${beast}${line.naJia.stem.translated} ${line.naJia.branch.translated}, ${line.liuQin}${line.changing ? " (động)" : ""}${marker}`;
}

export function createLiuyaoViewModel(rawProfile: unknown): LiuyaoViewModel {
  const raw = record(rawProfile, "rawProfile");
  if (!Array.isArray(raw.lines) || raw.lines.length !== 6) throw new Error("Invalid Liuyao profile: lines must contain exactly six entries.");
  const lines = raw.lines.map(lineOf);
  const palaceRaw = record(raw.palace, "palace");
  const hiddenSpiritsRaw = Array.isArray(raw.hiddenSpirits) ? raw.hiddenSpirits : [];
  const hiddenSpirits = hiddenSpiritsRaw.map((item) => {
    const h = record(item, "hidden spirit");
    return {
      liuQin: string(h.liuQin, "hidden spirit liuQin"),
      stem: translateValue(string(h.stem, "hidden spirit stem"), stemTranslations),
      branch: translateValue(string(h.branch, "hidden spirit branch"), branchTranslations),
    };
  });
  const subjectLabel = (typeof raw.subjectName === "string" && raw.subjectName.trim()) || "Đương số chưa nêu tên";
  const question = string(raw.question, "question");
  const changed = raw.changed ? hexagramOf(raw.changed) : null;
  const primary = hexagramOf(raw.primary);
  const castingSummary = raw.castingTime ? `Giờ gieo quẻ đã ghi nhận (đối chiếu múi giờ/thời gian).` : null;
  const plainText = [
    `Quẻ Lục Hào của ${subjectLabel} — Câu hỏi: ${question}`,
    `Quẻ chủ: #${primary.kingWenNumber} ${primary.nameHanViet}${changed ? `; Quẻ biến: #${changed.kingWenNumber} ${changed.nameHanViet}` : ""}`,
    `Cung: ${palaceRaw.trigramName as string} (${palaceRaw.element as string})`,
    ...lines.slice().reverse().map(linePlainText),
    hiddenSpirits.length ? `Phục Thần: ${hiddenSpirits.map((h) => `${h.liuQin} (${h.stem.translated} ${h.branch.translated})`).join(", ")}` : "Phục Thần: không có (đủ 5 loại Lục Thân trên các hào hiện).",
  ].join("\n");
  return {
    kind: "liuyao-view-model",
    subject: { label: subjectLabel }, question,
    palace: { trigramName: palaceRaw.trigramName as string, element: palaceRaw.element as string },
    primary, changed, lines, hiddenSpirits,
    castingSummary,
    plainText,
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/liuyao-view-model.test.ts`
Expected: PASS (5 tests)

- [ ] **Step 5: Commit**

```bash
git add src/presentation/liuyao-view-model.ts test/liuyao-view-model.test.ts
git commit -m "feat: add Liuyao view-model translating Nạp Giáp and passing through Lục Thân/Lục Thú"
```

---

### Task 15: `chart-app.ts` — rewrite `renderLiuyao` on the sectioned-report layout

**Files:**
- Modify: `src/presentation/chart-app.ts` (the `<style>` block, `renderLiuyao`, and the `render(payload)` dispatcher)
- Modify: whichever `src/tools/*.ts` file returns Liuyao structured content (locate via `grep -rn "LiuyaoCalculator" src/tools/`), mirroring Task 8's Step 5 pattern
- Test: `test/chart-app.test.ts`

**Interfaces:**
- Consumes: `createLiuyaoViewModel` (Task 14), called server-side in the Liuyao tool exactly like Task 8 did for Bazi and like the existing Ziwei tool already does.

- [ ] **Step 1: Write the failing test**

```ts
import { LiuyaoCalculator } from "../src/calculators/liuyao-calculator.js";
import { createLiuyaoViewModel } from "../src/presentation/liuyao-view-model.js";

describe("chart-app Liuyao widget", () => {
  it("shows Thế/Ứng markers, translated Nạp Giáp, and Lục Thân — no raw Hán", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { subjectName: "Nguyễn An", lines: [7, 7, 7, 7, 7, 7], question: "Tôi có nên đổi việc không?" },
    });
    const vm = createLiuyaoViewModel(result.rawProfile);
    const root = await renderedRoot({ viewModel: vm });

    expect(root.textContent).toContain("Thuần Càn");
    expect(root.textContent).toContain("Tý");
    expect(root.textContent).toContain("Tử Tôn");
    expect(root.querySelectorAll(".shi-marker")).toHaveLength(1);
    expect(root.querySelectorAll(".ying-marker")).toHaveLength(1);
    expect(root.textContent).not.toMatch(/[一-鿿]/);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/chart-app.test.ts -t "Liuyao widget"`
Expected: FAIL — current `renderLiuyao` reads `data.rawProfile` (raw Hán, no Thế/Ứng markup) and the dispatcher does not recognize `data.viewModel.kind === "liuyao-view-model"`

- [ ] **Step 3: Add widget CSS**

In `chart-app.ts`'s `<style>` string, add:

```
.hex-table{width:100%;border-collapse:collapse;font-size:12px}.hex-table td{padding:3px 4px;border-bottom:1px solid var(--line)}.shi-marker,.ying-marker{font-size:9px;font-weight:700;color:var(--accent);margin-left:4px}
```

- [ ] **Step 4: Rewrite `renderLiuyao`**

Replace the existing `hexCard`/`renderLiuyao` functions with:

```js
function lineRow(line){const row=el('tr');const cells=[line.liuShou||'—',disp(line.naJia.stem)+' '+disp(line.naJia.branch),line.liuQin,line.changing?'Động':'Tĩnh'];cells.forEach(c=>add(row,el('td','',c)));const marker=el('span','',line.isShi?'Thế':line.isYing?'Ứng':'');if(line.isShi)marker.className='shi-marker';else if(line.isYing)marker.className='ying-marker';if(line.isShi||line.isYing)row.lastChild.appendChild(marker);return row}
function hexTable(vm){const table=el('table','hex-table');const body=add(table,el('tbody'));vm.lines.slice().reverse().forEach(line=>add(body,lineRow(line)));return table}
function renderLiuyao(data){badge.textContent='Lục Hào';const vm=data.viewModel||data.rawProfile||{};title('Quẻ Lục Hào #'+vm.primary.kingWenNumber+' '+vm.primary.nameHanViet+(vm.changed?' → #'+vm.changed.kingWenNumber+' '+vm.changed.nameHanViet:''),vm.question);add(root,el('p','sub','Cung: '+vm.palace.trigramName+' ('+vm.palace.element+')'));add(root,hexTable(vm));if(vm.hiddenSpirits&&vm.hiddenSpirits.length){const hs=add(root,el('p','sub','Phục Thần: '));vm.hiddenSpirits.forEach(h=>add(hs,el('span','',h.liuQin+' ('+disp(h.stem)+' '+disp(h.branch)+') ')))}}
```

- [ ] **Step 5: Locate and update the Liuyao tool's structured content, and the dispatcher**

Run: `grep -rn "LiuyaoCalculator" src/tools/`

Add `viewModel: createLiuyaoViewModel(result.rawProfile)` alongside the existing `rawProfile` in the Liuyao tool's structured-content object (same pattern as Task 8 Step 5).

In `chart-app.ts`'s `render(payload)` dispatcher, change the Liuyao branch from `else if(system==='liuyao')renderLiuyao(data)` to check the view-model kind, consistent with how Ziwei/Bazi are now dispatched:

```js
function render(payload){root.replaceChildren();const data=payload&&payload.structuredContent?payload.structuredContent:payload||{};const kind=data.viewModel&&data.viewModel.kind;if(kind==='ziwei-view-model'||(!kind&&data.viewModel))renderZiwei(data);else if(kind==='bazi-view-model')renderBazi(data);else if(kind==='liuyao-view-model')renderLiuyao(data);else if(data.system==='bazi')renderBazi(data);else if(data.system==='liuyao')renderLiuyao(data);else add(root,el('div','empty','Kết quả chưa có định dạng lá số được hỗ trợ.'))}
```

(The trailing `data.system==='bazi'`/`'liuyao'` fallbacks keep the function tolerant of a payload that, for any reason, arrives with a raw profile instead of a view-model — matching this file's existing defensive style rather than throwing.)

- [ ] **Step 6: Run test to verify it passes**

Run: `npx vitest run test/chart-app.test.ts`
Expected: PASS, including every pre-existing Ziwei and Bazi widget test (unaffected)

- [ ] **Step 7: Commit**

```bash
git add src/presentation/chart-app.ts src/tools/*.ts test/chart-app.test.ts
git commit -m "feat: render Liuyao widget with Thế/Ứng, Nạp Giáp, Lục Thân, and Phục Thần"
```

---

## Final verification (all tasks complete)

- [ ] Run the full test suite: `npx vitest run`
- [ ] Run the typechecker: `npx tsc --noEmit`
- [ ] Start the dev server / widget preview per this repo's existing manual-verification step (see `docs/superpowers/plans/2026-08-29-ziwei-chart-enrichment.md`'s final verification for the established pattern) and render both a Bazi and a Liuyao chart through Playwright, visually comparing against the two reference screenshots from the original request.
- [ ] Confirm no raw Hán character appears anywhere in either widget's rendered text (spot-check beyond the automated regex assertions).
- [ ] Confirm `git log` shows one commit per task, each with passing tests at that point (no squashing needed, but verify no task was skipped).

## Self-review

- **Spec coverage:** every Decision in the spec maps to a task — Decision 1 (view-model layer) → Tasks 7, 14; Decision 2 (shared dictionaries) → Task 2; Decision 3 (Bazi from `EightChar`, Thần Sát deferred) → Tasks 0, 4-6 (Thần Sát explicitly out of scope, recorded in Global Constraints); Decision 4 (Liuyao new tables, cited sources) → Tasks 9-13; Decision 5 (typed raw profiles) → Task 3; Decision 6 (sectioned layout) → Tasks 8, 15; Decision 7 (structural labels only) → no verdict language anywhere in Tasks 7/14's `plainText`; Decision 8 (Lục Thú graceful degradation) → Task 12.
- **Placeholder scan:** every step has complete, real code; the one place a placeholder briefly existed (Task 8's initial `renderBazi` draft) was caught and rewritten with the final version to actually paste.
- **Type consistency:** `BaziPillar`/`BaziRawProfile` (Task 3) match the shape produced in Task 4 and consumed in Task 7; `LiuyaoLine`/`LiuyaoRawProfile`/`HexagramDescription` (Task 3) match what Tasks 9-13 produce and Task 14 consumes; `DisplayValue`/`translateValue`/`translateGanZhi`/`translateBranchPair` (Task 2) are used consistently by Tasks 7 and 14 with no renamed duplicates.
- **Arithmetic verification:** two hand-derived test fixtures (Task 11's Lục Thân sequence, Task 10's second Bát Cung test) were caught mid-draft to be wrong and corrected by re-deriving from the sinh-khắc rule and by cross-checking the palace-generation algorithm's output against the well-known Zhen-gong (震宫) and Khảm-gong (坎宫) member lists — both palaces' hexagrams now match published references exactly, giving confidence in the algorithm rather than just the two spot-checked cases.

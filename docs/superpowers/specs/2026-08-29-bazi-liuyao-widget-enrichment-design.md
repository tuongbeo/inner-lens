# Bát Tự & Lục Hào widget enrichment (Thập Thần, Tàng Can, Ngũ Hành, Đại Vận, Thần Sát / Nạp Giáp, Thế-Ứng, Lục Thân, Lục Thú) design

## Context

A user compared reference screenshots of a Bát Tự (Four Pillars) chart and a Lục Hào (six-line divination) casting screen against Inner Lens's current widget (`src/presentation/chart-app.ts`) and found both far thinner than the reference.

Investigation of the current code confirmed concrete, code-verified gaps rather than assumptions:

- **Bazi** (`bazi-calculator.ts` + `renderBazi` in `chart-app.ts`): each pillar is only a raw Hán-tự string (e.g. `"庚辰"`) rendered as-is — this is a real regression against the product's own established convention, since `ziwei-view-model.ts` already fully translates every stem/branch to Hán-Việt before display and `test/chart-app.test.ts` asserts the Ziwei widget never leaks raw Hán characters (`expect(...).not.toContain("死")`). The calculator already computes `nayin` (per pillar) and the full `lifeCycles.daYun` array, but `renderBazi` never displays them — only `lifeCycles.begins` (the single start date) is shown. Thập Thần (Ten Gods), Tàng Can (hidden stems per branch), a Ngũ Hành (five-element) tally, and Thần Sát (auspicious/inauspicious day markers) are not computed anywhere in the calculator.
- **Liuyao** (`liuyao-calculator.ts` + `renderLiuyao`): the calculator's own `assumptions` array already states outright — *"Na Jia and calendrical Liuyao features are not calculated"*. Nạp Giáp (stem/branch per line), Thế/Ứng (World/Response line markers), Lục Thân (the five kinship roles per line), Lục Thú (the six spirits per line, day-stem dependent), and Phục Thần (hidden lines) are entirely absent. Hexagram names are English only (`"The Creative"`), with no Hán-Việt form. `castingTime` is computed but never rendered.
- Neither Bazi nor Liuyao has a presentation/view-model layer today. Only Ziwei does (`ziwei-view-model.ts`): it owns the `stemTranslations`/`branchTranslations`/`naYinTranslations` dictionaries and a generic `translated()` → `{source, translated, isTranslated}` helper, and `chart-app.ts` renders its output, never its raw profile. Bazi and Liuyao skip this step, which is why raw Hán leaks through and why there is nowhere natural to put the new translation/derivation logic this spec adds.
- `lunar-typescript` (already a dependency, already used via `EightChar` in `bazi-calculator.ts`) is known to expose Nạp Âm per pillar (already used for Ziwei's `mingNaYin`) and is very likely to expose Thập Thần and Tàng Can accessors directly, since these are standard `EightChar` outputs in the upstream `6tail/lunar-java` library this package ports. This could not be verified in this session — `node_modules` is not installed in this container, so the exact method names are unconfirmed. Whether Thần Sát has a direct accessor is less certain; if not, it needs its own sourced lookup table.
- Liuyao's Nạp Giáp/Thế-Ứng/Lục Thân/Lục Thú/Phục Thần have no library support in this project at all. They are computed from traditional, well-published static tables (the "bát cung nạp giáp" system), which is genuinely new domain logic, not a data-availability gap like most of the Bazi additions.
- Decided with the user: build both systems together in one coordinated design (shared widget file, shared new view-model pattern), rather than sequencing one before the other, and target full parity with the reference screenshots rather than a curated subset (Approach B from the presented options: a "sectioned report" layout reusing existing CSS/JS primitives, not a new visual language and not an interactive progressive-disclosure widget).

## Decisions

1. **Introduce `src/presentation/bazi-view-model.ts` and `src/presentation/liuyao-view-model.ts`**, mirroring `ziwei-view-model.ts`: calculators keep producing raw Hán facts only; view-models translate and shape data for display; `chart-app.ts` renders view-model output exclusively, never a raw profile directly. This fixes the existing Bazi raw-Hán leak as a side effect of establishing the pattern Ziwei already follows.
2. **Extract the shared 60-jiazi dictionaries** (`stemTranslations`, `branchTranslations`, `naYinTranslations`) and the generic `translated()` helper (renamed `DisplayValue`/`translateValue`, dropping the `Ziwei`-specific naming) out of `ziwei-view-model.ts` into a new `src/presentation/ganzhi-translations.ts`. All three view-models import from it. `ziwei-view-model.ts` becomes a consumer instead of the owner; this is a same-behavior refactor already covered by `test/ziwei-view-model.test.ts` and `test/chart-app.test.ts`.
3. **Bazi additions are sourced from `EightChar`, verified during planning, not assumed.** Thập Thần, Tàng Can, and Ngũ Hành counts are added to `bazi-calculator.ts` only after confirming the exact `EightChar` accessors exist (by installing dependencies and inspecting `lunar-typescript`'s type declarations, the first task of the implementation plan). Thần Sát is included in this spec's scope only if a direct accessor exists; if it does not, it is explicitly deferred to a follow-up spec rather than implemented from an unsourced table, matching this project's existing practice of only shipping traditional facts traceable to a cited rule (see the Ziwei spec's Nạp Âm/star-translation precedent).
4. **Liuyao additions are new domain logic, gated behind cited-source TDD fixtures.** Nạp Giáp, palace/Thế-Ứng assignment, Lục Thân, Lục Thú, and Phục Thần are computed in `liuyao-calculator.ts` from static lookup tables for the traditional "bát cung nạp giáp" system. Because there is no library to defer to here, the implementation plan must name the specific published reference the tables are transcribed from, and `test/liuyao-calculator.test.ts` must include worked examples cross-checked against that source before the feature is considered correct — the existing King Wen hexagram-number table already in `liuyao-calculator.ts` is the model to follow (a fixed, checkable, literature-standard table).
5. **Typed raw-profile interfaces.** `src/core/contracts.ts` gains `BaziRawProfile` and `LiuyaoRawProfile`, matching the existing `ZiweiRawProfile` pattern, replacing today's untyped `Record<string, unknown>` result shape for these two systems.
6. **Widget layout follows Approach B ("sectioned report"),** as agreed with the user: pillars/hào become table-shaped rows instead of loose cards, reusing existing CSS tokens and patterns already in `chart-app.ts` (`.palaces-wrap{overflow-x:auto}` for a horizontally-scrolling Đại Vận strip, the `.card`/`.line`/`.seg` primitives for hào rows) rather than a new visual language or new interactive (expand/collapse) mechanics.
7. **Thần Sát / Lục Thân / Lục Thú stay structural labels, never verdicts.** Per `docs/architecture.md`'s "structured facts, not certain prediction" boundary, these render as plain classification tags (e.g. a Thần Sát chip reads "Đào Hoa", not "may bring romance"), the same treatment already given to Tuần Không today. No new assumption strings introduce fate language.
8. **Lục Thú degrades gracefully without casting time.** Lục Thú requires the casting day's Heavenly Stem, which needs `castingTime` (already optional on `LiuyaoDetails`). When `castingTime` is absent, Lục Thú (and any other calendrical-only field) is simply omitted from the result — not defaulted, not guessed — and the widget shows nothing for that column, extending the existing "castingTime is optional" behavior and its existing `assumptions` disclosure rather than replacing it.

## Data model changes

### `src/presentation/ganzhi-translations.ts` (new)

Moved verbatim from `ziwei-view-model.ts`: `stemTranslations` (10 Thiên Can), `branchTranslations` (12 Địa Chi), `naYinTranslations` (30 Nạp Âm phrases), plus a generalized:

```ts
export interface DisplayValue { source: string; translated: string; isTranslated: boolean }
export function translateValue(source: string, dictionary: Record<string, string>): DisplayValue;
```

`ziwei-view-model.ts` imports these instead of declaring its own copies; every existing call site (`translated(...)`) is renamed to `translateValue(...)` with no behavior change.

### `src/calculators/bazi-calculator.ts`

Each pillar (`year`/`month`/`day`/`hour`) changes shape from a flat string to:

```ts
{
  stem: string;              // raw Hán stem, e.g. "庚"
  branch: string;             // raw Hán branch, e.g. "辰"
  tenGod: string | null;      // raw Hán Thập Thần for the stem relative to the Day Master; null for the Day pillar itself
  hiddenStems: Array<{ stem: string; tenGod: string }>; // Tàng Can with each one's Thập Thần
  naYin: string;               // already computed today, just moved onto the pillar
}
```

Add `fiveElementsCount: { wood: number; fire: number; earth: number; metal: number; water: number }`, tallied from every stem and hidden stem across the four pillars. Add `isCurrent: boolean` to each entry of the existing `lifeCycles.daYun` array (true for the step whose `startYear`–`endYear` range contains `lifeCycles.currentYear`). Thần Sát is added only if confirmed available from `EightChar` per Decision 3; if so, add `shenSha: string[]` per pillar (raw Hán labels).

### `src/core/contracts.ts`

Add, alongside the existing `ZiweiRawProfile`:

```ts
export interface BaziPillar { stem: string; branch: string; tenGod: string | null; hiddenStems: Array<{ stem: string; tenGod: string }>; naYin: string; shenSha?: string[] }
export interface BaziRawProfile extends Record<string, unknown> {
  input: { /* unchanged from today */ };
  fourPillars: { year: BaziPillar; month: BaziPillar; day: BaziPillar; hour: BaziPillar };
  dayMaster: string;
  voidBranches: string;
  fiveElementsCount: { wood: number; fire: number; earth: number; metal: number; water: number };
  lifeCycles: { begins: string; currentYear: number; daYun: Array<{ step: number; ganZhi: string; startAge: number; endAge: number; startYear: number; endYear: number; isCurrent: boolean }> };
}
export interface BaziCalculationResult extends CalculationResult { system: "bazi"; rawProfile: BaziRawProfile }

export interface LiuyaoLine {
  position: number; value: LiuyaoLineValue; polarity: "yin" | "yang"; changing: boolean;
  naJia?: { stem: string; branch: string; fiveElement: string };
  liuQin?: string;        // Phụ Mẫu | Huynh Đệ | Tử Tôn | Thê Tài | Quan Quỷ
  liuShou?: string;       // Thanh Long | Chu Tước | Câu Trần | Đằng Xà | Bạch Hổ | Huyền Vũ, only when castingTime is present
  isShi: boolean;         // Thế
  isYing: boolean;        // Ứng
}
export interface LiuyaoRawProfile extends Record<string, unknown> {
  subjectName?: string; question: string; lineOrder: "bottom-to-top";
  lines: LiuyaoLine[]; changingLines: number[];
  primary: HexagramDescription; changed: HexagramDescription | null;
  palace: { name: string; fiveElement: string };          // new: bát cung assignment driving Thế/Ứng and Lục Thân
  hiddenSpirits: Array<{ liuQin: string; stem: string; branch: string }>; // Phục Thần, only the missing Lục Thân categories
  castingTime: CastingTimeAudit | null;
}
export interface LiuyaoCalculationResult extends CalculationResult { system: "liuyao"; rawProfile: LiuyaoRawProfile }
```

`HexagramDescription` gains a `nameHanViet: string` field alongside the existing `name` (English) and `kingWenNumber`.

### `src/calculators/liuyao-calculator.ts`

Add a static, literature-sourced table mapping each of the 8 pure trigrams to its bát cung generation sequence (the fixed "bổn cung, nhất thế, nhị thế, tam thế, tứ thế, ngũ thế, du hồn, quy hồn" ordering used to place every one of the 64 hexagrams into a palace and assign its Thế line position 1–6; Ứng is always three lines above Thế, wrapping). From the palace's own element and each line's Nạp Giáp branch element, derive Lục Thân by the standard sheng/khắc (generate/overcome) comparison. From `castingTime`'s resolved day Heavenly Stem, assign Lục Thú starting from the fixed creature for that stem's five-day group, cycling upward through the six lines. Phục Thần is looked up from the palace's pure hexagram wherever the primary hexagram's six lines are missing one of the five Lục Thân categories. Add the 64-entry `nameHanViet` table alongside the existing English `hexagramNames`.

The exact bát cung and nạp giáp tables must be transcribed from a single named, checkable traditional reference during implementation (per Decision 4) — this spec fixes their *shape and role*, not their literal values, since fabricating specific stem/branch/palace assignments without a citable source would risk shipping wrong "facts" from a tool whose entire value proposition is deterministic correctness.

### `src/presentation/bazi-view-model.ts` (new)

`createBaziViewModel(rawProfile)` mirrors `createZiweiViewModel`: validates required fields, translates every stem/branch/tenGod/naYin/shenSha entry via `ganzhi-translations.ts` plus new `tenGodTranslations`/`shenShaTranslations` dictionaries (populated once the exact Hán labels `EightChar` returns are known), and produces a `BaziViewModel` with a `plainText` alternative (matching the Ziwei ADR's "text alternative must be complete" rule) covering every pillar's Can/Chi/Tàng Can/Thập Thần/Nạp Âm, the Ngũ Hành tally, and the full Đại Vận list with the current step marked.

### `src/presentation/liuyao-view-model.ts` (new)

`createLiuyaoViewModel(rawProfile)` translates hexagram names (already Hán-Việt from the calculator, passed through), Lục Thân/Lục Thú labels (already Vietnamese role names from the calculator, since these have no separate Hán-tự "source" form worth preserving — unlike stems/branches, Lục Thân/Lục Thú are conventionally named directly in Vietnamese practice), Nạp Giáp stem/branch via `ganzhi-translations.ts`, and produces a `plainText` alternative per hào (position, Lục Thú, Nạp Giáp, Lục Thân, Thế/Ứng marker, moving-or-not) plus the primary/changed hexagram names and casting-time summary line.

### `src/presentation/chart-app.ts`

`renderBazi` is rewritten to consume `BaziViewModel` (via a call to `createBaziViewModel` inline in the widget script, same pattern the Ziwei path already uses) and render: a 4-column pillar table (Can-Chi large, Tàng Can small beneath, Thập Thần label, Nạp Âm label), a 5-chip Ngũ Hành count row, a horizontally-scrolling Đại Vận strip (reusing `.palaces-wrap{overflow-x:auto}`) with the current decade visually marked, and a Thần Sát chip row if present.

`renderLiuyao` is rewritten to consume `LiuyaoViewModel` and render each hexagram (chủ/biến) as a 6-row table (hào 6 → 1 top to bottom): Lục Thú | vạch hào (existing `.line`/`.seg` markup, extended with a small Thế/Ứng badge) | Nạp Giáp (Can Chi + Ngũ Hành) | Lục Thân | moving-or-not. Hexagram titles show the Hán-Việt name plus King Wen number; casting time, when present, renders as a summary line above the tables.

## Testing approach

Same TDD pattern the prior Ziwei enrichment used: a failing test asserting the new field/translation, then the minimal calculator or view-model change to satisfy it.

- `test/bazi-calculator.test.ts` gains cases for the new pillar shape (stem/branch/tenGod/hiddenStems/naYin) against the existing canonical fixture (birth `2000-08-01 16:54`, `Asia/Shanghai`), the Ngũ Hành tally, and `daYun[].isCurrent`.
- `test/liuyao-calculator.test.ts` gains cases for palace assignment, Thế/Ứng position, Lục Thân, and — only when `castingTime` is supplied — Lục Thú, each checked against the same named external reference the tables are transcribed from (not just internal self-consistency). A case confirms Lục Thú is entirely absent (not null-filled) when `castingTime` is omitted, extending the existing "keeps a manual cast structural-only" test in the same file.
- New `test/bazi-view-model.test.ts` and `test/liuyao-view-model.test.ts`, modeled on `test/ziwei-view-model.test.ts`: translation correctness, rejection of malformed/partial raw profiles, and `plainText` completeness.
- `test/chart-app.test.ts` gains a `describe("chart-app Bazi widget")` and `describe("chart-app Liuyao widget")` block (using the existing `JSDOM`-based `renderedRoot` helper), asserting the new sections render, no raw Hán characters leak through (the same assertion style already used for Ziwei), and Thế/Ứng markers appear on exactly one hào each.
- As with the prior Ziwei fix, the final verification step renders the widget with real data through Playwright and visually confirms the result — including a side-by-side comparison against the two reference screenshots — before considering the work done.

## Self-review

- **Placeholder scan:** no TBD/TODO. The one explicitly open question (whether `EightChar` exposes Thập Thần/Tàng Can/Thần Sát directly) is stated as a first implementation-plan task with a concrete fallback (defer Thần Sát to a follow-up spec if unsupported), not left as an unresolved blank.
- **Internal consistency:** the calculator/view-model/widget split matches `docs/architecture.md`'s module boundaries and the existing Ziwei precedent exactly; nothing here proposes a different pattern for one system than another.
- **Scope check:** this is one coordinated change across two systems (per the user's explicit choice), but each system's calculator work is independently testable and shippable — the implementation plan can still sequence Bazi (lower risk, library-backed) before Liuyao (new domain tables) within a single spec if that proves useful.
- **Ambiguity check:** the two places this spec deliberately does not commit to concrete values — the exact `EightChar` accessor names and the literal bát cung/nạp giáp table contents — are flagged as verify-before-build steps with a stated fallback, rather than papered over with invented values.

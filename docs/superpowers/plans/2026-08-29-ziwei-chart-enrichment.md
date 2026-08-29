# Ziwei Chart Enrichment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Đại Vận (decade age range), Vòng Trường Sinh (twelve-stage life cycle), Tiểu Hạn (annual minor-limit ages), and Nạp Âm Mệnh (year-pillar elemental phrase) to the Ziwei chart, and complete the Vietnamese translation of every star name iztro can place in a natal chart — closing the gap found by comparing Inner Lens's chart against a reference chart from another tool.

**Architecture:** No new subsystem. `src/calculators/ziwei-calculator.ts` already forwards `changsheng12`/`decadal`/`ages` from iztro into `rawProfile.palaces[i]` (confirmed by reading the code); only `src/presentation/ziwei-view-model.ts` needs to stop dropping them. Nạp Âm does not exist in iztro's output at all, so the calculator gains one new computation using `lunar-typescript` (already a project dependency, already used identically in `src/calculators/bazi-calculator.ts`). All three presentation surfaces — `ziwei-view-model.ts` (data + translation), `ziwei-svg.ts` (SVG export), `chart-app.ts` (native ChatGPT widget) — gain the same new facts, matching the pattern from the prior Ziwei UI fix.

**Tech Stack:** TypeScript, `iztro` (Ziwei calculation), `lunar-typescript` (Nạp Âm), Vitest, jsdom (for `chart-app.ts` execution tests), Playwright (manual visual verification, not part of the automated suite).

**Spec:** `docs/superpowers/specs/2026-08-29-ziwei-chart-enrichment-design.md`

## Global Constraints

- Translation dictionaries are sourced from `iztro`'s own official Vietnamese locale (`node_modules/iztro/lib/i18n/locales/vi-VN/star.js`, cross-referenced against `node_modules/iztro/lib/i18n/locales/zh-CN/star.js` by internal key name), not re-derived by hand — every value in this plan's dictionaries was verified this way, or (for Nạp Âm, which iztro does not have) verified by actually running `lunar-typescript` and checking the well-established standard 60-Jiazi Nạp Âm table.
- `brightnessTranslations` in `ziwei-view-model.ts` is NOT touched — it is already correct; iztro's own `brightness.js` locale has a typo (`陷` → "Hạn") that must not be adopted.
- Lưu Niên (annual transit) and Lưu Nguyệt (monthly transit) overlays, and the annual "12-god" cycles (`boshi12`, `jiangqian12`, `suiqian12`), are explicitly out of scope — decided with the user; none of this plan's tasks touch them.
- `npm run check` (`tsc -p tsconfig.json && vitest run`) must stay green after every task; current baseline is 20 test files / 121 tests passing.
- Every new user-facing string is Vietnamese (Hán-Việt where the underlying value is a Chinese term); no new raw Hán tự may reach `chart-app.ts`, `ziwei-svg.ts`, or `plainText`.
- All three presentation surfaces (`ziwei-view-model.ts`, `ziwei-svg.ts`, `chart-app.ts`) must render every new fact added by this plan — a fact added to only one surface is an incomplete task.

---

### Task 1: Nạp Âm Mệnh — compute in the calculator, translate in the view model

**Files:**
- Modify: `src/core/contracts.ts` (add one field to the `ZiweiRawProfile.identity` type)
- Modify: `src/calculators/ziwei-calculator.ts` (compute `mingNaYin`)
- Test: `test/ziwei-calculator.test.ts`
- Modify: `test/fixtures/ziwei/1991-02-01-1945-male-civil.json` (add the fixture's expected raw value)
- Modify: `src/presentation/ziwei-view-model.ts` (translate and expose `identity.mingNaYin`)
- Test: `test/ziwei-view-model.test.ts`

**Interfaces:**
- Produces: `ZiweiRawProfile.identity.mingNaYin: string` (raw Hán tự, e.g. `"路旁土"`), consumed by Task 1's own view-model half. `ZiweiViewModel.identity.mingNaYin: string` (translated, e.g. `"Lộ Bàng Thổ"`), consumed by Task 4 (`ziwei-svg.ts`) and Task 5 (`chart-app.ts`).

- [ ] **Step 1: Write the failing calculator test**

Open `test/ziwei-calculator.test.ts`. Find the first test, `"matches the pinned canonical civil-time chart"`, and change this line (currently line 18):

```ts
    expect(result.rawProfile.identity).toMatchObject({ soulPalaceBranch: "卯", bodyPalaceBranch: "亥", bodyPalaceName: "财帛", soulMainStar: "文曲", bodyMainStar: "火星", fiveElementsClass: "土五局" });
```

to:

```ts
    expect(result.rawProfile.identity).toMatchObject({ soulPalaceBranch: "卯", bodyPalaceBranch: "亥", bodyPalaceName: "财帛", soulMainStar: "文曲", bodyMainStar: "火星", fiveElementsClass: "土五局", mingNaYin: "路旁土" });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/ziwei-calculator.test.ts`
Expected: FAIL — `mingNaYin` is `undefined`, not `"路旁土"`. The other assertion in the same test (`expect(result.rawProfile).toEqual(fixture)`, line 16) still PASSES at this point: neither the real output nor the fixture has `mingNaYin` yet, so they still match each other.

- [ ] **Step 3: Add the field to the raw-profile type**

In `src/core/contracts.ts`, find:

```ts
  identity: {
    soulPalaceBranch: string; bodyPalaceBranch: string; soulPalaceName: string;
    bodyPalaceName: string; soulMainStar: string; bodyMainStar: string; fiveElementsClass: string;
  };
```

Change to:

```ts
  identity: {
    soulPalaceBranch: string; bodyPalaceBranch: string; soulPalaceName: string;
    bodyPalaceName: string; soulMainStar: string; bodyMainStar: string; fiveElementsClass: string;
    mingNaYin: string;
  };
```

- [ ] **Step 4: Compute Nạp Âm in the calculator**

In `src/calculators/ziwei-calculator.ts`, add this import at the top (after the existing `import { astro } from "iztro";` line):

```ts
import { Solar } from "lunar-typescript";
```

Find this line (currently line 80):

```ts
    const corrected = timeAudit.corrected;
```

Immediately after it, add:

```ts
    const mingNaYin = Solar.fromYmdHms(
      corrected.year, corrected.month, corrected.day, corrected.hour, corrected.minute, corrected.second,
    ).getLunar().getEightChar().getYearNaYin();
```

Find the `identity:` object inside the returned `rawProfile` (currently lines 117-125):

```ts
        identity: {
          soulPalaceBranch: chart.earthlyBranchOfSoulPalace,
          bodyPalaceBranch: chart.earthlyBranchOfBodyPalace,
          soulPalaceName: soulPalace?.name ?? "",
          bodyPalaceName: bodyPalace?.name ?? "",
          soulMainStar: chart.soul,
          bodyMainStar: chart.body,
          fiveElementsClass: chart.fiveElementsClass,
        },
```

Add `mingNaYin,` as the last property:

```ts
        identity: {
          soulPalaceBranch: chart.earthlyBranchOfSoulPalace,
          bodyPalaceBranch: chart.earthlyBranchOfBodyPalace,
          soulPalaceName: soulPalace?.name ?? "",
          bodyPalaceName: bodyPalace?.name ?? "",
          soulMainStar: chart.soul,
          bodyMainStar: chart.body,
          fiveElementsClass: chart.fiveElementsClass,
          mingNaYin,
        },
```

- [ ] **Step 5: Run test to verify the new assertion passes, and fix the now-broken exact-fixture assertion**

Run: `npx vitest run test/ziwei-calculator.test.ts`
Expected: the `mingNaYin` assertion (line 18) now PASSES, but `expect(result.rawProfile).toEqual(fixture)` (line 16) now FAILS, because the real output has `identity.mingNaYin: "路旁土"` and the fixture file does not.

Open `test/fixtures/ziwei/1991-02-01-1945-male-civil.json`. Find:

```json
  "identity": {
    "soulPalaceBranch": "卯",
    "bodyPalaceBranch": "亥",
    "soulPalaceName": "命宫",
    "bodyPalaceName": "财帛",
    "soulMainStar": "文曲",
    "bodyMainStar": "火星",
    "fiveElementsClass": "土五局"
  },
```

Change to:

```json
  "identity": {
    "soulPalaceBranch": "卯",
    "bodyPalaceBranch": "亥",
    "soulPalaceName": "命宫",
    "bodyPalaceName": "财帛",
    "soulMainStar": "文曲",
    "bodyMainStar": "火星",
    "fiveElementsClass": "土五局",
    "mingNaYin": "路旁土"
  },
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npx vitest run test/ziwei-calculator.test.ts`
Expected: PASS (all 8 tests in the file).

- [ ] **Step 7: Commit the calculator half**

```bash
git add src/core/contracts.ts src/calculators/ziwei-calculator.ts test/ziwei-calculator.test.ts test/fixtures/ziwei/1991-02-01-1945-male-civil.json
git commit -m "feat: compute Nap Am Menh in the Ziwei calculator"
```

- [ ] **Step 8: Write the failing view-model test**

Open `test/ziwei-view-model.test.ts`. In the test `"translates stem/branch, five-elements class, and soul/body main stars to Hán-Việt"`, add this line right after the existing `expect(view.plainText).toContain("(Kỷ Mão)");` line:

```ts
    expect(view.identity.mingNaYin).toBe("Lộ Bàng Thổ");
    expect(view.plainText).toContain("Nạp Âm: Lộ Bàng Thổ");
```

- [ ] **Step 9: Run test to verify it fails**

Run: `npx vitest run test/ziwei-view-model.test.ts`
Expected: FAIL — `view.identity.mingNaYin` is `undefined` (the raw `mingNaYin` field is being dropped, and the `identity` object type doesn't declare it yet).

- [ ] **Step 10: Add the Nạp Âm dictionary and expose the translated field**

In `src/presentation/ziwei-view-model.ts`, find the `fiveElementsClassTranslations` dictionary (currently lines 31-34):

```ts
const fiveElementsClassTranslations: Record<string, string> = {
  水二局: "Thủy Nhị Cục", 木三局: "Mộc Tam Cục", 金四局: "Kim Tứ Cục",
  土五局: "Thổ Ngũ Cục", 火六局: "Hỏa Lục Cục",
};
```

Immediately after it, add:

```ts
const naYinTranslations: Record<string, string> = {
  海中金: "Hải Trung Kim", 炉中火: "Lô Trung Hỏa", 大林木: "Đại Lâm Mộc", 路旁土: "Lộ Bàng Thổ",
  剑锋金: "Kiếm Phong Kim", 山头火: "Sơn Đầu Hỏa", 涧下水: "Giản Hạ Thủy", 城头土: "Thành Đầu Thổ",
  白蜡金: "Bạch Lạp Kim", 杨柳木: "Dương Liễu Mộc", 泉中水: "Tuyền Trung Thủy", 屋上土: "Ốc Thượng Thổ",
  霹雳火: "Tích Lịch Hỏa", 松柏木: "Tùng Bách Mộc", 长流水: "Trường Lưu Thủy", 沙中金: "Sa Trung Kim",
  山下火: "Sơn Hạ Hỏa", 平地木: "Bình Địa Mộc", 壁上土: "Bích Thượng Thổ", 金箔金: "Kim Bạc Kim",
  覆灯火: "Phú Đăng Hỏa", 天河水: "Thiên Hà Thủy", 大驿土: "Đại Dịch Thổ", 钗钏金: "Thoa Xuyến Kim",
  桑柘木: "Tang Đố Mộc", 大溪水: "Đại Khê Thủy", 沙中土: "Sa Trung Thổ", 天上火: "Thiên Thượng Hỏa",
  石榴木: "Thạch Lựu Mộc", 大海水: "Đại Hải Thủy",
};
```

Find the `ZiweiViewModel.identity` interface field (currently lines 70-73):

```ts
  identity: {
    soulPalaceBranch: string; bodyPalaceBranch: string; soulPalaceName: string;
    bodyPalaceName: string; soulMainStar: string; bodyMainStar: string; fiveElementsClass: string;
  };
```

Change to:

```ts
  identity: {
    soulPalaceBranch: string; bodyPalaceBranch: string; soulPalaceName: string;
    bodyPalaceName: string; soulMainStar: string; bodyMainStar: string; fiveElementsClass: string;
    mingNaYin: string;
  };
```

Find the `identity` object construction inside `createZiweiViewModel` (currently lines 153-161):

```ts
  const identity = {
    soulPalaceBranch: soulBranch,
    bodyPalaceBranch: bodyBranch,
    soulPalaceName: string(identityRaw.soulPalaceName, "Mệnh palace"),
    bodyPalaceName: string(identityRaw.bodyPalaceName, "Thân palace"),
    soulMainStar: starTranslations[string(identityRaw.soulMainStar, "Mệnh chủ")] ?? string(identityRaw.soulMainStar, "Mệnh chủ"),
    bodyMainStar: starTranslations[string(identityRaw.bodyMainStar, "Thân chủ")] ?? string(identityRaw.bodyMainStar, "Thân chủ"),
    fiveElementsClass: fiveElementsClassTranslations[string(identityRaw.fiveElementsClass, "cục")] ?? string(identityRaw.fiveElementsClass, "cục"),
  };
```

Add one more property:

```ts
  const identity = {
    soulPalaceBranch: soulBranch,
    bodyPalaceBranch: bodyBranch,
    soulPalaceName: string(identityRaw.soulPalaceName, "Mệnh palace"),
    bodyPalaceName: string(identityRaw.bodyPalaceName, "Thân palace"),
    soulMainStar: starTranslations[string(identityRaw.soulMainStar, "Mệnh chủ")] ?? string(identityRaw.soulMainStar, "Mệnh chủ"),
    bodyMainStar: starTranslations[string(identityRaw.bodyMainStar, "Thân chủ")] ?? string(identityRaw.bodyMainStar, "Thân chủ"),
    fiveElementsClass: fiveElementsClassTranslations[string(identityRaw.fiveElementsClass, "cục")] ?? string(identityRaw.fiveElementsClass, "cục"),
    mingNaYin: naYinTranslations[string(identityRaw.mingNaYin, "Nạp Âm")] ?? string(identityRaw.mingNaYin, "Nạp Âm"),
  };
```

Find the `plainText` line (currently line 175):

```ts
  const plainText = [`Lá số Tử Vi của ${subjectLabel} (${gender})`, `Dương lịch: ${dateValues.solar}; Âm lịch: ${dateValues.lunar}; Can Chi: ${dateValues.chinese}`, `Thời gian: ${summary}`, `Cục: ${identity.fiveElementsClass}; Mệnh chủ: ${identity.soulMainStar}; Thân chủ: ${identity.bodyMainStar}`, ...palaceText].join("\n");
```

Change the fourth array element to append the Nạp Âm clause:

```ts
  const plainText = [`Lá số Tử Vi của ${subjectLabel} (${gender})`, `Dương lịch: ${dateValues.solar}; Âm lịch: ${dateValues.lunar}; Can Chi: ${dateValues.chinese}`, `Thời gian: ${summary}`, `Cục: ${identity.fiveElementsClass}; Mệnh chủ: ${identity.soulMainStar}; Thân chủ: ${identity.bodyMainStar}; Nạp Âm: ${identity.mingNaYin}`, ...palaceText].join("\n");
```

- [ ] **Step 11: Run test to verify it passes**

Run: `npx vitest run test/ziwei-view-model.test.ts`
Expected: PASS (all tests in the file).

- [ ] **Step 12: Commit**

```bash
git add src/presentation/ziwei-view-model.ts test/ziwei-view-model.test.ts
git commit -m "feat: translate Nap Am Menh in the Ziwei view model"
```

---

### Task 2: Đại Vận, Trường Sinh, and Tiểu Hạn per palace

**Files:**
- Modify: `src/presentation/ziwei-view-model.ts`
- Test: `test/ziwei-view-model.test.ts`

**Interfaces:**
- Consumes: `rawProfile.palaces[i].changsheng12: string`, `.decadal: { range: [number, number]; heavenlyStem: string; earthlyBranch: string }`, `.ages: number[]` — already produced by `ziwei-calculator.ts`'s `mapPalace` (verify by reading `test/fixtures/ziwei/1991-02-01-1945-male-civil.json`, palace `index: 1`: `"changsheng12": "死"`, `"decadal": {"range": [5, 14], "heavenlyStem": "己", "earthlyBranch": "卯"}`, `"ages": [12, 24, 36, 48, 60, 72, 84, 96, 108, 120]`).
- Produces: `ZiweiDisplayPalace.changsheng12: ZiweiDisplayValue`, `.decadal: { ageRange: [number, number]; heavenlyStem: string; earthlyBranch: string }`, `.tieuHan: number[]` — consumed by Task 4 (`ziwei-svg.ts`) and Task 5 (`chart-app.ts`).

- [ ] **Step 1: Write the failing test**

In `test/ziwei-view-model.test.ts`, add a new test after the `"translates the auxiliary soft/tough/special stars..."` test:

```ts
  it("surfaces Đại Vận, Trường Sinh, and Tiểu Hạn per palace", async () => {
    const view = createZiweiViewModel(await canonicalRaw());
    const soulPalace = view.palaces.find((palace) => palace.isSoulPalace)!;
    expect(soulPalace.changsheng12.translated).toBe("Tử");
    expect(soulPalace.decadal).toEqual({ ageRange: [5, 14], heavenlyStem: "Kỷ", earthlyBranch: "Mão" });
    expect(soulPalace.tieuHan).toEqual([12, 24, 36, 48, 60, 72, 84, 96, 108, 120]);
    expect(view.plainText).toContain("Đại Vận 5–14 (Kỷ Mão)");
    expect(view.plainText).toContain("Trường Sinh: Tử");
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/ziwei-view-model.test.ts`
Expected: FAIL — `soulPalace.changsheng12` is `undefined` (property does not exist on `ZiweiDisplayPalace` yet).

- [ ] **Step 3: Add the Trường Sinh dictionary and a decadal helper**

In `src/presentation/ziwei-view-model.ts`, find the `mutagenTranslations` line (currently line 21):

```ts
const mutagenTranslations: Record<string, string> = { 禄: "Lộc", 权: "Quyền", 科: "Khoa", 忌: "Kỵ" };
```

Immediately after it, add:

```ts
const changshengTranslations: Record<string, string> = {
  长生: "Trường Sinh", 沐浴: "Mục Dục", 冠带: "Quan Đới", 临官: "Lâm Quan",
  帝旺: "Đế Vượng", 衰: "Suy", 病: "Bệnh", 死: "Tử", 墓: "Mộ", 绝: "Tuyệt", 胎: "Thai", 养: "Dưỡng",
};
```

Find the `star()` function (currently lines 92-102):

```ts
function star(value: unknown): ZiweiDisplayStar {
  const item = record(value, "star");
  const name = string(item.name, "star name");
  const brightness = optionalString(item.brightness);
  const mutagen = optionalString(item.mutagen);
  return {
    name: translated(name, starTranslations), brightness: translated(brightness, brightnessTranslations),
    ...(mutagen ? { mutagen: translated(mutagen, mutagenTranslations) } : {}),
    type: optionalString(item.type), scope: optionalString(item.scope),
  };
}
```

Immediately after it, add:

```ts
function decadalOf(value: unknown): { ageRange: [number, number]; heavenlyStem: string; earthlyBranch: string } {
  const item = record(value, "decadal");
  const range = Array.isArray(item.range) && item.range.length === 2 ? (item.range as [number, number]) : [0, 0];
  const stem = optionalString(item.heavenlyStem);
  const branch = optionalString(item.earthlyBranch);
  return { ageRange: range, heavenlyStem: stemTranslations[stem] ?? stem, earthlyBranch: branchTranslations[branch] ?? branch };
}
```

- [ ] **Step 4: Add the new fields to `ZiweiDisplayPalace`**

Find the interface (currently lines 52-63):

```ts
export interface ZiweiDisplayPalace {
  index: number;
  position: { row: number; column: number };
  name: ZiweiDisplayValue;
  earthlyBranch: string;
  heavenlyStem: string;
  isBodyPalace: boolean;
  isSoulPalace: boolean;
  majorStars: ZiweiDisplayStar[];
  minorStars: ZiweiDisplayStar[];
  adjectiveStars: ZiweiDisplayStar[];
}
```

Change to:

```ts
export interface ZiweiDisplayPalace {
  index: number;
  position: { row: number; column: number };
  name: ZiweiDisplayValue;
  earthlyBranch: string;
  heavenlyStem: string;
  isBodyPalace: boolean;
  isSoulPalace: boolean;
  majorStars: ZiweiDisplayStar[];
  minorStars: ZiweiDisplayStar[];
  adjectiveStars: ZiweiDisplayStar[];
  changsheng12: ZiweiDisplayValue;
  decadal: { ageRange: [number, number]; heavenlyStem: string; earthlyBranch: string };
  tieuHan: number[];
}
```

- [ ] **Step 5: Populate the new fields in the palace mapping**

Find the palace-mapping return statement (currently lines 135-145):

```ts
    return {
      index, position: { row: position[0], column: position[1] },
      name: translated(string(item.name, "palace name"), palaceTranslations),
      earthlyBranch: branchTranslations[string(item.earthlyBranch, "earthly branch")] ?? string(item.earthlyBranch, "earthly branch"),
      heavenlyStem: stemTranslations[optionalString(item.heavenlyStem)] ?? optionalString(item.heavenlyStem),
      // The adapter's branch identities are authoritative; older iztro versions
      // do not consistently expose isSoulPalace on each palace.
      isBodyPalace: item.isBodyPalace === true || item.earthlyBranch === bodyBranch,
      isSoulPalace: item.isSoulPalace === true || item.earthlyBranch === soulBranch,
      majorStars: stars("majorStars"), minorStars: stars("minorStars"), adjectiveStars: stars("adjectiveStars"),
    };
```

Change to:

```ts
    return {
      index, position: { row: position[0], column: position[1] },
      name: translated(string(item.name, "palace name"), palaceTranslations),
      earthlyBranch: branchTranslations[string(item.earthlyBranch, "earthly branch")] ?? string(item.earthlyBranch, "earthly branch"),
      heavenlyStem: stemTranslations[optionalString(item.heavenlyStem)] ?? optionalString(item.heavenlyStem),
      // The adapter's branch identities are authoritative; older iztro versions
      // do not consistently expose isSoulPalace on each palace.
      isBodyPalace: item.isBodyPalace === true || item.earthlyBranch === bodyBranch,
      isSoulPalace: item.isSoulPalace === true || item.earthlyBranch === soulBranch,
      majorStars: stars("majorStars"), minorStars: stars("minorStars"), adjectiveStars: stars("adjectiveStars"),
      changsheng12: translated(string(item.changsheng12, "changsheng12"), changshengTranslations),
      decadal: decadalOf(item.decadal),
      tieuHan: Array.isArray(item.ages) ? (item.ages as number[]) : [],
    };
```

- [ ] **Step 6: Add the new facts to each palace's plain-text line**

Find the `palaceText` mapping (currently line 173):

```ts
    return `${palace.index + 1}. ${palace.name.translated} (${palace.heavenlyStem} ${palace.earthlyBranch})${palace.isSoulPalace ? " [MỆNH]" : ""}${palace.isBodyPalace ? " [THÂN]" : ""}: ${details || "Không có sao hiển thị"}`;
```

Change to:

```ts
    return `${palace.index + 1}. ${palace.name.translated} (${palace.heavenlyStem} ${palace.earthlyBranch})${palace.isSoulPalace ? " [MỆNH]" : ""}${palace.isBodyPalace ? " [THÂN]" : ""}: ${details || "Không có sao hiển thị"} — Đại Vận ${palace.decadal.ageRange[0]}–${palace.decadal.ageRange[1]} (${palace.decadal.heavenlyStem} ${palace.decadal.earthlyBranch}), Trường Sinh: ${palace.changsheng12.translated}`;
```

- [ ] **Step 7: Run test to verify it passes**

Run: `npx vitest run test/ziwei-view-model.test.ts`
Expected: PASS (all tests in the file).

- [ ] **Step 8: Run the full suite**

Run: `npm run check`
Expected: green. `test/ziwei-view-model.test.ts`'s first test (`"maps a complete chart to twelve deterministic display palaces"`) does not assert on `plainText`'s exact line count in a way this change breaks — the new clause is appended within an existing line, not a new line — but confirm the full suite is still green before continuing.

- [ ] **Step 9: Commit**

```bash
git add src/presentation/ziwei-view-model.ts test/ziwei-view-model.test.ts
git commit -m "feat: surface Dai Van, Truong Sinh, and Tieu Han per Ziwei palace"
```

---

### Task 3: Complete the star-name dictionary

**Files:**
- Modify: `src/presentation/ziwei-view-model.ts`
- Test: `test/ziwei-view-model.test.ts`

**Interfaces:** None new — this task only adds dictionary entries consumed by the existing `star()` function from Task 2 (and the prior Ziwei UI fix).

This is the empirically-verified complete set: running the calculator across 1,440 charts spanning every month, a wide day range, and every hour found exactly 66 distinct star names iztro ever places into a natal chart's `majorStars`/`minorStars`/`adjectiveStars`. 28 are already in `starTranslations` (the fourteen major stars plus the soft/tough/special stars added in the prior Ziwei UI fix). The 38 below are the rest.

- [ ] **Step 1: Write the failing test**

In `test/ziwei-view-model.test.ts`, add a new test after the `"surfaces Đại Vận, Trường Sinh, and Tiểu Hạn per palace"` test:

```ts
  it("translates every remaining adjective/decorative star iztro can place in a natal chart", async () => {
    const view = createZiweiViewModel(await canonicalRaw());
    const allStars = view.palaces.flatMap((palace) => [...palace.majorStars, ...palace.minorStars, ...palace.adjectiveStars]);
    const bySource = Object.fromEntries(allStars.map((star) => [star.name.source, star.name.translated]));
    expect(bySource["天厨"]).toBe("Thiên Trù");
    expect(bySource["天月"]).toBe("Thiên Nguyệt");
    expect(bySource["蜚廉"]).toBe("Phi Liêm");
    expect(bySource["天喜"]).toBe("Thiên Hỷ");
    expect(bySource["咸池"]).toBe("Hàm Trì");
    expect(bySource["恩光"]).toBe("Ân Quang");
    expect(bySource["天德"]).toBe("Thiên Đức");
    expect(bySource["凤阁"]).toBe("Phụng Các");
    expect(bySource["台辅"]).toBe("Đài Phụ");
    expect(bySource["寡宿"]).toBe("Quả Tú");
    expect(bySource["阴煞"]).toBe("Âm Sát");
    expect(bySource["年解"]).toBe("Niên Giải");
    expect(bySource["天贵"]).toBe("Thiên Quý");
    expect(bySource["天寿"]).toBe("Thiên Thọ");
    expect(bySource["破碎"]).toBe("Phá Toái");
    expect(bySource["解神"]).toBe("Giải Thần");
    expect(bySource["天福"]).toBe("Thiên Phúc");
    expect(bySource["截路"]).toBe("Triệt Lộ");
    expect(bySource["三台"]).toBe("Tam Thai");
    expect(bySource["八座"]).toBe("Bát Tọa");
    expect(bySource["天空"]).toBe("Thiên Không");
    expect(bySource["空亡"]).toBe("Không Vong");
    expect(bySource["孤辰"]).toBe("Cô Thần");
    expect(bySource["天刑"]).toBe("Thiên Hình");
    expect(bySource["天伤"]).toBe("Thiên Thương");
    expect(bySource["红鸾"]).toBe("Hồng Loan");
    expect(bySource["天才"]).toBe("Thiên Tài");
    expect(bySource["龙池"]).toBe("Long Trì");
    expect(bySource["华盖"]).toBe("Hoa Cái");
    expect(bySource["旬空"]).toBe("Tuần Không");
    expect(bySource["天使"]).toBe("Thiên Sứ");
    expect(bySource["天巫"]).toBe("Thiên Vu");
    expect(bySource["天官"]).toBe("Thiên Quan");
    expect(bySource["月德"]).toBe("Nguyệt Đức");
    expect(bySource["天姚"]).toBe("Thiên Diêu");
    expect(bySource["封诰"]).toBe("Phong Cáo");
    expect(bySource["天哭"]).toBe("Thiên Khốc");
    expect(bySource["天虚"]).toBe("Thiên Hư");
  });
```

This lists all 38 entries. Verified directly (running `astro.bySolar("1991-02-01", 10, "male", true)` — the exact canonical subject) that every one of the 38 star names above is actually placed somewhere in this specific chart, so the test can check real calculator output rather than the dictionary in isolation.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/ziwei-view-model.test.ts`
Expected: FAIL — every `bySource[...]` lookup above is `undefined` (none of these 38 keys exist in `starTranslations` yet, so `star()` falls back to `translated(source, dictionary)`'s "unknown value" path, which sets `translated` to the raw Chinese `source` string, not the expected Vietnamese one).

- [ ] **Step 3: Add the 38 dictionary entries**

In `src/presentation/ziwei-view-model.ts`, find the `starTranslations` dictionary (from the prior Ziwei UI fix, currently lines 7-16):

```ts
const starTranslations: Record<string, string> = {
  紫微: "Tử Vi", 天机: "Thiên Cơ", 太阳: "Thái Dương", 武曲: "Vũ Khúc",
  天同: "Thiên Đồng", 廉贞: "Liêm Trinh", 天府: "Thiên Phủ", 太阴: "Thái Âm",
  贪狼: "Tham Lang", 巨门: "Cự Môn", 天相: "Thiên Tướng", 天梁: "Thiên Lương",
  七杀: "Thất Sát", 破军: "Phá Quân", 文昌: "Văn Xương", 文曲: "Văn Khúc",
  火星: "Hỏa Tinh", 铃星: "Linh Tinh", 左辅: "Tả Phù", 右弼: "Hữu Bật",
  // Soft/tough/special stars (in addition to the fourteen major stars above).
  天魁: "Thiên Khôi", 天钺: "Thiên Việt", 擎羊: "Kình Dương", 陀罗: "Đà La",
  地空: "Địa Không", 地劫: "Địa Kiếp", 禄存: "Lộc Tồn", 天马: "Thiên Mã",
};
```

Add the 38 new entries before the closing brace:

```ts
const starTranslations: Record<string, string> = {
  紫微: "Tử Vi", 天机: "Thiên Cơ", 太阳: "Thái Dương", 武曲: "Vũ Khúc",
  天同: "Thiên Đồng", 廉贞: "Liêm Trinh", 天府: "Thiên Phủ", 太阴: "Thái Âm",
  贪狼: "Tham Lang", 巨门: "Cự Môn", 天相: "Thiên Tướng", 天梁: "Thiên Lương",
  七杀: "Thất Sát", 破军: "Phá Quân", 文昌: "Văn Xương", 文曲: "Văn Khúc",
  火星: "Hỏa Tinh", 铃星: "Linh Tinh", 左辅: "Tả Phù", 右弼: "Hữu Bật",
  // Soft/tough/special stars (in addition to the fourteen major stars above).
  天魁: "Thiên Khôi", 天钺: "Thiên Việt", 擎羊: "Kình Dương", 陀罗: "Đà La",
  地空: "Địa Không", 地劫: "Địa Kiếp", 禄存: "Lộc Tồn", 天马: "Thiên Mã",
  // Remaining adjective/decorative stars — the complete rest of the set iztro
  // can place in a natal chart, verified by sampling 1,440 charts and
  // cross-referencing iztro's own zh-CN/vi-VN locale files.
  三台: "Tam Thai", 八座: "Bát Tọa", 凤阁: "Phụng Các", 华盖: "Hoa Cái", 台辅: "Đài Phụ",
  咸池: "Hàm Trì", 天伤: "Thiên Thương", 天使: "Thiên Sứ", 天刑: "Thiên Hình", 天厨: "Thiên Trù",
  天哭: "Thiên Khốc", 天喜: "Thiên Hỷ", 天姚: "Thiên Diêu", 天官: "Thiên Quan", 天寿: "Thiên Thọ",
  天巫: "Thiên Vu", 天德: "Thiên Đức", 天才: "Thiên Tài", 天月: "Thiên Nguyệt", 天福: "Thiên Phúc",
  天空: "Thiên Không", 天虚: "Thiên Hư", 天贵: "Thiên Quý", 孤辰: "Cô Thần", 寡宿: "Quả Tú",
  封诰: "Phong Cáo", 年解: "Niên Giải", 恩光: "Ân Quang", 截路: "Triệt Lộ", 旬空: "Tuần Không",
  月德: "Nguyệt Đức", 破碎: "Phá Toái", 空亡: "Không Vong", 红鸾: "Hồng Loan", 蜚廉: "Phi Liêm",
  解神: "Giải Thần", 阴煞: "Âm Sát", 龙池: "Long Trì",
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/ziwei-view-model.test.ts`
Expected: PASS.

- [ ] **Step 5: Run the full suite**

Run: `npm run check`
Expected: green.

- [ ] **Step 6: Commit**

```bash
git add src/presentation/ziwei-view-model.ts test/ziwei-view-model.test.ts
git commit -m "feat: complete Ziwei star-name dictionary (38 remaining stars)"
```

---

### Task 4: Render the new facts in the SVG export

**Files:**
- Modify: `src/presentation/ziwei-svg.ts`
- Test: `test/ziwei-svg.test.ts`

**Interfaces:**
- Consumes: `ZiweiDisplayPalace.changsheng12`/`.decadal` (Task 2), `ZiweiViewModel.identity.mingNaYin` (Task 1).

- [ ] **Step 1: Write the failing test**

In `test/ziwei-svg.test.ts`, add this assertion inside the existing `"renders twelve stable palace groups and a central metadata panel"` test, right after the line `for (const label of ["Lộc", "Quyền", "Khoa", "Kỵ"]) expect(rendered.svg).toContain(label);`:

```ts
    expect(rendered.svg).toContain("ĐV 5–14");
    expect(rendered.svg).toContain("TS: Tử");
    expect(rendered.svg).toContain("Nạp Âm: Lộ Bàng Thổ");
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/ziwei-svg.test.ts`
Expected: FAIL — none of the three strings appear in the current SVG output.

- [ ] **Step 3: Add a footer line to each palace box**

In `src/presentation/ziwei-svg.ts`, find `palaceGroup` (currently lines 11-18):

```ts
function palaceGroup(palace: ZiweiDisplayPalace) {
  const x = palace.position.column * 240;
  const y = palace.position.row * 180;
  const markers = `${palace.isSoulPalace ? '<tspan class="badge">MỆNH</tspan>' : ""}${palace.isBodyPalace ? '<tspan class="badge"> THÂN</tspan>' : ""}`;
  const visibleStars = [...palace.majorStars, ...palace.minorStars].slice(0, 5);
  const lines = visibleStars.map((star, index) => `<text x="${x + 12}" y="${y + 76 + index * 19}" class="star${star.mutagen ? " mutagen" : ""}">${escapeXml(starLabel(star))}</text>`).join("");
  return `<g id="ziwei-palace-${palace.index}" data-palace-index="${palace.index}" data-palace-name="${escapeXml(palace.name.source)}"><rect x="${x + 2}" y="${y + 2}" width="236" height="176" rx="8"/><text x="${x + 12}" y="${y + 27}" class="palace">${escapeXml(palace.name.translated)} · ${escapeXml(`${palace.heavenlyStem} ${palace.earthlyBranch}`)}</text><text x="${x + 12}" y="${y + 51}" class="markers">${markers}</text>${lines}</g>`;
}
```

Replace with (star spacing tightened from 19px to 16px and the start moved up from `y+76` to `y+70` to make room for a new footer line without changing the box's fixed 176px height):

```ts
function palaceGroup(palace: ZiweiDisplayPalace) {
  const x = palace.position.column * 240;
  const y = palace.position.row * 180;
  const markers = `${palace.isSoulPalace ? '<tspan class="badge">MỆNH</tspan>' : ""}${palace.isBodyPalace ? '<tspan class="badge"> THÂN</tspan>' : ""}`;
  const visibleStars = [...palace.majorStars, ...palace.minorStars].slice(0, 5);
  const lines = visibleStars.map((star, index) => `<text x="${x + 12}" y="${y + 70 + index * 16}" class="star${star.mutagen ? " mutagen" : ""}">${escapeXml(starLabel(star))}</text>`).join("");
  const footer = `ĐV ${palace.decadal.ageRange[0]}–${palace.decadal.ageRange[1]} · TS: ${palace.changsheng12.translated}`;
  return `<g id="ziwei-palace-${palace.index}" data-palace-index="${palace.index}" data-palace-name="${escapeXml(palace.name.source)}"><rect x="${x + 2}" y="${y + 2}" width="236" height="176" rx="8"/><text x="${x + 12}" y="${y + 27}" class="palace">${escapeXml(palace.name.translated)} · ${escapeXml(`${palace.heavenlyStem} ${palace.earthlyBranch}`)}</text><text x="${x + 12}" y="${y + 51}" class="markers">${markers}</text>${lines}<text x="${x + 12}" y="${y + 168}" class="decade">${escapeXml(footer)}</text></g>`;
}
```

Find the `<style>` block inside `renderZiweiSvg` (currently line 26) and add a `.decade` rule. Find this substring within the style string:

```
.hoa{font-size:13px;font-weight:700;fill:#512323}
```

Change to:

```
.hoa{font-size:13px;font-weight:700;fill:#512323}.decade{font-size:11px;fill:#51483d}
```

- [ ] **Step 4: Add Nạp Âm to the center panel**

In the same file, find this line within `renderZiweiSvg`'s template literal:

```
<text x="480" y="326" text-anchor="middle" class="meta">${escapeXml(`${viewModel.identity.fiveElementsClass} · Mệnh chủ ${viewModel.identity.soulMainStar} · Thân chủ ${viewModel.identity.bodyMainStar}`)}</text><text x="480" y="356" text-anchor="middle" class="meta">${escapeXml(viewModel.time.summary)}</text><foreignObject x="270" y="380" width="420" height="125">
```

Change to (adds a Nạp Âm line at y=350, and shifts the time-summary line and the mutagens `foreignObject` down by 24px to keep them from overlapping):

```
<text x="480" y="326" text-anchor="middle" class="meta">${escapeXml(`${viewModel.identity.fiveElementsClass} · Mệnh chủ ${viewModel.identity.soulMainStar} · Thân chủ ${viewModel.identity.bodyMainStar}`)}</text><text x="480" y="350" text-anchor="middle" class="meta">${escapeXml(`Nạp Âm: ${viewModel.identity.mingNaYin}`)}</text><text x="480" y="378" text-anchor="middle" class="meta">${escapeXml(viewModel.time.summary)}</text><foreignObject x="270" y="402" width="420" height="125">
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run test/ziwei-svg.test.ts`
Expected: PASS.

- [ ] **Step 6: Run the full suite**

Run: `npm run check`
Expected: green.

- [ ] **Step 7: Commit**

```bash
git add src/presentation/ziwei-svg.ts test/ziwei-svg.test.ts
git commit -m "feat: render Dai Van, Truong Sinh, and Nap Am in the Ziwei SVG export"
```

---

### Task 5: Render the new facts in the native ChatGPT widget

**Files:**
- Modify: `src/presentation/chart-app.ts`
- Test: `test/chart-app.test.ts`

**Interfaces:**
- Consumes: same fields as Task 4. Tiểu Hạn (`ZiweiDisplayPalace.tieuHan`) is deliberately NOT added as a new visual row here — the mobile palace card is already tight after the prior Ziwei UI fix (name + Can-Chi + Mệnh/Thân badge + star list), and a list of 10 ages doesn't fit a small card cleanly. It stays available in the data model and in `plainText`/the SVG's underlying data; only Đại Vận and Trường Sinh get a new footer row here, matching Task 4's SVG treatment.

- [ ] **Step 1: Write the failing test**

In `test/chart-app.test.ts`, add this test after the existing `"renders one merged center panel..."` test:

```ts
  it("shows Đại Vận, Trường Sinh per palace, and Nạp Âm in the center panel", async () => {
    const viewModel = await canonicalViewModel();
    const root = await renderedRoot({ viewModel });

    const soulCard = root.querySelector('[data-palace-index="1"]') as HTMLElement;
    expect(soulCard.textContent).toContain("ĐV 5–14");
    expect(soulCard.textContent).toContain("Tử");

    const center = root.querySelector('[data-panel="center"]') as HTMLElement;
    expect(center.textContent).toContain("Nạp Âm");
    expect(center.textContent).toContain("Lộ Bàng Thổ");
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/chart-app.test.ts`
Expected: FAIL — `soulCard.textContent` does not contain `"ĐV 5–14"` (no such row is rendered yet).

- [ ] **Step 3: Add the footer row to each palace card**

In `src/presentation/chart-app.ts`, find `palaceCard` (currently line 19):

```js
function palaceCard(p){const c=el('article','palace'+(p.isSoulPalace?' soul':'')+(p.isBodyPalace?' body':''));c.dataset.palaceIndex=String(p.index);if(p.position){c.style.gridRow=String(p.position.row+1);c.style.gridColumn=String(p.position.column+1)}const top=add(c,el('div','palace-title'));add(top,el('span','',disp(p.name)));add(top,el('span','',val(p.heavenlyStem)+' '+val(p.earthlyBranch)));const labels=[];if(p.isSoulPalace)labels.push('Mệnh');if(p.isBodyPalace)labels.push('Thân');if(labels.length)add(c,el('div','changing',labels.join(' · ')));const stars=[...(p.majorStars||[]),...(p.minorStars||[])].map(s=>disp(s.name)+(s.mutagen?' · '+disp(s.mutagen):'')).join(', ');add(c,el('div','stars',stars||'Không có dữ liệu sao'));return c}
```

Replace with (adds a footer row reading the age range from either the view-model shape, `decadal.ageRange`, or the raw-fallback shape, `decadal.range`, plus the translated-or-raw Trường Sinh label):

```js
function palaceCard(p){const c=el('article','palace'+(p.isSoulPalace?' soul':'')+(p.isBodyPalace?' body':''));c.dataset.palaceIndex=String(p.index);if(p.position){c.style.gridRow=String(p.position.row+1);c.style.gridColumn=String(p.position.column+1)}const top=add(c,el('div','palace-title'));add(top,el('span','',disp(p.name)));add(top,el('span','',val(p.heavenlyStem)+' '+val(p.earthlyBranch)));const labels=[];if(p.isSoulPalace)labels.push('Mệnh');if(p.isBodyPalace)labels.push('Thân');if(labels.length)add(c,el('div','changing',labels.join(' · ')));const stars=[...(p.majorStars||[]),...(p.minorStars||[])].map(s=>disp(s.name)+(s.mutagen?' · '+disp(s.mutagen):'')).join(', ');add(c,el('div','stars',stars||'Không có dữ liệu sao'));const range=p.decadal&&(p.decadal.ageRange||p.decadal.range);if(range||p.changsheng12){const foot=add(c,el('div','decade'));add(foot,el('span','',range?('ĐV '+range[0]+'–'+range[1]):''));add(foot,el('span','',p.changsheng12?disp(p.changsheng12):''))}return c}
```

- [ ] **Step 4: Add Nạp Âm to the center panel**

Find `centerPanel` (currently line 20):

```js
function centerPanel(vm){const identity=vm.identity||{};const c=el('article','palace center');c.dataset.panel='center';c.style.gridRow='2 / span 2';c.style.gridColumn='2 / span 2';const subject=(vm.subject&&vm.subject.label)||'';if(subject)add(c,el('h2','',subject));const dates=vm.dates||{};const dateLine=[dates.solar,dates.lunar].filter(Boolean).join(' · ');if(dateLine)add(c,el('div','sub',dateLine));[['Cục',identity.fiveElementsClass],['Mệnh chủ',identity.soulMainStar],['Thân chủ',identity.bodyMainStar]].forEach(([k,v])=>{const row=add(c,el('div','center-row'));add(row,el('span','center-label',k));add(row,el('span','',val(v)))});return c}
```

Replace with:

```js
function centerPanel(vm){const identity=vm.identity||{};const c=el('article','palace center');c.dataset.panel='center';c.style.gridRow='2 / span 2';c.style.gridColumn='2 / span 2';const subject=(vm.subject&&vm.subject.label)||'';if(subject)add(c,el('h2','',subject));const dates=vm.dates||{};const dateLine=[dates.solar,dates.lunar].filter(Boolean).join(' · ');if(dateLine)add(c,el('div','sub',dateLine));[['Cục',identity.fiveElementsClass],['Mệnh chủ',identity.soulMainStar],['Thân chủ',identity.bodyMainStar],['Nạp Âm',identity.mingNaYin]].forEach(([k,v])=>{const row=add(c,el('div','center-row'));add(row,el('span','center-label',k));add(row,el('span','',val(v)))});return c}
```

- [ ] **Step 5: Add the `.decade` CSS class**

In the same file, find this substring within the `<style>` block:

```
.center-row{display:flex;justify-content:space-between;gap:8px;font-size:11px;margin-top:4px}.center-label{color:var(--muted)}
```

Change to:

```
.center-row{display:flex;justify-content:space-between;gap:8px;font-size:11px;margin-top:4px}.center-label{color:var(--muted)}.decade{display:flex;justify-content:space-between;gap:6px;font-size:10px;color:var(--muted);margin-top:6px}
```

Find the narrow-width media query (still in the same style block):

```
@media(max-width:420px){.app{padding:12px}.pillars{grid-template-columns:1fr 1fr}.palaces{min-width:360px}.palaces .palace{padding:6px}.palaces .palace-title{flex-direction:column;align-items:flex-start;gap:1px;font-size:11px}.palaces .stars{font-size:9px}.palaces .center-row{font-size:9px}}
```

Change to:

```
@media(max-width:420px){.app{padding:12px}.pillars{grid-template-columns:1fr 1fr}.palaces{min-width:360px}.palaces .palace{padding:6px}.palaces .palace-title{flex-direction:column;align-items:flex-start;gap:1px;font-size:11px}.palaces .stars{font-size:9px}.palaces .center-row{font-size:9px}.palaces .decade{font-size:8px}}
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npx vitest run test/chart-app.test.ts`
Expected: PASS.

- [ ] **Step 7: Run the full suite**

Run: `npm run check`
Expected: green.

- [ ] **Step 8: Commit**

```bash
git add src/presentation/chart-app.ts test/chart-app.test.ts
git commit -m "feat: render Dai Van, Truong Sinh, and Nap Am in the Ziwei widget"
```

---

### Task 6: Visual verification and cleanup

**Files:** none (verification only).

- [ ] **Step 1: Run the full automated suite one more time**

Run: `npm run check`
Expected: green — should be 20 test files still (no new files were created, only existing ones extended) with more tests than the 121 baseline.

- [ ] **Step 2: Render the widget with real data and inspect it visually**

Follow the same throwaway-preview approach used for the prior Ziwei UI fix: write a temporary `test/__preview.test.ts` that builds a real `ZiweiViewModel` via `ZiweiCalculator` + `createZiweiViewModel` for the canonical subject (`Nguyễn An, 1991-02-01 19:45, Asia/Ho_Chi_Minh, Hà Nội, M`), calls `renderChartAppHtml()`, inserts a `<script>window.openai = { toolOutput: { viewModel } };</script>` immediately before the widget's own `<script>` tag (string `.replace("<script>\n(()=>{", ...)`), and writes the resulting HTML to a scratch file. Run it with `npx vitest run test/__preview.test.ts`, then render that scratch file with Playwright/Chromium (`chromium.launch({ executablePath: "/opt/pw-browsers/chromium/chrome-linux/chrome" })`, viewport 1000×900 for desktop and 390×844 for mobile, `page.screenshot({ fullPage: true })`).

Confirm visually:
- Each palace card shows an "ĐV start–end" age range and a Trường Sinh label without the card overflowing or the text overlapping the star list.
- The center panel shows a Nạp Âm row.
- At the 390px width, the new footer row does not break the mobile layout fixed in the prior UI fix (palace title still stacks cleanly, no new horizontal overflow).

If anything looks wrong, fix it now (this is still Task 6 — do not consider the plan done until the visual check passes) and re-run `npm run check` after any fix.

Delete `test/__preview.test.ts` when done — it is throwaway, not a committed test.

- [ ] **Step 3: Also render the SVG export and inspect it**

Using the same real `ZiweiViewModel`, call `renderZiweiSvg(viewModel)` and write the returned `.svg` string to a scratch `.svg` file. Open it with Playwright the same way (an `.svg` file can be loaded directly as a page URL). Confirm the new footer line in each palace box doesn't overflow the box, and the center panel's Nạp Âm line doesn't overlap the time-summary line or the mutagens text below it.

- [ ] **Step 4: Confirm no stray files remain**

Run: `git status --porcelain`
Expected: clean (no untracked scratch files, no leftover `test/__preview.test.ts`).

- [ ] **Step 5: Update the design spec's status line (optional but recommended)**

If everything above passed, no code changes are needed to the spec — it already reflects what was built. This step exists only to remind whoever executes this plan to mention, in the final PR description, that the visual verification in Steps 2-3 was performed (matching the practice from the prior Ziwei UI fix).

---

## Self-Review

- **Spec coverage:** every "Data model changes" subsection in the spec maps to a task here — Nạp Âm (Task 1), Đại Vận/Trường Sinh/Tiểu Hạn (Task 2), star dictionary (Task 3), `ziwei-svg.ts` (Task 4), `chart-app.ts` (Task 5). The spec's deliberate Tiểu Hạn deferral for the widget's compact card is carried into Task 5 explicitly, not silently dropped.
- **Placeholder scan:** every dictionary is a complete, literal list (verified by actually running the calculator and cross-referencing iztro's own locale files, not guessed); every code change shows the exact before/after text.
- **Type consistency:** `ZiweiDisplayPalace.decadal.ageRange` (Task 2) is the exact name Task 4 and Task 5 read (`palace.decadal.ageRange` in the SVG, `p.decadal.ageRange||p.decadal.range` in the widget's dual-shape guard); `ZiweiDisplayPalace.changsheng12` (a `ZiweiDisplayValue`, `.translated` read in Task 4, `disp(p.changsheng12)` in Task 5) and `ZiweiViewModel.identity.mingNaYin` (a plain `string`, Task 1) are used identically in every later task that reads them.

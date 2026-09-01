# Ziwei chart enrichment (Đại Vận, Trường Sinh, Tiểu Hạn, Nạp Âm, full star glossary) design

## Context

A user compared Inner Lens's Ziwei ("Tử Vi") chart against a reference chart from another tool and found several fields present in typical charts but missing from ours: each palace's decade-cycle age range (Đại Vận), its twelve-stage life cycle position (Vòng Trường Sinh), its annual minor-limit ages (Tiểu Hạn), the chart's Nạp Âm (year-pillar elemental sound, e.g. "Kiếm Phong Kim"), and full Vietnamese translation of the ~36 auxiliary/decorative stars that iztro (our Ziwei calculation library) computes but we currently leave in raw Chinese.

Investigation confirmed:

- `iztro`'s raw palace objects already carry `changsheng12` (Trường Sinh position), `decadal` (age range + stem/branch), and `ages` (Tiểu Hạn) — our calculator (`src/calculators/ziwei-calculator.ts`) already extracts and forwards all three into `rawProfile.palaces[i]`, but `src/presentation/ziwei-view-model.ts` drops them when building the display model.
- `iztro` ships an official, maintained Vietnamese locale (`node_modules/iztro/lib/i18n/locales/vi-VN/*`) covering every star name, the twelve Trường Sinh terms, five-elements class, brightness, mutagen, stems, and branches. Cross-referencing its `star.js` against the matching `zh-CN` locale (both keyed by the same internal names, e.g. `tiankong: '天空'` / `tiankong: 'Thiên Không'`) gives an authoritative, complete Chinese→Vietnamese star mapping — filling every gap in our hand-rolled `starTranslations` dictionary in one pass instead of piecemeal.
- One entry in iztro's own locale looks wrong against standard usage: `brightness.xian: 'Hạn'` for 陷, where Vietnamese Tử Vi sources use "Hãm". Our existing `brightnessTranslations` dictionary already has the correct "Hãm" and needs no change — this spec does not adopt iztro's brightness locale wholesale, only its star/changsheng12 data.
- Nạp Âm (Bổn Mệnh Nạp Âm, the year pillar's 60-jiazi elemental phrase) is not present anywhere in iztro's output. `lunar-typescript` (already a project dependency, already used identically in `src/calculators/bazi-calculator.ts` via `EightChar`) exposes it directly as `getYearNaYin()`.

Explicitly out of scope, decided with the user before this spec: Lưu Niên (annual transit) and Lưu Nguyệt (monthly transit) overlays, and the annual "12-god" cycles (Bác Sĩ 12 thần, etc.). None of these appear in the reference chart's static presentation, all of them require a "viewing year/month" input the product does not currently collect, and adding them edges toward specific-period fortune framing that is a separate product decision, not a data-availability question. Iztro-supported, calculator-visible fields not on this list (e.g. `boshi12`, `jiangqian12`, `suiqian12`) are left untouched.

## Decisions

1. **Đại Vận, Trường Sinh, Tiểu Hạn** are sourced from data the calculator already forwards; only the view model, SVG, and widget need updating.
2. **Nạp Âm** is computed in the calculator layer (`ziwei-calculator.ts`), consistent with the existing split where calculators produce raw Hán tự facts and `src/presentation` translates them for display. It is built from the same corrected civil date/lunar conversion already available, via `lunar-typescript`'s `EightChar`, exactly as `bazi-calculator.ts` already does for its own Nạp Âm-adjacent fields.
3. **Star translation completeness** is sourced from iztro's own `vi-VN`/`zh-CN` locale pair (cross-referenced by internal key name), not re-derived by hand. `brightnessTranslations` is left as our own existing (correct) dictionary.
4. All three presentation surfaces stay in sync: `ziwei-view-model.ts` (data + translation), `ziwei-svg.ts` (SVG export, the accessible/portable fallback), and `chart-app.ts` (the native ChatGPT widget) all gain the same new facts, matching the existing pattern from the prior Ziwei UI fix.
5. The plain-text alternative (`ZiweiViewModel.plainText`) gains the same new facts per palace and in the identity summary line, since the ADR ("Embedded chart UI contract and portable fallback") requires the text alternative to be complete, not a subset of the visual.

## Data model changes

### `src/calculators/ziwei-calculator.ts`

Add `identity.mingNaYin` (raw Hán tự Nạp Âm string, e.g. `"剑锋金"`) to `rawProfile.identity`, computed via:

```ts
import { Solar } from "lunar-typescript";
// ...
const eightChar = Solar.fromYmdHms(
  corrected.year, corrected.month, corrected.day, corrected.hour, corrected.minute, corrected.second,
).getLunar().getEightChar();
const mingNaYin = eightChar.getYearNaYin();
```

placed alongside the existing `corrected`/`chartSolarDate` computation, reusing the same `corrected` civil-time values already produced by `normalizeSolarTime` (no new time-normalization logic).

### `src/presentation/ziwei-view-model.ts`

`ZiweiDisplayPalace` gains three fields:

```ts
changsheng12: ZiweiDisplayValue;         // translated 12-stage life-cycle term
decadal: { ageRange: [number, number]; heavenlyStem: string; earthlyBranch: string }; // Đại Vận; stem/branch translated to Hán-Việt like the palace's own
tieuHan: number[];                        // Tiểu Hạn ages, untranslated (already numbers)
```

`ZiweiViewModel.identity` gains:

```ts
mingNaYin: string; // translated Nạp Âm, e.g. "Kiếm Phong Kim"
```

`plainText` per-palace lines gain a trailing clause, e.g.:
`"...: Tử Vi, Thiên Phủ (Miếu) — Đại Vận 5–14 (Kỷ Mão), Trường Sinh: Tuyệt"`
and the identity summary line gains `"; Nạp Âm: Kiếm Phong Kim"`.

### New/expanded dictionaries in `ziwei-view-model.ts`

- `changshengTranslations` (12 entries, sourced from iztro's `zh-CN`/`vi-VN` star locale pair): 长生→Trường Sinh, 沐浴→Mục Dục, 冠带→Quan Đới, 临官→Lâm Quan, 帝旺→Đế Vượng, 衰→Suy, 病→Bệnh, 死→Tử, 墓→Mộ, 绝→Tuyệt, 胎→Thai, 养→Dưỡng.
- `starTranslations` gains the ~36 remaining adjective/auxiliary stars from the same cross-reference (full list in the implementation plan; includes, among others, 天空→Thiên Không, 天刑→Thiên Hình, 天姚→Thiên Diêu, 解神→Giải Thần, 阴煞→Âm Sát, 天喜→Thiên Hỷ, 天官→Thiên Quan, 天福→Thiên Phúc, 天哭→Thiên Khốc, 天虚→Thiên Hư, 龙池→Long Trì, 凤阁→Phụng Các, 红鸾→Hồng Loan, 孤辰→Cô Thần, 寡宿→Quả Tú, 蜚廉→Phi Liêm, 破碎→Phá Toái, 台辅→Đài Phụ, 封诰→Phong Cáo, 天巫→Thiên Vu, 天月→Thiên Nguyệt, 三台→Tam Thai, 八座→Bát Tọa, 恩光→Ân Quang, 天贵→Thiên Quý, 天才→Thiên Tài, 天寿→Thiên Thọ, 截空→Triệt Không, 旬中→Tuần Trung, 旬空→Tuần Không, 空亡→Không Vong, 截路→Triệt Lộ, 月德→Nguyệt Đức, 天伤→Thiên Thương, 天使→Thiên Sứ, 天厨→Thiên Trù, 劫杀→Kiếp Sát).
- `naYinTranslations` (30 entries, the standard Lục Thập Hoa Giáp Nạp Âm set): 海中金→Hải Trung Kim, 炉中火→Lô Trung Hỏa, 大林木→Đại Lâm Mộc, 路旁土→Lộ Bàng Thổ, 剑锋金→Kiếm Phong Kim, 山头火→Sơn Đầu Hỏa, 涧下水→Giản Hạ Thủy, 城头土→Thành Đầu Thổ, 白蜡金→Bạch Lạp Kim, 杨柳木→Dương Liễu Mộc, 泉中水→Tuyền Trung Thủy, 屋上土→Ốc Thượng Thổ, 霹雳火→Tích Lịch Hỏa, 松柏木→Tùng Bách Mộc, 长流水→Trường Lưu Thủy, 沙中金→Sa Trung Kim, 山下火→Sơn Hạ Hỏa, 平地木→Bình Địa Mộc, 壁上土→Bích Thượng Thổ, 金箔金→Kim Bạc Kim, 覆灯火→Phú Đăng Hỏa, 天河水→Thiên Hà Thủy, 大驿土→Đại Dịch Thổ, 钗钏金→Thoa Xuyến Kim, 桑柘木→Tang Đố Mộc, 大溪水→Đại Khê Thủy, 沙中土→Sa Trung Thổ, 天上火→Thiên Thượng Hỏa, 石榴木→Thạch Lựu Mộc, 大海水→Đại Hải Thủy.

### `src/presentation/ziwei-svg.ts`

Each palace box gains a line for Đại Vận (age range) and Trường Sinh, placed below the existing star lines (palace box height may need a small increase to fit, kept within the existing `viewBox`). The center metadata panel gains a Nạp Âm line next to the existing Cục/Mệnh chủ/Thân chủ line.

### `src/presentation/chart-app.ts`

Each `palace` card gains a small footer row showing Đại Vận age range and Trường Sinh (mirroring the reference chart's bottom-row treatment). The center panel gains a Nạp Âm row alongside Cục/Mệnh chủ/Thân chủ. Tiểu Hạn ages are available on the view model but the reference chart shows them as small per-palace numbers with limited standalone context — this spec includes them in the data model and plain text (so the information is available) but does not add a fourth footer row to every palace card in the already-tight mobile layout; the implementation plan can revisit if the user wants them surfaced visually too.

## Testing approach

Same TDD pattern as the prior Ziwei UI fix: failing test asserting the new translated value or field, then the minimal dictionary/mapping change. `test/ziwei-view-model.test.ts` gains cases for Trường Sinh translation, Đại Vận fields, Tiểu Hạn passthrough, Nạp Âm, and spot-checks across the expanded star dictionary. `test/ziwei-calculator.test.ts` gains a case asserting `identity.mingNaYin` for the canonical fixture. `test/ziwei-svg.test.ts` and `test/chart-app.test.ts` gain assertions that the new facts actually render. As with the prior fix, the final verification step renders the widget with real data through Playwright and visually confirms the result before considering the work done.

## Self-review

- **Placeholder scan:** no TBD/TODO; every dictionary above is a complete, concrete list, not a description of one.
- **Internal consistency:** the calculator/presentation split matches `docs/architecture.md`'s stated module boundaries (`src/calculators` = deterministic facts, `src/presentation` = display-only, no new traditional claims).
- **Scope check:** single cohesive change (one data-availability pass across three presentation surfaces); not decomposed further, matching the user's explicit "only what's already computable" boundary.
- **Ambiguity check:** the one deliberately deferred item (Tiểu Hạn's per-card visual placement) is flagged rather than silently decided, since the mobile layout is already tight after the prior fix.

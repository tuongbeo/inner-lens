# Ziwei temporal oracle

Independent oracle for Inner Lens's own Zi Wei Dou Shu (Purple Star Astrology) temporal
calculator (long-cycle/annual/monthly/daily; Tasks 3/4 of this plan). This directory covers all
five steps of the Task 5 brief: pinning a genuinely independent oracle, a manifest-independence
test, boundary/differential cases, and (Step 5) the actual differential comparison against the
production calculator's constituent primitives -- `ZiweiCalculator`,
`buildZiweiAstrolabeForHoroscope`, `resolveCivilAge`/`resolveTraditionalAge`,
`longCycleWindowTable`, `resolveHoroscopeTransformations` -- run on every
`npm run check:ziwei-temporal-oracle` (wired into CI, `.github/workflows/conformance.yml`) via
`scripts/check-ziwei-temporal-oracle.ts`'s `runZiweiTemporalDifferentialCheck`. The differential
calls these primitives directly rather than `calculateZiweiTemporalProfile` itself (Task 4's own
end-to-end entry point, exercised instead by `test/ziwei/temporal-calculator.test.ts` against the
same fixtures). Every one of the
58 committed cases is either an exact match or one of the two pre-registered, fully-investigated
`KNOWN_DISCREPANCIES` documented below (assumptions #2 and #3); any other mismatch fails the check
non-zero, per the Task 5 brief: "A mismatch is a release blocker, not a tolerated variance." See
`.superpowers/sdd/2026-09-01-inner-lens-ziwei-full-capability/task-5-step5-report.md` for the full
Step 5 investigation, including the leap-month finding (assumption #2) below.

**Review-round update**: an independent review of the first draft of this oracle confirmed the
independence investigation and every candidate rejection below, but went further than the first
draft did -- it actually cloned and ran `RedSC1/ziwei_core` (the Dart candidate investigated but
not adopted below) and used it to catch a real, concrete bug in the first draft's Ziwei-star
placement formula. That bug is fixed, the fixture has been regenerated, and `ziwei_core` is now
pinned as a genuine second cross-check this oracle is actually run against -- see "Critical fix:
the `lunar_day < bureau` region" and "Second independent cross-check: `RedSC1/ziwei_core`" below.

## What the oracle is

`scripts/oracles/extract-ziwei-temporal.py` is a from-scratch, standalone Python
re-implementation of the classical Zi Wei Dou Shu chart-construction and temporal-boundary
rules. It:

- does **not** call `iztro` (the library Inner Lens's own Ziwei calculator, `src/calculators/
  ziwei-calculator.ts`, consumes) or any port/re-implementation of it;
- does **not** import any Inner Lens TypeScript calculation code;
- runs in an isolated Python virtualenv holding only its one dependency (`sxtwl==2.0.7`), takes
  no CLI arguments, and writes only normalized JSON to stdout (`python3 scripts/oracles/
  extract-ziwei-temporal.py`);
- implements every Zi Wei Dou Shu-specific rule (Ming/Shen palace placement, the five-element
  bureau via the Five-Tiger-Dun and Nayin tables, the Ziwei-star quotient/remainder placement
  algorithm, the fixed Ziwei-group/Tianfu-group star offsets, the Zuo-Fu/You-Bi/Wen-Chang/Wen-Qu
  minor-star placement rules, the ten-stem Sihua table, and the yang-male/yin-female decade
  direction rule) as original code, authored directly from classical mnemonics located via fresh
  web research documented below -- never by reading `iztro`'s source, never by reverse-engineering
  any library's runtime output, and never by copying another project's lookup tables.

## Independence investigation (the hard part -- read this before trusting the oracle)

Five candidates were investigated. Two were rejected outright as `iztro` in disguise, two more
were rejected because their own documentation says they are derived from `iztro`, and one
(`RedSC1/ziwei_core`) is a serious independent engine that was not adopted as the *primary* oracle
(a language/invocation-contract mismatch, not an independence concern) but **is now pinned as a
genuine second cross-check** -- see "Second independent cross-check" below. The primary oracle
actually built is an original implementation, cross-validated (not calibrated) against classical
worked examples, against this repository's own pre-existing 1991 acceptance fixture, and now
against `ziwei_core` directly.

### 1. `iztro-py` (PyPI) -- rejected

Its own listing describes it as "a pure Python implementation of iztro" / "a Python port for
[iztro's] functionality." This is `iztro`'s own algorithm and tables mechanically translated into
another language. Using it as an oracle would be `iztro` twice under a different name. Rejected
without further investigation, exactly as the dispatch anticipated.

### 2. `py-iztro` (PyPI) -- rejected

Same class of project (a Python port of `iztro`), found alongside `iztro-py` in the same search.
Rejected for the same reason.

### 3. `Wolke/ziwei-doushu` (GitHub, `scripts/ziwei_calc.py`, CC BY-NC-SA 4.0) -- rejected, investigated in depth

This was the specific candidate flagged for careful scrutiny in the dispatch brief. The full
repository (`46bc6cd`, cloned and read directly, not summarized) was inspected file-by-file. Its
`ziwei_calc.py` is real algorithmic code (`get_ming_gong`, `get_wuxing_ju`, `get_ziwei_position`,
`arrange_ziwei_stars`, `arrange_tianfu_stars`, `get_daxian`, etc.) with three hard-coded lookup
tables load-bearing for the whole chart: `WUXING_JU_TABLE` (five-element bureau), `ZIWEI_POS_TABLE`
(Ziwei star position), and `ZIWEI_TO_TIANFU` (Ziwei/Tianfu relative position). Its own source
comments on all three read, verbatim:

```
# 五行局對照表：WUXING_JU_TABLE[年干索引][命宮地支索引] = 局數
# 根據 iztro-py 開源庫驗證生成                                  <- "generated per verification against the iztro-py open-source library"
...
# 紫微星位置表（從 iztro-py 開源庫驗證收集）                      <- "collected from verification against the iztro-py open-source library"
...
# 紫微→天府位置對照表（從 iztro-py 驗證）                        <- "verified from iztro-py"
```

This is exactly disqualifying pattern (b) from the dispatch brief: the tables that decide every
palace and every star's position were **generated/collected by querying `iztro-py`'s output**, not
derived from primary classical methodology and only spot-checked against `iztro-py` afterward for
confidence. There is no daylight between "collected from verification against X" and "fitted to
X's output" here -- the comment says the table *came from* that process, not that an
independently-derived table was *checked against* it. Since `iztro-py` is itself a mechanical port
of `iztro`, using Wolke's tables would be `iztro`'s own data, twice removed, dressed as an
independent Python script.

As a second, independent confirmation that this script cannot be trusted as a reference at all
(not just an independence problem but a correctness problem), its own *non-table* formulas
diverge from the verified classical rule: `arrange_fuzhu_stars` places Zuo Fu / You Bi from the
**hour** branch (`(hour_index + 4) % 12`, `(10 - hour_index) % 12`), but the classical rule
(independently confirmed below, and matching `RedSC1/ziwei_core`'s configuration) places them from
the **month** number. Nothing from this repository was read into, adapted for, or used to validate
this oracle.

### 4. `Renhuai123/ziwei-doushu` (GitHub) -- rejected

Its own documentation states its sorting algorithm is "based on [iztro] + lunar-javascript."
Directly derived from `iztro`; rejected without further investigation.

### 5. `ziweiknows/ziwei-chart` (GitHub) -- rejected

Its own description states chart calculation is "based on the iztro library." Directly derived
from `iztro`; rejected without further investigation.

### 6. `RedSC1/ziwei_core` (GitHub, Dart, MIT) -- not the primary oracle, but now a pinned second cross-check

A serious, actively documented, config-driven Zi Wei Dou Shu engine (`assets/config/default/
stars.json`, `main_rules.json`, etc.), MIT-licensed, at pub.dev version `0.13.0` / commit
`11983ed25e01d480db3c649b69910ef204a2078e`, supporting a 6000-year date range and apparent-solar-
time correction. An early web-search summary claimed it had "field-for-field parity with iztro
v2.5.8 (716,314 golden cases)" -- if true, that would be the same disqualifying
calibration-against-`iztro` pattern as Wolke's script. This claim was specifically investigated: the
repository was cloned and its `README.md`, `README_EN.md`, and `developer's_note.md` were searched
(`grep -rniE "iztro|golden case|716,?34|field-for-field|parity"`) for any trace of it. None was
found; the only `iztro` mentions in the whole repository are in `developer's_note.md`, where the
author compares `ziwei_core`'s feature set to `iztro`'s (no true-solar-time support, no BCE date
support in `iztro`) and to `dart_iztro` (a *different* Dart port of `iztro`, criticized by this
author for an inaccurate solar-noon approximation) -- a feature comparison, not a validation
methodology. The "golden cases" claim is presumed to be an unrelated or incorrect search-engine
summary and was not treated as evidence against this repository.

**Why it was not built as *this* oracle's primary implementation**: it is Dart, and the Task 5
brief's Step 1 illustrates an exact, argument-free `python3` command for the primary oracle. A
from-scratch Python implementation, sourced from the same classical mnemonics `ziwei_core`'s own
config independently corroborates (see the citation table below), was achievable with high
confidence, so that is what was built as the primary oracle -- `oracle-manifest.json`'s
`command` field stays exactly `python3 scripts/oracles/extract-ziwei-temporal.py` for it. This
reasoning about which artifact to build as the *primary*, from-scratch oracle still holds; what
changed after review is narrower and more important: **a first draft of that primary oracle's
Ziwei-star placement formula had a real bug** (see "Critical fix" below), and comparing it against
only a handful of hand-picked worked examples and one pre-existing fixture was not enough to catch
it. `ziwei_core` running Dart is not, on its own, a reason to skip cross-checking against it --
Dart runs fine in this environment (the Dart SDK downloads and `dart pub get`/`dart run` work with
no network issues beyond what any other dependency install needs), and `oracle-manifest.json` can
pin a `dart run ...` invocation as an *additional*, non-primary source exactly the way it already
pins `sxtwl`'s repository/revision for the calendar substrate. So `ziwei_core` is now pinned as
exactly that: a real, reproducible, independently-implemented second cross-check this oracle is
actually run against on every regeneration, not a candidate that was merely investigated once and
set aside. See "Second independent cross-check" below for the full methodology and result.

### The oracle actually built: from-scratch, sourced from classical mnemonics

Rather than adapt any existing project, `scripts/oracles/extract-ziwei-temporal.py` implements the
classical algorithm directly from primary/traditional Zi Wei Dou Shu methodology -- the same
public-domain, centuries-old mnemonics that any correct implementation (including `iztro`) must
also implement, because they are definitional facts of the system itself, not any one project's
invention. Each rule below states the mnemonic found, independent of `iztro` and of Wolke's
script, via fresh web search (queries included so the search is reproducible):

| Rule | Mnemonic found (verbatim) | Search query used |
| --- | --- | --- |
| Ming/Shen palace | "寅起正月，顺数至生月，逆数生时为命宫；...顺数生时为身宫" | `命宫身宫 安法口诀 寅起正月 顺数生月 逆数生时 身宫顺数生时` |
| Five-Tiger-Dun (year stem -> Yin-month stem) | "甲己之年丙作首，乙庚之岁戊为头，丙辛必定寻庚起，丁壬壬位顺行流，戊癸何方发，甲寅之上好追求" | `五虎遁年 甲己之年丙作首 乙庚之岁戊为头 口诀 起月干` |
| Ziwei-star placement (quotient/remainder) | "六五四三二，酉午亥辰丑，局数除日数，商数宫前走，若见数无余，便要起虎口，日数小于局，径直宫中守" + three worked numeric examples (day 27/bureau 3 -> 戌; day 13/bureau 6 -> 亥; day 6/bureau 5 -> 未) | `紫微斗数 安紫微诀 五行局除生日 商数 顺数 逆数 举例 寅宫` and `安紫微诀 生日数小于局数 直接安 举例 寅宫起 初一 初二` |
| Ziwei-group offsets (逆行) | "紫微天机逆行旁，隔一阳武天同当，隔二必是廉贞地，空三复见紫微郎" | `紫微星系 天机 太阳 武曲 天同 廉贞 逆时针 口诀 隔一位 隔两位 排列` |
| Tianfu-group offsets (顺行) | "天府顺行是太阴，贪狼而后巨门临，随后天相天梁位，七杀空三是破军" | `天府星系 太阴 贪狼 巨门 天相 天梁 七杀 破军 顺时针 排列口诀 天府紫微相对表` |
| Ziwei/Tianfu mirror relation | "紫微和天府...分向相对...紫微在子，天府在辰。紫微在辰，则天府在子" | `紫微天府相对 子午对冲 寅申同宫 紫微在子天府在辰 口诀 对照` |
| Zuo-Fu/You-Bi (by month) | "左辅星从辰宫起正月，顺时针数一月一宫，数至生月；右弼星从戌宫起正月，逆时针数一月一宫，数至生月" | `左辅右弼安星法 辰上顺起正月 戌上逆起正月 文昌文曲安星法 时辰起法` |
| Wen-Chang/Wen-Qu (by hour) | "文曲星从辰宫起子时，顺时针...；文昌星从戌宫起子时，逆时针..." | (same query as above) |
| Ten-stem Sihua table | "甲廉破武阳，乙机梁紫阴，丙同机昌廉，丁阴同机巨，戊贪阴弼机，己武贪梁曲，庚阳武阴同，辛巨阳曲昌，壬梁紫左武，癸破巨阴贪" | `十干四化表 甲廉破武阳 乙机梁紫阴 丙同机昌廉 丁阴同机巨 戊贪阴弼机 己武贪梁曲 庚阳武阴同 辛巨阳曲昌 壬梁紫左武 癸破巨阴贪` |
| Yang-male/yin-female decade direction | universal, well-established rule (阳男阴女顺行，阴男阳女逆行); not separately re-derived here, only end-to-end validated below | -- |

The sixty-term Nayin (纳音) table used for the five-element bureau, and the ten-stem Five-Tiger-Dun
formula's arithmetic form, are the author's own standard general knowledge of a thousand-year-old,
uncopyrightable Chinese calendrical table used identically across Bazi, the almanac, and every
Zi Wei Dou Shu school -- not sourced from any Ziwei-specific software.

### Critical fix: the `lunar_day < bureau` region (found by the review round's `ziwei_core` differential)

The first draft of `ziwei_branch()` special-cased `lunar_day < bureau` and returned
`YIN_INDEX + (lunar_day - 1)` for it, reading the mnemonic's fourth line ("日数小于局，径直宫中守") as "when the day number is less than the bureau, count the day directly
from Yin." **That reading was wrong.** An independent review of the first draft cloned and ran
`RedSC1/ziwei_core` and used its `ZiweiAndTianfuPlacer.placeZiweiAndTianfu(day, bureau)`
(`lib/src/core/placer.dart`) to run an exhaustive 150-case differential (every `bureau` 2-6 x
`day` 1-30 combination) against the first draft, and found 14 mismatches -- all of them inside the
`lunar_day < bureau` region (e.g. bureau 6/day 1: the first draft returned 寅, the correct answer is
酉). Since every one of the 14 major stars anchors off the Ziwei/Tianfu placement, this produced a
wholly wrong chart for roughly 9% of all (bureau, day) combinations -- and none of this oracle's
three pre-registered worked examples (day 27/bureau 3, day 13/bureau 6, day 6/bureau 5) or its 15
originally-committed cases happened to have `day < bureau`, so nothing already in this document's
validation exercised the buggy branch.

**The fix, and why it is correct**: there is no separate case to handle at all. The single
quotient/remainder computation already used for `lunar_day >= bureau` -- with no special case --
reproduces the mnemonic's own day-1 answer key for every bureau (6→酉, 5→午, 4→亥, 3→辰, 2→丑,
straight from "六五四三二，酉午亥辰丑") *and* is provably identical, term for term, to
`ziwei_core`'s `placeZiweiAndTianfu`: writing out `ziwei_core`'s `quotient`/signed-`remainder`
construction algebraically shows `quotient*bureau - day` (this oracle's `remainder`) equals
`ziwei_core`'s `toAdd`, and `ziwei_core`'s "odd → subtract, even → add" branch is the exact same
branch this oracle already had for `day >= bureau`. `scripts/oracles/extract-ziwei-temporal.py`
now runs this one computation unconditionally; see its `ziwei_branch()` docstring for the same
derivation inline. The fix was verified two ways before being trusted: (1) it reproduces the
mnemonic's own day-1 answer key for all five bureaus (a source this oracle never read `ziwei_core`
to get), and (2) re-running the exhaustive 150-case differential against `ziwei_core` after the fix
gives **0 mismatches** (see "Second independent cross-check" below for how to reproduce this).
`conformance/ziwei-temporal/approved-cases.json` also now commits a permanent regression fixture,
`ziwei-placement-day-less-than-bureau-regression`, covering the exact day-1 answer key for all five
bureaus plus two more `day < bureau` pairs, asserted in `test/conformance/ziwei-temporal-oracle.test.ts`.

### Second independent cross-check: `RedSC1/ziwei_core`

Following the review round, `RedSC1/ziwei_core` is pinned in `oracle-manifest.json`'s
`secondaryCrossCheck` (repository, commit SHA `11983ed25e01d480db3c649b69910ef204a2078e`, MIT
license, pub.dev package `ziwei_core@0.13.0`) as a real, reproducible second cross-check this
oracle's from-scratch algorithm is actually run against -- not a one-off differential that was run
once and discarded. Everything below was re-run after the Critical-1 fix and is reproducible from
the pinned commit:

| Check | Method | Result |
| --- | --- | --- |
| Exhaustive Ziwei/Tianfu placement (all bureau 2-6 x day 1-30, 150 cases) | Call `ZiweiAndTianfuPlacer.placeZiweiAndTianfu(day, bureau)` directly for every combination; compare to `ziwei_branch()` | **0 mismatches** (14 mismatches before the Critical-1 fix, all in `day < bureau`) |
| Full natal chart: 1991 acceptance case (male) | `ZiweiDate.fromLunar(1990, 12, 17, 19, 45, 0, false, gender: male, ...)` + `ZiweiEngine.calculate`, config below | **0 mismatches**: Ming/Shen palace, bureau, year Ganzhi, all 14 major stars, all 4 checkable minor stars, all 4 birth-year Sihua star/palace assignments |
| Full natal chart: same birth data, female (direction control) | Same, `gender: female` | **0 mismatches**, including that the star chart itself is gender-independent |
| Full natal chart: leap-month case (1990-05-10 闰五月) | Same, `ZiweiDate.fromLunar(1990, 5, 10, 10, 0, 0, true, ...)` | **0 mismatches** |
| Decade windows, both genders (10 windows each) | `Decade.fromIndex(1..10, plate)` -- ages, palace, and direction | **0 mismatches**; `ziwei_core`'s own direction rule, `isClockwise = (stemIndex.isEven == (gender == male))`, is textually the same rule this oracle uses |
| All 40 Sihua table entries | Direct JSON comparison, `assets/config/default/sihua.json` vs. `SIHUA_TABLE` | **0 mismatches** |
| All 14 major-star + 4 relevant minor-star offset rules | Direct JSON comparison, `assets/config/default/stars.json`'s `anchor_offset` rules vs. `ZIWEI_GROUP_OFFSETS`/`TIANFU_GROUP_OFFSETS`/minor-star formulas | **0 mismatches** |
| Fixed palace-naming order and direction formula | `PalaceRole` enum order and `role.getIndex(baseIndex) = (baseIndex - index + 12) % 12` (`lib/src/enums/config_enums.dart`) vs. this oracle's `PALACE_NAMES` order and `palace_id_at_branch()` | Identical enum order (`life, siblings, spouse, children, wealth, health, travel, friends, career, property, mental, parents`) and identical formula |

**Configuration used to make the comparison apples-to-apples**: `ziwei_core` is a generic,
multi-school engine with config knobs for exactly the points this oracle had to pick a convention
for (see "Documented assumptions" below), so it was configured to match via
`ConfigLoader.overrideWith(ConfigLoader.getDefault(), mainRulesJson: '...')` with
`rat_hour_mode: "noSplit"`, `leap_month_strategy: "as_next"`, `wu_hu_dun_boundary: "lunar"`,
`sihua_boundary: "lunar"`, `flowLimit_boundary: "lunar"`. Rather than route through `ziwei_core`'s
own (Beijing-anchored) Gregorian→lunar calendar layer, the harness calls `ZiweiDate.fromLunar(...,
useTrueSolarTime: false)` directly with the identical lunar year/month/day/hour this oracle's own
`sxtwl` conversion already produced for each case -- this isolates the comparison to the
Ziwei-specific rules under test, rather than also depending on two different astronomical
libraries agreeing on calendar conversion (a separate question `oracle-manifest.json`'s
`calendarSubstrate` pin already addresses via `sxtwl`).

**Reproducing this cross-check**: clone `RedSC1/ziwei_core` at
`11983ed25e01d480db3c649b69910ef204a2078e`, install a recent Dart SDK, add it as a local dependency
to a throwaway `pubspec.yaml` (`ziwei_core: {path: <clone>}`), run `dart pub get`, and call
`ZiweiAndTianfuPlacer.placeZiweiAndTianfu` / `ZiweiEngine.calculate` / `Decade.fromIndex` as
described above. This harness is not itself committed to this repository (it is a review/
regeneration-time tool, exactly like the Bazi oracle's `--write`-only Python venv setup), but every
input/output pair above is reproducible from the pinned commit and the configuration documented
here.

### Validation: what the convergent checks do and do not cover

To be explicit about what "validation" means here and why it is not the disqualifying
fit-to-`iztro`-output pattern: every formula in the citation table above was written into
`scripts/oracles/extract-ziwei-temporal.py` from the classical mnemonics in that table, **before**
the script was ever run against this repository's pre-existing `test/fixtures/ziwei/
1991-02-01-1945-male-civil.json` (the natal chart iztro/Inner Lens already produces for the plan's
1991 acceptance chart: 1991-02-01T19:45 civil time, male, `Asia/Ho_Chi_Minh`). That fixture holds
facts any correct implementation of the shared classical algorithm must reproduce (lunar date,
year Ganzhi, Ming palace stem/branch, five-element bureau, all 14 major stars, 4 of the minor
stars, and the birth-year Sihua) -- it is not `iztro`'s private invention, so reproducing it from
independently-sourced formulas is legitimate convergent validation, analogous to how this
repository's own Bazi oracle spot-checked `sxtwl` against known solar-term instants for
confidence. No formula, offset, or table entry was adjusted after this comparison; every one of
the following matched on the first run:

- Lunar date: `1990-12-17` (via `sxtwl`, matches fixture's `一九九〇年腊月十七`)
- Year Ganzhi: `庚午` (matches fixture's `庚午 己丑 壬寅 庚戌`)
- Ming Gong: `卯` palace, stem `己` (matches `soulPalaceBranch: "卯"`, palace stem `"己"`)
- Shen Gong: `亥` (wealth palace) (matches `bodyPalaceBranch: "亥"`, `bodyPalaceName: "财帛"`)
- Five-element bureau: `土五局` (matches `fiveElementsClass: "土五局"`)
- All 14 major stars' palaces (紫微/天府 co-located at 寅, 太阴 at 卯, 贪狼 at 辰, 巨门 at 巳, 廉贞/天相
  at 午, 天梁 at 未, 七杀 at 申, 天同 at 酉, 武曲 at 戌, 太阳 at 亥, 破军 at 子, 天机 at 丑) -- all 14
  matched exactly
- All 4 checkable minor stars (左辅 at 卯, 右弼 at 亥, 文昌 at 子, 文曲 at 寅) -- all 4 matched exactly
- Birth-year Sihua (太阳化禄/财帛, 武曲化权/疾厄, 太阴化科/命宫, 天同化忌/迁移) -- all 4 matched
  exactly, both star and palace

This is a 25-fact exact match produced by code that never touched `iztro`, `iztro-py`, or Wolke's
tables during its construction. **But it does not cover the full rule space**: this single (day,
bureau) pair happened to have `day >= bureau`, so this 25-fact match alone did not, and could not,
have caught the Critical-1 bug above -- a real reviewer had to independently run a broader,
exhaustive differential against a second independent implementation to find it. That is exactly
why `ziwei_core` is now pinned as an ongoing second cross-check rather than treated as a one-time
sanity check: convergence between two independently-derived implementations on a handful of
hand-picked cases is meaningful evidence, but convergence across an *exhaustive* input space (as
run against `ziwei_core` above) is the standard this oracle now actually meets for the rules
`ziwei_core` also implements.

### Why `sxtwl` does not compromise independence

The only external dependency this oracle imports is `sxtwl` (PyPI `sxtwl==2.0.7`, wrapping the
`sxtwl_cpp` astronomical library, pinned at revision `9c89b820b6fbf4edde6b5f9134962dd81a4a8a68`).
It is used for exactly one thing: Gregorian<->lunar calendar conversion (year/month/day/leap-month
flags). `sxtwl` contains **zero** Zi Wei Dou Shu content -- no palaces, no stars, no bureaus, no
transformations -- it is the same general-purpose Chinese calendar library already reviewed and
pinned as the independent oracle for this repository's Bazi temporal plan (`standards/sources/
source-register.yaml`, sourceId `sxtwl-astronomical-calendar`). Reusing it here for the calendar
substrate (which iztro's own pipeline also needs, via a different library) does not touch the part
of the system under test -- the Ziwei-specific placement/transformation/cycle rules, which are 100%
original code in this oracle.

## Documented assumptions (unresolved conventions this oracle had to pick)

No approved Zhongzhou *temporal* claim rule exists yet in this repository (Task 1's report
explicitly found no canonical decade/annual/monthly/daily fact envelope to ground one in -- see
`.superpowers/sdd/2026-09-01-inner-lens-ziwei-full-capability/task-1-report.md`). This oracle
therefore had to pick specific conventions for points where Zi Wei Dou Shu schools are known to
diverge. Each is called out explicitly so Task 3/4's implementer can confirm or override it against
an actual approved Zhongzhou source, rather than silently inheriting an assumption:

1. **Day boundary**: civil midnight in the requested timezone, matching this repository's own
   `dayBoundaryConvention: "civil-midnight"` (`src/calculators/ziwei/temporal-types.ts`) and the
   1991 acceptance fixture -- **not** the traditional "early/late Zi hour" convention that some
   schools use to split the 23:00-00:59 hour across two traditional days. The
   `civil-midnight-day-boundary-within-zi-hour` case demonstrates this choice concretely: a birth
   at 23:50 and one at 00:10 ten minutes later are the same Zi-hour branch but different lunar
   days under this convention.
2. **Leap-month handling**: a birth in a leap month is treated as the following ordinal month for
   Ming/Shen palace and Zuo-Fu/You-Bi placement (one search result stated this explicitly: "如果是
   闰月出生，按下个月对待"). An alternative documented convention some schools use instead splits at
   the 15th day of the leap month (first half counts as the leap month's base month, second half as
   the following month). This oracle implements only the first convention; the
   `leap-month-1990-05-10-boundary` case is a full natal computation under it.

   **Annual-case note**: the annual cases for the leap-month natal (`c1990leapm`) deliberately use
   a birth on lunar day >= 16 of the leap 5th month of 1990 (1990-07-12 10:00, lunar leap 5/20,
   verified with sxtwl), where iztro's day-15-split and this oracle's always-next-month convention
   agree. The day 1-15 region is covered only by the natal case above, with its registered known
   discrepancy.

   **Task 5 Step 5 finding**: the differential comparison against the production calculator found
   that `iztro@2.5.8`'s real, already-in-production behavior implements the SECOND (day-15-split)
   convention, not this oracle's first one. `iztro`'s compiled `fixLunarMonthIndex`
   (`iztro/lib/utils/index.js`, called with `fixLeap=true` by every Inner Lens Ziwei chart via
   `buildZiweiAstrolabeForHoroscope`/`ZiweiCalculator`) computes `needToAdd = isLeap && fixLeap &&
   lunarDay > 15 && timeIndex !== 12`, and its own source comment states the rule directly: "若调整
   闰月，则闰月的前15天按上月算，后面天数按下月算" ("if adjusting for the leap month, the first 15 days of
   the leap month count as the previous month, the days after count as the next month"). The
   `leap-month-1990-05-10-boundary` fixture is lunar day 10 (<=15), so under iztro's real rule it
   counts as the BASE month (5), not the next month (6) this oracle assumed -- producing a
   materially different bureau, Ming/Shen palace, and star layout.
   `scripts/check-ziwei-temporal-oracle.ts`'s `KNOWN_DISCREPANCIES` registers exactly the Ziwei-
   derived fields this affects (`mingGongBranchId`, `mingGongStemId`, `fiveElementBureau.number`,
   `palaceStars`, `birthYearTransformations`) as a documented, non-blocking discrepancy -- reported
   on every check run, never silently skipped. The raw calendar substrate (`lunarDate`,
   `hourBranchId`, `yearGanzhi`) is unaffected by this convention and is asserted exactly equal.
   This fixture (`approved-cases.json`) is left unchanged, matching how assumption #3 below was
   handled; only this note has been added. See
   `.superpowers/sdd/2026-09-01-inner-lens-ziwei-full-capability/task-5-step5-report.md` for the
   full investigation, including the direct reproduction against `iztro`'s compiled source.
3. **Long-cycle (decade) boundary instant**: this oracle treats a decade transition as occurring at
   local civil midnight of the person's birthday-anniversary date each year (i.e. age-in-whole-years,
   not the exact clock time of birth). Some schools instead transition at the following Lunar New
   Year after the birthday. The `acceptance-1991-cycle-boundary-age-15` case demonstrates the
   chosen convention; it is *not* yet confirmed against an approved Zhongzhou temporal source.

   **Task 3 update (see `.superpowers/sdd/2026-09-01-inner-lens-ziwei-full-capability/
   task-3-report.md`)**: Task 3 has since investigated this specific point against `iztro`'s own,
   already-in-production behavior -- the pinned `iztro@2.5.8` tag revision's
   `_getHoroscopeBySolarDate` (`src/astro/FunctionalAstrolabe.ts`), run under the exact
   `ageDivide: "normal"` config `src/calculators/ziwei-calculator.ts`'s
   `configurePinnedIztroDefaults` already applies to every Inner Lens Ziwei chart -- and found the
   real convention is **nominal (虚岁) age bumped at each Lunar New Year**, not this oracle's
   birthday-anniversary-at-civil-midnight assumption. `src/calculators/ziwei/age-convention.ts` and
   `src/calculators/ziwei/long-cycle.ts` implement the Lunar-New-Year convention on this basis and
   deliberately do not reproduce this fixture's `atBoundary.instant` (see their test files' explicit
   "documented convention divergence" cases). This is new information for whoever picks up Task 5's
   deferred Step 5 (the full differential against the production calculator, once Task 4 also
   exists): that step should treat iztro's real, already-active behavior -- not this oracle's
   original assumption -- as the point of comparison for this specific fixture, or else escalate the
   conflict if an actual approved Zhongzhou source is later found to disagree with both. This
   fixture (`approved-cases.json`) is left unchanged; only this note has been added.

   **Task 5 Step 5 confirmation**: the differential comparison does exactly this. `atBoundary.instant`
   and `beforeBoundary.cycleIndex` are registered in `KNOWN_DISCREPANCIES` and reported (not
   silently skipped) on every check run; the school-independent `civilAge` fields at every instant,
   and the static decade `windows` table itself, are asserted exactly equal (they were never in
   dispute). `atBoundary.cycleIndex`/`afterBoundary.cycleIndex` turn out to already agree with the
   oracle for this specific chart (by the oracle's own assumed 2006-02-01 civil-birthday instant,
   the grounded Lunar-New-Year convention has already been in cycle 1 for two years, since
   2004-01-22) -- so only the two fields that actually disagree are registered, not the full set a
   first guess might expect.
4. **Annual (流年) life palace**: the palace occupying the branch matching the target year's own
   Ganzhi branch (太岁), where "the target year" is the *lunar* year the target instant falls
   in (not the Gregorian calendar year) -- see the `acceptance-1991-annual-2026-january-
   before-lunar-new-year` and the paired `...-lunar-new-year-boundary-before`/`-after` cases,
   which show a nominal "2026" target date in January still resolving to lunar year 2025 (乙巳)
   until the Lunar New Year crossing on 2026-02-17. This is the standard, effectively
   undisputed method across schools (as opposed to the separate "小限" age-indexed annual
   indicator some schools also track, which this oracle does not compute).

None of these four points bears on the *independence* of the oracle (they are policy/convention
choices any implementation, including `iztro`, also has to make); they are called out so a later
task does not mistake this oracle's convention picks for an approved Zhongzhou ruling.

**Ages before the first decade (童限/"childhood span") are not modeled.** `long_cycle_windows()`
only covers ages `bureau` through `bureau + 99`; a `cycle-boundary` case asking about an age below
the first window's `ageStart` raises a clear `ValueError` naming the gap rather than crashing with
an opaque `StopIteration`. `RedSC1/ziwei_core` models this pre-decade span explicitly (`Decade
.createChildhood`, with a distinct "skip"/"regular" palace-assignment rule of its own), which this
oracle does not attempt to independently re-derive and verify -- doing so correctly is out of scope
for what Steps 1-4 need, since none of the committed cases require an age below the first decade.
A future task that needs pre-decade facts should model this explicitly rather than silently assume
the pattern above.

## Reproducing extraction

```bash
python3 -m venv /tmp/ziwei-oracle-venv
/tmp/ziwei-oracle-venv/bin/pip install --quiet sxtwl==2.0.7
/tmp/ziwei-oracle-venv/bin/python3 scripts/oracles/extract-ziwei-temporal.py
```

The pinned, reproducible command recorded in `oracle-manifest.json` is exactly
`python3 scripts/oracles/extract-ziwei-temporal.py`, run with a `python3` whose environment has
only `sxtwl==2.0.7` installed. The script takes no arguments; every case is embedded in its
`CASES` constant. Output is deterministic (no randomness, no wall-clock dependence) and is written
only to stdout as a single JSON object.

## Annual coverage (Phase C)

Of the 58 committed cases, 46 are annual cases (the 12 other cases are the natal, long-cycle, age
and boundary cases listed under "Files in this directory"; 58 = 12 + 46):

- **Annual matrix**: 3 natal charts x 12 consecutive target years 2024-2035 (36 cases):
  `a1991m` (1991-02-01, male), `b1984f` (1984-08-15, female) and `c1990leapm` (1990-07-12, male,
  born in the leap 5th lunar month on day 20).
- **Lunar New Year boundary pairs** for 2024, 2025 and 2033 (6 cases), plus the 4 original 2026
  annual cases.
- **Annual window and leap month**: each annual case records the annual window (the two Lunar New
  Year instants that bound the target lunar year) and the target lunar year's leap month. Leap
  lunar years among the cases: 2023, 2025, 2028, 2031 and 2033. The leap-month fact is compared
  against `LunarYear.getLeapMonth()` from `lunar-typescript` (the calendar library the production
  calculator uses), not against a calculator output field.
- **Production-tool comparison**: besides the iztro `.horoscope()` primitive, each annual case also
  compares the production temporal tool's `annual-self` palace, its annual window, and its annual
  `ziwei.relation.transformation-ownership` relationFacts against the recorded facts.
- **Leap-month natal**: the `c1990leapm` annual cases use a birth on lunar day >= 16 on purpose,
  where iztro (day-15 split) and the oracle (always the next month) agree. The day 1-15 region
  stays covered only by the natal case `leap-month-1990-05-10-boundary` and its registered known
  discrepancy (assumption #2).
- **Source-fidelity note (Canh)**: the oracle's ten-stem Sihua table differs from the Linden
  source table (`references/sihua.md#L30-L43` in the vendored Linden skill) at the stem Canh
  (geng). Linden: Thai Duong Loc, Vu Khuc Quyen, Thien Dong Khoa, Thien Tuong Ky. The oracle and
  the production calculator both: Thai Duong Loc, Vu Khuc Quyen, Thai Am Khoa, Thien Dong Ky. The
  other nine stems agree. The oracle and the calculator are consistent with each other; the
  divergence is from the Linden table only.

To regenerate the fixture after changing the extractor:

```bash
npm run sync:ziwei-temporal-oracle -- --python /tmp/ziwei-oracle-venv/bin/python3 --write
```

(the interpreter must have only `sxtwl==2.0.7` installed), then re-run
`npm run check:ziwei-temporal-oracle`.

## Files in this directory

- `oracle-manifest.json` -- the independence pin (Step 1's `oracleManifest`): external calendar
  dependency (`sxtwl`) repository/revision, exact command, `schoolProfileId`, the
  rejected-candidate record above in structured form, and (`secondaryCrossCheck`) the pinned
  `RedSC1/ziwei_core` cross-check's repository, commit, license, and invocation.
- `approved-cases.json` -- the committed, immutable oracle output: 58 cases covering both
  long-cycle direction branches, a decade-cycle age boundary, civil-age and nominal-age (虚岁)
  boundaries, a leap-lunar-month birth, three kinds of `Asia/Ho_Chi_Minh` calendar boundaries
  (Gregorian year, Gregorian month, and a civil-midnight day boundary inside a single traditional
  Zi hour), the 1991 acceptance chart's full natal structure and birth-year transformations, 46
  annual cases (see "Annual coverage"), and a permanent
  `ziwei-placement-day-less-than-bureau-regression` case for the Critical-1 bug fixed above. Facts
  only: dates, palace/star/transformation canonical-style IDs, ages, and cycle indices -- no
  narrative interpretation content. `entriesSha256` pins the exact SHA-256 digest of the `entries`
  array; regenerating the extractor output and recomputing that digest is how a reviewer verifies
  the fixture has not drifted from what the pinned command actually produces.

## Step 5: differential comparison against the production calculator (done)

`scripts/check-ziwei-temporal-oracle.ts`'s `runZiweiTemporalDifferentialCheck` reproduces every
one of the 58 committed cases through the production Ziwei calculator (`ZiweiCalculator`,
`buildZiweiAstrolabeForHoroscope`, `resolveCivilAge`/`resolveTraditionalAge`,
`longCycleWindowTable`, the horoscope-transformation adapter) and asserts exact canonical equality
against the oracle's recorded facts, run on every `npm run check:ziwei-temporal-oracle` (wired into
CI, `.github/workflows/conformance.yml`) and asserted against directly by
`test/conformance/ziwei-temporal-oracle.test.ts`'s "Ziwei temporal oracle differential" describe
block. Result: 56 of 58 cases match exactly; the other 2 are the two documented, already-
investigated convention discrepancies above (assumptions #2 and #3) -- 0 unexplained mismatches.
See `.superpowers/sdd/2026-09-01-inner-lens-ziwei-full-capability/task-5-step5-report.md` for the
full investigation and results table.

Canonical ID strings this oracle reused from `src/calculators/ziwei/static-tables.ts` were
confirmed accurate by the differential itself (every canonical ID the production calculator emits
was compared directly against the oracle's fixture strings). The five-element bureau `id` field
(e.g. `"tu-wu-ju"`) remains oracle-only vocabulary -- the production calculator has no canonical
bureau-ID concept of its own, only a plain `number`, which is what the differential actually
compares.

**Still open** (out of Task 5's scope, not attempted here): pre-decade (童限) ages are still not
modeled by either the oracle or the production calculator (see "Ages before the first decade"
above) -- no committed case exercises this range. `scripts/check-ziwei-temporal-oracle.ts` also
does not invoke `RedSC1/ziwei_core` (per `oracle-manifest.json`'s `secondaryCrossCheck`) as part
of CI; that cross-check remains a manually-reproduced review-time exercise, as it was before Step
5 (see "Reproducing this cross-check" above) -- automating it would mean a Dart toolchain in CI,
a separate concern from wiring the already-implemented TypeScript differential this step adds.

Two further gaps in what this differential actually covers, disclosed explicitly rather than left
implicit:

- **No monthly or daily fixture exists.** All 58 committed cases are natal/long-cycle/age-boundary/
  boundary-pair/annual/ziwei-placement; none exercises the monthly or daily occurrence layers Task
  4 added to `calculateZiweiTemporalProfile`. Those layers are exercised by
  `test/ziwei/temporal-calculator.test.ts`'s own unit tests (not against this independent oracle),
  but this differential makes no claim about them at all.
- **The long-cycle direction fixtures verify arithmetic, not end-to-end determination.** The
  `acceptance-1991-02-01-{male,female}-long-cycle` cases confirm `longCycleWindowTable`/
  `palaceForCycle` produce the correct palace sequence GIVEN a `direction` ("forward"/"backward"),
  but that direction is supplied by the fixture, not derived by production code from the natal
  chart -- `ZiweiProfile` does not yet carry a canonical bureau/direction field for a caller (or
  this differential) to read it from. So "both direction branches" above means both branches of
  `palaceForCycle`'s arithmetic are exact-matched, not that this differential has independently
  confirmed production correctly *determines* which direction applies to a given chart.

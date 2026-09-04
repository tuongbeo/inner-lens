# Ziwei temporal oracle

Independent oracle for Inner Lens's own Zi Wei Dou Shu (Purple Star Astrology) temporal
calculator (long-cycle/annual/monthly/daily; Tasks 3/4 of this plan, not yet implemented). This
directory covers **Steps 1-4 only** of the Task 5 brief: pinning a genuinely independent oracle,
a manifest-independence test, and boundary/differential cases. **Step 5** (comparing the
production `calculateZiweiTemporalProfile` engine against these fixtures) cannot run yet because
Tasks 3/4 do not exist; it is deferred to a later dispatch, per the plan's explicit reordering.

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
(`RedSC1/ziwei_core`) is a serious independent engine but was not selected as *this* oracle only
because of a language/invocation-contract mismatch, not an independence concern. The oracle that
was actually built is an original implementation, cross-validated (not calibrated) against the
same worked examples and against this repository's own pre-existing 1991 acceptance fixture.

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

### 6. `RedSC1/ziwei_core` (GitHub, Dart, MIT) -- not selected, but corroborating

A serious, actively documented, config-driven Zi Wei Dou Shu engine (`assets/config/default/
stars.json`, `main_rules.json`, etc.), MIT-licensed, supporting a 6000-year date range and
apparent-solar-time correction. An early web-search summary claimed it had "field-for-field parity
with iztro v2.5.8 (716,314 golden cases)" -- if true, that would be the same disqualifying
calibration-against-`iztro` pattern as Wolke's script. This claim was specifically investigated: the
repository was cloned (`main` at fetch time) and its `README.md`, `README_EN.md`, and
`developer's_note.md` were searched (`grep -rniE "iztro|golden case|716,?314|field-for-field|
parity"`) for any trace of it. None was found; the only `iztro` mentions in the whole repository
are in `developer's_note.md`, where the author compares `ziwei_core`'s feature set to `iztro`'s
(no true-solar-time support, no BCE date support in `iztro`) and to `dart_iztro` (a *different*
Dart port of `iztro`, criticized by this author for an inaccurate solar-noon approximation) -- a
feature comparison, not a validation methodology. The "golden cases" claim is presumed to be an
unrelated or incorrect search-engine summary and was not treated as evidence against this
repository.

`ziwei_core`'s own `assets/config/default/stars.json` independently corroborates the exact
Ziwei-group and Tianfu-group offsets this oracle derived from classical mnemonics (see below) --
e.g. `tianji: anchor_offset -1`, `taiyang: anchor_offset -3` from the `ziwei` anchor. This is
treated as *corroborating* evidence that these offsets are genuinely universal structural facts of
Zi Wei Dou Shu (shared by every correct implementation), not as a source this oracle depended on.

**Why `ziwei_core` was not chosen as this oracle**: it is Dart, and the Task 5 brief's Step 1
pins an exact, argument-free command, `python3 scripts/oracles/extract-ziwei-temporal.py`.
Wrapping a Dart binary behind that exact Python invocation would add an opaque, harder-to-review
indirection for no independence benefit, when a from-scratch Python implementation (see below) was
achievable with high confidence. This is a tooling/contract decision, not an independence
rejection -- `ziwei_core` remains a candidate worth revisiting if a future task needs a second,
differently-implemented cross-check.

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

### Validation: formulas were fixed *before* checking, and every fact matched on the first try

To be explicit about what "validation" means here and why it is not the disqualifying
fit-to-`iztro`-output pattern: every formula above was written into
`scripts/oracles/extract-ziwei-temporal.py` from the mnemonics in the table above, **before** the
script was ever run against this repository's pre-existing `test/fixtures/ziwei/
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
tables during its construction.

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
3. **Long-cycle (decade) boundary instant**: this oracle treats a decade transition as occurring at
   local civil midnight of the person's birthday-anniversary date each year (i.e. age-in-whole-years,
   not the exact clock time of birth). Some schools instead transition at the following Lunar New
   Year after the birthday. The `acceptance-1991-cycle-boundary-age-15` case demonstrates the
   chosen convention; it is *not* yet confirmed against an approved Zhongzhou temporal source.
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

## Files in this directory

- `oracle-manifest.json` -- the independence pin (Step 1's `oracleManifest`): external calendar
  dependency (`sxtwl`) repository/revision, exact command, `schoolProfileId`, and the
  rejected-candidate record above in structured form.
- `approved-cases.json` -- the committed, immutable oracle output: 15 cases covering both
  long-cycle direction branches, a decade-cycle age boundary, civil-age and nominal-age (虚岁)
  boundaries, a leap-lunar-month birth, three kinds of `Asia/Ho_Chi_Minh` calendar boundaries
  (Gregorian year, Gregorian month, and a civil-midnight day boundary inside a single traditional
  Zi hour), the 1991 acceptance chart's full natal structure and birth-year transformations, and
  four annual-transformation cases (including the Lunar-New-Year stem-boundary case). Facts only:
  dates, palace/star/transformation canonical-style IDs, ages, and cycle indices -- no narrative
  interpretation content. `entriesSha256` pins the exact SHA-256 digest of the `entries` array;
  regenerating the extractor output and recomputing that digest is how a reviewer verifies the
  fixture has not drifted from what the pinned command actually produces.

## What Step 5 (deferred) will still need

This oracle's facts are *not yet* compared against `calculateZiweiTemporalProfile` (Tasks 3/4,
not yet implemented). When that calculator exists, Step 5 must additionally confirm: whether the
production age/long-cycle/annual convention picks documented above ("Documented assumptions")
match what Task 3/4 actually implement, and whether the canonical ID strings this oracle reused
from `src/calculators/ziwei/static-tables.ts` for labeling convenience remain accurate.

#!/usr/bin/env python3
"""Independent Zi Wei Dou Shu (Purple Star Astrology) temporal-fact oracle.

This is a from-scratch, standalone re-implementation of the *classical* Zi Wei Dou Shu
chart-construction and temporal-boundary rules. It is written and pinned as an oracle for
Inner Lens's own Ziwei temporal calculator (Tasks 3/4 of this plan, not yet implemented) and is
deliberately independent of both:

  * `iztro` (and any of its ports/re-implementations, e.g. `iztro-py`/`py-iztro`, or any tool
    whose own tables were collected/validated against iztro's output) -- the library Inner
    Lens's own Ziwei calculator consumes; and
  * any Inner Lens TypeScript calculation code.

Independence note (see conformance/ziwei-temporal/README.md for the full investigation):
every Ziwei-specific rule below (Ming/Shen palace placement, the five-element bureau via the
Five-Tiger-Dun + Nayin tables, the Ziwei-star quotient/remainder placement algorithm, the fixed
Ziwei-group/Tianfu-group offsets, the Zuo-Fu/You-Bi/Wen-Chang/Wen-Qu minor-star placement rules,
the ten-stem Sihua (four-transformation) table, and the yang-male/yin-female decade direction
rule) was authored directly from classical mnemonics located via fresh, independent web research
(cited inline below), NOT by reading iztro's source, NOT by reverse-engineering any library's
runtime output, and NOT by copying any other project's lookup tables. The only external
dependency is `sxtwl` (PyPI, wrapping the `sxtwl_cpp` astronomical library) for Gregorian<->lunar
calendar conversion -- a general-purpose Chinese calendar library with zero Zi Wei Dou Shu
content, already reviewed and pinned in this repository as an independent oracle for the Bazi
temporal plan (see `standards/sources/source-register.yaml`, sourceId
`sxtwl-astronomical-calendar`, same pinned revision reused here).

This script takes no CLI arguments (the pinned extraction command is exactly
`python3 scripts/oracles/extract-ziwei-temporal.py`, per `conformance/ziwei-temporal/
oracle-manifest.json`). All test cases are embedded below as `CASES`; the script performs no
network or filesystem I/O beyond importing `sxtwl`, and writes only normalized JSON to stdout.
"""

from __future__ import annotations

import datetime as dt
import json
import sys
from importlib import metadata as importlib_metadata
from typing import Any

import sxtwl

# ---------------------------------------------------------------------------------------------
# Canonical ID vocabulary -- mirrors the IDs already registered in this repository's
# src/calculators/ziwei/static-tables.ts (read, not imported: this script has zero Inner Lens
# import) so that a later differential comparison (Task 3/4/5 Step 5, out of scope here) can
# compare oracle facts to production facts without an ID-mapping layer. Reusing the same ID
# *strings* is a labeling convenience, not an algorithm dependency -- the values placed under
# these IDs are entirely independently computed below.
# ---------------------------------------------------------------------------------------------

STEM_PINYIN = ["jia", "yi", "bing", "ding", "wu", "ji", "geng", "xin", "ren", "gui"]
BRANCH_PINYIN = [
    "zi", "chou", "yin", "mao", "chen", "si", "wu", "wei", "shen", "you", "xu", "hai",
]
YIN_INDEX = 2  # 寅

# Named-palace order starting at the Life palace, walking in the *decreasing*-branch direction
# (i.e. anticlockwise on the standard chart) -- this is the fixed, universal Zi Wei Dou Shu
# palace-naming cycle: 命,兄弟,夫妻,子女,财帛,疾厄,迁移,交友(仆役),官禄,田宅,福德,父母.
PALACE_NAMES = [
    "ziwei.palace.life", "ziwei.palace.siblings", "ziwei.palace.spouse", "ziwei.palace.children",
    "ziwei.palace.wealth", "ziwei.palace.health", "ziwei.palace.travel", "ziwei.palace.friends",
    "ziwei.palace.career", "ziwei.palace.property", "ziwei.palace.fortune", "ziwei.palace.parents",
]

# Fixed relative offsets (in branch positions) of the six-star Ziwei group, counted *backward*
# (逆行) from Ziwei itself. Classical mnemonic (independently located, not from iztro):
# "紫微天机逆行旁,隔一阳武天同当,隔二必是廉贞地,空三复见紫微郎" -- Zi Wei, Tian Ji adjacent
# (offset -1), skip one, Tai Yang/Wu Qu/Tian Tong (offsets -3/-4/-5), skip two, Lian Zhen
# (offset -8), skip three back to Zi Wei (-8-3=-11 = +1, i.e. back to 0 mod 12).
ZIWEI_GROUP_OFFSETS = {
    "ziwei.star.zi-wei": 0,
    "ziwei.star.tian-ji": -1,
    "ziwei.star.tai-yang": -3,
    "ziwei.star.wu-qu": -4,
    "ziwei.star.tian-tong": -5,
    "ziwei.star.lian-zhen": -8,
}

# Fixed relative offsets (in branch positions) of the eight-star Tianfu group, counted *forward*
# (顺行) from Tianfu itself. Classical mnemonic (independently located, not from iztro):
# "天府顺行是太阴,贪狼而后巨门临,随后天相天梁位,七杀空三是破军" -- Tian Fu, Tai Yin, Tan Lang,
# Ju Men, Tian Xiang, Tian Liang, Qi Sha (offsets 0..6), skip three, Po Jun (offset 10).
TIANFU_GROUP_OFFSETS = {
    "ziwei.star.tian-fu": 0,
    "ziwei.star.tai-yin": 1,
    "ziwei.star.tan-lang": 2,
    "ziwei.star.ju-men": 3,
    "ziwei.star.tian-xiang": 4,
    "ziwei.star.tian-liang": 5,
    "ziwei.star.qi-sha": 6,
    "ziwei.star.po-jun": 10,
}

# Ten-stem Sihua (four-transformation) table. Classical mnemonic (independently located, not
# from iztro): "甲廉破武阳,乙机梁紫阴,丙同机昌廉,丁阴同机巨,戊贪阴弼机,己武贪梁曲,庚阳武阴同,
# 辛巨阳曲昌,壬梁紫左武,癸破巨阴贪" -- each stem's four transformed stars in Lu/Quan/Ke/Ji order.
SIHUA_TABLE = {
    "jia": ("ziwei.star.lian-zhen", "ziwei.star.po-jun", "ziwei.star.wu-qu", "ziwei.star.tai-yang"),
    "yi": ("ziwei.star.tian-ji", "ziwei.star.tian-liang", "ziwei.star.zi-wei", "ziwei.star.tai-yin"),
    "bing": ("ziwei.star.tian-tong", "ziwei.star.tian-ji", "ziwei.star.wen-chang", "ziwei.star.lian-zhen"),
    "ding": ("ziwei.star.tai-yin", "ziwei.star.tian-tong", "ziwei.star.tian-ji", "ziwei.star.ju-men"),
    "wu": ("ziwei.star.tan-lang", "ziwei.star.tai-yin", "ziwei.star.you-bi", "ziwei.star.tian-ji"),
    "ji": ("ziwei.star.wu-qu", "ziwei.star.tan-lang", "ziwei.star.tian-liang", "ziwei.star.wen-qu"),
    "geng": ("ziwei.star.tai-yang", "ziwei.star.wu-qu", "ziwei.star.tai-yin", "ziwei.star.tian-tong"),
    "xin": ("ziwei.star.ju-men", "ziwei.star.tai-yang", "ziwei.star.wen-qu", "ziwei.star.wen-chang"),
    "ren": ("ziwei.star.tian-liang", "ziwei.star.zi-wei", "ziwei.star.zuo-fu", "ziwei.star.wu-qu"),
    "gui": ("ziwei.star.po-jun", "ziwei.star.ju-men", "ziwei.star.tai-yin", "ziwei.star.tan-lang"),
}
TRANSFORMATION_IDS = ("ziwei.transformation.lu", "ziwei.transformation.quan", "ziwei.transformation.ke", "ziwei.transformation.ji")

# Sexagenary (60 Jiazi) Nayin element table, keyed by pair index 0..29 (each classical Nayin
# phrase spans two consecutive ganzhi, e.g. 甲子/乙丑 both "海中金"). This is the standard,
# millennium-old 六十甲子纳音 table -- shared, uncopyrightable calendrical knowledge, identical
# across every correct source and unrelated to any Zi Wei Dou Shu software.
NAYIN_ELEMENT_BY_PAIR = [
    "metal", "fire", "wood", "earth", "metal", "fire", "water", "earth", "metal", "wood",
    "water", "earth", "fire", "wood", "water", "metal", "fire", "wood", "earth", "metal",
    "fire", "water", "earth", "metal", "wood", "water", "earth", "fire", "wood", "water",
]
ELEMENT_TO_BUREAU = {"water": (2, "shui-er-ju"), "wood": (3, "mu-san-ju"), "metal": (4, "jin-si-ju"), "earth": (5, "tu-wu-ju"), "fire": (6, "huo-liu-ju")}

TZ = dt.timezone(dt.timedelta(hours=7))  # Asia/Ho_Chi_Minh has been UTC+7 year-round since 1975.


# ---------------------------------------------------------------------------------------------
# Calendar substrate (sxtwl only -- no Ziwei-specific content).
# ---------------------------------------------------------------------------------------------

def local_datetime(iso_local: str) -> dt.datetime:
    """Parse a naive local wall-clock ISO string as an Asia/Ho_Chi_Minh instant."""
    return dt.datetime.fromisoformat(iso_local).replace(tzinfo=TZ)


def sxtwl_day(local_dt: dt.datetime):
    """The sxtwl Day object for the *civil-midnight* calendar date of a local instant.

    Matches this repository's `dayBoundaryConvention: "civil-midnight"` (see
    src/calculators/ziwei/temporal-types.ts and the committed 1991 acceptance fixture): the
    lunar day is taken from the Gregorian calendar date at the instant's local wall clock,
    not from a traditional 23:00 "early Zi hour" boundary. This is a day-boundary *policy*
    choice documented here for reproducibility, not a Ziwei algorithm dependency.
    """
    return sxtwl.fromSolar(local_dt.year, local_dt.month, local_dt.day)


def hour_branch_index(hour: int) -> int:
    """23:00-00:59 -> zi(0), 01:00-02:59 -> chou(1), ... 21:00-22:59 -> hai(11)."""
    return ((hour + 1) // 2) % 12


def stem_branch_of_lunar_year(lunar_year: int) -> tuple[int, int]:
    """Sexagenary stem/branch index of a lunar year, from the fixed 1984 (jia-zi) anchor."""
    offset = lunar_year - 1984
    return offset % 10, offset % 12


def nayin_element(stem_idx: int, branch_idx: int) -> str:
    for k in range(60):
        if k % 10 == stem_idx and k % 12 == branch_idx:
            return NAYIN_ELEMENT_BY_PAIR[k // 2]
    raise ValueError(f"No sexagenary index for stem={stem_idx} branch={branch_idx}")


# ---------------------------------------------------------------------------------------------
# Zi Wei Dou Shu natal-structure algorithm (original implementation; see module docstring and
# conformance/ziwei-temporal/README.md for the independent sources each rule below is drawn
# from).
# ---------------------------------------------------------------------------------------------

def five_tiger_dun_yin_stem(year_stem_idx: int) -> int:
    """五虎遁: the stem of the Yin(寅) month/palace, from the year stem. Classical mnemonic
    (independently located, not from iztro): "甲己之年丙作首,乙庚之岁戊为头,丙辛必定寻庚起,
    丁壬壬位顺行流,戊癸何方发,甲寅之上好追求"."""
    return (2 * (year_stem_idx % 5) + 2) % 10


def effective_lunar_month(lunar_month: int, is_leap: bool) -> int:
    """Leap-month convention: a leap month is treated as the following ordinal month for
    Ming/Shen palace and Zuo-Fu/You-Bi placement (one of two documented classical conventions;
    see README "Documented assumptions"). E.g. leap month 5 -> treated as month 6."""
    return lunar_month + 1 if is_leap else lunar_month


def ming_gong_branch(effective_month: int, hour_idx: int) -> int:
    month_palace = (YIN_INDEX + (effective_month - 1)) % 12
    return (month_palace - hour_idx) % 12


def shen_gong_branch(effective_month: int, hour_idx: int) -> int:
    month_palace = (YIN_INDEX + (effective_month - 1)) % 12
    return (month_palace + hour_idx) % 12


def ming_gong_stem(year_stem_idx: int, ming_branch_idx: int) -> int:
    yin_stem = five_tiger_dun_yin_stem(year_stem_idx)
    offset = (ming_branch_idx - YIN_INDEX) % 12
    return (yin_stem + offset) % 10


def five_element_bureau(year_stem_idx: int, ming_branch_idx: int) -> tuple[int, str]:
    stem_idx = ming_gong_stem(year_stem_idx, ming_branch_idx)
    element = nayin_element(stem_idx, ming_branch_idx)
    number, bureau_id = ELEMENT_TO_BUREAU[element]
    return number, bureau_id


def ziwei_branch(bureau: int, lunar_day: int) -> int:
    """安紫微诀 quotient/remainder placement. Classical mnemonic (independently located, not from
    iztro): "六五四三二,酉午亥辰丑,局数除日数,商数宫前走,若见数无余,便要起虎口,日数小于局,径直
    宫中守."

    IMPORTANT (see conformance/ziwei-temporal/README.md "Critical fix" note): an earlier version
    of this function special-cased `lunar_day < bureau` to return `YIN_INDEX + (lunar_day - 1)`
    (reading "日数小于局,径直宫中守" as "count the day directly from Yin"). That reading was
    WRONG and produced an incorrect chart for ~9% of birth-day/bureau combinations -- an
    independent 150-case (bureau 2-6 x day 1-30) differential against RedSC1/ziwei_core (see
    README.md "Second independent cross-check") caught 14 mismatches, all inside that branch.
    There is in fact no separate case to handle: the single quotient/remainder computation below
    (with no `lunar_day < bureau` short-circuit) reproduces the mnemonic's own day-1 answer key
    for every bureau (6->酉, 5->午, 4->亥, 3->辰, 2->丑) AND is provably identical, term for term,
    to RedSC1/ziwei_core's independently-implemented `ZiweiAndTianfuPlacer.placeZiweiAndTianfu`
    (lib/src/core/placer.dart) for every quotient/remainder branch -- confirmed by exhaustive
    differential across all 150 (bureau, day) combinations, not merely the three examples below.
    """
    quotient = -(-lunar_day // bureau)  # ceil(lunar_day / bureau)
    intermediate = (YIN_INDEX + (quotient - 1)) % 12
    remainder = quotient * bureau - lunar_day
    if remainder == 0:
        return intermediate
    if remainder % 2 == 0:
        return (intermediate + remainder) % 12
    return (intermediate - remainder) % 12


def major_star_positions(bureau: int, lunar_day: int) -> dict[str, int]:
    zw = ziwei_branch(bureau, lunar_day)
    tf = (4 - zw) % 12  # 紫微天府相对: 紫微在子天府在辰, 紫微在辰天府在子, etc.
    positions: dict[str, int] = {}
    for star_id, offset in ZIWEI_GROUP_OFFSETS.items():
        positions[star_id] = (zw + offset) % 12
    for star_id, offset in TIANFU_GROUP_OFFSETS.items():
        positions[star_id] = (tf + offset) % 12
    return positions


def minor_star_positions(effective_month: int, hour_idx: int) -> dict[str, int]:
    """Zuo-Fu/You-Bi (by month) and Wen-Chang/Wen-Qu (by hour) -- the four minor stars that can
    themselves receive a Sihua transformation. Classical mnemonics (independently located, not
    from iztro): "左辅星从辰宫起正月,顺时针数一月一宫,数至生月;右弼星从戌宫起正月,逆时针数一
    月一宫,数至生月" and "文曲星从辰宫起子时,顺时针数一时辰一宫,数至生时;文昌星从戌宫起子时,
    逆时针数一时辰一宫,数至生时"."""
    return {
        "ziwei.star.zuo-fu": (4 + (effective_month - 1)) % 12,
        "ziwei.star.you-bi": (10 - (effective_month - 1)) % 12,
        "ziwei.star.wen-qu": (4 + hour_idx) % 12,
        "ziwei.star.wen-chang": (10 - hour_idx) % 12,
    }


def palace_id_at_branch(ming_branch_idx: int, branch_idx: int) -> str:
    return PALACE_NAMES[(ming_branch_idx - branch_idx) % 12]


def sihua_for_stem(stem_idx: int) -> tuple[tuple[str, str], ...]:
    row = SIHUA_TABLE[STEM_PINYIN[stem_idx]]
    return tuple(zip(row, TRANSFORMATION_IDS))


def natal_chart(iso_local_birth: str, gender: str) -> dict[str, Any]:
    birth = local_datetime(iso_local_birth)
    day = sxtwl_day(birth)
    lunar_year, lunar_month, lunar_day, is_leap = day.getLunarYear(), day.getLunarMonth(), day.getLunarDay(), day.isLunarLeap()
    year_stem_idx, year_branch_idx = stem_branch_of_lunar_year(lunar_year)
    hour_idx = hour_branch_index(birth.hour)
    eff_month = effective_lunar_month(lunar_month, is_leap)

    ming_branch = ming_gong_branch(eff_month, hour_idx)
    shen_branch = shen_gong_branch(eff_month, hour_idx)
    bureau, bureau_id = five_element_bureau(year_stem_idx, ming_branch)
    majors = major_star_positions(bureau, lunar_day)
    minors = minor_star_positions(eff_month, hour_idx)
    all_star_positions = {**majors, **minors}

    palace_stars: dict[str, list[str]] = {name: [] for name in PALACE_NAMES}
    for star_id, branch_idx in all_star_positions.items():
        palace_stars[palace_id_at_branch(ming_branch, branch_idx)].append(star_id)

    birth_year_transformations = [
        {"starId": star_id, "transformationId": transformation_id, "palaceId": palace_id_at_branch(ming_branch, all_star_positions[star_id])}
        for star_id, transformation_id in sihua_for_stem(year_stem_idx)
        if star_id in all_star_positions
    ]

    is_yang_year = year_stem_idx % 2 == 0
    forward = is_yang_year == (gender == "male")

    return {
        "birthLocalDateTime": iso_local_birth,
        "gender": gender,
        "lunarDate": {"year": lunar_year, "month": lunar_month, "day": lunar_day, "isLeapMonth": is_leap, "effectiveMonth": eff_month},
        "yearGanzhi": {"stemId": f"common.stem.{STEM_PINYIN[year_stem_idx]}", "branchId": f"common.branch.{BRANCH_PINYIN[year_branch_idx]}"},
        "hourBranchId": f"common.branch.{BRANCH_PINYIN[hour_idx]}",
        "mingGongPalaceId": palace_id_at_branch(ming_branch, ming_branch),
        "mingGongBranchId": f"common.branch.{BRANCH_PINYIN[ming_branch]}",
        "mingGongStemId": f"common.stem.{STEM_PINYIN[ming_gong_stem(year_stem_idx, ming_branch)]}",
        "shenGongPalaceId": palace_id_at_branch(ming_branch, shen_branch),
        "fiveElementBureau": {"number": bureau, "id": bureau_id},
        "palaceStars": palace_stars,
        "birthYearTransformations": birth_year_transformations,
        "longCycleDirection": "forward" if forward else "backward",
        "_internal": {"mingBranchIdx": ming_branch, "yearStemIdx": year_stem_idx, "allStarPositions": all_star_positions},
    }


def long_cycle_windows(chart: dict[str, Any]) -> list[dict[str, Any]]:
    ming_branch = chart["_internal"]["mingBranchIdx"]
    bureau = chart["fiveElementBureau"]["number"]
    direction = 1 if chart["longCycleDirection"] == "forward" else -1
    windows = []
    for i in range(10):
        branch = (ming_branch + i * direction) % 12
        age_start = bureau + i * 10
        windows.append({
            "cycleIndex": i,
            "ageStart": age_start,
            "ageEnd": age_start + 9,
            "palaceId": palace_id_at_branch(ming_branch, branch),
        })
    return windows


def lunar_new_year_local(lunar_year: int) -> str:
    """Local midnight (ISO, no offset) of the Gregorian date of lunar month 1, day 1 of a lunar year."""
    day = sxtwl.fromLunar(lunar_year, 1, 1, False)
    return f"{day.getSolarYear():04d}-{day.getSolarMonth():02d}-{day.getSolarDay():02d}T00:00:00"


def leap_month_of(lunar_year: int) -> int:
    """The leap lunar month number of a lunar year, or 0 when the year has none."""
    leap = sxtwl.getRunMonth(lunar_year)
    return leap if leap > 0 else 0


def annual_layer(chart: dict[str, Any], target_local_iso: str, birth_local_iso: str, gender: str) -> dict[str, Any]:
    ming_branch = chart["_internal"]["mingBranchIdx"]
    all_positions = chart["_internal"]["allStarPositions"]
    target = local_datetime(target_local_iso)
    day = sxtwl_day(target)
    target_lunar_year = day.getLunarYear()
    target_stem_idx, target_branch_idx = stem_branch_of_lunar_year(target_lunar_year)
    annual_life_palace = palace_id_at_branch(ming_branch, target_branch_idx)
    transformations = [
        {"starId": star_id, "transformationId": transformation_id, "palaceId": palace_id_at_branch(ming_branch, all_positions[star_id])}
        for star_id, transformation_id in sihua_for_stem(target_stem_idx)
        if star_id in all_positions
    ]
    return {
        "birthLocalDateTime": birth_local_iso,
        "gender": gender,
        "targetLocalDateTime": target_local_iso,
        "targetLunarYear": target_lunar_year,
        "targetLunarYearLeapMonth": leap_month_of(target_lunar_year),
        "annualWindowStartLocal": lunar_new_year_local(target_lunar_year),
        "annualWindowEndLocal": lunar_new_year_local(target_lunar_year + 1),
        "targetYearGanzhi": {"stemId": f"common.stem.{STEM_PINYIN[target_stem_idx]}", "branchId": f"common.branch.{BRANCH_PINYIN[target_branch_idx]}"},
        "annualLifePalaceId": annual_life_palace,
        "annualTransformations": transformations,
    }


def civil_age(birth: dt.datetime, at: dt.datetime) -> int:
    age = at.year - birth.year
    if (at.month, at.day) < (birth.month, birth.day):
        age -= 1
    return age


def nominal_age(birth_local_iso: str, at_local_iso: str) -> int:
    """虚岁 (nominal/traditional age): 1 at birth, incrementing at each Lunar New Year."""
    birth = local_datetime(birth_local_iso)
    at = local_datetime(at_local_iso)
    birth_lunar_year = sxtwl_day(birth).getLunarYear()
    at_lunar_year = sxtwl_day(at).getLunarYear()
    return (at_lunar_year - birth_lunar_year) + 1


# ---------------------------------------------------------------------------------------------
# Embedded case corpus. See conformance/ziwei-temporal/README.md for what each case tests.
# ---------------------------------------------------------------------------------------------

CASES: list[dict[str, Any]] = [
    {"caseId": "acceptance-1991-02-01-male", "kind": "natal", "birth": "1991-02-01T19:45:00", "gender": "male"},
    {"caseId": "acceptance-1991-02-01-female-direction", "kind": "natal", "birth": "1991-02-01T19:45:00", "gender": "female"},
    {"caseId": "acceptance-1991-02-01-male-long-cycle", "kind": "long-cycle", "birth": "1991-02-01T19:45:00", "gender": "male"},
    {"caseId": "acceptance-1991-02-01-female-long-cycle", "kind": "long-cycle", "birth": "1991-02-01T19:45:00", "gender": "female"},
    {
        "caseId": "acceptance-1991-cycle-boundary-age-15",
        "kind": "cycle-boundary",
        "birth": "1991-02-01T19:45:00", "gender": "male",
        "before": "2006-01-31T23:59:00", "at": "2006-02-01T00:00:00", "after": "2006-02-01T00:01:00",
    },
    {
        "caseId": "acceptance-1991-civil-age-birthday-boundary",
        "kind": "age-boundary",
        "birth": "1991-02-01T19:45:00",
        # "at" is local midnight of the birthday-anniversary date, not the exact birth clock time
        # (19:45): civil_age() below compares (month, day) only, so the age transition genuinely
        # occurs at local midnight of the anniversary date, and this instant should say so exactly.
        "before": "2026-01-31T23:59:00", "at": "2026-02-01T00:00:00", "after": "2026-02-02T00:01:00",
    },
    {
        "caseId": "acceptance-1991-nominal-age-lunar-new-year-boundary",
        "kind": "age-boundary",
        "birth": "1991-02-01T19:45:00",
        "before": "2026-02-16T23:59:00", "at": "2026-02-17T00:00:00", "after": "2026-02-17T00:01:00",
    },
    {"caseId": "leap-month-1990-05-10-boundary", "kind": "natal", "birth": "1990-07-02T10:00:00", "gender": "male"},
    {
        "caseId": "gregorian-year-boundary-asia-ho-chi-minh",
        "kind": "boundary-pair",
        "before": "2025-12-31T23:59:00", "after": "2026-01-01T00:01:00",
    },
    {
        "caseId": "gregorian-month-boundary-asia-ho-chi-minh",
        "kind": "boundary-pair",
        "before": "2026-01-31T23:59:00", "after": "2026-02-01T00:01:00",
    },
    {
        "caseId": "civil-midnight-day-boundary-within-zi-hour",
        "kind": "boundary-pair",
        "before": "1991-02-01T23:50:00", "after": "1991-02-02T00:10:00",
    },
    {
        "caseId": "acceptance-1991-annual-2026-same-lunar-year-as-gregorian",
        "kind": "annual",
        "birth": "1991-02-01T19:45:00", "gender": "male", "target": "2026-06-15T12:00:00",
    },
    {
        "caseId": "acceptance-1991-annual-2026-january-before-lunar-new-year",
        "kind": "annual",
        "birth": "1991-02-01T19:45:00", "gender": "male", "target": "2026-01-15T12:00:00",
    },
    {
        "caseId": "acceptance-1991-annual-2026-lunar-new-year-boundary-before",
        "kind": "annual",
        "birth": "1991-02-01T19:45:00", "gender": "male", "target": "2026-02-16T23:59:00",
    },
    {
        "caseId": "acceptance-1991-annual-2026-lunar-new-year-boundary-after",
        "kind": "annual",
        "birth": "1991-02-01T19:45:00", "gender": "male", "target": "2026-02-17T00:01:00",
    },
    {
        # Regression guard for the `lunar_day < bureau` bug: an earlier version of ziwei_branch()
        # special-cased this region and returned the wrong palace for every one of these pairs
        # (e.g. bureau 6/day 1 returned 寅 instead of 酉). These are the mnemonic's own day-1
        # answer key for all five bureaus ("六五四三二,酉午亥辰丑") plus two more day<bureau
        # pairs, independently confirmed against RedSC1/ziwei_core's
        # ZiweiAndTianfuPlacer.placeZiweiAndTianfu -- see README.md "Critical fix: the
        # lunar_day < bureau region".
        "caseId": "ziwei-placement-day-less-than-bureau-regression",
        "kind": "ziwei-placement",
        "pairs": [[2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [5, 2], [6, 3]],
    },
]


def _minute_shift(iso_local: str, minutes: int) -> str:
    return (dt.datetime.fromisoformat(iso_local) + dt.timedelta(minutes=minutes)).isoformat(timespec="seconds")


ANNUAL_NATALS = {
    "a1991m": ("1991-02-01T19:45:00", "male"),
    "b1984f": ("1984-08-15T06:30:00", "female"),
    "c1990leapm": ("1990-07-12T10:00:00", "male"),
}

CASES += [
    {"caseId": f"annual-{key}-{year}", "kind": "annual", "birth": birth, "gender": gender, "target": f"{year}-06-15T12:00:00"}
    for key, (birth, gender) in ANNUAL_NATALS.items()
    for year in range(2024, 2036)
] + [
    {
        "caseId": f"annual-boundary-{year}-{side}",
        "kind": "annual",
        "birth": ANNUAL_NATALS["a1991m"][0], "gender": ANNUAL_NATALS["a1991m"][1],
        "target": _minute_shift(lunar_new_year_local(year), delta),
    }
    for year in (2024, 2025, 2033)
    for side, delta in (("before", -1), ("after", 1))
]


def compute_case(case: dict[str, Any]) -> dict[str, Any]:
    kind = case["kind"]
    if kind == "natal":
        return {"caseId": case["caseId"], "kind": kind, "facts": natal_chart(case["birth"], case["gender"])}

    if kind == "long-cycle":
        chart = natal_chart(case["birth"], case["gender"])
        return {
            "caseId": case["caseId"], "kind": kind,
            "facts": {
                "gender": case["gender"],
                "longCycleDirection": chart["longCycleDirection"],
                "fiveElementBureau": chart["fiveElementBureau"],
                "windows": long_cycle_windows(chart),
            },
        }

    if kind == "cycle-boundary":
        chart = natal_chart(case["birth"], case["gender"])
        windows = long_cycle_windows(chart)
        birth = local_datetime(case["birth"])

        def window_for(instant_iso: str) -> dict[str, Any]:
            at = local_datetime(instant_iso)
            age = civil_age(birth, at)
            window = next((w for w in windows if w["ageStart"] <= age <= w["ageEnd"]), None)
            if window is None:
                # Ages below the first decade's ageStart fall in the pre-decade ("童限"/childhood)
                # span this oracle does not model (RedSC1/ziwei_core assigns a distinct palace
                # here via a separate skip-pattern lookup table -- see README.md "Documented
                # assumptions" -- which this oracle does not attempt to independently verify).
                # Raise a clear, diagnosed error rather than let a bare StopIteration propagate.
                raise ValueError(
                    f"No long-cycle window covers civil age {age} at {instant_iso}: ages before "
                    f"the first decade (ageStart={windows[0]['ageStart']}) are the pre-decade "
                    "childhood span, which this oracle does not model -- see README.md."
                )
            return {"instant": instant_iso, "civilAge": age, "cycleIndex": window["cycleIndex"], "palaceId": window["palaceId"]}

        return {
            "caseId": case["caseId"], "kind": kind,
            "facts": {
                "windows": windows,
                "beforeBoundary": window_for(case["before"]),
                "atBoundary": window_for(case["at"]),
                "afterBoundary": window_for(case["after"]),
            },
        }

    if kind == "age-boundary":
        def ages(instant_iso: str) -> dict[str, Any]:
            birth = local_datetime(case["birth"])
            at = local_datetime(instant_iso)
            return {"instant": instant_iso, "civilAge": civil_age(birth, at), "nominalAge": nominal_age(case["birth"], instant_iso)}

        return {
            "caseId": case["caseId"], "kind": kind,
            "facts": {"before": ages(case["before"]), "at": ages(case["at"]), "after": ages(case["after"])},
        }

    if kind == "boundary-pair":
        def snapshot(instant_iso: str) -> dict[str, Any]:
            at = local_datetime(instant_iso)
            day = sxtwl_day(at)
            stem_idx, branch_idx = stem_branch_of_lunar_year(day.getLunarYear())
            return {
                "instant": instant_iso,
                "lunarDate": {"year": day.getLunarYear(), "month": day.getLunarMonth(), "day": day.getLunarDay(), "isLeapMonth": day.isLunarLeap()},
                "yearGanzhi": {"stemId": f"common.stem.{STEM_PINYIN[stem_idx]}", "branchId": f"common.branch.{BRANCH_PINYIN[branch_idx]}"},
                "hourBranchId": f"common.branch.{BRANCH_PINYIN[hour_branch_index(at.hour)]}",
            }

        return {"caseId": case["caseId"], "kind": kind, "facts": {"before": snapshot(case["before"]), "after": snapshot(case["after"])}}

    if kind == "annual":
        chart = natal_chart(case["birth"], case["gender"])
        return {"caseId": case["caseId"], "kind": kind, "facts": annual_layer(chart, case["target"], case["birth"], case["gender"])}

    if kind == "ziwei-placement":
        results = []
        for bureau, day in case["pairs"]:
            branch = ziwei_branch(bureau, day)
            results.append({
                "bureau": bureau,
                "day": day,
                "ziweiBranchId": f"common.branch.{BRANCH_PINYIN[branch]}",
                "tianfuBranchId": f"common.branch.{BRANCH_PINYIN[(4 - branch) % 12]}",
            })
        return {"caseId": case["caseId"], "kind": kind, "facts": {"results": results}}

    raise ValueError(f"Unknown case kind: {kind}")


def strip_internal(value: Any) -> Any:
    if isinstance(value, dict):
        return {k: strip_internal(v) for k, v in value.items() if k != "_internal"}
    if isinstance(value, list):
        return [strip_internal(v) for v in value]
    return value


def main() -> None:
    try:
        package_version = importlib_metadata.version("sxtwl")
    except importlib_metadata.PackageNotFoundError:
        package_version = None
    entries = [strip_internal(compute_case(case)) for case in CASES]
    output = {
        "schemaVersion": "ziwei-temporal-oracle.v1",
        "primaryCalculator": "extract-ziwei-temporal.py (original classical-methodology implementation)",
        "calendarSubstrate": {"package": "sxtwl", "version": package_version},
        "entries": entries,
    }
    json.dump(output, sys.stdout, indent=2, sort_keys=True, ensure_ascii=False)
    sys.stdout.write("\n")


if __name__ == "__main__":
    main()

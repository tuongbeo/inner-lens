#!/usr/bin/env python3
"""Extract factual Bazi temporal boundaries from the pinned `sxtwl` astronomical library.

This developer-only helper is invoked by sync-bazi-temporal-oracles.ts --write inside a
temporary virtual environment holding only the pinned `sxtwl` dependency. It deliberately
calls sxtwl's own documented entrypoints (getJieQiByYear, Day.fromSolar, Day.getYearGZ,
Day.getMonthGZ, Day.getDayGZ, Day.getHourGZ, Day.after) and emits only source facts: no
Inner Lens TypeScript is imported, `lunar-typescript` is never touched, and there is no
network or repository I/O beyond reading the `--cases` file and writing `--output`.

Independence note: sxtwl is a completely separate C++/SWIG astronomical implementation
from `lunar-typescript` (the library Inner Lens's own Bazi temporal calculator consumes).
A spot cross-check performed while building this extractor (168 solar-term instants across
2015-2030, sxtwl vs lunar-typescript) showed sub-30-second agreement (max observed 25s,
average ~14s) -- see the extractor.limitation note this script's caller records in the
committed fixture, and the Task 5 report, for the full methodology and numbers.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
from importlib import metadata as importlib_metadata
from pathlib import Path

import sxtwl

STEM_PINYIN = ["jia", "yi", "bing", "ding", "wu", "ji", "geng", "xin", "ren", "gui"]
BRANCH_PINYIN = [
    "zi", "chou", "yin", "mao", "chen", "si", "wu", "wei", "shen", "you", "xu", "hai",
]

# sxtwl.getJieQiByYear(year) returns a 25-entry tuple of jqIndex 3..23,0,1,2,3 (the
# trailing "3" repeats the following year's Li Chun). jqIndex is 0-23 with 0 = Dong Zhi
# (winter solstice); odd jqIndex values are the 12 "Jie" (节) that bound Bazi's month
# pillars, one of which (Li Chun, jqIndex 3) also bounds the year pillar. This mapping
# was derived empirically against known Li Chun instants and cross-checked against
# lunar-typescript's own Jie Qi table (see module docstring); it is not sxtwl-documented
# but is a fixed structural fact of the library, not an interpretation.
JIE_INDEX_BY_ID = {
    "xiao-han": 1,
    "li-chun": 3,
    "jing-zhe": 5,
    "qing-ming": 7,
    "li-xia": 9,
    "mang-zhong": 11,
    "xiao-shu": 13,
    "li-qiu": 15,
    "bai-lu": 17,
    "han-lu": 19,
    "li-dong": 21,
    "da-xue": 23,
}

CST = dt.timezone(dt.timedelta(hours=8))
FIXED_OFFSET_MINUTES = {
    "Asia/Shanghai": 480,
    "Asia/Ho_Chi_Minh": 420,
    "UTC": 0,
}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument("--cases", required=True)
    parser.add_argument("--output", required=True)
    parser.add_argument("--revision", required=True, help="Pinned sxtwl_cpp git revision this run is expected to represent (documentation only; not fetched).")
    parser.add_argument("--expected-package-version", required=True)
    return parser.parse_args()


def stem_id(tg: int) -> str:
    return f"common.stem.{STEM_PINYIN[tg]}"


def branch_id(dz: int) -> str:
    return f"common.branch.{BRANCH_PINYIN[dz]}"


def gz_ids(gz: object) -> dict[str, str]:
    return {"stemId": stem_id(gz.tg), "branchId": branch_id(gz.dz)}


def round_to_second(instant: dt.datetime) -> dt.datetime:
    """Round a UTC-aware instant to the nearest whole second (banker's-free: >=500ms rounds up)."""
    rounded = instant.replace(microsecond=0)
    if instant.microsecond >= 500_000:
        rounded += dt.timedelta(seconds=1)
    return rounded


def iso_z(instant: dt.datetime) -> str:
    return instant.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def jie_qi_utc_instant(year: int, jie_id: str) -> dt.datetime:
    """The exact astronomical instant of one Jie boundary, as a rounded UTC instant.

    sxtwl.JD2DD decodes its internal `jd` field into China Standard Time (UTC+8) wall-clock
    components -- verified by reconstructing the same Y/M/D/h/m/s from the raw `jd` via the
    standard Julian Date algorithm assuming UT, which reproduces JD2DD's own output exactly,
    and separately by cross-checking against lunar-typescript's independently computed CST
    instant for the same term (see module docstring). Converting that CST-labeled instant to
    UTC is therefore a location-neutral timezone conversion, not an astronomical claim.
    """
    target_index = JIE_INDEX_BY_ID[jie_id]
    entries = sxtwl.getJieQiByYear(year)
    for entry in entries:
        if entry.jqIndex == target_index:
            components = sxtwl.JD2DD(entry.jd)
            cst_instant = dt.datetime(
                int(components.Y), int(components.M), int(components.D), tzinfo=CST
            ) + dt.timedelta(hours=components.h, minutes=components.m, seconds=components.s)
            return round_to_second(cst_instant.astimezone(dt.timezone.utc))
    raise ValueError(f"getJieQiByYear({year}) did not contain jqIndex {target_index} for {jie_id}")


def pillar_for_cst_date(cst_date: dt.date, boundary_role: str) -> dict[str, str]:
    day = sxtwl.Day.fromSolar(cst_date.year, cst_date.month, cst_date.day)
    gz = day.getYearGZ(False) if boundary_role == "year-pillar" else day.getMonthGZ()
    return gz_ids(gz)


def extract_jie_boundary(case: dict[str, object]) -> dict[str, object]:
    year = int(case["year"])  # type: ignore[arg-type]
    jie_id = str(case["jieId"])
    boundary_role = str(case["boundaryRole"])

    at_instant = jie_qi_utc_instant(year, jie_id)
    before_instant = at_instant - dt.timedelta(seconds=1)
    after_instant = at_instant + dt.timedelta(seconds=1)

    # sxtwl.Day carries no time-of-day, only a calendar date: Day.fromSolar(...).getYearGZ /
    # .getMonthGZ resolve the pillar for that WHOLE CST calendar date via sxtwl's own internal
    # reference instant for the day, so subtracting a single second from `at_instant` almost
    # never crosses to a different CST calendar date (the Jie essentially never lands within
    # 1s of CST midnight) and would silently return the *same* (post-boundary) pillar. The
    # unambiguously pre-boundary pillar instead comes from the CST calendar date one full day
    # earlier -- always still within the preceding solar month/year, since consecutive Jie
    # boundaries are ~15 (month) or ~365 (year) days apart, never <1 day.
    at_cst_date = at_instant.astimezone(CST).date()
    before_cst_date = at_cst_date - dt.timedelta(days=1)

    return {
        "atInstant": iso_z(at_instant),
        "beforeInstant": iso_z(before_instant),
        "afterInstant": iso_z(after_instant),
        "pillarAtBoundary": pillar_for_cst_date(at_cst_date, boundary_role),
        "pillarBeforeBoundary": pillar_for_cst_date(before_cst_date, boundary_role),
    }


def extract_day_boundary(case: dict[str, object]) -> dict[str, object]:
    local_date = str(case["localDate"])
    local_hour = int(case["localHour"])  # type: ignore[arg-type]
    local_minute = int(case["localMinute"])  # type: ignore[arg-type]
    timezone_id = str(case["timezone"])
    year, month, day = (int(part) for part in local_date.split("-"))

    offset = dt.timezone(dt.timedelta(minutes=FIXED_OFFSET_MINUTES[timezone_id]))
    local_instant = dt.datetime(year, month, day, local_hour, local_minute, tzinfo=offset)

    base_day = sxtwl.Day.fromSolar(year, month, day)
    civil_midnight_day_pillar = gz_ids(base_day.getDayGZ())
    if local_hour >= 23:
        zi_hour_start_day_pillar = gz_ids(base_day.after(1).getDayGZ())
    else:
        zi_hour_start_day_pillar = civil_midnight_day_pillar

    return {
        "instant": iso_z(local_instant.astimezone(dt.timezone.utc)),
        "civilMidnightDayPillar": civil_midnight_day_pillar,
        "ziHourStartDayPillar": zi_hour_start_day_pillar,
        "hourPillarEarlyLateZiSplit": gz_ids(base_day.getHourGZ(local_hour, True)),
        "hourPillarSingleZi": gz_ids(base_day.getHourGZ(local_hour, False)),
    }


def extract_luck_direction(case: dict[str, object]) -> dict[str, object]:
    year = int(case["year"])  # type: ignore[arg-type]
    gender = str(case["gender"])
    # July 1 always falls strictly between one year's Li Chun and the next, so it is a
    # safe probe date for "the Bazi year-pillar stem in effect during calendar year `year`"
    # without re-deriving the exact Li Chun instant here.
    day = sxtwl.Day.fromSolar(year, 7, 1)
    gz = day.getYearGZ(False)
    return {
        "yearStem": gz_ids(gz),
        "yearStemPolarity": "yang" if gz.tg % 2 == 0 else "yin",
        "gender": gender,
    }


EXTRACTORS = {
    "jie-boundary": extract_jie_boundary,
    "day-boundary": extract_day_boundary,
    "luck-direction": extract_luck_direction,
}


def main() -> int:
    args = parse_args()
    installed_version = importlib_metadata.version("sxtwl")
    if installed_version != args.expected_package_version:
        raise SystemExit(
            f"Installed sxtwl {installed_version} does not match expected pin {args.expected_package_version}"
        )

    cases = json.loads(Path(args.cases).read_text(encoding="utf-8"))
    if not isinstance(cases, list):
        raise ValueError("cases must be a JSON array")

    entries = []
    for case in cases:
        kind = str(case["kind"])
        extractor = EXTRACTORS.get(kind)
        if extractor is None:
            raise ValueError(f"Unsupported case kind: {kind}")
        entries.append({
            "caseId": case["caseId"],
            "kind": kind,
            "facts": extractor(case),
        })

    output = {
        "sourceRevision": args.revision,
        "extractorEnvironment": {
            "python": "3.11",
            "sxtwlPackageVersion": installed_version,
        },
        "entries": entries,
    }
    Path(args.output).write_text(
        json.dumps(output, ensure_ascii=False, indent=2, sort_keys=True) + "\n",
        encoding="utf-8",
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

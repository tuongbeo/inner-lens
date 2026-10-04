#!/usr/bin/env python3
"""Extract factual Liuyao fields from exact detached upstream checkouts.

This developer-only helper is invoked by sync-liuyao-oracles.ts --write inside a
temporary virtual environment. It deliberately calls each upstream's documented
entrypoint (Yaomancy cast_chart/build_reading/compute_four_pillars and Bopo
Najia.compile), emits only source facts, and performs no network or repository I/O.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import sys
from pathlib import Path


ANCHOR_CAST_AT = "2026-06-29T14:30:00+08:00"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument("--yaomancy", required=True)
    parser.add_argument("--bopo", required=True)
    parser.add_argument("--cases", required=True)
    parser.add_argument("--output", required=True)
    return parser.parse_args()


def iso_components(value: str) -> tuple[int, int, int, int, int, int]:
    parsed = dt.datetime.fromisoformat(value.replace("Z", "+00:00"))
    offset = parsed.utcoffset()
    if offset is None:
        raise ValueError(f"castAt must contain an explicit UTC offset: {value}")
    return (
        parsed.year,
        parsed.month,
        parsed.day,
        parsed.hour,
        parsed.minute,
        int(offset.total_seconds() // 60),
    )


def moving_map(lines: list[int]) -> dict[int, str]:
    return {
        index + 1: "老阴" if value == 6 else "老阳"
        for index, value in enumerate(lines)
        if value in (6, 9)
    }


def primary_bits(lines: list[int]) -> str:
    return "".join("1" if value in (7, 9) else "0" for value in lines)


def changed_bits(lines: list[int]) -> str | None:
    if not any(value in (6, 9) for value in lines):
        return None
    return "".join(
        "1" if value in (6, 7) else "0"
        for value in lines
    )


def raw_primary_chart(chart: object) -> dict[str, object]:
    return {
        "bits": chart.bits,
        "name": chart.name,
        "palace": chart.palace,
        "palaceWuxing": chart.palace_wuxing,
        "guaType": chart.gua_type,
        "worldLine": chart.shi_pos,
        "responseLine": chart.ying_pos,
        "lines": [
            {
                "position": yao.position,
                "yinYang": yao.yin_yang,
                "gan": yao.gan,
                "zhi": yao.zhi,
                "wuxing": yao.wuxing,
                "liuqin": yao.liuqin,
                "liushen": yao.liushen,
                "shiying": yao.shiying,
            }
            for yao in chart.yaos
        ],
    }


def raw_changed_chart(chart: object | None) -> dict[str, object] | None:
    if chart is None:
        return None
    return {
        "bits": chart.bits,
        "name": chart.name,
        "palace": chart.palace,
        "palaceWuxing": chart.palace_wuxing,
        "guaType": chart.gua_type,
        "worldLine": chart.shi_pos,
        "responseLine": chart.ying_pos,
        "lines": [
            {
                "position": yao.position,
                "yinYang": yao.yin_yang,
                "gan": yao.gan,
                "zhi": yao.zhi,
                "wuxing": yao.wuxing,
                "liuqin": yao.liuqin,
            }
            for yao in chart.yaos
        ],
    }


def extract_yaomancy(cases: list[dict[str, object]]) -> list[dict[str, object]]:
    from liuyao import build_reading, cast_chart, compute_four_pillars
    from liuyao.analysis import force_entry
    from liuyao.hexagram import find_fushen

    entries: list[dict[str, object]] = []
    for case in cases:
        lines = list(case["lines"])
        cast_at = str(case.get("castAt") or ANCHOR_CAST_AT)
        year, month, day, hour, minute, offset = iso_components(cast_at)
        pillars = compute_four_pillars(
            year,
            month,
            day,
            hour,
            minute,
            tz_offset_minutes=offset,
        )
        bits = primary_bits(lines)
        moves = moving_map(lines)
        chart = cast_chart(bits, pillars.day.gan)
        changed_binary = changed_bits(lines)
        changed = cast_chart(changed_binary, pillars.day.gan) if changed_binary else None
        hidden = []
        for relation in ("父母", "兄弟", "子孙", "妻财", "官鬼"):
            yao = find_fushen(chart, relation, pillars.day.gan)
            if yao is not None:
                hidden.append({
                    "sourcePosition": yao.position,
                    "gan": yao.gan,
                    "zhi": yao.zhi,
                    "wuxing": yao.wuxing,
                    "liuqin": yao.liuqin,
                })
        hidden.sort(key=lambda row: (int(row["sourcePosition"]), str(row["liuqin"])))

        # Documented structured-output entrypoint; its line flags are source facts.
        reading = build_reading(
            category="财运",
            text=str(case["caseId"]),
            bits=bits,
            moving=moves,
            four_pillars=pillars,
        )

        strength = None
        ganzhi = None
        if case.get("castAt") is not None:
            strength = []
            move_positions = set(moves)
            for yao, raw_line in zip(chart.yaos, reading["primary"]["lines"]):
                force = force_entry(
                    chart,
                    yao.position,
                    yao.liuqin,
                    pillars.month.zhi,
                    pillars.day.zhi,
                    pillars.xunkong,
                    move_positions,
                    changed,
                )
                flags = raw_line["flags"]
                strength.append({
                    "position": yao.position,
                    "monthSupported": force.de_ling,
                    "monthBroken": flags["月破"],
                    "daySupported": force.de_ri,
                    "dayClashed": flags["日冲"],
                    "void": flags["旬空"],
                })
            ganzhi = {
                "year": str(pillars.year),
                "month": str(pillars.month),
                "day": str(pillars.day),
                "hour": str(pillars.hour),
                "voidBranches": [
                    "子丑寅卯辰巳午未申酉戌亥"[pillars.xunkong[0]],
                    "子丑寅卯辰巳午未申酉戌亥"[pillars.xunkong[1]],
                ],
            }

        entries.append({
            "caseId": case["caseId"],
            "primary": raw_primary_chart(chart),
            "hidden": hidden,
            "changed": raw_changed_chart(changed),
            "ganzhi": ganzhi,
            "strength": strength,
        })
    return entries


def bopo_generation(shiy: tuple[int, int, int]) -> str:
    world, _response, index = shiy
    if index == 6:
        if world == 6:
            return "本宫"
        if world == 4:
            return "游魂"
        if world == 3:
            return "归魂"
    labels = {1: "一世", 2: "二世", 3: "三世", 4: "四世", 5: "五世"}
    if world not in labels:
        raise ValueError(f"Unsupported Bopo world/generation tuple: {shiy}")
    return labels[world]


def extract_bopo(cases: list[dict[str, object]]) -> list[dict[str, object]]:
    from najia import Najia
    from najia.const import GUA5, GUAS, XING5
    from najia.utils import GZ5X, get_najia

    entries: list[dict[str, object]] = []
    for case in cases:
        lines = list(case["lines"])
        params = [{7: 1, 8: 2, 9: 3, 6: 4}[value] for value in lines]
        cast_at = str(case.get("castAt") or ANCHOR_CAST_AT)

        # Public compiler used by the documented CLI entrypoint.
        compiled = Najia(0).compile(params=params, date=cast_at)
        data = compiled.data
        bits = data["mark"]
        najia = list(get_najia(bits))
        qin6 = list(data["qin6"])
        shiy = tuple(data["shiy"])
        gong_index = GUAS.index(data["gong"])
        palace_wuxing = XING5[int(GUA5[gong_index])]

        primary_lines = []
        for index, (najia_value, relation, spirit) in enumerate(
            zip(najia, qin6, data["god6"])
        ):
            position = index + 1
            primary_lines.append({
                "position": position,
                "yinYang": "阳" if bits[index] == "1" else "阴",
                "gan": najia_value[0],
                "zhi": najia_value[1],
                "wuxing": GZ5X(najia_value)[-1],
                "liuqin": relation,
                "liushen": spirit,
                "shiying": "世" if position == shiy[0] else ("应" if position == shiy[1] else None),
            })

        hidden = []
        if data["hide"] is not None:
            # Bopo derives seat from a set difference. Normalize that source
            # collection explicitly so interpreter hash-order cannot affect fixtures.
            for seat in sorted(set(data["hide"]["seat"])):
                najia_value = data["hide"]["qinx"][seat]
                hidden.append({
                    "sourcePosition": seat + 1,
                    "gan": najia_value[0],
                    "zhi": najia_value[1],
                    "wuxing": najia_value[2],
                    "liuqin": data["hide"]["qin6"][seat],
                })

        changed = None
        if data["bian"] is not None:
            bian = data["bian"]
            changed_najia = list(get_najia(bian["mark"]))
            changed_qin6 = list(bian["qin6"])
            changed = {
                "bits": bian["mark"],
                "name": bian["name"],
                "palace": bian["gong"],
                "lines": [
                    {
                        "position": index + 1,
                        "yinYang": "阳" if bian["mark"][index] == "1" else "阴",
                        "gan": najia_value[0],
                        "zhi": najia_value[1],
                        "wuxing": GZ5X(najia_value)[-1],
                        "liuqin": changed_qin6[index],
                    }
                    for index, najia_value in enumerate(changed_najia)
                ],
            }

        ganzhi = None
        if case.get("castAt") is not None:
            gz = data["lunar"]["gz"]
            void = data["lunar"]["xkong"]
            ganzhi = {
                "year": gz["year"],
                "month": gz["month"],
                "day": gz["day"],
                "hour": gz["hour"],
                "voidBranches": list(void),
            }

        entries.append({
            "caseId": case["caseId"],
            "primary": {
                "bits": bits,
                "name": data["name"],
                "palace": data["gong"],
                "palaceWuxing": palace_wuxing,
                "guaType": bopo_generation(shiy),
                "worldLine": shiy[0],
                "responseLine": shiy[1],
                "lines": primary_lines,
            },
            "hidden": hidden,
            "changed": changed,
            "ganzhi": ganzhi,
            "strength": None,
        })
    return entries


def main() -> int:
    args = parse_args()
    yaomancy_path = str(Path(args.yaomancy).resolve())
    bopo_path = str(Path(args.bopo).resolve())
    sys.path.insert(0, bopo_path)
    sys.path.insert(0, yaomancy_path)

    cases = json.loads(Path(args.cases).read_text(encoding="utf-8"))
    if not isinstance(cases, list):
        raise ValueError("cases must be a JSON array")

    output = {
        "yaomancy": extract_yaomancy(cases),
        "bopo": extract_bopo(cases),
    }
    Path(args.output).write_text(
        json.dumps(output, ensure_ascii=False, indent=2, sort_keys=True) + "\n",
        encoding="utf-8",
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

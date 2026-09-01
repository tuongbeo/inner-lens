import type { CanonicalId } from "../../../standards/canonical-id.js";
import type { SourceRef } from "../../../standards/types.js";

export interface LiuyaoNajiaStemTables {
  readonly sourceId: "yaomancy-liuyao-engine";
  readonly revision: "53291663a4c733c4cbdfa174a8d3075475c07fd3";
  readonly sourceHash: "cc14eb94b3d1c5191f214b814e65801ace945bcbe41f54a7aef43fb5602ffb8e";
  readonly provenance: readonly Readonly<SourceRef>[];
  readonly stemIdsByTrigram: Readonly<Record<string, readonly CanonicalId[]>>;
}

function deepFreeze<T>(value: T, seen: WeakSet<object> = new WeakSet()): T {
  if (typeof value !== "object" || value === null) return value;
  const object = value as object;
  if (seen.has(object)) return value;
  seen.add(object);
  for (const child of Object.values(object)) deepFreeze(child, seen);
  return Object.freeze(value);
}

const generatedNajiaStemTables = {
  "provenance": [
    {
      "locator": "liuyao/hexagram.py:NAJIA",
      "note": "Pinned Jingfang Najia inner/outer heavenly-stem table; all 48 paired branches are cross-checked against the separately pinned YiGram tables.",
      "revision": "53291663a4c733c4cbdfa174a8d3075475c07fd3",
      "sourceId": "yaomancy-liuyao-engine"
    }
  ],
  "revision": "53291663a4c733c4cbdfa174a8d3075475c07fd3",
  "sourceHash": "cc14eb94b3d1c5191f214b814e65801ace945bcbe41f54a7aef43fb5602ffb8e",
  "sourceId": "yaomancy-liuyao-engine",
  "stemIdsByTrigram": {
    "liuyao.trigram.dui": [
      "common.stem.ding",
      "common.stem.ding",
      "common.stem.ding",
      "common.stem.ding",
      "common.stem.ding",
      "common.stem.ding"
    ],
    "liuyao.trigram.gen": [
      "common.stem.bing",
      "common.stem.bing",
      "common.stem.bing",
      "common.stem.bing",
      "common.stem.bing",
      "common.stem.bing"
    ],
    "liuyao.trigram.kan": [
      "common.stem.wu",
      "common.stem.wu",
      "common.stem.wu",
      "common.stem.wu",
      "common.stem.wu",
      "common.stem.wu"
    ],
    "liuyao.trigram.kun": [
      "common.stem.yi",
      "common.stem.yi",
      "common.stem.yi",
      "common.stem.gui",
      "common.stem.gui",
      "common.stem.gui"
    ],
    "liuyao.trigram.li": [
      "common.stem.ji",
      "common.stem.ji",
      "common.stem.ji",
      "common.stem.ji",
      "common.stem.ji",
      "common.stem.ji"
    ],
    "liuyao.trigram.qian": [
      "common.stem.jia",
      "common.stem.jia",
      "common.stem.jia",
      "common.stem.ren",
      "common.stem.ren",
      "common.stem.ren"
    ],
    "liuyao.trigram.xun": [
      "common.stem.xin",
      "common.stem.xin",
      "common.stem.xin",
      "common.stem.xin",
      "common.stem.xin",
      "common.stem.xin"
    ],
    "liuyao.trigram.zhen": [
      "common.stem.geng",
      "common.stem.geng",
      "common.stem.geng",
      "common.stem.geng",
      "common.stem.geng",
      "common.stem.geng"
    ]
  }
} as unknown as LiuyaoNajiaStemTables;

export const liuyaoNajiaStemTables = deepFreeze(generatedNajiaStemTables);

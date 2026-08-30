import { parseCanonicalId, type CanonicalId } from "../../standards/canonical-id.js";
import type { SourceRef } from "../../standards/types.js";
import { freezeSourceRefs } from "./provenance.js";

const SPIRIT_IDS = Object.freeze([
  parseCanonicalId("liuyao.spirit.qinglong"),
  parseCanonicalId("liuyao.spirit.zhuque"),
  parseCanonicalId("liuyao.spirit.gouchen"),
  parseCanonicalId("liuyao.spirit.tengshe"),
  parseCanonicalId("liuyao.spirit.baihu"),
  parseCanonicalId("liuyao.spirit.xuanwu"),
]);

const START_INDEX_BY_DAY_STEM: Readonly<Record<string, number>> = Object.freeze({
  "common.stem.jia": 0,
  "common.stem.yi": 0,
  "common.stem.bing": 1,
  "common.stem.ding": 1,
  "common.stem.wu": 2,
  "common.stem.ji": 3,
  "common.stem.geng": 4,
  "common.stem.xin": 4,
  "common.stem.ren": 5,
  "common.stem.gui": 5,
});

export const sixSpiritSourceRefs: readonly Readonly<SourceRef>[] = freezeSourceRefs([{
  sourceId: "yaomancy-liuyao-engine",
  revision: "53291663a4c733c4cbdfa174a8d3075475c07fd3",
  locator: "liuyao/hexagram.py:44,113-115,168-185",
  note: "Pinned Six Spirits order, day-stem starting table, and bottom-to-top rotation.",
}]);

/** Return the six bottom-to-top spirit IDs for an explicit day stem. */
export function spiritSequence(dayStemId: CanonicalId): readonly CanonicalId[] {
  const start = START_INDEX_BY_DAY_STEM[dayStemId];
  if (start === undefined) throw new Error(`Unsupported Liuyao day stem for Six Spirits: ${dayStemId}`);
  return Object.freeze(
    Array.from({ length: 6 }, (_, offset) => SPIRIT_IDS[(start + offset) % SPIRIT_IDS.length]!),
  );
}

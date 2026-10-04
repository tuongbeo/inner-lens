import { parseCanonicalId, type CanonicalId } from "../../standards/canonical-id.js";

export type BaziTableReviewStatus = "source-checked" | "proposed";

export interface BaziRelationPattern {
  readonly relationId: CanonicalId;
  readonly participantIds: readonly CanonicalId[];
  /** Traditional element association; it does not prove that a transformation occurred. */
  readonly associatedElementId: CanonicalId | null;
  readonly reviewStatus: BaziTableReviewStatus;
}

function deepFreeze<T>(value: T, seen: WeakSet<object> = new WeakSet()): T {
  if (typeof value !== "object" || value === null) return value;
  const object = value as object;
  if (seen.has(object)) return value;
  seen.add(object);
  for (const child of Object.values(object)) deepFreeze(child, seen);
  return Object.freeze(value);
}

const id = (value: string): CanonicalId => parseCanonicalId(value);

function relationPattern(
  relation: string,
  participants: readonly string[],
  associatedElement: string | null = null,
  reviewStatus: BaziTableReviewStatus = "source-checked",
): BaziRelationPattern {
  return {
    relationId: id(`bazi.relation.${relation}`),
    participantIds: participants.map(id),
    associatedElementId: associatedElement === null ? null : id(associatedElement),
    reviewStatus,
  };
}

/**
 * Exhaustive, runtime-independent Bazi lookup data.
 *
 * The tables are copied into TypeScript rather than loaded from OMDS YAML at runtime. The
 * Jinchenma revision supplies Ten-God, hidden-stem, stem-combination, branch-combination,
 * clash, trine, punishment, harm, and five-element control-cycle evidence. The exact
 * lunar-typescript release supplies the 60 Jiazi -> 30 Nayin mapping. 六破 is required by
 * the Inner Lens method contract but absent from the pinned Jinchenma reference, so that
 * family remains explicitly proposed.
 */
export const baziStaticTables = deepFreeze({
  sourceLocks: {
    jinchenma: {
      sourceId: "jinchenma94-bazi-skill",
      revision: "112a5d84cd1a001a0038cafca3be68d93e4c0cc9",
      locator: "references/wuxing-tables.md#天干五合,#地支关系,#十神定义及生克关系,#五行生克,#地支藏干表",
    },
    lunarTypescript: {
      sourceId: "lunar-typescript-calendar",
      version: "1.8.6",
      integrity: "sha512-5Eo4T/cnuXfrgO4k5LCpOGHIUOuz5hCF/IfNv0T29WY2shR36Hiz+ecN9WjnUuxUKhql9gbOkPaQoqLFKtPRNA==",
      tagRevision: "0f3e95d15e31f1a7c7b93d624542649347328a20",
      packageGitHead: "a376ec2b8fd1b3069e24c92801bab8707fccd49d",
    },
    destructionGap: {
      sourceId: "jinchenma94-bazi-skill",
      revision: "112a5d84cd1a001a0038cafca3be68d93e4c0cc9",
      locator: "references/wuxing-tables.md#地支关系",
      missingFromPinnedReference: true,
      reviewStatus: "proposed" as const,
      note: "The pinned reference does not enumerate 六破; the required pair table is isolated as proposed and must not be promoted to source-checked without a reviewed source.",
    },
  },
  hiddenStemDefinitionIdByBranch: {
    "common.branch.zi": id("bazi.hidden-stems.zi"),
    "common.branch.chou": id("bazi.hidden-stems.chou"),
    "common.branch.yin": id("bazi.hidden-stems.yin"),
    "common.branch.mao": id("bazi.hidden-stems.mao"),
    "common.branch.chen": id("bazi.hidden-stems.chen"),
    "common.branch.si": id("bazi.hidden-stems.si"),
    "common.branch.wu": id("bazi.hidden-stems.wu"),
    "common.branch.wei": id("bazi.hidden-stems.wei"),
    "common.branch.shen": id("bazi.hidden-stems.shen"),
    "common.branch.you": id("bazi.hidden-stems.you"),
    "common.branch.xu": id("bazi.hidden-stems.xu"),
    "common.branch.hai": id("bazi.hidden-stems.hai"),
  } satisfies Record<string, CanonicalId>,
  hiddenStemsByBranch: {
    "common.branch.zi": [id("common.stem.gui")],
    "common.branch.chou": [id("common.stem.ji"), id("common.stem.gui"), id("common.stem.xin")],
    "common.branch.yin": [id("common.stem.jia"), id("common.stem.bing"), id("common.stem.wu")],
    "common.branch.mao": [id("common.stem.yi")],
    "common.branch.chen": [id("common.stem.wu"), id("common.stem.yi"), id("common.stem.gui")],
    "common.branch.si": [id("common.stem.bing"), id("common.stem.geng"), id("common.stem.wu")],
    "common.branch.wu": [id("common.stem.ding"), id("common.stem.ji")],
    "common.branch.wei": [id("common.stem.ji"), id("common.stem.ding"), id("common.stem.yi")],
    "common.branch.shen": [id("common.stem.geng"), id("common.stem.ren"), id("common.stem.wu")],
    "common.branch.you": [id("common.stem.xin")],
    "common.branch.xu": [id("common.stem.wu"), id("common.stem.xin"), id("common.stem.ding")],
    "common.branch.hai": [id("common.stem.ren"), id("common.stem.jia")],
  } satisfies Record<string, readonly CanonicalId[]>,
  nayinIdByLabel: {
    "海中金": id("bazi.nayin.sea-gold"),
    "炉中火": id("bazi.nayin.furnace-fire"),
    "大林木": id("bazi.nayin.great-forest-wood"),
    "路旁土": id("bazi.nayin.roadside-earth"),
    "剑锋金": id("bazi.nayin.sword-edge-gold"),
    "山头火": id("bazi.nayin.mountaintop-fire"),
    "涧下水": id("bazi.nayin.ravine-water"),
    "城头土": id("bazi.nayin.city-wall-earth"),
    "白蜡金": id("bazi.nayin.white-wax-gold"),
    "杨柳木": id("bazi.nayin.willow-wood"),
    "泉中水": id("bazi.nayin.spring-water"),
    "屋上土": id("bazi.nayin.rooftop-earth"),
    "霹雳火": id("bazi.nayin.thunderbolt-fire"),
    "松柏木": id("bazi.nayin.pine-cypress-wood"),
    "长流水": id("bazi.nayin.long-flowing-water"),
    "沙中金": id("bazi.nayin.sand-gold"),
    "山下火": id("bazi.nayin.mountain-foot-fire"),
    "平地木": id("bazi.nayin.flatland-wood"),
    "壁上土": id("bazi.nayin.wall-earth"),
    "金箔金": id("bazi.nayin.gold-foil-gold"),
    "覆灯火": id("bazi.nayin.lamp-fire"),
    "天河水": id("bazi.nayin.heavenly-river-water"),
    "大驿土": id("bazi.nayin.courier-station-earth"),
    "钗钏金": id("bazi.nayin.hairpin-bracelet-gold"),
    "桑柘木": id("bazi.nayin.mulberry-wood"),
    "大溪水": id("bazi.nayin.great-stream-water"),
    "沙中土": id("bazi.nayin.sand-earth"),
    "天上火": id("bazi.nayin.heavenly-fire"),
    "石榴木": id("bazi.nayin.pomegranate-wood"),
    "大海水": id("bazi.nayin.ocean-water"),
  } satisfies Record<string, CanonicalId>,
  nayinByGanzhi: {
    "甲子": id("bazi.nayin.sea-gold"), "乙丑": id("bazi.nayin.sea-gold"),
    "丙寅": id("bazi.nayin.furnace-fire"), "丁卯": id("bazi.nayin.furnace-fire"),
    "戊辰": id("bazi.nayin.great-forest-wood"), "己巳": id("bazi.nayin.great-forest-wood"),
    "庚午": id("bazi.nayin.roadside-earth"), "辛未": id("bazi.nayin.roadside-earth"),
    "壬申": id("bazi.nayin.sword-edge-gold"), "癸酉": id("bazi.nayin.sword-edge-gold"),
    "甲戌": id("bazi.nayin.mountaintop-fire"), "乙亥": id("bazi.nayin.mountaintop-fire"),
    "丙子": id("bazi.nayin.ravine-water"), "丁丑": id("bazi.nayin.ravine-water"),
    "戊寅": id("bazi.nayin.city-wall-earth"), "己卯": id("bazi.nayin.city-wall-earth"),
    "庚辰": id("bazi.nayin.white-wax-gold"), "辛巳": id("bazi.nayin.white-wax-gold"),
    "壬午": id("bazi.nayin.willow-wood"), "癸未": id("bazi.nayin.willow-wood"),
    "甲申": id("bazi.nayin.spring-water"), "乙酉": id("bazi.nayin.spring-water"),
    "丙戌": id("bazi.nayin.rooftop-earth"), "丁亥": id("bazi.nayin.rooftop-earth"),
    "戊子": id("bazi.nayin.thunderbolt-fire"), "己丑": id("bazi.nayin.thunderbolt-fire"),
    "庚寅": id("bazi.nayin.pine-cypress-wood"), "辛卯": id("bazi.nayin.pine-cypress-wood"),
    "壬辰": id("bazi.nayin.long-flowing-water"), "癸巳": id("bazi.nayin.long-flowing-water"),
    "甲午": id("bazi.nayin.sand-gold"), "乙未": id("bazi.nayin.sand-gold"),
    "丙申": id("bazi.nayin.mountain-foot-fire"), "丁酉": id("bazi.nayin.mountain-foot-fire"),
    "戊戌": id("bazi.nayin.flatland-wood"), "己亥": id("bazi.nayin.flatland-wood"),
    "庚子": id("bazi.nayin.wall-earth"), "辛丑": id("bazi.nayin.wall-earth"),
    "壬寅": id("bazi.nayin.gold-foil-gold"), "癸卯": id("bazi.nayin.gold-foil-gold"),
    "甲辰": id("bazi.nayin.lamp-fire"), "乙巳": id("bazi.nayin.lamp-fire"),
    "丙午": id("bazi.nayin.heavenly-river-water"), "丁未": id("bazi.nayin.heavenly-river-water"),
    "戊申": id("bazi.nayin.courier-station-earth"), "己酉": id("bazi.nayin.courier-station-earth"),
    "庚戌": id("bazi.nayin.hairpin-bracelet-gold"), "辛亥": id("bazi.nayin.hairpin-bracelet-gold"),
    "壬子": id("bazi.nayin.mulberry-wood"), "癸丑": id("bazi.nayin.mulberry-wood"),
    "甲寅": id("bazi.nayin.great-stream-water"), "乙卯": id("bazi.nayin.great-stream-water"),
    "丙辰": id("bazi.nayin.sand-earth"), "丁巳": id("bazi.nayin.sand-earth"),
    "戊午": id("bazi.nayin.heavenly-fire"), "己未": id("bazi.nayin.heavenly-fire"),
    "庚申": id("bazi.nayin.pomegranate-wood"), "辛酉": id("bazi.nayin.pomegranate-wood"),
    "壬戌": id("bazi.nayin.ocean-water"), "癸亥": id("bazi.nayin.ocean-water"),
  } satisfies Record<string, CanonicalId>,
  relations: {
    branchCombinations: [
      relationPattern("combination", ["common.branch.zi", "common.branch.chou"], "common.element.earth"),
      relationPattern("combination", ["common.branch.yin", "common.branch.hai"], "common.element.wood"),
      relationPattern("combination", ["common.branch.mao", "common.branch.xu"], "common.element.fire"),
      relationPattern("combination", ["common.branch.chen", "common.branch.you"], "common.element.metal"),
      relationPattern("combination", ["common.branch.si", "common.branch.shen"], "common.element.water"),
      relationPattern("combination", ["common.branch.wu", "common.branch.wei"]),
    ],
    branchClashes: [
      relationPattern("clash", ["common.branch.zi", "common.branch.wu"]),
      relationPattern("clash", ["common.branch.chou", "common.branch.wei"]),
      relationPattern("clash", ["common.branch.yin", "common.branch.shen"]),
      relationPattern("clash", ["common.branch.mao", "common.branch.you"]),
      relationPattern("clash", ["common.branch.chen", "common.branch.xu"]),
      relationPattern("clash", ["common.branch.si", "common.branch.hai"]),
    ],
    branchPunishments: [
      relationPattern("punishment", ["common.branch.yin", "common.branch.si", "common.branch.shen"]),
      relationPattern("punishment", ["common.branch.chou", "common.branch.xu", "common.branch.wei"]),
      relationPattern("punishment", ["common.branch.zi", "common.branch.mao"]),
      relationPattern("punishment", ["common.branch.chen", "common.branch.chen"]),
      relationPattern("punishment", ["common.branch.wu", "common.branch.wu"]),
      relationPattern("punishment", ["common.branch.you", "common.branch.you"]),
      relationPattern("punishment", ["common.branch.hai", "common.branch.hai"]),
    ],
    branchHarms: [
      relationPattern("harm", ["common.branch.zi", "common.branch.wei"]),
      relationPattern("harm", ["common.branch.chou", "common.branch.wu"]),
      relationPattern("harm", ["common.branch.yin", "common.branch.si"]),
      relationPattern("harm", ["common.branch.mao", "common.branch.chen"]),
      relationPattern("harm", ["common.branch.shen", "common.branch.hai"]),
      relationPattern("harm", ["common.branch.you", "common.branch.xu"]),
    ],
    branchDestructions: [
      relationPattern("destruction", ["common.branch.zi", "common.branch.you"], null, "proposed"),
      relationPattern("destruction", ["common.branch.chou", "common.branch.chen"], null, "proposed"),
      relationPattern("destruction", ["common.branch.yin", "common.branch.hai"], null, "proposed"),
      relationPattern("destruction", ["common.branch.mao", "common.branch.wu"], null, "proposed"),
      relationPattern("destruction", ["common.branch.si", "common.branch.shen"], null, "proposed"),
      relationPattern("destruction", ["common.branch.wei", "common.branch.xu"], null, "proposed"),
    ],
    stemCombinations: [
      relationPattern("stem-combination", ["common.stem.jia", "common.stem.ji"], "common.element.earth"),
      relationPattern("stem-combination", ["common.stem.yi", "common.stem.geng"], "common.element.metal"),
      relationPattern("stem-combination", ["common.stem.bing", "common.stem.xin"], "common.element.water"),
      relationPattern("stem-combination", ["common.stem.ding", "common.stem.ren"], "common.element.wood"),
      relationPattern("stem-combination", ["common.stem.wu", "common.stem.gui"], "common.element.fire"),
    ],
    branchTrines: [
      relationPattern("branch-trine", ["common.branch.shen", "common.branch.zi", "common.branch.chen"], "common.element.water"),
      relationPattern("branch-trine", ["common.branch.hai", "common.branch.mao", "common.branch.wei"], "common.element.wood"),
      relationPattern("branch-trine", ["common.branch.yin", "common.branch.wu", "common.branch.xu"], "common.element.fire"),
      relationPattern("branch-trine", ["common.branch.si", "common.branch.you", "common.branch.chou"], "common.element.metal"),
    ],
  },
  /**
   * 五行生克 (五行相克 "control" half only; 相生 generation is not consumed here). Source-locked
   * canonical relation ID for the directional stem-control lookup Task 4's occurrence-aware
   * temporal-relation derivation uses: `stemElementId` maps each heavenly stem to its element,
   * and `elementControlCycle` lists the five directional controller -> controlled element
   * pairs. Neither table enumerates a fixed stem-pair list (unlike `relations` above) because
   * the source's rule applies to *every* pair of distinct stem occurrences whose mapped
   * elements land on the cycle, not to a closed set of named stem pairs.
   */
  controlRelationId: id("bazi.relation.control"),
  stemElementId: {
    "common.stem.jia": id("common.element.wood"),
    "common.stem.yi": id("common.element.wood"),
    "common.stem.bing": id("common.element.fire"),
    "common.stem.ding": id("common.element.fire"),
    "common.stem.wu": id("common.element.earth"),
    "common.stem.ji": id("common.element.earth"),
    "common.stem.geng": id("common.element.metal"),
    "common.stem.xin": id("common.element.metal"),
    "common.stem.ren": id("common.element.water"),
    "common.stem.gui": id("common.element.water"),
  } satisfies Record<string, CanonicalId>,
  elementControlCycle: [
    { controllerElementId: id("common.element.wood"), controlledElementId: id("common.element.earth") },
    { controllerElementId: id("common.element.earth"), controlledElementId: id("common.element.water") },
    { controllerElementId: id("common.element.water"), controlledElementId: id("common.element.fire") },
    { controllerElementId: id("common.element.fire"), controlledElementId: id("common.element.metal") },
    { controllerElementId: id("common.element.metal"), controlledElementId: id("common.element.wood") },
  ] satisfies ReadonlyArray<{ controllerElementId: CanonicalId; controlledElementId: CanonicalId }>,
});

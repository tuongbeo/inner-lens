import { Solar } from "lunar-typescript";
import { describe, expect, it, vi } from "vitest";

import {
  adaptBaziProfile,
  canonicalBranch,
  canonicalNayin,
  canonicalRelation,
  canonicalStem,
  canonicalTenGod,
  deriveBaziRelations,
} from "../../src/calculators/bazi/canonical-adapter.js";
import { baziStaticTables } from "../../src/calculators/bazi/static-tables.js";
import { BaziCalculator } from "../../src/calculators/bazi-calculator.js";
import type { BaziPillarFact, BaziProfile } from "../../src/calculators/bazi/types.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";
import { omdsCatalog } from "../../src/standards/catalog.js";
import type { SourceRef } from "../../src/standards/types.js";

const EXPECTED_HIDDEN_STEMS = {
  "common.branch.zi": ["common.stem.gui"],
  "common.branch.chou": ["common.stem.ji", "common.stem.gui", "common.stem.xin"],
  "common.branch.yin": ["common.stem.jia", "common.stem.bing", "common.stem.wu"],
  "common.branch.mao": ["common.stem.yi"],
  "common.branch.chen": ["common.stem.wu", "common.stem.yi", "common.stem.gui"],
  "common.branch.si": ["common.stem.bing", "common.stem.geng", "common.stem.wu"],
  "common.branch.wu": ["common.stem.ding", "common.stem.ji"],
  "common.branch.wei": ["common.stem.ji", "common.stem.ding", "common.stem.yi"],
  "common.branch.shen": ["common.stem.geng", "common.stem.ren", "common.stem.wu"],
  "common.branch.you": ["common.stem.xin"],
  "common.branch.xu": ["common.stem.wu", "common.stem.xin", "common.stem.ding"],
  "common.branch.hai": ["common.stem.ren", "common.stem.jia"],
} as const;

const EXPECTED_NAYIN_GROUPS = [
  ["bazi.nayin.sea-gold", "甲子", "乙丑"],
  ["bazi.nayin.furnace-fire", "丙寅", "丁卯"],
  ["bazi.nayin.great-forest-wood", "戊辰", "己巳"],
  ["bazi.nayin.roadside-earth", "庚午", "辛未"],
  ["bazi.nayin.sword-edge-gold", "壬申", "癸酉"],
  ["bazi.nayin.mountaintop-fire", "甲戌", "乙亥"],
  ["bazi.nayin.ravine-water", "丙子", "丁丑"],
  ["bazi.nayin.city-wall-earth", "戊寅", "己卯"],
  ["bazi.nayin.white-wax-gold", "庚辰", "辛巳"],
  ["bazi.nayin.willow-wood", "壬午", "癸未"],
  ["bazi.nayin.spring-water", "甲申", "乙酉"],
  ["bazi.nayin.rooftop-earth", "丙戌", "丁亥"],
  ["bazi.nayin.thunderbolt-fire", "戊子", "己丑"],
  ["bazi.nayin.pine-cypress-wood", "庚寅", "辛卯"],
  ["bazi.nayin.long-flowing-water", "壬辰", "癸巳"],
  ["bazi.nayin.sand-gold", "甲午", "乙未"],
  ["bazi.nayin.mountain-foot-fire", "丙申", "丁酉"],
  ["bazi.nayin.flatland-wood", "戊戌", "己亥"],
  ["bazi.nayin.wall-earth", "庚子", "辛丑"],
  ["bazi.nayin.gold-foil-gold", "壬寅", "癸卯"],
  ["bazi.nayin.lamp-fire", "甲辰", "乙巳"],
  ["bazi.nayin.heavenly-river-water", "丙午", "丁未"],
  ["bazi.nayin.courier-station-earth", "戊申", "己酉"],
  ["bazi.nayin.hairpin-bracelet-gold", "庚戌", "辛亥"],
  ["bazi.nayin.mulberry-wood", "壬子", "癸丑"],
  ["bazi.nayin.great-stream-water", "甲寅", "乙卯"],
  ["bazi.nayin.sand-earth", "丙辰", "丁巳"],
  ["bazi.nayin.heavenly-fire", "戊午", "己未"],
  ["bazi.nayin.pomegranate-wood", "庚申", "辛酉"],
  ["bazi.nayin.ocean-water", "壬戌", "癸亥"],
] as const;

const TEST_PROVENANCE: readonly SourceRef[] = [{
  sourceId: "lunar-typescript-calendar",
  locator: "test fixture",
  revision: "0f3e95d15e31f1a7c7b93d624542649347328a20",
  note: "Adapter boundary test.",
}];

function profileWithDisplay(display: Record<string, unknown>): BaziProfile {
  const eightChar = Solar.fromYmdHms(2000, 8, 1, 16, 54, 0).getLunar().getEightChar();
  eightChar.setSect(2);
  return adaptBaziProfile({ eightChar, luckPillars: [], assumptions: [], display }, TEST_PROVENANCE);
}

function pillar(
  position: BaziPillarFact["position"],
  branchId: string,
  stemId = "common.stem.jia",
): BaziPillarFact {
  return {
    position,
    stemId: parseCanonicalId(stemId),
    branchId: parseCanonicalId(branchId),
    hiddenStemIds: [],
    tenGodIds: [],
    nayinId: parseCanonicalId("bazi.nayin.sea-gold"),
  };
}

function definitionIds(profile: BaziProfile): string[] {
  return [
    profile.dayMasterId,
    ...profile.pillars.flatMap((pillar) => [
      pillar.stemId,
      pillar.branchId,
      ...pillar.hiddenStemIds,
      ...pillar.tenGodIds,
      pillar.nayinId,
    ]),
    ...profile.relationFacts.flatMap((relation) => [
      relation.relationId,
      ...relation.participantIds,
      ...(relation.transformedElementId === null ? [] : [relation.transformedElementId]),
    ]),
    ...profile.luckPillars.flatMap((pillar) => [pillar.stemId, pillar.branchId]),
  ];
}

describe("Bazi canonical adapter", () => {
  it("maps every supported library identity without using display labels as IDs", () => {
    expect([
      "甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸",
    ].map(canonicalStem)).toEqual([
      "common.stem.jia", "common.stem.yi", "common.stem.bing", "common.stem.ding",
      "common.stem.wu", "common.stem.ji", "common.stem.geng", "common.stem.xin",
      "common.stem.ren", "common.stem.gui",
    ]);
    expect([
      "子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥",
    ].map(canonicalBranch)).toEqual([
      "common.branch.zi", "common.branch.chou", "common.branch.yin", "common.branch.mao",
      "common.branch.chen", "common.branch.si", "common.branch.wu", "common.branch.wei",
      "common.branch.shen", "common.branch.you", "common.branch.xu", "common.branch.hai",
    ]);
    expect([
      "比肩", "劫财", "食神", "伤官", "偏财", "正财", "七杀", "正官", "偏印", "正印",
    ].map(canonicalTenGod)).toEqual([
      "bazi.ten-god.friend", "bazi.ten-god.rob-wealth", "bazi.ten-god.eating-god",
      "bazi.ten-god.hurting-officer", "bazi.ten-god.indirect-wealth",
      "bazi.ten-god.direct-wealth", "bazi.ten-god.seven-killings",
      "bazi.ten-god.direct-officer", "bazi.ten-god.indirect-resource",
      "bazi.ten-god.direct-resource",
    ]);
    expect(canonicalTenGod("偏官")).toBe("bazi.ten-god.seven-killings");
    expect(canonicalTenGod("枭神")).toBe("bazi.ten-god.indirect-resource");
    expect(canonicalNayin("白蜡金")).toBe("bazi.nayin.white-wax-gold");
    expect(canonicalRelation("destruction")).toBe("bazi.relation.destruction");
  });

  it.each([
    ["stem", () => canonicalStem("X"), "Unknown Bazi stem label: X"],
    ["branch", () => canonicalBranch("X"), "Unknown Bazi branch label: X"],
    ["Ten God", () => canonicalTenGod("日主"), "Unknown Bazi ten-god label: 日主"],
    ["Nayin", () => canonicalNayin("X"), "Unknown Bazi nayin label: X"],
    ["relation", () => canonicalRelation("X"), "Unknown Bazi relation label: X"],
  ])("fails closed for an unknown %s label", (_kind, map, message) => {
    expect(map).toThrow(message);
  });

  it.each(["__proto__", "constructor", "prototype"])(
    "fails closed for prototype-like label %s in every canonical map",
    (label) => {
      for (const map of [canonicalStem, canonicalBranch, canonicalTenGod, canonicalNayin, canonicalRelation]) {
        expect(() => map(label)).toThrow(/^Unknown Bazi /);
      }
    },
  );

  it("locks all 12 hidden-stem branches and all 30 Nayin pairs in immutable runtime tables", () => {
    expect(baziStaticTables.hiddenStemsByBranch).toEqual(EXPECTED_HIDDEN_STEMS);
    expect(Object.keys(baziStaticTables.hiddenStemsByBranch)).toHaveLength(12);

    expect(Object.keys(baziStaticTables.nayinByGanzhi)).toHaveLength(60);
    expect(new Set(Object.values(baziStaticTables.nayinByGanzhi)).size).toBe(30);
    for (const [nayinId, first, second] of EXPECTED_NAYIN_GROUPS) {
      expect(baziStaticTables.nayinByGanzhi[first]).toBe(nayinId);
      expect(baziStaticTables.nayinByGanzhi[second]).toBe(nayinId);
    }

    expect(baziStaticTables.sourceLocks.lunarTypescript).toEqual({
      sourceId: "lunar-typescript-calendar",
      version: "1.8.6",
      integrity: "sha512-5Eo4T/cnuXfrgO4k5LCpOGHIUOuz5hCF/IfNv0T29WY2shR36Hiz+ecN9WjnUuxUKhql9gbOkPaQoqLFKtPRNA==",
      tagRevision: "0f3e95d15e31f1a7c7b93d624542649347328a20",
      packageGitHead: "a376ec2b8fd1b3069e24c92801bab8707fccd49d",
    });
    expect(Object.isFrozen(baziStaticTables)).toBe(true);
    expect(Object.isFrozen(baziStaticTables.hiddenStemsByBranch["common.branch.chou"])).toBe(true);
    expect(() => {
      (baziStaticTables.hiddenStemsByBranch["common.branch.zi"] as unknown as string[]).push("common.stem.jia");
    }).toThrow();
  });

  it("locks every required relation family and marks the source gap for destruction", () => {
    const relations = baziStaticTables.relations;
    expect(relations.branchCombinations.map(({ participantIds, associatedElementId }) =>
      `${participantIds.join("+")}=>${associatedElementId}`)).toEqual([
      "common.branch.zi+common.branch.chou=>common.element.earth",
      "common.branch.yin+common.branch.hai=>common.element.wood",
      "common.branch.mao+common.branch.xu=>common.element.fire",
      "common.branch.chen+common.branch.you=>common.element.metal",
      "common.branch.si+common.branch.shen=>common.element.water",
      "common.branch.wu+common.branch.wei=>null",
    ]);
    expect(relations.branchClashes.map(({ participantIds }) => participantIds.join("+"))).toEqual([
      "common.branch.zi+common.branch.wu", "common.branch.chou+common.branch.wei",
      "common.branch.yin+common.branch.shen", "common.branch.mao+common.branch.you",
      "common.branch.chen+common.branch.xu", "common.branch.si+common.branch.hai",
    ]);
    expect(relations.branchPunishments.map(({ participantIds }) => participantIds.join("+"))).toEqual([
      "common.branch.yin+common.branch.si+common.branch.shen",
      "common.branch.chou+common.branch.xu+common.branch.wei",
      "common.branch.zi+common.branch.mao",
      "common.branch.chen+common.branch.chen", "common.branch.wu+common.branch.wu",
      "common.branch.you+common.branch.you", "common.branch.hai+common.branch.hai",
    ]);
    expect(relations.branchHarms.map(({ participantIds }) => participantIds.join("+"))).toEqual([
      "common.branch.zi+common.branch.wei", "common.branch.chou+common.branch.wu",
      "common.branch.yin+common.branch.si", "common.branch.mao+common.branch.chen",
      "common.branch.shen+common.branch.hai", "common.branch.you+common.branch.xu",
    ]);
    expect(relations.branchDestructions.map(({ participantIds }) => participantIds.join("+"))).toEqual([
      "common.branch.zi+common.branch.you", "common.branch.chou+common.branch.chen",
      "common.branch.yin+common.branch.hai", "common.branch.mao+common.branch.wu",
      "common.branch.si+common.branch.shen", "common.branch.wei+common.branch.xu",
    ]);
    expect(relations.stemCombinations.map(({ participantIds, associatedElementId }) =>
      `${participantIds.join("+")}=>${associatedElementId}`)).toEqual([
      "common.stem.jia+common.stem.ji=>common.element.earth",
      "common.stem.yi+common.stem.geng=>common.element.metal",
      "common.stem.bing+common.stem.xin=>common.element.water",
      "common.stem.ding+common.stem.ren=>common.element.wood",
      "common.stem.wu+common.stem.gui=>common.element.fire",
    ]);
    expect(relations.branchTrines.map(({ participantIds, associatedElementId }) =>
      `${participantIds.join("+")}=>${associatedElementId}`)).toEqual([
      "common.branch.shen+common.branch.zi+common.branch.chen=>common.element.water",
      "common.branch.hai+common.branch.mao+common.branch.wei=>common.element.wood",
      "common.branch.yin+common.branch.wu+common.branch.xu=>common.element.fire",
      "common.branch.si+common.branch.you+common.branch.chou=>common.element.metal",
    ]);
    expect(relations.branchDestructions.every((pattern) => pattern.reviewStatus === "proposed")).toBe(true);
    expect(baziStaticTables.sourceLocks.destructionGap).toMatchObject({
      reviewStatus: "proposed",
      missingFromPinnedReference: true,
    });
  });

  it("preserves the visible-versus-hidden Ten God index contract and duplicate identities", () => {
    const eightChar = Solar.fromYmdHms(1984, 2, 5, 12, 0, 0).getLunar().getEightChar();
    eightChar.setSect(2);
    const profile = adaptBaziProfile(
      { eightChar, luckPillars: [], assumptions: [], display: {} },
      TEST_PROVENANCE,
    );

    const month = profile.pillars[1];
    expect(month.position).toBe("month");
    expect(month.hiddenStemIds).toEqual([
      "common.stem.jia",
      "common.stem.bing",
      "common.stem.wu",
    ]);
    expect(month.tenGodIds).toEqual([
      "bazi.ten-god.direct-resource",
      "bazi.ten-god.direct-officer",
      "bazi.ten-god.direct-resource",
      "bazi.ten-god.rob-wealth",
    ]);
    expect(month.tenGodIds[0]).toBe("bazi.ten-god.direct-resource");
    expect(month.tenGodIds[2]).toBe(month.tenGodIds[0]);
    expect(month.tenGodIds.slice(1)).toHaveLength(month.hiddenStemIds.length);

    const day = profile.pillars[2];
    expect(day.position).toBe("day");
    expect(day.tenGodIds).toHaveLength(day.hiddenStemIds.length);
    for (const nonDay of [profile.pillars[0], profile.pillars[1], profile.pillars[3]]) {
      expect(nonDay.tenGodIds).toHaveLength(nonDay.hiddenStemIds.length + 1);
    }
  });

  it("preserves the 2000-08-01 chart while returning a complete canonical profile", async () => {
    const result = await new BaziCalculator().calculate({
      system: "bazi",
      birth: { birthDate: "2000-08-01", birthTime: "16:54", gender: "M" },
    });

    expect(result).toMatchObject({
      system: "bazi",
      schemaVersion: "omds.bazi-profile.v1",
      schoolProfileId: "bazi.school.ziping-structure.v1",
      dayMasterId: "common.stem.xin",
      pillars: [
        {
          position: "year",
          stemId: "common.stem.geng",
          branchId: "common.branch.chen",
          hiddenStemIds: ["common.stem.wu", "common.stem.yi", "common.stem.gui"],
          tenGodIds: [
            "bazi.ten-god.rob-wealth", "bazi.ten-god.direct-resource",
            "bazi.ten-god.indirect-wealth", "bazi.ten-god.eating-god",
          ],
          nayinId: "bazi.nayin.white-wax-gold",
        },
        {
          position: "month",
          stemId: "common.stem.gui",
          branchId: "common.branch.wei",
          nayinId: "bazi.nayin.willow-wood",
        },
        {
          position: "day",
          stemId: "common.stem.xin",
          branchId: "common.branch.mao",
          tenGodIds: ["bazi.ten-god.indirect-wealth"],
          nayinId: "bazi.nayin.pine-cypress-wood",
        },
        {
          position: "hour",
          stemId: "common.stem.bing",
          branchId: "common.branch.shen",
          nayinId: "bazi.nayin.mountain-foot-fire",
        },
      ],
      display: {
        nonCanonical: true,
        fourPillars: { year: "庚辰", month: "癸未", day: "辛卯", hour: "丙申" },
        dayMaster: "辛",
      },
    });
    expect(result.luckPillars).toHaveLength(9);
    expect(result.luckPillars[0]).toEqual({
      step: 1,
      stemId: "common.stem.jia",
      branchId: "common.branch.shen",
      startYear: 2002,
      endYear: 2011,
    });
    expect(result).not.toHaveProperty("rawProfile");
    expect(result.relationFacts).toEqual(expect.arrayContaining([
      {
        relationId: "bazi.relation.harm",
        participantIds: ["common.branch.chen", "common.branch.mao"],
        pillarPositions: ["year", "day"],
        transformedElementId: null,
      },
      {
        relationId: "bazi.relation.stem-combination",
        participantIds: ["common.stem.xin", "common.stem.bing"],
        pillarPositions: ["day", "hour"],
        transformedElementId: null,
      },
    ]));
    expect(result.provenance).toEqual(expect.arrayContaining([
      expect.objectContaining({ sourceId: "lunar-typescript-calendar" }),
      expect.objectContaining({ sourceId: "jinchenma94-bazi-skill" }),
    ]));
  });

  it("resolves every possible emitted canonical ID without loading method cards into the adapter", async () => {
    const profile = await new BaziCalculator().calculate({
      system: "bazi",
      birth: { birthDate: "2000-08-01", birthTime: "16:54", gender: "M" },
    });

    expect(omdsCatalog.getSchoolProfile(profile.schoolProfileId).id).toBe(profile.schoolProfileId);
    for (const id of new Set(definitionIds(profile))) {
      expect(omdsCatalog.getDefinition(parseCanonicalId(id)).id).toBe(id);
    }

    const relationPatterns = Object.values(baziStaticTables.relations).flat();
    const exhaustiveIds = [
      ...Object.values(baziStaticTables.hiddenStemDefinitionIdByBranch),
      ...Object.values(baziStaticTables.hiddenStemsByBranch).flat(),
      ...Object.values(baziStaticTables.nayinIdByLabel),
      ...relationPatterns.flatMap((pattern) => [
        pattern.relationId,
        ...pattern.participantIds,
        ...(pattern.associatedElementId === null ? [] : [pattern.associatedElementId]),
      ]),
      ...[
        "比肩", "劫财", "食神", "伤官", "偏财", "正财", "七杀", "正官", "偏印", "正印",
      ].map(canonicalTenGod),
    ];
    for (const id of new Set(exhaustiveIds)) {
      expect(omdsCatalog.getDefinition(id).id).toBe(id);
    }
  });

  it("requires a complete raw calculation envelope instead of publishing partial facts", () => {
    expect(() => adaptBaziProfile({} as never, [])).toThrow("Bazi adapter requires a lunar-typescript EightChar instance");
  });

  it("deep-clones nested JSON display data across the adapter boundary", () => {
    const display = { nested: { items: [{ label: "original" }] } };
    const profile = profileWithDisplay(display);

    expect(profile.display).not.toBe(display);
    expect(profile.display?.nested).not.toBe(display.nested);
    display.nested.items[0]!.label = "mutated";

    expect(profile.display).toEqual({ nested: { items: [{ label: "original" }] } });
  });

  it("rejects cyclic and unsupported display values", () => {
    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;
    const customPrototype = Object.create({ inherited: true }) as Record<string, unknown>;

    for (const display of [
      cyclic,
      { value: undefined },
      { value: Number.NaN },
      { value: 1n },
      { value: () => "unsafe" },
      { value: new Date("2000-01-01T00:00:00.000Z") },
      customPrototype,
    ]) {
      expect(() => profileWithDisplay(display)).toThrow(/Bazi display/);
    }
  });

  it("rejects unsafe display keys and accessors without invoking getters", () => {
    const getter = vi.fn(() => "unsafe");
    const accessor: Record<string, unknown> = {};
    Object.defineProperty(accessor, "secret", { enumerable: true, get: getter });

    expect(() => profileWithDisplay(accessor)).toThrow("Unsafe accessor at Bazi display.secret");
    expect(getter).not.toHaveBeenCalled();

    for (const display of [
      JSON.parse('{"__proto__":{"polluted":true}}') as Record<string, unknown>,
      { constructor: "unsafe" },
      { prototype: "unsafe" },
    ]) {
      expect(() => profileWithDisplay(display)).toThrow(/Unsafe key .* at Bazi display/);
    }
  });

  it("emits every self-punishment occurrence for three repeated branches", () => {
    const facts = deriveBaziRelations([
      pillar("year", "common.branch.chen"),
      pillar("month", "common.branch.chen"),
      pillar("day", "common.branch.chen"),
      pillar("hour", "common.branch.zi"),
    ]).filter(({ relationId }) => relationId === "bazi.relation.punishment");

    expect(facts.map(({ pillarPositions }) => pillarPositions)).toEqual([
      ["year", "month"],
      ["year", "day"],
      ["month", "day"],
    ]);
  });

  it("retains the same participants when separate relation families both apply", () => {
    const facts = deriveBaziRelations([
      pillar("year", "common.branch.yin"),
      pillar("month", "common.branch.hai"),
      pillar("day", "common.branch.zi"),
      pillar("hour", "common.branch.wu"),
    ]).filter(({ pillarPositions }) => (
      pillarPositions.length === 2
      && pillarPositions[0] === "year"
      && pillarPositions[1] === "month"
    ));

    expect(facts.map(({ relationId }) => relationId)).toEqual([
      "bazi.relation.combination",
      "bazi.relation.destruction",
    ]);
  });

  it("keeps traditional element associations as metadata without claiming transformations", () => {
    expect(baziStaticTables.relations.branchCombinations[0]!.associatedElementId)
      .toBe("common.element.earth");
    expect(baziStaticTables.relations.branchTrines[0]!.associatedElementId)
      .toBe("common.element.water");
    expect(baziStaticTables.relations.stemCombinations[0]!.associatedElementId)
      .toBe("common.element.earth");

    const facts = deriveBaziRelations([
      pillar("year", "common.branch.shen", "common.stem.jia"),
      pillar("month", "common.branch.zi", "common.stem.ji"),
      pillar("day", "common.branch.chen", "common.stem.bing"),
      pillar("hour", "common.branch.chou", "common.stem.xin"),
    ]);

    expect(facts.map(({ relationId }) => relationId)).toEqual(expect.arrayContaining([
      "bazi.relation.combination",
      "bazi.relation.branch-trine",
      "bazi.relation.stem-combination",
    ]));
    expect(facts.every(({ transformedElementId }) => transformedElementId === null)).toBe(true);
  });
});

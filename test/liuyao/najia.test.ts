import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import yigramSource from "../../standards/vendor/liuyao/yigram-tables.json";
import { describe, expect, expectTypeOf, it } from "vitest";
import { importYaomancyNajiaStems } from "../../scripts/import-yaomancy-najia-stems.js";
import { importYigramTables } from "../../scripts/import-yigram-tables.js";
import { liuyaoNajiaStemTables } from "../../src/calculators/liuyao/generated/najia-stems.js";
import { assembleLines } from "../../src/calculators/liuyao/assemble-lines.js";
import { deriveHexagrams } from "../../src/calculators/liuyao/hexagrams.js";
import { assignNajia } from "../../src/calculators/liuyao/najia.js";
import { deriveRelation } from "../../src/calculators/liuyao/relations.js";
import { omdsCatalog } from "../../src/standards/catalog.js";
import type { LiuyaoChangedLineFact, LiuyaoLineFact } from "../../src/calculators/liuyao/types.js";
import type { CanonicalId } from "../../src/standards/canonical-id.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";

describe("Jingfang palace and Shi-Ying", () => {
  it.each([
    [[7, 7, 7, 7, 7, 7], "liuyao.hexagram.01", 6, 3],
    [[7, 7, 7, 8, 8, 8], "liuyao.hexagram.11", 3, 6],
  ] as const)("maps %j", (lines, id, worldLine, responseLine) => {
    expect(deriveHexagrams([...lines])).toMatchObject({
      primary: { id, worldLine, responseLine },
    });
  });

  it("maps every six-line polarity pattern to one canonical King Wen identity", () => {
    const identities = new Set<string>();

    for (let pattern = 0; pattern < 64; pattern += 1) {
      const lines = Array.from({ length: 6 }, (_, position) =>
        pattern & (1 << position) ? 7 as const : 8 as const
      );
      const result = deriveHexagrams(lines);

      expect(result.changed).toBeNull();
      expect(result.primary.binary).toBe(
        lines.map((value) => value === 7 ? "1" : "0").join(""),
      );
      identities.add(result.primary.id);
    }

    expect([...identities].sort()).toEqual(
      Array.from({ length: 64 }, (_, index) =>
        `liuyao.hexagram.${String(index + 1).padStart(2, "0")}`
      ),
    );
  });

  it("derives a changed hexagram only when a line moves without mutating the input", () => {
    const lines = [9, 7, 7, 7, 7, 7] as const;
    const owned = [...lines];

    expect(deriveHexagrams(owned)).toMatchObject({
      primary: { id: "liuyao.hexagram.01", binary: "111111" },
      changed: { id: "liuyao.hexagram.44", binary: "011111" },
    });
    expect(owned).toEqual(lines);
  });
});

describe("Jingfang Najia", () => {
  it("hash-locks and exhaustively imports the exact pinned Yaomancy stem table", () => {
    const source = readFileSync("standards/vendor/liuyao/yaomancy/hexagram.py", "utf8");
    const imported = importYaomancyNajiaStems(source, importYigramTables(yigramSource));

    expect(createHash("sha256").update(source).digest("hex")).toBe(
      "cc14eb94b3d1c5191f214b814e65801ace945bcbe41f54a7aef43fb5602ffb8e",
    );
    expect(Object.values(imported.stemIdsByTrigram)).toHaveLength(8);
    expect(Object.values(imported.stemIdsByTrigram).flat()).toHaveLength(48);
    expect(liuyaoNajiaStemTables.stemIdsByTrigram).toEqual(imported.stemIdsByTrigram);
    expect(liuyaoNajiaStemTables.sourceHash).toBe(
      "cc14eb94b3d1c5191f214b814e65801ace945bcbe41f54a7aef43fb5602ffb8e",
    );
    expect(imported.provenance).toEqual([{
      sourceId: "yaomancy-liuyao-engine",
      revision: "53291663a4c733c4cbdfa174a8d3075475c07fd3",
      locator: "liuyao/hexagram.py:NAJIA",
      note: expect.stringContaining("all 48 paired branches are cross-checked"),
    }]);
    expect(() => importYaomancyNajiaStems(`${source}\n`, importYigramTables(yigramSource))).toThrow(
      "Pinned Yaomancy source hash mismatch for liuyao/hexagram.py",
    );
    expect(Object.isFrozen(liuyaoNajiaStemTables)).toBe(true);
    expect(Object.isFrozen(liuyaoNajiaStemTables.stemIdsByTrigram["liuyao.trigram.qian"])).toBe(true);
  });

  it("assigns the sourced Qian inner-Jia and outer-Ren stems bottom-to-top", () => {
    const qian = deriveHexagrams([7, 7, 7, 7, 7, 7]).primary;

    expect(assignNajia(qian, null)).toEqual([
      { position: 1, stemId: "common.stem.jia", branchId: "common.branch.zi", elementId: "common.element.water" },
      { position: 2, stemId: "common.stem.jia", branchId: "common.branch.yin", elementId: "common.element.wood" },
      { position: 3, stemId: "common.stem.jia", branchId: "common.branch.chen", elementId: "common.element.earth" },
      { position: 4, stemId: "common.stem.ren", branchId: "common.branch.wu", elementId: "common.element.fire" },
      { position: 5, stemId: "common.stem.ren", branchId: "common.branch.shen", elementId: "common.element.metal" },
      { position: 6, stemId: "common.stem.ren", branchId: "common.branch.xu", elementId: "common.element.earth" },
    ]);
  });

  it("uses the lower and upper trigram tables and is invariant to the day stem", () => {
    const tai = deriveHexagrams([7, 7, 7, 8, 8, 8]).primary;
    const original = structuredClone(tai);
    const withoutDayStem = assignNajia(tai, null);

    expect(withoutDayStem.map(({ stemId, branchId }) => [stemId, branchId])).toEqual([
      ["common.stem.jia", "common.branch.zi"],
      ["common.stem.jia", "common.branch.yin"],
      ["common.stem.jia", "common.branch.chen"],
      ["common.stem.gui", "common.branch.chou"],
      ["common.stem.gui", "common.branch.hai"],
      ["common.stem.gui", "common.branch.you"],
    ]);
    expect(assignNajia(tai, parseCanonicalId("common.stem.jia"))).toEqual(withoutDayStem);
    expect(assignNajia(tai, parseCanonicalId("common.stem.gui"))).toEqual(withoutDayStem);
    expect(tai).toEqual(original);
  });
});

describe("Six Relations", () => {
  it.each([
    ["common.element.wood", "liuyao.relation.siblings"],
    ["common.element.water", "liuyao.relation.parents"],
    ["common.element.fire", "liuyao.relation.offspring"],
    ["common.element.earth", "liuyao.relation.wealth"],
    ["common.element.metal", "liuyao.relation.official-ghost"],
  ] as const)("orients palace Wood against line element %s", (lineElementId, relationId) => {
    expect(deriveRelation(
      parseCanonicalId("common.element.wood"),
      parseCanonicalId(lineElementId),
    )).toBe(relationId);
  });
});

describe("canonical Liuyao line assembly", () => {
  it("types Task 4-only absence and changed-line facts explicitly", () => {
    expectTypeOf<LiuyaoLineFact["spiritId"]>().toEqualTypeOf<CanonicalId | null>();
    expectTypeOf<NonNullable<LiuyaoLineFact["changed"]>>()
      .toEqualTypeOf<LiuyaoChangedLineFact>();
  });

  it.each([
    ["liuyao.polarity.yin", "Yin"],
    ["liuyao.polarity.yang", "Yang"],
  ] as const)("resolves sourced polarity %s in OMDS", (id, label) => {
    expect(omdsCatalog.getDefinition(parseCanonicalId(id))).toMatchObject({
      kind: "line-polarity",
      labels: { en: label },
      sources: [{
        sourceId: "yaomancy-liuyao-engine",
        revision: "53291663a4c733c4cbdfa174a8d3075475c07fd3",
        locator: "liuyao/hexagram.py:Yao.yin_yang; cast_chart",
      }],
    });
  });

  it("uses primary roles and primary-palace relations for moving changed lines", () => {
    const values = [8, 6, 8, 8, 8, 8] as const;
    const ownedValues = [...values];
    const { primary, changed } = deriveHexagrams(ownedValues);
    const ownedPrimary = structuredClone(primary);
    const ownedChanged = structuredClone(changed);

    expect(primary).toMatchObject({
      id: "liuyao.hexagram.02",
      palaceElementId: "common.element.earth",
      worldLine: 6,
      responseLine: 3,
    });
    expect(changed).toMatchObject({
      id: "liuyao.hexagram.07",
      palaceElementId: "common.element.water",
    });

    const lines = assembleLines({ values: ownedValues, primary, changed, ganzhi: null });

    expect(lines[1]).toEqual({
      position: 2,
      value: 6,
      polarityId: "liuyao.polarity.yin",
      changing: true,
      stemId: "common.stem.yi",
      branchId: "common.branch.si",
      elementId: "common.element.fire",
      relationId: "liuyao.relation.parents",
      spiritId: null,
      roleIds: [],
      stateIds: [],
      hiddenLine: null,
      changed: {
        polarityId: "liuyao.polarity.yang",
        stemId: "common.stem.wu",
        branchId: "common.branch.chen",
        elementId: "common.element.earth",
        relationId: "liuyao.relation.siblings",
      },
    });
    expect(lines.filter((line) => line.changed !== null).map((line) => line.position)).toEqual([2]);
    expect(lines[2]?.roleIds).toEqual(["liuyao.role.response"]);
    expect(lines[5]?.roleIds).toEqual(["liuyao.role.world"]);
    expect(lines.every((line) =>
      line.spiritId === null && line.stateIds.length === 0 && line.hiddenLine === null
    )).toBe(true);
    expect(ownedValues).toEqual(values);
    expect(primary).toEqual(ownedPrimary);
    expect(changed).toEqual(ownedChanged);
  });

  it("resolves every canonical ID emitted across all hexagrams and moving positions", () => {
    const emitted = new Set<CanonicalId>();
    const collect = (value: unknown): void => {
      if (typeof value === "string") {
        try {
          emitted.add(parseCanonicalId(value));
        } catch {
          // Non-canonical scalar.
        }
      } else if (Array.isArray(value)) {
        value.forEach(collect);
      } else if (value && typeof value === "object") {
        Object.values(value).forEach(collect);
      }
    };

    for (let pattern = 0; pattern < 64; pattern += 1) {
      const stable = Array.from({ length: 6 }, (_, position) =>
        pattern & (1 << position) ? 7 as const : 8 as const
      );
      for (let movingPosition = 0; movingPosition < 6; movingPosition += 1) {
        const values = [...stable];
        values[movingPosition] = values[movingPosition] === 7 ? 9 : 6;
        const { primary, changed } = deriveHexagrams(values);
        collect({
          primary,
          changed,
          lines: assembleLines({ values, primary, changed, ganzhi: null }),
        });
      }
    }

    expect(emitted.size).toBeGreaterThan(100);
    expect([...emitted].filter((id) => {
      try {
        omdsCatalog.getDefinition(id);
        return false;
      } catch {
        return true;
      }
    })).toEqual([]);
  });
});

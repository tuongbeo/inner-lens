import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import yigramSource from "../../standards/vendor/liuyao/yigram-tables.json";
import { describe, expect, expectTypeOf, it } from "vitest";
import { importYaomancyNajiaStems } from "../../scripts/import-yaomancy-najia-stems.js";
import {
  importYigramTables,
  type OmdsLiuyaoStaticData,
} from "../../scripts/import-yigram-tables.js";
import { liuyaoNajiaStemTables } from "../../src/calculators/liuyao/generated/najia-stems.js";
import { assembleLines } from "../../src/calculators/liuyao/assemble-lines.js";
import { deriveHexagrams } from "../../src/calculators/liuyao/hexagrams.js";
import { assignNajia } from "../../src/calculators/liuyao/najia.js";
import { deriveRelation } from "../../src/calculators/liuyao/relations.js";
import { omdsCatalog } from "../../src/standards/catalog.js";
import type { LiuyaoChangedLineFact, LiuyaoLineFact } from "../../src/calculators/liuyao/types.js";
import type { CanonicalId } from "../../src/standards/canonical-id.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";

const pinnedYaomancySource = readFileSync(
  "standards/vendor/liuyao/yaomancy/hexagram.py",
  "utf8",
);

function mutableYigramComparison(): OmdsLiuyaoStaticData {
  return structuredClone(importYigramTables(yigramSource));
}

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
    const imported = importYaomancyNajiaStems(
      pinnedYaomancySource,
      importYigramTables(yigramSource),
    );

    expect(createHash("sha256").update(pinnedYaomancySource).digest("hex")).toBe(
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
    expect(() => importYaomancyNajiaStems(
      `${pinnedYaomancySource}\n`,
      importYigramTables(yigramSource),
    )).toThrow(
      "Pinned Yaomancy source hash mismatch for liuyao/hexagram.py",
    );
    expect(Object.isFrozen(liuyaoNajiaStemTables)).toBe(true);
    expect(Object.isFrozen(liuyaoNajiaStemTables.stemIdsByTrigram["liuyao.trigram.qian"])).toBe(true);
  });

  it.each([
    ["sourceId", "not-yigram"],
    ["revision", "deadbeef"],
    ["auditStatus", "audited"],
  ] as const)("rejects a wrong normalized YiGram %s pin", (field, value) => {
    const yigram = mutableYigramComparison();
    Object.defineProperty(yigram, field, {
      configurable: true,
      enumerable: true,
      value,
      writable: true,
    });

    expect(() => importYaomancyNajiaStems(pinnedYaomancySource, yigram)).toThrow(
      "Invalid imported YiGram source identity",
    );
  });

  it("requires the exact normalized YiGram root and definition inventory", () => {
    const extraRoot = mutableYigramComparison();
    (extraRoot as unknown as Record<string, unknown>).unexpected = true;
    expect(() => importYaomancyNajiaStems(pinnedYaomancySource, extraRoot)).toThrow(
      "Expected result keys",
    );

    const emptyDefinitions = mutableYigramComparison();
    emptyDefinitions.definitions = [];
    expect(() => importYaomancyNajiaStems(pinnedYaomancySource, emptyDefinitions)).toThrow(
      "Expected result.definitions to contain exactly",
    );
  });

  it("rejects inherited, hidden, and extra YiGram trigram rows", () => {
    const inherited = mutableYigramComparison();
    inherited.najiaByTrigram = Object.create(inherited.najiaByTrigram) as Record<
      string,
      typeof inherited.najiaByTrigram[string]
    >;
    expect(() => importYaomancyNajiaStems(pinnedYaomancySource, inherited)).toThrow(
      "Unsafe object prototype at result.najiaByTrigram",
    );

    const hidden = mutableYigramComparison();
    const hiddenRows: Record<string, typeof hidden.najiaByTrigram[string]> = {};
    for (const [trigramId, assignments] of Object.entries(hidden.najiaByTrigram)) {
      Object.defineProperty(hiddenRows, trigramId, {
        configurable: true,
        enumerable: false,
        value: assignments,
        writable: true,
      });
    }
    hidden.najiaByTrigram = hiddenRows;
    expect(() => importYaomancyNajiaStems(pinnedYaomancySource, hidden)).toThrow(
      "Expected enumerable data property result.najiaByTrigram.liuyao.trigram",
    );

    const extra = mutableYigramComparison();
    extra.najiaByTrigram["liuyao.trigram.extra"] =
      extra.najiaByTrigram["liuyao.trigram.qian"]!;
    expect(() => importYaomancyNajiaStems(pinnedYaomancySource, extra)).toThrow(
      "Expected result.najiaByTrigram keys",
    );
  });

  it.each(["__proto__", "prototype", "constructor"])(
    "rejects dangerous YiGram row key %s",
    (key) => {
      const yigram = mutableYigramComparison();
      Object.defineProperty(yigram.najiaByTrigram, key, {
        configurable: true,
        enumerable: false,
        value: yigram.najiaByTrigram["liuyao.trigram.qian"],
        writable: true,
      });

      expect(() => importYaomancyNajiaStems(pinnedYaomancySource, yigram)).toThrow(
        `Unsafe key ${key} at result.najiaByTrigram`,
      );
    },
  );

  it("rejects symbols and accessors before invoking any YiGram getter", () => {
    const symbolRows = mutableYigramComparison();
    Object.defineProperty(symbolRows.najiaByTrigram, Symbol("hidden"), {
      configurable: true,
      enumerable: false,
      value: symbolRows.najiaByTrigram["liuyao.trigram.qian"],
      writable: true,
    });
    expect(() => importYaomancyNajiaStems(pinnedYaomancySource, symbolRows)).toThrow(
      "Unsafe symbol key at result.najiaByTrigram",
    );

    let getterCount = 0;

    const rootAccessor = mutableYigramComparison();
    Object.defineProperty(rootAccessor, "sourceId", {
      configurable: true,
      enumerable: true,
      get() {
        getterCount += 1;
        return "yigram-najia-rules";
      },
    });
    expect(() => importYaomancyNajiaStems(pinnedYaomancySource, rootAccessor)).toThrow(
      "Unsafe accessor key sourceId at result",
    );

    const rowAccessor = mutableYigramComparison();
    const qianRow = rowAccessor.najiaByTrigram["liuyao.trigram.qian"]!;
    Object.defineProperty(rowAccessor.najiaByTrigram, "liuyao.trigram.qian", {
      configurable: true,
      enumerable: true,
      get() {
        getterCount += 1;
        return qianRow;
      },
    });
    expect(() => importYaomancyNajiaStems(pinnedYaomancySource, rowAccessor)).toThrow(
      "Unsafe accessor key liuyao.trigram.qian at result.najiaByTrigram",
    );

    const arrayAccessor = mutableYigramComparison();
    const firstAssignment = arrayAccessor.najiaByTrigram["liuyao.trigram.qian"]![0]!;
    Object.defineProperty(arrayAccessor.najiaByTrigram["liuyao.trigram.qian"]!, "0", {
      configurable: true,
      enumerable: true,
      get() {
        getterCount += 1;
        return firstAssignment;
      },
    });
    expect(() => importYaomancyNajiaStems(pinnedYaomancySource, arrayAccessor)).toThrow(
      "Unsafe accessor key 0 at result.najiaByTrigram.liuyao.trigram.qian",
    );

    const assignmentAccessor = mutableYigramComparison();
    const assignment = assignmentAccessor.najiaByTrigram["liuyao.trigram.qian"]![0]!;
    const qianBranch = assignment.branchId;
    Object.defineProperty(assignment, "branchId", {
      configurable: true,
      enumerable: true,
      get() {
        getterCount += 1;
        return qianBranch;
      },
    });
    expect(() => importYaomancyNajiaStems(pinnedYaomancySource, assignmentAccessor)).toThrow(
      "Unsafe accessor key branchId at result.najiaByTrigram.liuyao.trigram.qian[0]",
    );

    expect(getterCount).toBe(0);
  });

  it("requires exact enumerable YiGram array indices and assignment fields", () => {
    const hiddenIndex = mutableYigramComparison();
    const qianAssignments = hiddenIndex.najiaByTrigram["liuyao.trigram.qian"]!;
    Object.defineProperty(qianAssignments, "0", {
      configurable: true,
      enumerable: false,
      value: qianAssignments[0],
      writable: true,
    });
    expect(() => importYaomancyNajiaStems(pinnedYaomancySource, hiddenIndex)).toThrow(
      "Expected enumerable data property result.najiaByTrigram.liuyao.trigram.qian[0]",
    );

    const extraField = mutableYigramComparison();
    (extraField.najiaByTrigram["liuyao.trigram.qian"]![0] as unknown as Record<string, unknown>)
      .unexpected = true;
    expect(() => importYaomancyNajiaStems(pinnedYaomancySource, extraField)).toThrow(
      "Expected result.najiaByTrigram.liuyao.trigram.qian[0] keys",
    );

    const wrongType = mutableYigramComparison();
    (wrongType.najiaByTrigram["liuyao.trigram.qian"]![0] as unknown as Record<string, unknown>)
      .branchId = 42;
    expect(() => importYaomancyNajiaStems(pinnedYaomancySource, wrongType)).toThrow(
      "Expected non-empty string at branchId",
    );
  });

  it.each([
    ["entries", "definitions", "entries"],
    ["map", "definitions", "map"],
    ["Symbol.iterator", "hexagrams", Symbol.iterator],
  ] as const)(
    "rejects a hostile array prototype overriding %s without invoking it",
    (_name, field, property) => {
      const yigram = mutableYigramComparison();
      const array = yigram[field];
      let getterCount = 0;
      const hostilePrototype = Object.create(Array.prototype) as object;
      Object.defineProperty(hostilePrototype, property, {
        configurable: true,
        get() {
          getterCount += 1;
          throw new Error("hostile array prototype getter must not execute");
        },
      });
      Object.setPrototypeOf(array, hostilePrototype);

      expect(() => importYaomancyNajiaStems(pinnedYaomancySource, yigram)).toThrow(
        `Unsafe array prototype at result.${field}`,
      );
      expect(getterCount).toBe(0);
    },
  );

  it("rejects inherited label data and hostile object methods without invoking getters", () => {
    const yigram = mutableYigramComparison();
    const labels = yigram.definitions[0]!.labels;
    let getterCount = 0;
    const hostilePrototype = Object.create(Object.prototype, {
      vi: { configurable: true, enumerable: true, value: "Nhãn kế thừa" },
      entries: {
        configurable: true,
        get() {
          getterCount += 1;
          throw new Error("hostile entries getter must not execute");
        },
      },
      map: {
        configurable: true,
        get() {
          getterCount += 1;
          throw new Error("hostile map getter must not execute");
        },
      },
      [Symbol.iterator]: {
        configurable: true,
        get() {
          getterCount += 1;
          throw new Error("hostile iterator getter must not execute");
        },
      },
    });
    Object.setPrototypeOf(labels, hostilePrototype);

    expect(() => importYaomancyNajiaStems(pinnedYaomancySource, yigram)).toThrow(
      "Unsafe object prototype at result.definitions[0].labels",
    );
    expect(getterCount).toBe(0);
  });

  it("requires the exact enumerable locale policy for labels and aliases", () => {
    const hiddenLabel = mutableYigramComparison();
    const hiddenLabels = hiddenLabel.definitions[0]!.labels;
    Object.defineProperty(hiddenLabels, "en", {
      configurable: true,
      enumerable: false,
      value: hiddenLabels.en,
      writable: true,
    });
    expect(() => importYaomancyNajiaStems(pinnedYaomancySource, hiddenLabel)).toThrow(
      "Expected enumerable data property result.definitions[0].labels.en",
    );

    const extraLocale = mutableYigramComparison();
    const hexagramIndex = extraLocale.definitions.findIndex(
      (definition) => definition.kind === "hexagram",
    );
    extraLocale.definitions[hexagramIndex]!.labels.vi = "Trời";
    extraLocale.definitions[hexagramIndex]!.aliases.vi = [];
    expect(() => importYaomancyNajiaStems(pinnedYaomancySource, extraLocale)).toThrow(
      `Expected result.definitions[${hexagramIndex}].labels keys en, zh-Hant`,
    );

    const extraAliasLocale = mutableYigramComparison();
    const aliasHexagramIndex = extraAliasLocale.definitions.findIndex(
      (definition) => definition.kind === "hexagram",
    );
    extraAliasLocale.definitions[aliasHexagramIndex]!.aliases.vi = [];
    expect(() => importYaomancyNajiaStems(pinnedYaomancySource, extraAliasLocale)).toThrow(
      `Expected result.definitions[${aliasHexagramIndex}].aliases keys en, zh-Hant`,
    );

    const generationLocale = mutableYigramComparison();
    const generationIndex = generationLocale.definitions.findIndex(
      (definition) => definition.kind === "generation-state",
    );
    const generation = generationLocale.definitions[generationIndex]!;
    generation.labels["zh-Hant"] = "本卦";
    generation.aliases["zh-Hant"] = [];
    expect(() => importYaomancyNajiaStems(pinnedYaomancySource, generationLocale)).toThrow(
      `Expected result.definitions[${generationIndex}].labels keys en`,
    );
  });

  it.each([
    ["hexagram", (value: OmdsLiuyaoStaticData) => value.hexagrams[0]!, "result.hexagrams[0]"],
    ["definition", (value: OmdsLiuyaoStaticData) => value.definitions[0]!, "result.definitions[0]"],
    ["aliases", (value: OmdsLiuyaoStaticData) => value.definitions[0]!.aliases, "result.definitions[0].aliases"],
    ["source", (value: OmdsLiuyaoStaticData) => value.definitions[0]!.sources[0]!, "result.definitions[0].sources[0]"],
    [
      "Najia assignment",
      (value: OmdsLiuyaoStaticData) => value.najiaByTrigram["liuyao.trigram.qian"]![0]!,
      "result.najiaByTrigram.liuyao.trigram.qian[0]",
    ],
  ] as const)("rejects an inherited extra on a normalized %s object", (_name, select, path) => {
    const yigram = mutableYigramComparison();
    const target = select(yigram);
    let getterCount = 0;
    const hostilePrototype = Object.create(Object.prototype, {
      inheritedExtra: { configurable: true, enumerable: true, value: "unsafe" },
      entries: {
        configurable: true,
        get() {
          getterCount += 1;
          throw new Error("nested object prototype getter must not execute");
        },
      },
    });
    Object.setPrototypeOf(target, hostilePrototype);

    expect(() => importYaomancyNajiaStems(pinnedYaomancySource, yigram)).toThrow(
      `Unsafe object prototype at ${path}`,
    );
    expect(getterCount).toBe(0);
  });

  it.each([
    [
      "alias list",
      (value: OmdsLiuyaoStaticData) => value.definitions[0]!.aliases.en,
      "result.definitions[0].aliases.en",
    ],
    [
      "source list",
      (value: OmdsLiuyaoStaticData) => value.definitions[0]!.sources,
      "result.definitions[0].sources",
    ],
    [
      "Najia row",
      (value: OmdsLiuyaoStaticData) => value.najiaByTrigram["liuyao.trigram.qian"]!,
      "result.najiaByTrigram.liuyao.trigram.qian",
    ],
  ] as const)("rejects a hostile nested %s array prototype", (_name, select, path) => {
    const yigram = mutableYigramComparison();
    const target = select(yigram);
    let getterCount = 0;
    const hostilePrototype = Object.create(Array.prototype);
    Object.defineProperty(hostilePrototype, "entries", {
      configurable: true,
      get() {
        getterCount += 1;
        throw new Error("nested array prototype getter must not execute");
      },
    });
    Object.setPrototypeOf(target, hostilePrototype);

    expect(() => importYaomancyNajiaStems(pinnedYaomancySource, yigram)).toThrow(
      `Unsafe array prototype at ${path}`,
    );
    expect(getterCount).toBe(0);
  });

  it("accepts null-prototype normalized maps after exact own-property validation", () => {
    const yigram = mutableYigramComparison();
    const definition = yigram.definitions.find((record) => record.kind === "hexagram")!;
    definition.labels = Object.assign(Object.create(null), definition.labels);
    definition.aliases = Object.assign(Object.create(null), definition.aliases);

    expect(() => importYaomancyNajiaStems(pinnedYaomancySource, yigram)).not.toThrow();
  });

  it("requires exactly one pinned source record per normalized definition", () => {
    const yigram = mutableYigramComparison();
    yigram.definitions[0]!.sources.push(structuredClone(yigram.definitions[0]!.sources[0]!));

    expect(() => importYaomancyNajiaStems(pinnedYaomancySource, yigram)).toThrow(
      "Expected result.definitions[0].sources to contain exactly 1 entries",
    );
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

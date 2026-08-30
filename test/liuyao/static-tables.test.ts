import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import source from "../../standards/vendor/liuyao/yigram-tables.json";
import { describe, expect, it } from "vitest";
import {
  importYigramTables,
  renderYigramArtifacts,
  validatePinnedYigramSources,
} from "../../scripts/import-yigram-tables.js";
import { liuyaoStaticTables } from "../../src/calculators/liuyao/generated/static-tables.js";

interface MutableSource {
  version?: unknown;
  audit_status?: unknown;
  source_policy?: unknown;
  casting_probability: Record<string, unknown>;
  palace_by_hexagram: Record<string, Record<string, unknown>>;
  shi_ying_by_generation: Record<string, unknown>;
  generation_names: Record<string, unknown>;
  najia_branch: Record<string, Record<string, unknown>>;
  six_relative_rule: Record<string, unknown>;
  use_spirit_default: Record<string, unknown>;
}

function mutableSource(): MutableSource {
  return structuredClone(source) as unknown as MutableSource;
}

function pinnedSourceBytes() {
  return {
    tablesJson: readFileSync("standards/vendor/liuyao/yigram-tables.json", "utf8"),
    palaceAndGeneration: readFileSync(
      "standards/vendor/liuyao/rules/palace-and-generation.md",
      "utf8",
    ),
    najiaBranches: readFileSync("standards/vendor/liuyao/rules/najia-branches.md", "utf8"),
    sixRelations: readFileSync("standards/vendor/liuyao/rules/six-relatives.md", "utf8"),
  };
}

describe("YiGram table importer", () => {
  it("locks every pinned source and cites the artifact that supports each identity", () => {
    const pinnedHashes = {
      "standards/vendor/liuyao/yigram-tables.json":
        "e297288a4ac092e6630b43ca7f1da7f6a2daa9beecdfb4079e5b7c9f7b27be1e",
      "standards/vendor/liuyao/rules/palace-and-generation.md":
        "40346a741bb09d08f72e05bd07d2610f1f1fbf0f4b1735f838446b561b928f05",
      "standards/vendor/liuyao/rules/najia-branches.md":
        "6e1c271011c6b8c858dc6607505575c9ba6e01cdf800040b5fe9d33917ff047e",
      "standards/vendor/liuyao/rules/six-relatives.md":
        "209466b33ae40dd1f38aabf7d327862a8a3d30ba91e79fa33e30ccdee4ce21cd",
    } as const;

    for (const [filename, hash] of Object.entries(pinnedHashes)) {
      expect(createHash("sha256").update(readFileSync(filename)).digest("hex")).toBe(hash);
    }

    const definitions = new Map(importYigramTables(source).definitions.map((item) => [item.id, item]));
    for (let kingWenNumber = 1; kingWenNumber <= 64; kingWenNumber += 1) {
      const id = `liuyao.hexagram.${String(kingWenNumber).padStart(2, "0")}`;
      expect(definitions.get(id)?.sources[0]?.locator).toBe(
        `rules/palace-and-generation.md:KW ${kingWenNumber}`,
      );
    }
    const pureHexagrams = { qian: 1, kun: 2, kan: 29, li: 30, zhen: 51, gen: 52, xun: 57, dui: 58 };
    for (const [slug, kingWenNumber] of Object.entries(pureHexagrams)) {
      expect(definitions.get(`liuyao.trigram.${slug}`)?.sources[0]?.locator).toBe(
        `rules/palace-and-generation.md:KW ${kingWenNumber}`,
      );
      expect(definitions.get(`liuyao.palace.${slug}`)?.sources[0]?.locator).toBe(
        `rules/palace-and-generation.md:KW ${kingWenNumber}`,
      );
      expect(definitions.get(`liuyao.palace.${slug}`)?.sources[0]?.note).toContain("Normalized");
    }
    const relationLocators = {
      parents: "parents",
      siblings: "siblings",
      offspring: "offspring",
      wealth: "wealth",
      "official-ghost": "officer-ghost",
    };
    for (const [slug, upstream] of Object.entries(relationLocators)) {
      expect(definitions.get(`liuyao.relation.${slug}`)?.sources[0]).toMatchObject({
        locator: `rules/six-relatives.md:relation ${upstream}`,
        revision: "0bb53f14c1cd379afeeccaa5a3dbb8531686ffe9",
      });
    }
    expect(definitions.get("liuyao.relation.official-ghost")?.sources[0]?.note).toContain(
      "Normalized",
    );
    for (const role of ["world", "response"]) {
      expect(definitions.get(`liuyao.role.${role}`)?.sources[0]?.locator).toBe(
        "rules/palace-and-generation.md:Generation index → shi / ying",
      );
      expect(definitions.get(`liuyao.role.${role}`)?.sources[0]?.note).toContain("Normalized");
    }
    for (const definition of [...definitions.values()].filter((item) => item.kind === "generation-state")) {
      expect(definition.sources[0]?.locator).toMatch(/^tables\.json#\/generation_names\/[0-7]$/);
      expect(definition.sources[0]?.note).toContain("Normalized");
    }

    expect(liuyaoStaticTables.provenance.map((item) => item.locator)).toEqual([
      "tables.json",
      "rules/najia-branches.md:Najia branch assignment; Earthly branch → element",
      "rules/palace-and-generation.md:KW 1-64; Generation index → shi / ying",
    ]);
    expect(liuyaoStaticTables.provenance.every((item) =>
      item.sourceId === "yigram-najia-rules" &&
      item.revision === "0bb53f14c1cd379afeeccaa5a3dbb8531686ffe9"
    )).toBe(true);
  });

  it("exhaustively validates supplemental rows against normalized constants and rejects pin drift", () => {
    const pinned = pinnedSourceBytes();
    expect(validatePinnedYigramSources(pinned)).toMatchObject({
      hexagramRows: { length: 64 },
      najiaRows: { length: 8 },
      relationRows: { length: 5 },
    });

    expect(() => validatePinnedYigramSources({
      ...pinned,
      palaceAndGeneration: `${pinned.palaceAndGeneration}\n`,
    })).toThrow(
      "Pinned YiGram source hash mismatch for rules/palace-and-generation.md",
    );
    expect(() => validatePinnedYigramSources({
      ...pinned,
      tablesJson: `${pinned.tablesJson} `,
    })).toThrow("Pinned YiGram source hash mismatch for yigram-tables.json");
    expect(() => validatePinnedYigramSources({
      ...pinned,
      sixRelations: pinned.sixRelations.replace("officer-ghost", "official-ghost"),
    })).toThrow("Pinned YiGram source hash mismatch for rules/six-relatives.md");
  });

  it("normalizes all 64 hexagrams without upgrading audit status", () => {
    const result = importYigramTables(source);

    expect(result.hexagrams).toHaveLength(64);
    expect(result.auditStatus).toBe("upstream-unaudited-draft");
    expect(result.hexagrams.find((item) => item.id === "liuyao.hexagram.01")).toMatchObject({
      palaceId: "liuyao.palace.qian",
      worldLine: 6,
      responseLine: 3,
    });
  });

  it("generates immutable calculator display labels from the pinned YiGram identities", () => {
    expect(Object.keys(liuyaoStaticTables.displayByHexagramId)).toHaveLength(64);
    expect(liuyaoStaticTables.displayByHexagramId["liuyao.hexagram.01"]).toEqual({
      name: "Heaven",
      lowerTrigram: { name: "Qian", chinese: "乾", element: "Metal" },
      upperTrigram: { name: "Qian", chinese: "乾", element: "Metal" },
    });
    expect(liuyaoStaticTables.displayByHexagramId["liuyao.hexagram.64"]).toEqual({
      name: "Before Completion",
      lowerTrigram: { name: "Kan", chinese: "坎", element: "Water" },
      upperTrigram: { name: "Li", chinese: "離", element: "Fire" },
    });
    expect(Object.isFrozen(liuyaoStaticTables.displayByHexagramId)).toBe(true);
    expect(Object.isFrozen(
      liuyaoStaticTables.displayByHexagramId["liuyao.hexagram.64"]?.lowerTrigram,
    )).toBe(true);
  });

  it("emits the complete canonical identity set and never fabricates missing stems", () => {
    const result = importYigramTables(source);
    const kinds = (kind: string) => result.definitions.filter((item) => item.kind === kind);

    expect(new Set(result.hexagrams.map((item) => item.kingWenNumber)).size).toBe(64);
    expect(new Set(result.hexagrams.map((item) => item.binary)).size).toBe(64);
    expect(result.hexagrams.map((item) => item.id)).toEqual(
      Array.from({ length: 64 }, (_, index) => `liuyao.hexagram.${String(index + 1).padStart(2, "0")}`),
    );
    expect(result.hexagrams.find((item) => item.id === "liuyao.hexagram.11")).toMatchObject({
      binary: "111000",
      palaceId: "liuyao.palace.kun",
      worldLine: 3,
      responseLine: 6,
    });
    expect(Object.keys(result.najiaByTrigram)).toHaveLength(8);
    expect(Object.values(result.najiaByTrigram).flat()).toHaveLength(48);
    expect(Object.values(result.najiaByTrigram).flat().every((item) => item.stemId === null)).toBe(true);
    expect(kinds("trigram")).toHaveLength(8);
    expect(kinds("palace")).toHaveLength(8);
    expect(kinds("line-role").map((item) => item.id)).toEqual([
      "liuyao.role.response",
      "liuyao.role.world",
    ]);
    expect(kinds("generation-state")).toHaveLength(8);
    expect(kinds("line-relation").map((item) => item.id)).toEqual([
      "liuyao.relation.official-ghost",
      "liuyao.relation.offspring",
      "liuyao.relation.parents",
      "liuyao.relation.siblings",
      "liuyao.relation.wealth",
    ]);
    expect(result.definitions).toHaveLength(95);
    expect(result.definitions.map((item) => item.id)).toEqual(
      [...result.definitions.map((item) => item.id)].sort(),
    );
    expect(result.definitions.every((item) => item.status === "proposed")).toBe(true);
    expect(result.definitions.every((item) => item.sources.every((ref) =>
      ref.sourceId === "yigram-najia-rules" &&
      ref.revision === "0bb53f14c1cd379afeeccaa5a3dbb8531686ffe9"
    ))).toBe(true);
  });

  it.each([
    ["missing version", (input: MutableSource) => { input.version = undefined; }, "Expected non-empty string at $.version"],
    ["missing audit status", (input: MutableSource) => { input.audit_status = undefined; }, "Expected non-empty string at $.audit_status"],
    ["non-binary key", (input: MutableSource) => {
      const record = input.palace_by_hexagram["111111"]!;
      delete input.palace_by_hexagram["111111"];
      input.palace_by_hexagram["11111x"] = record;
    }, "Invalid six-line binary key: 11111x"],
    ["unexpected per-record King Wen override", (input: MutableSource) => {
      input.palace_by_hexagram["000000"]!.king_wen_number = 1;
    }, "Expected $.palace_by_hexagram.000000 keys generation_index, palace"],
    ["invalid world/response distance", (input: MutableSource) => {
      input.shi_ying_by_generation["0"] = [6, 2];
    }, "Invalid world/response distance at generation 0"],
    ["unknown branch", (input: MutableSource) => {
      input.najia_branch.qian!["1"] = "not-a-branch";
    }, "Unknown branch not-a-branch at $.najia_branch.qian.1"],
  ] as const)("rejects malformed input: %s", (_name, mutate, message) => {
    const input = mutableSource();
    mutate(input);

    expect(() => importYigramTables(input)).toThrow(message);
  });

  it.each([
    ["unknown root key", (input: MutableSource) => {
      (input as unknown as Record<string, unknown>).unexpected = true;
    }, "Expected $ keys"],
    ["unknown hexagram-record key", (input: MutableSource) => {
      input.palace_by_hexagram["111111"]!.ignored = true;
    }, "Expected $.palace_by_hexagram.111111 keys generation_index, palace"],
    ["ignored source-policy drift", (input: MutableSource) => {
      input.source_policy = "changed but previously ignored";
    }, "Unexpected YiGram source_policy"],
    ["swapped relation semantics", (input: MutableSource) => {
      input.six_relative_rule.generates_self = "offspring";
      input.six_relative_rule.self_generates = "parents";
    }, "Expected $.six_relative_rule.generates_self to be parents"],
    ["arbitrary optional relation marker", (input: MutableSource) => {
      input.six_relative_rule.upstream_self_marker = "self";
    }, "Unknown six-relative rule key: upstream_self_marker"],
    ["prototype-chain generation name", (input: MutableSource) => {
      input.generation_names["0"] = "constructor";
    }, "Unknown generation name: constructor"],
    ["own dangerous relation key", (input: MutableSource) => {
      Object.defineProperty(input.six_relative_rule, "__proto__", {
        configurable: true,
        enumerable: true,
        value: "self",
        writable: true,
      });
    }, "Unsafe key __proto__ at $.six_relative_rule"],
    ["missing ignored nested entry", (input: MutableSource) => {
      delete input.casting_probability["6"];
    }, "Expected $.casting_probability keys 6, 7, 8, 9"],
    ["extra ignored nested entry", (input: MutableSource) => {
      input.use_spirit_default.unknown = null;
    }, "Expected $.use_spirit_default keys business, career, finance, health, life, other, relationship"],
  ] as const)("fails closed for malformed schema drift: %s", (_name, mutate, message) => {
    const input = mutableSource();
    mutate(input);

    expect(() => importYigramTables(input)).toThrow(message);
  });

  it.each(["__proto__", "prototype", "constructor"])(
    "rejects dangerous key %s at a nested generated-data path",
    (key) => {
      const input = mutableSource();
      Object.defineProperty(input.palace_by_hexagram["111111"]!, key, {
        configurable: true,
        enumerable: false,
        value: "unsafe",
        writable: true,
      });

      expect(() => importYigramTables(input)).toThrow(
        `Unsafe key ${key} at $.palace_by_hexagram.111111`,
      );
    },
  );

  it("rejects a non-enumerable unknown hexagram key", () => {
    const input = mutableSource();
    Object.defineProperty(input.palace_by_hexagram, "hidden", {
      configurable: true,
      enumerable: false,
      value: input.palace_by_hexagram["111111"],
      writable: true,
    });

    expect(() => importYigramTables(input)).toThrow("Invalid six-line binary key: hidden");
  });

  it("rejects a non-enumerable unknown six-relative key", () => {
    const input = mutableSource();
    Object.defineProperty(input.six_relative_rule, "hidden", {
      configurable: true,
      enumerable: false,
      value: "self",
      writable: true,
    });

    expect(() => importYigramTables(input)).toThrow("Unknown six-relative rule key: hidden");
  });

  it("rejects symbol keys and accessors without invoking getters", () => {
    const symbolInput = mutableSource();
    Object.defineProperty(symbolInput.six_relative_rule, Symbol("hidden"), {
      configurable: true,
      enumerable: false,
      value: "self",
      writable: true,
    });
    expect(() => importYigramTables(symbolInput)).toThrow(
      "Unsafe symbol key at $.six_relative_rule",
    );

    const accessorInput = mutableSource();
    let getterInvoked = false;
    Object.defineProperty(accessorInput.six_relative_rule, "generates_self", {
      configurable: true,
      enumerable: true,
      get() {
        getterInvoked = true;
        throw new Error("getter must not execute");
      },
    });

    expect(() => importYigramTables(accessorInput)).toThrow(
      "Unsafe accessor key generates_self at $.six_relative_rule",
    );
    expect(getterInvoked).toBe(false);
  });

  it("uses own properties while accepting a null-prototype source map", () => {
    const input = mutableSource();
    const nullPrototypeNames = Object.assign(Object.create(null), input.generation_names);
    input.generation_names = nullPrototypeNames;

    expect(importYigramTables(input).hexagrams).toHaveLength(64);

    const inheritedNames = Object.assign(
      Object.create({ "0": "native" }),
      Object.fromEntries(Object.entries(input.generation_names).filter(([key]) => key !== "0")),
    );
    input.generation_names = inheritedNames;
    expect(() => importYigramTables(input)).toThrow(
      "Expected $.generation_names keys 0, 1, 2, 3, 4, 5, 6, 7",
    );
  });

  it("retains an upstream neutral or self relation marker as its own definition", () => {
    const input = mutableSource();
    input.six_relative_rule.self = "self";

    const selfDefinition = importYigramTables(input).definitions.find(
      (item) => item.id === "liuyao.relation.self",
    );
    expect(selfDefinition?.sources[0]?.locator).toBe("tables.json#/six_relative_rule/self");
    expect(selfDefinition?.sources[0]?.note).toContain("optional upstream neutral/self marker");
  });

  it("deeply freezes the generated runtime snapshot", () => {
    const firstHexagram = liuyaoStaticTables.hexagrams[0]!;
    const firstNajia = liuyaoStaticTables.najiaByTrigram["liuyao.trigram.qian"]![0]!;
    const firstProvenance = liuyaoStaticTables.provenance[0]!;

    expect(Object.isFrozen(liuyaoStaticTables)).toBe(true);
    expect(Object.isFrozen(liuyaoStaticTables.hexagrams)).toBe(true);
    expect(Object.isFrozen(firstHexagram)).toBe(true);
    expect(Object.isFrozen(liuyaoStaticTables.najiaByTrigram)).toBe(true);
    expect(Object.isFrozen(liuyaoStaticTables.najiaByTrigram["liuyao.trigram.qian"])).toBe(true);
    expect(Object.isFrozen(firstNajia)).toBe(true);
    expect(Object.isFrozen(liuyaoStaticTables.provenance)).toBe(true);
    expect(Object.isFrozen(firstProvenance)).toBe(true);

    expect(() => {
      (firstHexagram as unknown as { worldLine: number }).worldLine = 1;
    }).toThrow(TypeError);
    expect(() => {
      (liuyaoStaticTables.hexagrams as unknown as unknown[]).pop();
    }).toThrow(TypeError);
    expect(() => {
      (firstNajia as unknown as { branchId: string }).branchId = "common.branch.hai";
    }).toThrow(TypeError);
    expect(() => {
      (firstProvenance as unknown as { note: string }).note = "mutated";
    }).toThrow(TypeError);

    expect(firstHexagram.worldLine).toBe(6);
    expect(firstNajia.branchId).toBe("common.branch.zi");
    expect(firstProvenance.note).toContain("Pinned unaudited YiGram machine tables");
  });

  it("renders byte-stable generated artifacts", () => {
    const rendered = renderYigramArtifacts(importYigramTables(source));
    const bytes = Object.entries(rendered)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([name, contents]) => `${name}\0${contents}`)
      .join("\0");

    expect(createHash("sha256").update(bytes).digest("hex")).toBe(
      "90682c2ab0b0208c3123f1db52de1118f7b7ba4630f8fd6716b41be9c0262158",
    );
  });

  it("certifies renderer input before any caller-controlled traversal", () => {
    const imported = importYigramTables(source);
    let getterCount = 0;
    const hostilePrototype = Object.create(Array.prototype);
    Object.defineProperty(hostilePrototype, "map", {
      configurable: true,
      get() {
        getterCount += 1;
        throw new Error("renderer must not invoke caller-controlled map");
      },
    });
    Object.setPrototypeOf(imported.definitions, hostilePrototype);

    expect(() => renderYigramArtifacts(imported)).toThrow(
      "Unsafe array prototype at result.definitions",
    );
    expect(getterCount).toBe(0);
  });
});

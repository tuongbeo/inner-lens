import { createHash } from "node:crypto";
import source from "../../standards/vendor/liuyao/yigram-tables.json";
import { describe, expect, it } from "vitest";
import {
  importYigramTables,
  renderYigramArtifacts,
} from "../../scripts/import-yigram-tables.js";

interface MutableSource {
  version?: unknown;
  audit_status?: unknown;
  palace_by_hexagram: Record<string, Record<string, unknown>>;
  shi_ying_by_generation: Record<string, unknown>;
  najia_branch: Record<string, Record<string, unknown>>;
  six_relative_rule: Record<string, unknown>;
}

function mutableSource(): MutableSource {
  return structuredClone(source) as unknown as MutableSource;
}

describe("YiGram table importer", () => {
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
    ["duplicate King Wen number", (input: MutableSource) => {
      input.palace_by_hexagram["000000"]!.king_wen_number = 1;
    }, "Duplicate King Wen number in imported hexagrams"],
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

  it("retains an upstream neutral or self relation marker as its own definition", () => {
    const input = mutableSource();
    input.six_relative_rule.upstream_self_marker = "self";

    expect(importYigramTables(input).definitions.map((item) => item.id)).toContain(
      "liuyao.relation.self",
    );
  });

  it("renders byte-stable generated artifacts", () => {
    const rendered = renderYigramArtifacts(importYigramTables(source));
    const bytes = Object.entries(rendered)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([name, contents]) => `${name}\0${contents}`)
      .join("\0");

    expect(createHash("sha256").update(bytes).digest("hex")).toBe(
      "f15b051ece5e8ea05529fd1251b3015723eeedd9d1043b167baf5ffb1524619e",
    );
  });
});

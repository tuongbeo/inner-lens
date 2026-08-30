import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { parseCanonicalId } from "../../src/standards/canonical-id.js";
import { omdsCatalog } from "../../src/standards/catalog.js";
import { ganzhiSourceRefs } from "../../src/calculators/liuyao/ganzhi.js";
import { deriveHexagrams } from "../../src/calculators/liuyao/hexagrams.js";
import {
  deriveHiddenLines,
  hiddenLineSourceRefs,
} from "../../src/calculators/liuyao/hidden-lines.js";
import {
  sixSpiritSourceRefs,
  spiritSequence,
} from "../../src/calculators/liuyao/six-spirits.js";
import {
  deriveStrengthStates,
  strengthSourceRefs,
} from "../../src/calculators/liuyao/strength.js";
import type { GanzhiContext } from "../../src/calculators/liuyao/types.js";

const SPIRIT_ORDER = [
  "liuyao.spirit.qinglong",
  "liuyao.spirit.zhuque",
  "liuyao.spirit.gouchen",
  "liuyao.spirit.tengshe",
  "liuyao.spirit.baihu",
  "liuyao.spirit.xuanwu",
] as const;

describe("Liuyao Six Spirits", () => {
  it.each([
    ["common.stem.jia", 0],
    ["common.stem.yi", 0],
    ["common.stem.bing", 1],
    ["common.stem.ding", 1],
    ["common.stem.wu", 2],
    ["common.stem.ji", 3],
    ["common.stem.geng", 4],
    ["common.stem.xin", 4],
    ["common.stem.ren", 5],
    ["common.stem.gui", 5],
  ] as const)("starts %s at the pinned spirit index", (stemId, start) => {
    const expected = Array.from(
      { length: 6 },
      (_, offset) => SPIRIT_ORDER[(start + offset) % SPIRIT_ORDER.length],
    );
    expect(spiritSequence(parseCanonicalId(stemId))).toEqual(expected);
  });
});

describe("Liuyao hidden lines", () => {
  it("preserves the Qian palace-base wealth assignment for Tian Feng Gou", () => {
    const { primary } = deriveHexagrams([8, 7, 7, 7, 7, 7]);
    expect(deriveHiddenLines(primary, [
      parseCanonicalId("liuyao.relation.parents"),
      parseCanonicalId("liuyao.relation.offspring"),
      parseCanonicalId("liuyao.relation.siblings"),
      parseCanonicalId("liuyao.relation.official-ghost"),
      parseCanonicalId("liuyao.relation.siblings"),
      parseCanonicalId("liuyao.relation.parents"),
    ])).toEqual([{
      sourcePosition: 2,
      stemId: "common.stem.jia",
      branchId: "common.branch.yin",
      elementId: "common.element.wood",
      relationId: "liuyao.relation.wealth",
    }]);
  });

  it("preserves the Qian palace-base offspring assignment for Huo Di Jin", () => {
    const { primary } = deriveHexagrams([8, 8, 8, 7, 8, 7]);
    expect(deriveHiddenLines(primary, [
      parseCanonicalId("liuyao.relation.parents"),
      parseCanonicalId("liuyao.relation.official-ghost"),
      parseCanonicalId("liuyao.relation.wealth"),
      parseCanonicalId("liuyao.relation.siblings"),
      parseCanonicalId("liuyao.relation.parents"),
      parseCanonicalId("liuyao.relation.official-ghost"),
    ])).toEqual([{
      sourcePosition: 1,
      stemId: "common.stem.jia",
      branchId: "common.branch.zi",
      elementId: "common.element.water",
      relationId: "liuyao.relation.offspring",
    }]);
  });

  it("emits one first palace-base occurrence per absent relation in bottom-to-top order", () => {
    const { primary } = deriveHexagrams([8, 8, 8, 8, 7, 7]);
    const visibleRelations = [
      parseCanonicalId("liuyao.relation.parents"),
      parseCanonicalId("liuyao.relation.official-ghost"),
      parseCanonicalId("liuyao.relation.wealth"),
      parseCanonicalId("liuyao.relation.parents"),
      parseCanonicalId("liuyao.relation.official-ghost"),
      parseCanonicalId("liuyao.relation.wealth"),
    ] as const;
    const originalPrimary = structuredClone(primary);

    expect(deriveHiddenLines(primary, visibleRelations)).toEqual([
      {
        sourcePosition: 1,
        stemId: "common.stem.jia",
        branchId: "common.branch.zi",
        elementId: "common.element.water",
        relationId: "liuyao.relation.offspring",
      },
      {
        sourcePosition: 5,
        stemId: "common.stem.ren",
        branchId: "common.branch.shen",
        elementId: "common.element.metal",
        relationId: "liuyao.relation.siblings",
      },
    ]);
    expect(primary).toEqual(originalPrimary);
    expect(visibleRelations).toEqual([
      "liuyao.relation.parents",
      "liuyao.relation.official-ghost",
      "liuyao.relation.wealth",
      "liuyao.relation.parents",
      "liuyao.relation.official-ghost",
      "liuyao.relation.wealth",
    ]);
  });
});

function strengthContext(input: {
  monthBranchId: string;
  dayBranchId: string;
  voidBranchIds: [string, string];
}): GanzhiContext {
  return {
    year: {
      stemId: parseCanonicalId("common.stem.bing"),
      branchId: parseCanonicalId("common.branch.wu"),
    },
    month: {
      stemId: parseCanonicalId("common.stem.jia"),
      branchId: parseCanonicalId(input.monthBranchId),
    },
    day: {
      stemId: parseCanonicalId("common.stem.jia"),
      branchId: parseCanonicalId(input.dayBranchId),
    },
    hour: {
      stemId: parseCanonicalId("common.stem.xin"),
      branchId: parseCanonicalId("common.branch.wei"),
    },
    voidBranchIds: input.voidBranchIds.map(parseCanonicalId) as [
      ReturnType<typeof parseCanonicalId>,
      ReturnType<typeof parseCanonicalId>,
    ],
  };
}

describe("Liuyao independent strength states", () => {
  it("emits support, break, clash, and void independently in stable canonical order", () => {
    const ganzhi = strengthContext({
      monthBranchId: "common.branch.wei",
      dayBranchId: "common.branch.wei",
      voidBranchIds: ["common.branch.chou", "common.branch.yin"],
    });
    const original = structuredClone(ganzhi);

    expect(deriveStrengthStates({ branchId: parseCanonicalId("common.branch.chou") }, ganzhi))
      .toEqual([
        "liuyao.state.month-supported",
        "liuyao.state.month-broken",
        "liuyao.state.day-supported",
        "liuyao.state.day-clashed",
        "liuyao.state.void",
      ]);
    expect(ganzhi).toEqual(original);
  });

  it("marks generating month and day branches as independent support", () => {
    const ganzhi = strengthContext({
      monthBranchId: "common.branch.shen",
      dayBranchId: "common.branch.you",
      voidBranchIds: ["common.branch.xu", "common.branch.hai"],
    });

    expect(deriveStrengthStates({ branchId: parseCanonicalId("common.branch.zi") }, ganzhi))
      .toEqual([
        "liuyao.state.month-supported",
        "liuyao.state.day-supported",
      ]);
  });

  it("emits no score or combined verdict when no marker applies", () => {
    const states = deriveStrengthStates(
      { branchId: parseCanonicalId("common.branch.zi") },
      strengthContext({
        monthBranchId: "common.branch.yin",
        dayBranchId: "common.branch.chen",
        voidBranchIds: ["common.branch.shen", "common.branch.you"],
      }),
    );
    expect(states).toEqual([]);
    expect(Object.keys(states)).toEqual([]);
  });

  it.each([
    ["common.branch.zi", "common.branch.wu"],
    ["common.branch.wu", "common.branch.zi"],
    ["common.branch.chou", "common.branch.wei"],
    ["common.branch.wei", "common.branch.chou"],
    ["common.branch.yin", "common.branch.shen"],
    ["common.branch.shen", "common.branch.yin"],
    ["common.branch.mao", "common.branch.you"],
    ["common.branch.you", "common.branch.mao"],
    ["common.branch.chen", "common.branch.xu"],
    ["common.branch.xu", "common.branch.chen"],
    ["common.branch.si", "common.branch.hai"],
    ["common.branch.hai", "common.branch.si"],
  ] as const)("marks the pinned %s to %s clash as month break and day clash", (source, target) => {
    const states = deriveStrengthStates(
      { branchId: parseCanonicalId(target) },
      strengthContext({
        monthBranchId: source,
        dayBranchId: source,
        voidBranchIds: ["common.branch.zi", "common.branch.chou"],
      }),
    );

    expect(states).toEqual(expect.arrayContaining([
      "liuyao.state.month-broken",
      "liuyao.state.day-clashed",
    ]));
    expect(new Set(states).size).toBe(states.length);
  });
});

describe("Liuyao advanced OMDS facts", () => {
  it("deep-freezes every exported provenance array and record", () => {
    for (const sourceRefs of [
      ganzhiSourceRefs,
      sixSpiritSourceRefs,
      hiddenLineSourceRefs,
      strengthSourceRefs,
    ]) {
      expect(Object.isFrozen(sourceRefs)).toBe(true);
      expect(sourceRefs.length).toBeGreaterThan(0);
      for (const sourceRef of sourceRefs) expect(Object.isFrozen(sourceRef)).toBe(true);
    }
  });

  it("resolves every emitted spirit and state ID", () => {
    const emittedIds = [
      ...SPIRIT_ORDER,
      "liuyao.state.month-supported",
      "liuyao.state.month-broken",
      "liuyao.state.day-supported",
      "liuyao.state.day-clashed",
      "liuyao.state.void",
    ].map(parseCanonicalId);

    for (const id of emittedIds) expect(omdsCatalog.getDefinition(id).id).toBe(id);
  });

  it.each([
    ["standards/vendor/liuyao/yaomancy/hexagram.py", "cc14eb94b3d1c5191f214b814e65801ace945bcbe41f54a7aef43fb5602ffb8e"],
    ["standards/vendor/liuyao/yaomancy/calendar.py", "eea545a04e2e7dc97a3b3e64c54c52ee9a0e3a100d7c5e8565afb772cde77616"],
    ["standards/vendor/liuyao/yaomancy/analysis.py", "ce6bfc16129d62e43da62ea37d681e117ac9dce3f0e44ac0620a9294eddca644"],
    ["standards/vendor/liuyao/calendar-boundary-dispute.json", "6c86a9c5c6bfae6c9222bc75795d9d2ac13719aaa4492eeed6315297a04b8cd9"],
  ] as const)("hash-locks the exact pinned source artifact %s", (filename, expectedHash) => {
    expect(createHash("sha256").update(readFileSync(filename)).digest("hex")).toBe(expectedHash);
  });

  it("keeps deterministic fact modules free of runtime clocks, randomness, process, and network access", () => {
    for (const filename of [
      "src/calculators/liuyao/ganzhi.ts",
      "src/calculators/liuyao/six-spirits.ts",
      "src/calculators/liuyao/hidden-lines.ts",
      "src/calculators/liuyao/strength.ts",
      "src/calculators/liuyao/provenance.ts",
    ]) {
      const source = readFileSync(filename, "utf8");
      expect(source).not.toMatch(/\bDate\.now\s*\(|\bnew Date\s*\(\s*\)|\bMath\.random\s*\(|\bcrypto\b|\bfetch\s*\(|node:child_process|node:fs/u);
    }
  });
});

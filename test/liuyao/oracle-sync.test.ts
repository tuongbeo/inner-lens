import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

import cases from "../../conformance/liuyao/cases.json";
import disputes from "../../conformance/liuyao/disputes.json";
import bopoFixture from "../../conformance/liuyao/oracles/bopo-9cf11916.json";
import yaomancyFixture from "../../conformance/liuyao/oracles/yaomancy-53291663.json";
import { LiuyaoCalculator } from "../../src/calculators/liuyao-calculator.js";

import {
  buildExpectedCases,
  assertDisputesResolved,
  checkCalendarBoundaryResolution,
  checkOracleFixtures,
  compareOracleCase,
  normalizeBopo,
  normalizeYaomancy,
  stableJson,
  validateCaseCorpus,
  validateCalendarBoundaryResolution,
  validateDisputes,
  validateFixtureDocument,
} from "../../scripts/sync-liuyao-oracles.js";

function stableDigest(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(JSON.parse(stableJson(value)))).digest("hex");
}

function rehashFixture(fixture: {
  fixtureHash: string;
  entries: Array<{ factsHash: string; facts: unknown }>;
}): void {
  for (const entry of fixture.entries) entry.factsHash = stableDigest(entry.facts);
  fixture.fixtureHash = stableDigest(fixture.entries);
}

function qianRawEntry() {
  const assignments = [
    ["甲", "子", "水", "子孙", "青龙", null],
    ["甲", "寅", "木", "妻财", "朱雀", null],
    ["甲", "辰", "土", "父母", "勾陈", "应"],
    ["壬", "午", "火", "官鬼", "螣蛇", null],
    ["壬", "申", "金", "兄弟", "白虎", null],
    ["壬", "戌", "土", "父母", "玄武", "世"],
  ] as const;
  return {
    caseId: "static-111111",
    primary: {
      bits: "111111",
      name: "乾为天",
      palace: "乾",
      palaceWuxing: "金",
      guaType: "本宫",
      worldLine: 6,
      responseLine: 3,
      lines: assignments.map(([gan, zhi, wuxing, liuqin, liushen, shiying], offset) => ({
        position: offset + 1,
        yinYang: "阳",
        gan,
        zhi,
        wuxing,
        liuqin,
        liushen,
        shiying,
      })),
    },
    hidden: [],
    changed: null,
    ganzhi: null,
    strength: null,
  };
}

describe("Liuyao oracle corpus", () => {
  it("defines every static hexagram and deterministic landmark coverage", () => {
    const cases = buildExpectedCases();
    const staticCases = cases.filter((testCase) => testCase.kind === "static");
    const landmarks = cases.filter((testCase) => testCase.kind === "landmark");

    expect(staticCases).toHaveLength(64);
    expect(new Set(staticCases.map((testCase) => testCase.lines.join(""))).size).toBe(64);
    expect(landmarks.length).toBeGreaterThanOrEqual(16);
    expect(new Set(landmarks.flatMap((testCase) => testCase.movingPositions))).toEqual(
      new Set([1, 2, 3, 4, 5, 6]),
    );
    expect(new Set(landmarks.flatMap((testCase) => testCase.coverage).filter((label) =>
      label.startsWith("changed-relation-") && label !== "changed-relation-dispute"
    ))).toEqual(new Set([
      "changed-relation-parents",
      "changed-relation-siblings",
      "changed-relation-offspring",
      "changed-relation-wealth",
      "changed-relation-official-ghost",
    ]));
    expect(cases.map((testCase) => testCase.caseId)).toEqual(
      cases.map((testCase) => testCase.caseId).toSorted(),
    );
  });

  it("locks the shared hidden-line overlap across all 64 static charts", async () => {
    type HiddenLine = {
      sourcePosition: number;
      stemId: string;
      branchId: string;
      elementId: string;
      relationId: string;
    };
    type StaticEntry = {
      caseId: string;
      factSubset: string[];
      facts: { lines: Array<{ hiddenLine: HiddenLine | null }> };
    };
    const fixtureEntries = [yaomancyFixture, bopoFixture].map((fixture) =>
      (fixture as unknown as { entries: StaticEntry[] }).entries.filter(({ caseId }) =>
        caseId.startsWith("static-")
      )
    );

    for (const entries of fixtureEntries) {
      expect(entries).toHaveLength(64);
      expect(entries.every(({ factSubset }) => factSubset.includes("hidden-lines"))).toBe(true);
      expect(entries.filter(({ facts }) => facts.lines.some(({ hiddenLine }) => hiddenLine !== null)))
        .toHaveLength(44);
      expect(entries.flatMap(({ facts }) => facts.lines).filter(({ hiddenLine }) => hiddenLine !== null))
        .toHaveLength(56);

      expect(entries.find(({ caseId }) => caseId === "static-000000")!.facts.lines
        .every(({ hiddenLine }) => hiddenLine === null)).toBe(true);
      expect(entries.find(({ caseId }) => caseId === "static-000001")!.facts.lines
        .map(({ hiddenLine }) => hiddenLine).filter(Boolean)).toEqual([{
          sourcePosition: 5,
          stemId: "common.stem.ren",
          branchId: "common.branch.shen",
          elementId: "common.element.metal",
          relationId: "liuyao.relation.siblings",
        }]);
      expect(entries.find(({ caseId }) => caseId === "static-000011")!.facts.lines
        .map(({ hiddenLine }) => hiddenLine).filter(Boolean)).toEqual([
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
    }

    const liveCounts: number[] = [];
    const calculator = new LiuyaoCalculator();
    for (const testCase of cases.filter(({ kind }) => kind === "static")) {
      const reading = await calculator.calculate({
        system: "liuyao",
        liuyao: { lines: [...testCase.lines] },
      });
      liveCounts.push(reading.lines.filter(({ hiddenLine }) => hiddenLine !== null).length);
    }
    expect(liveCounts.filter((count) => count > 0)).toHaveLength(44);
    expect(liveCounts.reduce((sum, count) => sum + count, 0)).toBe(56);
    expect(liveCounts.filter((count) => count === 0)).toHaveLength(20);
    expect(liveCounts.filter((count) => count === 1)).toHaveLength(32);
    expect(liveCounts.filter((count) => count === 2)).toHaveLength(12);
  });

  it("declares changed-chart source overlaps and precise exclusions", () => {
    type FixtureAudit = {
      extractor: { entrypoints: string[]; exclusions: string[] };
      entries: Array<{
        caseId: string;
        factSubset: string[];
        facts: {
          changed?: {
            palaceId: string;
            palaceElementId?: string;
            generationId?: string;
            worldLine?: number;
            responseLine?: number;
          };
        };
      }>;
    };
    const yaomancy = yaomancyFixture as unknown as FixtureAudit;
    const bopo = bopoFixture as unknown as FixtureAudit;
    const movingId = "landmark-moving-1";
    const yaomancyEntry = yaomancy.entries.find(({ caseId }) => caseId === movingId)!;
    const bopoEntry = bopo.entries.find(({ caseId }) => caseId === movingId)!;

    expect(yaomancy.extractor.entrypoints).toContain("find_fushen");
    expect(yaomancyEntry.factSubset).toEqual([
      "primary", "lines", "hidden-lines", "changed", "changed-palace", "changed-structure",
    ]);
    expect(bopoEntry.factSubset).toEqual([
      "primary", "lines", "hidden-lines", "changed", "changed-palace",
    ]);
    expect(yaomancyEntry.facts.changed).toMatchObject({
      palaceId: expect.stringMatching(/^liuyao\.palace\./u),
      palaceElementId: expect.stringMatching(/^common\.element\./u),
      generationId: expect.stringMatching(/^liuyao\.generation\./u),
      worldLine: expect.any(Number),
      responseLine: expect.any(Number),
    });
    expect(bopoEntry.facts.changed).toMatchObject({
      palaceId: expect.stringMatching(/^liuyao\.palace\./u),
    });
    expect(bopoEntry.facts.changed).not.toHaveProperty("palaceElementId");
    expect(bopo.extractor.exclusions).toContain(
      "changed.palaceElementId/generationId/worldLine/responseLine: data['bian'] does not publish them",
    );
    expect(yaomancy.extractor.exclusions).toContain(
      "kingWenNumber/lowerTrigramId/upperTrigramId: upstream chart surfaces do not publish these canonical fields",
    );
  });

  it("binds every named void landmark to its actual pair in both sources and Inner Lens", async () => {
    const expected = new Map([
      ["zi-chou", ["common.branch.zi", "common.branch.chou"]],
      ["yin-mao", ["common.branch.yin", "common.branch.mao"]],
      ["chen-si", ["common.branch.chen", "common.branch.si"]],
      ["wu-wei", ["common.branch.wu", "common.branch.wei"]],
      ["shen-you", ["common.branch.shen", "common.branch.you"]],
      ["xu-hai", ["common.branch.xu", "common.branch.hai"]],
    ] as const);
    const expectedDates = new Map([
      ["zi-chou", "2026-02-09T14:30:00+08:00"],
      ["yin-mao", "2026-01-30T14:30:00+08:00"],
      ["chen-si", "2026-01-20T14:30:00+08:00"],
      ["wu-wei", "2026-01-10T14:30:00+08:00"],
      ["shen-you", "2026-03-01T14:30:00+08:00"],
      ["xu-hai", "2026-02-19T14:30:00+08:00"],
    ] as const);
    type TimedEntry = { caseId: string; facts: { ganzhi: { voidBranchIds: string[] } } };
    const sourceEntries = [yaomancyFixture, bopoFixture].map((fixture) =>
      (fixture as unknown as { entries: TimedEntry[] }).entries
    );
    const calculator = new LiuyaoCalculator();

    for (const [pair, voidBranchIds] of expected) {
      const caseId = `landmark-void-${pair}`;
      const testCase = cases.find((candidate) => candidate.caseId === caseId)!;
      expect(testCase.castAt).toBe(expectedDates.get(pair));
      expect(testCase.coverage).toContain(`void-pair-${pair}`);
      for (const entries of sourceEntries) {
        expect(entries.find((entry) => entry.caseId === caseId)!.facts.ganzhi.voidBranchIds)
          .toEqual(voidBranchIds);
      }
      const reading = await calculator.calculate({
        system: "liuyao",
        liuyao: {
          lines: [...testCase.lines],
          castAt: testCase.castAt,
          timezone: testCase.timezone,
        },
      });
      expect(reading.ganzhi?.voidBranchIds).toEqual(voidBranchIds);
    }
  });
});

describe("Liuyao oracle normalization", () => {
  const testCase = buildExpectedCases().find(({ caseId }) => caseId === "static-111111")!;

  it("normalizes source facts without mutating the upstream record", () => {
    const yaomancyRaw = qianRawEntry();
    const bopoRaw = structuredClone(yaomancyRaw);
    const yaomancyBefore = structuredClone(yaomancyRaw);
    const bopoBefore = structuredClone(bopoRaw);

    const yaomancy = normalizeYaomancy(yaomancyRaw, testCase);
    const bopo = normalizeBopo(bopoRaw, testCase);

    expect(yaomancyRaw).toEqual(yaomancyBefore);
    expect(bopoRaw).toEqual(bopoBefore);
    expect(yaomancy.facts).toEqual(bopo.facts);
    expect(yaomancy).toMatchObject({
      sourceId: "yaomancy-liuyao-engine",
      revision: "53291663a4c733c4cbdfa174a8d3075475c07fd3",
      generatedAt: "2026-06-29T21:52:01.000Z",
      caseId: "static-111111",
      factSubset: ["primary", "lines", "hidden-lines"],
      facts: {
        primary: {
          binary: "111111",
          hexagramId: "liuyao.hexagram.01",
          palaceId: "liuyao.palace.qian",
          palaceElementId: "common.element.metal",
          generationId: "liuyao.generation.native",
          worldLine: 6,
          responseLine: 3,
        },
      },
    });
    expect(yaomancy.factsHash).toMatch(/^[a-f0-9]{64}$/u);
  });

  it("normalizes Bopo's set-derived hidden seats independently of source iteration order", () => {
    const testCase = buildExpectedCases().find(({ caseId }) => caseId === "static-000011")!;
    const entry = (bopoFixture as any).entries.find(({ caseId }: { caseId: string }) =>
      caseId === testCase.caseId
    );
    const stemHan: Record<string, string> = {
      "common.stem.jia": "甲", "common.stem.yi": "乙", "common.stem.bing": "丙",
      "common.stem.ding": "丁", "common.stem.wu": "戊", "common.stem.ji": "己",
      "common.stem.geng": "庚", "common.stem.xin": "辛", "common.stem.ren": "壬",
      "common.stem.gui": "癸",
    };
    const branchHan: Record<string, string> = {
      "common.branch.zi": "子", "common.branch.chou": "丑", "common.branch.yin": "寅",
      "common.branch.mao": "卯", "common.branch.chen": "辰", "common.branch.si": "巳",
      "common.branch.wu": "午", "common.branch.wei": "未", "common.branch.shen": "申",
      "common.branch.you": "酉", "common.branch.xu": "戌", "common.branch.hai": "亥",
    };
    const elementHan: Record<string, string> = {
      "common.element.wood": "木", "common.element.fire": "火",
      "common.element.earth": "土", "common.element.metal": "金",
      "common.element.water": "水",
    };
    const relationHan: Record<string, string> = {
      "liuyao.relation.parents": "父母", "liuyao.relation.siblings": "兄弟",
      "liuyao.relation.offspring": "子孙", "liuyao.relation.wealth": "妻财",
      "liuyao.relation.official-ghost": "官鬼",
    };
    const palaceHan: Record<string, string> = {
      "liuyao.palace.qian": "乾", "liuyao.palace.dui": "兑", "liuyao.palace.li": "离",
      "liuyao.palace.zhen": "震", "liuyao.palace.xun": "巽", "liuyao.palace.kan": "坎",
      "liuyao.palace.gen": "艮", "liuyao.palace.kun": "坤",
    };
    const generationHan: Record<string, string> = {
      "liuyao.generation.native": "本宫", "liuyao.generation.first-generation": "一世",
      "liuyao.generation.second-generation": "二世", "liuyao.generation.third-generation": "三世",
      "liuyao.generation.fourth-generation": "四世", "liuyao.generation.fifth-generation": "五世",
      "liuyao.generation.wandering-soul": "游魂", "liuyao.generation.returning-soul": "归魂",
    };
    const raw = {
      caseId: testCase.caseId,
      primary: {
        bits: entry.facts.primary.binary,
        name: "source chart",
        palace: palaceHan[entry.facts.primary.palaceId],
        palaceWuxing: elementHan[entry.facts.primary.palaceElementId],
        guaType: generationHan[entry.facts.primary.generationId],
        worldLine: entry.facts.primary.worldLine,
        responseLine: entry.facts.primary.responseLine,
        lines: entry.facts.lines.map((line: any) => ({
          position: line.position,
          yinYang: line.polarityId === "liuyao.polarity.yang" ? "阳" : "阴",
          gan: stemHan[line.stemId],
          zhi: branchHan[line.branchId],
          wuxing: elementHan[line.elementId],
          liuqin: relationHan[line.relationId],
          liushen: "青龙",
          shiying: line.roleIds.includes("liuyao.role.world")
            ? "世"
            : (line.roleIds.includes("liuyao.role.response") ? "应" : null),
        })),
      },
      hidden: entry.facts.lines.flatMap((line: any) => line.hiddenLine === null ? [] : [{
        sourcePosition: line.hiddenLine.sourcePosition,
        gan: stemHan[line.hiddenLine.stemId],
        zhi: branchHan[line.hiddenLine.branchId],
        wuxing: elementHan[line.hiddenLine.elementId],
        liuqin: relationHan[line.hiddenLine.relationId],
      }]),
      changed: null,
      ganzhi: null,
      strength: null,
    };
    const reversed = structuredClone(raw);
    reversed.hidden.reverse();

    expect(normalizeBopo(reversed, testCase)).toEqual(normalizeBopo(raw, testCase));
  });

  it.each([
    ["unknown", () => ({ ...qianRawEntry(), unexpected: true })],
    ["missing", () => {
      const { primary: _primary, ...missing } = qianRawEntry();
      return missing;
    }],
    ["inherited", () => Object.assign(Object.create({ inherited: true }), qianRawEntry())],
    ["accessor", () => {
      const raw = qianRawEntry();
      Object.defineProperty(raw, "caseId", { enumerable: true, get: () => "static-111111" });
      return raw;
    }],
  ])("rejects %s upstream fields before reading them", (_name, makeRaw) => {
    expect(() => normalizeYaomancy(makeRaw(), testCase)).toThrow();
    expect(() => normalizeBopo(makeRaw(), testCase)).toThrow();
  });
});

describe("Liuyao committed-fact semantics", () => {
  it("rejects canonical-domain and cross-field drift after every dependent hash is recomputed", () => {
    type MutableFixture = {
      fixtureHash: string;
      entries: Array<{ caseId: string; factsHash: string; facts: any }>;
    };
    const mutations: Array<[string, (fixture: MutableFixture) => void]> = [
      ["unknown hexagram ID", (fixture) => {
        fixture.entries.find(({ caseId }) => caseId === "static-000000")!
          .facts.primary.hexagramId = "liuyao.hexagram.99";
      }],
      ["hexagram ID inconsistent with binary", (fixture) => {
        fixture.entries.find(({ caseId }) => caseId === "static-000000")!
          .facts.primary.hexagramId = "liuyao.hexagram.01";
      }],
      ["palace element inconsistent with palace", (fixture) => {
        fixture.entries.find(({ caseId }) => caseId === "static-000000")!
          .facts.primary.palaceElementId = "common.element.wood";
      }],
      ["primary polarity inconsistent with case value", (fixture) => {
        fixture.entries.find(({ caseId }) => caseId === "static-000000")!
          .facts.lines[0].polarityId = "liuyao.polarity.yang";
      }],
      ["unknown stem ID", (fixture) => {
        fixture.entries.find(({ caseId }) => caseId === "static-000000")!
          .facts.lines[0].stemId = "common.stem.unknown";
      }],
      ["branch and element disagree", (fixture) => {
        fixture.entries.find(({ caseId }) => caseId === "static-000000")!
          .facts.lines[0].elementId = "common.element.fire";
      }],
      ["duplicate and misplaced role IDs", (fixture) => {
        fixture.entries.find(({ caseId }) => caseId === "static-000000")!
          .facts.lines[0].roleIds = ["liuyao.role.world", "liuyao.role.world"];
      }],
      ["hidden relation is already visible", (fixture) => {
        const facts = fixture.entries.find(({ caseId }) => caseId === "static-000001")!.facts;
        const hidden = facts.lines.find((line: any) => line.hiddenLine !== null).hiddenLine;
        hidden.relationId = facts.lines[0].relationId;
      }],
      ["changed binary and hexagram do not follow moving positions", (fixture) => {
        const changed = fixture.entries.find(({ caseId }) => caseId === "landmark-moving-1")!
          .facts.changed;
        changed.binary = "111111";
        changed.hexagramId = "liuyao.hexagram.01";
      }],
      ["changed palace structure disagrees with changed binary", (fixture) => {
        fixture.entries.find(({ caseId }) => caseId === "landmark-moving-1")!
          .facts.changed.palaceId = "liuyao.palace.qian";
      }],
      ["changed-line polarity disagrees with changed binary", (fixture) => {
        const line = fixture.entries.find(({ caseId }) => caseId === "landmark-moving-1")!
          .facts.changed.lines[0];
        line.polarityId = line.polarityId === "liuyao.polarity.yin"
          ? "liuyao.polarity.yang"
          : "liuyao.polarity.yin";
      }],
      ["Ganzhi pillar is not a valid sexagenary pair", (fixture) => {
        const day = fixture.entries.find(({ caseId }) => caseId === "landmark-spirit-01")!
          .facts.ganzhi.day;
        day.stemId = "common.stem.jia";
        day.branchId = "common.branch.chou";
      }],
      ["void pair disagrees with day pillar", (fixture) => {
        fixture.entries.find(({ caseId }) => caseId === "landmark-spirit-01")!
          .facts.ganzhi.voidBranchIds = ["common.branch.zi", "common.branch.chou"];
      }],
      ["spirit sequence disagrees with day stem", (fixture) => {
        fixture.entries.find(({ caseId }) => caseId === "landmark-spirit-01")!
          .facts.lines[0].spiritId = "liuyao.spirit.zhuque";
      }],
      ["strength facts disagree with line and Ganzhi", (fixture) => {
        const facts = fixture.entries.find(({ caseId }) => caseId === "landmark-spirit-01")!.facts;
        const line = facts.lines.find((candidate: any) => candidate.stateIds.length > 0);
        line.stateIds = [];
      }],
      ["strength IDs are duplicated and out of order", (fixture) => {
        const facts = fixture.entries.find(({ caseId }) => caseId === "landmark-spirit-01")!.facts;
        facts.lines[0].stateIds = ["liuyao.state.void", "liuyao.state.void"];
      }],
    ];

    const accepted: string[] = [];
    for (const [name, mutate] of mutations) {
      const fixture = structuredClone(yaomancyFixture) as unknown as MutableFixture;
      mutate(fixture);
      rehashFixture(fixture);
      try {
        validateFixtureDocument(fixture, "yaomancy-liuyao-engine");
        accepted.push(name);
      } catch {
        // Expected: semantic validation must precede hash acceptance.
      }
    }
    expect(accepted).toEqual([]);
  });

  it("cannot hide a recomputed non-canonical oracle fact behind a fake resolved dispute", async () => {
    type MutableFixture = {
      fixtureHash: string;
      entries: Array<{ caseId: string; factsHash: string; facts: any }>;
    };
    const yaomancy = structuredClone(yaomancyFixture) as unknown as MutableFixture;
    const caseId = "landmark-dispute-qian-moving-2";
    yaomancy.entries.find((entry) => entry.caseId === caseId)!
      .facts.changed.lines[0].relationId = "not-a-canonical-id";
    rehashFixture(yaomancy);

    const fakeDisputes = structuredClone(disputes) as any[];
    const fake = fakeDisputes.find((dispute) => dispute.caseId === caseId)!;
    fake.yaomancy = "not-a-canonical-id";
    fake.sourceNotes = { innerLens: "x", yaomancy: "y", bopo: "z" };
    fake.resolutionRationale = "x";
    fake.innerLensTest = "test/fake.ts:any";

    const testCase = cases.find((candidate) => candidate.caseId === caseId)!;
    await expect(compareOracleCase(testCase, { yaomancy, bopo: bopoFixture }, fakeDisputes))
      .rejects.toThrow(/canonical|relation/u);
  });

  it("derives every changed relation from each pinned source before hashes or comparison", async () => {
    type MutableFixture = {
      fixtureHash: string;
      entries: Array<{ caseId: string; factsHash: string; facts: any }>;
    };
    const yaomancy = structuredClone(yaomancyFixture) as unknown as MutableFixture;
    const qianDisputeCases = [
      "landmark-dispute-qian-moving-2",
      "landmark-dispute-qian-moving-3",
      "landmark-dispute-qian-moving-4",
      "landmark-dispute-qian-moving-6",
    ];
    for (const caseId of qianDisputeCases) {
      yaomancy.entries.find((entry) => entry.caseId === caseId)!
        .facts.changed.lines[0].relationId = "liuyao.relation.parents";
    }
    rehashFixture(yaomancy);

    expect(() => validateFixtureDocument(yaomancy, "yaomancy-liuyao-engine"))
      .toThrow(/source-specific|changed.*relation|changed palace/u);

    const calculate = vi.spyOn(LiuyaoCalculator.prototype, "calculate");
    try {
      const testCase = cases.find(({ caseId }) => caseId === qianDisputeCases[0])!;
      await expect(compareOracleCase(
        testCase,
        { yaomancy, bopo: bopoFixture },
        [],
      )).rejects.toThrow(/source-specific|changed.*relation|changed palace/u);
      expect(calculate).not.toHaveBeenCalled();
    } finally {
      calculate.mockRestore();
    }

    const bopo = structuredClone(bopoFixture) as unknown as MutableFixture;
    bopo.entries.find(({ caseId }) => caseId === "landmark-moving-1")!
      .facts.changed.lines[0].relationId = "liuyao.relation.parents";
    rehashFixture(bopo);
    expect(() => validateFixtureDocument(bopo, "bopo-najia"))
      .toThrow(/source-specific|changed.*relation|primary palace/u);
  });
});

describe("Liuyao dispute policy", () => {
  it("rejects unresolved records and resolved records without source-backed rationale", () => {
    const unresolved = [{
      caseId: "landmark-moving-2",
      field: "facts.changed.lines[0].relationId",
      innerLens: "liuyao.relation.parents",
      yaomancy: "liuyao.relation.offspring",
      bopo: "liuyao.relation.parents",
      sourceNotes: {
        innerLens: "src/calculators/liuyao/assemble-lines.ts:55-62",
        yaomancy: "git:53291663/liuyao/reading.py:changed chart",
        bopo: "git:9cf11916/najia/najia.py:_transform primary gong",
      },
      resolutionStatus: "unresolved",
      resolutionRationale: null,
      innerLensTest: null,
    }];
    expect(() => assertDisputesResolved(validateDisputes(unresolved))).toThrow("unresolved");

    const unsupported = structuredClone(unresolved);
    unsupported[0]!.resolutionStatus = "resolved";
    unsupported[0]!.resolutionRationale = "";
    expect(() => validateDisputes(unsupported)).toThrow(/non-empty|string|source-backed rationale/u);
  });

  it("requires the exact pinned-source evidence and allowlisted behavior contract", () => {
    const mutations: Array<[string, (dispute: any) => void]> = [
      ["arbitrary rationale", (dispute) => { dispute.resolutionRationale = "x"; }],
      ["arbitrary test", (dispute) => { dispute.innerLensTest = "test/fake.ts:any"; }],
      ["wrong Yaomancy revision", (dispute) => {
        dispute.sourceNotes.yaomancy = "git:deadbeef/liuyao/reading.py:89-90";
      }],
      ["wrong Bopo locator", (dispute) => {
        dispute.sourceNotes.bopo = `git:9cf119169d7eb8e48febc05274aebf3f7106d647/najia/najia.py:1`;
      }],
      ["non-canonical observation", (dispute) => { dispute.yaomancy = "liuyao.relation.unknown"; }],
      ["case without a changed-line observation", (dispute) => { dispute.caseId = "static-000000"; }],
    ];
    const accepted: string[] = [];
    for (const [name, mutate] of mutations) {
      const dispute = structuredClone(disputes[0]!) as any;
      mutate(dispute);
      try {
        validateDisputes([dispute]);
        accepted.push(name);
      } catch {
        // Expected: resolved evidence is an exact, source-semantic allowlist.
      }
    }
    expect(accepted).toEqual([]);
  });

  it("requires explicit null resolution fields for unresolved disputes without coercion", async () => {
    const unresolved = structuredClone(disputes[0]!) as any;
    unresolved.resolutionStatus = "unresolved";
    unresolved.resolutionRationale = null;
    unresolved.innerLensTest = null;

    const validated = validateDisputes([unresolved]);
    expect(validated[0]!.resolutionRationale).toBeNull();
    expect(validated[0]!.innerLensTest).toBeNull();
    expect(() => assertDisputesResolved(validated)).toThrow("unresolved");

    let getterCalls = 0;
    for (const status of ["resolved", "unresolved"] as const) {
      const base = status === "resolved"
        ? structuredClone(disputes[0]!) as any
        : structuredClone(unresolved) as any;
      const nonEnumerableField = structuredClone(base) as any;
      Object.defineProperty(nonEnumerableField, "resolutionRationale", {
        enumerable: false,
        value: base.resolutionRationale,
      });
      expect(() => validateDisputes([nonEnumerableField])).toThrow("enumerable own data field");

      const accessorField = structuredClone(base) as any;
      Object.defineProperty(accessorField, "innerLensTest", {
        enumerable: true,
        get: () => {
          getterCalls += 1;
          return base.innerLensTest;
        },
      });
      expect(() => validateDisputes([accessorField])).toThrow("accessor");
    }
    expect(getterCalls).toBe(0);

    const accessorObject = {};
    Object.defineProperty(accessorObject, "value", {
      enumerable: true,
      get: () => {
        getterCalls += 1;
        return "not-readable";
      },
    });
    const nonEnumerableObject = {};
    Object.defineProperty(nonEnumerableObject, "value", {
      enumerable: false,
      value: "hidden",
    });
    const dangerousObject = JSON.parse('{"__proto__":{"polluted":true}}');
    const customPrototypeObject = Object.create({ inherited: true });
    customPrototypeObject.value = "custom";
    const nullPrototypeObject = Object.create(null);
    nullPrototypeObject.value = "null-prototype";
    const malformedValues: Array<[string, unknown]> = [
      ["nonempty string", "not-allowed-for-unresolved"],
      ["empty string", ""],
      ["undefined", undefined],
      ["number", 1],
      ["boolean", false],
      ["plain object", { value: "object" }],
      ["array", ["array"]],
      ["dangerous key", dangerousObject],
      ["symbol", Symbol("resolution")],
      ["custom prototype", customPrototypeObject],
      ["null prototype", nullPrototypeObject],
      ["non-enumerable nested field", nonEnumerableObject],
      ["nested accessor", accessorObject],
    ];
    const accepted: string[] = [];
    for (const fieldName of ["resolutionRationale", "innerLensTest"] as const) {
      for (const [valueName, malformedValue] of malformedValues) {
        const candidate = structuredClone(unresolved) as any;
        candidate[fieldName] = malformedValue;
        try {
          validateDisputes([candidate]);
          accepted.push(`${fieldName}:${valueName}`);
        } catch {
          // Expected: unresolved resolution metadata is exactly explicit null.
        }
      }
      const missing = structuredClone(unresolved) as any;
      delete missing[fieldName];
      try {
        validateDisputes([missing]);
        accepted.push(`${fieldName}:missing`);
      } catch {
        // Expected: the schema requires an explicit enumerable own null field.
      }
    }
    expect(accepted).toEqual([]);
    expect(getterCalls).toBe(0);

    const comparatorDispute = structuredClone(unresolved) as any;
    comparatorDispute.resolutionRationale = accessorObject;
    await expect(compareOracleCase(
      cases[0],
      { yaomancy: yaomancyFixture, bopo: bopoFixture },
      [comparatorDispute],
    )).rejects.toThrow(/resolutionRationale|explicit null/u);
    expect(getterCalls).toBe(0);
  });
});

describe("Liuyao calendar-boundary dispute policy", () => {
  const calendarBoundaryRecord = JSON.parse(readFileSync(
    "standards/vendor/liuyao/calendar-boundary-dispute.json",
    "utf8",
  ));

  it("accepts only the pinned resolved product normalization", () => {
    expect(validateCalendarBoundaryResolution(calendarBoundaryRecord)).toEqual(calendarBoundaryRecord);

    const mutations: Array<[string, (record: any) => void]> = [
      ["unresolved status", (record) => { record.resolution.resolutionStatus = "unresolved"; }],
      ["malformed status", (record) => { record.resolution.resolutionStatus = false; }],
      ["regressed product boundary", (record) => {
        record.resolution.authority.boundary = "2026-02-04T04:01:51+08:00";
      }],
      ["wrong authority revision", (record) => { record.resolution.authority.revision = "deadbeef"; }],
      ["lost upstream variance", (record) => { delete record.resolution.upstreamVariance; }],
      ["universal-truth overclaim", (record) => {
        record.resolution.normalizationStatement = "This is the universal classical Li Chun truth.";
      }],
      ["missing exact boundary case", (record) => { record.conformanceCases.pop(); }],
      ["regressed Yaomancy-second expectation", (record) => {
        record.conformanceCases[1].expected = structuredClone(record.conformanceCases[4].expected);
      }],
      ["wrong lunar source locator", (record) => { record.observations[1].locator = "src/lib/Lunar.ts:1"; }],
    ];
    const accepted: string[] = [];
    for (const [name, mutate] of mutations) {
      const candidate = structuredClone(calendarBoundaryRecord);
      mutate(candidate);
      try {
        validateCalendarBoundaryResolution(candidate);
        accepted.push(name);
      } catch {
        // Expected: the product resolution is an exact pinned allowlist.
      }
    }
    expect(accepted).toEqual([]);
  });

  it("loads the resolved record and executes every exact second-level case", () => {
    expect(checkCalendarBoundaryResolution(process.cwd())).toEqual({
      caseCount: 6,
      disputeCount: 1,
    });
  });
});

describe("Liuyao JSON trust boundary", () => {
  it("rejects non-enumerable expected record fields and array indices at every public boundary", async () => {
    const accepted: string[] = [];
    const expectRejected = (name: string, action: () => unknown): void => {
      try {
        action();
        accepted.push(name);
      } catch {
        // Expected.
      }
    };
    const testCase = buildExpectedCases().find(({ caseId }) => caseId === "static-111111")!;

    const raw = qianRawEntry();
    Object.defineProperty(raw, "caseId", { value: raw.caseId, enumerable: false });
    expectRejected("raw root field", () => normalizeYaomancy(raw, testCase));

    const documentField = structuredClone(yaomancyFixture);
    Object.defineProperty(documentField, "sourceId", {
      value: documentField.sourceId,
      enumerable: false,
    });
    expectRejected("fixture root field", () =>
      validateFixtureDocument(documentField, "yaomancy-liuyao-engine")
    );

    const nestedField = structuredClone(yaomancyFixture);
    const primary = nestedField.entries[0]!.facts.primary;
    Object.defineProperty(primary, "hexagramId", {
      value: primary.hexagramId,
      enumerable: false,
    });
    expectRejected("nested fixture field", () =>
      validateFixtureDocument(nestedField, "yaomancy-liuyao-engine")
    );

    const documentIndex = structuredClone(yaomancyFixture);
    Object.defineProperty(documentIndex.entries, "0", {
      value: documentIndex.entries[0],
      enumerable: false,
    });
    expectRejected("fixture entry index", () =>
      validateFixtureDocument(documentIndex, "yaomancy-liuyao-engine")
    );

    const nestedIndex = structuredClone(yaomancyFixture);
    const lines = nestedIndex.entries[0]!.facts.lines;
    Object.defineProperty(lines, "0", { value: lines[0], enumerable: false });
    expectRejected("nested fixture index", () =>
      validateFixtureDocument(nestedIndex, "yaomancy-liuyao-engine")
    );

    const disputeField = structuredClone(disputes[0]!);
    Object.defineProperty(disputeField, "caseId", {
      value: disputeField.caseId,
      enumerable: false,
    });
    expectRejected("dispute field", () => validateDisputes([disputeField]));

    const disputeIndex = [structuredClone(disputes[0]!)];
    Object.defineProperty(disputeIndex, "0", { value: disputeIndex[0], enumerable: false });
    expectRejected("dispute index", () => validateDisputes(disputeIndex));

    expect(accepted).toEqual([]);

    const comparatorContainer = { yaomancy: yaomancyFixture, bopo: bopoFixture } as any;
    Object.defineProperty(comparatorContainer, "yaomancy", {
      value: yaomancyFixture,
      enumerable: false,
    });
    await expect(compareOracleCase(cases[0], comparatorContainer, disputes))
      .rejects.toThrow("enumerable own data field");
  });

  it("rejects dangerous keys and non-JSON prototypes recursively", async () => {
    const fixture = structuredClone(yaomancyFixture) as any;
    Object.defineProperty(fixture.entries[0].facts.primary, "__proto__", {
      value: { marker: "fixture-prototype" },
      enumerable: true,
    });
    expect(() => validateFixtureDocument(fixture, "yaomancy-liuyao-engine"))
      .toThrow("dangerous key");

    const container = { yaomancy: yaomancyFixture, bopo: bopoFixture } as any;
    Object.defineProperty(container, "constructor", {
      value: { marker: "container-constructor" },
      enumerable: true,
    });
    await expect(compareOracleCase(cases[0], container, disputes)).rejects.toThrow("dangerous key");

    const dangerousDispute = structuredClone(disputes[0]!) as any;
    dangerousDispute.yaomancy = JSON.parse('{"__proto__":{"marker":"polluted-output-prototype"}}');
    expect(() => validateDisputes([dangerousDispute])).toThrow("dangerous key");
    expect(({} as { marker?: string }).marker).toBeUndefined();

    const testCase = buildExpectedCases().find(({ caseId }) => caseId === "static-111111")!;
    const nullPrototype = Object.assign(Object.create(null), qianRawEntry());
    expect(() => normalizeYaomancy(nullPrototype, testCase)).toThrow("plain object");

    const nestedNullPrototype = structuredClone(yaomancyFixture) as any;
    nestedNullPrototype.entries[0].facts.primary = Object.assign(
      Object.create(null),
      nestedNullPrototype.entries[0].facts.primary,
    );
    expect(() => validateFixtureDocument(nestedNullPrototype, "yaomancy-liuyao-engine"))
      .toThrow("plain object");

    const nestedCustomPrototype = structuredClone(yaomancyFixture) as any;
    Object.setPrototypeOf(nestedCustomPrototype.entries[0].facts.primary, { inherited: true });
    expect(() => validateFixtureDocument(nestedCustomPrototype, "yaomancy-liuyao-engine"))
      .toThrow("plain object");

    const symbolFixture = structuredClone(yaomancyFixture) as any;
    Object.defineProperty(symbolFixture.entries[0].facts.primary, Symbol("hostile"), {
      value: true,
      enumerable: true,
    });
    expect(() => validateFixtureDocument(symbolFixture, "yaomancy-liuyao-engine"))
      .toThrow("symbol");

    const symbolDispute = structuredClone(disputes[0]!) as any;
    Object.defineProperty(symbolDispute.sourceNotes, Symbol("hostile"), {
      value: true,
      enumerable: true,
    });
    expect(() => validateDisputes([symbolDispute])).toThrow("symbol");
  });

  it("rejects nested accessors without executing getters", async () => {
    let getterCalls = 0;
    const fixture = structuredClone(yaomancyFixture) as any;
    const originalHexagramId = fixture.entries[0].facts.primary.hexagramId;
    Object.defineProperty(fixture.entries[0].facts.primary, "hexagramId", {
      enumerable: true,
      get: () => {
        getterCalls += 1;
        return originalHexagramId;
      },
    });
    expect(() => validateFixtureDocument(fixture, "yaomancy-liuyao-engine")).toThrow("accessor");
    expect(getterCalls).toBe(0);

    const container = { yaomancy: yaomancyFixture, bopo: bopoFixture } as any;
    Object.defineProperty(container, "yaomancy", {
      enumerable: true,
      get: () => {
        getterCalls += 1;
        return yaomancyFixture;
      },
    });
    await expect(compareOracleCase(cases[0], container, disputes)).rejects.toThrow("accessor");
    expect(getterCalls).toBe(0);

    const dispute = structuredClone(disputes[0]!) as any;
    const hostileObservation = {};
    Object.defineProperty(hostileObservation, "value", {
      enumerable: true,
      get: () => {
        getterCalls += 1;
        return "liuyao.relation.offspring";
      },
    });
    dispute.yaomancy = hostileObservation;
    expect(() => validateDisputes([dispute])).toThrow("accessor");
    expect(getterCalls).toBe(0);
  });
});

describe("offline Liuyao oracle check", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.LIUYAO_ORACLE_PYTHON;
  });

  it("has no check-time network/process/Python surface and validates the full corpus", async () => {
    const source = readFileSync("scripts/sync-liuyao-oracles.ts", "utf8");
    expect(source).not.toMatch(/from\s+["']node:(?:child_process|http|https|net|tls|dns)["']/u);
    expect(checkOracleFixtures.toString()).not.toMatch(
      /child_process|spawn|execFile|fetch\s*\(|python|git\s+clone|https?:\/\//u,
    );
    expect(source.indexOf('if (args[0] === "--write")')).toBeLessThan(
      source.indexOf("await checkOracleFixtures(process.cwd())"),
    );

    const fetchSpy = vi.fn(() => {
      throw new Error("network is forbidden during --check");
    });
    vi.stubGlobal("fetch", fetchSpy);
    process.env.LIUYAO_ORACLE_PYTHON = "/definitely-not-a-python-binary";
    const originalPath = process.env.PATH;
    process.env.PATH = "/definitely-no-executables-during-oracle-check";
    try {
      await expect(checkOracleFixtures(process.cwd())).resolves.toEqual({
        caseCount: 96,
        staticCaseCount: 64,
        landmarkCaseCount: 32,
        disputeCount: 17,
      });
    } finally {
      process.env.PATH = originalPath;
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  }, 30_000);

  it("detects case tampering, revision drift, fixture tampering, and entry order drift", () => {
    const reorderedCases = structuredClone(cases);
    [reorderedCases[0], reorderedCases[1]] = [reorderedCases[1]!, reorderedCases[0]!];
    expect(() => validateCaseCorpus(reorderedCases)).toThrow("deterministic corpus");

    const wrongRevision = structuredClone(yaomancyFixture);
    wrongRevision.revision = "0000000000000000000000000000000000000000";
    expect(() => validateFixtureDocument(wrongRevision, "yaomancy-liuyao-engine")).toThrow(
      "exact pinned source",
    );

    const tamperedFact = structuredClone(yaomancyFixture);
    tamperedFact.entries[0]!.facts.primary.binary = "000000";
    expect(() => validateFixtureDocument(tamperedFact, "yaomancy-liuyao-engine")).toThrow(
      "canonical hexagram record",
    );

    const wrongOrder = structuredClone(bopoFixture);
    [wrongOrder.entries[0], wrongOrder.entries[1]] = [wrongOrder.entries[1]!, wrongOrder.entries[0]!];
    expect(() => validateFixtureDocument(wrongOrder, "bopo-najia")).toThrow(
      "provenance or case identity mismatch",
    );
  });

  it("compares strict fixtures without mutating them or the case", async () => {
    const testCase = structuredClone(cases[0]!);
    const fixtures = {
      yaomancy: structuredClone(yaomancyFixture),
      bopo: structuredClone(bopoFixture),
    };
    const caseBefore = structuredClone(testCase);
    const fixturesBefore = structuredClone(fixtures);

    await expect(compareOracleCase(testCase, fixtures, disputes)).resolves.toEqual([]);
    expect(testCase).toEqual(caseBefore);
    expect(fixtures).toEqual(fixturesBefore);

    const accessorFixtures = { ...fixtures };
    Object.defineProperty(accessorFixtures, "yaomancy", {
      enumerable: true,
      get: () => fixtures.yaomancy,
    });
    await expect(compareOracleCase(testCase, accessorFixtures, disputes)).rejects.toThrow("accessor");
  });
});

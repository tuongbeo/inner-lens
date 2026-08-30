import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

import cases from "../../conformance/liuyao/cases.json";
import disputes from "../../conformance/liuyao/disputes.json";
import bopoFixture from "../../conformance/liuyao/oracles/bopo-9cf11916.json";
import yaomancyFixture from "../../conformance/liuyao/oracles/yaomancy-53291663.json";

import {
  buildExpectedCases,
  assertDisputesResolved,
  checkOracleFixtures,
  compareOracleCase,
  normalizeBopo,
  normalizeYaomancy,
  validateCaseCorpus,
  validateDisputes,
  validateFixtureDocument,
} from "../../scripts/sync-liuyao-oracles.js";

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
      factSubset: ["primary", "lines"],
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
      resolutionRationale: "Pending source adjudication.",
      innerLensTest: "test/liuyao/differential.test.ts:primary-palace resolution",
    }];
    expect(() => assertDisputesResolved(validateDisputes(unresolved))).toThrow("unresolved");

    const unsupported = structuredClone(unresolved);
    unsupported[0]!.resolutionStatus = "resolved";
    unsupported[0]!.resolutionRationale = "";
    expect(() => validateDisputes(unsupported)).toThrow("source-backed rationale");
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
        caseCount: 90,
        staticCaseCount: 64,
        landmarkCaseCount: 26,
        disputeCount: 4,
      });
    } finally {
      process.env.PATH = originalPath;
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });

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
      "facts hash mismatch",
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

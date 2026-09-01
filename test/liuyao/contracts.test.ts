import { describe, expect, it } from "vitest";

import { omdsCatalog } from "../../src/standards/catalog.js";
import { parseCanonicalId, type CanonicalId } from "../../src/standards/canonical-id.js";
import { buildCastingConfirmationPayload, encodeConfirmationToken } from "../../src/time/confirmation-token.js";
import { calculateLiuyao, castLiuyaoWithRandom } from "../../src/tools/liuyao.js";

const CONFIRMED_QUESTION = {
  question: "What should I reflect on?",
  confirmedQuestion: true,
} as const;

function canonicalIdsIn(value: unknown): CanonicalId[] {
  if (typeof value === "string") {
    try {
      return [parseCanonicalId(value)];
    } catch {
      return [];
    }
  }
  if (Array.isArray(value)) return value.flatMap(canonicalIdsIn);
  if (!value || typeof value !== "object") return [];
  return Object.values(value).flatMap(canonicalIdsIn);
}

function resolvesInOmds(id: CanonicalId): boolean {
  for (const lookup of [omdsCatalog.getDefinition, omdsCatalog.getSchoolProfile, omdsCatalog.getMethodCard]) {
    try {
      lookup(id);
      return true;
    } catch {
      // Try the next OMDS record kind.
    }
  }
  return false;
}

function expectInvalidInputError(response: unknown): void {
  const payload = {
    error: {
      code: "LIUYAO_INVALID_INPUT",
      message: "The Liuyao request is invalid.",
    },
  };
  expect(response).toEqual({
    content: [{ type: "text", text: JSON.stringify(payload) }],
    structuredContent: payload,
    isError: true,
  });
}

function expectCalculationFailedError(response: unknown): void {
  const payload = {
    error: {
      code: "LIUYAO_CALCULATION_FAILED",
      message: "The Liuyao chart could not be calculated.",
    },
  };
  expect(response).toEqual({
    content: [{ type: "text", text: JSON.stringify(payload) }],
    structuredContent: payload,
    isError: true,
  });
}

describe("Liuyao contract", () => {
  it("returns a versioned canonical fact envelope with explicit time facts", async () => {
    const response = await calculateLiuyao({
      lines: [7, 7, 7, 7, 7, 7],
      ...CONFIRMED_QUESTION,
      castAtLocal: "2026-08-30T14:30:00",
      timezone: "Asia/Ho_Chi_Minh",
    });
    expect(response.structuredContent).toMatchObject({
      system: "liuyao",
      schemaVersion: "omds.liuyao-reading.v1",
      schoolProfileId: "liuyao.school.jingfang-zengshan.v1",
      lineOrder: "bottom-to-top",
      primary: {
        id: "liuyao.hexagram.01",
        worldLine: 6,
        responseLine: 3,
      },
      changed: null,
      ganzhi: {
        year: { stemId: "common.stem.bing", branchId: "common.branch.wu" },
        month: { stemId: "common.stem.bing", branchId: "common.branch.shen" },
        day: { stemId: "common.stem.bing", branchId: "common.branch.zi" },
        hour: { stemId: "common.stem.yi", branchId: "common.branch.wei" },
        voidBranchIds: ["common.branch.shen", "common.branch.you"],
      },
    });
    expect(response.structuredContent?.lines[0]).toMatchObject({
      position: 1,
      stemId: "common.stem.jia",
      branchId: "common.branch.zi",
      spiritId: "liuyao.spirit.zhuque",
      stateIds: ["liuyao.state.month-supported", "liuyao.state.day-supported"],
      hiddenLine: null,
      changed: null,
    });
    expect(response.structuredContent).not.toHaveProperty("rawProfile");
    expect(response.structuredContent?.provenance).toEqual(expect.arrayContaining([
      expect.objectContaining({
        sourceId: "yigram-najia-rules",
        revision: "0bb53f14c1cd379afeeccaa5a3dbb8531686ffe9",
      }),
      expect.objectContaining({
        sourceId: "yaomancy-liuyao-engine",
        revision: "53291663a4c733c4cbdfa174a8d3075475c07fd3",
        locator: "liuyao/hexagram.py:NAJIA",
      }),
      expect.objectContaining({
        sourceId: "lunar-typescript-calendar",
        revision: "0f3e95d15e31f1a7c7b93d624542649347328a20",
        locator: "git:0f3e95d15e31f1a7c7b93d624542649347328a20/src/lib/LunarYear.ts:51-80,src/lib/Lunar.ts:119-125,142-190,193-260,src/lib/ShouXingUtil.ts:588-639; git:a376ec2b8fd1b3069e24c92801bab8707fccd49d/src/lib/LunarYear.ts:51-80,src/lib/Lunar.ts:119-125,142-190,193-260,src/lib/ShouXingUtil.ts:588-639; npm:lunar-typescript@1.8.6",
      }),
      expect.objectContaining({
        sourceId: "yaomancy-liuyao-engine",
        revision: "53291663a4c733c4cbdfa174a8d3075475c07fd3",
        locator: "tests/test_calendar_tz.py:3-5,29-64; liuyao/calendar.py:116-163",
      }),
      expect.objectContaining({
        sourceId: "yaomancy-liuyao-engine",
        revision: "53291663a4c733c4cbdfa174a8d3075475c07fd3",
        locator: "liuyao/calendar.py:77-84",
      }),
      expect.objectContaining({
        sourceId: "yaomancy-liuyao-engine",
        locator: "liuyao/hexagram.py:44,113-115,168-185",
      }),
      expect.objectContaining({
        sourceId: "yaomancy-liuyao-engine",
        locator: "liuyao/hexagram.py:201-213",
      }),
      expect.objectContaining({
        sourceId: "yaomancy-liuyao-engine",
        locator: "liuyao/analysis.py:23-38,118-156,194-195",
      }),
      expect.objectContaining({
        sourceId: "yigram-najia-rules",
        locator: "rules/najia-branches.md:Earthly branch → element",
      }),
    ]));
  });

  it("keeps time facts absent but emits structural hidden lines without casting time", async () => {
    const response = await calculateLiuyao({
      lines: [8, 7, 7, 7, 7, 7],
      ...CONFIRMED_QUESTION,
    });

    expect(response.structuredContent?.ganzhi).toBeNull();
    expect(response.structuredContent?.lines.every((line) => (
      line.spiritId === null && line.stateIds.length === 0
    ))).toBe(true);
    expect(response.structuredContent?.lines.map((line) => line.hiddenLine)).toEqual([
      null,
      {
        sourcePosition: 2,
        stemId: "common.stem.jia",
        branchId: "common.branch.yin",
        elementId: "common.element.wood",
        relationId: "liuyao.relation.wealth",
      },
      null,
      null,
      null,
      null,
    ]);

    const provenance = response.structuredContent?.provenance ?? [];
    expect(provenance).toEqual(expect.arrayContaining([
      expect.objectContaining({
        sourceId: "yaomancy-liuyao-engine",
        locator: "liuyao/hexagram.py:201-213",
      }),
    ]));
    expect(provenance.some((source) => source.sourceId === "lunar-typescript-calendar")).toBe(false);
    expect(provenance.some((source) => (
      source.locator === "liuyao/hexagram.py:44,113-115,168-185"
      || source.locator === "liuyao/analysis.py:23-38,118-156,194-195"
      || source.locator === "liuyao/calendar.py:77-84"
    ))).toBe(false);
  });

  it("rejects an offset-bearing value where castAtLocal requires local wall time", async () => {
    const response = await calculateLiuyao({
      lines: [7, 7, 7, 7, 7, 7],
      ...CONFIRMED_QUESTION,
      castAtLocal: "2026-07-15T12:00:00-05:00",
      timezone: "America/New_York",
    });

    expectInvalidInputError(response);
  });

  it.each([
    {
      name: "a nonexistent DST wall time",
      castAtLocal: "2026-03-08T02:30:00",
      timezone: "America/New_York",
    },
    {
      name: "an invalid IANA timezone",
      castAtLocal: "2026-06-29T14:30:00",
      timezone: "Mars/Olympus_Mons",
    },
  ])("rejects $name during time normalization", async ({ castAtLocal, timezone }) => {
    const response = await calculateLiuyao({
      lines: [7, 7, 7, 7, 7, 7],
      ...CONFIRMED_QUESTION,
      castAtLocal,
      timezone,
    });

    expectCalculationFailedError(response);
  });

  it("echoes request fields only in typed context", async () => {
    const response = await calculateLiuyao({
      lines: [7, 7, 7, 7, 7, 7],
      ...CONFIRMED_QUESTION,
      castAtLocal: "2026-08-30T14:30:00",
      timezone: "Asia/Ho_Chi_Minh",
    });

    expect(response.structuredContent?.context).toEqual({
      question: "What should I reflect on?",
      castAt: "2026-08-30T14:30:00+07:00",
      timezone: "Asia/Ho_Chi_Minh",
    });
    expect(response.structuredContent).not.toHaveProperty("question");
    expect(response.structuredContent).not.toHaveProperty("castAt");
    expect(response.structuredContent).not.toHaveProperty("timezone");
    expect(response.structuredContent?.display).not.toHaveProperty("question");
    expect(response.structuredContent?.display).not.toHaveProperty("castAt");
    expect(response.structuredContent?.display).not.toHaveProperty("timezone");
  });

  it.each([
    {
      name: "a casting instant without a timezone",
      input: {
        lines: [7, 7, 7, 7, 7, 7] as [7, 7, 7, 7, 7, 7],
        ...CONFIRMED_QUESTION,
        castAtLocal: "2026-08-30T14:30:00",
      },
    },
    {
      name: "a timezone without a casting instant",
      input: {
        lines: [7, 7, 7, 7, 7, 7] as [7, 7, 7, 7, 7, 7],
        ...CONFIRMED_QUESTION,
        timezone: "Asia/Ho_Chi_Minh",
      },
    },
    {
      name: "an offset-bearing castAtLocal",
      input: {
        lines: [7, 7, 7, 7, 7, 7] as [7, 7, 7, 7, 7, 7],
        ...CONFIRMED_QUESTION,
        castAtLocal: "2026-08-30T14:30:00+07:00",
        timezone: "Asia/Ho_Chi_Minh",
      },
    },
  ])("rejects $name", async ({ input }) => {
    const response = await calculateLiuyao(input);

    expectInvalidInputError(response);
  });

  it("preserves explicit casting time through randomized casting", async () => {
    const castingDetails = {
      castAtLocal: "2026-08-30T14:30:00",
      timezone: "Asia/Ho_Chi_Minh",
    };
    const confirmationToken = encodeConfirmationToken(
      buildCastingConfirmationPayload(castingDetails),
      Date.now(),
    );
    const response = await castLiuyaoWithRandom({
      ...CONFIRMED_QUESTION,
      ...castingDetails,
      confirmationToken,
    }, {
      getRandomValues(array) {
        array.fill(0);
        return array;
      },
    });

    expect(response.structuredContent?.context).toEqual({
      question: "What should I reflect on?",
      castAt: "2026-08-30T14:30:00+07:00",
      timezone: "Asia/Ho_Chi_Minh",
    });
    expect(response.structuredContent?.castingMethod).toBe("three-coins:web-crypto");
    expect(response.structuredContent).not.toHaveProperty("metadata");
  });

  it("validates casting context before consuming randomness", async () => {
    let calls = 0;
    const response = await castLiuyaoWithRandom({
      ...CONFIRMED_QUESTION,
      timezone: "Asia/Ho_Chi_Minh",
      confirmationToken: "not-a-valid-token",
    }, {
      getRandomValues(array) {
        calls += 1;
        return array;
      },
    });

    expect(calls).toBe(0);
    expectInvalidInputError(response);
  });

  it("emits only canonical IDs that resolve in the OMDS catalog", async () => {
    const response = await calculateLiuyao({
      lines: [6, 7, 8, 9, 8, 7],
      ...CONFIRMED_QUESTION,
      castAtLocal: "2026-06-29T14:30:00",
      timezone: "Asia/Shanghai",
    });
    const ids = canonicalIdsIn(response.structuredContent);

    expect(ids).toEqual(expect.arrayContaining([
      parseCanonicalId("liuyao.school.jingfang-zengshan.v1"),
      parseCanonicalId("liuyao.hexagram.64"),
      parseCanonicalId("liuyao.hexagram.41"),
      parseCanonicalId("liuyao.polarity.yin"),
      parseCanonicalId("liuyao.polarity.yang"),
      parseCanonicalId("liuyao.spirit.qinglong"),
      parseCanonicalId("liuyao.spirit.xuanwu"),
      parseCanonicalId("liuyao.state.month-supported"),
      parseCanonicalId("liuyao.state.void"),
    ]));
    expect(ids.filter((id) => !resolvesInOmds(id))).toEqual([]);
  });
});

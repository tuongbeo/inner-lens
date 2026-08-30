import { describe, expect, it } from "vitest";

import { omdsCatalog } from "../../src/standards/catalog.js";
import { parseCanonicalId, type CanonicalId } from "../../src/standards/canonical-id.js";
import { calculateLiuyao, castLiuyaoWithRandom } from "../../src/tools/liuyao.js";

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

describe("Liuyao contract", () => {
  it("returns a versioned canonical fact envelope with honest Task 4 absences", async () => {
    const response = await calculateLiuyao({
      lines: [7, 7, 7, 7, 7, 7],
      castAt: "2026-08-30T14:30:00+07:00",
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
      ganzhi: null,
    });
    expect(response.structuredContent?.lines[0]).toMatchObject({
      position: 1,
      stemId: "common.stem.jia",
      branchId: "common.branch.zi",
      spiritId: null,
      stateIds: [],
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
    ]));
  });

  it("echoes request fields only in typed context", async () => {
    const response = await calculateLiuyao({
      lines: [7, 7, 7, 7, 7, 7],
      question: "What should I reflect on?",
      castAt: "2026-08-30T14:30:00+07:00",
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
      input: { lines: [7, 7, 7, 7, 7, 7], castAt: "2026-08-30T14:30:00+07:00" },
    },
    {
      name: "a timezone without a casting instant",
      input: { lines: [7, 7, 7, 7, 7, 7], timezone: "Asia/Ho_Chi_Minh" },
    },
    {
      name: "an offset-free casting instant",
      input: {
        lines: [7, 7, 7, 7, 7, 7],
        castAt: "2026-08-30T14:30:00",
        timezone: "Asia/Ho_Chi_Minh",
      },
    },
  ])("rejects $name", async ({ input }) => {
    const response = await calculateLiuyao(input);

    expect(response).toMatchObject({ isError: true });
    expect(response).not.toHaveProperty("structuredContent");
  });

  it("preserves explicit casting time through randomized casting", async () => {
    const response = await castLiuyaoWithRandom({
      question: "What should I reflect on?",
      castAt: "2026-08-30T14:30:00+07:00",
      timezone: "Asia/Ho_Chi_Minh",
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
    expect(response.structuredContent?.metadata).toEqual({
      castingMethod: "three-coins:web-crypto",
    });
    expect(response.structuredContent).not.toHaveProperty("castingMethod");
  });

  it("validates casting context before consuming randomness", async () => {
    let calls = 0;
    const response = await castLiuyaoWithRandom({
      question: "What should I reflect on?",
      timezone: "Asia/Ho_Chi_Minh",
    }, {
      getRandomValues(array) {
        calls += 1;
        return array;
      },
    });

    expect(calls).toBe(0);
    expect(response).toMatchObject({ isError: true });
    expect(response).not.toHaveProperty("structuredContent");
  });

  it("emits only canonical IDs that resolve in the OMDS catalog", async () => {
    const response = await calculateLiuyao({
      lines: [6, 7, 8, 9, 8, 7],
      question: "What should I reflect on?",
    });
    const ids = canonicalIdsIn(response.structuredContent);

    expect(ids).toEqual(expect.arrayContaining([
      parseCanonicalId("liuyao.school.jingfang-zengshan.v1"),
      parseCanonicalId("liuyao.hexagram.64"),
      parseCanonicalId("liuyao.hexagram.41"),
      parseCanonicalId("liuyao.polarity.yin"),
      parseCanonicalId("liuyao.polarity.yang"),
    ]));
    expect(ids.filter((id) => !resolvesInOmds(id))).toEqual([]);
  });
});

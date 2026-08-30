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
  it("returns a versioned transitional envelope without premature canonical facts", async () => {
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
    });
    expect(response.structuredContent).not.toHaveProperty("rawProfile");
    expect(response.structuredContent).not.toHaveProperty("primary");
    expect(response.structuredContent).not.toHaveProperty("changed");
    expect(response.structuredContent).not.toHaveProperty("lines");
    expect(response.structuredContent).not.toHaveProperty("ganzhi");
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

    expect(ids).toEqual([parseCanonicalId("liuyao.school.jingfang-zengshan.v1")]);
    expect(ids.filter((id) => !resolvesInOmds(id))).toEqual([]);
  });
});

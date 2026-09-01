import { describe, expect, it } from "vitest";

import { ZiweiCalculator } from "../../src/calculators/ziwei-calculator.js";
import { LiuyaoCalculator } from "../../src/calculators/liuyao-calculator.js";
import { buildEvidenceIndex } from "../../src/interpretation/runtime/evidence-index.js";
import { resolveFactPath } from "../../src/interpretation/runtime/json-path.js";

async function canonicalZiweiFixture() {
  return new ZiweiCalculator().calculate({
    system: "ziwei",
    birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
  });
}

describe("canonical evidence index", () => {
  it("indexes Ziwei star fields using exact array paths and canonical IDs", async () => {
    const profile = await canonicalZiweiFixture();
    const entries = buildEvidenceIndex("ziwei", profile);

    expect(entries).toContainEqual(expect.objectContaining({
      factPath: "palaces[0].stars[0].starId",
      canonicalIds: [profile.palaces[0]!.stars[0]!.starId],
      temporalLayer: "natal",
      provenanceRef: "provenance[0]",
    }));
  });

  it("does not index display.decadal or display.ages", async () => {
    const entries = buildEvidenceIndex("ziwei", await canonicalZiweiFixture());

    expect(entries.some(({ factPath }) => factPath.startsWith("display."))).toBe(false);
  });

  it("does not promote a user-supplied Liuyao question into canonical evidence", async () => {
    const reading = await new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: {
        lines: [7, 8, 9, 7, 8, 6],
        question: "ziwei.star.zi-wei",
      },
    });

    expect(buildEvidenceIndex("liuyao", reading).some(({ factPath }) => factPath.startsWith("context."))).toBe(false);
  });

  it("resolves only strict fact paths against dense JSON data", () => {
    const root = { palaces: [{ stars: [{ starId: "ziwei.star.zi-wei" }] }] };

    expect(resolveFactPath(root, "palaces[0].stars[0].starId")).toBe("ziwei.star.zi-wei");
    expect(() => resolveFactPath(root, "palaces[00].stars[0].starId")).toThrow(/invalid fact path/i);
    expect(() => resolveFactPath({ palaces: [,] }, "palaces[0]")).toThrow(/sparse array/i);
  });

  it("fails closed on unsafe input instead of reading presentation extras", () => {
    const accessor = {} as { value?: string };
    Object.defineProperty(accessor, "value", { enumerable: true, get: () => "ziwei.star.zi-wei" });
    const cyclic: Record<string, unknown> = {
      system: "ziwei",
      provenance: [{ sourceId: "fixture", locator: "fixture", revision: "1", note: "fixture" }],
      value: accessor,
    };
    cyclic.self = cyclic;

    expect(() => buildEvidenceIndex("ziwei", cyclic)).toThrow(/accessor|cyclic/i);
  });
});

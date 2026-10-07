import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { ATTRIBUTION_REVIEW_LIMITATION } from "../../src/interpretation/runtime/report-scaffold.js";

/**
 * Final review I4: spec §4.3 fixes the Vietnamese wording of the mandatory AI-review line. The `vi`
 * text must be that sentence exactly (sentence-cased, with a closing full stop); `en` is the honest
 * English equivalent, and both name the AI-only review and the missing human expert.
 */
describe("ATTRIBUTION_REVIEW_LIMITATION", () => {
  it("uses the spec §4.3 Vietnamese sentence verbatim for vi", () => {
    const spec = readFileSync("docs/superpowers/specs/2026-10-06-career-attribution-design.md", "utf8");
    const line = spec.split("\n").find((candidate) => candidate.includes("luôn chứa dòng bắt buộc:"))!;
    const fragment = line.split("dòng bắt buộc: ")[1]!.trim();
    expect(fragment).toBe("mapping trích từ văn bản cổ, đối chiếu và review bằng AI, chưa có chuyên gia con người thẩm định.");
    expect(ATTRIBUTION_REVIEW_LIMITATION.vi).toBe(`M${fragment.slice(1)}`);
  });

  it("has exactly one entry per report language and an English sentence that states the same ceiling", () => {
    expect(Object.keys(ATTRIBUTION_REVIEW_LIMITATION).sort()).toEqual(["en", "vi"]);
    expect(ATTRIBUTION_REVIEW_LIMITATION.en).toMatch(/classical texts/);
    expect(ATTRIBUTION_REVIEW_LIMITATION.en).toMatch(/reviewed by AI only/);
    expect(ATTRIBUTION_REVIEW_LIMITATION.en).toMatch(/no human expert/);
  });
});

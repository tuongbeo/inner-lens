import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const skills = {
  bazi: readFileSync("skills/interpret-bazi/SKILL.md", "utf8"),
  ziwei: readFileSync("skills/interpret-ziwei/SKILL.md", "utf8"),
  liuyao: readFileSync("skills/interpret-liuyao/SKILL.md", "utf8"),
} as const;

describe("domain routing skill wording", () => {
  for (const [system, text] of Object.entries(skills)) {
    it(`${system} names the route, the answer shape and keeps the validator stop`, () => {
      expect(text).toContain("readingContract.route");
      expect(text).toContain("ANSWER SHAPE");
      expect(text).toContain("Stop after the validator result.");
    });

    it(`${system} writes the visible answer only after the validator result (spec 6.5, 6.9)`, () => {
      const step5 = text.split("\n").find((line) => line.includes("**draft_report_v2**"));
      const step7 = text.split("\n").find((line) => line.includes("**render_widget**"));
      expect(step5).toBeDefined();
      expect(step7).toBeDefined();
      expect(step5).not.toContain("Write the visible answer in the six-part shape");
      expect(step5).toContain("is written only after the validator result (step 7)");
      expect(step7).toContain("Stop after the validator result. Then, without calling another tool, write the six-part answer from only the returned `validatedReport` or the attempt-two facts-only `fallback`. The attached report widget renders automatically.");
    });
  }

  it("offers structure and timing routes to ziwei and bazi", () => {
    for (const text of [skills.ziwei, skills.bazi]) {
      expect(text).toContain("`structure`");
      expect(text).toContain("`timing`");
    }
  });

  it("offers the situation route to liuyao", () => {
    expect(skills.liuyao).toContain("`situation`");
  });
});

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

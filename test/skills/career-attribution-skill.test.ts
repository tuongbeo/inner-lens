import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const bazi = readFileSync("skills/interpret-bazi/SKILL.md", "utf8");
const ziwei = readFileSync("skills/interpret-ziwei/SKILL.md", "utf8");

const statements = {
  contextOnly: "`attributionMatches`",
  agreeOnly: "`concordance` is `agree`",
  citeAttributionId: "`attributionId`",
  citeAs: "`sources[].citeAs`",
  // Final review I1a: the Skill refers only to fields the prepared match carries.
  attributionText: "`attributionText`",
  counterChecks: "`counterChecks`",
  partialConflict: "`partial` or `conflict`",
  singleSource: "`single-source`",
  limitation: "`ATTRIBUTION_REVIEW_LIMITATION`",
} as const;

describe("career attribution skill wording", () => {
  it("states all four attribution rules in the Bazi entrypoint's draft step", () => {
    const draft = bazi.split("\n").find((line) => line.startsWith("5. **draft_report_v2**")) ?? "";
    for (const needle of Object.values(statements)) expect(draft, needle).toContain(needle);
    expect(draft).toMatch(/only from[^.]*`attributionMatches`/);
    expect(draft).toMatch(/never[^.]*from memory/);
    expect(draft).toMatch(/`centralFinding` or `mechanism`/);
    expect(draft).toMatch(/limitation[^.]*`attributionText`[^.]*both sides[^.]*no winner/);
    expect(draft).toMatch(/no stronger than the match's `attributionText`/);
    expect(draft).toMatch(/the match's `counterChecks`/);
    expect(draft).toMatch(/AI-reviewed[^.]*no human expert/);
  });

  it("lets a single-source match appear only as a limitation that names its one source and says no second source confirms it", () => {
    const draft = bazi.split("\n").find((line) => line.startsWith("5. **draft_report_v2**")) ?? "";
    const sentence = draft.split(/(?<=\.)\s+/).find((candidate) => candidate.includes("`single-source`")) ?? "";
    expect(sentence).toMatch(/only as a limitation/);
    expect(sentence).toMatch(/`attributionText`/);
    expect(sentence).toMatch(/one source/);
    expect(sentence).toMatch(/no second/);
  });

  it("does not leak attribution wording into the Ziwei entrypoint", () => {
    for (const needle of [...Object.values(statements), "attributionMatches", "attribution"]) {
      expect(ziwei, needle).not.toContain(needle);
    }
  });

  it("introduces no Bazi school-selection rule in the attribution sentences", () => {
    const draft = bazi.split("\n").find((line) => line.startsWith("5. **draft_report_v2**")) ?? "";
    const attributionSentences = draft.split(/(?<=\.)\s+/).filter((sentence) => /attributionMatches|attributionId|ATTRIBUTION_REVIEW|citeAs|attributionText|counterChecks/.test(sentence));
    expect(attributionSentences.length).toBeGreaterThan(0);
    for (const sentence of attributionSentences) {
      expect(sentence).not.toMatch(/school|profile|ziping|strength-balancing|climate/i);
    }
  });
});

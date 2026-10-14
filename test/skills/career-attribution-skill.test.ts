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

  it("lets a single-source match into the body only with its label, its source and exploratory support", () => {
    const draft = bazi.split("\n").find((line) => line.startsWith("5. **draft_report_v2**")) ?? "";
    expect(draft).toMatch(/`concordance` is `agree` or `single-source`/);
    const sentence = draft.split(/(?<=\.)\s+/).find((candidate) => candidate.includes("citing a `single-source` match")) ?? "";
    expect(sentence).toMatch(/`chỉ một nguồn`/);
    expect(sentence).toMatch(/`single source`/);
    expect(sentence).toMatch(/`trong phạm vi đã tra`/);
    expect(sentence).toMatch(/`within the searched scope`/);
    expect(sentence).toMatch(/`exploratory`/);
    expect(draft).toContain("`attributionDetail`");
    expect(draft).toMatch(/`limits`[^.]*`attributionDetail`/);
    expect(sentence).toMatch(/never present[^.]*agreed or confirmed/);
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

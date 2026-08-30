import { describe, expect, it } from "vitest";

import { ZiweiCalculator } from "../src/calculators/ziwei-calculator.js";
import { createZiweiInterpretationBrief } from "../src/interpretation/ziwei-brief.js";

describe("createZiweiInterpretationBrief", () => {
  it("selects five required domains and addressable facts from the canonical chart", async () => {
    const result = await new ZiweiCalculator().calculate({
      system: "ziwei",
      birth: { birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh", gender: "M", subjectName: "Nguyễn Văn A" },
    });
    const brief = createZiweiInterpretationBrief(result.rawProfile);
    expect(brief.requiredDomains).toEqual(["life", "career", "wealth", "relationship", "health"]);
    expect(brief.requiredActionCount).toBe(3);
    expect(brief.subjectLabel).toBe("Nguyễn Văn A");
    expect(brief.sections.map((section) => section.domain)).toEqual(expect.arrayContaining(brief.requiredDomains));
    expect(brief.sections.every((section) => section.mechanism === "interpretation-rule-not-yet-sourced")).toBe(true);

    const rawStars = new Set((result.rawProfile.palaces as Array<{ majorStars: Array<{ name: string }>; minorStars: Array<{ name: string }>; adjectiveStars: Array<{ name: string }> }>)
      .flatMap((palace) => [...palace.majorStars, ...palace.minorStars, ...palace.adjectiveStars]).map((star) => star.name));
    const citedStars = brief.sections.flatMap((section) => section.evidence).filter((item) => item.kind === "star").map((item) => item.value);
    expect(citedStars.every((star) => rawStars.has(star))).toBe(true);
    expect(brief.sections.find((section) => section.domain === "wealth")?.evidence).toContainEqual(expect.objectContaining({ kind: "body-palace" }));
  });

  it("fails closed rather than interpreting an incomplete chart", () => {
    expect(() => createZiweiInterpretationBrief({ palaces: [] })).toThrow("complete twelve-palace");
  });

  it("declares which calculation convention is in effect", async () => {
    const result = await new ZiweiCalculator().calculate({
      system: "ziwei",
      birth: { birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh", gender: "M", subjectName: "Nguyễn Văn A" },
    });
    const brief = createZiweiInterpretationBrief(result.rawProfile);
    expect(brief.schoolDeclaration).toContain("iztro");
  });
});

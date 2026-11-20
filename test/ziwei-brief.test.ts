import { describe, expect, it } from "vitest";

import { ZiweiCalculator } from "../src/calculators/ziwei-calculator.js";
import { createZiweiInterpretationBrief } from "../src/interpretation/ziwei-brief.js";

describe("createZiweiInterpretationBrief", () => {
  it("marks legacy domain mappings unavailable and keeps facts display-only", async () => {
    const result = await new ZiweiCalculator().calculate({
      system: "ziwei",
      birth: { birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh", gender: "M", subjectName: "Nguyễn Văn A" },
    });
    const brief = createZiweiInterpretationBrief(result);
    expect(brief.requiredDomains).toEqual(["life", "career", "wealth", "relationship", "health"]);
    expect(brief).not.toHaveProperty("requiredActionCount");
    expect(brief.subjectLabel).toBe("Nguyễn Văn A");
    expect(brief.sections.map((section) => section.domain)).toEqual(expect.arrayContaining(brief.requiredDomains));
    expect(brief.sections.find(({ domain }) => domain === "career")).toMatchObject({
      mappingStatus: "available",
      mechanism: "reviewed-method-card",
      methodCardIds: ["ziwei.method.domain-analysis.v1"],
    });
    expect(brief.sections.find(({ domain }) => domain === "health")).toMatchObject({
      mappingStatus: "unavailable",
      mechanism: "unavailable-no-reviewed-canonical-mapping",
      methodCardIds: [],
    });
    expect(JSON.stringify(brief)).not.toContain("môi trường làm việc phù hợp");
    expect(JSON.stringify(brief)).not.toContain("allowedMeaning");

    const rawStars = new Set(((result.display as { palaces: Array<{ majorStars: Array<{ name: string }>; minorStars: Array<{ name: string }>; adjectiveStars: Array<{ name: string }> }> }).palaces)
      .flatMap((palace) => [...palace.majorStars, ...palace.minorStars, ...palace.adjectiveStars]).map((star) => star.name));
    const citedStars = brief.sections.flatMap((section) => section.evidence).filter((item) => item.kind === "star").map((item) => item.value);
    expect(citedStars.every((star) => rawStars.has(star))).toBe(true);
    expect(brief.sections.find((section) => section.domain === "wealth")?.evidence).toContainEqual(expect.objectContaining({ kind: "body-palace" }));
  });

  it("fails closed rather than interpreting an incomplete chart", () => {
    expect(() => createZiweiInterpretationBrief({ palaces: [] })).toThrow("complete twelve-palace");
  });

  it("declares the canonical school profile in effect", async () => {
    const result = await new ZiweiCalculator().calculate({
      system: "ziwei",
      birth: { birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh", gender: "M", subjectName: "Nguyễn Văn A" },
    });
    const brief = createZiweiInterpretationBrief(result);
    expect(brief.schoolDeclaration).toBe("ziwei.school.zhongzhou.v1");
  });
});

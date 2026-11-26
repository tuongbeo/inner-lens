import { createHash } from "node:crypto";

import { describe, expect, it } from "vitest";

import { BaziCalculator } from "../src/calculators/bazi-calculator.js";
import { BAZI_REQUIRED_DOMAINS, createBaziInterpretationBrief } from "../src/interpretation/bazi-brief.js";
import { BAZI_DOMAIN_EVIDENCE_MATRIX, assertEvidenceKindsAreValid } from "../src/interpretation/domain-evidence-matrix.js";

async function canonicalRawProfile(gender: "M" | "F") {
  const result = await new BaziCalculator().calculate({
    system: "bazi",
    birth: { subjectName: "Nguyễn An", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender },
  });
  return (result.display as Record<string, unknown>).presentation;
}

describe("createBaziInterpretationBrief", () => {
  it("keeps required-domain facts display-only when no reviewed mapping is active", async () => {
    const rawProfile = await canonicalRawProfile("M");
    const brief = createBaziInterpretationBrief(rawProfile);
    expect(brief.kind).toBe("bazi-overview");
    expect(brief.requiredDomains).toEqual(BAZI_REQUIRED_DOMAINS);
    expect(brief).not.toHaveProperty("requiredActionCount");
    expect(brief.subjectLabel).toBe("Nguyễn An");
    // Task 17: the optional, never-required `family` extension section follows the five required ones.
    expect(brief.sections.map((section) => section.domain)).toEqual([...BAZI_REQUIRED_DOMAINS, "family"]);
    expect(brief.sections.find(({ domain }) => domain === "career")).toMatchObject({
      mappingStatus: "unavailable",
      mechanism: "unavailable-no-reviewed-canonical-mapping",
      methodCardIds: [],
    });
    expect(JSON.stringify(brief)).not.toContain("môi trường làm việc phù hợp");
    expect(JSON.stringify(brief)).not.toContain("allowedMeaning");
  });

  it("cites the Day Master and every peer Ten God occurrence under character", async () => {
    const rawProfile = await canonicalRawProfile("M") as { dayMaster: string; fourPillars: { year: { stem: string; tenGod: string } } };
    const brief = createBaziInterpretationBrief(rawProfile);
    const character = brief.sections.find((section) => section.domain === "character")!;
    expect(character.evidence).toContainEqual({ id: "dayMaster", kind: "day-master", anchor: "day", value: rawProfile.dayMaster });
    // The canonical fixture's own year-pillar stem Ten God is 劫财 (Kiếp Tài), a peer Ten God
    // (already established by test/bazi-view-model.test.ts's "translates every pillar's..." case).
    expect(rawProfile.fourPillars.year.tenGod).toBe("劫财");
    expect(character.evidence).toContainEqual({ id: "tenGod.peer.year.stem", kind: "ten-god", anchor: "year", value: `${rawProfile.fourPillars.year.stem}:劫财` });
  });

  it("tallies every five-element count, unlabeled, under wellbeing", async () => {
    const rawProfile = await canonicalRawProfile("M") as { fiveElementsCount: Record<string, number> };
    const brief = createBaziInterpretationBrief(rawProfile);
    const wellbeing = brief.sections.find((section) => section.domain === "wellbeing")!;
    expect(wellbeing.evidence).toHaveLength(5);
    for (const [element, count] of Object.entries(rawProfile.fiveElementsCount)) {
      expect(wellbeing.evidence).toContainEqual({ id: `fiveElement.${element}`, kind: "five-element-count", anchor: "chart", value: `${element}:${count}` });
    }
  });

  it("switches the relationship domain's spouse-star Ten God set by gender", async () => {
    const male = createBaziInterpretationBrief(await canonicalRawProfile("M"));
    const female = createBaziInterpretationBrief(await canonicalRawProfile("F"));
    const maleRelationship = male.sections.find((section) => section.domain === "relationship")!;
    const femaleRelationship = female.sections.find((section) => section.domain === "relationship")!;
    // Both genders share the same day-pillar "spouse palace" evidence as the first entry...
    expect(maleRelationship.evidence[0]).toMatchObject({ id: "pillar.day.spouse", kind: "pillar", anchor: "day" });
    expect(femaleRelationship.evidence[0]).toMatchObject({ id: "pillar.day.spouse", kind: "pillar", anchor: "day" });
    // ...but any spouse-star Ten God evidence after it differs: male uses Wealth gods, female uses Officer gods.
    const maleSpouseStars = maleRelationship.evidence.slice(1).map((item) => item.value.split(":")[1]);
    const femaleSpouseStars = femaleRelationship.evidence.slice(1).map((item) => item.value.split(":")[1]);
    expect(maleSpouseStars.every((tenGod) => ["正财", "偏财"].includes(tenGod!))).toBe(true);
    expect(femaleSpouseStars.every((tenGod) => ["正官", "七杀"].includes(tenGod!))).toBe(true);
  });

  it("fails closed rather than interpreting an incomplete chart", () => {
    expect(() => createBaziInterpretationBrief({})).toThrow("fourPillars");
  });

  it("fails closed when gender is missing or invalid", () => {
    expect(() => createBaziInterpretationBrief({ fourPillars: {}, fiveElementsCount: {}, dayMaster: "甲", input: {} }))
      .toThrow("gender");
  });

  it("declares the canonical school profile in effect", async () => {
    const brief = createBaziInterpretationBrief(await canonicalRawProfile("M"));
    expect(brief.schoolDeclaration).toBe("bazi.school.ziping-structure.v1");
  });
});

describe("Bazi family domain (Task 17, pillars only)", () => {
  const fixtureBirth = { birthDate: "1991-09-01", birthTime: "21:15", timezone: "Asia/Ho_Chi_Minh" };
  async function fixtureBrief(gender: "M" | "F") {
    return createBaziInterpretationBrief(await new BaziCalculator().calculate({ system: "bazi", birth: { ...fixtureBirth, gender } }));
  }

  for (const gender of ["M", "F"] as const) {
    it(`emits a family section with the four pillar positions only (${gender})`, async () => {
      const brief = await fixtureBrief(gender);
      const family = brief.sections.find((section) => section.domain === "family");
      expect(family).toBeDefined();
      expect(family!.evidence.map((item) => item.id)).toEqual(["family.year", "family.month", "family.day", "family.hour"]);
      expect(family!.evidence.map((item) => item.anchor)).toEqual(["year", "month", "day", "hour"]);
      expect(family!.evidence.every((item) => item.kind === "pillar")).toBe(true);
      expect(family).toMatchObject({ mappingStatus: "unavailable", mechanism: "unavailable-no-reviewed-canonical-mapping", methodCardIds: [] });
      expect(assertEvidenceKindsAreValid(BAZI_DOMAIN_EVIDENCE_MATRIX, brief.sections)).toEqual([]);
    });
  }

  it("gives male and female charts identical family evidence (gender-independent mapping)", async () => {
    const male = (await fixtureBrief("M")).sections.find((s) => s.domain === "family")!;
    const female = (await fixtureBrief("F")).sections.find((s) => s.domain === "family")!;
    expect(female.evidence).toEqual(male.evidence);
  });

  it("keeps family out of the required domains and still throws without gender", () => {
    expect(BAZI_REQUIRED_DOMAINS).toEqual(["character", "career", "wealth", "relationship", "wellbeing"]);
    expect(() => createBaziInterpretationBrief({ fourPillars: {}, fiveElementsCount: {}, dayMaster: "甲", input: {} })).toThrow("gender");
  });

  it("keeps the header and the five required sections byte-for-byte unchanged", async () => {
    // Hashes captured at 6fa7433 (before any Task 17 src change): whole brief, sections then being the five required ones.
    const expected = { M: "8a646ad486fa8309ef95a9cdb1af43657c2a9083c24504a61c27ce4300520438", F: "d62c60a606573e7185900f9a2a913d9aeca267add5938dd1611044dcb68f1fc7" };
    for (const gender of ["M", "F"] as const) {
      const brief = await fixtureBrief(gender);
      const existing = { ...brief, sections: brief.sections.filter((section) => (BAZI_REQUIRED_DOMAINS as readonly string[]).includes(section.domain)) };
      expect(createHash("sha256").update(JSON.stringify(existing)).digest("hex")).toBe(expected[gender]);
    }
  });
});

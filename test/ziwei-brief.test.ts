import { createHash } from "node:crypto";

import { describe, expect, it } from "vitest";

import { ZiweiCalculator } from "../src/calculators/ziwei-calculator.js";
import { ZIWEI_REQUIRED_DOMAINS, createZiweiInterpretationBrief } from "../src/interpretation/ziwei-brief.js";
import { buildCareerFixtures } from "./support/career-fixture.js";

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

describe("Phase 2 palace-name variants (Task 5)", () => {
  const EXTENSION_DOMAINS = ["social", "mobility", "siblings", "children", "parents", "property"];

  async function profileWithRenamed(rename: Record<string, string>): Promise<unknown> {
    const { ziwei } = await buildCareerFixtures();
    const display = (ziwei as unknown as { display: { palaces: Array<{ name: string }> } }).display;
    const palaces = display.palaces.map((palace) => ({ ...palace, name: rename[palace.name] ?? palace.name }));
    return { ...(ziwei as object), display: { ...display, palaces } };
  }
  const sectionOf = (brief: ReturnType<typeof createZiweiInterpretationBrief>, domain: string) =>
    brief.sections.find((section) => section.domain === domain);

  it.each([
    ["children", ["子女", "子息", "Tử Nữ", "Tử Tức"], "子女"],
    ["siblings", ["兄弟", "Huynh Đệ"], "兄弟"],
    ["parents", ["父母", "Phụ Mẫu"], "父母"],
    ["property", ["田宅", "Điền Trạch"], "田宅"],
  ])("maps every %s palace label to its section, unavailable again after the deactivation (R-19)", async (domain, labels, original) => {
    for (const label of labels) {
      const brief = createZiweiInterpretationBrief(await profileWithRenamed({ [original]: label }));
      expect(sectionOf(brief, domain), `${domain}:${label}`).toMatchObject({
        mappingStatus: "unavailable",
        mechanism: "unavailable-no-reviewed-canonical-mapping",
        methodCardIds: [],
      });
      expect(sectionOf(brief, domain)?.evidence[0]).toMatchObject({ kind: "palace", value: label });
    }
  });

  it("gives Tử Nữ and Tử Tức the same children section modulo the label", async () => {
    const nu = sectionOf(createZiweiInterpretationBrief(await profileWithRenamed({ 子女: "Tử Nữ" })), "children")!;
    const tuc = sectionOf(createZiweiInterpretationBrief(await profileWithRenamed({ 子女: "Tử Tức" })), "children")!;
    expect(nu.evidence.map(({ id, kind }) => [id, kind])).toEqual(tuc.evidence.map(({ id, kind }) => [id, kind]));
    expect(nu.mappingStatus).toBe(tuc.mappingStatus);
  });

  it("routes friends label variants to social and does not throw on unknown labels", async () => {
    for (const label of ["仆役", "僕役", "交友", "Nô Bộc"]) {
      const brief = createZiweiInterpretationBrief(await profileWithRenamed({ 仆役: label }));
      expect(sectionOf(brief, "social"), label).toBeDefined();
    }
    const brief = createZiweiInterpretationBrief(await profileWithRenamed({ 子女: "???", 兄弟: "Không rõ", 父母: "", 田宅: "Lạ" }));
    for (const domain of ["children", "siblings", "parents", "property"]) expect(sectionOf(brief, domain)).toBeUndefined();
    expect(brief.sections.map((section) => section.domain)).toEqual(expect.arrayContaining(["life", "career", "wealth", "relationship", "health"]));
  });

  it("keeps required domains and the Phase-1a sections byte-for-byte unchanged", async () => {
    const { ziwei } = await buildCareerFixtures();
    expect(ZIWEI_REQUIRED_DOMAINS).toEqual(["life", "career", "wealth", "relationship", "health"]);
    const brief = createZiweiInterpretationBrief(ziwei);
    // Deactivation (R-19): the seven-section hash captured at 72652fa holds again, because social and
    // mobility are unavailable again (Task 9 had moved it). The five required sections plus the header
    // stay pinned at their 4714c6f hash as well.
    const LEGACY_DOMAINS = ["life", "career", "wealth", "relationship", "health", "social", "mobility"];
    const legacy = { ...brief, sections: brief.sections.filter((section) => LEGACY_DOMAINS.includes(section.domain)) };
    expect(createHash("sha256").update(JSON.stringify(legacy)).digest("hex"))
      .toBe("ec8e2b81b8d9de41300358bd24a4a5fdab042852c75ee53a307a96eb9c805f12");
    const phase1a = { ...brief, sections: brief.sections.filter((section) => (ZIWEI_REQUIRED_DOMAINS as readonly string[]).includes(section.domain)) };
    expect(createHash("sha256").update(JSON.stringify(phase1a)).digest("hex"))
      .toBe("db16feb927dfd2114988dbbba64446a92592344238614987d6aeaea3538dc335");
    // The evidence of the six extension sections is unchanged too (hash at 4714c6f).
    const extension = brief.sections.filter((section) => EXTENSION_DOMAINS.includes(section.domain)).map(({ domain, evidence }) => ({ domain, evidence }));
    expect(createHash("sha256").update(JSON.stringify(extension)).digest("hex"))
      .toBe("1776dec8b7b4722bad7f9cb5e54fb4ad7f13b3925992eedbdee92863bcf26f73");
    for (const section of brief.sections.filter(({ domain }) => EXTENSION_DOMAINS.includes(domain))) {
      expect(section).toMatchObject({ mappingStatus: "unavailable", mechanism: "unavailable-no-reviewed-canonical-mapping", methodCardIds: [] });
    }
    expect(brief.sections.find(({ domain }) => domain === "health")).toMatchObject({ mappingStatus: "unavailable", methodCardIds: [] });
  });
});

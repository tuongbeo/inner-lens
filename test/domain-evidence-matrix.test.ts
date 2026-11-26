import { describe, expect, it } from "vitest";

import { BaziCalculator } from "../src/calculators/bazi-calculator.js";
import { LiuyaoCalculator } from "../src/calculators/liuyao-calculator.js";
import { ZiweiCalculator } from "../src/calculators/ziwei-calculator.js";
import { createBaziInterpretationBrief } from "../src/interpretation/bazi-brief.js";
import {
  BAZI_DOMAIN_EVIDENCE_MATRIX,
  LIUYAO_DOMAIN_EVIDENCE_MATRIX,
  ZIWEI_DOMAIN_EVIDENCE_MATRIX,
  assertEvidenceKindsAreValid,
} from "../src/interpretation/domain-evidence-matrix.js";
import { createLiuyaoInterpretationBrief } from "../src/interpretation/liuyao-brief.js";
import { buildCareerFixtures } from "./support/career-fixture.js";
import { createZiweiInterpretationBrief } from "../src/interpretation/ziwei-brief.js";

describe("assertEvidenceKindsAreValid", () => {
  it("finds no violations for the real Bazi brief", async () => {
    const result = await new BaziCalculator().calculate({
      system: "bazi",
      birth: { subjectName: "Nguyễn An", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender: "M" },
    });
    const brief = createBaziInterpretationBrief(result);
    expect(assertEvidenceKindsAreValid(BAZI_DOMAIN_EVIDENCE_MATRIX, brief.sections)).toEqual([]);
  });

  it("declares family as pillar + ten-god and finds no violations on the family section", async () => {
    expect(BAZI_DOMAIN_EVIDENCE_MATRIX.family).toEqual(["pillar", "ten-god"]);
    const { bazi } = await buildCareerFixtures();
    const brief = createBaziInterpretationBrief(bazi);
    expect(brief.sections.find((section) => section.domain === "family")?.evidence).toHaveLength(4);
    expect(assertEvidenceKindsAreValid(BAZI_DOMAIN_EVIDENCE_MATRIX, brief.sections)).toEqual([]);
  });

  it("finds no violations for the real Ziwei brief", async () => {
    const result = await new ZiweiCalculator().calculate({
      system: "ziwei",
      birth: { birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh", gender: "M", subjectName: "Nguyễn Văn A" },
    });
    const brief = createZiweiInterpretationBrief(result);
    expect(assertEvidenceKindsAreValid(ZIWEI_DOMAIN_EVIDENCE_MATRIX, brief.sections)).toEqual([]);
  });

  it("declares the new Ziwei domains and finds no violations on a full chart", async () => {
    for (const domain of ["siblings", "children", "parents", "property"] as const) {
      expect(ZIWEI_DOMAIN_EVIDENCE_MATRIX[domain]).toEqual(ZIWEI_DOMAIN_EVIDENCE_MATRIX.life);
    }
    const { ziwei } = await buildCareerFixtures();
    const brief = createZiweiInterpretationBrief(ziwei);
    expect(brief.sections.map((section) => section.domain)).toEqual(expect.arrayContaining(["siblings", "children", "parents", "property"]));
    expect(assertEvidenceKindsAreValid(ZIWEI_DOMAIN_EVIDENCE_MATRIX, brief.sections)).toEqual([]);
  });

  it("finds no violations for the real Liuyao brief", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: { lines: [6, 7, 8, 9, 8, 7], question: "Một câu hỏi cụ thể." },
    });
    const brief = createLiuyaoInterpretationBrief(result);
    expect(assertEvidenceKindsAreValid(LIUYAO_DOMAIN_EVIDENCE_MATRIX, brief.sections)).toEqual([]);
  });

  it("reports a violation when a section carries an evidence kind not declared for its domain", () => {
    const matrix: Record<"only-kind-a", readonly string[]> = { "only-kind-a": ["kind-a"] };
    const sections = [{ domain: "only-kind-a" as const, evidence: [{ kind: "kind-a" }, { kind: "kind-b" }] }];
    expect(assertEvidenceKindsAreValid(matrix, sections)).toEqual(["only-kind-a:kind-b"]);
  });
});

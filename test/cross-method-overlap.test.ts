import { describe, expect, it } from "vitest";

import { computeCrossMethodOverlap, validateCrossMethodClaims } from "../src/interpretation/cross-method-overlap.js";

const baziOverview = { sections: [
  { domain: "career", evidence: [{ id: "tenGod.officer.month.stem" }] },
  { domain: "wellbeing", evidence: [{ id: "fiveElement.wood" }] },
] };
const ziweiOverview = { sections: [
  { domain: "career", evidence: [{ id: "palace.career" }] },
] };

describe("computeCrossMethodOverlap", () => {
  it("flags a common domain with evidence from two methods", () => {
    const overlap = computeCrossMethodOverlap([
      { method: "bazi", overview: baziOverview },
      { method: "ziwei", overview: ziweiOverview },
    ]);
    const careerOverlap = overlap.find((entry) => entry.commonDomain === "career_authority");
    expect(careerOverlap?.contributingMethods.slice().sort()).toEqual(["bazi", "ziwei"]);
    expect(careerOverlap?.evidenceRefs).toEqual(expect.arrayContaining([
      { method: "bazi", evidenceIds: ["tenGod.officer.month.stem"] },
      { method: "ziwei", evidenceIds: ["palace.career"] },
    ]));
  });

  it("does not flag a common domain with evidence from only one method", () => {
    const overlap = computeCrossMethodOverlap([{ method: "bazi", overview: baziOverview }]);
    expect(overlap.find((entry) => entry.commonDomain === "health_vitality")).toBeUndefined();
  });

  it("does not count a repeated method as two contributors", () => {
    const overlap = computeCrossMethodOverlap([
      { method: "bazi", overview: baziOverview },
      { method: "bazi", overview: baziOverview },
    ]);
    expect(overlap.find((entry) => entry.commonDomain === "career_authority")).toBeUndefined();
  });

  it("merges evidence ids from repeated entries of the same method", () => {
    const baziOverviewExtra = { sections: [{ domain: "career", evidence: [{ id: "tenGod.officer.year.stem" }] }] };
    const overlap = computeCrossMethodOverlap([
      { method: "bazi", overview: baziOverview },
      { method: "bazi", overview: baziOverviewExtra },
      { method: "ziwei", overview: ziweiOverview },
    ]);
    const careerOverlap = overlap.find((entry) => entry.commonDomain === "career_authority")!;
    const baziRef = careerOverlap.evidenceRefs.find((ref) => ref.method === "bazi")!;
    expect(baziRef.evidenceIds.sort()).toEqual(["tenGod.officer.month.stem", "tenGod.officer.year.stem"]);
    expect(careerOverlap.contributingMethods.sort()).toEqual(["bazi", "ziwei"]);
  });
});

describe("validateCrossMethodClaims", () => {
  const overlap = computeCrossMethodOverlap([
    { method: "bazi", overview: baziOverview },
    { method: "ziwei", overview: ziweiOverview },
  ]);

  it("requires every overlapping domain to receive a classification", () => {
    const result = validateCrossMethodClaims(overlap, []);
    expect(result.errors).toContain("cross-method-domain-not-classified:career_authority");
  });

  it("rejects a claim citing an evidence id the overlap never reported", () => {
    const result = validateCrossMethodClaims(overlap, [
      { commonDomain: "career_authority", resultType: "convergent", sources: [
        { method: "bazi", evidenceIds: ["tenGod.officer.month.stem"] },
        { method: "ziwei", evidenceIds: ["palace.career.fabricated"] },
      ] },
    ]);
    expect(result.errors).toContain("cross-method-claim-unsupported-evidence:career_authority:ziwei");
  });

  it("accepts a fully supported classification", () => {
    const result = validateCrossMethodClaims(overlap, [
      { commonDomain: "career_authority", resultType: "convergent", sources: [
        { method: "bazi", evidenceIds: ["tenGod.officer.month.stem"] },
        { method: "ziwei", evidenceIds: ["palace.career"] },
      ] },
    ]);
    expect(result).toEqual({ valid: true, errors: [] });
  });
});

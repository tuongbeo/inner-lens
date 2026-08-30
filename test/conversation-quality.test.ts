import { describe, expect, it } from "vitest";

import { passesHumanReview, validateBaziResponsePlan, validateLiuyaoResponsePlan, validateZiweiResponsePlan, validateZiweiToolSequence } from "../src/interpretation/response-contract.js";

const ids = ["palace.life", "palace.career", "palace.wealth", "palace.relationship", "palace.health"];
const validPlan = {
  subjectLabel: "Đương số (chưa cung cấp tên)", timeBasis: "civil", chartArtifact: "<svg />",
  domains: Object.fromEntries(["life", "career", "wealth", "relationship", "health"].map((domain) => [domain, { evidenceIds: [`palace.${domain}`] }])),
  actions: ids.slice(0, 3).map((id) => ({ text: "Một bước phản tư", evidenceIds: [id] })),
  disclaimer: "Khung diễn giải truyền thống, không phải tư vấn chuyên môn.", claims: ["Có thể cân nhắc điều này."],
};

describe("conversation quality contract", () => {
  it("accepts a complete structured response plan", () => {
    expect(validateZiweiResponsePlan(validPlan, ids)).toEqual({ valid: true, errors: [] });
  });

  it("rejects unsupported evidence, omissions, unsafe certainty, and an incorrect action count", () => {
    const result = validateZiweiResponsePlan({ ...validPlan,
      domains: { ...validPlan.domains, health: { evidenceIds: ["palace.health.unknown.星"] } },
      actions: validPlan.actions.slice(0, 2), claims: ["Chắc chắn sẽ giàu."],
    }, ids);
    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(expect.arrayContaining(["domain-health-unsupported-evidence", "action-count-not-three", "forbidden-certainty-claim"]));
  });

  it("prevents profile calls for ambiguous or unconfirmed input", () => {
    expect(validateZiweiToolSequence({ ambiguousDate: true, confirmed: false, calls: ["generate_personal_profile"] }).errors)
      .toEqual(["ambiguous-date-premature-call", "unconfirmed-profile-call"]);
    expect(validateZiweiToolSequence({ ambiguousDate: false, confirmed: true, calls: ["generate_personal_profile"] }).valid).toBe(true);
  });

  it("requires every human-review dimension to score and at least 10/12 overall", () => {
    expect(passesHumanReview({ factualFidelity: 2, explanationClarity: 2, practicalUsefulness: 1, respectfulVietnamese: 2, uncertaintyCalibration: 2, visualReadability: 1 })).toBe(true);
    expect(passesHumanReview({ factualFidelity: 2, explanationClarity: 2, practicalUsefulness: 2, respectfulVietnamese: 2, uncertaintyCalibration: 2, visualReadability: 0 })).toBe(false);
  });
});

const baziIds = ["tenGod.peer.year.stem", "tenGod.officer.month.stem", "tenGod.wealth.hour.stem", "pillar.day.spouse", "fiveElement.wood"];
const validBaziPlan = {
  subjectLabel: "Nguyễn An", timeBasis: "civil", chartArtifact: "<svg />",
  domains: {
    character: { evidenceIds: ["tenGod.peer.year.stem"] },
    career: { evidenceIds: ["tenGod.officer.month.stem"] },
    wealth: { evidenceIds: ["tenGod.wealth.hour.stem"] },
    relationship: { evidenceIds: ["pillar.day.spouse"] },
    wellbeing: { evidenceIds: ["fiveElement.wood"] },
  },
  actions: baziIds.slice(0, 3).map((id) => ({ text: "Một bước phản tư", evidenceIds: [id] })),
  disclaimer: "Khung diễn giải truyền thống, không phải tư vấn chuyên môn.", claims: ["Có thể cân nhắc điều này."],
};

const liuyaoIds = ["line.world.6", "line.response.3", "line.changing.1", "hexagram.primary", "line.candidate.4"];
const validLiuyaoPlan = {
  subjectLabel: "Chi", chartArtifact: "<svg />",
  domains: {
    "world-response": { evidenceIds: ["line.world.6", "line.response.3"] },
    "changing-lines": { evidenceIds: ["line.changing.1"] },
    "hexagram-transformation": { evidenceIds: ["hexagram.primary"] },
    "application-line": { evidenceIds: ["line.candidate.4"] },
  },
  actions: liuyaoIds.slice(0, 3).map((id) => ({ text: "Một bước phản tư", evidenceIds: [id] })),
  disclaimer: "Khung diễn giải truyền thống, không phải tư vấn chuyên môn.", claims: ["Có thể cân nhắc điều này."],
};

describe("Bazi/Liuyao conversation quality contract", () => {
  it("accepts a complete Bazi response plan", () => {
    expect(validateBaziResponsePlan(validBaziPlan, baziIds)).toEqual({ valid: true, errors: [] });
  });

  it("rejects a Bazi plan missing a required domain", () => {
    const result = validateBaziResponsePlan({ ...validBaziPlan, domains: {
      character: validBaziPlan.domains.character, career: validBaziPlan.domains.career,
      wealth: validBaziPlan.domains.wealth, relationship: validBaziPlan.domains.relationship,
    } }, baziIds);
    expect(result.errors).toContain("domain-wellbeing-missing");
  });

  it("accepts a complete Liuyao response plan without requiring a time basis", () => {
    expect(validateLiuyaoResponsePlan(validLiuyaoPlan, liuyaoIds)).toEqual({ valid: true, errors: [] });
  });

  it("rejects a Liuyao plan with an unsafe certainty claim", () => {
    const result = validateLiuyaoResponsePlan({ ...validLiuyaoPlan, claims: ["Chắc chắn sẽ giàu."] }, liuyaoIds);
    expect(result.errors).toContain("forbidden-certainty-claim");
  });
});

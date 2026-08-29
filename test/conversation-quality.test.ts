import { describe, expect, it } from "vitest";

import { passesHumanReview, validateZiweiResponsePlan, validateZiweiToolSequence } from "../src/interpretation/response-contract.js";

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

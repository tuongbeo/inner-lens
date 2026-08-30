import { describe, expect, it } from "vitest";

import { evaluateLiuyaoQuestionQuality } from "../src/interpretation/liuyao-question-quality.js";

describe("evaluateLiuyaoQuestionQuality", () => {
  it("warns that no classification was supplied when omitted", () => {
    expect(evaluateLiuyaoQuestionQuality(undefined)).toEqual(["classification-not-supplied"]);
  });

  it("warns for each missing required dimension", () => {
    expect(evaluateLiuyaoQuestionQuality({ domain: "", object: "", desiredOutcome: "", timeHorizon: "" }))
      .toEqual(["domain-missing", "object-missing", "desired-outcome-missing", "time-horizon-missing"]);
  });

  it("returns no warnings when every required dimension is present", () => {
    expect(evaluateLiuyaoQuestionQuality({
      domain: "công việc", object: "vị trí trưởng nhóm", desiredOutcome: "được phê duyệt", timeHorizon: "ba tháng tới",
    })).toEqual([]);
  });
});

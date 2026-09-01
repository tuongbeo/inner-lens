import { describe, expect, it } from "vitest";
import { validateInterpretationReportV2 } from "../../src/reports/validate-report-v2.js";

const report = {
  schemaVersion: "inner-lens.interpretation-report.v2",
  calculationSchemaVersion: "omds.ziwei-profile.v1",
  system: "ziwei",
  schoolProfileIds: ["ziwei.school.zhongzhou.v1"],
  inputConfidence: "A",
  readingContract: {
    requestType: "natal",
    domains: ["life"],
    targetPeriod: null,
    language: "vi",
    schoolProfileId: "ziwei.school.zhongzhou.v1",
  },
  structuralDiagnosis: [],
  domainAnalysis: [],
  timeline: [],
  scenarios: [],
  recommendations: [],
  limitations: ["No active reviewed domain claim was requested."],
};

describe("interpretation report v2", () => {
  it("accepts an honest empty report with an explicit limitation", () => {
    expect(validateInterpretationReportV2(report)).toEqual({ valid: true, errors: [] });
  });

  it("rejects a material block without claim-rule ownership", () => {
    const invalid = structuredClone(report);
    invalid.domainAnalysis.push({ claimId: "claim-1", centralFinding: "unsupported" });
    expect(validateInterpretationReportV2(invalid).valid).toBe(false);
  });
});

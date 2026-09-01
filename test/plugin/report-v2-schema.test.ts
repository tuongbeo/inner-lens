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

function reportFor(system: string, schoolProfileId: string): typeof report {
  const candidate = structuredClone(report);
  candidate.system = system;
  candidate.schoolProfileIds = [schoolProfileId];
  candidate.readingContract.schoolProfileId = schoolProfileId;
  return candidate;
}

function materialBlock() {
  return {
    claimId: "claim-1",
    claimRuleId: "ziwei.claim.life-axis.v1",
    domain: "life",
    centralFinding: "The returned life-axis facts support a bounded review.",
    supportingEvidence: [{
      evidenceId: "evidence-1",
      factPath: "palaces[0].majorStarIds",
      canonicalIds: ["ziwei.star.ziwei.v1"],
      methodCardId: "ziwei.method.life-body-axis.v1",
      claimRuleId: "ziwei.claim.life-axis.v1",
      temporalLayer: "natal",
      provenanceRef: "canonical-result",
    }],
    counterEvidence: [],
    mechanism: "The claim remains bounded by the selected card and cited fact.",
    favorableExpression: "The pattern may be more useful when the cited condition is present.",
    adverseExpression: "The pattern remains limited when the counter-condition is present.",
    activationConditions: ["The cited canonical condition is available."],
    observableSignals: ["The user can verify the stated context."],
    supportLevel: "strong-support",
    limitations: [],
  };
}

function recommendation(kind: "leverage" | "protect" | "prepare" | "avoid" | "verify") {
  return {
    kind,
    text: "Use only the cited claim as a bounded reflective prompt.",
    evidenceClaimIds: ["claim-1"],
  };
}

describe("interpretation report v2", () => {
  it("accepts an honest empty report with an explicit limitation", () => {
    expect(validateInterpretationReportV2(report)).toEqual({ valid: true, errors: [] });
  });

  it("rejects an empty report without an explicit limitation", () => {
    const invalid = structuredClone(report);
    invalid.limitations = [];
    expect(validateInterpretationReportV2(invalid).valid).toBe(false);
  });

  it.each([
    ["Liuyao", "liuyao", "liuyao.school.jingfang-zengshan.v1"],
    ["Bazi Zi Ping", "bazi", "bazi.school.ziping-structure.v1"],
    ["Bazi strength balancing", "bazi", "bazi.school.strength-balancing.v1"],
    ["Bazi climate adjustment", "bazi", "bazi.school.climate-adjustment.v1"],
    ["Ziwei Zhongzhou", "ziwei", "ziwei.school.zhongzhou.v1"],
  ])("accepts the supported %s profile", (_name, system, schoolProfileId) => {
    expect(validateInterpretationReportV2(reportFor(system, schoolProfileId))).toEqual({ valid: true, errors: [] });
  });

  it.each([
    ["cross-system profile", (invalid: typeof report) => {
      invalid.system = "ziwei";
      invalid.schoolProfileIds = ["bazi.school.ziping-structure.v1"];
      invalid.readingContract.schoolProfileId = "bazi.school.ziping-structure.v1";
    }],
    ["invented profile", (invalid: typeof report) => {
      invalid.system = "bazi";
      invalid.schoolProfileIds = ["bazi.school.invented.v1"];
      invalid.readingContract.schoolProfileId = "bazi.school.invented.v1";
    }],
    ["multiple profiles", (invalid: typeof report) => {
      invalid.system = "bazi";
      invalid.schoolProfileIds = ["bazi.school.ziping-structure.v1", "bazi.school.strength-balancing.v1"];
      invalid.readingContract.schoolProfileId = "bazi.school.ziping-structure.v1";
    }],
    ["reading-contract mismatch", (invalid: typeof report) => {
      invalid.system = "bazi";
      invalid.schoolProfileIds = ["bazi.school.ziping-structure.v1"];
      invalid.readingContract.schoolProfileId = "bazi.school.strength-balancing.v1";
    }],
  ])("rejects a %s", (_name, mutate) => {
    const invalid = structuredClone(report);
    mutate(invalid);
    expect(validateInterpretationReportV2(invalid).valid).toBe(false);
  });

  it("rejects a material block without claim-rule ownership", () => {
    const invalid = structuredClone(report);
    invalid.domainAnalysis.push(materialBlock());
    expect(validateInterpretationReportV2(invalid)).toEqual({ valid: true, errors: [] });

    delete (invalid.domainAnalysis[0] as Record<string, unknown>).claimRuleId;
    expect(validateInterpretationReportV2(invalid).valid).toBe(false);
  });

  it("rejects display-only evidence before runtime preparation", () => {
    const invalid = structuredClone(report);
    invalid.domainAnalysis.push(materialBlock());
    invalid.domainAnalysis[0]!.supportingEvidence[0]!.factPath = "display.decadal";

    expect(validateInterpretationReportV2(invalid).valid).toBe(false);
  });

  it.each([
    ["timeline evidence claim IDs", (invalid: typeof report) => {
      invalid.timeline.push({
        window: "2026",
        layer: "annual",
        themes: ["bounded review"],
        conditions: ["the canonical layer is available"],
        clarity: "bounded",
      });
    }],
    ["scenario evidence claim IDs", (invalid: typeof report) => {
      invalid.scenarios.push({
        branch: "base",
        triggers: ["the stated condition is present"],
        signals: ["the user can verify the condition"],
        consequence: "The result remains conditional.",
        mitigation: "Keep the limitation visible.",
      });
    }],
    ["a partial recommendation set", (invalid: typeof report) => {
      invalid.recommendations.push(recommendation("verify"));
    }],
    ["duplicate recommendation categories", (invalid: typeof report) => {
      invalid.recommendations.push(recommendation("verify"), recommendation("verify"), recommendation("prepare"));
    }],
  ])("rejects missing or invalid %s", (_name, mutate) => {
    const invalid = structuredClone(report);
    mutate(invalid);
    expect(validateInterpretationReportV2(invalid).valid).toBe(false);
  });

  it("accepts three distinct evidence-linked recommendations", () => {
    const valid = structuredClone(report);
    valid.recommendations.push(recommendation("verify"), recommendation("prepare"), recommendation("protect"));
    expect(validateInterpretationReportV2(valid)).toEqual({ valid: true, errors: [] });
  });
});

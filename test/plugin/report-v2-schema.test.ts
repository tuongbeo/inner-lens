import { describe, expect, it } from "vitest";
import { parseReadingContract } from "../../src/interpretation/runtime/contracts.js";
import { validateInterpretationReportV2 } from "../../src/reports/validate-report-v2.js";

const report = {
  schemaVersion: "inner-lens.interpretation-report.v2",
  calculationDigest: "sha256:fixture",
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

function reportWithTargetPeriod(targetPeriod: Record<string, unknown>): typeof report {
  const candidate = structuredClone(report);
  (candidate.readingContract as Record<string, unknown>).targetPeriod = targetPeriod;
  return candidate;
}

describe("interpretation report v2", () => {
  it("validates after dynamic code generation is disabled for the request phase", () => {
    const originalFunction = globalThis.Function;
    globalThis.Function = function disabledDynamicCode(): never {
      throw new Error("Dynamic code generation is unavailable during a Worker request.");
    } as unknown as FunctionConstructor;

    try {
      expect(validateInterpretationReportV2(report)).toEqual({ valid: true, errors: [] });
    } finally {
      globalThis.Function = originalFunction;
    }
  });

  it("accepts an honest empty report with an explicit limitation", () => {
    expect(validateInterpretationReportV2(report)).toEqual({ valid: true, errors: [] });
  });

  it("requires the authoritative calculation digest in the report header", () => {
    const invalid = structuredClone(report) as Partial<typeof report>;
    delete invalid.calculationDigest;
    expect(validateInterpretationReportV2(invalid).valid).toBe(false);
  });

  it("rejects an empty report without an explicit limitation", () => {
    const invalid = structuredClone(report);
    invalid.limitations = [];
    expect(validateInterpretationReportV2(invalid).valid).toBe(false);
  });

  it.each([
    ["an annual range", { start: "2026", end: "2030", granularity: "annual" }, true],
    ["an imprecise long-cycle date", { start: "2026-09", end: "2026-09", granularity: "long-cycle" }, false],
    ["an imprecise annual date", { start: "2026-09", end: "2026-09", granularity: "annual" }, false],
    ["an imprecise monthly date", { start: "2026-09-01", end: "2026-09-01", granularity: "monthly" }, false],
    ["an imprecise daily date", { start: "2026-09", end: "2026-09", granularity: "daily" }, false],
    ["an imprecise casting-moment date", { start: "2026-09-01", end: "2026-09-01", granularity: "casting-moment" }, false],
    ["an invalid calendar date", { start: "2026-02-30", end: "2026-02-30", granularity: "daily" }, false],
    ["an invalid casting-moment calendar date", { start: "2026-02-30T10:00:00", end: "2026-02-30T10:00:00", granularity: "casting-moment" }, false],
    ["a reversed annual range", { start: "2030", end: "2026", granularity: "annual" }, false],
    ["a multi-year daily period", { start: "2026-09-01", end: "2027-09-01", granularity: "daily" }, false],
    ["an unequal monthly period", { start: "2026-09", end: "2026-10", granularity: "monthly" }, false],
  ] as const)("keeps report validation in ReadingContractV2 parity for %s", (_name, targetPeriod, expectedValid) => {
    const contract = { ...report.readingContract, targetPeriod };
    const runtimeValid = (() => {
      try {
        parseReadingContract(contract);
        return true;
      } catch {
        return false;
      }
    })();

    expect(runtimeValid).toBe(expectedValid);
    expect(validateInterpretationReportV2(reportWithTargetPeriod(targetPeriod)).valid).toBe(runtimeValid);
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

  describe("optional evidence attributionId", () => {
    function withEvidence(extra: Record<string, unknown>) {
      const candidate = structuredClone(report);
      candidate.domainAnalysis.push(materialBlock());
      Object.assign(candidate.domainAnalysis[0]!.supportingEvidence[0]!, extra);
      return candidate;
    }

    it("accepts a canonical attributionId on an evidence reference", () => {
      expect(validateInterpretationReportV2(withEvidence({ attributionId: "bazi.attribution.a.v1" })))
        .toEqual({ valid: true, errors: [] });
    });

    it("still accepts evidence without attributionId (backward compatible)", () => {
      expect(validateInterpretationReportV2(withEvidence({}))).toEqual({ valid: true, errors: [] });
    });

    it.each(["not an id", "", 7])("rejects a non-canonical attributionId %j", (value) => {
      expect(validateInterpretationReportV2(withEvidence({ attributionId: value })).valid).toBe(false);
    });

    it("still rejects unknown evidence keys", () => {
      expect(validateInterpretationReportV2(withEvidence({ attributionKey: "x" })).valid).toBe(false);
    });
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

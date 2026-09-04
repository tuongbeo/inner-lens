import { describe, expect, it } from "vitest";

import {
  buildCrossMethodEvidenceView,
  type CrossMethodSourceV1,
} from "../../src/interpretation/runtime/cross-method-report.js";
import { loadReleaseBundle, type InnerLensReleaseBundleV1 } from "../../src/release/release-bundle.js";
import type { InterpretationReportV2, MaterialBlockV2 } from "../../src/reports/v2-types.js";

const currentReleaseBundle = loadReleaseBundle();

function block(overrides: Partial<MaterialBlockV2> & Pick<MaterialBlockV2, "claimId" | "domain" | "centralFinding">): MaterialBlockV2 {
  return {
    claimRuleId: "bazi.claim.fixture-claim.v1" as MaterialBlockV2["claimRuleId"],
    supportingEvidence: [],
    counterEvidence: [],
    mechanism: "Fixture mechanism text bounded to the cited evidence only.",
    favorableExpression: "Fixture favorable expression, conditional only.",
    adverseExpression: "Fixture adverse expression, conditional only.",
    activationConditions: [],
    observableSignals: [],
    supportLevel: "moderate-support",
    limitations: [],
    ...overrides,
  };
}

function report(overrides: Partial<InterpretationReportV2> & Pick<InterpretationReportV2, "system">): InterpretationReportV2 {
  const system = overrides.system;
  return {
    schemaVersion: "inner-lens.interpretation-report.v2",
    calculationDigest: `sha256:fixture-${system}`,
    calculationSchemaVersion: `omds.${system}-fixture.v1`,
    schoolProfileIds: [`${system}.school.fixture.v1`] as InterpretationReportV2["schoolProfileIds"],
    inputConfidence: "B",
    readingContract: {
      requestType: "natal",
      domains: ["career"],
      targetPeriod: null,
      language: "en",
      schoolProfileId: `${system}.school.fixture.v1` as InterpretationReportV2["readingContract"]["schoolProfileId"],
    },
    structuralDiagnosis: [],
    domainAnalysis: [],
    timeline: [],
    scenarios: [],
    recommendations: [],
    limitations: [`Fixture limitation for ${system}.`],
    ...overrides,
  };
}

/**
 * Three validated reports under the exact current release bundle: Liuyao and Bazi share one
 * central finding under "career" (overlap), Bazi and Ziwei report different central findings under
 * "wellbeing" (divergence), and Ziwei's third "family" block has no other system's contribution
 * (neither overlap nor divergence -- simply left out of both).
 */
function validatedThreeSystemReports(): CrossMethodSourceV1[] {
  const sharedFinding = "The evidence points to increased structural support within the requested window.";

  const liuyao = report({
    system: "liuyao",
    readingContract: {
      requestType: "question",
      domains: ["career"],
      targetPeriod: null,
      language: "en",
      schoolProfileId: "liuyao.school.jingfang-zengshan.v1" as InterpretationReportV2["readingContract"]["schoolProfileId"],
    },
    structuralDiagnosis: [
      block({ claimId: "liuyao-career-1", domain: "career", centralFinding: sharedFinding }),
    ],
  });

  const bazi = report({
    system: "bazi",
    readingContract: {
      requestType: "natal",
      domains: ["career", "wellbeing"],
      targetPeriod: null,
      language: "en",
      schoolProfileId: "bazi.school.ziping-structure.v1" as InterpretationReportV2["readingContract"]["schoolProfileId"],
    },
    structuralDiagnosis: [
      block({ claimId: "bazi-career-1", domain: "career", centralFinding: sharedFinding }),
      block({ claimId: "bazi-wellbeing-1", domain: "wellbeing", centralFinding: "The chart shows elevated resource support this year." }),
    ],
  });

  const ziwei = report({
    system: "ziwei",
    readingContract: {
      requestType: "natal",
      domains: ["wellbeing", "family"],
      targetPeriod: null,
      language: "en",
      schoolProfileId: "ziwei.school.zhongzhou.v1" as InterpretationReportV2["readingContract"]["schoolProfileId"],
    },
    structuralDiagnosis: [
      block({ claimId: "ziwei-wellbeing-1", domain: "wellbeing", centralFinding: "The palace network suggests resource strain this year." }),
      block({ claimId: "ziwei-family-1", domain: "family", centralFinding: "The family palace shows a distinct co-located pairing." }),
    ],
  });

  return [liuyao, bazi, ziwei].map((sourceReport) => ({
    report: sourceReport,
    releaseBundle: structuredClone(currentReleaseBundle),
  }));
}

function staleReleaseBundle(): InnerLensReleaseBundleV1 {
  return { ...structuredClone(currentReleaseBundle), releaseVersion: "0.0.0-stale" };
}

function mixedBundleReports(): CrossMethodSourceV1[] {
  const [liuyao, bazi] = validatedThreeSystemReports();
  return [liuyao!, { ...bazi!, releaseBundle: staleReleaseBundle() }];
}

describe("buildCrossMethodEvidenceView", () => {
  it("accepts only reports validated under the same release bundle", () => {
    expect(() => buildCrossMethodEvidenceView({ sources: mixedBundleReports() })).toThrow(/release bundle/i);
  });

  it("labels overlap and divergence without converting them into proof", () => {
    const view = buildCrossMethodEvidenceView({ sources: validatedThreeSystemReports() });
    expect(view.sections.map(({ kind }) => kind)).toEqual(expect.arrayContaining(["overlap", "divergence", "limitation"]));
    expect(JSON.stringify(view)).not.toMatch(/therefore.*will|chắc chắn|định mệnh/i);
  });

  it("requires two or three source reports", () => {
    const [liuyao] = validatedThreeSystemReports();
    expect(() => buildCrossMethodEvidenceView({ sources: [liuyao!] })).toThrow(/two or three/i);
  });

  it("requires a distinct system per source", () => {
    const [liuyao, bazi] = validatedThreeSystemReports();
    const duplicate = { ...liuyao!, report: { ...liuyao!.report, system: "bazi" as const } };
    expect(() => buildCrossMethodEvidenceView({ sources: [duplicate, bazi!] })).toThrow(/distinct system/i);
  });

  it("rejects a cross-method report resubmitted as a source", () => {
    const [liuyao, bazi] = validatedThreeSystemReports();
    const recursive = { ...liuyao!, report: { ...liuyao!.report, system: "cross-method" as InterpretationReportV2["system"] } };
    expect(() => buildCrossMethodEvidenceView({ sources: [recursive, bazi!] })).toThrow();
  });

  it("groups the overlap claim under the shared domain with both contributing systems", () => {
    const view = buildCrossMethodEvidenceView({ sources: validatedThreeSystemReports() });
    const overlap = view.sections.find((section) => section.kind === "overlap");
    expect(overlap?.domain).toBe("career");
    expect(overlap?.systems.slice().sort()).toEqual(["bazi", "liuyao"]);
    expect(overlap?.claims).toHaveLength(2);
  });

  it("groups the divergence claims under the shared domain, preserving both findings verbatim", () => {
    const view = buildCrossMethodEvidenceView({ sources: validatedThreeSystemReports() });
    const divergence = view.sections.find((section) => section.kind === "divergence");
    expect(divergence?.domain).toBe("wellbeing");
    expect(divergence?.systems.slice().sort()).toEqual(["bazi", "ziwei"]);
    const findings = divergence?.claims.map((claim) => claim.centralFinding).sort();
    expect(findings).toEqual([
      "The chart shows elevated resource support this year.",
      "The palace network suggests resource strain this year.",
    ]);
  });

  it("never widens a single-system domain into an overlap or divergence section", () => {
    const view = buildCrossMethodEvidenceView({ sources: validatedThreeSystemReports() });
    expect(view.sections.some((section) => section.domain === "family")).toBe(false);
  });

  it("never raises a claim's own supportLevel because another system used similar words", () => {
    const view = buildCrossMethodEvidenceView({ sources: validatedThreeSystemReports() });
    const overlap = view.sections.find((section) => section.kind === "overlap")!;
    for (const claim of overlap.claims) expect(claim.supportLevel).toBe("moderate-support");
  });

  it("always carries a standing limitation section naming the shared-input dependency", () => {
    const view = buildCrossMethodEvidenceView({ sources: validatedThreeSystemReports() });
    const limitation = view.sections.find((section) => section.kind === "limitation");
    expect(limitation?.limitations.some((item) => item.startsWith("Shared-input dependency:"))).toBe(true);
  });

  it("pins the view to the shared release bundle's version and runtime manifest digest", () => {
    const view = buildCrossMethodEvidenceView({ sources: validatedThreeSystemReports() });
    expect(view.releaseVersion).toBe(currentReleaseBundle.releaseVersion);
    expect(view.runtimeManifestDigest).toBe(currentReleaseBundle.runtimeManifestDigest);
  });
});

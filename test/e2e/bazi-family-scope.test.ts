import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { COMMON_DOMAINS } from "../../src/interpretation/routing.js";
import type { CommonDomain } from "../../src/interpretation/domain-taxonomy.js";
import type { InterpretationContextV1 } from "../../src/interpretation/runtime/contracts.js";
import { validateRuntimeReport } from "../../src/interpretation/runtime/validate-runtime-report.js";
import {
  BAZI_NATAL_CASES,
  BAZI_SCHOOLS,
  type BaziSnapshotEntry,
  FAMILY_STRUCTURE_CARD,
  FAMILY_STRUCTURE_UNAVAILABLE_LINE,
  baziContextHash,
  baziSnapshotKey,
  normalizeBaziContext,
  prepareBaziNatal,
} from "../support/bazi-natal-snapshot.js";
import { buildRelationshipFixtures } from "../support/relationship-fixture.js";

/**
 * Wave 2c whole-branch review, Important I1. The unavailable bazi.method.family-structure.v1 card sits in
 * the ziping default plan; without a domain scope it was planned in every Bazi reading and added a
 * required "Method ... is unavailable." scaffold line to career, relationship and every other reading.
 * It is now scoped to commonDomain family_social only (src/interpretation/runtime/attribution-scope.ts),
 * mirroring the wave 2a Ziwei card.
 */
const root = join(import.meta.dirname, "..", "..");
const ZIPING = "bazi.school.ziping-structure.v1";

function planIds(context: InterpretationContextV1): string[] {
  return context.methodPlan.map(({ methodCardId }) => methodCardId);
}

/** Domain string per common domain; family_social and property_mobility have no Bazi method domain. */
const BAZI_DOMAIN: Record<CommonDomain, string> = {
  self_operating_style: "character",
  career_authority: "career",
  wealth_resources: "wealth",
  relationship_partnership: "relationship",
  health_vitality: "wellbeing",
  family_social: "career",
  property_mobility: "career",
  specific_decision_event: "career",
  inner_life_leisure: "career",
};

describe("wave 2c: the unavailable Bazi family card is planned only for family_social", () => {
  for (const commonDomain of [...COMMON_DOMAINS, undefined]) {
    it(`${String(commonDomain)}: ${commonDomain === "family_social" ? "planned unavailable with its limitation" : "not planned, no limitation"}`, async () => {
      const context = await prepareBaziNatal("M", "vi", ZIPING, commonDomain, commonDomain === undefined ? "career" : BAZI_DOMAIN[commonDomain]);
      const entry = context.methodPlan.find(({ methodCardId }) => methodCardId === FAMILY_STRUCTURE_CARD);
      if (commonDomain === "family_social") {
        expect(entry?.status).toBe("unavailable");
        expect(context.reportScaffold.limitations).toContain(FAMILY_STRUCTURE_UNAVAILABLE_LINE);
      } else {
        expect(planIds(context)).not.toContain(FAMILY_STRUCTURE_CARD);
        expect(context.reportScaffold.limitations).not.toContain(FAMILY_STRUCTURE_UNAVAILABLE_LINE);
        expect(context.reportScaffold.limitations.join("\n")).not.toContain(FAMILY_STRUCTURE_CARD);
      }
    });
  }

  it.each([
    ["family_social", "METHOD_CARD_UNAVAILABLE"],
    ["career_authority", "METHOD_SCHOOL_MISMATCH"],
  ] as const)("the real validator rejects a block citing the card under %s with %s", async (commonDomain, code) => {
    const fixtures = await buildRelationshipFixtures();
    const readingContract = {
      requestType: "natal" as const,
      domains: [BAZI_DOMAIN[commonDomain]],
      targetPeriod: null,
      language: "vi" as const,
      schoolProfileId: ZIPING,
      route: "structure" as const,
      commonDomain,
    };
    const context = await prepareBaziNatal("M", "vi", ZIPING, commonDomain, BAZI_DOMAIN[commonDomain]);
    const evidence = context.evidenceIndex.find(({ factPath }) => factPath === "pillars[1].stemId")!;
    expect(evidence).toBeDefined();
    const report = structuredClone(context.reportScaffold) as Record<string, unknown>;
    report.domainAnalysis = [{
      claimId: "family-1",
      claimRuleId: "bazi.claim.family-structure.v1",
      domain: BAZI_DOMAIN[commonDomain],
      centralFinding: "Chỉ liệt kê canonical fact của trụ tháng.",
      supportingEvidence: [{
        evidenceId: evidence.evidenceId,
        factPath: evidence.factPath,
        canonicalIds: [...evidence.canonicalIds],
        methodCardId: FAMILY_STRUCTURE_CARD,
        claimRuleId: "bazi.claim.family-structure.v1",
        temporalLayer: evidence.temporalLayer,
        provenanceRef: evidence.provenanceRef,
      }],
      counterEvidence: [],
      mechanism: "Chỉ liệt kê canonical fact.",
      favorableExpression: "Không có phát biểu.",
      adverseExpression: "Không có phát biểu.",
      activationConditions: ["Canonical fact có trong lá số."],
      observableSignals: ["Canonical fact có thể đối chiếu."],
      supportLevel: "exploratory",
      limitations: ["Không có quan sát nào được nêu."],
    }];
    const result = await validateRuntimeReport({
      canonicalResult: fixtures.male.bazi,
      readingContract,
      preparedContextDigest: context.preparedContextDigest,
      report,
      attempt: 1,
    } as Parameters<typeof validateRuntimeReport>[0]);
    expect(result.valid).toBe(false);
    expect(result.errors.map(({ code }) => code)).toContain(code);
  });
});

describe("wave 2c: Bazi natal readings prepare exactly as at the merge-base 4909a9c (R3)", () => {
  const baseline = JSON.parse(readFileSync(join(root, "test/fixtures/bazi-natal-prepare-baseline.json"), "utf8")) as {
    commit: string;
    entries: BaziSnapshotEntry[];
  };

  it("the baseline was written at 4909a9c for every case", () => {
    expect(baseline.commit).toBe("4909a9c");
    expect(baseline.entries).toHaveLength(2 * 2 * BAZI_SCHOOLS.length * BAZI_NATAL_CASES.length);
  });

  for (const gender of ["M", "F"] as const) {
    for (const language of ["vi", "en"] as const) {
      for (const school of BAZI_SCHOOLS) {
        it.each(BAZI_NATAL_CASES)(`${gender}/${language}/${school} $commonDomain`, async ({ commonDomain, domain }) => {
          const context = await prepareBaziNatal(gender, language, school, commonDomain, domain);
          const entry = baseline.entries.find(({ key }) => key === baziSnapshotKey(gender, language, school, commonDomain))!;
          const normalized = normalizeBaziContext(context, commonDomain) as unknown as InterpretationContextV1;
          expect(normalized.methodPlan.map(({ methodCardId, status }) => `${methodCardId}:${status}`)).toEqual(entry.methodPlan);
          expect(normalized.reportScaffold.limitations).toEqual(entry.limitations);
          expect(baziContextHash(context, commonDomain)).toBe(entry.sha256);
          // Outside family_social nothing was excluded, so the card must be wholly absent.
          if (commonDomain !== "family_social") expect(planIds(context)).not.toContain(FAMILY_STRUCTURE_CARD);
        });
      }
    }
  }
});

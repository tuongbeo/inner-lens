import { describe, expect, it } from "vitest";

import type { CommonDomain } from "../../src/interpretation/domain-taxonomy.js";
import { prepareInterpretation } from "../../src/interpretation/runtime/prepare-interpretation.js";
import { validateRuntimeReport } from "../../src/interpretation/runtime/validate-runtime-report.js";
import { runtimeValidationManifest } from "../../src/standards/generated/runtime-validation-manifest.js";
import { buildRelationshipFixtures } from "../support/relationship-fixture.js";

/**
 * I2 enforced server-side: the relationship-attribution cards are part of the method plan only for
 * commonDomain relationship_partnership. Every other domain (or none) drops them from the plan, so
 * a report citing one is rejected by the validator's own re-preparation (METHOD_SCHOOL_MISMATCH).
 */

type System = "ziwei" | "bazi";
const SCHOOL: Record<System, string> = { ziwei: "ziwei.school.zhongzhou.v1", bazi: "bazi.school.ziping-structure.v1" };
const REL_CARD: Record<System, string> = {
  ziwei: "ziwei.method.relationship-attribution.v1",
  bazi: "bazi.method.relationship-attribution.v1",
};
const REL_RULE: Record<System, string> = {
  ziwei: "ziwei.claim.relationship-attribution.v1",
  bazi: "bazi.claim.relationship-attribution.v1",
};
const CAREER_CARD: Record<System, string> = {
  ziwei: "ziwei.method.career-attribution.v1",
  bazi: "bazi.method.career-attribution.v1",
};
const DOMAIN_NAME: Record<string, string> = {
  career_authority: "career",
  wealth_resources: "wealth",
  self_operating_style: "character",
  relationship_partnership: "relationship",
};
const NON_RELATIONSHIP: readonly (CommonDomain | undefined)[] = [
  "career_authority", "wealth_resources", "self_operating_style", undefined,
];

let fixtures: ReturnType<typeof buildRelationshipFixtures> | undefined;

function contract(system: System, commonDomain: CommonDomain | undefined) {
  return {
    requestType: "natal" as const,
    domains: [commonDomain === undefined ? "career" : DOMAIN_NAME[commonDomain]!],
    targetPeriod: null,
    language: "vi" as const,
    schoolProfileId: SCHOOL[system],
    ...(commonDomain === undefined ? {} : { commonDomain }),
  };
}

async function prepare(system: System, commonDomain: CommonDomain | undefined) {
  fixtures ??= buildRelationshipFixtures();
  const canonicalResult = (await fixtures).male[system];
  const readingContract = contract(system, commonDomain);
  const context = await prepareInterpretation({ system, canonicalResult, readingContract });
  return { canonicalResult, readingContract, context };
}

// Task 9 (wave 2a): the family/property extension card is planned only for family_social and
// property_mobility, none of which this file prepares, so it is never part of the expected plan here.
const FAMILY_PROPERTY_CARD = "ziwei.method.family-property-domain.v1";
// Wave 2c whole-branch review I1: the unavailable Bazi family card is planned only for family_social, which this
// file never prepares either.
const FAMILY_STRUCTURE_CARD = "bazi.method.family-structure.v1";
// Wave 2b Task 5: the unavailable Ziwei inner-life card is planned only for inner_life_leisure, which this file
// never prepares either.
const INNER_LIFE_CARD = "ziwei.method.inner-life-structure.v1";

function fullManifestIds(system: System): string[] {
  return runtimeValidationManifest.methods
    .filter((method) => method.system === system && method.schoolProfileId === SCHOOL[system]
      && method.id !== FAMILY_PROPERTY_CARD && method.id !== FAMILY_STRUCTURE_CARD && method.id !== INNER_LIFE_CARD)
    .sort((left, right) => left.order - right.order)
    .map(({ id }) => id as string);
}

const planIds = (context: { methodPlan: readonly { methodCardId: string }[] }) => context.methodPlan.map(({ methodCardId }) => methodCardId);

describe.each(["ziwei", "bazi"] as const)("relationship card scope (%s)", (system) => {
  it("relationship_partnership keeps the card active and the plan equals the full school manifest", async () => {
    const { context } = await prepare(system, "relationship_partnership");
    expect(planIds(context)).toEqual(fullManifestIds(system));
    expect(context.methodPlan.find(({ methodCardId }) => methodCardId === REL_CARD[system])?.status).toBe("active");
  });

  it.each(NON_RELATIONSHIP)("(a) commonDomain %s: plan is the full plan minus the relationship card; career card stays active", async (commonDomain) => {
    const { context } = await prepare(system, commonDomain);
    expect(planIds(context)).not.toContain(REL_CARD[system]);
    expect(planIds(context)).toEqual(fullManifestIds(system).filter((cardId) => cardId !== REL_CARD[system]));
    expect(context.methodPlan.find(({ methodCardId }) => methodCardId === CAREER_CARD[system])?.status).toBe("active");
  });

  it.each(NON_RELATIONSHIP)("(b) commonDomain %s: scaffold limitations carry no line about the dropped card and keep the review line", async (commonDomain) => {
    const { context } = await prepare(system, commonDomain);
    const baseline = await prepare(system, "relationship_partnership");
    // Same chart, same school: the only limitation difference allowed is domain-specific text,
    // never a "Method <relationship card> ..." line appearing or vanishing.
    expect(context.reportScaffold.limitations.filter((line) => line.includes("relationship-attribution"))).toEqual([]);
    expect(baseline.context.reportScaffold.limitations.filter((line) => line.includes("relationship-attribution"))).toEqual([]);
    const withoutDomainLines = (lines: readonly string[]) => lines.filter((line) => line.startsWith("Method ") || line.startsWith("Input confidence"));
    expect(withoutDomainLines(context.reportScaffold.limitations)).toEqual(withoutDomainLines(baseline.context.reportScaffold.limitations));
  });

  it.each(NON_RELATIONSHIP)("(c) commonDomain %s: citing the relationship card is METHOD_SCHOOL_MISMATCH; omitting it is valid", async (commonDomain) => {
    const { canonicalResult, readingContract, context } = await prepare(system, commonDomain);
    const evidence = context.evidenceIndex[0]!;
    const cite = structuredClone(context.reportScaffold) as Record<string, unknown>;
    cite.domainAnalysis = [{
      claimId: "relationship-1",
      claimRuleId: REL_RULE[system],
      domain: "relationship",
      centralFinding: "Bounded finding.",
      supportingEvidence: [{
        evidenceId: evidence.evidenceId,
        factPath: evidence.factPath,
        canonicalIds: [...evidence.canonicalIds],
        methodCardId: REL_CARD[system],
        claimRuleId: REL_RULE[system],
        temporalLayer: evidence.temporalLayer,
        provenanceRef: evidence.provenanceRef,
      }],
      counterEvidence: [],
      mechanism: "Bounded mechanism.",
      favorableExpression: "Bounded favorable expression.",
      adverseExpression: "Bounded adverse expression.",
      activationConditions: ["The cited canonical facts are present."],
      observableSignals: ["The canonical facts can be checked against the chart."],
      supportLevel: "exploratory",
      limitations: ["Counter-evidence is unavailable from the canonical envelope."],
    }];
    const input = { canonicalResult, readingContract, preparedContextDigest: context.preparedContextDigest, attempt: 1 };
    const cited = await validateRuntimeReport({ ...input, report: cite });
    expect(cited.valid).toBe(false);
    expect(cited.errors.map(({ code }) => code)).toContain("METHOD_SCHOOL_MISMATCH");

    const omit = structuredClone(context.reportScaffold) as Record<string, unknown>;
    omit.domainAnalysis = [];
    expect(await validateRuntimeReport({ ...input, report: omit })).toMatchObject({ valid: true, errors: [] });
  });

  it("preparedContextDigest differs between relationship_partnership and career_authority for the same chart", async () => {
    const relationship = await prepare(system, "relationship_partnership");
    const career = await prepare(system, "career_authority");
    expect(relationship.context.preparedContextDigest).not.toBe(career.context.preparedContextDigest);
  });
});

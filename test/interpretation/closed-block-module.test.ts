import { describe, expect, it } from "vitest";

import { validateRuntimeReportForTest } from "../../src/interpretation/runtime/validate-runtime-report.js";
import { runtimeValidationManifest } from "../../src/standards/generated/runtime-validation-manifest.js";
import { CLOSED_BLOCK_NOT_APPLICABLE } from "../../src/presentation/closed-block-text.js";
import {
  CLOSED_BLOCK_CARD_ID,
  CLOSED_BLOCK_DOMAIN,
  CLOSED_BLOCK_RULE_ID,
  CLOSED_BLOCK_TEXT as SRC_TEXT,
  closedBlockExpectedFields,
} from "../../src/interpretation/runtime/closed-block.js";
import {
  CLOSED_BLOCK_FIXED,
  CLOSED_BLOCK_TEXT,
  INNER_LIFE_CARD_ID,
  INNER_LIFE_DOMAIN,
  INNER_LIFE_RULE_ID,
  type ClosedLanguage,
} from "../support/closed-block-2b.js";
import { closedBlock, codesOf, palaceIdEvidence, planIds, prepareZiwei, reportWith, validate, validateReal } from "../support/inner-life-helpers.js";

/** The src constants must equal the literal specification of test/support/closed-block-2b.ts (which imports nothing from src/). */
describe("src closed-block constants equal the literal specification", () => {
  it("ids and domain", () => {
    expect(CLOSED_BLOCK_CARD_ID).toBe(INNER_LIFE_CARD_ID);
    expect(CLOSED_BLOCK_RULE_ID).toBe(INNER_LIFE_RULE_ID);
    expect(CLOSED_BLOCK_DOMAIN).toBe(INNER_LIFE_DOMAIN);
  });

  it.each(["vi", "en"] as const)("%s: T, N and L", (language: ClosedLanguage) => {
    const spec = CLOSED_BLOCK_TEXT[language];
    expect(SRC_TEXT[language].centralFinding).toBe(spec.centralFinding);
    expect(SRC_TEXT[language].mechanism).toBe(spec.mechanism);
    expect(CLOSED_BLOCK_NOT_APPLICABLE[language]).toBe(spec.notApplicable);
    expect(closedBlockExpectedFields(language)).toEqual({
      domain: CLOSED_BLOCK_FIXED.domain,
      centralFinding: spec.centralFinding,
      mechanism: spec.mechanism,
      favorableExpression: spec.notApplicable,
      adverseExpression: spec.notApplicable,
      supportLevel: CLOSED_BLOCK_FIXED.supportLevel,
      activationConditions: [],
      observableSignals: [],
      counterEvidence: [],
      limitations: [spec.limitation],
    });
  });
});

/**
 * Current production state (Task 5 registered the card): the real manifest and the real plan carry
 * ziwei.method.inner-life-structure.v1 as `unavailable` with no claim rule (activation is Task 7). When the card is
 * activated (Task 7) these tests change: (1) the real plan entry becomes `active` and the scaffold loses the
 * "is unavailable" line, (2) the validateReal test below no longer rejects the exact block with METHOD_CARD_UNAVAILABLE
 * (it then passes), (3) the empty-evidence test via validateReal no longer reports EVIDENCE_MATERIAL_BLOCK_UNCITED (the
 * vô chính diệu exception applies), and (4) "fixture manifest with the card unavailable ..." in the vô chính diệu
 * describe passes the real runtimeValidationManifest (it then contains the card active, so the exception applies
 * there too); build that one from a manifest with the card set back to unavailable instead. The fixture in
 * test/support/inner-life-helpers.ts upgrades the real plan entry and manifest entry to active (it never skips them).
 */
describe("on the real artifacts the 2b card is planned but unavailable", () => {
  it("the methodPlan of a real inner_life_leisure preparation carries the 2b card as unavailable, with the scaffold limitation", async () => {
    const value = await prepareZiwei({ chart: "male" });
    expect(planIds(value.realContext)).toContain(INNER_LIFE_CARD_ID);
    expect(value.realContext.methodPlan.find(({ methodCardId }) => methodCardId === INNER_LIFE_CARD_ID)?.status).toBe("unavailable");
    expect(value.realContext.reportScaffold.limitations).toContain(`Method ${INNER_LIFE_CARD_ID} is unavailable.`);
    const real = runtimeValidationManifest.methods.find(({ id }) => id === INNER_LIFE_CARD_ID);
    expect(real).toMatchObject({ state: "unavailable", claimRuleIds: [], requiresCountercheck: false });
  });

  it("the exact closed block citing the unavailable card is rejected by the real validator with METHOD_CARD_UNAVAILABLE", async () => {
    const value = await prepareZiwei({ chart: "male" });
    const result = await validateReal(value, reportWith(value, [closedBlock(value)]));
    expect(result.valid).toBe(false);
    expect(codesOf(result)).toContain("METHOD_CARD_UNAVAILABLE");
  });

  it("the exact closed block with empty evidence is still EVIDENCE_MATERIAL_BLOCK_UNCITED (the exception needs the active card)", async () => {
    const value = await prepareZiwei({ chart: "acentricMale" });
    const result = await validateReal(value, reportWith(value, [closedBlock(value)]));
    expect(result.valid).toBe(false);
    expect(codesOf(result)).toContain("EVIDENCE_MATERIAL_BLOCK_UNCITED");
  });
});

describe("an inner_life_leisure reading admits no block but the closed block", () => {
  it("a domain-analysis block of the requested domain life (no closed block at all) is REPORT_CLOSED_BLOCK_MISMATCH", async () => {
    const value = await prepareZiwei({ chart: "male", domains: [INNER_LIFE_DOMAIN, "life"] });
    const lifeBlock = closedBlock(value, {
      claimId: "life-1",
      claimRuleId: "ziwei.claim.domain-analysis.v1",
      domain: "life",
      supportingEvidence: [palaceIdEvidence(value, "ziwei.palace.life", "ziwei.method.domain-analysis.v1", "ziwei.claim.domain-analysis.v1")],
    });
    const result = await validate(value, reportWith(value, [lifeBlock]));
    expect(codesOf(result)).toContain("REPORT_CLOSED_BLOCK_MISMATCH");
  });

  it("the same block in a self_operating_style reading is not touched by the closed-block rule", async () => {
    const value = await prepareZiwei({ chart: "male", commonDomain: "self_operating_style", domains: ["life"] });
    const lifeBlock = closedBlock(value, {
      claimId: "life-1",
      claimRuleId: "ziwei.claim.domain-analysis.v1",
      domain: "life",
      supportingEvidence: [palaceIdEvidence(value, "ziwei.palace.life", "ziwei.method.domain-analysis.v1", "ziwei.claim.domain-analysis.v1")],
    });
    const result = await validate(value, reportWith(value, [lifeBlock]));
    expect(codesOf(result)).not.toContain("REPORT_CLOSED_BLOCK_MISMATCH");
  });
});

describe("the vô chính diệu exception is gated on the card being active in the manifest", () => {
  // A HYBRID on purpose (not a production state): the plan says active, the manifest says unavailable, so only the manifest
  // gate of the exception is isolated. The real production state is pinned in "on the real artifacts" above and in
  // inner-life-dormant.test.ts.
  it("gate isolation (plan active, manifest unavailable): the exact closed block with empty evidence is EVIDENCE_MATERIAL_BLOCK_UNCITED", async () => {
    const value = await prepareZiwei({ chart: "acentricMale" });
    const result = await validateRuntimeReportForTest({
      canonicalResult: value.canonicalResult as never,
      readingContract: value.readingContract as never,
      preparedContextDigest: value.context.preparedContextDigest,
      report: reportWith(value, [closedBlock(value)]),
      attempt: 1,
    }, { runtimeManifest: runtimeValidationManifest, prepareInterpretation: async () => value.context });
    expect(codesOf(result)).toContain("EVIDENCE_MATERIAL_BLOCK_UNCITED");
  });

  it.each(["centralFinding", "mechanism"] as const)("a free-text %s with empty evidence never gets the exception", async (field) => {
    const value = await prepareZiwei({ chart: "acentricMale" });
    const result = await validate(value, reportWith(value, [closedBlock(value, { [field]: "Free text." })]));
    expect(codesOf(result)).toEqual(expect.arrayContaining(["EVIDENCE_MATERIAL_BLOCK_UNCITED", "REPORT_CLOSED_BLOCK_MISMATCH"]));
  });
});

describe("S4 message is general", () => {
  it("a domain-analysis block with domain inner_life_leisure names inner_life_leisure in REPORT_DOMAIN_METHOD_CARD_MISMATCH", async () => {
    const value = await prepareZiwei({ chart: "male" });
    const block = closedBlock(value, {
      claimRuleId: "ziwei.claim.domain-analysis.v1",
      supportingEvidence: [palaceIdEvidence(value, "ziwei.palace.fortune", "ziwei.method.domain-analysis.v1", "ziwei.claim.domain-analysis.v1")],
    });
    const result = await validate(value, reportWith(value, [block]));
    const hit = result.errors.find(({ code }) => code === "REPORT_DOMAIN_METHOD_CARD_MISMATCH");
    expect(hit?.message).toContain("inner_life_leisure");
  });
});

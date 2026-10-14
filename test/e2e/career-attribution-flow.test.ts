import { describe, expect, it } from "vitest";

import { prepareInterpretation } from "../../src/interpretation/runtime/prepare-interpretation.js";
import { ATTRIBUTION_REVIEW_LIMITATION } from "../../src/interpretation/runtime/report-scaffold.js";
import type { InterpretationContextV1 } from "../../src/interpretation/runtime/contracts.js";
import {
  validateRuntimeReport,
  validateRuntimeReportForTest,
} from "../../src/interpretation/runtime/validate-runtime-report.js";
import type { CanonicalId } from "../../src/standards/canonical-id.js";
import type { AttributionCatalogData } from "../../src/standards/generated/attribution-catalog.js";
import { runtimeValidationManifest } from "../../src/standards/generated/runtime-validation-manifest.js";
import type { AttributionRecord } from "../../src/standards/types.js";
import { validateInterpretationReportToolForTest } from "../../src/tools/validate-interpretation-report.js";
import { BaziCalculator } from "../../src/calculators/bazi-calculator.js";
import type { BaziProfile } from "../../src/calculators/bazi/types.js";
import { buildCareerFixtures } from "../support/career-fixture.js";

/**
 * Career attribution end to end (spec section 8). The first describe block is the only place that
 * reads the SHIPPED catalog: it proves that, today, only `single-source` records ship and none can be
 * cited as an attribution. Every `agree`
 * scenario injects its own test-only records and catalog, so it never depends on catalog edits.
 */

const id = (value: string) => value as CanonicalId;

const baziContract = {
  requestType: "natal" as const,
  domains: ["career"],
  targetPeriod: null,
  language: "vi" as const,
  schoolProfileId: "bazi.school.ziping-structure.v1" as const,
};
const baziCard = "bazi.method.career-attribution.v1";
const baziRule = "bazi.claim.career-attribution.v1";

const ziweiContract = {
  requestType: "natal" as const,
  domains: ["career"],
  targetPeriod: null,
  language: "en" as const,
  schoolProfileId: "ziwei.school.zhongzhou.v1" as const,
};
const ziweiCard = "ziwei.method.domain-analysis.v1";
const ziweiRule = "ziwei.claim.domain-analysis.v1";

function evidenceFor(context: InterpretationContextV1, factPath: string, owner: { methodCardId: string; claimRuleId: string }, attributionId?: string) {
  const source = context.evidenceIndex.find((entry) => entry.factPath === factPath)!;
  return {
    evidenceId: source.evidenceId,
    factPath: source.factPath,
    canonicalIds: [...source.canonicalIds],
    ...owner,
    temporalLayer: source.temporalLayer,
    provenanceRef: source.provenanceRef,
    ...(attributionId === undefined ? {} : { attributionId }),
  };
}

function block(
  claimRuleId: string,
  evidence: ReturnType<typeof evidenceFor>[],
  text: { centralFinding: string; mechanism: string },
  supportLevel: "moderate-support" | "exploratory" = "moderate-support",
) {
  return {
    claimId: "career-1",
    claimRuleId,
    domain: "career",
    centralFinding: text.centralFinding,
    supportingEvidence: evidence,
    counterEvidence: [],
    mechanism: text.mechanism,
    favorableExpression: "Bounded favorable expression.",
    adverseExpression: "Bounded adverse expression.",
    activationConditions: ["The cited canonical facts are present."],
    observableSignals: ["The canonical facts can be checked against the chart."],
    supportLevel,
    limitations: ["Counter-evidence for this attribution is unavailable from the canonical envelope."],
  };
}

describe("career attribution flow against the shipped catalog", () => {
  // The shipped registry is empty (both single-source records went back to staging after the body-tier review), so
  // no attribution reaches the model and none can be cited; the AI-review limitation is still present last.
  // 1991-09-10 21:15 has Thiên Tài on the month stem, the exact case the former record matched.
  async function buildThienTaiChart() {
    return await new BaziCalculator().calculate({
      system: "bazi",
      birth: { birthDate: "1991-09-10", birthTime: "21:15", timezone: "Asia/Ho_Chi_Minh", gender: "M" },
    }) as unknown as BaziProfile;
  }

  it("carries no attribution match and still carries the review limitation last", async () => {
    const bazi = await buildThienTaiChart();
    const context = await prepareInterpretation({ system: "bazi", canonicalResult: bazi, readingContract: baziContract });
    expect(context.attributionMatches).toEqual([]);
    expect(context.reportScaffold.limitations.at(-1)).toBe(ATTRIBUTION_REVIEW_LIMITATION.vi);
  });

  it("rejects citing a record that left the catalog, even with label, scope and exploratory support", async () => {
    const bazi = await buildThienTaiChart();
    const context = await prepareInterpretation({ system: "bazi", canonicalResult: bazi, readingContract: baziContract });
    const owner = { methodCardId: baziCard, claimRuleId: baziRule };
    const report = structuredClone(context.reportScaffold) as Record<string, unknown>;
    report.domainAnalysis = [block(
      baziRule,
      [evidenceFor(context, "pillars[1].tenGodIds[0]", owner, "bazi.attribution.career-indirect-wealth-stem")],
      { centralFinding: "Theo 《三命通會》 (chỉ một nguồn, trong phạm vi đã tra), Thiên Tài ở can tháng.", mechanism: "Bounded mechanism." },
      "exploratory",
    )];
    const result = await validateRuntimeReport({
      canonicalResult: bazi,
      readingContract: baziContract,
      preparedContextDigest: context.preparedContextDigest,
      report,
      attempt: 1,
    });
    expect(result.valid).toBe(false);
    expect(result.errors.map(({ code }) => code)).toContain("ATTRIBUTION_UNRESOLVED");
  });
});

describe("career attribution flow with injected agree records", () => {
  const agreeIds = ["ziwei.attribution.e2e-agree-one.v1", "ziwei.attribution.e2e-agree-two.v1"];
  const partialId = "ziwei.attribution.e2e-partial.v1";

  function record(attributionId: string, concordance: AttributionRecord["concordance"], sourceIds: string[]): AttributionRecord {
    return {
      id: id(attributionId),
      topic: "career",
      schoolProfileId: id(ziweiContract.schoolProfileId),
      methodCardId: id(ziweiCard),
      claimRuleId: id(ziweiRule),
      subject: { kind: "ziwei-palace-stars", palaceId: id("ziwei.palace.career"), starIds: [id("ziwei.star.tai-yang"), id("ziwei.star.tai-yin")] },
      attributionText: "Test-only attribution.",
      sources: sourceIds.map((sourceId) => ({ sourceId, locator: "test", quote: "test" })),
      concordance,
      counterChecks: [],
      reviews: [],
    };
  }

  const catalog: AttributionCatalogData = {
    version: 1,
    records: [
      record(agreeIds[0]!, "agree", ["e2e-source-alpha", "e2e-source-beta"]),
      record(agreeIds[1]!, "agree", ["e2e-source-beta", "e2e-source-alpha"]),
      record(partialId, "partial", ["e2e-source-alpha", "e2e-source-beta"]),
    ],
    sources: {
      "e2e-source-alpha": { title: "Alpha", citeAs: ["E2E Source Alpha"], lineageGroup: "e2e-lineage-alpha" },
      "e2e-source-beta": { title: "Beta", citeAs: ["E2E Source Beta"], lineageGroup: "e2e-lineage-beta" },
    },
  };
  const named = { centralFinding: "According to E2E Source Alpha, the sun and moon in the career palace are read together.", mechanism: "E2E Source Beta records the same pairing." };

  async function setup() {
    const { ziwei } = await buildCareerFixtures();
    const context = await prepareInterpretation({
      system: "ziwei",
      canonicalResult: ziwei,
      readingContract: ziweiContract,
      attributionRecords: catalog.records,
    });
    return { ziwei, context };
  }

  const owner = { methodCardId: ziweiCard, claimRuleId: ziweiRule };
  const paths = ["palaces[11].palaceId", "palaces[11].stars[0].starId", "palaces[11].stars[1].starId"];

  function evidence(context: InterpretationContextV1, attributionId: string) {
    return paths.map((path) => evidenceFor(context, path, owner, attributionId));
  }

  function validate(setupValue: Awaited<ReturnType<typeof setup>>, report: unknown) {
    return validateRuntimeReportForTest({
      canonicalResult: setupValue.ziwei,
      readingContract: ziweiContract,
      preparedContextDigest: setupValue.context.preparedContextDigest,
      report,
      attempt: 1,
    }, {
      runtimeManifest: runtimeValidationManifest,
      prepareInterpretation: async () => setupValue.context,
      attributionCatalog: catalog,
    });
  }

  function draft(setupValue: Awaited<ReturnType<typeof setup>>, evidenceItems: ReturnType<typeof evidenceFor>[], text = named) {
    const report = structuredClone(setupValue.context.reportScaffold) as Record<string, unknown>;
    report.domainAnalysis = [block(ziweiRule, evidenceItems, text)];
    return report;
  }

  it("prepares one agree match per injected agree record", async () => {
    const value = await setup();
    const agreeMatches = value.context.attributionMatches.filter(({ concordance }) => concordance === "agree");
    expect(agreeMatches.map(({ attributionId }) => attributionId).sort()).toEqual([...agreeIds].sort());
  });

  it.each(agreeIds)("accepts a fully valid draft for agree match %s and keeps attributionId end to end", async (attributionId) => {
    const value = await setup();
    const report = draft(value, evidence(value.context, attributionId));
    const result = await validate(value, report);
    expect(result).toMatchObject({ valid: true, errors: [] });
    expect(result.validatedReport!.domainAnalysis[0]!.supportingEvidence.map((item) => item.attributionId))
      .toEqual([attributionId, attributionId, attributionId]);

    const tool = await validateInterpretationReportToolForTest({
      canonicalResult: value.ziwei,
      readingContract: ziweiContract,
      preparedContextDigest: value.context.preparedContextDigest,
      report,
      attempt: 1,
    }, {
      validateRuntimeReport: (input) => validateRuntimeReportForTest(input, {
        runtimeManifest: runtimeValidationManifest,
        prepareInterpretation: async () => value.context,
        attributionCatalog: catalog,
      }),
      prepareInterpretation: async () => value.context,
    }) as { structuredContent?: any };
    expect(tool.structuredContent).toMatchObject({ valid: true, nextAction: "render-validated" });
    expect(tool.structuredContent.validatedReport.domainAnalysis[0].supportingEvidence
      .map((item: { attributionId?: string }) => item.attributionId)).toEqual([attributionId, attributionId, attributionId]);
  });

  it("rejects an invented attributionId with ATTRIBUTION_UNRESOLVED", async () => {
    const value = await setup();
    const result = await validate(value, draft(value, evidence(value.context, "ziwei.attribution.e2e-invented.v1")));
    expect(result.valid).toBe(false);
    expect(result.errors.map(({ code }) => code)).toContain("ATTRIBUTION_UNRESOLVED");
  });

  it("rejects a block naming none of the record's sources with ATTRIBUTION_SOURCE_NOT_NAMED", async () => {
    const value = await setup();
    const result = await validate(value, draft(value, evidence(value.context, agreeIds[0]!), {
      centralFinding: "The sun and moon sit in the career palace.",
      mechanism: "Bounded mechanism.",
    }));
    expect(result.errors.map(({ code }) => code)).toEqual(["ATTRIBUTION_SOURCE_NOT_NAMED", "ATTRIBUTION_SOURCE_NOT_NAMED", "ATTRIBUTION_SOURCE_NOT_NAMED"]);
  });

  it("rejects a cited partial record with ATTRIBUTION_NOT_AGREED", async () => {
    const value = await setup();
    const result = await validate(value, draft(value, evidence(value.context, partialId)));
    expect(result.errors.map(({ code }) => code)).toEqual(["ATTRIBUTION_NOT_AGREED", "ATTRIBUTION_NOT_AGREED", "ATTRIBUTION_NOT_AGREED"]);
  });

  it("rejects evidence outside the match with ATTRIBUTION_EVIDENCE_MISMATCH", async () => {
    const value = await setup();
    const items = evidence(value.context, agreeIds[0]!);
    items[2] = evidenceFor(value.context, "lifePalaceId", owner, agreeIds[0]);
    const result = await validate(value, draft(value, items));
    expect(result.errors.map(({ code }) => code)).toEqual(["ATTRIBUTION_EVIDENCE_MISMATCH"]);
  });
});

/**
 * Final-review finding C1: `bazi.method.career-attribution.v1` is flagged `attributionCatalog`, so
 * its claim rule is usable ONLY with an agreed catalog attribution. Records are injected test-only
 * data (never the shipped registry) bound to the real flagged card and its real claim rule.
 */
describe("career attribution flow on the flagged Bazi card", () => {
  const owner = { methodCardId: baziCard, claimRuleId: baziRule };
  const agreeId = "bazi.attribution.e2e-direct-officer-agree";
  const partialId = "bazi.attribution.e2e-direct-officer-partial";

  function record(attributionId: string, concordance: AttributionRecord["concordance"]): AttributionRecord {
    return {
      id: id(attributionId),
      topic: "career",
      schoolProfileId: id(baziContract.schoolProfileId),
      methodCardId: id(baziCard),
      claimRuleId: id(baziRule),
      subject: { kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.direct-officer"), pillar: "year", visibility: "stem" },
      attributionText: "Test-only attribution.",
      sources: ["e2e-bazi-alpha", "e2e-bazi-beta"].map((sourceId) => ({ sourceId, locator: "test", quote: "test" })),
      concordance,
      counterChecks: [],
      reviews: [],
    };
  }

  const catalog: AttributionCatalogData = {
    version: 1,
    records: [record(agreeId, "agree"), record(partialId, "partial")],
    sources: {
      "e2e-bazi-alpha": { title: "Alpha", citeAs: ["E2E Bazi Alpha"], lineageGroup: "e2e-bazi-lineage-alpha" },
      "e2e-bazi-beta": { title: "Beta", citeAs: ["E2E Bazi Beta"], lineageGroup: "e2e-bazi-lineage-beta" },
    },
  };
  const named = { centralFinding: "Theo E2E Bazi Alpha, Chính Quan lộ can năm thường được gán với một hướng nghề.", mechanism: "Bounded mechanism." };

  async function setup(records = catalog.records) {
    const { bazi } = await buildCareerFixtures();
    const context = await prepareInterpretation({
      system: "bazi",
      canonicalResult: bazi,
      readingContract: baziContract,
      attributionRecords: records,
    });
    return { bazi, context };
  }

  function validate(value: Awaited<ReturnType<typeof setup>>, report: unknown) {
    return validateRuntimeReportForTest({
      canonicalResult: value.bazi,
      readingContract: baziContract,
      preparedContextDigest: value.context.preparedContextDigest,
      report,
      attempt: 1,
    }, {
      runtimeManifest: runtimeValidationManifest,
      prepareInterpretation: async () => value.context,
      attributionCatalog: catalog,
    });
  }

  function draft(value: Awaited<ReturnType<typeof setup>>, attributionId?: string, text = named) {
    const report = structuredClone(value.context.reportScaffold) as Record<string, any>;
    report.domainAnalysis = [block(baziRule, [evidenceFor(value.context, "pillars[0].tenGodIds[0]", owner, attributionId)], text)];
    return report;
  }

  it("accepts an agreed attribution on the flagged card", async () => {
    const value = await setup();
    expect(await validate(value, draft(value, agreeId))).toMatchObject({ valid: true, errors: [] });
  });

  it("rejects the reviewer's probe: the same block without an attributionId (ATTRIBUTION_REQUIRED)", async () => {
    const value = await setup();
    const result = await validate(value, draft(value, undefined, {
      centralFinding: "Chính Quan lộ can năm thường được gán với con đường quan chức, quản lý.",
      mechanism: "Bounded mechanism.",
    }));
    expect(result.valid).toBe(false);
    expect(result.errors.map(({ code, path }) => `${code} ${path}`)).toEqual([
      "ATTRIBUTION_REQUIRED /report/domainAnalysis/0",
      "ATTRIBUTION_REQUIRED /report/domainAnalysis/0/supportingEvidence/0",
    ]);
  });

  it("rejects a flagged block whose only attribution is a partial record", async () => {
    const value = await setup();
    const result = await validate(value, draft(value, partialId));
    expect(result.errors.map(({ code, path }) => `${code} ${path}`)).toEqual([
      "ATTRIBUTION_REQUIRED /report/domainAnalysis/0",
      "ATTRIBUTION_NOT_AGREED /report/domainAnalysis/0/supportingEvidence/0",
    ]);
  });

  it("rejects a flagged block whose agreed attribution appears only on counter evidence", async () => {
    const value = await setup();
    const report = draft(value, agreeId);
    const flaggedBlock = report.domainAnalysis[0];
    flaggedBlock.counterEvidence = flaggedBlock.supportingEvidence;
    flaggedBlock.supportingEvidence = [evidenceFor(value.context, "pillars[1].tenGodIds[0]", owner)];
    const result = await validate(value, report);
    expect(result.errors.map(({ code, path }) => `${code} ${path}`)).toEqual(expect.arrayContaining([
      "ATTRIBUTION_REQUIRED /report/domainAnalysis/0",
      "ATTRIBUTION_REQUIRED /report/domainAnalysis/0/supportingEvidence/0",
    ]));
  });
});

/**
 * Task 4 (layers P1): the validate tool returns `attributionDisplays` built from the injected catalog
 * for every cited agree/single-source attributionId on the `render-validated` path, and omits the key
 * when nothing is cited.
 */
describe("career attribution displays on the validate tool result", () => {
  const owner = { methodCardId: baziCard, claimRuleId: baziRule };
  const singleId = "bazi.attribution.e2e-direct-officer-single";
  const detail = {
    searchScope: "E2E searched scope.",
    machineCondition: "E2E machine condition.",
    variants: [],
    limits: ["E2E limit."],
  } as unknown as NonNullable<AttributionRecord["attributionDetail"]>;
  const singleRecord: AttributionRecord = {
    id: id(singleId),
    topic: "career",
    schoolProfileId: id(baziContract.schoolProfileId),
    methodCardId: id(baziCard),
    claimRuleId: id(baziRule),
    subject: { kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.direct-officer"), pillar: "year", visibility: "stem" },
    attributionText: "Theo 《E2E Single》, test-only single-source attribution.",
    attributionDetail: detail,
    sources: [{ sourceId: "e2e-single-alpha", locator: "test", quote: "test" }],
    concordance: "single-source",
    counterChecks: [],
    reviews: [],
  } as AttributionRecord;
  const catalog: AttributionCatalogData = {
    version: 1,
    records: [singleRecord],
    sources: {
      "e2e-single-alpha": { title: "Alpha", citeAs: ["E2E Single"], lineageGroup: "e2e-single-lineage-alpha" },
    },
  };

  async function runTool(withAttribution: boolean) {
    const { bazi } = await buildCareerFixtures();
    const context = await prepareInterpretation({
      system: "bazi",
      canonicalResult: bazi,
      readingContract: baziContract,
      attributionRecords: catalog.records,
    });
    const report = structuredClone(context.reportScaffold) as Record<string, unknown>;
    report.domainAnalysis = withAttribution
      ? [block(
        baziRule,
        [evidenceFor(context, "pillars[0].tenGodIds[0]", owner, singleId)],
        { centralFinding: "Theo E2E Single (chỉ một nguồn, trong phạm vi đã tra), Chính Quan lộ can năm được gán với một hướng nghề.", mechanism: "Bounded mechanism." },
        "exploratory",
      )]
      : [];
    const dependencies = {
      runtimeManifest: runtimeValidationManifest,
      prepareInterpretation: async () => context,
      attributionCatalog: catalog,
    };
    const tool = await validateInterpretationReportToolForTest({
      canonicalResult: bazi,
      readingContract: baziContract,
      preparedContextDigest: context.preparedContextDigest,
      report,
      attempt: 1,
    }, {
      validateRuntimeReport: (input) => validateRuntimeReportForTest(input, dependencies),
      prepareInterpretation: async () => context,
      attributionCatalog: catalog,
    }) as { structuredContent?: any };
    return tool.structuredContent;
  }

  it("validate tool returns attributionDisplays for a cited single-source record", async () => {
    const result = await runTool(true);
    expect(result).toMatchObject({ valid: true, nextAction: "render-validated" });
    expect(result.attributionDisplays).toEqual([{
      attributionId: singleId,
      concordance: "single-source",
      short: "Theo 《E2E Single》, test-only single-source attribution.",
      detail,
      badges: ["Theo cổ thư", "Chưa có nguồn độc lập thứ hai", "Mức thăm dò, độ tin cậy thấp"],
    }]);
  });

  it("omits attributionDisplays when no attribution is cited", async () => {
    const result = await runTool(false);
    expect(result).toMatchObject({ valid: true, nextAction: "render-validated" });
    expect(Object.hasOwn(result, "attributionDisplays")).toBe(false);
  });
});

/**
 * Task 10 (layers P3): `ziwei.method.career-attribution.v1` is active and flagged `attributionCatalog`
 * with an EMPTY shipped Ziwei registry. Activating it adds the AI-review limitation to every Ziwei
 * report and makes `ATTRIBUTION_REQUIRED` apply to blocks of this card, exactly as for Bazi.
 */
describe("career attribution flow on the flagged Ziwei card (shipped empty catalog)", () => {
  const ziweiCareerCard = "ziwei.method.career-attribution.v1";
  const ziweiCareerRule = "ziwei.claim.career-attribution.v1";
  const ziweiViContract = { ...ziweiContract, language: "vi" as const };

  async function setup() {
    const { ziwei } = await buildCareerFixtures();
    const context = await prepareInterpretation({ system: "ziwei", canonicalResult: ziwei, readingContract: ziweiViContract });
    return { ziwei, context };
  }

  it("ziwei with an empty catalog: no matches, limitation present", async () => {
    const { context } = await setup();
    expect(context.methodPlan.find(({ methodCardId }) => methodCardId === ziweiCareerCard)?.status).toBe("active");
    expect(context.attributionMatches).toEqual([]);
    expect(context.reportScaffold.limitations.at(-1)).toBe(ATTRIBUTION_REVIEW_LIMITATION.vi);
  });

  it("ziwei block without attributionId is rejected with ATTRIBUTION_REQUIRED", async () => {
    const { ziwei, context } = await setup();
    const owner = { methodCardId: ziweiCareerCard, claimRuleId: ziweiCareerRule };
    const report = structuredClone(context.reportScaffold) as Record<string, unknown>;
    report.domainAnalysis = [block(
      ziweiCareerRule,
      [evidenceFor(context, "palaces[11].stars[0].starId", owner)],
      { centralFinding: "Theo 《紫微斗數全書》, sao ở cung Quan Lộc thường được gán với một hướng nghề.", mechanism: "Bounded mechanism." },
    )];
    const result = await validateRuntimeReport({
      canonicalResult: ziwei,
      readingContract: ziweiViContract,
      preparedContextDigest: context.preparedContextDigest,
      report,
      attempt: 1,
    });
    expect(result.valid).toBe(false);
    expect(result.errors.map(({ code, path }) => `${code} ${path}`)).toEqual([
      "ATTRIBUTION_REQUIRED /report/domainAnalysis/0",
      "ATTRIBUTION_REQUIRED /report/domainAnalysis/0/supportingEvidence/0",
    ]);
  });
});

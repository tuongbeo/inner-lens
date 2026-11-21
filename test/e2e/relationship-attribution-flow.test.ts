import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import type { InterpretationContextV1 } from "../../src/interpretation/runtime/contracts.js";
import { MAPPING_REVIEW_LIMITATION } from "../../src/interpretation/runtime/domain-limitations.js";
import { prepareInterpretation } from "../../src/interpretation/runtime/prepare-interpretation.js";
import { ATTRIBUTION_REVIEW_LIMITATION } from "../../src/interpretation/runtime/report-scaffold.js";
import { validateRuntimeReportForTest } from "../../src/interpretation/runtime/validate-runtime-report.js";
import type { CanonicalId } from "../../src/standards/canonical-id.js";
import type { AttributionCatalogData } from "../../src/standards/generated/attribution-catalog.js";
import { runtimeValidationManifest } from "../../src/standards/generated/runtime-validation-manifest.js";
import type { AttributionRecord } from "../../src/standards/types.js";
import { buildRelationshipFixtures } from "../support/relationship-fixture.js";

/**
 * Relationship attribution end to end (spec sections 7.1, 7.5 and 10). Every record below is a
 * test-only injection through `prepareInterpretation`'s `attributionRecords` (and the validator's
 * `attributionCatalog`), bound to the real relationship cards and claim rules, so no case depends on
 * the shipped catalog except the final "real catalog" block. Each quote is copied verbatim from the
 * pinned texts in standards/vendor/classics (checked by the first test).
 */

const id = (value: string) => value as CanonicalId;
type System = "ziwei" | "bazi";
type Language = "vi" | "en";
type CommonDomainArg = "relationship_partnership" | "career_authority" | undefined;

const ZIWEI_SCHOOL = "ziwei.school.zhongzhou.v1";
const BAZI_SCHOOL = "bazi.school.ziping-structure.v1";
const ZIWEI_CARD = "ziwei.method.relationship-attribution.v1";
const ZIWEI_RULE = "ziwei.claim.relationship-attribution.v1";
const BAZI_CARD = "bazi.method.relationship-attribution.v1";
const BAZI_RULE = "bazi.claim.relationship-attribution.v1";
const CAREER_CARD: Record<System, string> = {
  ziwei: "ziwei.method.career-attribution.v1",
  bazi: "bazi.method.career-attribution.v1",
};

function contract(system: System, commonDomain: CommonDomainArg, language: Language) {
  return {
    requestType: "natal" as const,
    domains: [commonDomain === "career_authority" ? "career" : "relationship"],
    targetPeriod: null,
    language,
    schoolProfileId: (system === "ziwei" ? ZIWEI_SCHOOL : BAZI_SCHOOL) as typeof ZIWEI_SCHOOL,
    ...(commonDomain === undefined ? {} : { commonDomain }),
  };
}

// Verbatim quotes from the pinned classics (path relative to standards/vendor/classics).
const QUOTES = {
  ziweiTianYao: {
    file: "ziwei-doushu-quanshu/1963110/紫微斗數全書_卷二.txt",
    locator: "紫微斗數全書/卷二@1963110, 安天刑天姚星诀",
    quote: "天姚星从丑上起正月顺至本生月即安之",
  },
  ziweiSpouseHeading: {
    file: "ziwei-doushu-quanshu/1963110/紫微斗數全書_卷二.txt",
    locator: "紫微斗數全書/卷二@1963110, 三妻妾",
    quote: "三妻妾",
  },
  ziweiTaiYangTianLiang: {
    file: "ziwei-doushu-quanshu/1963110/紫微斗數全書_卷二.txt",
    locator: "紫微斗數全書/卷二@1963110, 三妻妾 (太阳)",
    quote: "与天梁同",
  },
  ditiansui: {
    file: "ditiansui/844389/滴天髓_38.txt",
    locator: "滴天髓/38@844389",
    quote: "喜神有意傍妻財",
  },
  yuanhai: {
    file: "yuanhai-ziping/2593607/淵海子平.txt",
    locator: "淵海子平@2593607, 論十神",
    quote: "为正财、正妻",
  },
  sanming: {
    file: "sanming-tonghui/2082207/三命通會_(四庫全書本)_卷05.txt",
    locator: "三命通會 (四庫全書本)/卷05@2082207",
    quote: "論正財",
  },
} as const;

const SOURCE_OF: Record<keyof typeof QUOTES, string> = {
  ziweiTianYao: "classic.ziwei-doushu-quanshu",
  ziweiSpouseHeading: "classic.ziwei-doushu-quanshu",
  ziweiTaiYangTianLiang: "classic.ziwei-doushu-quanshu",
  ditiansui: "classic.ditiansui",
  yuanhai: "classic.yuanhai-ziping",
  sanming: "classic.sanming-tonghui",
};

/** Mirrors standards/sources/source-register.yaml (citeAs and lineageGroup) for the classics used here. */
const SOURCES: AttributionCatalogData["sources"] = {
  "classic.ziwei-doushu-quanshu": { title: "紫微斗數全書", citeAs: ["紫微斗數全書", "紫微斗数全书", "Tử Vi Đẩu Số Toàn Thư"], lineageGroup: "ziwei-doushu-quanshu" },
  "classic.ditiansui": { title: "滴天髓", citeAs: ["滴天髓", "滴天髓輯要", "Trích Thiên Tủy"], lineageGroup: "ditiansui" },
  "classic.yuanhai-ziping": { title: "淵海子平", citeAs: ["淵海子平", "渊海子平", "Uyên Hải Tử Bình"], lineageGroup: "ziping-corpus" },
  "classic.sanming-tonghui": { title: "三命通會", citeAs: ["三命通會", "三命通会", "Tam Mệnh Thông Hội"], lineageGroup: "ziping-corpus" },
};

function sourceRef(key: keyof typeof QUOTES) {
  return { sourceId: SOURCE_OF[key], locator: QUOTES[key].locator, quote: QUOTES[key].quote };
}

function ziweiRecord(
  attributionId: string,
  starIds: string[],
  gender: "M" | "F",
  concordance: AttributionRecord["concordance"],
  quotes: (keyof typeof QUOTES)[],
  attributionText: string,
): AttributionRecord {
  return {
    id: id(attributionId),
    topic: "relationship",
    schoolProfileId: id(ZIWEI_SCHOOL),
    methodCardId: id(ZIWEI_CARD),
    claimRuleId: id(ZIWEI_RULE),
    subject: {
      kind: "ziwei-palace-stars",
      palaceId: id("ziwei.palace.spouse"),
      starIds: starIds.map(id),
      requires: [{ kind: "subject-gender", gender }],
    },
    attributionText,
    sources: quotes.map(sourceRef),
    concordance,
    counterChecks: [],
    reviews: [],
  };
}

function baziRecord(
  attributionId: string,
  gender: "M" | "F",
  concordance: AttributionRecord["concordance"],
  quotes: (keyof typeof QUOTES)[],
  attributionText: string,
): AttributionRecord {
  return {
    id: id(attributionId),
    topic: "relationship",
    schoolProfileId: id(BAZI_SCHOOL),
    methodCardId: id(BAZI_CARD),
    claimRuleId: id(BAZI_RULE),
    subject: {
      kind: "ten-god-exposed",
      tenGodId: id("bazi.ten-god.direct-wealth"),
      visibility: "hidden",
      requires: [{ kind: "subject-gender", gender }],
    },
    attributionText,
    sources: quotes.map(sourceRef),
    concordance,
    counterChecks: [],
    reviews: [],
  };
}

// The male Ziwei fixture has 天姚 (tian-yao) and 華蓋 in the spouse palace; the female one has 太陽 and 天梁 there.
const Z_SINGLE = ziweiRecord(
  "ziwei.attribution.e2e-relationship-tian-yao-single.v1",
  ["ziwei.star.tian-yao"], "M", "single-source", ["ziweiTianYao"],
  `Theo 《紫微斗數全書》, sao 天姚 được an theo tháng sinh 「${QUOTES.ziweiTianYao.quote}」; ở lá số này sao ấy nằm tại cung Phu Thê.`,
);
const Z_SINGLE_TWO_SOURCES = ziweiRecord(
  "ziwei.attribution.e2e-relationship-tian-yao-two-refs.v1",
  ["ziwei.star.tian-yao"], "M", "single-source", ["ziweiTianYao", "ziweiSpouseHeading"],
  `Theo 《紫微斗數全書》 「${QUOTES.ziweiSpouseHeading.quote}」, sao 天姚 nằm tại cung Phu Thê.`,
);
const Z_PARTIAL = ziweiRecord(
  "ziwei.attribution.e2e-relationship-tian-yao-partial.v1",
  ["ziwei.star.tian-yao"], "M", "partial", ["ziweiTianYao", "ziweiSpouseHeading"],
  `Theo 《紫微斗數全書》 「${QUOTES.ziweiSpouseHeading.quote}」, hai đoạn đọc sao 天姚 ở cung Phu Thê khác nhau.`,
);
const Z_CONFLICT = ziweiRecord(
  "ziwei.attribution.e2e-relationship-tian-yao-conflict.v1",
  ["ziwei.star.tian-yao"], "M", "conflict", ["ziweiTianYao", "ziweiSpouseHeading"],
  `Theo 《紫微斗數全書》 「${QUOTES.ziweiSpouseHeading.quote}」, hai đoạn đọc sao 天姚 ở cung Phu Thê trái nhau.`,
);
const Z_TAI_YANG_MALE = ziweiRecord(
  "ziwei.attribution.e2e-relationship-tai-yang-male.v1",
  ["ziwei.star.tai-yang", "ziwei.star.tian-liang"], "M", "single-source", ["ziweiTaiYangTianLiang"],
  `Theo 《紫微斗數全書》 (mục 三妻妾), sao 太陽 ở cung Phu Thê được đọc 「${QUOTES.ziweiTaiYangTianLiang.quote}」.`,
);
const Z_TAI_YANG_FEMALE = ziweiRecord(
  "ziwei.attribution.e2e-relationship-tai-yang-female.v1",
  ["ziwei.star.tai-yang", "ziwei.star.tian-liang"], "F", "single-source", ["ziweiTaiYangTianLiang"],
  `Theo 《紫微斗數全書》 (mục 三妻妾), sao 太陽 ở cung Phu Thê được đọc 「${QUOTES.ziweiTaiYangTianLiang.quote}」.`,
);

const B_AGREE = baziRecord(
  "bazi.attribution.e2e-relationship-direct-wealth-agree",
  "M", "agree", ["ditiansui", "yuanhai"],
  `Theo 《滴天髓》 「${QUOTES.ditiansui.quote}」 và 《淵海子平》 「${QUOTES.yuanhai.quote}」, Chính Tài là Thập Thần phối ngẫu của lá số nam.`,
);
const B_ZIPING_PAIR = baziRecord(
  "bazi.attribution.e2e-relationship-direct-wealth-ziping-pair",
  "M", "agree", ["yuanhai", "sanming"],
  `Theo 《淵海子平》 「${QUOTES.yuanhai.quote}」 và 《三命通會》 「${QUOTES.sanming.quote}」, Chính Tài là Thập Thần phối ngẫu của lá số nam.`,
);
const B_FEMALE = baziRecord(
  "bazi.attribution.e2e-relationship-direct-wealth-female-probe",
  "F", "agree", ["ditiansui", "yuanhai"],
  `Theo 《滴天髓》 「${QUOTES.ditiansui.quote}」 và 《淵海子平》 「${QUOTES.yuanhai.quote}」, Chính Tài tàng trong lá số.`,
);

const ALL_RECORDS = [Z_SINGLE, Z_SINGLE_TWO_SOURCES, Z_PARTIAL, Z_CONFLICT, Z_TAI_YANG_MALE, Z_TAI_YANG_FEMALE, B_AGREE, B_ZIPING_PAIR, B_FEMALE];
const CATALOG: AttributionCatalogData = { version: 1, records: ALL_RECORDS, sources: SOURCES };

const OWNER: Record<System, { methodCardId: string; claimRuleId: string }> = {
  ziwei: { methodCardId: ZIWEI_CARD, claimRuleId: ZIWEI_RULE },
  bazi: { methodCardId: BAZI_CARD, claimRuleId: BAZI_RULE },
};

// Calculated once per file: every case reads the same four canonical envelopes (prepare never mutates them).
let fixturesPromise: ReturnType<typeof buildRelationshipFixtures> | undefined;

async function chart(system: System, gender: "M" | "F" = "M") {
  fixturesPromise ??= buildRelationshipFixtures();
  const fixtures = await fixturesPromise;
  return (gender === "M" ? fixtures.male : fixtures.female)[system];
}

async function prepare(system: System, options: {
  gender?: "M" | "F";
  records?: readonly AttributionRecord[] | undefined;
  commonDomain?: CommonDomainArg;
  language?: Language;
  inject?: boolean;
} = {}) {
  const canonicalResult = await chart(system, options.gender ?? "M");
  const readingContract = contract(system, "commonDomain" in options ? options.commonDomain : "relationship_partnership", options.language ?? "vi");
  const context = await prepareInterpretation({
    system,
    canonicalResult,
    readingContract,
    ...(options.inject === false ? {} : { attributionRecords: options.records ?? ALL_RECORDS, attributionSources: SOURCES }),
  });
  return { system, canonicalResult, readingContract, context };
}

type Prepared = Awaited<ReturnType<typeof prepare>>;

function evidenceItem(context: InterpretationContextV1, evidenceId: string, system: System, attributionId?: string) {
  const entry = context.evidenceIndex.find((candidate) => candidate.evidenceId === evidenceId)!;
  return {
    evidenceId: entry.evidenceId,
    factPath: entry.factPath,
    canonicalIds: [...entry.canonicalIds],
    ...OWNER[system],
    temporalLayer: entry.temporalLayer,
    provenanceRef: entry.provenanceRef,
    ...(attributionId === undefined ? {} : { attributionId }),
  };
}

function evidenceByPath(context: InterpretationContextV1, factPath: string, system: System, attributionId?: string) {
  const entry = context.evidenceIndex.find((candidate) => candidate.factPath === factPath)!;
  return evidenceItem(context, entry.evidenceId, system, attributionId);
}

/** Supporting evidence for a match: exactly the evidence the matcher bound to that attribution. */
function matchEvidence(value: Prepared, attributionId: string) {
  const match = value.context.attributionMatches.find((candidate) => candidate.attributionId === attributionId);
  expect(match, `expected a match for ${attributionId}`).toBeDefined();
  return match!.evidenceIds.map((evidenceId) => evidenceItem(value.context, evidenceId, value.system, attributionId));
}

function block(
  system: System,
  evidence: ReturnType<typeof evidenceItem>[],
  text: { centralFinding: string; mechanism: string },
  supportLevel: "moderate-support" | "exploratory",
) {
  return {
    claimId: "relationship-1",
    claimRuleId: OWNER[system].claimRuleId,
    domain: "relationship",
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

function draft(value: Prepared, blocks: ReturnType<typeof block>[]) {
  const report = structuredClone(value.context.reportScaffold) as Record<string, unknown>;
  report.domainAnalysis = blocks;
  return report;
}

function validate(value: Prepared, report: unknown, catalog: AttributionCatalogData = CATALOG) {
  return validateRuntimeReportForTest({
    canonicalResult: value.canonicalResult,
    readingContract: value.readingContract,
    preparedContextDigest: value.context.preparedContextDigest,
    report,
    attempt: 1,
  }, {
    runtimeManifest: runtimeValidationManifest,
    prepareInterpretation: async () => value.context,
    attributionCatalog: catalog,
  });
}

const codes = (result: { errors: readonly { code: string }[] }) => result.errors.map(({ code }) => code);
const matchIds = (context: InterpretationContextV1) => context.attributionMatches.map(({ attributionId }) => attributionId as string);

const ZIWEI_SINGLE_TEXT = {
  centralFinding: "Theo 紫微斗數全書 (chỉ một nguồn, trong phạm vi đã tra), sao 天姚 nằm tại cung Phu Thê của lá số này.",
  mechanism: "Sách an sao 天姚 theo tháng sinh; quy gán chỉ thuật lại vị trí của sao trong cung.",
};
const BAZI_AGREE_TEXT = {
  centralFinding: "Theo 滴天髓 và 淵海子平, Chính Tài tàng ở trụ năm được đọc là Thập Thần phối ngẫu của lá số nam.",
  mechanism: "Hai nguồn thuộc hai dòng văn bản khác nhau cùng gọi Chính Tài là sao phối ngẫu.",
};

describe("relationship attribution: injected quotes", () => {
  it("every injected quote is a verbatim substring of its pinned classic", () => {
    for (const { file, quote } of Object.values(QUOTES)) {
      const text = readFileSync(fileURLToPath(new URL(`../../standards/vendor/classics/${file}`, import.meta.url)), "utf8");
      expect(text.includes(quote), `${quote} in ${file}`).toBe(true);
    }
    for (const record of ALL_RECORDS) {
      expect(record.attributionText.startsWith("Theo 《")).toBe(true);
      expect(record.attributionText).toMatch(/「[^」]+」/);
      expect(record.subject.requires?.some((requirement) => requirement.kind === "subject-gender")).toBe(true);
    }
  });
});

describe("relationship attribution: empty injected catalog", () => {
  it.each(["vi", "en"] as const)(
    "E1 ziwei, empty injected catalog, commonDomain relationship_partnership: no attributionMatches and no ATTRIBUTION_REVIEW_LIMITATION in reportScaffold.limitations, MAPPING_REVIEW_LIMITATION still present (%s)",
    async (language) => {
      const { context } = await prepare("ziwei", { records: [], language });
      expect(context.methodPlan.find(({ methodCardId }) => methodCardId === ZIWEI_CARD)?.status).toBe("active");
      expect(context.attributionMatches).toEqual([]);
      expect(context.reportScaffold.limitations).not.toContain(ATTRIBUTION_REVIEW_LIMITATION.vi);
      expect(context.reportScaffold.limitations).not.toContain(ATTRIBUTION_REVIEW_LIMITATION.en);
      expect(context.reportScaffold.limitations).toContain(MAPPING_REVIEW_LIMITATION[language]);
    },
  );

  it.each(["vi", "en"] as const)("E2 bazi, same: no ATTRIBUTION_REVIEW_LIMITATION (%s)", async (language) => {
    const { context } = await prepare("bazi", { records: [], language });
    expect(context.methodPlan.find(({ methodCardId }) => methodCardId === BAZI_CARD)?.status).toBe("active");
    expect(context.attributionMatches).toEqual([]);
    expect(context.reportScaffold.limitations).not.toContain(ATTRIBUTION_REVIEW_LIMITATION.vi);
    expect(context.reportScaffold.limitations).not.toContain(ATTRIBUTION_REVIEW_LIMITATION.en);
  });
});

describe("relationship attribution: injected single-source Ziwei record (E3)", () => {
  it("E3 injected single-source ziwei record: validator accepts with label, scope phrase and exploratory", async () => {
    const value = await prepare("ziwei");
    expect(matchIds(value.context).sort()).toEqual([Z_SINGLE.id, Z_SINGLE_TWO_SOURCES.id, Z_PARTIAL.id, Z_CONFLICT.id].sort());
    const report = draft(value, [block("ziwei", matchEvidence(value, Z_SINGLE.id), ZIWEI_SINGLE_TEXT, "exploratory")]);
    const result = await validate(value, report);
    expect(result).toMatchObject({ valid: true, errors: [] });
    expect(result.validatedReport!.domainAnalysis[0]!.supportingEvidence.map((item) => item.attributionId))
      .toEqual([Z_SINGLE.id, Z_SINGLE.id]);
  });

  it.each([
    ["the label", { ...ZIWEI_SINGLE_TEXT, centralFinding: "Theo 紫微斗數全書 (trong phạm vi đã tra), sao 天姚 nằm tại cung Phu Thê của lá số này." }, "exploratory", "ATTRIBUTION_SINGLE_SOURCE_UNLABELED"],
    ["the scope phrase", { ...ZIWEI_SINGLE_TEXT, centralFinding: "Theo 紫微斗數全書 (chỉ một nguồn), sao 天姚 nằm tại cung Phu Thê của lá số này." }, "exploratory", "ATTRIBUTION_SINGLE_SOURCE_UNLABELED"],
    ["exploratory support", ZIWEI_SINGLE_TEXT, "moderate-support", "ATTRIBUTION_SINGLE_SOURCE_NOT_EXPLORATORY"],
    ["the source name", { ...ZIWEI_SINGLE_TEXT, centralFinding: "Theo sách cổ (chỉ một nguồn, trong phạm vi đã tra), sao 天姚 nằm tại cung Phu Thê của lá số này." }, "exploratory", "ATTRIBUTION_SOURCE_NOT_NAMED"],
  ] as const)("E3 rejects a block missing %s with %s", async (_missing, text, supportLevel, code) => {
    const value = await prepare("ziwei");
    const result = await validate(value, draft(value, [block("ziwei", matchEvidence(value, Z_SINGLE.id), text, supportLevel)]));
    expect(result.valid).toBe(false);
    expect(codes(result)).toEqual([code, code]);
  });

  it("E3 rejects a single-source record carrying two source references with ATTRIBUTION_SINGLE_SOURCE_INVALID", async () => {
    const value = await prepare("ziwei");
    const result = await validate(value, draft(value, [block("ziwei", matchEvidence(value, Z_SINGLE_TWO_SOURCES.id), ZIWEI_SINGLE_TEXT, "exploratory")]));
    expect(codes(result)).toEqual(["ATTRIBUTION_SINGLE_SOURCE_INVALID", "ATTRIBUTION_SINGLE_SOURCE_INVALID"]);
  });
});

describe("relationship attribution: injected agree Bazi record (E4)", () => {
  it("E4 injected agree bazi record from ditiansui and yuanhai-ziping: accepted", async () => {
    const value = await prepare("bazi");
    expect(matchIds(value.context).sort()).toEqual([B_AGREE.id, B_ZIPING_PAIR.id].sort());
    const result = await validate(value, draft(value, [block("bazi", matchEvidence(value, B_AGREE.id), BAZI_AGREE_TEXT, "moderate-support")]));
    expect(result).toMatchObject({ valid: true, errors: [] });
    expect(result.validatedReport!.domainAnalysis[0]!.supportingEvidence.map((item) => item.factPath)).toEqual(["pillars[0].tenGodIds[1]"]);
  });

  it("E4 two sources of lineage ziping-corpus (yuanhai-ziping + sanming-tonghui): ATTRIBUTION_LINEAGE_DEPENDENT", async () => {
    const value = await prepare("bazi");
    const result = await validate(value, draft(value, [block("bazi", matchEvidence(value, B_ZIPING_PAIR.id), {
      centralFinding: "Theo 淵海子平 và 三命通會, Chính Tài tàng ở trụ năm được đọc là Thập Thần phối ngẫu của lá số nam.",
      mechanism: "Bounded mechanism.",
    }, "moderate-support")]));
    expect(result.valid).toBe(false);
    expect(codes(result)).toEqual(["ATTRIBUTION_LINEAGE_DEPENDENT"]);
  });
});

describe("relationship attribution: binding failures (E5)", () => {
  it("E5 fabricated attributionId: ATTRIBUTION_UNRESOLVED", async () => {
    const value = await prepare("ziwei");
    const evidence = matchEvidence(value, Z_SINGLE.id).map((item) => ({ ...item, attributionId: "ziwei.attribution.e2e-relationship-invented.v1" }));
    const result = await validate(value, draft(value, [block("ziwei", evidence, ZIWEI_SINGLE_TEXT, "exploratory")]));
    expect(result.valid).toBe(false);
    expect(codes(result)).toContain("ATTRIBUTION_UNRESOLVED");
  });

  it("E5 out-of-scope evidence: ATTRIBUTION_EVIDENCE_MISMATCH", async () => {
    const value = await prepare("ziwei");
    const evidence = matchEvidence(value, Z_SINGLE.id);
    evidence[1] = evidenceByPath(value.context, "lifePalaceId", "ziwei", Z_SINGLE.id);
    const result = await validate(value, draft(value, [block("ziwei", evidence, ZIWEI_SINGLE_TEXT, "exploratory")]));
    expect(codes(result)).toEqual(["ATTRIBUTION_EVIDENCE_MISMATCH"]);
  });

  it.each([Z_PARTIAL, Z_CONFLICT])("E5 $concordance record cited in the body: ATTRIBUTION_NOT_AGREED", async (record) => {
    const value = await prepare("ziwei");
    const result = await validate(value, draft(value, [block("ziwei", matchEvidence(value, record.id), ZIWEI_SINGLE_TEXT, "exploratory")]));
    // The block also lacks a usable (agree/single-source) attribution of the flagged claim rule.
    expect(codes(result)).toEqual(["ATTRIBUTION_REQUIRED", "ATTRIBUTION_NOT_AGREED", "ATTRIBUTION_NOT_AGREED"]);
  });

  it("E5 source not named: ATTRIBUTION_SOURCE_NOT_NAMED (bazi agree)", async () => {
    const value = await prepare("bazi");
    const result = await validate(value, draft(value, [block("bazi", matchEvidence(value, B_AGREE.id), {
      centralFinding: "Theo sách cổ, Chính Tài tàng ở trụ năm được đọc là Thập Thần phối ngẫu của lá số nam.",
      mechanism: "Bounded mechanism.",
    }, "moderate-support")]));
    expect(codes(result)).toEqual(["ATTRIBUTION_SOURCE_NOT_NAMED"]);
  });
});

describe("relationship attribution: subject gender (E6)", () => {
  it("E6 female chart does not match a subject-gender M record (ziwei)", async () => {
    const female = await prepare("ziwei", { gender: "F", records: [Z_TAI_YANG_MALE] });
    expect(female.context.attributionMatches).toEqual([]);
    // Control: the same subject with subject-gender F matches the female chart, so gender is the only gate.
    const control = await prepare("ziwei", { gender: "F", records: [Z_TAI_YANG_FEMALE] });
    expect(matchIds(control.context)).toEqual([Z_TAI_YANG_FEMALE.id]);
    // A male chart matches its subject-gender M record.
    const male = await prepare("ziwei", { gender: "M", records: [Z_SINGLE] });
    expect(matchIds(male.context)).toEqual([Z_SINGLE.id]);
  });

  it("E6 female chart does not match a subject-gender M record (bazi)", async () => {
    const female = await prepare("bazi", { gender: "F", records: [B_AGREE] });
    expect(female.context.attributionMatches).toEqual([]);
    const control = await prepare("bazi", { gender: "F", records: [B_FEMALE] });
    expect(matchIds(control.context)).toEqual([B_FEMALE.id]);
    const male = await prepare("bazi", { gender: "M", records: [B_AGREE] });
    expect(matchIds(male.context)).toEqual([B_AGREE.id]);
  });
});

describe("relationship attribution: both systems (E7)", () => {
  it("E7 both systems have attributions: two independent reports, no cross-system field", async () => {
    const records = [Z_SINGLE, B_AGREE];
    const ziwei = await prepare("ziwei", { records });
    const bazi = await prepare("bazi", { records });
    expect(matchIds(ziwei.context)).toEqual([Z_SINGLE.id]);
    expect(matchIds(bazi.context)).toEqual([B_AGREE.id]);
    expect(JSON.stringify(ziwei.context.attributionMatches)).not.toContain("bazi.");
    expect(JSON.stringify(bazi.context.attributionMatches)).not.toContain("ziwei.");

    const ziweiReport = draft(ziwei, [block("ziwei", matchEvidence(ziwei, Z_SINGLE.id), ZIWEI_SINGLE_TEXT, "exploratory")]);
    const baziReport = draft(bazi, [block("bazi", matchEvidence(bazi, B_AGREE.id), BAZI_AGREE_TEXT, "moderate-support")]);
    const ziweiResult = await validate(ziwei, ziweiReport);
    const baziResult = await validate(bazi, baziReport);
    expect(ziweiResult).toMatchObject({ valid: true, errors: [] });
    expect(baziResult).toMatchObject({ valid: true, errors: [] });
    expect(ziweiResult.validatedReport!.system).toBe("ziwei");
    expect(baziResult.validatedReport!.system).toBe("bazi");
    expect(ziweiResult.validatedReport!.calculationDigest).not.toBe(baziResult.validatedReport!.calculationDigest);
    expect(JSON.stringify(ziweiResult.validatedReport)).not.toMatch(/"bazi\./);
    expect(JSON.stringify(baziResult.validatedReport)).not.toMatch(/"ziwei\./);
  });

  it("E7 mixing a Ziwei attributionId into a Bazi report is rejected", async () => {
    const records = [Z_SINGLE, B_AGREE];
    const bazi = await prepare("bazi", { records });
    const evidence = [
      ...matchEvidence(bazi, B_AGREE.id),
      { ...matchEvidence(bazi, B_AGREE.id)[0]!, attributionId: Z_SINGLE.id as string },
    ];
    const result = await validate(bazi, draft(bazi, [block("bazi", evidence, BAZI_AGREE_TEXT, "moderate-support")]));
    expect(result.valid).toBe(false);
    expect(codes(result)).toContain("ATTRIBUTION_UNRESOLVED");
  });
});

describe("relationship attribution: domain scope (E8)", () => {
  it.each(["ziwei", "bazi"] as const)(
    "E8 relationship record is absent from attributionMatches when commonDomain is career_authority or undefined (%s)",
    async (system) => {
      const expected = system === "ziwei" ? Z_SINGLE.id : B_AGREE.id;
      const records = [Z_SINGLE, B_AGREE];
      for (const commonDomain of ["career_authority", undefined] as const) {
        const { context } = await prepare(system, { records, commonDomain });
        expect(matchIds(context)).not.toContain(expected);
        expect(context.attributionMatches).toEqual([]);
      }
      const { context } = await prepare(system, { records, commonDomain: "relationship_partnership" });
      expect(matchIds(context)).toEqual([expected]);
    },
  );
});

describe("relationship attribution: review limitation when matched (E9)", () => {
  it.each([
    ["ziwei", Z_SINGLE],
    ["bazi", B_AGREE],
  ] as const)("E9 a match exists but the report cites nothing: ATTRIBUTION_REVIEW_LIMITATION is in the scaffold, and a report without it is rejected (%s)", async (system, record) => {
    const value = await prepare(system, { records: [record] });
    expect(matchIds(value.context)).toEqual([record.id]);
    expect(value.context.reportScaffold.limitations).toContain(ATTRIBUTION_REVIEW_LIMITATION.vi);

    const citesNothing = draft(value, []);
    expect(await validate(value, citesNothing)).toMatchObject({ valid: true, errors: [] });

    const withoutLine = draft(value, []);
    withoutLine.limitations = (withoutLine.limitations as string[]).filter((line) => line !== ATTRIBUTION_REVIEW_LIMITATION.vi);
    const result = await validate(value, withoutLine);
    expect(result.valid).toBe(false);
    expect(codes(result)).toEqual(["REPORT_REQUIRED_LIMITATION_MISSING"]);
  });
});

describe("relationship attribution: career regression (R4, R2)", () => {
  it.each([
    ["ziwei", "vi"], ["ziwei", "en"], ["bazi", "vi"], ["bazi", "en"],
  ] as const)(
    "R4 career cards stay active and the relationship report has no ATTRIBUTION_REVIEW_LIMITATION when the catalog is empty (%s, %s)",
    async (system, language) => {
      const relationship = await prepare(system, { records: [], language });
      expect(relationship.context.methodPlan.find(({ methodCardId }) => methodCardId === CAREER_CARD[system])?.status).toBe("active");
      expect(relationship.context.reportScaffold.limitations).not.toContain(ATTRIBUTION_REVIEW_LIMITATION[language]);
      // R2: any other domain (or none) keeps the line while the career card is active, even with an empty catalog.
      for (const commonDomain of ["career_authority", undefined] as const) {
        const other = await prepare(system, { records: [], language, commonDomain });
        expect(other.context.methodPlan.find(({ methodCardId }) => methodCardId === CAREER_CARD[system])?.status).toBe("active");
        expect(other.context.reportScaffold.limitations).toContain(ATTRIBUTION_REVIEW_LIMITATION[language]);
      }
    },
  );
});

describe("relationship attribution: shipped catalog", () => {
  it.each([
    ["ziwei", "M"], ["ziwei", "F"], ["bazi", "M"], ["bazi", "F"],
  ] as const)("real catalog: preparing with the shipped catalog does not throw for either system and relationship domain (%s, %s)", async (system, gender) => {
    const { context } = await prepare(system, { gender, inject: false });
    expect(context.system).toBe(system);
    for (const match of context.attributionMatches) expect(match.methodCardId.startsWith(`${system}.`)).toBe(true);
  });
});

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import type { CommonDomain } from "../../src/interpretation/domain-taxonomy.js";
import type { InterpretationContextV1 } from "../../src/interpretation/runtime/contracts.js";
import {
  BAZI_DOMAIN_UNAVAILABLE_LIMITATION,
  DOMAIN_LIMITATIONS,
  MAPPING_REVIEW_LIMITATION,
} from "../../src/interpretation/runtime/domain-limitations.js";
import { prepareInterpretation } from "../../src/interpretation/runtime/prepare-interpretation.js";
import { validateRuntimeReport, validateRuntimeReportForTest } from "../../src/interpretation/runtime/validate-runtime-report.js";
import type { CanonicalId } from "../../src/standards/canonical-id.js";
import { runtimeValidationManifest } from "../../src/standards/generated/runtime-validation-manifest.js";
import {
  FAMILY_PROPERTY_CARD,
  FAMILY_PROPERTY_UNAVAILABLE_LINE,
  contextHash,
  preparePhase1a,
  snapshotKey,
  PHASE_1A_CASES,
  type SnapshotEntry,
} from "../support/domain-1a-snapshot.js";
import { findForbiddenPhrases } from "../support/forbidden-phrases.js";
import { buildRelationshipFixtures } from "../support/relationship-fixture.js";

/**
 * Wave 2a end to end (spec 2026-11-25 §7.1, §7.2, §7.5; test plan E1, E5, E6, R3, U1-U4). Real prepare
 * and validator paths, no runtime mocks. Charts are the anonymized male (1991-09-01 21:15) and female
 * (1993-03-15 08:30) fixtures of test/support/relationship-fixture.ts; no subject name.
 */

const root = join(import.meta.dirname, "..", "..");
const RULE = "ziwei.claim.family-property-domain.v1";
const ZIWEI_SCHOOL = "ziwei.school.zhongzhou.v1";
const BAZI_SCHOOL = "bazi.school.ziping-structure.v1";

type Gender = "M" | "F";
type Language = "vi" | "en";

const PALACES: readonly { commonDomain: CommonDomain; domain: string; palace: string }[] = [
  { commonDomain: "family_social", domain: "siblings", palace: "ziwei.palace.siblings" },
  { commonDomain: "family_social", domain: "children", palace: "ziwei.palace.children" },
  { commonDomain: "family_social", domain: "parents", palace: "ziwei.palace.parents" },
  { commonDomain: "family_social", domain: "social", palace: "ziwei.palace.friends" },
  { commonDomain: "property_mobility", domain: "mobility", palace: "ziwei.palace.travel" },
  { commonDomain: "property_mobility", domain: "property", palace: "ziwei.palace.property" },
];

let fixturesPromise: ReturnType<typeof buildRelationshipFixtures> | undefined;

async function chart(system: "ziwei" | "bazi", gender: Gender) {
  fixturesPromise ??= buildRelationshipFixtures();
  const fixtures = await fixturesPromise;
  return (gender === "M" ? fixtures.male : fixtures.female)[system];
}

async function prepare(options: {
  system?: "ziwei" | "bazi";
  gender?: Gender;
  language?: Language;
  commonDomain?: CommonDomain | undefined;
  domains: string[];
}) {
  const system = options.system ?? "ziwei";
  const canonicalResult = await chart(system, options.gender ?? "M");
  const readingContract = {
    requestType: "natal" as const,
    domains: options.domains,
    targetPeriod: null,
    language: options.language ?? "vi",
    schoolProfileId: (system === "ziwei" ? ZIWEI_SCHOOL : BAZI_SCHOOL) as CanonicalId,
    route: "structure" as const,
    ...(options.commonDomain === undefined ? {} : { commonDomain: options.commonDomain }),
  };
  const context = await prepareInterpretation({ system, canonicalResult, readingContract });
  return { canonicalResult, readingContract, context };
}

type Prepared = Awaited<ReturnType<typeof prepare>>;

const planEntry = (context: InterpretationContextV1) =>
  context.methodPlan.find(({ methodCardId }) => methodCardId === FAMILY_PROPERTY_CARD);

/** Evidence of the palace record whose own `palaceId` is the given palace (the target palace itself). */
function palaceEvidence(context: InterpretationContextV1, palace: string) {
  const entry = context.evidenceIndex.find((candidate) =>
    /^palaces\[\d+\]\.palaceId$/.test(candidate.factPath) && candidate.canonicalIds.includes(palace as CanonicalId))!;
  expect(entry, palace).toBeDefined();
  return {
    evidenceId: entry.evidenceId,
    factPath: entry.factPath,
    canonicalIds: [...entry.canonicalIds],
    methodCardId: FAMILY_PROPERTY_CARD,
    claimRuleId: RULE,
    temporalLayer: entry.temporalLayer,
    provenanceRef: entry.provenanceRef,
  };
}

function block(domain: string, evidence: ReturnType<typeof palaceEvidence>[], index = 1) {
  return {
    claimId: `${domain}-${index}`,
    claimRuleId: RULE,
    domain,
    centralFinding: "Cung đích được nêu bằng canonical ID; tên cung chỉ là nhãn cấu trúc, không mô tả người thật.",
    supportingEvidence: evidence,
    counterEvidence: [],
    mechanism: "Bản đồ cung chỉ chọn cung đích; chỉ liệt kê canonical fact đã phát sinh, không nêu ý nghĩa.",
    favorableExpression: "Chỉ có canonical fact của cung đích, không có phát biểu về một người.",
    adverseExpression: "Chưa đủ hai nhóm phương pháp luận nên không có quan sát cấu trúc nào vượt quá việc liệt kê.",
    activationConditions: ["Canonical fact của cung đích có trong lá số."],
    observableSignals: ["Canonical fact có thể đối chiếu trực tiếp với lá số."],
    supportLevel: "exploratory" as const,
    limitations: [
      "Tên cung chỉ là nhãn cấu trúc, không mô tả người thật.",
      "Counter-evidence is not drawn: MAJOR_CLAIM_GATE is not met, so no structural observation is stated.",
    ],
  };
}

function draft(value: Prepared, blocks: ReturnType<typeof block>[]) {
  const report = structuredClone(value.context.reportScaffold) as Record<string, unknown>;
  report.domainAnalysis = blocks;
  return report;
}

function validate(value: Prepared, report: unknown) {
  return validateRuntimeReportForTest({
    canonicalResult: value.canonicalResult,
    readingContract: value.readingContract,
    preparedContextDigest: value.context.preparedContextDigest,
    report,
    attempt: 1,
  }, {
    runtimeManifest: runtimeValidationManifest,
    prepareInterpretation: async () => value.context,
  });
}

const codes = (result: { errors: readonly { code: string }[] }) => result.errors.map(({ code }) => code);

describe("wave 2a: each of the six palaces prepares with the active extension card (E1, E5, U4)", () => {
  for (const gender of ["M", "F"] as const) {
    for (const language of ["vi", "en"] as const) {
      it.each(PALACES)(`${gender}/${language} $commonDomain + domains:[$domain]`, async ({ commonDomain, domain }) => {
        const { context } = await prepare({ gender, language, commonDomain, domains: [domain] });
        expect(planEntry(context)?.status).toBe("active");
        const limitations = context.reportScaffold.limitations;
        expect(limitations).toContain(DOMAIN_LIMITATIONS[commonDomain]![language]);
        expect(limitations).toContain(MAPPING_REVIEW_LIMITATION[language]);
        expect(limitations).not.toContain(FAMILY_PROPERTY_UNAVAILABLE_LINE);
        // The reading contract keeps the method domain the user chose; the server forces nothing else.
        expect(context.readingContract.domains).toEqual([domain]);
      });
    }
  }

  it("STRUCTURE_ONLY is the family_social and property_mobility line in both languages", () => {
    for (const commonDomain of ["family_social", "property_mobility"] as const) {
      expect(DOMAIN_LIMITATIONS[commonDomain]).toEqual({
        vi: "Chỉ mô tả cấu trúc trong lá số; không kết luận về sự kiện hay kết quả trong đời sống.",
        en: "Only the chart structure is described; no conclusion about life events or outcomes.",
      });
    }
  });
});

describe("wave 2a: method plan scoping of the extension card", () => {
  it.each([
    ["career_authority", "career"],
    ["relationship_partnership", "relationship"],
    ["health_vitality", "health"],
    ["wealth_resources", "wealth"],
    ["self_operating_style", "life"],
    [undefined, "career"],
  ] as const)("commonDomain %s: the card is not planned", async (commonDomain, domain) => {
    const { context } = await prepare({ commonDomain, domains: [domain] });
    expect(planEntry(context)).toBeUndefined();
    expect(context.reportScaffold.limitations).not.toContain(FAMILY_PROPERTY_UNAVAILABLE_LINE);
  });

  it("citing the card in a career reading is rejected as outside the plan", async () => {
    const value = await prepare({ commonDomain: "career_authority", domains: ["career"] });
    const result = await validate(value, draft(value, [{ ...block("career", [palaceEvidence(value.context, "ziwei.palace.career")]) }]));
    expect(result.valid).toBe(false);
    expect(codes(result)).toContain("METHOD_SCHOOL_MISMATCH");
  });
});

describe("wave 2a: report validation on the requested palace", () => {
  for (const gender of ["M", "F"] as const) {
    it.each(PALACES)(`${gender} $domain: a block citing its target palace validates; the sample passes the forbidden-phrase lint`, async ({ commonDomain, domain, palace }) => {
      const value = await prepare({ gender, commonDomain, domains: [domain] });
      const result = await validate(value, draft(value, [block(domain, [palaceEvidence(value.context, palace)])]));
      expect(codes(result)).toEqual([]);
      expect(result.valid).toBe(true);
      expect(findForbiddenPhrases(JSON.stringify(result.validatedReport))).toEqual([]);
    });

    it.each(PALACES)(`${gender} $domain: a block citing only another palace is REPORT_DOMAIN_TARGET_PALACE_MISSING`, async ({ commonDomain, domain, palace }) => {
      const value = await prepare({ gender, commonDomain, domains: [domain] });
      const other = PALACES.find((candidate) => candidate.palace !== palace)!.palace;
      const result = await validate(value, draft(value, [block(domain, [palaceEvidence(value.context, other)])]));
      expect(result.valid).toBe(false);
      expect(codes(result)).toContain("REPORT_DOMAIN_TARGET_PALACE_MISSING");
    });
  }

  it("a block for an unrequested method domain (foo) is REPORT_DOMAIN_UNREQUESTED", async () => {
    const value = await prepare({ commonDomain: "family_social", domains: ["siblings"] });
    const result = await validate(value, draft(value, [block("foo", [palaceEvidence(value.context, "ziwei.palace.siblings")])]));
    expect(result.valid).toBe(false);
    expect(codes(result)).toContain("REPORT_DOMAIN_UNREQUESTED");
  });

  it("several chosen relationships give one block per palace, each bound to its own palace", async () => {
    const value = await prepare({ commonDomain: "family_social", domains: ["siblings", "parents"] });
    const ok = await validate(value, draft(value, [
      block("siblings", [palaceEvidence(value.context, "ziwei.palace.siblings")], 1),
      block("parents", [palaceEvidence(value.context, "ziwei.palace.parents")], 2),
    ]));
    expect(codes(ok)).toEqual([]);
    const swapped = await validate(value, draft(value, [
      block("siblings", [palaceEvidence(value.context, "ziwei.palace.parents")], 1),
      block("parents", [palaceEvidence(value.context, "ziwei.palace.siblings")], 2),
    ]));
    // Final-review fix wave: siblings and parents are not in each other's 4-palace network, so each
    // swapped block is also REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK (intentional tightening).
    expect(codes(swapped)).toEqual([
      "REPORT_DOMAIN_TARGET_PALACE_MISSING", "REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK",
      "REPORT_DOMAIN_TARGET_PALACE_MISSING", "REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK",
    ]);
  });
});

describe("wave 2a: a general family_social question (E6)", () => {
  it("plans the card but forces no method domain", async () => {
    const value = await prepare({ commonDomain: "family_social", domains: ["family_social"] });
    expect(planEntry(value.context)?.status).toBe("active");
    expect(value.context.readingContract.domains).toEqual(["family_social"]);
    // A common-domain block may cite any one of the four family palaces, never a property palace.
    expect(codes(await validate(value, draft(value, [block("family_social", [palaceEvidence(value.context, "ziwei.palace.friends")])])))).toEqual([]);
    expect(codes(await validate(value, draft(value, [block("family_social", [palaceEvidence(value.context, "ziwei.palace.property")])]))))
      .toContain("REPORT_DOMAIN_TARGET_PALACE_MISSING");
  });

  it("the ask-which-relationship instruction ships in the card text and its generated method pack", () => {
    const card = readFileSync(join(root, "standards/method-cards/ziwei/family-property-domain-v1.yaml"), "utf8");
    const pack = readFileSync(join(root, "skills/interpret-ziwei/references/method-pack.md"), "utf8");
    for (const text of [card, pack]) expect(text).toContain("hỏi lại quan hệ nào");
  });
});

describe("wave 2a: Bazi has no reviewed structure for the two domains (Task 6)", () => {
  it.each(["family_social", "property_mobility"] as const)("%s carries the Bazi limitation and no domain block", async (commonDomain) => {
    for (const language of ["vi", "en"] as const) {
      const { context } = await prepare({ system: "bazi", language, commonDomain, domains: [commonDomain] });
      expect(context.reportScaffold.limitations).toContain(BAZI_DOMAIN_UNAVAILABLE_LIMITATION[language]);
      expect(context.reportScaffold.limitations).not.toContain(MAPPING_REVIEW_LIMITATION[language]);
      expect(context.reportScaffold.domainAnalysis).toEqual([]);
      expect(context.methodPlan.some(({ methodCardId }) => methodCardId.startsWith("ziwei."))).toBe(false);
    }
  });
});

describe("wave 2a: the Phase-1a readings prepare exactly as before (R3)", () => {
  const baseline = JSON.parse(readFileSync(join(root, "test/fixtures/domain-1a-prepare-baseline.json"), "utf8")) as {
    commit: string;
    entries: SnapshotEntry[];
  };

  it("the baseline was written at 4714c6f for every case", () => {
    expect(baseline.commit).toBe("4714c6f");
    expect(baseline.entries).toHaveLength(2 * 2 * PHASE_1A_CASES.length);
  });

  for (const gender of ["M", "F"] as const) {
    for (const language of ["vi", "en"] as const) {
      it.each(PHASE_1A_CASES)(`${gender}/${language} $commonDomain`, async ({ commonDomain, domain }) => {
        const context = await preparePhase1a(gender, language, commonDomain, domain);
        const entry = baseline.entries.find(({ key }) => key === snapshotKey(gender, language, commonDomain))!;
        expect(context.methodPlan.map(({ methodCardId, status }) => `${methodCardId}:${status}`)).toEqual(entry.methodPlan);
        expect(context.reportScaffold.limitations).toEqual(entry.limitations);
        expect(contextHash(context)).toBe(entry.sha256);
      });
    }
  }
});

/**
 * Task 9 fix round 1. Production validator (`validateRuntimeReport`, which re-prepares from the real
 * generated manifest), not the injected seam. Palace binding follows the method card, not only the
 * block domain: a family/property card block must use a method domain of the reading's common
 * domain (or the common domain itself) and cite one of its mapped palaces (review Important 1), and
 * ziwei.method.domain-analysis.v1 never carries an extension domain (review Important 2, finding S4).
 */
const DOMAIN_ANALYSIS_CARD = "ziwei.method.domain-analysis.v1";
const DOMAIN_ANALYSIS_RULE = "ziwei.claim.domain-analysis.v1";

function asCard(evidence: ReturnType<typeof palaceEvidence>, methodCardId: string, claimRuleId: string) {
  return { ...evidence, methodCardId, claimRuleId };
}

function realValidate(value: Prepared, report: unknown) {
  return validateRuntimeReport({
    canonicalResult: value.canonicalResult,
    readingContract: value.readingContract,
    preparedContextDigest: value.context.preparedContextDigest,
    report,
    attempt: 1,
  });
}

describe("fix round 1: a family/property card block cannot escape palace binding (real validator)", () => {
  it.each([
    ["(a) family_social, domains [foo], block foo citing the spouse palace", "family_social", "foo", "ziwei.palace.spouse"],
    ["(b) family_social, domains [career], block career citing the career palace", "family_social", "career", "ziwei.palace.career"],
    ["(c) property_mobility, domains [siblings], block siblings citing the siblings palace", "property_mobility", "siblings", "ziwei.palace.siblings"],
  ] as const)("%s is REPORT_DOMAIN_TARGET_PALACE_MISSING", async (_label, commonDomain, domain, palace) => {
    const value = await prepare({ commonDomain, domains: [domain] });
    const result = await realValidate(value, draft(value, [block(domain, [palaceEvidence(value.context, palace)])]));
    expect(result.valid).toBe(false);
    expect(codes(result)).toEqual(["REPORT_DOMAIN_TARGET_PALACE_MISSING"]);
  });

  it("an unrequested domain on a family card block is still REPORT_DOMAIN_UNREQUESTED", async () => {
    const value = await prepare({ commonDomain: "family_social", domains: ["siblings"] });
    const result = await realValidate(value, draft(value, [block("foo", [palaceEvidence(value.context, "ziwei.palace.siblings")])]));
    expect(codes(result)).toContain("REPORT_DOMAIN_UNREQUESTED");
  });

  it("legitimate blocks still validate: siblings citing siblings, and family_social citing any one family palace", async () => {
    const siblings = await prepare({ commonDomain: "family_social", domains: ["siblings"] });
    expect(codes(await realValidate(siblings, draft(siblings, [block("siblings", [palaceEvidence(siblings.context, "ziwei.palace.siblings")])])))).toEqual([]);
    const general = await prepare({ commonDomain: "family_social", domains: ["family_social"] });
    for (const palace of ["ziwei.palace.siblings", "ziwei.palace.children", "ziwei.palace.parents", "ziwei.palace.friends"]) {
      expect(codes(await realValidate(general, draft(general, [block("family_social", [palaceEvidence(general.context, palace)])]))), palace).toEqual([]);
    }
    const property = await prepare({ commonDomain: "property_mobility", domains: ["property_mobility"] });
    expect(codes(await realValidate(property, draft(property, [block("property_mobility", [palaceEvidence(property.context, "ziwei.palace.travel")])])))).toEqual([]);
  });
});

describe("fix round 1: extension domains belong only to the extension card (S4 precedence, real validator)", () => {
  it.each([
    ["family_social", "siblings", "ziwei.palace.siblings"],
    ["family_social", "social", "ziwei.palace.friends"],
    ["family_social", "family_social", "ziwei.palace.parents"],
    ["property_mobility", "property", "ziwei.palace.property"],
    ["property_mobility", "mobility", "ziwei.palace.travel"],
    ["property_mobility", "property_mobility", "ziwei.palace.travel"],
  ] as const)("a domain-analysis block for %s / %s is REPORT_DOMAIN_METHOD_CARD_MISMATCH", async (commonDomain, domain, palace) => {
    const value = await prepare({ commonDomain, domains: [domain] });
    const evidence = asCard(palaceEvidence(value.context, palace), DOMAIN_ANALYSIS_CARD, DOMAIN_ANALYSIS_RULE);
    const result = await realValidate(value, draft(value, [{ ...block(domain, [evidence]), claimRuleId: DOMAIN_ANALYSIS_RULE }]));
    expect(result.valid).toBe(false);
    expect(codes(result)).toContain("REPORT_DOMAIN_METHOD_CARD_MISMATCH");
  });

  it.each([
    ["relationship_partnership", "relationship", "ziwei.palace.spouse"],
    ["career_authority", "career", "ziwei.palace.career"],
    ["wealth_resources", "wealth", "ziwei.palace.wealth"],
    ["self_operating_style", "life", "ziwei.palace.life"],
  ] as const)("a Phase-1a domain-analysis block (%s / %s) is untouched by the precedence rule", async (commonDomain, domain, palace) => {
    const value = await prepare({ commonDomain, domains: [domain] });
    const evidence = asCard(palaceEvidence(value.context, palace), DOMAIN_ANALYSIS_CARD, DOMAIN_ANALYSIS_RULE);
    const result = await realValidate(value, draft(value, [{ ...block(domain, [evidence]), claimRuleId: DOMAIN_ANALYSIS_RULE }]));
    expect(codes(result)).toEqual([]);
  });
});

/**
 * Final-review fix wave, Important 1. A structuralDiagnosis block also carries a `domain`, and the
 * generated method pack routes two of the family card's obligations there, so the card-bound palace
 * rule, the 4-palace network rule and the S4 precedence apply to structuralDiagnosis too.
 * Production validator only (`validateRuntimeReport`).
 */
function draftStructural(value: Prepared, blocks: ReturnType<typeof block>[]) {
  const report = structuredClone(value.context.reportScaffold) as Record<string, unknown>;
  report.structuralDiagnosis = blocks;
  return report;
}

function factEvidence(context: InterpretationContextV1, factPath: string) {
  const entry = context.evidenceIndex.find((candidate) => candidate.factPath === factPath)!;
  expect(entry, factPath).toBeDefined();
  return {
    evidenceId: entry.evidenceId,
    factPath: entry.factPath,
    canonicalIds: [...entry.canonicalIds],
    methodCardId: FAMILY_PROPERTY_CARD,
    claimRuleId: RULE,
    temporalLayer: entry.temporalLayer,
    provenanceRef: entry.provenanceRef,
  };
}

describe("final-review fix wave: structuralDiagnosis binding (real validator)", () => {
  it("P1 family_social/[parents]: a family-card structural block for relationship citing the spouse palace is rejected", async () => {
    const value = await prepare({ commonDomain: "family_social", domains: ["parents"] });
    const result = await realValidate(value, draftStructural(value, [block("relationship", [palaceEvidence(value.context, "ziwei.palace.spouse")])]));
    expect(result.valid).toBe(false);
    expect(codes(result)).toEqual(["REPORT_DOMAIN_TARGET_PALACE_MISSING"]);
  });

  it("P9 property_mobility/[property]: a family-card structural block citing the parents palace is rejected", async () => {
    const value = await prepare({ commonDomain: "property_mobility", domains: ["property"] });
    const result = await realValidate(value, draftStructural(value, [block("property", [palaceEvidence(value.context, "ziwei.palace.parents")])]));
    expect(result.valid).toBe(false);
    expect(codes(result)).toEqual(["REPORT_DOMAIN_TARGET_PALACE_MISSING", "REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK"]);
  });

  it("P5 family_social: a domain-analysis structural block for parents is REPORT_DOMAIN_METHOD_CARD_MISMATCH", async () => {
    const value = await prepare({ commonDomain: "family_social", domains: ["parents"] });
    const evidence = asCard(palaceEvidence(value.context, "ziwei.palace.parents"), DOMAIN_ANALYSIS_CARD, DOMAIN_ANALYSIS_RULE);
    const result = await realValidate(value, draftStructural(value, [{ ...block("parents", [evidence]), claimRuleId: DOMAIN_ANALYSIS_RULE }]));
    expect(result.valid).toBe(false);
    expect(codes(result)).toEqual(["REPORT_DOMAIN_METHOD_CARD_MISMATCH"]);
  });

  it("a family-card domain block citing a palace outside the target's network is rejected too", async () => {
    const value = await prepare({ commonDomain: "family_social", domains: ["siblings"] });
    const result = await realValidate(value, draft(value, [block("siblings", [
      palaceEvidence(value.context, "ziwei.palace.siblings"),
      palaceEvidence(value.context, "ziwei.palace.spouse"),
    ])]));
    expect(codes(result)).toEqual(["REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK"]);
  });

  for (const gender of ["M", "F"] as const) {
    it.each(PALACES)(`${gender} $domain: a structural block citing the target, its trine and opposite palaces and the Life-Body facts validates`, async ({ commonDomain, domain, palace }) => {
      const value = await prepare({ gender, commonDomain, domains: [domain] });
      const target = value.context.evidenceIndex.find((entry) =>
        /^palaces\[\d+\]\.palaceId$/.test(entry.factPath) && entry.canonicalIds.includes(palace as CanonicalId))!;
      const prefix = target.factPath.replace(/\.palaceId$/, "");
      const network = value.context.evidenceIndex
        .filter((entry) => entry.factPath === `${prefix}.oppositePalaceId` || entry.factPath.startsWith(`${prefix}.trinePalaceIds[`))
        .flatMap(({ canonicalIds }) => canonicalIds);
      expect(network).toHaveLength(3);
      const evidence = [
        palaceEvidence(value.context, palace),
        ...network.map((member) => palaceEvidence(value.context, member)),
        factEvidence(value.context, "lifePalaceId"),
        factEvidence(value.context, "bodyPalaceId"),
      ];
      const ok = await realValidate(value, draftStructural(value, [block(domain, evidence)]));
      expect(codes(ok)).toEqual([]);
      // The same network evidence in a domain block (one occurrence per report, so a separate report).
      const domainOnly = await realValidate(value, draft(value, [block(domain, evidence)]));
      expect(codes(domainOnly)).toEqual([]);
    });
  }

  it.each([
    ["relationship_partnership", "relationship", "ziwei.palace.spouse"],
    ["career_authority", "career", "ziwei.palace.career"],
  ] as const)("a domain-analysis structural block for %s is unaffected", async (commonDomain, domain, palace) => {
    const value = await prepare({ commonDomain, domains: [domain] });
    const evidence = asCard(palaceEvidence(value.context, palace), DOMAIN_ANALYSIS_CARD, DOMAIN_ANALYSIS_RULE);
    const result = await realValidate(value, draftStructural(value, [{ ...block(domain, [evidence]), claimRuleId: DOMAIN_ANALYSIS_RULE }]));
    expect(codes(result)).toEqual([]);
  });
});

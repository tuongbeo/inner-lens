import { readFileSync } from "node:fs";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { ZIWEI_EXTENDED_DOMAIN_PALACE } from "../../src/interpretation/domain-palace-map.js";
import type { CommonDomain } from "../../src/interpretation/domain-taxonomy.js";
import { COMMON_DOMAINS } from "../../src/interpretation/routing.js";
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
 *
 * Deactivation (ruling R-19): ziwei.method.family-property-domain.v1 is unavailable again after a blind
 * review of its live text, and ZIWEI_EXTENDED_DOMAIN_PALACE is empty. Every assertion below that pinned the
 * active card is converted to its deactivated counterpart, mirroring the unavailable Bazi family card
 * (test/e2e/bazi-family-scope.test.ts): the card is planned, unavailable, only for family_social and
 * property_mobility, with the verbatim "Method ... is unavailable." scaffold line, and any block citing it
 * is rejected with METHOD_CARD_UNAVAILABLE. The card-bound target-palace and network rules stay in the code but
 * are inert where they depend on the (now empty) extended map; the S4 precedence rule uses a static
 * extension-domain set and still applies.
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

/**
 * Codes of one domain block citing the unavailable card (R-19), in validator order: exactly the codes of the
 * Bazi analog (an unavailable bazi.method.family-structure.v1 block under family_social). METHOD_CARD_UNAVAILABLE
 * is the deciding one; the claim rule is absent from the manifest (METHOD_CLAIM_OWNER_MISMATCH) and the card
 * opens no temporal layer (TEMPORAL_LAYER_UNAVAILABLE). The family-card target-palace and network branches are
 * skipped while the card is not active in the prepared plan, so no REPORT_DOMAIN_TARGET_PALACE_MISSING.
 */
const UNAVAILABLE_CARD_CODES = [
  "METHOD_CARD_UNAVAILABLE",
  "METHOD_CLAIM_OWNER_MISMATCH",
  "TEMPORAL_LAYER_UNAVAILABLE",
];

describe("wave 2a after R-19: each of the six palaces prepares with the unavailable extension card (E1, E5, U4)", () => {
  for (const gender of ["M", "F"] as const) {
    for (const language of ["vi", "en"] as const) {
      it.each(PALACES)(`${gender}/${language} $commonDomain + domains:[$domain]`, async ({ commonDomain, domain }) => {
        const { context } = await prepare({ gender, language, commonDomain, domains: [domain] });
        expect(planEntry(context)?.status).toBe("unavailable");
        const limitations = context.reportScaffold.limitations;
        expect(limitations).toContain(DOMAIN_LIMITATIONS[commonDomain]![language]);
        // Unmapped again: no mapping-review limitation; the verbatim unavailable line, exactly once.
        expect(limitations).not.toContain(MAPPING_REVIEW_LIMITATION[language]);
        expect(limitations.filter((line) => line === FAMILY_PROPERTY_UNAVAILABLE_LINE)).toHaveLength(1);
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

describe("wave 2a after R-19: method plan scoping of the unavailable extension card", () => {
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
    expect(context.reportScaffold.limitations.join("\n")).not.toContain(FAMILY_PROPERTY_CARD);
  });

  /** Ziwei method domain per common domain; specific_decision_event has none, so career is used (as in the Bazi test). */
  const ZIWEI_DOMAIN: Record<CommonDomain, string> = {
    self_operating_style: "life",
    career_authority: "career",
    wealth_resources: "wealth",
    relationship_partnership: "relationship",
    health_vitality: "health",
    family_social: "social",
    property_mobility: "mobility",
    specific_decision_event: "career",
    inner_life_leisure: "inner_life_leisure",
  };

  for (const commonDomain of [...COMMON_DOMAINS, undefined]) {
    const scoped = commonDomain === "family_social" || commonDomain === "property_mobility";
    it(`every common domain: ${String(commonDomain)} ${scoped ? "plans the card unavailable with its limitation" : "plans no card and no limitation"}`, async () => {
      const { context } = await prepare({ commonDomain, domains: [commonDomain === undefined ? "career" : ZIWEI_DOMAIN[commonDomain]] });
      if (scoped) {
        expect(planEntry(context)?.status).toBe("unavailable");
        expect(context.reportScaffold.limitations).toContain(FAMILY_PROPERTY_UNAVAILABLE_LINE);
      } else {
        expect(planEntry(context)).toBeUndefined();
        expect(context.reportScaffold.limitations).not.toContain(FAMILY_PROPERTY_UNAVAILABLE_LINE);
      }
    });
  }

  it("citing the card in a career reading is rejected as outside the plan", async () => {
    const value = await prepare({ commonDomain: "career_authority", domains: ["career"] });
    const result = await validate(value, draft(value, [{ ...block("career", [palaceEvidence(value.context, "ziwei.palace.career")]) }]));
    expect(result.valid).toBe(false);
    expect(codes(result)).toContain("METHOD_SCHOOL_MISMATCH");
  });
});

describe("wave 2a after R-19: report validation on the requested palace", () => {
  for (const gender of ["M", "F"] as const) {
    it.each(PALACES)(`${gender} $domain: a block citing its target palace is METHOD_CARD_UNAVAILABLE; the sample passes the forbidden-phrase lint`, async ({ commonDomain, domain, palace }) => {
      const value = await prepare({ gender, commonDomain, domains: [domain] });
      const report = draft(value, [block(domain, [palaceEvidence(value.context, palace)])]);
      const result = await validate(value, report);
      expect(result.valid).toBe(false);
      expect(codes(result)).toEqual(UNAVAILABLE_CARD_CODES);
      expect(findForbiddenPhrases(JSON.stringify(report.domainAnalysis))).toEqual([]);
    });

    it.each(PALACES)(`${gender} $domain: a block citing only another palace is rejected the same way`, async ({ commonDomain, domain, palace }) => {
      const value = await prepare({ gender, commonDomain, domains: [domain] });
      const other = PALACES.find((candidate) => candidate.palace !== palace)!.palace;
      const result = await validate(value, draft(value, [block(domain, [palaceEvidence(value.context, other)])]));
      expect(result.valid).toBe(false);
      expect(codes(result)).toEqual(UNAVAILABLE_CARD_CODES);
    });
  }

  it("a block for an unrequested method domain (foo) is REPORT_DOMAIN_UNREQUESTED and METHOD_CARD_UNAVAILABLE", async () => {
    const value = await prepare({ commonDomain: "family_social", domains: ["siblings"] });
    const result = await validate(value, draft(value, [block("foo", [palaceEvidence(value.context, "ziwei.palace.siblings")])]));
    expect(result.valid).toBe(false);
    expect(codes(result)).toContain("REPORT_DOMAIN_UNREQUESTED");
    expect(codes(result)).toContain("METHOD_CARD_UNAVAILABLE");
  });

  it("several chosen relationships: every block citing the card is rejected, bound or swapped", async () => {
    const value = await prepare({ commonDomain: "family_social", domains: ["siblings", "parents"] });
    const bound = await validate(value, draft(value, [
      block("siblings", [palaceEvidence(value.context, "ziwei.palace.siblings")], 1),
      block("parents", [palaceEvidence(value.context, "ziwei.palace.parents")], 2),
    ]));
    expect(bound.valid).toBe(false);
    expect(codes(bound).filter((code) => code === "METHOD_CARD_UNAVAILABLE")).toHaveLength(2);
    const swapped = await validate(value, draft(value, [
      block("siblings", [palaceEvidence(value.context, "ziwei.palace.parents")], 1),
      block("parents", [palaceEvidence(value.context, "ziwei.palace.siblings")], 2),
    ]));
    // The swap changes nothing: with the extended map empty the 4-palace network rule is inert, so the
    // codes equal those of the bound pair (no REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK).
    expect(codes(swapped)).toEqual(codes(bound));
    expect(codes(swapped)).not.toContain("REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK");
  });
});

describe("wave 2a after R-19: a general family_social question (E6)", () => {
  it("plans the card unavailable, forces no method domain, and rejects any block citing it", async () => {
    const value = await prepare({ commonDomain: "family_social", domains: ["family_social"] });
    expect(planEntry(value.context)?.status).toBe("unavailable");
    expect(value.context.readingContract.domains).toEqual(["family_social"]);
    for (const palace of ["ziwei.palace.friends", "ziwei.palace.property"]) {
      const result = await validate(value, draft(value, [block("family_social", [palaceEvidence(value.context, palace)])]));
      expect(result.valid, palace).toBe(false);
      expect(codes(result), palace).toEqual(UNAVAILABLE_CARD_CODES);
    }
  });

  it("the ask-which-relationship instruction stays in the card text but is not shipped in the generated method pack", () => {
    const card = readFileSync(join(root, "standards/method-cards/ziwei/family-property-domain-v1.yaml"), "utf8");
    const pack = readFileSync(join(root, "skills/interpret-ziwei/references/method-pack.md"), "utf8");
    expect(card).toContain("hỏi lại quan hệ nào");
    // R-19 follow-up (b): the unavailable card is header-only in the pack (blocking finding B2 lives in this instruction).
    expect(pack).not.toContain("hỏi lại quan hệ nào");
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

describe("fix round 1 after R-19: a family/property card block is rejected as unavailable (real validator)", () => {
  it.each([
    ["(a) family_social, domains [foo], block foo citing the spouse palace", "family_social", "foo", "ziwei.palace.spouse"],
    ["(b) family_social, domains [career], block career citing the career palace", "family_social", "career", "ziwei.palace.career"],
    ["(c) property_mobility, domains [siblings], block siblings citing the siblings palace", "property_mobility", "siblings", "ziwei.palace.siblings"],
  ] as const)("%s is exactly the unavailable-card codes (no target-palace code)", async (_label, commonDomain, domain, palace) => {
    const value = await prepare({ commonDomain, domains: [domain] });
    const result = await realValidate(value, draft(value, [block(domain, [palaceEvidence(value.context, palace)])]));
    expect(result.valid).toBe(false);
    expect(codes(result)).toEqual(UNAVAILABLE_CARD_CODES);
  });

  it("an unrequested domain on a family card block is still REPORT_DOMAIN_UNREQUESTED", async () => {
    const value = await prepare({ commonDomain: "family_social", domains: ["siblings"] });
    const result = await realValidate(value, draft(value, [block("foo", [palaceEvidence(value.context, "ziwei.palace.siblings")])]));
    expect(codes(result)).toContain("REPORT_DOMAIN_UNREQUESTED");
    expect(codes(result)).toContain("METHOD_CARD_UNAVAILABLE");
  });

  it("the formerly legitimate blocks are all rejected: siblings citing siblings, family_social citing any family palace, property_mobility citing travel", async () => {
    const siblings = await prepare({ commonDomain: "family_social", domains: ["siblings"] });
    expect(codes(await realValidate(siblings, draft(siblings, [block("siblings", [palaceEvidence(siblings.context, "ziwei.palace.siblings")])]))))
      .toEqual(UNAVAILABLE_CARD_CODES);
    const general = await prepare({ commonDomain: "family_social", domains: ["family_social"] });
    for (const palace of ["ziwei.palace.siblings", "ziwei.palace.children", "ziwei.palace.parents", "ziwei.palace.friends"]) {
      expect(codes(await realValidate(general, draft(general, [block("family_social", [palaceEvidence(general.context, palace)])]))), palace)
        .toEqual(UNAVAILABLE_CARD_CODES);
    }
    const property = await prepare({ commonDomain: "property_mobility", domains: ["property_mobility"] });
    expect(codes(await realValidate(property, draft(property, [block("property_mobility", [palaceEvidence(property.context, "ziwei.palace.travel")])]))))
      .toEqual(UNAVAILABLE_CARD_CODES);
  });
});

/**
 * S4 precedence after R-19 (owner decision): isZiweiExtensionDomain uses the static ZIWEI_EXTENSION_DOMAINS set,
 * not ZIWEI_EXTENDED_DOMAIN_PALACE, so a ziwei.method.domain-analysis.v1 block (domainAnalysis or
 * structuralDiagnosis) carrying an extension domain is REPORT_DOMAIN_METHOD_CARD_MISMATCH whatever the map and
 * whatever the reading's commonDomain (including none), while the family/property card stays unavailable.
 */
const EXTENSION_DOMAIN_PALACE: readonly (readonly [string, string])[] = [
  ["siblings", "ziwei.palace.siblings"],
  ["children", "ziwei.palace.children"],
  ["parents", "ziwei.palace.parents"],
  ["social", "ziwei.palace.friends"],
  ["mobility", "ziwei.palace.travel"],
  ["property", "ziwei.palace.property"],
  ["family_social", "ziwei.palace.parents"],
  ["property_mobility", "ziwei.palace.travel"],
];
const S4_COMMON_DOMAINS: readonly (CommonDomain | undefined)[] = ["family_social", "property_mobility", "career_authority", "relationship_partnership", undefined];

describe("S4 precedence after R-19: restored by the static extension-domain set (real validator)", () => {
  for (const section of ["domainAnalysis", "structuralDiagnosis"] as const) {
    for (const commonDomain of S4_COMMON_DOMAINS) {
      it.each(EXTENSION_DOMAIN_PALACE)(`${section}, commonDomain ${String(commonDomain)}: a domain-analysis block for %s is exactly REPORT_DOMAIN_METHOD_CARD_MISMATCH`, async (domain, palace) => {
        const value = await prepare({ commonDomain, domains: [domain] });
        const evidence = asCard(palaceEvidence(value.context, palace), DOMAIN_ANALYSIS_CARD, DOMAIN_ANALYSIS_RULE);
        const blocks = [{ ...block(domain, [evidence]), claimRuleId: DOMAIN_ANALYSIS_RULE }];
        const report = section === "domainAnalysis" ? draft(value, blocks) : draftStructural(value, blocks);
        const result = await realValidate(value, report);
        expect(result.valid).toBe(false);
        expect(codes(result)).toEqual(["REPORT_DOMAIN_METHOD_CARD_MISMATCH"]);
        expect(result.errors[0]!.path).toBe(`/report/${section}/0/domain`);
      });
    }
  }

  it("a family-card block is not additionally flagged by the S4 branch (exact unavailable-card codes)", async () => {
    for (const section of ["domainAnalysis", "structuralDiagnosis"] as const) {
      const value = await prepare({ commonDomain: "family_social", domains: ["siblings"] });
      const blocks = [block("siblings", [palaceEvidence(value.context, "ziwei.palace.siblings")])];
      const result = await realValidate(value, section === "domainAnalysis" ? draft(value, blocks) : draftStructural(value, blocks));
      expect(codes(result), section).toEqual(UNAVAILABLE_CARD_CODES);
    }
  });

  it("a block mixing family-card and domain-analysis evidence on an extension domain is also MISMATCH", async () => {
    const value = await prepare({ commonDomain: "family_social", domains: ["siblings"] });
    const mixed = block("siblings", [
      palaceEvidence(value.context, "ziwei.palace.siblings"),
      asCard(palaceEvidence(value.context, "ziwei.palace.siblings"), DOMAIN_ANALYSIS_CARD, DOMAIN_ANALYSIS_RULE),
    ]);
    const result = await realValidate(value, draft(value, [mixed]));
    expect(result.valid).toBe(false);
    expect(codes(result)).toContain("REPORT_DOMAIN_METHOD_CARD_MISMATCH");
    expect(codes(result)).toContain("METHOD_CARD_UNAVAILABLE");
  });

  it("a health_vitality domain-analysis block for health is not MISMATCH", async () => {
    const value = await prepare({ commonDomain: "health_vitality", domains: ["health"] });
    const evidence = asCard(palaceEvidence(value.context, "ziwei.palace.health"), DOMAIN_ANALYSIS_CARD, DOMAIN_ANALYSIS_RULE);
    const result = await realValidate(value, draft(value, [{ ...block("health", [evidence]), claimRuleId: DOMAIN_ANALYSIS_RULE }]));
    expect(codes(result)).not.toContain("REPORT_DOMAIN_METHOD_CARD_MISMATCH");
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

describe("final-review fix wave after R-19: structuralDiagnosis binding (real validator)", () => {
  it("P1 family_social/[parents]: a family-card structural block for relationship citing the spouse palace is rejected", async () => {
    const value = await prepare({ commonDomain: "family_social", domains: ["parents"] });
    const result = await realValidate(value, draftStructural(value, [block("relationship", [palaceEvidence(value.context, "ziwei.palace.spouse")])]));
    expect(result.valid).toBe(false);
    expect(codes(result)).toEqual(UNAVAILABLE_CARD_CODES);
  });

  it("P9 property_mobility/[property]: a family-card structural block citing the parents palace is rejected (network rule inert)", async () => {
    const value = await prepare({ commonDomain: "property_mobility", domains: ["property"] });
    const result = await realValidate(value, draftStructural(value, [block("property", [palaceEvidence(value.context, "ziwei.palace.parents")])]));
    expect(result.valid).toBe(false);
    expect(codes(result)).toEqual(UNAVAILABLE_CARD_CODES);
  });

  it("P5 family_social: a domain-analysis structural block for parents is REPORT_DOMAIN_METHOD_CARD_MISMATCH (static set)", async () => {
    const value = await prepare({ commonDomain: "family_social", domains: ["parents"] });
    const evidence = asCard(palaceEvidence(value.context, "ziwei.palace.parents"), DOMAIN_ANALYSIS_CARD, DOMAIN_ANALYSIS_RULE);
    const result = await realValidate(value, draftStructural(value, [{ ...block("parents", [evidence]), claimRuleId: DOMAIN_ANALYSIS_RULE }]));
    expect(result.valid).toBe(false);
    expect(codes(result)).toEqual(["REPORT_DOMAIN_METHOD_CARD_MISMATCH"]);
  });

  it("a family-card domain block citing a palace outside the target's network is rejected as unavailable (network rule inert)", async () => {
    const value = await prepare({ commonDomain: "family_social", domains: ["siblings"] });
    const result = await realValidate(value, draft(value, [block("siblings", [
      palaceEvidence(value.context, "ziwei.palace.siblings"),
      palaceEvidence(value.context, "ziwei.palace.spouse"),
    ])]));
    expect(result.valid).toBe(false);
    expect(codes(result)).toContain("METHOD_CARD_UNAVAILABLE");
    expect(codes(result)).not.toContain("REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK");
  });

  for (const gender of ["M", "F"] as const) {
    it.each(PALACES)(`${gender} $domain: a structural block citing the target, its trine and opposite palaces and the Life-Body facts is METHOD_CARD_UNAVAILABLE`, async ({ commonDomain, domain, palace }) => {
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
      const structural = await realValidate(value, draftStructural(value, [block(domain, evidence)]));
      expect(structural.valid).toBe(false);
      expect(codes(structural)).toContain("METHOD_CARD_UNAVAILABLE");
      // The same network evidence in a domain block (one occurrence per report, so a separate report).
      const domainOnly = await realValidate(value, draft(value, [block(domain, evidence)]));
      expect(domainOnly.valid).toBe(false);
      expect(codes(domainOnly)).toContain("METHOD_CARD_UNAVAILABLE");
    });
  }

  it.each([
    ["relationship_partnership", "relationship", "ziwei.palace.spouse"],
    ["career_authority", "career", "ziwei.palace.career"],
    ["wealth_resources", "wealth", "ziwei.palace.wealth"],
    ["self_operating_style", "life", "ziwei.palace.life"],
  ] as const)("a domain-analysis structural block for %s is unaffected", async (commonDomain, domain, palace) => {
    const value = await prepare({ commonDomain, domains: [domain] });
    const evidence = asCard(palaceEvidence(value.context, palace), DOMAIN_ANALYSIS_CARD, DOMAIN_ANALYSIS_RULE);
    const result = await realValidate(value, draftStructural(value, [{ ...block(domain, [evidence]), claimRuleId: DOMAIN_ANALYSIS_RULE }]));
    expect(codes(result)).toEqual([]);
  });
});

/**
 * R-19 follow-up (c): the family-card target-palace and network branches are skipped only while the card is not
 * active in the prepared plan. This simulates the active state in the test only: the Task 9 map is injected into
 * ZIWEI_EXTENDED_DOMAIN_PALACE and the prepared context's plan entry is marked active (seam validator). Only the
 * card-bound codes are compared, because the generated manifest still records the card unavailable.
 */
describe("simulated active state: the family-card branches stay live (seam validator)", () => {
  const CARD_BOUND = new Set(["REPORT_DOMAIN_TARGET_PALACE_MISSING", "REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK", "REPORT_DOMAIN_METHOD_CARD_MISMATCH"]);
  const registry = ZIWEI_EXTENDED_DOMAIN_PALACE as Record<string, unknown>;
  beforeEach(() => {
    registry.family_social = {
      siblings: "ziwei.palace.siblings", children: "ziwei.palace.children", parents: "ziwei.palace.parents", social: "ziwei.palace.friends",
    };
  });
  afterEach(() => { delete registry.family_social; });

  async function activePrepared(domains: string[]): Promise<Prepared> {
    const value = await prepare({ commonDomain: "family_social", domains });
    const context = structuredClone(value.context);
    const entry = context.methodPlan.find(({ methodCardId }) => methodCardId === FAMILY_PROPERTY_CARD)!;
    (entry as { status: string }).status = "active";
    return { ...value, context };
  }
  const cardBound = (result: { errors: readonly { code: string }[] }) => codes(result).filter((code) => CARD_BOUND.has(code));

  it("bound blocks raise no card-bound code; swapped blocks raise target-palace and network codes", async () => {
    const value = await activePrepared(["siblings", "parents"]);
    expect(cardBound(await validate(value, draft(value, [
      block("siblings", [palaceEvidence(value.context, "ziwei.palace.siblings")], 1),
      block("parents", [palaceEvidence(value.context, "ziwei.palace.parents")], 2),
    ])))).toEqual([]);
    expect(cardBound(await validate(value, draft(value, [
      block("siblings", [palaceEvidence(value.context, "ziwei.palace.parents")], 1),
      block("parents", [palaceEvidence(value.context, "ziwei.palace.siblings")], 2),
    ])))).toEqual([
      "REPORT_DOMAIN_TARGET_PALACE_MISSING", "REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK",
      "REPORT_DOMAIN_TARGET_PALACE_MISSING", "REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK",
    ]);
  });

  it("an unmapped method domain on a family-card block is REPORT_DOMAIN_TARGET_PALACE_MISSING", async () => {
    const value = await activePrepared(["career"]);
    expect(cardBound(await validate(value, draft(value, [block("career", [palaceEvidence(value.context, "ziwei.palace.career")])]))))
      .toEqual(["REPORT_DOMAIN_TARGET_PALACE_MISSING"]);
  });

  it("the same unmapped block with the card unavailable raises no card-bound code", async () => {
    const value = await prepare({ commonDomain: "family_social", domains: ["career"] });
    expect(cardBound(await validate(value, draft(value, [block("career", [palaceEvidence(value.context, "ziwei.palace.career")])]))))
      .toEqual([]);
  });
});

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
import { validateRuntimeReportForTest } from "../../src/interpretation/runtime/validate-runtime-report.js";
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
    expect(codes(swapped)).toEqual(["REPORT_DOMAIN_TARGET_PALACE_MISSING", "REPORT_DOMAIN_TARGET_PALACE_MISSING"]);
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

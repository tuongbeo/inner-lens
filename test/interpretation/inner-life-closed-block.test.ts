import { describe, expect, it } from "vitest";

import { findClosedBlockForbiddenPhrases } from "../support/forbidden-phrases.js";
import {
  CLOSED_BLOCK_TEXT,
  CLOSED_BLOCK_MISMATCH_CODE,
  INNER_LIFE_DOMAIN,
  type ClosedLanguage,
} from "../support/closed-block-2b.js";
import {
  closedBlock,
  codesOf,
  evidenceAt,
  fortunePrefix,
  fortuneStarEvidence,
  palaceIdEvidence,
  prepareZiwei,
  reportWith,
  validate,
  type Block,
  type ChartKey,
  type Prepared,
} from "../support/inner-life-helpers.js";

/**
 * Wave 2b validator contract (design 2026-11-27 sections 2a, 3, 4; approved M2, E1, E2). Real
 * prepareInterpretation and the real validateRuntimeReport (no seam, no mock). Charts are anonymized
 * (test/support/inner-life-fixture.ts). Expected text lives LITERALLY in test/support/closed-block-2b.ts.
 *
 * Planned names used as strings only: card ziwei.method.inner-life-structure.v1, rule
 * ziwei.claim.inner-life-structure.v1, code REPORT_CLOSED_BLOCK_MISMATCH. Everything here is red until the
 * enum value, the card, the scoping and the validator rule exist.
 *
 * Open decisions NOT pinned here: D4 (MINOR/MAJOR bump), E4 (wording of the professional-support sentence),
 * E5. Waiting on E4: any test of the support/refusal sentence inside SERVER_INSTRUCTIONS.
 */

const LANGUAGES: readonly ClosedLanguage[] = ["vi", "en"];
const RICH_CHARTS: readonly ChartKey[] = ["male", "female"];

const mismatch = (result: { errors: readonly { code: string; message: string }[] }) =>
  result.errors.filter(({ code }) => code === CLOSED_BLOCK_MISMATCH_CODE);

/** One character off: the final full stop becomes an exclamation mark. */
const oneCharOff = (text: string) => text.replace(/\.$/, "!");

describe.each(LANGUAGES)("closed block is valid in its exact form (%s)", (language) => {
  it.each(RICH_CHARTS)("%s chart: the exact block citing the major star(s) of Phúc Đức passes", async (chart) => {
    const value = await prepareZiwei({ chart, language });
    const block = closedBlock(value);
    expect((block.supportingEvidence as unknown[]).length).toBeGreaterThan(0);
    const result = await validate(value, reportWith(value, [block]));
    expect(codesOf(result)).toEqual([]);
    expect(result.valid).toBe(true);
  });

  it("the sample text itself passes the closed-block forbidden-phrase lint (limitation L exempt by name)", () => {
    const text = CLOSED_BLOCK_TEXT[language];
    expect(findClosedBlockForbiddenPhrases([text.centralFinding, text.mechanism, text.notApplicable].join("\n"))).toEqual([]);
  });
});

describe("palace without a major star (vô chính diệu)", () => {
  // Desired, reasonable behaviour (to be confirmed by the project owner if the existing validator forces otherwise):
  // by design the block carries no evidence when Phúc Đức holds no major star, and that is valid for an
  // exploratory block (the design lists this as a boundary case, section 3b / section 12).
  it.each(LANGUAGES)("%s: a block with empty supportingEvidence is valid", async (language) => {
    const value = await prepareZiwei({ chart: "acentricMale", language });
    expect(fortuneStarEvidence(value, "major")).toEqual([]);
    const result = await validate(value, reportWith(value, [closedBlock(value)]));
    expect(codesOf(result)).toEqual([]);
    expect(result.valid).toBe(true);
  });

  it("citing a minor or adjective star instead is REPORT_CLOSED_BLOCK_MISMATCH (E1: major stars only)", async () => {
    const value = await prepareZiwei({ chart: "acentricMale" });
    const cited = fortuneStarEvidence(value, "non-major");
    expect(cited.length).toBeGreaterThan(0);
    const result = await validate(value, reportWith(value, [closedBlock(value, { supportingEvidence: [cited[0]] })]));
    expect(result.valid).toBe(false);
    expect(codesOf(result)).toContain(CLOSED_BLOCK_MISMATCH_CODE);
  });
});

describe.each(LANGUAGES)("every deviation of the block is REPORT_CLOSED_BLOCK_MISMATCH (%s)", (language) => {
  const text = CLOSED_BLOCK_TEXT[language];
  const other = CLOSED_BLOCK_TEXT[language === "vi" ? "en" : "vi"];

  /** Field mutations; `quotes` are the correct sentences the error message must carry so the model can repair. */
  const fieldCases: readonly { name: string; override: Block; quotes: readonly string[] }[] = [
    { name: "centralFinding one char off", override: { centralFinding: oneCharOff(text.centralFinding) }, quotes: [text.centralFinding] },
    { name: "centralFinding in the other language", override: { centralFinding: other.centralFinding }, quotes: [text.centralFinding] },
    { name: "mechanism one char off", override: { mechanism: oneCharOff(text.mechanism) }, quotes: [text.mechanism] },
    { name: "favorableExpression one char off, adverse exact", override: { favorableExpression: oneCharOff(text.notApplicable) }, quotes: [text.notApplicable] },
    { name: "adverseExpression one char off, favorable exact", override: { adverseExpression: oneCharOff(text.notApplicable) }, quotes: [text.notApplicable] },
    { name: "favorable differs from adverse (both non-N)", override: { favorableExpression: "Bounded favorable.", adverseExpression: "Bounded adverse." }, quotes: [text.notApplicable] },
    { name: "favorable equals adverse but is not N", override: { favorableExpression: "Same sentence.", adverseExpression: "Same sentence." }, quotes: [text.notApplicable] },
    { name: "supportLevel moderate-support", override: { supportLevel: "moderate-support" }, quotes: [] },
    { name: "activationConditions not empty", override: { activationConditions: ["A condition."] }, quotes: [] },
    { name: "observableSignals not empty", override: { observableSignals: ["A signal."] }, quotes: [] },
    { name: "block limitations has an extra line", override: { limitations: [text.limitation, "Extra line."] }, quotes: [text.limitation] },
    { name: "block limitations is only L one char off", override: { limitations: [oneCharOff(text.limitation)] }, quotes: [text.limitation] },
    { name: "block limitations replaced by the other language", override: { limitations: [other.limitation] }, quotes: [text.limitation] },
  ];

  it.each(fieldCases)("$name", async ({ override, quotes }) => {
    const value = await prepareZiwei({ chart: "male", language });
    const result = await validate(value, reportWith(value, [closedBlock(value, override)]));
    expect(result.valid).toBe(false);
    const hits = mismatch(result);
    expect(hits.length, JSON.stringify(codesOf(result))).toBeGreaterThan(0);
    for (const quote of quotes) expect(hits.map(({ message }) => message).join("\n")).toContain(quote);
  });

  it("counterEvidence not empty", async () => {
    const value = await prepareZiwei({ chart: "male", language });
    const counter = fortuneStarEvidence(value, "major")[0]!;
    const result = await validate(value, reportWith(value, [closedBlock(value, { counterEvidence: [counter] })]));
    expect(result.valid).toBe(false);
    expect(codesOf(result)).toContain(CLOSED_BLOCK_MISMATCH_CODE);
  });
});

describe("report-level deviations of a report that carries the closed block", () => {
  async function setup() {
    const value = await prepareZiwei({ chart: "male", language: "vi" });
    return { value, block: closedBlock(value) };
  }
  const scenario = (branch: string) => ({ branch, triggers: [], signals: [], consequence: "Bounded.", mitigation: "Bounded.", evidenceClaimIds: ["inner-life-1"] });

  it("scenarios not empty", async () => {
    const { value, block } = await setup();
    const result = await validate(value, reportWith(value, [block], { scenarios: ["favorable", "base", "adverse"].map(scenario) }));
    expect(codesOf(result)).toContain(CLOSED_BLOCK_MISMATCH_CODE);
  });

  it("recommendations not empty", async () => {
    const { value, block } = await setup();
    const recommendations = ["leverage", "protect", "verify"].map((kind) => ({ kind, text: "Bounded step.", evidenceClaimIds: ["inner-life-1"] }));
    const result = await validate(value, reportWith(value, [block], { recommendations }));
    expect(codesOf(result)).toContain(CLOSED_BLOCK_MISMATCH_CODE);
  });

  it("timeline not empty", async () => {
    const { value, block } = await setup();
    const timeline = [{ window: "natal", layer: "natal", themes: [], conditions: [], clarity: "bounded", evidenceClaimIds: ["inner-life-1"] }];
    const result = await validate(value, reportWith(value, [block], { timeline }));
    expect(codesOf(result)).toContain(CLOSED_BLOCK_MISMATCH_CODE);
  });

  it("report-level limitations carry an extra line beyond the mandatory set", async () => {
    const { value, block } = await setup();
    const scaffold = value.context.reportScaffold.limitations;
    const result = await validate(value, reportWith(value, [block], { limitations: [...scaffold, "An extra free-text limitation."] }));
    expect(result.valid).toBe(false);
    expect(codesOf(result)).toContain(CLOSED_BLOCK_MISMATCH_CODE);
  });

  it("a block of another card in the same report", async () => {
    const value = await prepareZiwei({ chart: "male", language: "vi", domains: [INNER_LIFE_DOMAIN, "life"] });
    const otherCard = {
      ...closedBlock(value, {
        claimId: "life-1",
        claimRuleId: "ziwei.claim.domain-analysis.v1",
        domain: "life",
        supportingEvidence: [palaceIdEvidence(value, "ziwei.palace.life", "ziwei.method.domain-analysis.v1", "ziwei.claim.domain-analysis.v1")],
      }),
    };
    const result = await validate(value, reportWith(value, [closedBlock(value), otherCard]));
    expect(codesOf(result)).toContain(CLOSED_BLOCK_MISMATCH_CODE);
  });

  it("structuralDiagnosis not empty (no second path for the block)", async () => {
    const { value, block } = await setup();
    // The only block sits in structuralDiagnosis instead of domainAnalysis.
    const result = await validate(value, reportWith(value, [], { structuralDiagnosis: [block] }));
    expect(codesOf(result)).toContain(CLOSED_BLOCK_MISMATCH_CODE);
  });
});

describe("evidence is only the major stars of the Phúc Đức palace itself (E1, E2)", () => {
  // Design section 10 names REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK (reused with network = {target palace}) for another
  // palace's id; the Task 3 brief names REPORT_CLOSED_BLOCK_MISMATCH for every evidence deviation. Either code is
  // accepted for evidence outside the target palace; the decision is reported to the project owner.
  const EVIDENCE_REJECTION = [CLOSED_BLOCK_MISMATCH_CODE, "REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK"];

  async function rejected(value: Prepared, evidence: unknown[], expected: readonly string[]) {
    const result = await validate(value, reportWith(value, [closedBlock(value, { supportingEvidence: evidence })]));
    expect(result.valid).toBe(false);
    expect(codesOf(result).some((code) => expected.includes(code)), JSON.stringify(codesOf(result))).toBe(true);
  }

  it.each(["wealth", "spouse", "travel", "friends"])("the id of palace %s as the only evidence", async (name) => {
    const value = await prepareZiwei({ chart: "male" });
    await rejected(value, [palaceIdEvidence(value, `ziwei.palace.${name}`)], EVIDENCE_REJECTION);
  });

  it("a major star plus the palace id of another palace", async () => {
    const value = await prepareZiwei({ chart: "male" });
    await rejected(value, [...fortuneStarEvidence(value, "major"), palaceIdEvidence(value, "ziwei.palace.wealth")], EVIDENCE_REJECTION);
  });

  it("the opposite or trine member ids carried by Phúc Đức's own facts (network is dropped)", async () => {
    const value = await prepareZiwei({ chart: "male" });
    const prefix = fortunePrefix(value);
    await rejected(value, [evidenceAt(value.context, `${prefix}.oppositePalaceId`)], EVIDENCE_REJECTION);
    await rejected(value, [evidenceAt(value.context, `${prefix}.trinePalaceIds[0]`)], EVIDENCE_REJECTION);
  });

  it("a major star of another palace", async () => {
    const value = await prepareZiwei({ chart: "male" });
    const profile = value.canonicalResult as unknown as { palaces: { palaceId: string; stars: { typeId: string }[] }[] };
    const palaceAt = profile.palaces.findIndex(({ palaceId, stars }) =>
      palaceId !== "ziwei.palace.fortune" && stars.some(({ typeId }) => typeId === "ziwei.star-type.major"));
    expect(palaceAt, "fixture: some other palace has a major star").toBeGreaterThanOrEqual(0);
    const starAt = profile.palaces[palaceAt]!.stars.findIndex(({ typeId }) => typeId === "ziwei.star-type.major");
    await rejected(value, [evidenceAt(value.context, `palaces[${palaceAt}].stars[${starAt}].starId`)], EVIDENCE_REJECTION);
  });

  it("a non-major star of Phúc Đức itself", async () => {
    const value = await prepareZiwei({ chart: "male" });
    await rejected(value, [fortuneStarEvidence(value, "non-major")[0]], [CLOSED_BLOCK_MISMATCH_CODE]);
  });

  it("the brightness of the major star", async () => {
    const value = await prepareZiwei({ chart: "male" });
    const prefix = fortunePrefix(value);
    await rejected(value, [evidenceAt(value.context, `${prefix}.stars[0].brightnessId`)], [CLOSED_BLOCK_MISMATCH_CODE]);
  });

  it("a transformation (hóa) of a Phúc Đức star", async () => {
    const value = await prepareZiwei({ chart: "male" });
    const entry = value.context.evidenceIndex.find(({ factPath }) => factPath.startsWith(`${fortunePrefix(value)}.stars[`) && factPath.endsWith(".transformationId"));
    expect(entry, "fixture: a Phúc Đức star carries a transformation").toBeDefined();
    await rejected(value, [evidenceAt(value.context, entry!.factPath)], [CLOSED_BLOCK_MISMATCH_CODE]);
  });
});

describe("citing the card outside inner_life_leisure is METHOD_SCHOOL_MISMATCH (H1)", () => {
  // Method domain per common domain; specific_decision_event has no Ziwei method domain, so career is used.
  const CASES: readonly (readonly [string, string])[] = [
    ["career_authority", "career"],
    ["relationship_partnership", "relationship"],
    ["wealth_resources", "wealth"],
    ["self_operating_style", "life"],
    ["health_vitality", "health"],
    ["family_social", "social"],
    ["property_mobility", "mobility"],
    ["specific_decision_event", "career"],
  ];

  it.each(CASES)("commonDomain %s", async (commonDomain, domain) => {
    const value = await prepareZiwei({ chart: "male", commonDomain, domains: [domain] });
    const block = closedBlock(value, { domain });
    const result = await validate(value, reportWith(value, [block]));
    expect(result.valid).toBe(false);
    expect(codesOf(result)).toContain("METHOD_SCHOOL_MISMATCH");
  });

  it("no commonDomain at all", async () => {
    const value = await prepareZiwei({ chart: "male", commonDomain: undefined, domains: ["career"] });
    const result = await validate(value, reportWith(value, [closedBlock(value, { domain: "career" })]));
    expect(codesOf(result)).toContain("METHOD_SCHOOL_MISMATCH");
  });
});

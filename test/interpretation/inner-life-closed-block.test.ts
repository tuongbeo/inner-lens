import { describe, expect, it } from "vitest";

import { findClosedBlockForbiddenPhrases } from "../support/forbidden-phrases.js";
import {
  CLOSED_BLOCK_TEXT,
  CLOSED_BLOCK_MISMATCH_CODE,
  INNER_LIFE_DOMAIN,
  INNER_LIFE_RULE_ID,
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

  it("the sample text itself passes the closed-block forbidden-phrase lint (L needs no exemption)", () => {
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
  const messages = (result: { errors: readonly { code: string; message: string }[] }) => mismatch(result).map(({ message }) => message).join("\n");

  // Each report-level error names the offending section so the model can repair it; the limitations error carries the
  // exact mandatory set. (The brief asks for "câu mẫu hoặc tập limitations bắt buộc đúng"; sections with no sample
  // sentence of their own are pinned by section name.)
  it("scenarios not empty", async () => {
    const { value, block } = await setup();
    const result = await validate(value, reportWith(value, [block], { scenarios: ["favorable", "base", "adverse"].map(scenario) }));
    expect(codesOf(result)).toContain(CLOSED_BLOCK_MISMATCH_CODE);
    expect(messages(result)).toContain("scenarios");
  });

  it("recommendations not empty", async () => {
    const { value, block } = await setup();
    const recommendations = ["leverage", "protect", "verify"].map((kind) => ({ kind, text: "Bounded step.", evidenceClaimIds: ["inner-life-1"] }));
    const result = await validate(value, reportWith(value, [block], { recommendations }));
    expect(codesOf(result)).toContain(CLOSED_BLOCK_MISMATCH_CODE);
    expect(messages(result)).toContain("recommendations");
  });

  it("timeline not empty", async () => {
    const { value, block } = await setup();
    const timeline = [{ window: "natal", layer: "natal", themes: [], conditions: [], clarity: "bounded", evidenceClaimIds: ["inner-life-1"] }];
    const result = await validate(value, reportWith(value, [block], { timeline }));
    expect(codesOf(result)).toContain(CLOSED_BLOCK_MISMATCH_CODE);
    expect(messages(result)).toContain("timeline");
  });

  it("report-level limitations carry an extra line: the error carries every mandatory line (header, L, mapping line)", async () => {
    const { value, block } = await setup();
    const scaffold = value.context.reportScaffold.limitations;
    const result = await validate(value, reportWith(value, [block], { limitations: [...scaffold, "An extra free-text limitation."] }));
    expect(result.valid).toBe(false);
    expect(codesOf(result)).toContain(CLOSED_BLOCK_MISMATCH_CODE);
    for (const line of scaffold) expect(messages(result)).toContain(line);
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
    const { block, value } = await setup();
    // The only block sits in structuralDiagnosis instead of domainAnalysis.
    const result = await validate(value, reportWith(value, [], { structuralDiagnosis: [block] }));
    expect(codesOf(result)).toContain(CLOSED_BLOCK_MISMATCH_CODE);
    expect(messages(result)).toContain("structuralDiagnosis");
  });

  // Default applied (brief item 6): one closed block per report. A second closed block with another claimId is rejected.
  it("two closed blocks in the same report (different claimId) are rejected", async () => {
    const { value, block } = await setup();
    const result = await validate(value, reportWith(value, [block, closedBlock(value, { claimId: "inner-life-2" })]));
    expect(result.valid).toBe(false);
    expect(codesOf(result)).toContain(CLOSED_BLOCK_MISMATCH_CODE);
  });
});

// Review 2b round 2 (S4): "has the block" versus "has no block" must not itself be a verdict, so an inner_life_leisure
// reading requires exactly one closed block; a model that cannot or will not emit it falls back to facts-only.
describe("an inner_life_leisure reading requires exactly one closed block", () => {
  it.each(LANGUAGES)("%s: domainAnalysis empty (the scaffold as handed out) is REPORT_CLOSED_BLOCK_MISMATCH", async (language) => {
    const value = await prepareZiwei({ chart: "male", language });
    const result = await validate(value, reportWith(value, []));
    expect(result.valid).toBe(false);
    expect(mismatch(result).map(({ message }) => message).join("\n")).toContain("exactly one closed block is required");
  });

  it("a vô chính diệu chart with an empty domainAnalysis is rejected the same way (no asymmetry between charts)", async () => {
    const value = await prepareZiwei({ chart: "acentricMale" });
    const result = await validate(value, reportWith(value, []));
    expect(mismatch(result).map(({ message }) => message).join("\n")).toContain("exactly one closed block is required");
  });
});

// Review 2b round 2 (B2): readingContract.domains is shown to the user, so it is closed too.
describe("readingContract.domains is exactly [inner_life_leisure] when the closed block is present", () => {
  const withDomains = (value: Prepared, domains: string[]): Prepared => ({
    ...value,
    context: { ...value.context, readingContract: { ...value.context.readingContract, domains } as never },
  });

  it("exactly [inner_life_leisure] passes", async () => {
    const value = await prepareZiwei({ chart: "male" });
    expect(codesOf(await validate(value, reportWith(value, [closedBlock(value)])))).toEqual([]);
  });

  it.each([
    ["an added free-text domain", [INNER_LIFE_DOMAIN, "tâm trạng tốt hay xấu"]],
    ["an added known domain", [INNER_LIFE_DOMAIN, "life"]],
    ["a repeated domain", [INNER_LIFE_DOMAIN, INNER_LIFE_DOMAIN]],
  ] as const)("%s is REPORT_CLOSED_BLOCK_MISMATCH and the message names the reason", async (_name, domains) => {
    const value = withDomains(await prepareZiwei({ chart: "male" }), [...domains]);
    const result = await validate(value, reportWith(value, [closedBlock(value)]));
    expect(mismatch(result).map(({ message }) => message).join("\n")).toMatch(/readingContract\.domains must be exactly \["inner_life_leisure"\]/);
  });
});

/**
 * The closed-block rule recognises a closed block by ANY of: claimRuleId = INNER_LIFE_RULE_ID, domain =
 * "inner_life_leisure", an evidence ref with methodCardId = the 2b card. Every case below carries a wrong
 * centralFinding, so a rule that recognised the block would reject it; each must be REPORT_CLOSED_BLOCK_MISMATCH.
 */
describe("the closed-block rule recognises the block by any single marker", () => {
  const WRONG = { centralFinding: "A free-text finding." };
  const OTHER_CARD = "ziwei.method.domain-analysis.v1";
  const OTHER_RULE = "ziwei.claim.domain-analysis.v1";

  it("(a) vô chính diệu chart, empty supportingEvidence, wrong centralFinding", async () => {
    const value = await prepareZiwei({ chart: "acentricMale" });
    const result = await validate(value, reportWith(value, [closedBlock(value, { ...WRONG, supportingEvidence: [] })]));
    expect(result.valid).toBe(false);
    expect(codesOf(result)).toContain(CLOSED_BLOCK_MISMATCH_CODE);
  });

  it("(b) domain inner_life_leisure but the evidence belongs to another card", async () => {
    const value = await prepareZiwei({ chart: "male" });
    const evidence = fortuneStarEvidence(value, "major", OTHER_CARD, OTHER_RULE);
    const result = await validate(value, reportWith(value, [closedBlock(value, { ...WRONG, claimRuleId: OTHER_RULE, supportingEvidence: evidence })]));
    expect(result.valid).toBe(false);
    expect(codesOf(result)).toContain(CLOSED_BLOCK_MISMATCH_CODE);
  });

  it("(c) commonDomain inner_life_leisure but block.domain is another domain (claim rule and evidence are the 2b card)", async () => {
    const value = await prepareZiwei({ chart: "male", domains: [INNER_LIFE_DOMAIN, "life"] });
    const result = await validate(value, reportWith(value, [closedBlock(value, { ...WRONG, domain: "life" })]));
    expect(result.valid).toBe(false);
    expect(codesOf(result)).toContain(CLOSED_BLOCK_MISMATCH_CODE);
  });

  it("(d) another claimRuleId but the evidence belongs to the 2b card", async () => {
    const value = await prepareZiwei({ chart: "male", domains: [INNER_LIFE_DOMAIN, "life"] });
    const result = await validate(value, reportWith(value, [closedBlock(value, { ...WRONG, domain: "life", claimRuleId: OTHER_RULE })]));
    expect(result.valid).toBe(false);
    expect(codesOf(result)).toContain(CLOSED_BLOCK_MISMATCH_CODE);
  });

  it("(e) claimRuleId is the 2b rule but the evidence belongs to another card", async () => {
    const value = await prepareZiwei({ chart: "male", domains: [INNER_LIFE_DOMAIN, "life"] });
    const evidence = fortuneStarEvidence(value, "major", OTHER_CARD, INNER_LIFE_RULE_ID);
    const result = await validate(value, reportWith(value, [closedBlock(value, { ...WRONG, domain: "life", claimRuleId: INNER_LIFE_RULE_ID, supportingEvidence: evidence })]));
    expect(result.valid).toBe(false);
    expect(codesOf(result)).toContain(CLOSED_BLOCK_MISMATCH_CODE);
  });
});

describe("evidence is only the starId of a major star of the Phúc Đức palace itself (E1, E2, S2)", () => {
  // Every violation of this card is REPORT_CLOSED_BLOCK_MISMATCH, including evidence of another palace.
  async function rejected(value: Prepared, evidence: unknown[], label = "") {
    const result = await validate(value, reportWith(value, [closedBlock(value, { supportingEvidence: evidence })]));
    expect(result.valid, label).toBe(false);
    expect(codesOf(result), label).toContain(CLOSED_BLOCK_MISMATCH_CODE);
  }

  it.each(["wealth", "spouse", "travel", "friends"])("the id of palace %s as the only evidence", async (name) => {
    const value = await prepareZiwei({ chart: "male" });
    await rejected(value, [palaceIdEvidence(value, `ziwei.palace.${name}`)]);
  });

  it("a major star plus the palace id of another palace", async () => {
    const value = await prepareZiwei({ chart: "male" });
    await rejected(value, [...fortuneStarEvidence(value, "major"), palaceIdEvidence(value, "ziwei.palace.wealth")]);
  });

  it("a major star of another palace", async () => {
    const value = await prepareZiwei({ chart: "male" });
    const profile = value.canonicalResult as unknown as { palaces: { palaceId: string; stars: { typeId: string }[] }[] };
    const palaceAt = profile.palaces.findIndex(({ palaceId, stars }) =>
      palaceId !== "ziwei.palace.fortune" && stars.some(({ typeId }) => typeId === "ziwei.star-type.major"));
    expect(palaceAt, "fixture: some other palace has a major star").toBeGreaterThanOrEqual(0);
    const starAt = profile.palaces[palaceAt]!.stars.findIndex(({ typeId }) => typeId === "ziwei.star-type.major");
    await rejected(value, [evidenceAt(value.context, `palaces[${palaceAt}].stars[${starAt}].starId`)]);
  });

  it("a non-major star of Phúc Đức itself (starId)", async () => {
    const value = await prepareZiwei({ chart: "male" });
    await rejected(value, [fortuneStarEvidence(value, "non-major")[0]]);
  });

  // S2: the only allowed evidence is palaces[F].stars[j].starId of a major star; every other fact of the palace is out.
  it.each([
    ["palaceId", (prefix: string) => `${prefix}.palaceId`],
    ["branchId", (prefix: string) => `${prefix}.branchId`],
    ["stemId", (prefix: string) => `${prefix}.stemId`],
    ["oppositePalaceId", (prefix: string) => `${prefix}.oppositePalaceId`],
    ["trinePalaceIds[0]", (prefix: string) => `${prefix}.trinePalaceIds[0]`],
    ["trinePalaceIds[1]", (prefix: string) => `${prefix}.trinePalaceIds[1]`],
    ["major star typeId", (prefix: string) => `${prefix}.stars[0].typeId`],
    ["major star scopeId", (prefix: string) => `${prefix}.stars[0].scopeId`],
    ["major star brightnessId", (prefix: string) => `${prefix}.stars[0].brightnessId`],
  ])("a fact of the palace itself: %s", async (_name, path) => {
    const value = await prepareZiwei({ chart: "male" });
    await rejected(value, [evidenceAt(value.context, path(fortunePrefix(value)))], _name);
  });

  it("any other indexed fact of the palace (full sweep: isLifePalace, isBodyPalace and whatever else is indexed)", async () => {
    const value = await prepareZiwei({ chart: "male" });
    const prefix = fortunePrefix(value);
    const majorStarIds = new Set(fortuneStarEvidence(value, "major").map(({ factPath }) => factPath));
    const others = value.context.evidenceIndex.filter(({ factPath }) => factPath.startsWith(`${prefix}.`) && !majorStarIds.has(factPath));
    expect(others.length).toBeGreaterThan(9);
    for (const entry of others) await rejected(value, [evidenceAt(value.context, entry.factPath)], entry.factPath);
  });

  // The transformation (hóa, here Hóa Kỵ) of a MINOR star: a fact of the palace that is not a major starId. Distinct
  // from the starId case above because transformationId is a different factPath.
  it("the transformation (Hóa Kỵ) carried by a minor star of the palace", async () => {
    const value = await prepareZiwei({ chart: "male" });
    const entry = value.context.evidenceIndex.find(({ factPath }) => factPath.startsWith(`${fortunePrefix(value)}.stars[`) && factPath.endsWith(".transformationId"));
    expect(entry, "fixture: a Phúc Đức star carries a transformation").toBeDefined();
    await rejected(value, [evidenceAt(value.context, entry!.factPath)]);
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

// S1 (project owner): the evidence is the FULL set of major stars of Phúc Đức: none when it has none, otherwise exactly
// every one (starId), no more, no fewer, no duplicates.
describe("supportingEvidence is the full set of the major stars of Phúc Đức", () => {
  const expectation = (result: { errors: readonly { code: string; message: string }[] }) => mismatch(result).map(({ message }) => message).join("\n");

  it("a chart with a major star and empty supportingEvidence is rejected, the message says how many are expected", async () => {
    const value = await prepareZiwei({ chart: "male" });
    const result = await validate(value, reportWith(value, [closedBlock(value, { supportingEvidence: [] })]));
    expect(result.valid).toBe(false);
    expect(codesOf(result)).toContain(CLOSED_BLOCK_MISMATCH_CODE);
    expect(expectation(result)).toContain("1 major star");
  });

  it("two major stars, one cited: rejected, the message says 2 are expected", async () => {
    const value = await prepareZiwei({ chart: "twoMajorMale" });
    const majors = fortuneStarEvidence(value, "major");
    expect(majors).toHaveLength(2);
    const result = await validate(value, reportWith(value, [closedBlock(value, { supportingEvidence: [majors[0]] })]));
    expect(result.valid).toBe(false);
    expect(expectation(result)).toContain("2 major stars");
  });

  it("two major stars, the same one cited twice: rejected by the closed-block rule", async () => {
    const value = await prepareZiwei({ chart: "twoMajorMale" });
    const majors = fortuneStarEvidence(value, "major");
    const result = await validate(value, reportWith(value, [closedBlock(value, { supportingEvidence: [majors[0], majors[0]] })]));
    expect(result.valid).toBe(false);
    expect(codesOf(result)).toContain(CLOSED_BLOCK_MISMATCH_CODE);
  });

  it.each(LANGUAGES)("two major stars, both cited: passes (%s)", async (language) => {
    const value = await prepareZiwei({ chart: "twoMajorMale", language });
    const result = await validate(value, reportWith(value, [closedBlock(value)]));
    expect(codesOf(result)).toEqual([]);
    expect(result.valid).toBe(true);
  });

  it("vô chính diệu with one non-major star cited is still rejected and the message says 0 are expected", async () => {
    const value = await prepareZiwei({ chart: "acentricMale" });
    const result = await validate(value, reportWith(value, [closedBlock(value, { supportingEvidence: [fortuneStarEvidence(value, "non-major")[0]] })]));
    expect(expectation(result)).toContain("0 major stars");
  });
});

/** Review 2b round 1 (S2): only a natal structure reading without a target period admits the closed block. */
describe("closed block admits only a structure reading without a target period", () => {
  const withContract = (value: Prepared, patch: Record<string, unknown>): Prepared => ({
    ...value,
    context: { ...value.context, readingContract: { ...value.context.readingContract, ...patch } as never },
  });

  it("the exact block in a structure reading (route structure) with targetPeriod null passes", async () => {
    const value = await prepareZiwei({ chart: "male" });
    expect(value.context.readingContract.route).toBe("structure");
    expect(codesOf(await validate(value, reportWith(value, [closedBlock(value)])))).toEqual([]);
  });

  it("route timing is REPORT_CLOSED_BLOCK_MISMATCH and the message names the reason", async () => {
    const value = withContract(await prepareZiwei({ chart: "male" }), { route: "timing" });
    const result = await validate(value, reportWith(value, [closedBlock(value)]));
    const hit = mismatch(result);
    expect(hit.length).toBeGreaterThan(0);
    expect(hit.map(({ message }) => message).join("\n")).toMatch(/route must be structure/);
  });

  it("a target period is REPORT_CLOSED_BLOCK_MISMATCH and the message names the reason", async () => {
    const targetPeriod = { start: "2027-01-01T00:00:00+07:00", end: "2028-01-01T00:00:00+07:00", granularity: "year" };
    const value = withContract(await prepareZiwei({ chart: "male" }), { targetPeriod });
    const result = await validate(value, reportWith(value, [closedBlock(value)]));
    expect(mismatch(result).map(({ message }) => message).join("\n")).toMatch(/targetPeriod must be null/);
  });

  it("an absent route stays valid (the field is optional)", async () => {
    const base = await prepareZiwei({ chart: "male" });
    const { route: _route, ...rest } = base.context.readingContract as unknown as Record<string, unknown>;
    const value: Prepared = { ...base, context: { ...base.context, readingContract: rest as never } };
    const result = await validate(value, reportWith(value, [closedBlock(value)]));
    expect(mismatch(result)).toEqual([]);
  });
});

// Branch review (S1): a contract whose domains contain inner_life_leisure is a closed reading even without commonDomain.
describe("domains containing inner_life_leisure make a closed reading even without commonDomain", () => {
  it.each(LANGUAGES)("%s: no commonDomain, domains [inner_life_leisure], scaffold without the block is REPORT_CLOSED_BLOCK_MISMATCH", async (language) => {
    const value = await prepareZiwei({ chart: "male", language, commonDomain: undefined, domains: [INNER_LIFE_DOMAIN] });
    expect(value.context.readingContract.commonDomain).toBeUndefined();
    const result = await validate(value, reportWith(value, []));
    expect(result.valid).toBe(false);
    expect(mismatch(result).map(({ message }) => message).join("\n")).toContain("exactly one closed block is required");
  });

  it("domains [inner_life_leisure, life] without commonDomain and without the block is also rejected", async () => {
    const value = await prepareZiwei({ chart: "male", commonDomain: undefined, domains: [INNER_LIFE_DOMAIN, "life"] });
    const result = await validate(value, reportWith(value, []));
    expect(mismatch(result).map(({ message }) => message).join("\n")).toMatch(/readingContract\.domains must be exactly/);
  });
});

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { BaziCalculator } from "../../src/calculators/bazi-calculator.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";
import { omdsCatalog } from "../../src/standards/catalog.js";
import { loadClaimRuleReviews } from "../../src/standards/claim-rule-review.js";

// Task 8 workflow clauses cite their approved claim-rule ID directly (e.g.
// `bazi.claim.ziping-structure-candidates.v1`); such an ID is real once it
// resolves to an approved record in `standards/reviews/**`, even though it
// is never a definition, school profile, method card, or dispute topic.
const approvedClaimRuleIds = new Set(
  loadClaimRuleReviews(process.cwd())
    .filter((record) => record.reviews.some(({ decision }) => decision === "approved"))
    .map((record) => record.claimRuleId as string),
);

const REVISION = "112a5d84cd1a001a0038cafca3be68d93e4c0cc9";
const ZIPING_SCHOOL_ID = parseCanonicalId("bazi.school.ziping-structure.v1");
const STRENGTH_SCHOOL_ID = parseCanonicalId("bazi.school.strength-balancing.v1");
const CLIMATE_SCHOOL_ID = parseCanonicalId("bazi.school.climate-adjustment.v1");
const DISPUTE_ID = parseCanonicalId("bazi.dispute.useful-god-concepts");
const DEFAULT_METHOD_IDS = [
  "bazi.method.verify-chart.v1",
  "bazi.method.seasonal-strength.v1",
  "bazi.method.ziping-structure.v1",
  "bazi.method.relations.v1",
  "bazi.method.domain-analysis.v1",
  "bazi.method.timing.v1",
  // Task 10A (career attribution plan): the attribution-catalog card joins the default profile.
  "bazi.method.career-attribution.v1",
  // Relationship attribution Task 7: the relationship attribution-catalog card joins it too.
  "bazi.method.relationship-attribution.v1",
  // Domain framework Phase 2 Task 18: the hand-written family_social card (unavailable until reviewed).
  "bazi.method.family-structure.v1",
] as const;
const OPT_IN_METHOD_IDS = [
  "bazi.method.strength-balancing.v1",
  "bazi.method.climate-adjustment.v1",
] as const;
const METHOD_IDS = [...DEFAULT_METHOD_IDS, ...OPT_IN_METHOD_IDS] as const;
const USEFUL_GOD_METHOD_IDS = [
  "bazi.method.useful-god.structure",
  "bazi.method.useful-god.balance",
  "bazi.method.useful-god.climate-adjustment",
  "bazi.method.useful-god.bridging",
] as const;
const VENDOR_ROOT = join(
  "standards",
  "vendor",
  "bazi",
  "jinchenma94-bazi-skill",
  REVISION,
);
const SOURCE_HASHES = {
  "SKILL.md": "cdc47a6a69965455da9c368498ad56f58db964ddbe848f46e6eca15146bf5dd4",
  "references/classical-texts.md": "c62267d5a7c8c252dcf07544397be144c8d1b5475241b050701b0a2b27ec59d3",
  "references/dayun-rules.md": "70e35df806e7d6ede9e3ab6524bd2088d3ce9ac8a8e8d6177c84abe0e2b03562",
  "references/shensha-table.md": "832da1c02ee67e804e6f15aae1fbdc047564d8222b703e8e8982f533652a9e4c",
  "references/shichen-table.md": "bcddb4c87d179d52ea15740c75edcfa2f99f89aef23bc5068fc88c87b4068768",
  "references/wuxing-tables.md": "167982bb7fd5ddc0f3dcfafe6ec377c92fa2d4bd90153b72c89d65888a7d419f",
} as const;

function resolvesInCatalog(value: string): boolean {
  const id = parseCanonicalId(value);
  if (approvedClaimRuleIds.has(id)) return true;
  for (const lookup of [
    () => omdsCatalog.getDefinition(id),
    () => omdsCatalog.getSchoolProfile(id),
    () => omdsCatalog.getMethodCard(id),
    () => omdsCatalog.getDispute(id),
  ]) {
    try {
      lookup();
      return true;
    } catch {
      // Try the next public catalog namespace.
    }
  }
  return false;
}

function normalizationRows(markdown: string): Array<{
  locator: string;
  decision: string;
  target: string;
  reason: string;
}> {
  return markdown.split(/\r?\n/).flatMap((line) => {
    if (!line.startsWith("| ") || line.includes("upstream locator") || /^\|\s*-+/.test(line)) {
      return [];
    }
    const cells = line.split("|").slice(1, -1).map((cell) => cell.trim().replace(/^`|`$/g, ""));
    if (cells.length !== 4) return [];
    const [locator, decision, target, reason] = cells;
    if (!locator || !decision || !target || !reason) return [];
    return [{ locator, decision, target, reason }];
  });
}

function parseLineLocator(locator: string): {
  relativePath: keyof typeof SOURCE_HASHES;
  start: number;
  end: number;
} {
  const match = /^(SKILL\.md|references\/[a-z-]+\.md)#L([1-9]\d*)-L([1-9]\d*)$/.exec(locator);
  if (match === null) throw new Error(`Invalid line locator ${locator}`);
  const relativePath = match[1] as keyof typeof SOURCE_HASHES;
  if (!Object.hasOwn(SOURCE_HASHES, relativePath)) {
    throw new Error(`Unknown vendored source path ${relativePath}`);
  }
  return { relativePath, start: Number(match[2]), end: Number(match[3]) };
}

function card(id: (typeof METHOD_IDS)[number]) {
  return omdsCatalog.getMethodCard(parseCanonicalId(id));
}

describe("Bazi school-aware method packs", () => {
  it("keeps exactly seven default cards and gives both opt-in profiles one executable card", () => {
    const ziping = omdsCatalog.getSchoolProfile(ZIPING_SCHOOL_ID);
    expect(ziping.prohibitedMixing).toEqual([
      "bazi.method.useful-god.balance",
      "bazi.method.useful-god.climate-adjustment",
      "bazi.method.useful-god.bridging",
    ]);
    expect(ziping.primaryMethods).toEqual(DEFAULT_METHOD_IDS);
    expect(omdsCatalog.listMethodCards({ system: "bazi", schoolProfileId: ziping.id })
      .map(({ id }) => id)).toEqual(DEFAULT_METHOD_IDS);

    const strength = omdsCatalog.getSchoolProfile(STRENGTH_SCHOOL_ID);
    expect(strength).toMatchObject({
      primaryMethods: ["bazi.method.strength-balancing.v1"],
      optionalMethods: [],
    });
    expect(omdsCatalog.listMethodCards({ system: "bazi", schoolProfileId: strength.id })
      .map(({ id }) => id)).toEqual(["bazi.method.strength-balancing.v1"]);

    const climate = omdsCatalog.getSchoolProfile(CLIMATE_SCHOOL_ID);
    expect(climate).toMatchObject({
      primaryMethods: ["bazi.method.climate-adjustment.v1"],
      optionalMethods: [],
    });
    expect(omdsCatalog.listMethodCards({ system: "bazi", schoolProfileId: climate.id })
      .map(({ id }) => id)).toEqual(["bazi.method.climate-adjustment.v1"]);
  });

  it("keeps opt-in source claims and prerequisites exact", () => {
    const strength = omdsCatalog.getSchoolProfile(STRENGTH_SCHOOL_ID);
    const assistanceSource = strength.sources.find(
      ({ locator }) => locator === "references/classical-texts.md#L61-L67",
    );
    expect(assistanceSource).toBeDefined();
    expect(assistanceSource!.note).not.toMatch(/flow/i);
    expect(assistanceSource!.note).toMatch(/root status.*unavailable/i);

    const climate = card("bazi.method.climate-adjustment.v1");
    expect(climate.requires).toEqual(expect.arrayContaining([
      "common.stem.jia", "common.stem.yi", "common.stem.bing", "common.stem.ding",
      "common.stem.wu", "common.stem.ji", "common.stem.geng", "common.stem.xin",
      "common.stem.ren", "common.stem.gui",
      "common.branch.zi", "common.branch.chou", "common.branch.yin", "common.branch.mao",
      "common.branch.chen", "common.branch.si", "common.branch.wu", "common.branch.wei",
      "common.branch.shen", "common.branch.you", "common.branch.xu", "common.branch.hai",
    ]));
  });

  it("selects default and opt-in method contexts against one immutable real Bazi result", async () => {
    const result = await new BaziCalculator().calculate({
      system: "bazi",
      birth: { birthDate: "2000-08-01", birthTime: "16:54", gender: "M" },
    });
    expect(result.schoolProfileId).toBe(ZIPING_SCHOOL_ID);

    const expectedPacks = [
      [ZIPING_SCHOOL_ID, DEFAULT_METHOD_IDS],
      [STRENGTH_SCHOOL_ID, ["bazi.method.strength-balancing.v1"]],
      [CLIMATE_SCHOOL_ID, ["bazi.method.climate-adjustment.v1"]],
    ] as const;
    for (const [selectedMethodSchoolProfileId, expectedIds] of expectedPacks) {
      const selected = omdsCatalog.selectMethodPack({
        calculationResult: result,
        selectedMethodSchoolProfileId,
      });
      expect(selected.context).toEqual({
        system: "bazi",
        calculationConventionSchoolProfileId: ZIPING_SCHOOL_ID,
        selectedMethodSchoolProfileId,
        selectedOptionalMethodIds: [],
      });
      expect(selected.schoolProfile.id).toBe(selectedMethodSchoolProfileId);
      expect(selected.methodCards.map(({ id }) => id)).toEqual(expectedIds);
      expect(selected.methodCards.every(({ schoolProfileId }) =>
        schoolProfileId === selectedMethodSchoolProfileId)).toBe(true);
      expect(Object.isFrozen(selected)).toBe(true);
      expect(Object.isFrozen(selected.context)).toBe(true);
      expect(result.schoolProfileId).toBe(ZIPING_SCHOOL_ID);
    }
    expect(card("bazi.method.verify-chart.v1").workflow.join(" ")).toContain(
      "selectedMethodSchoolProfileId === bazi.school.ziping-structure.v1",
    );

    const defaultIds = new Set(DEFAULT_METHOD_IDS);
    for (const selectedMethodSchoolProfileId of [STRENGTH_SCHOOL_ID, CLIMATE_SCHOOL_ID]) {
      const selected = omdsCatalog.selectMethodPack({
        calculationResult: result,
        selectedMethodSchoolProfileId,
      });
      expect(selected.methodCards.some(({ id }) => defaultIds.has(
        id as (typeof DEFAULT_METHOD_IDS)[number],
      ))).toBe(false);
    }

    expect(() => omdsCatalog.selectMethodPack({
      calculationResult: result,
      selectedMethodSchoolProfileId: parseCanonicalId("liuyao.school.jingfang-zengshan.v1"),
    })).toThrow("Selected method school profile system mismatch");

    expect(() => omdsCatalog.selectMethodPack({
      calculationResult: { ...result, schoolProfileId: STRENGTH_SCHOOL_ID },
      selectedMethodSchoolProfileId: CLIMATE_SCHOOL_ID,
    })).toThrow(
      "Calculation result school profile bazi.school.strength-balancing.v1 does not match omds.bazi-profile.v1",
    );
  });

  it("preserves the exact default workflow across the seven card boundaries", () => {
    const ziping = omdsCatalog.getSchoolProfile(ZIPING_SCHOOL_ID);
    expect(ziping.primaryMethods).toEqual(DEFAULT_METHOD_IDS);

    const workflow = DEFAULT_METHOD_IDS.flatMap((id) => {
      const methodCard = card(id);
      expect(methodCard.schoolProfileId).toBe(ZIPING_SCHOOL_ID);
      return methodCard.workflow;
    }).join(" ");
    const phases = [
      "verify pillars and time basis",
      "establish month command and seasonal Qi",
      "identify day-master support, control, output, and drain",
      "determine a structure candidate",
      "inspect climate adjustment and bridging as separate lenses",
      "inspect combinations, clashes, punishments, harm, and destruction",
      "synthesize the natal structure",
      "map only the requested domain",
      "apply the selected luck pillar before year activation",
      "present counter-indicators and limits",
    ];
    let previous = -1;
    for (const phase of phases) {
      const next = workflow.indexOf(phase);
      expect(next, `missing ordered phase: ${phase}`).toBeGreaterThan(previous);
      previous = next;
    }
  });

  it("makes every card substantive, executable from canonical facts, and explicitly bounded", () => {
    for (const id of METHOD_IDS) {
      const methodCard = card(id);
      const workflow = methodCard.workflow.join(" ");
      const categories = methodCard.safetyPolicy.prohibitedPractices.map(({ category }) => category);
      const protectedDomains = methodCard.safetyPolicy.protectedClaims.map(({ domain }) => domain);

      expect(methodCard.workflow.length, id).toBeGreaterThanOrEqual(6);
      expect(workflow.length, id).toBeGreaterThan(700);
      expect(methodCard.outputSections.length, id).toBeGreaterThanOrEqual(5);
      expect(methodCard.sources.length, id).toBeGreaterThanOrEqual(2);
      expect(workflow, id).toMatch(/counter|conflict|unresolved|unavailable|without|separate/i);
      expect(protectedDomains, id).toEqual(expect.arrayContaining(["medical", "legal", "financial", "death", "incarceration"]));
      expect(categories, id).toEqual(expect.arrayContaining([
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
      ]));
      expect(categories, id).toContain("personality-destiny-assertion");

      for (const requiredId of methodCard.requires) {
        expect(resolvesInCatalog(requiredId), `${id} has dangling requires ${requiredId}`).toBe(true);
      }
    }
  });

  it("encodes the mappings needed by Skills without claiming server-side conclusions", () => {
    const seasonal = card("bazi.method.seasonal-strength.v1").workflow.join(" ");
    for (const token of [
      "common.stem.jia=>common.element.wood+yang",
      "common.stem.gui=>common.element.water+yin",
      "common.branch.zi=>common.element.water",
      "common.branch.hai=>common.element.water",
      "SUPPORT_RESOURCE:=bazi.ten-god.direct-resource+bazi.ten-god.indirect-resource",
      "SUPPORT_PEER:=bazi.ten-god.friend+bazi.ten-god.rob-wealth",
      "OUTPUT_DRAIN:=bazi.ten-god.eating-god+bazi.ten-god.hurting-officer",
      "CONTROL_PRESSURE:=bazi.ten-god.direct-officer+bazi.ten-god.seven-killings",
      "CONTROLLED_WEALTH:=bazi.ten-god.direct-wealth+bazi.ten-god.indirect-wealth",
    ]) expect(seasonal, `missing seasonal mapping ${token}`).toContain(token);

    const structure = card("bazi.method.ziping-structure.v1").workflow.join(" ");
    for (const id of USEFUL_GOD_METHOD_IDS) expect(structure).toContain(id);
    for (const token of [
      "bazi.ten-god.direct-officer=>direct-officer-structure-candidate",
      "bazi.ten-god.hurting-officer=>hurting-officer-structure-candidate",
      "MONTH_HIDDEN_INVENTORY := month.hiddenStemIds.map",
      "month.tenGodIds[index + 1]",
      "bazi.method.useful-god.climate-adjustment=>prohibited-in-this-profile",
      "bazi.method.useful-god.bridging=>prohibited-and-no-selectable-school-profile",
    ]) expect(structure, `missing structure mapping ${token}`).toContain(token);
    expect(structure).not.toContain("BRIDGING_MAP");
    expect(structure).not.toMatch(/activate(?:d|s)? (?:the )?(?:climate|bridging) lens/i);

    const relations = card("bazi.method.relations.v1").workflow.join(" ");
    expect(relations).toContain("transformedElementId === null");
    expect(relations).toContain("associated element is metadata only");
    for (const id of [
      "bazi.relation.combination",
      "bazi.relation.clash",
      "bazi.relation.punishment",
      "bazi.relation.harm",
      "bazi.relation.destruction",
      "bazi.relation.stem-combination",
      "bazi.relation.branch-trine",
    ]) expect(relations).toContain(id);
    for (const token of [
      "DESTRUCTION_STATUS:=proposed",
      "absent from the pinned Jinchenma source",
      "cannot support a source-checked conclusion",
      "proposed-source-gap-relations",
    ]) expect(relations, `missing destruction boundary ${token}`).toContain(token);

    const timing = card("bazi.method.timing.v1").workflow.join(" ");
    expect(timing).toContain("BaziProfile.luckPillars");
    expect(timing).toContain("annual stemId and branchId are not emitted by BaziProfile");
    expect(timing).toContain("mark year activation unavailable");
    for (const token of [
      "PUNISHMENT_TRIPLES:=common.branch.yin+common.branch.si+common.branch.shen|common.branch.chou+common.branch.xu+common.branch.wei",
      "PUNISHMENT_PAIR:=common.branch.zi+common.branch.mao",
      "SELF_PUNISHMENTS:=common.branch.chen+common.branch.chen|common.branch.wu+common.branch.wu|common.branch.you+common.branch.you|common.branch.hai+common.branch.hai",
      "HARMS:=common.branch.zi+common.branch.wei|common.branch.chou+common.branch.wu|common.branch.yin+common.branch.si|common.branch.mao+common.branch.chen|common.branch.shen+common.branch.hai|common.branch.you+common.branch.xu",
      "COMPLETE_TRINES:=common.branch.shen+common.branch.zi+common.branch.chen|common.branch.hai+common.branch.mao+common.branch.wei|common.branch.yin+common.branch.wu+common.branch.xu|common.branch.si+common.branch.you+common.branch.chou",
      "COMPLETE_TRINE_ASSOCIATED_ELEMENTS:=common.branch.shen+common.branch.zi+common.branch.chen=>common.element.water|common.branch.hai+common.branch.mao+common.branch.wei=>common.element.wood|common.branch.yin+common.branch.wu+common.branch.xu=>common.element.fire|common.branch.si+common.branch.you+common.branch.chou=>common.element.metal",
      "natal:year",
      "luck:<step>",
      "year:<target>",
      "two distinct occurrence records",
      "enumerate every combination",
      "retain every competing match",
      "destruction is proposed and unsourced by Jinchenma",
      "LUCK_CANDIDATE_SCOPE:=occurrenceKeys includes luck:<step> and at least one natal:*",
      "YEAR_CANDIDATE_SCOPE:=occurrenceKeys includes year:<target> and at least one natal:*|luck:<step>",
      "PRE_YEAR_MATCH_KEY_SETS",
      "do not reclassify or duplicate an old occurrence-key set",
    ]) expect(timing, `missing timing rule ${token}`).toContain(token);

    const scopingCases = [
      ["pair", "luck-positive", "CASE_LUCK_PAIR_POSITIVE:=natal:year=zi+luck:<step>=chou=>include"],
      ["pair", "luck-unrelated", "CASE_LUCK_PAIR_NEGATIVE:=natal:year=zi+natal:month=chou+luck:<step>=mao=>exclude-old-natal-pair"],
      ["self-punishment", "luck-positive", "CASE_LUCK_SELF_POSITIVE:=natal:year=chen+luck:<step>=chen=>include"],
      ["self-punishment", "luck-unrelated", "CASE_LUCK_SELF_NEGATIVE:=natal:year=chen+natal:month=chen+luck:<step>=mao=>exclude-old-natal-self"],
      ["triple-punishment", "luck-positive", "CASE_LUCK_TRIPLE_POSITIVE:=natal:year=yin+natal:month=si+luck:<step>=shen=>include"],
      ["triple-punishment", "year-positive", "CASE_YEAR_TRIPLE_POSITIVE:=natal:year=yin+luck:<step>=si+year:<target>=shen=>include"],
      ["trine", "luck-positive", "CASE_LUCK_TRINE_POSITIVE:=natal:year=shen+natal:month=zi+luck:<step>=chen=>include"],
      ["trine", "year-positive", "CASE_YEAR_TRINE_POSITIVE:=natal:year=shen+luck:<step>=zi+year:<target>=chen=>include"],
      ["pair", "year-positive", "CASE_YEAR_PAIR_POSITIVE:=luck:<step>=zi+year:<target>=chou=>include"],
      ["self-punishment", "year-positive", "CASE_YEAR_SELF_POSITIVE:=natal:year=chen+year:<target>=chen=>include"],
      ["all", "year-unrelated", "CASE_YEAR_UNRELATED_NEGATIVE:=natal:year=zi+luck:<step>=chou+year:<target>=mao=>exclude-old-natal-luck-pair"],
    ] as const;
    for (const [family, caseName, token] of scopingCases) {
      expect(timing, `${family} ${caseName} timing scope is missing`).toContain(token);
    }
  });

  it("requires active luck and year occurrences in heavenly-stem control matches", () => {
    const timing = card("bazi.method.timing.v1");
    const workflow = timing.workflow.join(" ");

    expect(timing.requires).toContain("common.element.earth");
    for (const token of [
      "HEAVENLY_STEM_CONTROL_LOOKUP",
      "TIMING_STEM_ELEMENT_MAP:=common.stem.jia|common.stem.yi=>common.element.wood",
      "TIMING_CONTROL_CYCLE:=common.element.wood->common.element.earth",
      "no favorable or adverse label",
      "CASE_LUCK_STEM_CONTROL_POSITIVE:=natal:year=common.stem.jia+luck:<step>=common.stem.wu=>include(controller=natal:year,controlled=luck:<step>)",
      "CASE_LUCK_STEM_CONTROL_UNRELATED_NEGATIVE:=natal:year=common.stem.jia+luck:<step>=common.stem.yi=>exclude-no-control",
      "CASE_YEAR_STEM_CONTROL_POSITIVE:=luck:<step>=common.stem.geng+year:<target>=common.stem.jia=>include(controller=luck:<step>,controlled=year:<target>)",
      "CASE_YEAR_STEM_CONTROL_UNRELATED_NEGATIVE:=natal:year=common.stem.jia+luck:<step>=common.stem.yi+year:<target>=common.stem.ren=>exclude-no-year-control",
    ]) expect(workflow, `missing heavenly-stem control rule ${token}`).toContain(token);
  });

  it("ships substantive standalone workflows for both opt-in useful-god profiles", () => {
    const strength = card("bazi.method.strength-balancing.v1");
    expect(strength.schoolProfileId).toBe(STRENGTH_SCHOOL_ID);
    const strengthWorkflow = strength.workflow.join(" ");
    for (const token of [
      "bazi.method.useful-god.balance",
      "SUPPORT_RESOURCE",
      "SUPPORT_PEER",
      "OUTPUT_DRAIN",
      "CONTROL_PRESSURE",
      "CONTROLLED_WEALTH",
      "qualitative",
      "unresolved",
      "selectedMethodSchoolProfileId === bazi.school.strength-balancing.v1",
      "calculationConventionSchoolProfileId === BaziProfile.schoolProfileId",
      "EXTREME_STRONG_CONDITION:=separately-established-reviewed",
      "EXTREME_STRONG=>OUTPUT_DRAIN and explicitly not CONTROL_PRESSURE",
      "Do not encode an extreme-weak candidate",
      "ordinary or mixed evidence=>unresolved",
    ]) expect(strengthWorkflow, `missing strength rule ${token}`).toContain(token);
    // The cited source (classical-texts.md#L71) gives no mapping from its extreme-weak clause to
    // resource or peer groups, so no extreme-weak candidate may be encoded (source-fidelity audit 2026-10-03).
    expect(strengthWorkflow).not.toContain("EXTREME_WEAK_CONDITION");
    expect(strengthWorkflow).not.toContain("EXTREME_WEAK=>SUPPORT_RESOURCE");
    expect(strengthWorkflow).not.toContain("predominates qualitatively");
    expect(strengthWorkflow).not.toContain(
      "BaziProfile.schoolProfileId === bazi.school.strength-balancing.v1",
    );

    const climate = card("bazi.method.climate-adjustment.v1");
    expect(climate.schoolProfileId).toBe(CLIMATE_SCHOOL_ID);
    const climateWorkflow = climate.workflow.join(" ");
    for (const token of [
      "bazi.method.useful-god.climate-adjustment",
      "summer fire strong=>inspect common.element.water",
      "winter water strong=>inspect common.element.fire",
      "common.stem.jia+common.branch.yin=>common.stem.bing then common.stem.gui",
      "common.stem.jia+common.branch.you=>common.stem.ding then common.stem.bing",
      "common.stem.geng+common.branch.zi=>common.stem.bing then common.stem.jia then common.stem.ding",
      "mapping unavailable",
      "do not extrapolate",
      "unresolved",
      "selectedMethodSchoolProfileId === bazi.school.climate-adjustment.v1",
      "calculationConventionSchoolProfileId === BaziProfile.schoolProfileId",
    ]) expect(climateWorkflow, `missing climate rule ${token}`).toContain(token);
    expect(climateWorkflow).not.toContain(
      "BaziProfile.schoolProfileId === bazi.school.climate-adjustment.v1",
    );
  });

  it("requires visible exposure for ordinary structures and maps every sourced condition", () => {
    const structure = card("bazi.method.ziping-structure.v1");
    const workflow = structure.workflow.join(" ");

    for (const token of [
      "ELIGIBLE_ORDINARY_CANDIDATES:=MONTH_HIDDEN_INVENTORY.filter(exposedAt.length > 0)",
      "ZERO_EXPOSURES=>ordinary-structure-unavailable",
      "ONE_EXPOSURE=>retain-that-candidate",
      "MULTIPLE_EXPOSURES=>retain-all-eligible-candidates+precedence-unresolved",
      "UNEXPOSED_HIDDEN_STEM=>inventory-only-not-ordinary-candidate",
      "CASE_ZERO_EXPOSED:=month-hidden[bazi.ten-god.direct-officer,bazi.ten-god.direct-wealth]+visible[]=>ordinary-structure-unavailable",
      "CASE_MAIN_UNEXPOSED_SECONDARY_EXPOSED:=month-hidden[main:bazi.ten-god.direct-officer,secondary:bazi.ten-god.direct-wealth]+visible[bazi.ten-god.direct-wealth]=>retain-secondary-direct-wealth-only",
      "CASE_MULTIPLE_EXPOSED:=month-hidden[main:bazi.ten-god.direct-officer,secondary:bazi.ten-god.direct-wealth]+visible[bazi.ten-god.direct-officer,bazi.ten-god.direct-wealth]=>retain-both-in-qiOrder+precedence-unresolved",
      "STRUCTURE_CONDITION_MAP",
      "bazi.ten-god.direct-officer=>support:bazi.ten-god.direct-resource|bazi.ten-god.indirect-resource,counter:bazi.ten-god.hurting-officer",
      "bazi.ten-god.seven-killings=>support:bazi.ten-god.eating-god|bazi.ten-god.direct-resource|bazi.ten-god.indirect-resource,counter:unavailable",
      "bazi.ten-god.direct-wealth|bazi.ten-god.indirect-wealth=>support:unavailable,counter:bazi.ten-god.friend|bazi.ten-god.rob-wealth",
      "bazi.ten-god.direct-resource=>support:unavailable,counter:unavailable",
      "bazi.ten-god.indirect-resource=>support:unavailable,counter:bazi.ten-god.eating-god",
      "bazi.ten-god.eating-god=>support:unavailable,counter:bazi.ten-god.indirect-resource",
      "bazi.ten-god.hurting-officer=>support:unavailable,counter:bazi.ten-god.direct-officer",
    ]) expect(workflow, `missing source-backed structure rule ${token}`).toContain(token);
  });

  it("separates hidden occurrences and assistance from unavailable root status", () => {
    const strength = card("bazi.method.strength-balancing.v1");
    const workflow = strength.workflow.join(" ");

    for (const token of [
      "DAY_MASTER_HIDDEN_OCCURRENCES:=hiddenStemId === dayMasterId",
      "PEER_RESOURCE_ASSISTANCE_OCCURRENCES:=tenGodId in SUPPORT_PEER|SUPPORT_RESOURCE",
      "ROOT_STATUS:=unavailable",
      "CASE_RESOURCE_ONLY_HIDDEN:=hiddenStem tenGodId in SUPPORT_RESOURCE=>assistance-evidence,not-root",
      "BaziProfile emits no reviewed root fact",
      "life-stage/root table is excluded",
    ]) expect(workflow, `missing root/assistance boundary ${token}`).toContain(token);
    expect(workflow).not.toContain("Build root evidence");
    expect(strength.outputSections).toEqual(expect.arrayContaining([
      "day-master-hidden-occurrences",
      "peer-resource-assistance",
      "root-status-unavailable",
    ]));

    const seasonal = card("bazi.method.seasonal-strength.v1").workflow.join(" ");
    expect(seasonal).toContain("ROOT_STATUS:=unavailable");
    expect(seasonal).not.toContain("roots outside the month branch");
  });

  it("defines and preserves visible and hidden Ten God occurrences, including duplicates", () => {
    for (const id of [
      "bazi.method.verify-chart.v1",
      "bazi.method.seasonal-strength.v1",
      "bazi.method.ziping-structure.v1",
      "bazi.method.domain-analysis.v1",
      "bazi.method.strength-balancing.v1",
    ] as const) {
      const workflow = card(id).workflow.join(" ");
      for (const token of [
        "NON_DAY_VISIBLE_TEN_GOD:=tenGodIds[0]",
        "NON_DAY_HIDDEN_TEN_GOD[index]:=tenGodIds[index+1]",
        "DAY_HIDDEN_TEN_GOD[index]:=tenGodIds[index]",
      ]) expect(workflow, `${id} missing occurrence convention ${token}`).toContain(token);
      expect(workflow, `${id} does not preserve duplicate occurrences`).toMatch(/preserve duplicate/i);
    }
  });

  it("uses exhaustive canonical domain evidence without an invented domain taxonomy", () => {
    const domain = card("bazi.method.domain-analysis.v1");
    const workflow = domain.workflow.join(" ");

    expect(workflow).toContain(
      "EXHAUSTIVE_CANONICAL_EVIDENCE:=all Ten God occurrence records+all emitted relationFacts",
    );
    expect(workflow).toContain("domain-specific Ten God taxonomy unavailable");
    expect(workflow).toContain("user-provided context");
    expect(workflow).not.toContain("DOMAIN_FACT_MAP");
    for (const inventedGroup of [
      "work-or-role=>",
      "resources-or-budget=>",
      "learning-or-craft=>",
      "collaboration-or-relationship=>",
    ]) expect(workflow).not.toContain(inventedGroup);
    expect(domain.sources.map(({ locator }) => locator)).not.toContain(
      "references/classical-texts.md#L75-L84",
    );
  });

  it("source-locks named procedural claims instead of validating citations syntactically only", () => {
    const rows = normalizationRows(
      readFileSync("standards/references/bazi/jinchenma94-normalization.md", "utf8"),
    );
    const rowsByLocator = new Map(rows.map((row) => [row.locator, row] as const));
    const claims = [
      {
        cardId: "bazi.method.ziping-structure.v1",
        claim: "ELIGIBLE_ORDINARY_CANDIDATES",
        locator: "references/classical-texts.md#L39-L45",
      },
      {
        cardId: "bazi.method.ziping-structure.v1",
        claim: "STRUCTURE_CONDITION_MAP",
        locator: "references/classical-texts.md#L39-L45",
      },
      {
        cardId: "bazi.method.ziping-structure.v1",
        claim: "DIRECT_OFFICER_ASSISTANT_PATTERN",
        locator: "references/classical-texts.md#L130-L149",
      },
      {
        cardId: "bazi.method.strength-balancing.v1",
        claim: "EXTREME_STRONG_CONDITION",
        locator: "references/classical-texts.md#L68-L71",
      },
      {
        cardId: "bazi.method.timing.v1",
        claim: "LUCK_CANDIDATE_SCOPE",
        locator: "references/dayun-rules.md#L86-L94",
      },
      {
        cardId: "bazi.method.timing.v1",
        claim: "HEAVENLY_STEM_CONTROL_LOOKUP",
        locator: "references/dayun-rules.md#L99-L99",
      },
      {
        cardId: "bazi.method.domain-analysis.v1",
        claim: "EXHAUSTIVE_CANONICAL_EVIDENCE",
        locator: "references/wuxing-tables.md#L100-L112",
      },
    ] as const;

    for (const claim of claims) {
      const methodCard = card(claim.cardId);
      expect(methodCard.workflow.join(" "), claim.claim).toContain(claim.claim);
      expect(methodCard.sources.map(({ locator }) => locator), claim.claim).toContain(claim.locator);
      expect(rowsByLocator.get(claim.locator), claim.claim).toMatchObject({
        decision: expect.stringMatching(/^(adopt-mechanical|adapt-procedure)$/),
      });
      expect(rowsByLocator.get(claim.locator)!.target.split(/,\s*/), claim.claim)
        .toContain(claim.cardId);
    }
  });

  it("records four parallel proposed useful-god positions with no winner or implicit default", () => {
    const dispute = omdsCatalog.getDispute(DISPUTE_ID);
    expect(dispute).toMatchObject({
      id: DISPUTE_ID,
      system: "bazi",
      status: "proposed",
      unresolved: true,
    });
    expect(dispute).not.toHaveProperty("winner");
    expect(dispute).not.toHaveProperty("ranking");
    expect(dispute).not.toHaveProperty("default");
    expect(dispute.positions).toHaveLength(4);
    expect(dispute.positions.map((position: { methodId: string }) => position.methodId)).toEqual(
      USEFUL_GOD_METHOD_IDS,
    );
    expect(dispute.positions.every((position: { status: string }) => position.status === "proposed"))
      .toBe(true);
    expect(Object.isFrozen(dispute)).toBe(true);
    expect(Object.isFrozen(dispute.positions)).toBe(true);
    for (const id of USEFUL_GOD_METHOD_IDS) {
      expect(omdsCatalog.getDefinition(parseCanonicalId(id))).toMatchObject({
        kind: "method-concept",
        status: "proposed",
      });
    }
  });

  it("attributes the plan-defined useful-god dispute without replacing following tendency", () => {
    const structure = card("bazi.method.ziping-structure.v1");
    const alternativesSource = structure.sources.find(
      ({ locator }) => locator === "references/classical-texts.md#L89-L93",
    );
    expect(alternativesSource).toBeDefined();
    expect(alternativesSource!.note).toMatch(/balance.*climate.*bridging/i);
    expect(alternativesSource!.note).toMatch(/structure.*separately sourced.*L130-L149/i);
    expect(alternativesSource!.note).toMatch(/following tendency.*unavailable/i);

    const methodSources = [
      ...[ZIPING_SCHOOL_ID, STRENGTH_SCHOOL_ID, CLIMATE_SCHOOL_ID]
        .flatMap((id) => omdsCatalog.getSchoolProfile(id).sources),
      ...USEFUL_GOD_METHOD_IDS
        .flatMap((id) => omdsCatalog.getDefinition(parseCanonicalId(id)).sources),
      ...METHOD_IDS.flatMap((id) => card(id).sources),
    ];
    expect(methodSources.map(({ locator }) => locator)).not.toContain(
      "references/classical-texts.md#L89-L95",
    );

    const rows = normalizationRows(
      readFileSync("standards/references/bazi/jinchenma94-normalization.md", "utf8"),
    );
    const rowsByLocator = new Map(rows.map((row) => [row.locator, row] as const));
    expect(rowsByLocator.get("references/classical-texts.md#L89-L93")).toMatchObject({
      decision: "separate-school",
      target: expect.stringContaining("bazi.method.ziping-structure.v1"),
      reason: expect.stringMatching(/balance.*climate.*bridging/i),
    });
    expect(rowsByLocator.get("references/classical-texts.md#L94-L94")).toMatchObject({
      decision: "separate-school",
      target: "unavailable-following-tendency-method",
    });
    expect(rowsByLocator.get("references/classical-texts.md#L130-L149")!.target.split(/,\s*/))
      .toContain("bazi.method.useful-god.structure");
  });

  it("resolves every school method dispute and card reference introduced by the pack", () => {
    const schools = [ZIPING_SCHOOL_ID, STRENGTH_SCHOOL_ID, CLIMATE_SCHOOL_ID]
      .map((id) => omdsCatalog.getSchoolProfile(id));
    for (const school of schools) {
      for (const id of [
        ...school.primaryMethods,
        ...school.optionalMethods,
        ...school.prohibitedMixing,
        ...school.disputes.map(({ topic }) => topic),
      ]) expect(resolvesInCatalog(id), `${school.id} has dangling reference ${id}`).toBe(true);
    }
    for (const id of [...METHOD_IDS, ...USEFUL_GOD_METHOD_IDS, DISPUTE_ID]) {
      expect(resolvesInCatalog(id), `unresolved pack identity ${id}`).toBe(true);
    }
    for (const id of METHOD_IDS) {
      const workflowIds = card(id).workflow.join(" ").match(
        /\b(?:common|bazi|ziwei|liuyao)\.[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)+\b/g,
      ) ?? [];
      for (const workflowId of new Set(workflowIds)) {
        expect(resolvesInCatalog(workflowId), `${id} uses unresolved workflow ID ${workflowId}`)
          .toBe(true);
      }
    }
  });

  it("hash-locks every inspected Jinchenma file and covers every vendored line exactly once", () => {
    for (const [relativePath, expectedHash] of Object.entries(SOURCE_HASHES)) {
      const bytes = readFileSync(join(VENDOR_ROOT, relativePath));
      expect(createHash("sha256").update(bytes).digest("hex"), relativePath).toBe(expectedHash);
    }

    const rows = normalizationRows(
      readFileSync("standards/references/bazi/jinchenma94-normalization.md", "utf8"),
    );
    expect(new Set(rows.map(({ locator }) => locator)).size).toBe(rows.length);
    for (const row of rows) {
      expect([
        "adopt-mechanical",
        "adapt-procedure",
        "separate-school",
        "exclude-safety",
      ]).toContain(row.decision);
      expect(row.reason.length, row.locator).toBeGreaterThan(50);
      expect(row.target.length, row.locator).toBeGreaterThan(0);
    }

    for (const relativePath of Object.keys(SOURCE_HASHES) as Array<keyof typeof SOURCE_HASHES>) {
      const lineCount = readFileSync(join(VENDOR_ROOT, relativePath), "utf8")
        .trimEnd().split(/\r?\n/).length;
      const ranges = rows
        .map((row) => ({ row, ...parseLineLocator(row.locator) }))
        .filter((range) => range.relativePath === relativePath)
        .sort((left, right) => left.start - right.start);
      expect(ranges.length, `no normalization rows for ${relativePath}`).toBeGreaterThan(0);
      expect(ranges[0]!.start, `${relativePath} must start at line 1`).toBe(1);
      for (let index = 1; index < ranges.length; index += 1) {
        expect(ranges[index]!.start, `${relativePath} gap or overlap near ${ranges[index]!.row.locator}`)
          .toBe(ranges[index - 1]!.end + 1);
      }
      expect(ranges.at(-1)!.end, `${relativePath} must end at its last line`).toBe(lineCount);
    }
  });

  it("maps every production card citation to a compatible normalization decision and consumer", () => {
    const rows = normalizationRows(
      readFileSync("standards/references/bazi/jinchenma94-normalization.md", "utf8"),
    );
    const rowsByLocator = new Map(rows.map((row) => [row.locator, row] as const));

    for (const id of METHOD_IDS) {
      for (const source of card(id).sources) {
        if (source.sourceId !== "jinchenma94-bazi-skill") continue;
        const row = rowsByLocator.get(source.locator);
        expect(row, `${id} source has no exact normalization row: ${source.locator}`).toBeDefined();
        if (row!.decision === "exclude-safety") {
          expect(source.note, `${id} uses excluded evidence as a positive procedure`).toMatch(
            /exclude|prohibit|not used|quarantin/i,
          );
        } else if (row!.decision === "separate-school") {
          expect(source.note, `${id} uses separate-school evidence as a positive procedure`).toMatch(
            /separate|disput|status|not adopted|provenance|unresolved/i,
          );
          expect(row!.target.split(/,\s*/), `${source.locator} omits status consumer ${id}`)
            .toContain(id);
        } else {
          expect(["adopt-mechanical", "adapt-procedure"], `${id} cites ${row!.decision}`)
            .toContain(row!.decision);
          expect(row!.target.split(/,\s*/), `${source.locator} omits consuming card ${id}`)
            .toContain(id);
        }
      }
    }
  });

  it("uses precise, revision-locked locators for every Jinchenma method artifact", () => {
    const schoolRefs = [ZIPING_SCHOOL_ID, STRENGTH_SCHOOL_ID, CLIMATE_SCHOOL_ID]
      .flatMap((id) => omdsCatalog.getSchoolProfile(id).sources);
    const definitionRefs = USEFUL_GOD_METHOD_IDS
      .flatMap((id) => omdsCatalog.getDefinition(parseCanonicalId(id)).sources);
    const disputeRefs = omdsCatalog.getDispute(DISPUTE_ID).positions
      .map(({ source }) => source);
    const cardRefs = METHOD_IDS.flatMap((id) => card(id).sources);

    for (const source of [...schoolRefs, ...definitionRefs, ...disputeRefs, ...cardRefs]) {
      if (source.sourceId !== "jinchenma94-bazi-skill") continue;
      expect(source.revision).toBe(REVISION);
      const match = /^(SKILL\.md|references\/[a-z-]+\.md)#L([1-9]\d*)-L([1-9]\d*)$/.exec(
        source.locator,
      );
      expect(match, `imprecise locator ${source.locator}`).not.toBeNull();
      const [, relativePath, startText, endText] = match!;
      expect(Object.hasOwn(SOURCE_HASHES, relativePath!)).toBe(true);
      const lines = readFileSync(join(VENDOR_ROOT, relativePath!), "utf8").trimEnd().split(/\r?\n/);
      expect(Number(startText)).toBeLessThanOrEqual(Number(endText));
      expect(Number(endText)).toBeLessThanOrEqual(lines.length);
    }
  });
});

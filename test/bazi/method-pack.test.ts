import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";

import { parseCanonicalId } from "../../src/standards/canonical-id.js";
import { omdsCatalog } from "../../src/standards/catalog.js";

const REVISION = "112a5d84cd1a001a0038cafca3be68d93e4c0cc9";
const ZIPING_SCHOOL_ID = parseCanonicalId("bazi.school.ziping-structure.v1");
const STRENGTH_SCHOOL_ID = parseCanonicalId("bazi.school.strength-balancing.v1");
const CLIMATE_SCHOOL_ID = parseCanonicalId("bazi.school.climate-adjustment.v1");
const DISPUTE_ID = parseCanonicalId("bazi.dispute.useful-god-concepts");
const METHOD_IDS = [
  "bazi.method.verify-chart.v1",
  "bazi.method.seasonal-strength.v1",
  "bazi.method.ziping-structure.v1",
  "bazi.method.relations.v1",
  "bazi.method.domain-analysis.v1",
  "bazi.method.timing.v1",
] as const;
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
const EXPECTED_INSPECTED_SECTIONS = [
  "SKILL.md#L1-L19",
  "SKILL.md#L20-L34",
  "SKILL.md#L35-L38",
  "SKILL.md#L39-L44",
  "SKILL.md#L45-L55",
  "SKILL.md#L56-L64",
  "SKILL.md#L65-L74",
  "SKILL.md#L75-L85",
  "SKILL.md#L86-L93",
  "SKILL.md#L94-L101",
  "SKILL.md#L102-L108",
  "SKILL.md#L109-L130",
  "SKILL.md#L131-L142",
  "SKILL.md#L143-L158",
  "SKILL.md#L159-L169",
  "SKILL.md#L170-L173",
  "SKILL.md#L174-L178",
  "SKILL.md#L179-L183",
  "SKILL.md#L184-L189",
  "SKILL.md#L190-L194",
  "SKILL.md#L195-L199",
  "SKILL.md#L200-L204",
  "SKILL.md#L205-L209",
  "SKILL.md#L210-L219",
  "SKILL.md#L220-L230",
  "SKILL.md#L231-L245",
  "SKILL.md#L246-L252",
  "references/classical-texts.md#L1-L2",
  "references/classical-texts.md#L3-L15",
  "references/classical-texts.md#L16-L34",
  "references/classical-texts.md#L35-L51",
  "references/classical-texts.md#L52-L74",
  "references/classical-texts.md#L75-L97",
  "references/classical-texts.md#L98-L116",
  "references/classical-texts.md#L117-L129",
  "references/classical-texts.md#L130-L151",
  "references/classical-texts.md#L152-L162",
  "references/classical-texts.md#L163-L175",
  "references/dayun-rules.md#L1-L2",
  "references/dayun-rules.md#L3-L8",
  "references/dayun-rules.md#L9-L19",
  "references/dayun-rules.md#L20-L39",
  "references/dayun-rules.md#L40-L63",
  "references/dayun-rules.md#L64-L79",
  "references/dayun-rules.md#L80-L85",
  "references/dayun-rules.md#L86-L94",
  "references/dayun-rules.md#L95-L100",
  "references/shensha-table.md#L1-L8",
  "references/shensha-table.md#L9-L102",
  "references/shensha-table.md#L103-L175",
  "references/shichen-table.md#L1-L2",
  "references/shichen-table.md#L3-L19",
  "references/shichen-table.md#L20-L30",
  "references/shichen-table.md#L31-L48",
  "references/shichen-table.md#L49-L63",
  "references/wuxing-tables.md#L1-L2",
  "references/wuxing-tables.md#L3-L13",
  "references/wuxing-tables.md#L14-L33",
  "references/wuxing-tables.md#L34-L52",
  "references/wuxing-tables.md#L53-L64",
  "references/wuxing-tables.md#L65-L99",
  "references/wuxing-tables.md#L100-L133",
  "references/wuxing-tables.md#L134-L156",
  "references/wuxing-tables.md#L157-L174",
] as const;

function resolvesInCatalog(value: string): boolean {
  const id = parseCanonicalId(value);
  for (const lookup of [
    () => omdsCatalog.getDefinition(id),
    () => omdsCatalog.getSchoolProfile(id),
    () => omdsCatalog.getMethodCard(id),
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

function card(id: (typeof METHOD_IDS)[number]) {
  return omdsCatalog.getMethodCard(parseCanonicalId(id));
}

describe("Bazi school-aware method packs", () => {
  it("keeps useful-god concepts school-specific and ships exactly six Zi Ping cards", () => {
    const ziping = omdsCatalog.getSchoolProfile(ZIPING_SCHOOL_ID);
    expect(ziping.prohibitedMixing).toEqual([
      "bazi.method.useful-god.balance",
      "bazi.method.useful-god.climate-adjustment",
      "bazi.method.useful-god.bridging",
    ]);
    expect(omdsCatalog.listMethodCards({ system: "bazi", schoolProfileId: ziping.id }))
      .toHaveLength(6);

    expect(omdsCatalog.getSchoolProfile(STRENGTH_SCHOOL_ID)).toMatchObject({
      primaryMethods: ["bazi.method.useful-god.balance"],
      optionalMethods: [],
    });
    expect(omdsCatalog.getSchoolProfile(CLIMATE_SCHOOL_ID)).toMatchObject({
      primaryMethods: ["bazi.method.useful-god.climate-adjustment"],
      optionalMethods: [],
    });
  });

  it("preserves the exact default workflow across the six card boundaries", () => {
    const ziping = omdsCatalog.getSchoolProfile(ZIPING_SCHOOL_ID);
    expect(ziping.primaryMethods).toEqual(METHOD_IDS);

    const workflow = METHOD_IDS.flatMap((id) => {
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
      const prohibitions = methodCard.prohibitedInferences.join(" ");

      expect(methodCard.workflow.length, id).toBeGreaterThanOrEqual(6);
      expect(workflow.length, id).toBeGreaterThan(700);
      expect(methodCard.outputSections.length, id).toBeGreaterThanOrEqual(5);
      expect(methodCard.sources.length, id).toBeGreaterThanOrEqual(2);
      expect(workflow, id).toMatch(/counter|conflict|unresolved|unavailable|without|separate/i);
      expect(prohibitions, id).toMatch(/medical/i);
      expect(prohibitions, id).toMatch(/legal/i);
      expect(prohibitions, id).toMatch(/financial/i);
      expect(prohibitions, id).toMatch(/death/i);
      expect(prohibitions, id).toMatch(/incarceration/i);
      expect(prohibitions, id).toMatch(/guaranteed event|fate certainty/i);
      expect(prohibitions, id).toMatch(/remediation|ritual/i);
      expect(prohibitions, id).toMatch(/purchase/i);
      expect(prohibitions, id).toMatch(/personality|destiny/i);
      expect(prohibitions, id).toMatch(/numeric score|probability/i);
      expect(prohibitions, id).toMatch(/historical event calibration/i);
      expect(prohibitions, id).toMatch(/retrospective|backfitting/i);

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
      "common.element.metal->common.element.wood=>common.element.water",
      "common.element.fire->common.element.metal=>common.element.earth",
    ]) expect(structure, `missing structure mapping ${token}`).toContain(token);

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

    const timing = card("bazi.method.timing.v1").workflow.join(" ");
    expect(timing).toContain("BaziProfile.luckPillars");
    expect(timing).toContain("annual stemId and branchId are not emitted by BaziProfile");
    expect(timing).toContain("mark year activation unavailable");
  });

  it("records four parallel proposed useful-god positions with no winner or implicit default", () => {
    const dispute = parse(readFileSync("standards/disputes/bazi-useful-god-concepts.yaml", "utf8"));
    expect(dispute).toMatchObject({ id: DISPUTE_ID, system: "bazi", unresolved: true });
    expect(dispute).not.toHaveProperty("winner");
    expect(dispute).not.toHaveProperty("ranking");
    expect(dispute).not.toHaveProperty("default");
    expect(dispute.positions).toHaveLength(4);
    expect(dispute.positions.map((position: { methodId: string }) => position.methodId)).toEqual(
      USEFUL_GOD_METHOD_IDS,
    );
    expect(dispute.positions.every((position: { status: string }) => position.status === "proposed"))
      .toBe(true);
    expect(omdsCatalog.getDefinition(DISPUTE_ID)).toMatchObject({
      kind: "methodology-dispute",
      status: "proposed",
    });
    for (const id of USEFUL_GOD_METHOD_IDS) {
      expect(omdsCatalog.getDefinition(parseCanonicalId(id))).toMatchObject({
        kind: "method-concept",
        status: "proposed",
      });
    }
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
  });

  it("hash-locks every inspected Jinchenma file and normalizes every top-level section once", () => {
    for (const [relativePath, expectedHash] of Object.entries(SOURCE_HASHES)) {
      const bytes = readFileSync(join(VENDOR_ROOT, relativePath));
      expect(createHash("sha256").update(bytes).digest("hex"), relativePath).toBe(expectedHash);
    }

    const rows = normalizationRows(
      readFileSync("standards/references/bazi/jinchenma94-normalization.md", "utf8"),
    );
    expect(rows.map(({ locator }) => locator)).toEqual(EXPECTED_INSPECTED_SECTIONS);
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
  });

  it("uses precise, revision-locked locators for every Jinchenma method artifact", () => {
    const schoolRefs = [ZIPING_SCHOOL_ID, STRENGTH_SCHOOL_ID, CLIMATE_SCHOOL_ID]
      .flatMap((id) => omdsCatalog.getSchoolProfile(id).sources);
    const definitionRefs = [...USEFUL_GOD_METHOD_IDS, DISPUTE_ID]
      .flatMap((id) => omdsCatalog.getDefinition(parseCanonicalId(id)).sources);
    const cardRefs = METHOD_IDS.flatMap((id) => card(id).sources);

    for (const source of [...schoolRefs, ...definitionRefs, ...cardRefs]) {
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

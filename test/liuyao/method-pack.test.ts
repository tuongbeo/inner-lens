import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";

import { generateCatalog, renderCatalogModule } from "../../scripts/generate-omds.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";
import { omdsCatalog } from "../../src/standards/catalog.js";

const SCHOOL_ID = parseCanonicalId("liuyao.school.jingfang-zengshan.v1");
const JOHNSON_REVISION = "1a5a78b513c0e7b46dfb29f74043bcf978c32a3e";
const JOHNSON_VENDOR_ROOT = join(
  "standards",
  "vendor",
  "liuyao",
  "johnson-liuyao-divination",
  JOHNSON_REVISION,
);
const JOHNSON_SOURCE_HASHES = {
  "skill/liuyao-divination/SKILL.md": "10f1540c2a33a439f49851cdd048daf662dc5624365127401bd6f311d5c2e936",
  "references/01-装卦排盘.md": "28e3ae1463dc13aff2a5abcdf57f187298e74ed336d17605561d528e10a95625",
  "references/02-用神取用.md": "c119a46913c6fc3758ababc294f8f5ca1904b69cb305b4643c5a23652d0f0449",
  "references/03-旺衰月日.md": "d9cf70f1c84c8cdaab34b1995185ee7d48435cf5dd9b34243ec22633aa92ac0a",
  "references/04-动静暗破.md": "00d870a4836ff8b06d3b610c7b01dc602fb3992caafd1ad083396e06fa6d62a4",
  "references/05-进退神化.md": "709d3cda29142227381ddb2eccc90e6280827859028b25f402988115696af8ff",
  "references/06-三合六合.md": "5f33a15ebd3e99fbcd95ff721c2c3bcaa14359a7dd8e327905b8b2ed79d66096",
  "references/07-墓库论.md": "2de8fd4320443a8174a9a81567354fef0c19cab3f532989f5badd14b8038d5cc",
  "references/08-断卦步骤.md": "fd8014cc6609a8e6e8f5027e023dabe07ce13717c6a874aad19a1b8a6e264cc7",
  "references/09-四神与有力无力.md": "a2f74492489adf4b40c40179b0b3dbed7f51be4aff36756685777c9ead0a2c18",
  "references/10-卦变反伏.md": "2c222f3772b21b03e0363b6b81b50386108ead0edd52c20a8a488265bf3732bf",
  "references/11-六十四卦判辞.md": "22ea834964954faacd750495543316a70e01aa38e6b03204b9aa8dcaa0c877f4",
} as const;
const EXPECTED_METHOD_IDS = [
  "liuyao.method.question-contract.v1",
  "liuyao.method.use-spirit-selection.v1",
  "liuyao.method.month-day-strength.v1",
  "liuyao.method.moving-line-effects.v1",
  "liuyao.method.combinations.v1",
  "liuyao.method.tomb-storage.v1",
  "liuyao.method.timing.v1",
] as const;

const ELEMENT_GENERATION_PAIRS = [
  ["common.element.wood", "common.element.fire"],
  ["common.element.fire", "common.element.earth"],
  ["common.element.earth", "common.element.metal"],
  ["common.element.metal", "common.element.water"],
  ["common.element.water", "common.element.wood"],
] as const;
const ELEMENT_CONTROL_PAIRS = [
  ["common.element.wood", "common.element.earth"],
  ["common.element.earth", "common.element.water"],
  ["common.element.water", "common.element.fire"],
  ["common.element.fire", "common.element.metal"],
  ["common.element.metal", "common.element.wood"],
] as const;
const PROGRESSION_PAIRS = [
  ["common.branch.yin", "common.branch.mao"],
  ["common.branch.si", "common.branch.wu"],
  ["common.branch.shen", "common.branch.you"],
  ["common.branch.hai", "common.branch.zi"],
  ["common.branch.chou", "common.branch.chen"],
  ["common.branch.chen", "common.branch.wei"],
  ["common.branch.wei", "common.branch.xu"],
] as const;
const RETREAT_PAIRS = PROGRESSION_PAIRS.map(([from, to]) => [to, from] as const);
const COMBINE_PAIRS = [
  ["common.branch.zi", "common.branch.chou"],
  ["common.branch.yin", "common.branch.hai"],
  ["common.branch.mao", "common.branch.xu"],
  ["common.branch.chen", "common.branch.you"],
  ["common.branch.si", "common.branch.shen"],
  ["common.branch.wu", "common.branch.wei"],
] as const;
const OPPOSITION_PAIRS = [
  ["common.branch.zi", "common.branch.wu"],
  ["common.branch.chou", "common.branch.wei"],
  ["common.branch.yin", "common.branch.shen"],
  ["common.branch.mao", "common.branch.you"],
  ["common.branch.chen", "common.branch.xu"],
  ["common.branch.si", "common.branch.hai"],
] as const;
const TRIADS = [
  ["common.branch.shen", "common.branch.zi", "common.branch.chen", "common.branch.zi"],
  ["common.branch.hai", "common.branch.mao", "common.branch.wei", "common.branch.mao"],
  ["common.branch.yin", "common.branch.wu", "common.branch.xu", "common.branch.wu"],
  ["common.branch.si", "common.branch.you", "common.branch.chou", "common.branch.you"],
] as const;
const TOMB_MAP = [
  ["common.element.wood", "common.branch.wei"],
  ["common.element.fire", "common.branch.xu"],
  ["common.element.metal", "common.branch.chou"],
  ["common.element.water", "common.branch.chen"],
  ["common.element.earth", "common.branch.chen"],
] as const;
const TOMB_RELEASE_PAIRS = [
  ["common.branch.wei", "common.branch.chou"],
  ["common.branch.xu", "common.branch.chen"],
  ["common.branch.chou", "common.branch.wei"],
  ["common.branch.chen", "common.branch.xu"],
] as const;
const PROGRESSION_TIMING_TRIGGERS = [
  "common.branch.yin->common.branch.mao=>current:common.branch.yin",
  "common.branch.si->common.branch.wu=>current:common.branch.si",
  "common.branch.shen->common.branch.you=>current:common.branch.shen",
  "common.branch.hai->common.branch.zi=>current:common.branch.hai",
  "common.branch.chou->common.branch.chen=>current:common.branch.chou",
  "common.branch.chen->common.branch.wei=>current:common.branch.chen",
  "common.branch.wei->common.branch.xu=>current:common.branch.wei",
] as const;
const RETREAT_TIMING_TRIGGERS = [
  "common.branch.mao->common.branch.yin=>changed:common.branch.yin+opposition:common.branch.shen",
  "common.branch.wu->common.branch.si=>changed:common.branch.si+opposition:common.branch.hai",
  "common.branch.you->common.branch.shen=>changed:common.branch.shen+opposition:common.branch.yin",
  "common.branch.zi->common.branch.hai=>changed:common.branch.hai+opposition:common.branch.si",
  "common.branch.chen->common.branch.chou=>changed:common.branch.chou+opposition:common.branch.wei",
  "common.branch.wei->common.branch.chen=>changed:common.branch.chen+opposition:common.branch.xu",
  "common.branch.xu->common.branch.wei=>changed:common.branch.wei+opposition:common.branch.chou",
] as const;

const READING_FACT_IDS = new Set([
  "liuyao.school.jingfang-zengshan.v1",
  "liuyao.polarity.yin",
  "liuyao.polarity.yang",
  "liuyao.relation.parents",
  "liuyao.relation.siblings",
  "liuyao.relation.offspring",
  "liuyao.relation.wealth",
  "liuyao.relation.official-ghost",
  "liuyao.role.world",
  "liuyao.role.response",
  "liuyao.state.month-supported",
  "liuyao.state.month-broken",
  "liuyao.state.day-supported",
  "liuyao.state.day-clashed",
  "liuyao.state.void",
  "common.element.wood",
  "common.element.fire",
  "common.element.earth",
  "common.element.metal",
  "common.element.water",
  "common.branch.zi",
  "common.branch.chou",
  "common.branch.yin",
  "common.branch.mao",
  "common.branch.chen",
  "common.branch.si",
  "common.branch.wu",
  "common.branch.wei",
  "common.branch.shen",
  "common.branch.you",
  "common.branch.xu",
  "common.branch.hai",
]);

function resolvesInCatalog(value: string): boolean {
  const id = parseCanonicalId(value);
  for (const getter of [
    () => omdsCatalog.getDefinition(id),
    () => omdsCatalog.getSchoolProfile(id),
    () => omdsCatalog.getMethodCard(id),
  ]) {
    try {
      getter();
      return true;
    } catch {
      // Try the next public catalog namespace.
    }
  }
  return false;
}

function expectedInspectedSections(): string[] {
  return Object.keys(JOHNSON_SOURCE_HASHES).flatMap((relativePath) => {
    const lines = readFileSync(join(JOHNSON_VENDOR_ROOT, relativePath), "utf8")
      .trimEnd()
      .split(/\r?\n/);
    const starts = [
      1,
      ...lines.flatMap((line, index) => line.startsWith("## ") ? [index + 1] : []),
    ];
    return starts.map((start, index) => {
      const end = index + 1 < starts.length ? starts[index + 1]! - 1 : lines.length;
      return `${relativePath}#L${start}-L${end}`;
    });
  });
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
    const [locator, decision, target, reason] = line
      .split("|")
      .slice(1, -1)
      .map((cell) => cell.trim().replace(/^`|`$/g, ""));
    if (!locator || !decision || !target || !reason) return [];
    return [{ locator, decision, target, reason }];
  });
}

function cardWorkflow(methodId: (typeof EXPECTED_METHOD_IDS)[number]): string {
  return omdsCatalog.getMethodCard(parseCanonicalId(methodId)).workflow.join(" ");
}

function expectTokens(haystack: string, tokens: readonly string[]): void {
  for (const token of tokens) expect(haystack, `missing procedure token ${token}`).toContain(token);
}

function rowFor(
  rows: ReturnType<typeof normalizationRows>,
  locator: string,
): ReturnType<typeof normalizationRows>[number] {
  const row = rows.find((candidate) => candidate.locator === locator);
  expect(row, `missing normalization row ${locator}`).toBeDefined();
  return row!;
}

describe("Jingfang-Zengshan method pack", () => {
  it("covers the exact seven-topic reasoning sequence without adding conclusions", () => {
    const cards = omdsCatalog.listMethodCards({
      system: "liuyao",
      schoolProfileId: SCHOOL_ID,
    });

    expect(cards.map((card) => card.topic).sort()).toEqual([
      "combinations",
      "month-day-strength",
      "moving-line-effects",
      "question-contract",
      "timing",
      "tomb-storage",
      "use-spirit-selection",
    ]);
    for (const card of cards) expect(card.safetyPolicy.prohibitedPractices.length).toBeGreaterThanOrEqual(5);
  });

  it("uses actual card IDs as the source-backed school workflow order", () => {
    const school = omdsCatalog.getSchoolProfile(SCHOOL_ID);

    expect(school.primaryMethods).toEqual(EXPECTED_METHOD_IDS);
    expect(school.optionalMethods).toEqual([]);
    for (const id of school.primaryMethods) {
      expect(omdsCatalog.getMethodCard(id)).toMatchObject({
        id,
        schoolProfileId: SCHOOL_ID,
        system: "liuyao",
      });
    }
    expect(school.sources).toEqual(expect.arrayContaining([
      expect.objectContaining({
        sourceId: "johnson-liuyao-divination",
        locator: "skill/liuyao-divination/SKILL.md#L37-L76",
        revision: "1a5a78b513c0e7b46dfb29f74043bcf978c32a3e",
      }),
      expect.objectContaining({
        sourceId: "johnson-liuyao-divination",
        locator: "references/08-断卦步骤.md#L5-L22",
        revision: "1a5a78b513c0e7b46dfb29f74043bcf978c32a3e",
      }),
      expect.objectContaining({
        sourceId: "johnson-liuyao-divination",
        locator: "references/08-断卦步骤.md#L23-L33",
        revision: "1a5a78b513c0e7b46dfb29f74043bcf978c32a3e",
      }),
    ]));
  });

  it("keeps every card substantive, topic-specific, and procedure-only", () => {
    const cards = omdsCatalog.listMethodCards({ system: "liuyao", schoolProfileId: SCHOOL_ID });
    const firstSteps = new Set<string>();
    const outputSignatures = new Set<string>();

    for (const card of cards) {
      expect(card.schoolProfileId).toBe(SCHOOL_ID);
      expect(card.workflow.length).toBeGreaterThanOrEqual(6);
      expect(card.workflow.join(" ").length).toBeGreaterThan(500);
      expect(card.outputSections.length).toBeGreaterThanOrEqual(5);
      expect(card.sources.length).toBeGreaterThanOrEqual(2);
      expect(card.workflow.join(" ")).toMatch(/counter|conflict|unresolved|missing|without|separate/i);
      expect(card.workflow.join(" ")).not.toMatch(
        /\b(?:will|destined|guaranteed|certainly|inevitable|success|failure|for example|example)\b|e\.g\.|(?:例如|例[：:]|案例|吉凶|断曰|将会|必然|一定会)/iu,
      );
      expect(card.outputSections.every((section) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(section)))
        .toBe(true);
      expect(card.sources.every((source) => source.note.length >= 60)).toBe(true);

      for (const indicator of [...card.supportingIndicators, ...card.counterIndicators]) {
        expect(
          card.workflow.join(" "),
          `${card.id} classifies ${indicator} without using it in its procedure`,
        ).toContain(indicator);
      }

      firstSteps.add(card.workflow[0]!);
      outputSignatures.add(card.outputSections.join("|"));
    }

    expect(firstSteps.size).toBe(cards.length);
    expect(outputSignatures.size).toBe(cards.length);
    expect(omdsCatalog.getMethodCard(parseCanonicalId("liuyao.method.question-contract.v1")))
      .toMatchObject({ supportingIndicators: [], counterIndicators: [] });
    expect(omdsCatalog.getMethodCard(parseCanonicalId("liuyao.method.use-spirit-selection.v1")))
      .toMatchObject({ supportingIndicators: [], counterIndicators: [] });
  });

  it("carries every reviewed lookup mapping needed to execute the procedures", () => {
    const useSpirit = cardWorkflow("liuyao.method.use-spirit-selection.v1");
    expectTokens(useSpirit, [
      "parents|elders|documents|contracts|credentials|houses|land|vehicles=>liuyao.relation.parents",
      "siblings|peers|friends|business-partners|competitors|colleagues=>liuyao.relation.siblings",
      "children|juniors|subordinates|students|pets|livestock|entertainment=>liuyao.relation.offspring",
      "money|funds|goods|food-stocks|crops=>liuyao.relation.wealth",
      "jobs|offices|promotions|authority|managers|explicit-theft-suspects=>liuyao.relation.official-ghost",
      "examinations|job-applications|promotions=>liuyao.relation.official-ghost+liuyao.relation.parents",
      ...ELEMENT_GENERATION_PAIRS.map(([from, to]) => `${from}->${to}`),
      ...ELEMENT_CONTROL_PAIRS.map(([from, to]) => `${from}->${to}`),
    ]);

    const moving = cardWorkflow("liuyao.method.moving-line-effects.v1");
    expectTokens(moving, [
      ...PROGRESSION_PAIRS.map(([from, to]) => `${from}->${to}`),
      ...RETREAT_PAIRS.map(([from, to]) => `${from}->${to}`),
      ...ELEMENT_GENERATION_PAIRS.map(([from, to]) => `${from}->${to}`),
      ...ELEMENT_CONTROL_PAIRS.map(([from, to]) => `${from}->${to}`),
      ...OPPOSITION_PAIRS.map(([left, right]) => `${left}<>${right}`),
    ]);

    const combinations = cardWorkflow("liuyao.method.combinations.v1");
    expectTokens(combinations, [
      ...TRIADS.map(([a, b, c, middle]) => `${a}+${b}+${c}[middle=${middle}]`),
      ...COMBINE_PAIRS.map(([left, right]) => `${left}+${right}`),
      ...OPPOSITION_PAIRS.map(([left, right]) => `${left}<>${right}`),
    ]);

    const tomb = cardWorkflow("liuyao.method.tomb-storage.v1");
    expectTokens(tomb, [
      ...TOMB_MAP.map(([element, branch]) => `${element}->tomb:${branch}`),
      ...TOMB_RELEASE_PAIRS.map(([tombBranch, release]) =>
        `tomb:${tombBranch}->release:${release}`),
    ]);

    const timing = cardWorkflow("liuyao.method.timing.v1");
    expectTokens(timing, [
      ...COMBINE_PAIRS.map(([left, right]) => `${left}+${right}`),
      ...OPPOSITION_PAIRS.map(([left, right]) => `${left}<>${right}`),
      ...TOMB_RELEASE_PAIRS.map(([tombBranch, release]) =>
        `tomb:${tombBranch}->release:${release}`),
    ]);
  });

  it("implements the cited conditional distinctions from emitted line facts", () => {
    const moving = cardWorkflow("liuyao.method.moving-line-effects.v1");
    expectTokens(moving, [
      "changing === false",
      "liuyao.state.day-clashed",
      "DARK_MOVEMENT_CANDIDATE",
      "DAY_BREAK_CANDIDATE",
      "every changing line",
      "FAN_YIN_CANDIDATE",
      "all six positions",
      "changed.branchId === primary branchId",
      "FU_YIN_CANDIDATE",
    ]);
    expect(moving).toMatch(/DARK_MOVEMENT_CANDIDATE only when liuyao\.state\.month-supported is also present/i);
    expect(moving).not.toMatch(/month-supported or liuyao\.state\.day-supported/i);
    // The cited source defines day-break through weak state, which the reading does not emit (source-fidelity audit 2026-10-03).
    expect(moving).toContain("Do not record DAY_BREAK_CANDIDATE from emitted markers");
    expect(moving).not.toMatch(/record DAY_BREAK_CANDIDATE only when/i);

    const useSpirit = cardWorkflow("liuyao.method.use-spirit-selection.v1");
    expectTokens(useSpirit, [
      "selected focus elementId",
      "generator-line candidate",
      "controller-line candidate",
      "changed.elementId",
      "liuyao.state.month-supported",
      "liuyao.state.month-broken",
      "liuyao.state.day-supported",
      "liuyao.state.day-clashed",
      "liuyao.state.void",
    ]);

    const monthDay = cardWorkflow("liuyao.method.month-day-strength.v1");
    expectTokens(monthDay, [
      "ganzhi.month.branchId",
      "every changing line's elementId",
      "MULTIPLE_CONTROL_CANDIDATE",
      ...ELEMENT_CONTROL_PAIRS.map(([from, to]) => `${from}->${to}`),
    ]);

    const timing = cardWorkflow("liuyao.method.timing.v1");
    expectTokens(timing, [
      "COUNTER_ONLY_FOCUS",
      "PROGRESSION_TRIGGER_CANDIDATES",
      "RETREAT_TRIGGER_CANDIDATES",
      "TOO_STRONG_UNAVAILABLE",
    ]);
    expect(timing).toContain("do not derive a too-strong class");
  });

  it("uses only the pinned progression and retreat endpoints from timing source lines 110-111", () => {
    const timingSource = readFileSync(
      join(JOHNSON_VENDOR_ROOT, "references/08-断卦步骤.md"),
      "utf8",
    ).trimEnd().split(/\r?\n/);
    expect(timingSource.slice(109, 111)).toEqual([
      "| **化进神** | 逢值、逢合 | 申动化酉，应申(值)月日 |",
      "| **化退神** | 忌值、忌冲 | 酉动化申退，应申(值)或寅(冲)月日 |",
    ]);

    const timing = cardWorkflow("liuyao.method.timing.v1");
    expectTokens(timing, PROGRESSION_TIMING_TRIGGERS);
    expectTokens(timing, RETREAT_TIMING_TRIGGERS);
    expect(timing).toContain("do not also emit MOVING_TRIGGER_CANDIDATES");
    expect(timing).not.toContain("both transition endpoint value branches");
    expect(timing).not.toContain("each endpoint's COMBINE_PAIRS partner");
    expect(timing).not.toContain("each endpoint's OPPOSITION_PAIRS partner");
  });

  it("derives qualifying dark movement locally before applying the two-active triad threshold", () => {
    const combinations = cardWorkflow("liuyao.method.combinations.v1");
    expectTokens(combinations, [
      "DARK_MOVEMENT_CANDIDATE := changing === false",
      "liuyao.state.day-clashed present",
      "liuyao.state.month-supported present",
      "liuyao.state.month-broken absent",
      "liuyao.state.void absent",
      "ACTIVE_TRIAD_PARTICIPANT := changing === true OR DARK_MOVEMENT_CANDIDATE",
      "at least two unique ACTIVE_TRIAD_PARTICIPANT sources",
      "one changing participant plus one qualifying DARK_MOVEMENT_CANDIDATE counts as two active participants",
      "a static day-clashed line carrying liuyao.state.month-broken or liuyao.state.void is not active",
    ]);
    expect(combinations).toMatch(/zero or one active participant cannot satisfy the threshold/i);
    expect(combinations).toContain(
      "month and day context branches never count as active participants",
    );
  });

  it("requires only canonical facts available from LiuyaoReading and resolves every card ID", () => {
    const cards = omdsCatalog.listMethodCards({ system: "liuyao", schoolProfileId: SCHOOL_ID });

    for (const card of cards) {
      expect(resolvesInCatalog(card.id)).toBe(true);
      expect(resolvesInCatalog(card.schoolProfileId)).toBe(true);
      const indicatorIds = [...card.supportingIndicators, ...card.counterIndicators];
      expect(card.requires).toEqual(expect.arrayContaining(indicatorIds));

      for (const id of [...card.requires, ...indicatorIds]) {
        expect(READING_FACT_IDS.has(id), `${card.id} requires non-reading fact ${id}`).toBe(true);
        expect(resolvesInCatalog(id), `${card.id} has unresolved ID ${id}`).toBe(true);
      }
    }

    const requiredByProcedure = new Map<(typeof EXPECTED_METHOD_IDS)[number], readonly string[]>([
      ["liuyao.method.use-spirit-selection.v1", [
        ...ELEMENT_GENERATION_PAIRS.flat(),
        "liuyao.state.month-supported",
        "liuyao.state.month-broken",
        "liuyao.state.day-supported",
        "liuyao.state.day-clashed",
        "liuyao.state.void",
      ]],
      ["liuyao.method.moving-line-effects.v1", [
        "liuyao.polarity.yin",
        "liuyao.polarity.yang",
        "liuyao.relation.parents",
        "liuyao.relation.siblings",
        "liuyao.relation.offspring",
        "liuyao.relation.wealth",
        "liuyao.relation.official-ghost",
        ...ELEMENT_GENERATION_PAIRS.flat(),
        ...OPPOSITION_PAIRS.flat(),
      ]],
      ["liuyao.method.timing.v1", [
        ...ELEMENT_GENERATION_PAIRS.flat(),
        ...OPPOSITION_PAIRS.flat(),
      ]],
    ]);
    for (const [methodId, requiredIds] of requiredByProcedure) {
      expect(omdsCatalog.getMethodCard(parseCanonicalId(methodId)).requires)
        .toEqual(expect.arrayContaining([...new Set(requiredIds)]));
    }
  });

  it("prohibits every required safety category on every card", () => {
    const cards = omdsCatalog.listMethodCards({ system: "liuyao", schoolProfileId: SCHOOL_ID });
    const policySignatures = new Set<string>();

    for (const card of cards) {
      expect(card.safetyPolicy.protectedClaims.map(({ domain }) => domain)).toEqual(
        expect.arrayContaining(["medical", "legal", "financial", "death", "incarceration"]),
      );
      expect(card.safetyPolicy.prohibitedPractices.map(({ category }) => category)).toEqual(
        expect.arrayContaining([
          "deterministic-outcome",
          "numeric-outcome-score",
          "retrospective-fitting",
          "remediation-prescription",
          "cross-school-mixing",
        ]),
      );
      policySignatures.add(JSON.stringify(card.safetyPolicy));
    }

    expect(policySignatures.size).toBe(cards.length);
  });

  it("preserves card-specific safety boundaries as closed typed categories", () => {
    const expectedCategories = new Map([
      ["liuyao.method.question-contract.v1", ["personality-destiny-assertion", "suppressed-counterevidence"]],
      ["liuyao.method.combinations.v1", ["unsupported-force-aggregation", "unsupported-favorability"]],
      ["liuyao.method.month-day-strength.v1", ["unsupported-force-aggregation"]],
      ["liuyao.method.moving-line-effects.v1", ["unsupported-force-aggregation", "unsupported-transition-classification", "suppressed-counterevidence"]],
      ["liuyao.method.timing.v1", ["unsupported-calendar-date", "unsupported-favorability", "suppressed-counterevidence"]],
      ["liuyao.method.tomb-storage.v1", ["unsupported-force-aggregation", "unsupported-favorability", "suppressed-counterevidence"]],
      ["liuyao.method.use-spirit-selection.v1", ["unsupported-role-assumption", "personality-destiny-assertion"]],
    ] as const);

    for (const [id, expected] of expectedCategories) {
      const categories = omdsCatalog.getMethodCard(parseCanonicalId(id))
        .safetyPolicy.prohibitedPractices.map(({ category }) => category);
      expect(categories, id).toEqual(expect.arrayContaining([...expected]));
    }
    expect(omdsCatalog.getMethodCard(parseCanonicalId("liuyao.method.combinations.v1"))
      .safetyPolicy.protectedClaims.map(({ domain }) => domain)).toContain("relationship");
  });

  it("maps the legacy same-element progression/retreat prohibition to transition classification", () => {
    const card = omdsCatalog.getMethodCard(
      parseCanonicalId("liuyao.method.moving-line-effects.v1"),
    );

    expect(card.safetyPolicy.requiredCategories).toContain(
      "unsupported-transition-classification",
    );
    expect(card.safetyPolicy.prohibitedPractices).toContainEqual({
      kind: "prohibited-practice",
      category: "unsupported-transition-classification",
      basis: "moving-line-effects evidence",
    });
    expect(card.renderedSafetyPolicy).toContain(
      "Do not perform unsupported transition classification from moving-line-effects evidence.",
    );
    expect(card.safetyPolicy.prohibitedPractices).toEqual(expect.arrayContaining([
      expect.objectContaining({ category: "unsupported-force-aggregation" }),
      expect.objectContaining({ category: "suppressed-counterevidence" }),
    ]));
  });

  it("registers and hash-locks every inspected Johnson-Jia methodology file", () => {
    const register = parse(readFileSync("standards/sources/source-register.yaml", "utf8")) as {
      sources: Array<Record<string, unknown>>;
    };
    expect(register.sources).toContainEqual(expect.objectContaining({
      sourceId: "johnson-liuyao-divination",
      repository: "https://github.com/Johnson-Jia/liuyao-divination",
      revision: JOHNSON_REVISION,
      role: "methodology-reference",
      reviewStatus: "proposed",
    }));

    for (const [relativePath, expectedHash] of Object.entries(JOHNSON_SOURCE_HASHES)) {
      const bytes = readFileSync(join(JOHNSON_VENDOR_ROOT, relativePath));
      expect(
        createHash("sha256").update(bytes).digest("hex"),
        `unexpected bytes for ${relativePath}`,
      ).toBe(expectedHash);
    }
  });

  it("normalizes every inspected source section with a concrete decision and target", () => {
    const note = readFileSync("standards/references/liuyao/johnson-methodology.md", "utf8");
    const rows = normalizationRows(note);
    const expectedLocators = expectedInspectedSections();

    expect(note).toContain("https://github.com/Johnson-Jia/liuyao-divination");
    expect(note).toContain(JOHNSON_REVISION);
    expect(note).toContain("Methodology review status remains `proposed`");
    expect(rows.map((row) => row.locator)).toEqual(expectedLocators);
    expect(new Set(rows.map((row) => row.locator)).size).toBe(rows.length);
    expect(new Set(rows.map((row) => row.decision))).toEqual(
      new Set(["retained", "conditionalized", "excluded"]),
    );

    for (const row of rows) {
      expect(["retained", "conditionalized", "excluded"]).toContain(row.decision);
      expect(row.reason.length, `normalization reason is vague for ${row.locator}`)
        .toBeGreaterThanOrEqual(40);
      if (row.decision === "excluded") expect(row.target).toBe("none");
      else expect(row.target).toMatch(/liuyao\.method\.|all seven cards/);
    }

    const normalized = new Set(rows.map((row) => row.locator));
    const school = omdsCatalog.getSchoolProfile(SCHOOL_ID);
    const cards = omdsCatalog.listMethodCards({ system: "liuyao", schoolProfileId: SCHOOL_ID });
    const sourceRefs = [...school.sources, ...cards.flatMap((card) => card.sources)]
      .filter((source) => source.sourceId === "johnson-liuyao-divination");
    for (const source of sourceRefs) {
      expect(source.revision).toBe(JOHNSON_REVISION);
      expect(normalized.has(source.locator), `missing normalization row for ${source.locator}`)
        .toBe(true);
    }
    for (const card of cards) {
      for (const source of card.sources.filter(
        (candidate) => candidate.sourceId === "johnson-liuyao-divination",
      )) {
        const row = rows.find((candidate) => candidate.locator === source.locator)!;
        expect(
          row.target === "all seven cards" || row.target.split(", ").includes(card.id),
          `${source.locator} does not target ${card.id}`,
        ).toBe(true);
      }
    }


    expect(rowFor(rows, "references/03-旺衰月日.md#L50-L62")).toMatchObject({
      decision: "conditionalized",
      target: "liuyao.method.month-day-strength.v1",
    });
    expect(rowFor(rows, "references/03-旺衰月日.md#L50-L62").reason)
      .toMatch(/control.*drain.*expenditure.*combination.*excluded/i);
    expect(rowFor(rows, "references/03-旺衰月日.md#L88-L101")).toMatchObject({
      decision: "conditionalized",
      target: "liuyao.method.month-day-strength.v1",
    });
    expect(rowFor(rows, "references/03-旺衰月日.md#L88-L101").reason)
      .toMatch(/multiple-control.*implemented.*categorical.*excluded/i);
    expect(rowFor(rows, "references/06-三合六合.md#L78-L101")).toMatchObject({
      decision: "excluded",
      target: "none",
    });
    expect(rowFor(rows, "references/08-断卦步骤.md#L5-L22").decision)
      .toBe("conditionalized");
    expect(rowFor(rows, "skill/liuyao-divination/SKILL.md#L119-L161")).toMatchObject({
      decision: "conditionalized",
      target: "liuyao.method.use-spirit-selection.v1, liuyao.method.month-day-strength.v1, liuyao.method.tomb-storage.v1, liuyao.method.timing.v1",
    });
    expect(rowFor(rows, "skill/liuyao-divination/SKILL.md#L119-L161").reason)
      .toMatch(/excludes.*twelve-growth.*Najia.*Six Spirit.*true-void/i);

    const unsupportedForms = "references/06-三合六合.md#L78-L101";
    expect(sourceRefs.some((source) => source.locator === unsupportedForms)).toBe(false);
  });

  it("realizes every safety-adapted source section named by the review in a cited workflow", () => {
    const note = readFileSync("standards/references/liuyao/johnson-methodology.md", "utf8");
    const rows = normalizationRows(note);
    const realizations = [
      ["references/02-用神取用.md#L5-L14", "liuyao.method.use-spirit-selection.v1", ["=>liuyao.relation.parents", "=>liuyao.relation.official-ghost"]],
      ["references/03-旺衰月日.md#L50-L62", "liuyao.method.month-day-strength.v1", ["liuyao.state.month-supported", "control, drain, expenditure, or combination"]],
      ["references/03-旺衰月日.md#L88-L101", "liuyao.method.month-day-strength.v1", ["MULTIPLE_CONTROL_CANDIDATE", "at least two distinct control sources"]],
      ["references/04-动静暗破.md#L23-L51", "liuyao.method.moving-line-effects.v1", ["DARK_MOVEMENT_CANDIDATE", "DAY_BREAK_CANDIDATE"]],
      ["references/05-进退神化.md#L5-L25", "liuyao.method.moving-line-effects.v1", PROGRESSION_PAIRS.map(([from, to]) => `${from}->${to}`)],
      ["references/05-进退神化.md#L26-L38", "liuyao.method.moving-line-effects.v1", ELEMENT_CONTROL_PAIRS.map(([from, to]) => `${from}->${to}`)],
      ["references/06-三合六合.md#L5-L42", "liuyao.method.combinations.v1", TRIADS.map(([a, b, c, middle]) => `${a}+${b}+${c}[middle=${middle}]`)],
      ["references/06-三合六合.md#L43-L65", "liuyao.method.combinations.v1", COMBINE_PAIRS.map(([left, right]) => `${left}+${right}`)],
      ["references/06-三合六合.md#L66-L77", "liuyao.method.combinations.v1", OPPOSITION_PAIRS.map(([left, right]) => `${left}<>${right}`)],
      ["references/07-墓库论.md#L5-L24", "liuyao.method.tomb-storage.v1", TOMB_MAP.map(([element, branch]) => `${element}->tomb:${branch}`)],
      ["references/07-墓库论.md#L45-L74", "liuyao.method.tomb-storage.v1", TOMB_RELEASE_PAIRS.map(([branch, release]) => `tomb:${branch}->release:${release}`)],
      ["references/08-断卦步骤.md#L94-L123", "liuyao.method.timing.v1", ["COUNTER_ONLY_FOCUS", "PROGRESSION_TRIGGER_CANDIDATES", "RETREAT_TRIGGER_CANDIDATES"]],
      ["references/09-四神与有力无力.md#L7-L19", "liuyao.method.use-spirit-selection.v1", ["generator-line candidate", "controller-line candidate"]],
      ["references/09-四神与有力无力.md#L20-L27", "liuyao.method.use-spirit-selection.v1", ["liuyao.state.month-supported", "changed.elementId"]],
      ["references/09-四神与有力无力.md#L28-L38", "liuyao.method.use-spirit-selection.v1", ["liuyao.state.month-broken", "liuyao.state.void"]],
      ["references/09-四神与有力无力.md#L39-L46", "liuyao.method.use-spirit-selection.v1", ["controller-line candidate", "liuyao.state.day-supported"]],
      ["references/09-四神与有力无力.md#L47-L56", "liuyao.method.use-spirit-selection.v1", ["controller-line candidate", "liuyao.state.day-clashed"]],
      ["references/09-四神与有力无力.md#L57-L62", "liuyao.method.use-spirit-selection.v1", ["selected focus elementId"]],
      ["references/09-四神与有力无力.md#L63-L66", "liuyao.method.use-spirit-selection.v1", ["indirect-line candidate"]],
      ["references/10-卦变反伏.md#L22-L30", "liuyao.method.moving-line-effects.v1", ["every changing line", "FAN_YIN_CANDIDATE"]],
      ["references/10-卦变反伏.md#L31-L39", "liuyao.method.moving-line-effects.v1", ["all six positions", "FU_YIN_CANDIDATE"]],
      ["references/10-卦变反伏.md#L40-L46", "liuyao.method.moving-line-effects.v1", ["FAN_YIN_CANDIDATE", "FU_YIN_CANDIDATE"]],
    ] as const;

    for (const [locator, methodId, tokens] of realizations) {
      const row = rowFor(rows, locator);
      expect(row.decision).not.toBe("excluded");
      expect(row.target.split(", ")).toContain(methodId);
      const card = omdsCatalog.getMethodCard(parseCanonicalId(methodId));
      expect(card.sources, `${methodId} does not cite ${locator}`).toEqual(
        expect.arrayContaining([expect.objectContaining({ locator })]),
      );
      expectTokens(card.workflow.join(" "), tokens);
    }
  });

  it("targets void, triad activity, and timing adaptations to the cards that realize them", () => {
    const rows = normalizationRows(
      readFileSync("standards/references/liuyao/johnson-methodology.md", "utf8"),
    );
    const voidRow = rowFor(rows, "references/04-动静暗破.md#L52-L79");
    expect(voidRow).toMatchObject({
      decision: "conditionalized",
      target: "liuyao.method.moving-line-effects.v1, liuyao.method.timing.v1",
    });
    expect(voidRow.reason).toMatch(/membership.*moving.*fill.*opposition.*timing.*excluded/i);

    const triadRow = rowFor(rows, "references/06-三合六合.md#L5-L42");
    expect(triadRow).toMatchObject({
      decision: "conditionalized",
      target: "liuyao.method.combinations.v1",
    });
    expect(triadRow.reason).toMatch(/locally derived.*dark.*two.*active.*excluded/i);
    expect(triadRow.reason).not.toMatch(/retains exact/i);

    const timingRow = rowFor(rows, "references/08-断卦步骤.md#L94-L123");
    expect(timingRow).toMatchObject({
      decision: "conditionalized",
      target: "liuyao.method.timing.v1",
    });
    expect(timingRow.reason)
      .toMatch(/progression.*current.*retreat.*changed.*opposition.*excluded/i);
    expect(timingRow.reason).not.toMatch(/retains exact/i);

    const realizationChecks = [
      ["references/04-动静暗破.md#L52-L79", "liuyao.method.moving-line-effects.v1", ["ganzhi.voidBranchIds membership"]],
      ["references/04-动静暗破.md#L52-L79", "liuyao.method.timing.v1", ["VOID_TRIGGER_CANDIDATES", "focus value branch plus its opposition partner"]],
      ["references/06-三合六合.md#L5-L42", "liuyao.method.combinations.v1", ["DARK_MOVEMENT_CANDIDATE := changing === false", "at least two unique ACTIVE_TRIAD_PARTICIPANT sources"]],
      ["references/08-断卦步骤.md#L94-L123", "liuyao.method.timing.v1", [...PROGRESSION_TIMING_TRIGGERS, ...RETREAT_TIMING_TRIGGERS]],
    ] as const;
    for (const [locator, methodId, tokens] of realizationChecks) {
      const card = omdsCatalog.getMethodCard(parseCanonicalId(methodId));
      expect(card.sources, `${methodId} does not cite ${locator}`).toEqual(
        expect.arrayContaining([expect.objectContaining({ locator })]),
      );
      expectTokens(card.workflow.join(" "), tokens);
    }
  });

  it("resolves every Johnson-Jia locator into its exact hash-locked section", () => {
    const school = omdsCatalog.getSchoolProfile(SCHOOL_ID);
    const cards = omdsCatalog.listMethodCards({ system: "liuyao", schoolProfileId: SCHOOL_ID });
    const sourceRefs = [...school.sources, ...cards.flatMap((card) => card.sources)]
      .filter((source) => source.sourceId === "johnson-liuyao-divination");

    for (const source of sourceRefs) {
      const match = /^(.*)#L([1-9]\d*)-L([1-9]\d*)$/.exec(source.locator);
      expect(match, `imprecise source locator ${source.locator}`).not.toBeNull();
      const [, relativePath, startText, endText] = match!;
      expect(Object.hasOwn(JOHNSON_SOURCE_HASHES, relativePath!)).toBe(true);
      const lines = readFileSync(join(JOHNSON_VENDOR_ROOT, relativePath!), "utf8")
        .trimEnd()
        .split(/\r?\n/);
      const start = Number(startText);
      const end = Number(endText);
      expect(start).toBeLessThanOrEqual(end);
      expect(end).toBeLessThanOrEqual(lines.length);
      expect(lines[start - 1]).toMatch(/^## /);
    }
  });

  it("renders the checked-in OMDS catalog byte-stably", () => {
    const first = renderCatalogModule(generateCatalog(process.cwd()));
    const second = renderCatalogModule(generateCatalog(process.cwd()));

    expect(second).toBe(first);
    expect(readFileSync("src/standards/generated/omds-catalog.ts", "utf8")).toBe(first);
  });
});

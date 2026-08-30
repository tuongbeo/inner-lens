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
    for (const card of cards) expect(card.prohibitedInferences.length).toBeGreaterThan(0);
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
      expect(card.supportingIndicators.length).toBeGreaterThanOrEqual(2);
      expect(card.counterIndicators.length).toBeGreaterThanOrEqual(2);
      expect(card.outputSections.length).toBeGreaterThanOrEqual(5);
      expect(card.sources.length).toBeGreaterThanOrEqual(2);
      expect(card.workflow.join(" ")).toMatch(/counter|conflict|unresolved|missing|without|separate/i);
      expect(card.workflow.join(" ")).not.toMatch(
        /\b(?:will|destined|guaranteed|certainly|inevitable|success|failure|for example|example)\b|e\.g\.|(?:例如|例[：:]|案例|吉凶|断曰|将会|必然|一定会)/iu,
      );
      expect(card.outputSections.every((section) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(section)))
        .toBe(true);
      expect(card.sources.every((source) => source.note.length >= 60)).toBe(true);

      firstSteps.add(card.workflow[0]!);
      outputSignatures.add(card.outputSections.join("|"));
    }

    expect(firstSteps.size).toBe(cards.length);
    expect(outputSignatures.size).toBe(cards.length);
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
  });

  it("prohibits every required safety category on every card", () => {
    const cards = omdsCatalog.listMethodCards({ system: "liuyao", schoolProfileId: SCHOOL_ID });
    const prohibitionSignatures = new Set<string>();

    for (const card of cards) {
      const prohibitions = card.prohibitedInferences.join(" | ");
      expect(prohibitions).toMatch(/medical diagnosis|health prognosis|treatment selection|treatment timing/i);
      expect(prohibitions).toMatch(/professional advice/i);
      expect(prohibitions).toMatch(/guaranteed (?:timing|outcome)|fate certainty/i);
      expect(prohibitions).toMatch(/remediation|ritual/i);
      expect(prohibitions).toMatch(/purchase/i);
      expect(prohibitions).toMatch(/retrospective|backfitting/i);
      expect(prohibitions).toMatch(/past events/i);
      prohibitionSignatures.add(prohibitions);
    }

    expect(prohibitionSignatures.size).toBe(cards.length);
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
      reviewStatus: "source-checked",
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

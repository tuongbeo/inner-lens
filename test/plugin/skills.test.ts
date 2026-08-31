import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { afterEach, describe, expect, it } from "vitest";

import { omdsCatalogData } from "../../src/standards/generated/omds-catalog.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";
import {
  renderPluginSkills,
  renderSystemSkill,
  type SkillRenderCatalog,
} from "../../scripts/generate-plugin-skills.js";

const root = process.cwd();
const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

const systems = [
  {
    system: "liuyao" as const,
    profileId: parseCanonicalId("liuyao.school.jingfang-zengshan.v1"),
    schemaVersion: "omds.liuyao-reading.v1",
    tool: "calculate_liuyao_chart",
    cards: 7,
  },
  {
    system: "bazi" as const,
    profileId: parseCanonicalId("bazi.school.ziping-structure.v1"),
    schemaVersion: "omds.bazi-profile.v1",
    tool: "generate_personal_profile",
    cards: 6,
  },
  {
    system: "ziwei" as const,
    profileId: parseCanonicalId("ziwei.school.zhongzhou.v1"),
    schemaVersion: "omds.ziwei-profile.v1",
    tool: "generate_personal_profile",
    cards: 7,
  },
];

function cloneCatalog(): SkillRenderCatalog {
  return structuredClone(omdsCatalogData) as SkillRenderCatalog;
}

describe.each(systems)("interpret-$system Skill", ({ system, profileId, schemaVersion, tool, cards }) => {
  it("has concise discovery metadata and a substantive generated reference", () => {
    const rendered = renderSystemSkill(system, profileId);
    expect(rendered.skillPath).toBe(`skills/interpret-${system}/SKILL.md`);
    expect(rendered.referencePath).toBe(`skills/interpret-${system}/references/method-pack.md`);
    expect(rendered.skillMarkdown).toMatch(new RegExp(`^---\\nname: interpret-${system}\\n`));
    expect(rendered.skillMarkdown).toMatch(/description: .+when .+/i);
    expect(rendered.skillMarkdown.length).toBeLessThan(8_000);
    expect(rendered.skillMarkdown).toContain(tool);
    expect(rendered.skillMarkdown).toContain(schemaVersion);
    expect(rendered.skillMarkdown).toContain(profileId);
    expect(rendered.skillMarkdown).toContain("references/method-pack.md");
    expect(rendered.skillMarkdown).toContain("inner-lens.interpretation-report.v1");
    expect(rendered.referenceMarkdown.match(/^## Method card `[^`]+`$/gm)).toHaveLength(cards + (system === "bazi" ? 2 : 0));
    expect(rendered.referenceMarkdown).toContain("### Counter-indicators");
    expect(rendered.referenceMarkdown).toContain("### Prohibited inferences");
    expect(rendered.referenceMarkdown).toContain("### Source locators and revisions");
  });

  it("renders every card field and preserves the profile's declared order", () => {
    const rendered = renderSystemSkill(system, profileId);
    const profile = omdsCatalogData.schools.find(({ id }) => id === profileId)!;
    const headings = [...rendered.referenceMarkdown.matchAll(/^## Method card `([^`]+)`$/gm)].map((match) => match[1]);
    expect(headings.slice(0, profile.primaryMethods.length)).toEqual(profile.primaryMethods);

    for (const cardId of profile.primaryMethods) {
      const card = omdsCatalogData.methodCards.find(({ id }) => id === cardId)!;
      expect(rendered.referenceMarkdown).toContain(`## Method card \`${card.id}\``);
      for (const requirement of card.requires) expect(rendered.referenceMarkdown).toContain(`- \`${requirement}\``);
      for (const step of card.workflow) expect(rendered.referenceMarkdown).toContain(step);
      for (const indicator of card.supportingIndicators) expect(rendered.referenceMarkdown).toContain(`- \`${indicator}\``);
      for (const indicator of card.counterIndicators) expect(rendered.referenceMarkdown).toContain(`- \`${indicator}\``);
      for (const prohibition of card.prohibitedInferences) expect(rendered.referenceMarkdown).toContain(prohibition);
      for (const output of card.outputSections) expect(rendered.referenceMarkdown).toContain(`- \`${output}\``);
      for (const source of card.sources) {
        expect(rendered.referenceMarkdown).toContain(source.locator);
        expect(rendered.referenceMarkdown).toContain(source.revision);
      }
    }
  });
});

describe("Skill method-pack boundaries", () => {
  it("isolates Bazi opt-in profiles and marks Ziwei deferred profiles unavailable", () => {
    const bazi = renderSystemSkill("bazi", parseCanonicalId("bazi.school.ziping-structure.v1"));
    expect(bazi.skillMarkdown).toContain("must not silently activate");
    expect(bazi.referenceMarkdown).toContain("# Default profile");
    expect(bazi.referenceMarkdown).toContain("# Isolated opt-in profile");
    expect(bazi.referenceMarkdown).toContain("bazi.school.strength-balancing.v1");
    expect(bazi.referenceMarkdown).toContain("bazi.school.climate-adjustment.v1");

    const ziwei = renderSystemSkill("ziwei", parseCanonicalId("ziwei.school.zhongzhou.v1"));
    for (const id of ["ziwei.school.sanhe.v1", "ziwei.school.feixing.v1", "ziwei.school.qintian-sihua.v1"]) {
      expect(ziwei.referenceMarkdown).toContain(`\`${id}\`: unavailable`);
    }
    expect(ziwei.skillMarkdown).toContain("global system and palace network before local symbols");
  });

  it("fails closed on omitted conditions, reordered methods, merged opt-ins, dangling cards, and missing safety/source data", () => {
    const cases: Array<(catalog: SkillRenderCatalog) => void> = [
      (catalog) => { catalog.methodCards.find(({ id }) => id === "liuyao.method.timing.v1")!.workflow = []; },
      (catalog) => { catalog.schools.find(({ id }) => id === "liuyao.school.jingfang-zengshan.v1")!.primaryMethods.reverse(); },
      (catalog) => { catalog.schools.find(({ id }) => id === "bazi.school.ziping-structure.v1")!.primaryMethods.push(parseCanonicalId("bazi.method.strength-balancing.v1")); },
      (catalog) => { catalog.schools.find(({ id }) => id === "ziwei.school.zhongzhou.v1")!.primaryMethods.push(parseCanonicalId("ziwei.method.missing.v1")); },
      (catalog) => { catalog.methodCards.find(({ id }) => id === "ziwei.method.verify-chart.v1")!.prohibitedInferences = []; },
      (catalog) => { catalog.methodCards.find(({ id }) => id === "bazi.method.verify-chart.v1")!.sources = []; },
      (catalog) => { catalog.methodCards.find(({ id }) => id === "liuyao.method.question-contract.v1")!.workflow.push("Your career will definitely happen."); },
    ];
    for (const mutate of cases) {
      const catalog = cloneCatalog();
      mutate(catalog);
      expect(() => renderPluginSkills(catalog)).toThrow();
    }
  });
});

describe("generated Skill package", () => {
  it("matches checked-in bytes and the report schema without user-specific prose", () => {
    const generated = renderPluginSkills();
    for (const [path, content] of generated) {
      expect(readFileSync(join(root, path), "utf8")).toBe(content);
      expect(content).not.toMatch(/(?:you will marry|your career|you are destined|will definitely happen)/i);
    }

    const schema = JSON.parse(readFileSync(join(root, "standards/schemas/interpretation-report.schema.json"), "utf8")) as {
      required: string[];
      $defs: Record<string, { required?: string[] }>;
    };
    const report = generated.get("skills/shared/references/report-contract.md")!;
    for (const field of schema.required) expect(report).toContain(`\`${field}\``);
    for (const definition of ["readingContract", "interpretationBlock", "evidenceRef", "recommendation", "timelineEntry", "scenarioBranch"]) {
      for (const field of schema.$defs[definition].required ?? []) expect(report).toContain(`\`${field}\``);
    }
    expect(report).not.toMatch(/example|prediction|ground truth|accuracy score/i);
  });

  it("rejects unknown or multiple CLI modes and --check detects byte drift without rewriting", () => {
    const invalid = spawnSync(process.execPath, ["--import", "tsx", "scripts/generate-plugin-skills.ts", "--wat"], { cwd: root, encoding: "utf8" });
    expect(invalid.status).not.toBe(0);
    const multiple = spawnSync(process.execPath, ["--import", "tsx", "scripts/generate-plugin-skills.ts", "--write", "--check"], { cwd: root, encoding: "utf8" });
    expect(multiple.status).not.toBe(0);

    const directory = mkdtempSync(join(tmpdir(), "inner-lens-skills-"));
    temporaryDirectories.push(directory);
    const drifted = join(root, "skills/interpret-liuyao/SKILL.md");
    const original = readFileSync(drifted, "utf8");
    writeFileSync(drifted, `${original}drift\n`);
    try {
      const check = spawnSync(process.execPath, ["--import", "tsx", "scripts/generate-plugin-skills.ts", "--check"], { cwd: root, encoding: "utf8" });
      expect(check.status).not.toBe(0);
      expect(readFileSync(drifted, "utf8")).toBe(`${original}drift\n`);
    } finally {
      writeFileSync(drifted, original);
    }
    execFileSync(process.execPath, ["--import", "tsx", "scripts/generate-plugin-skills.ts", "--check"], { cwd: root });
  });

  it("keeps generated packages out of the Worker runtime graph", () => {
    for (const file of ["src/index.ts", "src/server/create-server.ts"]) {
      expect(readFileSync(join(root, file), "utf8")).not.toMatch(/generate-plugin-skills|skills\/interpret-/);
    }
  });
});

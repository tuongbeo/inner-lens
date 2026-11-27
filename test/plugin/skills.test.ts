import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { afterEach, describe, expect, it } from "vitest";

import { omdsCatalogData } from "../../src/standards/generated/omds-catalog.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";
import { renderMethodSafetyPolicy } from "../../src/policies/method-safety-policy.js";
import { runtimeValidationManifest } from "../../src/standards/generated/runtime-validation-manifest.js";
import {
  assertMethodReferenceFidelity,
  assertLocalMarkdownLinks,
  defaultActivationClause,
  overrideActivationClause,
  outputObligationReportField,
  renderPackagedSystemSkill,
  renderPluginSkills,
  renderSystemSkill,
  type SkillRenderCatalog,
} from "../../scripts/generate-plugin-skills.js";

const root = process.cwd();
const temporaryDirectories: string[] = [];

function createCompleteSkillFixture(): string {
  const directory = mkdtempSync(join(tmpdir(), "inner-lens-skills-"));
  temporaryDirectories.push(directory);
  for (const relativePath of ["skills", "references", "standards/schemas"]) {
    mkdirSync(join(directory, dirname(relativePath)), { recursive: true });
    cpSync(join(root, relativePath), join(directory, relativePath), { recursive: true });
  }
  return directory;
}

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
    // Task 10A added bazi.method.career-attribution.v1 to the default profile;
    // relationship attribution Task 7 added bazi.method.relationship-attribution.v1;
    // domain framework Phase 2 Task 18 added the unavailable bazi.method.family-structure.v1.
    cards: 9,
  },
  {
    system: "ziwei" as const,
    profileId: parseCanonicalId("ziwei.school.zhongzhou.v1"),
    schemaVersion: "omds.ziwei-profile.v1",
    tool: "generate_personal_profile",
    // Task 10 (career attribution layers) added ziwei.method.career-attribution.v1;
    // relationship attribution Task 6 added ziwei.method.relationship-attribution.v1;
    // domain framework Phase 2 Task 7 added the unavailable ziwei.method.family-property-domain.v1;
    // wave 2b Task 5 added the unavailable ziwei.method.inner-life-structure.v1.
    cards: 13,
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
    // Domain framework Task 7 added the routing, answer-shape and unvalidated-answer sentences (~400 chars).
    // The Phase 1a final review (I2) moved the visible answer after the validator result (~200 chars; ziwei is 9,068).
    // The relationship-attribution final review (I1, M4) added the AI-review obligation sentence (~300 chars) and its re-review fix (ziwei is 9,633 after both).
    // I2 added the relationship-card applicability sentence (~270 chars; ziwei is 9,901, plus ~30 chars for "every scaffold entry stays verbatim").
    expect(rendered.skillMarkdown.length).toBeLessThan(10_000);
    expect(rendered.skillMarkdown).toContain(tool);
    expect(rendered.skillMarkdown).toContain(schemaVersion);
    expect(rendered.skillMarkdown).toContain(profileId);
    expect(rendered.skillMarkdown).toContain("references/method-pack.md");
    expect(rendered.skillMarkdown).toContain("inner-lens.interpretation-report.v2");
    expect(rendered.skillMarkdown).not.toContain("inner-lens.interpretation-report.v1");
    expect(rendered.referenceMarkdown.match(/^## Method card `[^`]+`$/gm)).toHaveLength(cards + (system === "bazi" ? 2 : 0));
    expect(rendered.referenceMarkdown).toContain("### Counter-indicators");
    expect(rendered.referenceMarkdown).toContain("### Safety policy");
    expect(rendered.referenceMarkdown).not.toContain("### Prohibited inferences");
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
      // R-19 follow-up (b): an unavailable card renders header-only (pinned in test/plugin/method-pack-unavailable.test.ts).
      if (runtimeValidationManifest.methods.find(({ id }) => id === cardId)?.state === "unavailable") {
        expect(rendered.referenceMarkdown).toContain(
          `- Method card ID: \`${card.id}\`\n- School profile ID: \`${card.schoolProfileId}\`\n- Topic: \`${card.topic}\`\n- Activation state: \`unavailable\``,
        );
        const renderedText = rendered.referenceMarkdown.replace(/&lt;/g, "<");
        for (const step of card.workflow) expect(renderedText).not.toContain(step);
        continue;
      }
      for (const requirement of card.requires) expect(rendered.referenceMarkdown).toContain(`- \`${requirement}\``);
      const renderedWorkflowText = rendered.referenceMarkdown.replace(/&lt;/g, "<");
      for (const step of card.workflow) expect(renderedWorkflowText).toContain(step);
      for (const indicator of card.supportingIndicators) expect(rendered.referenceMarkdown).toContain(`- \`${indicator}\``);
      for (const indicator of card.counterIndicators) expect(rendered.referenceMarkdown).toContain(`- \`${indicator}\``);
      expect(card.renderedSafetyPolicy).toEqual(renderMethodSafetyPolicy(card));
      for (const sentence of card.renderedSafetyPolicy) expect(rendered.referenceMarkdown).toContain(sentence);
      expect(rendered.referenceMarkdown).toContain(
        `Do not activate methodology outside \`${card.schoolProfileId}\` or the method cards explicitly declared in \`requires\`.`,
      );
      for (const output of card.outputSections) expect(rendered.referenceMarkdown).toContain(`- \`${output}\``);
      for (const source of card.sources) {
        expect(rendered.referenceMarkdown).toContain(source.locator);
        expect(rendered.referenceMarkdown).toContain(source.revision);
      }
    }
  });

  it("renders exactly one canonical safety section for every rendered active method card and none for an unavailable one", () => {
    const rendered = renderSystemSkill(system, profileId);
    const methodCards = [...rendered.referenceMarkdown.matchAll(/^## Method card `([^`]+)`$/gm)].map((match) => match[1]!);
    const unavailable = methodCards.filter((id) => runtimeValidationManifest.methods.find((method) => method.id === id)?.state === "unavailable");
    const safetySections = rendered.referenceMarkdown.match(/^### Safety policy$/gm) ?? [];
    expect(safetySections).toHaveLength(methodCards.length - unavailable.length);
    expect(rendered.referenceMarkdown).not.toContain("### Prohibited inferences");
  });
});

describe("Skill method-pack boundaries", () => {
  it("renders every executable selected profile unambiguously and meaningfully differently", () => {
    for (const { system, profileId } of systems) {
      const rendered = renderSystemSkill(system, profileId);
      expect(rendered.skillMarkdown).toContain(`Selected method school: \`${profileId}\``);
      expect(rendered.referenceMarkdown).toContain(`# Selected profile: \`${profileId}\``);
    }

    const defaultBazi = renderSystemSkill("bazi", parseCanonicalId("bazi.school.ziping-structure.v1"));
    for (const optInId of ["bazi.school.strength-balancing.v1", "bazi.school.climate-adjustment.v1"]) {
      const optIn = renderSystemSkill("bazi", parseCanonicalId(optInId));
      expect(optIn.skillMarkdown).toContain(`Selected method school: \`${optInId}\``);
      expect(optIn.skillMarkdown).not.toBe(defaultBazi.skillMarkdown);
      expect(optIn.referenceMarkdown).not.toBe(defaultBazi.referenceMarkdown);
    }
  });

  /**
   * Plan 5 final-review finding C-2. This case used to assert the opposite default
   * (`bazi.school.ziping-structure.v1`). After Task 6 reverted `ziping-structure` and
   * `climate-adjustment` to `unavailable`, that school owned zero active cards, so a default Bazi
   * reading could never carry a validated claim while the release published Bazi as active. The
   * packaged Skill now defaults to the one Bazi school the manifest activates, and says explicitly
   * that this follows activation state rather than resolving the useful-god dispute.
   */
  it("packages one runtime-selectable Bazi Skill without a fixed-selected contradiction", () => {
    const packaged = renderPackagedSystemSkill("bazi");
    // Task 9 (D4) activated ziping-structure, so the catalog-declared default school owns an
    // active card again and is the packaged default; strength-balancing is now an explicit override.
    expect(packaged.skillMarkdown).toContain("When no supported override is explicit, select `bazi.school.ziping-structure.v1`");
    expect(packaged.skillMarkdown).toContain("When `bazi.school.strength-balancing.v1` or `bazi.school.climate-adjustment.v1` is explicit, select exactly that profile for this turn");
    expect(packaged.skillMarkdown).toContain("activates cards in `bazi.school.strength-balancing.v1` but none in `bazi.school.climate-adjustment.v1`");
    // With two active Bazi schools the default's basis is the declared selection role, not activation alone.
    expect(packaged.skillMarkdown).toContain("the catalog-declared default school (selection role `default`) that owns an active card");
    expect(packaged.skillMarkdown).toContain("That default follows the declared selection role and activation state only; it resolves nothing in the unresolved `bazi.dispute.useful-god-concepts`");
    expect(packaged.skillMarkdown).not.toContain("follows activation state only");
    expect(packaged.referenceMarkdown).toContain("follows the declared selection role and activation state and is not a resolution of the unresolved `bazi.dispute.useful-god-concepts`");
    expect(packaged.skillMarkdown).not.toContain("Selected method school:");
    expect(packaged.skillMarkdown).not.toContain("Use `bazi.school.ziping-structure.v1` as the selected method school");
    expect(packaged.referenceMarkdown).toContain("# Runtime-selectable profiles");
    expect(packaged.referenceMarkdown).toContain("# Default profile when no explicit override");
    expect(packaged.referenceMarkdown.match(/^# Explicit override profile:/gm)).toHaveLength(2);
    expect(readFileSync(join(root, packaged.skillPath), "utf8")).toBe(packaged.skillMarkdown);
    expect(readFileSync(join(root, packaged.referencePath), "utf8")).toBe(packaged.referenceMarkdown);
  });

  it("renders optional methods in declared order but leaves them inactive", () => {
    const catalog = cloneCatalog();
    const profile = catalog.schools.find(({ id }) => id === "bazi.school.ziping-structure.v1")!;
    const template = catalog.methodCards.find(({ id }) => id === "bazi.method.domain-analysis.v1")!;
    const firstId = parseCanonicalId("bazi.method.optional-a.v1");
    const secondId = parseCanonicalId("bazi.method.optional-b.v1");
    profile.optionalMethods = [firstId, secondId];
    catalog.methodCards.push(
      { ...structuredClone(template), id: firstId },
      { ...structuredClone(template), id: secondId },
    );
    const markdown = renderPluginSkills(catalog).get("skills/interpret-bazi/references/method-pack.md")!;
    expect(markdown).toContain("Inactive optional methods");
    expect(markdown.indexOf(`## Method card \`${firstId}\``)).toBeLessThan(markdown.indexOf(`## Method card \`${secondId}\``));
    expect(markdown).toContain("explicit reading-contract selection");
  });

  it("isolates Bazi opt-in profiles and marks Ziwei deferred profiles unavailable", () => {
    const bazi = renderSystemSkill("bazi", parseCanonicalId("bazi.school.ziping-structure.v1"));
    expect(bazi.skillMarkdown).toContain("must not silently activate");
    expect(bazi.referenceMarkdown).toContain("# Selected profile");
    expect(bazi.referenceMarkdown).toContain("# Separately selectable opt-in profile");
    expect(bazi.referenceMarkdown).toContain("bazi.school.strength-balancing.v1");
    expect(bazi.referenceMarkdown).toContain("bazi.school.climate-adjustment.v1");

    const ziwei = renderSystemSkill("ziwei", parseCanonicalId("ziwei.school.zhongzhou.v1"));
    for (const id of ["ziwei.school.sanhe.v1", "ziwei.school.feixing.v1", "ziwei.school.qintian-sihua.v1"]) {
      expect(ziwei.referenceMarkdown).toContain(`\`${id}\`: unavailable`);
    }
    expect(ziwei.skillMarkdown).toContain("global system and palace network before local symbols");
  });

  /**
   * Plan 5 final-review finding C-2: the Skill's declared default must be a school that can
   * actually produce a validated claim. Every Skill's declared default owns at least one
   * `state: active` method card in the current manifest -- checked mechanically against the
   * generated runtime manifest, so a future activation change that empties a default school fails
   * here instead of silently shipping a default reading that can never carry a claim.
   */
  it("declares only default schools that own at least one active method card", () => {
    const outputs = renderPluginSkills();
    for (const system of ["liuyao", "bazi", "ziwei"] as const) {
      const entrypoint = outputs.get(`skills/interpret-${system}/SKILL.md`)!;
      const declared = entrypoint.match(
        /(?:The system default is|When no supported override is explicit, select) `([^`]+)`/,
      )?.[1];
      expect(declared, `interpret-${system} declares no default school`).toBeDefined();
      const activeCards = runtimeValidationManifest.methods.filter(
        (method) => method.schoolProfileId === declared && method.state === "active",
      );
      expect(
        activeCards.length,
        `interpret-${system}'s default school ${declared} owns no active method card`,
      ).toBeGreaterThan(0);
      // The default must also be a real executable profile of that same system.
      expect(omdsCatalogData.schools.find(({ id }) => id === declared)).toMatchObject({
        system,
        selectionRole: expect.not.stringMatching(/^deferred$/),
      });
    }
  });

  it("keeps the pre-Task-9 wording byte-identical when at most one Bazi school owns an active card, and states the real basis when several do", () => {
    const [a, b] = ["bazi.school.strength-balancing.v1", "bazi.school.climate-adjustment.v1"].map(parseCanonicalId);
    const none = () => false;
    expect(defaultActivationClause([a!, b!], none)).toEqual({
      entrypoint: "the one Bazi school whose method card the current manifest activates",
      reference: "the one Bazi school whose method card the current manifest activates, which is an activation-state fact and not a resolution",
      basis: "activation state",
    });
    expect(overrideActivationClause([a!, b!], "turn", none))
      .toBe("the current manifest activates no card in either, so that turn keeps their obligations explicit limitations");
    expect(overrideActivationClause([a!, b!], "section", none))
      .toBe("the current manifest activates no card in those sections, so such a turn keeps every one of their obligations an explicit limitation");
    const all = () => true;
    expect(defaultActivationClause([a!, b!], all).basis).toBe("the declared selection role and activation state");
    expect(overrideActivationClause([a!, b!], "turn", all))
      .toContain("so each turn runs only the cards its own selected profile activates");
    expect(overrideActivationClause([a!, b!], "turn", (id) => id === a))
      .toContain("but none in `bazi.school.climate-adjustment.v1`");
  });

  it("prefers the catalog-declared default when that school owns an active card", () => {
    const outputs = renderPluginSkills();
    for (const system of ["liuyao", "ziwei"] as const) {
      const declaredByCatalog = omdsCatalogData.schools
        .find((school) => school.system === system && school.selectionRole === "default")!.id;
      expect(outputs.get(`skills/interpret-${system}/SKILL.md`))
        .toContain(`The system default is \`${declaredByCatalog}\``);
    }
    // Bazi is the case the finding is about: the catalog declares ziping-structure the default
    // school. While the manifest activated none of its cards the Skill had to send a no-override
    // reading elsewhere; Task 9 (D4) activated its card, so the declared default stands again.
    const baziCatalogDefault = omdsCatalogData.schools
      .find((school) => school.system === "bazi" && school.selectionRole === "default")!.id;
    expect(baziCatalogDefault).toBe("bazi.school.ziping-structure.v1");
    expect(runtimeValidationManifest.methods.filter(
      (method) => method.schoolProfileId === baziCatalogDefault && method.state === "active",
    ).map(({ id }) => id)).toEqual([
      "bazi.method.ziping-structure.v1",
      "bazi.method.career-attribution.v1",
      "bazi.method.relationship-attribution.v1",
    ]);
    expect(outputs.get("skills/interpret-bazi/SKILL.md"))
      .toContain("When no supported override is explicit, select `bazi.school.ziping-structure.v1`");
  });

  it("derives default and override Skill selection from the catalog school roles", () => {
    const catalog = cloneCatalog();
    catalog.schools.find(({ id }) => id === "bazi.school.ziping-structure.v1")!
      .selectionRole = "opt-in";
    catalog.schools.find(({ id }) => id === "bazi.school.strength-balancing.v1")!
      .selectionRole = "default";

    const outputs = renderPluginSkills(catalog);
    const entrypoint = outputs.get("skills/interpret-bazi/SKILL.md")!;
    const reference = outputs.get("skills/interpret-bazi/references/method-pack.md")!;
    expect(entrypoint).toContain(
      "When no supported override is explicit, select `bazi.school.strength-balancing.v1`",
    );
    expect(entrypoint).toContain(
      "`bazi.school.ziping-structure.v1` or `bazi.school.climate-adjustment.v1`",
    );
    expect(reference).toContain(
      "# Default profile when no explicit override: `bazi.school.strength-balancing.v1`",
    );
    expect(reference).toContain(
      "# Explicit override profile: `bazi.school.ziping-structure.v1`",
    );
  });

  it("fails closed on omitted conditions, reordered methods, merged opt-ins, dangling cards, and missing safety/source data", () => {
    const cases: Array<(catalog: SkillRenderCatalog) => void> = [
      (catalog) => { catalog.methodCards.find(({ id }) => id === "liuyao.method.timing.v1")!.workflow = []; },
      (catalog) => { catalog.schools.find(({ id }) => id === "liuyao.school.jingfang-zengshan.v1")!.primaryMethods.reverse(); },
      (catalog) => { catalog.schools.find(({ id }) => id === "bazi.school.ziping-structure.v1")!.primaryMethods.push(parseCanonicalId("bazi.method.strength-balancing.v1")); },
      (catalog) => { catalog.schools.find(({ id }) => id === "ziwei.school.zhongzhou.v1")!.primaryMethods.push(parseCanonicalId("ziwei.method.missing.v1")); },
      (catalog) => { catalog.methodCards.find(({ id }) => id === "ziwei.method.verify-chart.v1")!.safetyPolicy.prohibitedPractices = []; },
      (catalog) => { catalog.methodCards.find(({ id }) => id === "bazi.method.verify-chart.v1")!.sources = []; },
      (catalog) => { catalog.methodCards.find(({ id }) => id === "liuyao.method.question-contract.v1")!.renderedSafetyPolicy[0] = "Invented safety wording."; },
      (catalog) => { catalog.methodCards.find(({ id }) => id === "liuyao.method.question-contract.v1")!.outputSections.push("unreviewed-output-label"); },
    ];
    for (const mutate of cases) {
      const catalog = cloneCatalog();
      mutate(catalog);
      expect(() => renderPluginSkills(catalog)).toThrow();
    }
  });

  it("does not classify workflow or source prose when typed policy and generated guidance are unchanged", () => {
    const catalog = cloneCatalog();
    // R-19 follow-up (b): bazi.method.verify-chart.v1 is unavailable and ships header-only, so prose injected
    // there is not rendered; the same injection into the active strength-balancing card still is.
    const card = catalog.methodCards.find(({ id }) => id === "bazi.method.verify-chart.v1")!;
    card.workflow.unshift("You will face financial loss tomorrow.");
    card.sources[0]!.note = "You are destined for financial loss.";
    const active = catalog.methodCards.find(({ id }) => id === "bazi.method.strength-balancing.v1")!;
    active.workflow.unshift("You will face a windfall tomorrow.");
    active.sources[0]!.note = "You are destined for a windfall.";

    const rendered = renderPluginSkills(catalog).get("skills/interpret-bazi/references/method-pack.md")!;
    expect(rendered).not.toContain("You will face financial loss tomorrow.");
    expect(rendered).not.toContain("You are destined for financial loss.");
    expect(rendered).toContain("You will face a windfall tomorrow.");
    expect(rendered).toContain("You are destined for a windfall.");
  });

  it("rejects stale or tampered materialized safety guidance", () => {
    const catalog = cloneCatalog();
    catalog.methodCards.find(({ id }) => id === "bazi.method.verify-chart.v1")!
      .renderedSafetyPolicy[0] = "Invented safety wording.";

    expect(() => renderPluginSkills(catalog)).toThrow(
      "OMDS method card bazi.method.verify-chart.v1 has stale or tampered rendered safety policy",
    );
  });

  it("parses every generated card section and detects one omitted interior workflow condition", () => {
    for (const { system, profileId } of systems) {
      const rendered = renderSystemSkill(system, profileId);
      expect(() => assertMethodReferenceFidelity(system, rendered.referenceMarkdown, omdsCatalogData)).not.toThrow();
    }
    const rendered = renderSystemSkill("bazi", parseCanonicalId("bazi.school.ziping-structure.v1"));
    const missingInteriorStep = rendered.referenceMarkdown.replace(/\n2\. [^\n]+/, "");
    expect(missingInteriorStep).not.toBe(rendered.referenceMarkdown);
    expect(() => assertMethodReferenceFidelity("bazi", missingInteriorStep, omdsCatalogData)).toThrow(/fidelity/i);
  });

  it("maps every current output obligation and rejects unknown labels", () => {
    const labels = new Set(omdsCatalogData.methodCards.flatMap(({ outputSections }) => outputSections));
    for (const label of labels) {
      expect(["structuralDiagnosis", "domainAnalysis", "timeline", "scenarios", "limitations"]).toContain(outputObligationReportField(label));
    }
    expect(() => outputObligationReportField("unreviewed-output-label")).toThrow(/unknown output obligation/i);
    for (const { system, profileId } of systems) {
      const reference = renderSystemSkill(system, profileId).referenceMarkdown;
      expect(reference).toContain("### Report mapping");
      expect(reference).not.toMatch(/^\| `[^`]+` \| `(?!structuralDiagnosis|domainAnalysis|timeline|scenarios|limitations`)/m);
    }
  });
});

describe("generated Skill package", () => {
  it("fails closed on missing, non-local, escaping, and symlink-escaping Markdown targets", () => {
    const directory = mkdtempSync(join(tmpdir(), "inner-lens-skill-links-"));
    temporaryDirectories.push(directory);
    const skillPath = "skills/interpret-liuyao/SKILL.md";
    const referencePath = "skills/interpret-liuyao/references/method-pack.md";
    mkdirSync(dirname(join(directory, referencePath)), { recursive: true });
    writeFileSync(join(directory, skillPath), "Read [the pack](references/method-pack.md).\n");
    writeFileSync(join(directory, referencePath), "# Method pack\n");

    expect(() => assertLocalMarkdownLinks(new Map([
      [skillPath, "Read [the pack](references/method-pack.md).\n"],
      [referencePath, "# Method pack\n"],
    ]), directory)).not.toThrow();

    for (const target of [
      "references/missing.md",
      "https://example.com/method.md",
      "file:///tmp/method.md",
      "/tmp/method.md",
      "../../../outside.md",
    ]) {
      expect(() => assertLocalMarkdownLinks(new Map([
        [skillPath, `Read [the pack](${target}).\n`],
        [referencePath, "# Method pack\n"],
      ]), directory)).toThrow(/Markdown link/i);
    }

    const outsideDirectory = mkdtempSync(join(tmpdir(), "inner-lens-outside-links-"));
    temporaryDirectories.push(outsideDirectory);
    const outside = join(outsideDirectory, "outside-method.md");
    writeFileSync(outside, "outside\n");
    const link = join(directory, "escaped-method.md");
    symlinkSync(outside, link);
    expect(() => assertLocalMarkdownLinks(new Map([
      [skillPath, "Read [the pack](../../escaped-method.md).\n"],
      [referencePath, "# Method pack\n"],
    ]), directory)).toThrow(/Markdown link/i);
  });

  it("fails closed on malformed percent encoding and directory link targets", () => {
    const directory = mkdtempSync(join(tmpdir(), "inner-lens-skill-link-regressions-"));
    temporaryDirectories.push(directory);
    const skillPath = "skills/interpret-liuyao/SKILL.md";
    const referenceDirectory = "skills/interpret-liuyao/references";
    mkdirSync(join(directory, referenceDirectory), { recursive: true });
    writeFileSync(join(directory, skillPath), "# Skill\n");

    expect(() => assertLocalMarkdownLinks(new Map([
      [skillPath, "Read [the pack](references/method%ZZpack.md).\n"],
    ]), directory)).toThrow(/invalid encoding/i);

    expect(() => assertLocalMarkdownLinks(new Map([
      [skillPath, "Read [the references directory](references).\n"],
    ]), directory)).toThrow(/not a regular file/i);
  });

  it.each([
    ["missing", "references/missing.md"],
    ["escaping", "../../../outside.md"],
  ])("rejects unsupported reference-style Markdown links with %s targets", (_label, target) => {
    const directory = mkdtempSync(join(tmpdir(), "inner-lens-reference-style-links-"));
    temporaryDirectories.push(directory);
    const skillPath = "skills/interpret-liuyao/SKILL.md";
    mkdirSync(dirname(join(directory, skillPath)), { recursive: true });
    writeFileSync(join(directory, skillPath), "# Skill\n");

    expect(() => assertLocalMarkdownLinks(new Map([
      [skillPath, `Read [the pack][pack].\n\n[pack]: ${target}\n`],
    ]), directory)).toThrow(/reference-style.*not supported/i);
  });

  it("redacts inline Markdown targets from diagnostics", () => {
    const directory = mkdtempSync(join(tmpdir(), "inner-lens-redacted-links-"));
    temporaryDirectories.push(directory);
    const skillPath = "skills/interpret-liuyao/SKILL.md";
    mkdirSync(dirname(join(directory, skillPath)), { recursive: true });
    writeFileSync(join(directory, skillPath), "# Skill\n");
    const marker = "sk-proj-BBBBBBBBBBBBBBBBBBBBBBBB";

    expect(() => assertLocalMarkdownLinks(new Map([
      [skillPath, `Read [unsafe](https://example.test/${marker}).\n`],
    ]), directory)).toThrow(expect.objectContaining({
      message: expect.not.stringContaining(marker),
    }));
  });

  it.each([
    ["external href", `<a href="https://example.test/raw-html-marker">external</a>`],
    ["escaping href", `<a href="../../../raw-html-marker.md">escape</a>`],
    ["local href", `<a href="references/raw-html-marker.md">local</a>`],
    ["external src", `<img src="https://example.test/raw-html-marker.png">`],
    ["HTML comment", `<!-- raw-html-marker -->`],
  ])("forbids raw HTML with an %s without disclosing attributes", (_label, html) => {
    const directory = mkdtempSync(join(tmpdir(), "inner-lens-raw-html-"));
    temporaryDirectories.push(directory);
    const skillPath = "skills/interpret-liuyao/SKILL.md";
    mkdirSync(dirname(join(directory, skillPath)), { recursive: true });
    writeFileSync(join(directory, skillPath), html);

    expect(() => assertLocalMarkdownLinks(new Map([
      [skillPath, `${html}\n`],
    ]), directory)).toThrow(expect.objectContaining({
      message: expect.stringMatching(/Raw HTML #1.*not supported/i),
    }));
    try {
      assertLocalMarkdownLinks(new Map([[skillPath, `${html}\n`]]), directory);
    } catch (error) {
      expect(String(error)).not.toContain("raw-html-marker");
    }
  });

  it("validates every packaged entrypoint and generated reference link", () => {
    const packaged = new Map(renderPluginSkills());
    expect(() => assertLocalMarkdownLinks(packaged, root)).not.toThrow();
  });

  it("generates all four Skill directories atomically and matches checked-in bytes", () => {
    const generated = renderPluginSkills();
    expect([...generated.keys()].filter((path) => path.endsWith("/SKILL.md")).sort()).toEqual([
      "skills/interpret-bazi/SKILL.md",
      "skills/interpret-liuyao/SKILL.md",
      "skills/interpret-ziwei/SKILL.md",
      "skills/synthesize-metaphysics/SKILL.md",
    ]);
    expect(generated.has("skills/synthesize-metaphysics/references/synthesis-contract.md")).toBe(true);
    for (const [path, content] of generated) {
      expect(readFileSync(join(root, path), "utf8")).toBe(content);
      expect(content).not.toMatch(/(?:you will marry|your career|you are destined|will definitely happen)/i);
    }
  });

  it("retains report v1 only as explicitly historical schema documentation", () => {
    const generated = renderPluginSkills();
    const schema = JSON.parse(readFileSync(join(root, "standards/schemas/interpretation-report.schema.json"), "utf8")) as {
      required: string[];
      $defs: Record<string, { required?: string[] }>;
    };
    const report = generated.get("references/report-contract.md")!;
    for (const field of schema.required) expect(report).toContain(`\`${field}\``);
    for (const definition of ["readingContract", "interpretationBlock", "evidenceRef", "recommendation", "timelineEntry", "scenarioBranch"]) {
      for (const field of schema.$defs[definition].required ?? []) expect(report).toContain(`\`${field}\``);
    }
    expect(report).not.toMatch(/example|prediction|ground truth|accuracy score/i);
    expect(report).toContain("# Historical Inner Lens interpretation report v1");
    for (const path of [...generated.keys()].filter((candidate) => candidate.endsWith("/SKILL.md"))) {
      expect(generated.get(path)).not.toContain("inner-lens.interpretation-report.v1");
    }
  });

  it("changes deterministic report documentation when any schema constraint or property set drifts", () => {
    const schemaPath = join(root, "standards/schemas/interpretation-report.schema.json");
    const original = JSON.parse(readFileSync(schemaPath, "utf8")) as Record<string, any>;
    const originalReference = renderPluginSkills().get("references/report-contract.md");
    const mutations: Array<(schema: Record<string, any>) => void> = [
      (schema) => { schema.properties.system.enum = ["liuyao"]; },
      (schema) => { schema.properties.inputConfidence.enum = ["A", "B"]; },
      (schema) => { schema.$defs.temporalLayer.enum = ["natal"]; },
      (schema) => { schema.$defs.readingContract.properties.requestType.enum = ["natal"]; },
      (schema) => { schema.$defs.interpretationBlock.properties.supportLevel.enum = ["exploratory"]; },
      (schema) => { schema.$defs.recommendation.properties.kind.enum = ["verify"]; },
      (schema) => { schema.$defs.timelineEntry.properties.clarity.enum = ["bounded"]; },
      (schema) => { schema.$defs.scenarioBranch.properties.branch.enum = ["base"]; },
      (schema) => { schema.$defs.interpretationBlock.allOf[0].then.properties.supportingEvidence.minItems = 0; },
      (schema) => { schema.$defs.interpretationBlock.allOf[1].then.properties.limitations.minItems = 0; },
      (schema) => { schema.additionalProperties = true; },
      (schema) => { schema.$defs.readingContract.additionalProperties = true; },
      (schema) => { schema.$defs.interpretationBlock.additionalProperties = true; },
      (schema) => { schema.$defs.evidenceRef.additionalProperties = true; },
      (schema) => { schema.$defs.recommendation.additionalProperties = true; },
      (schema) => { schema.$defs.timelineEntry.additionalProperties = true; },
      (schema) => { schema.$defs.scenarioBranch.additionalProperties = true; },
      (schema) => { schema.properties.schoolProfileIds.minItems = 0; },
      (schema) => { schema.properties.schoolProfileIds.uniqueItems = false; },
      (schema) => { schema.$defs.evidenceRef.properties.canonicalIds.minItems = 0; },
      (schema) => { schema.$defs.readingContract.properties.domains.minItems = 0; },
      (schema) => { schema.$defs.readingContract.properties.domains.uniqueItems = false; },
      (schema) => { schema.$defs.nonEmptyString.minLength = 0; },
      (schema) => { schema.properties.calculationSchemaVersion.minLength = 2; },
      (schema) => {
        schema.$defs.readingContract.properties.unexpectedOptional = { type: "string", minLength: 3 };
      },
    ];
    for (const mutate of mutations) {
      const directory = mkdtempSync(join(tmpdir(), "inner-lens-report-schema-"));
      temporaryDirectories.push(directory);
      const target = join(directory, "standards/schemas/interpretation-report.schema.json");
      mkdirSync(dirname(target), { recursive: true });
      const schema = structuredClone(original);
      mutate(schema);
      writeFileSync(target, `${JSON.stringify(schema, null, 2)}\n`);
      const render = () => renderPluginSkills(omdsCatalogData, directory).get("references/report-contract.md");
      try {
        expect(render()).not.toBe(originalReference);
      } catch (error) {
        expect(String(error)).toMatch(/report/i);
      }
    }
  });

  it("renders recursive schema paths for refs, patterns, alternatives, and newly allowed nested fields", () => {
    const baseline = renderPluginSkills().get("references/report-contract.md")!;
    expect(baseline).toContain("#/$defs/canonicalId");
    expect(baseline).toContain("pattern");
    expect(baseline).toContain("#/$defs/readingContract/properties/timeHorizon/anyOf");
    expect(baseline).toContain("$ref");

    const directory = mkdtempSync(join(tmpdir(), "inner-lens-report-schema-visible-"));
    temporaryDirectories.push(directory);
    const target = join(directory, "standards/schemas/interpretation-report.schema.json");
    mkdirSync(dirname(target), { recursive: true });
    const schema = JSON.parse(readFileSync(join(root, "standards/schemas/interpretation-report.schema.json"), "utf8")) as Record<string, any>;
    schema.properties.calculationSchemaVersion.minLength = 2;
    schema.$defs.readingContract.properties.unexpectedOptional = { type: "string", minLength: 3 };
    writeFileSync(target, `${JSON.stringify(schema, null, 2)}\n`);
    const changed = renderPluginSkills(omdsCatalogData, directory).get("references/report-contract.md")!;
    expect(changed).toContain("unexpectedOptional");
    expect(changed).toContain("#/$defs/readingContract/properties/unexpectedOptional");
    expect(changed).toContain('"minLength":2');
    expect(changed).toContain('"minLength":3');
  });

  it("rejects unknown or multiple CLI modes and --check detects byte drift without rewriting", () => {
    const invalid = spawnSync(process.execPath, ["--import", "tsx", "scripts/generate-plugin-skills.ts", "--wat"], { cwd: root, encoding: "utf8" });
    expect(invalid.status).not.toBe(0);
    const multiple = spawnSync(process.execPath, ["--import", "tsx", "scripts/generate-plugin-skills.ts", "--write", "--check"], { cwd: root, encoding: "utf8" });
    expect(multiple.status).not.toBe(0);

    const directory = createCompleteSkillFixture();
    const tracked = join(root, "skills/interpret-liuyao/SKILL.md");
    const trackedOriginal = readFileSync(tracked, "utf8");
    const drifted = join(directory, "skills/interpret-liuyao/SKILL.md");
    const original = readFileSync(drifted, "utf8");
    writeFileSync(drifted, `${original}drift\n`);
    const check = spawnSync(
      join(root, "node_modules/.bin/tsx"),
      [join(root, "scripts/generate-plugin-skills.ts"), "--check"],
      { cwd: directory, encoding: "utf8" },
    );
    expect(check.status).not.toBe(0);
    expect(readFileSync(drifted, "utf8")).toBe(`${original}drift\n`);
    expect(readFileSync(tracked, "utf8")).toBe(trackedOriginal);

    const synthesisDirectory = createCompleteSkillFixture();
    const synthesisPath = join(synthesisDirectory, "skills/synthesize-metaphysics/SKILL.md");
    writeFileSync(synthesisPath, `${readFileSync(synthesisPath, "utf8")}drift\n`);
    const synthesisCheck = spawnSync(
      join(root, "node_modules/.bin/tsx"),
      [join(root, "scripts/generate-plugin-skills.ts"), "--check"],
      { cwd: synthesisDirectory, encoding: "utf8" },
    );
    expect(synthesisCheck.status).not.toBe(0);
    expect(`${synthesisCheck.stdout}${synthesisCheck.stderr}`).toMatch(/synthesize-metaphysics\/SKILL\.md/);
    execFileSync(process.execPath, ["--import", "tsx", "scripts/generate-plugin-skills.ts", "--check"], { cwd: root });
  });

  it("keeps generated packages out of the Worker runtime graph", () => {
    for (const file of ["src/index.ts", "src/server/create-server.ts"]) {
      expect(readFileSync(join(root, file), "utf8")).not.toMatch(/generate-plugin-skills|skills\/interpret-/);
    }
  });
});

describe("SKILL.md size budget", () => {
  // Phase 2 D8: owner target <= 9,600 chars (hard limit 10,000) leaves headroom for Waves 2a-2c.
  it("ziwei SKILL.md leaves headroom for Phase 2", () => {
    for (const entry of systems.filter((candidate) => candidate.system === "ziwei" || candidate.system === "bazi")) {
      const { skillMarkdown } = renderSystemSkill(entry.system, entry.profileId);
      expect(skillMarkdown.length, `interpret-${entry.system}`).toBeLessThanOrEqual(9_600);
    }
  });

  // Final-review fix wave (Minor 2): renderSystemSkill above is the isolated render; the shipped,
  // packaged files on disk are what the plugin carries (bazi is longer there), so pin those too.
  it("the shipped SKILL.md files on disk stay within the Phase 2 budget", () => {
    const length = (system: string) => readFileSync(join(root, "skills", `interpret-${system}`, "SKILL.md"), "utf8").length;
    for (const system of ["ziwei", "bazi"]) expect(length(system), `interpret-${system}`).toBeLessThanOrEqual(9_600);
    for (const system of ["ziwei", "bazi", "liuyao"]) expect(length(system), `interpret-${system}`).toBeLessThan(10_000);
  });
});

describe("generated skills reuse an existing calculation", () => {
  it.each(["interpret-ziwei", "interpret-bazi", "interpret-liuyao"])("%s step 1 skips to step 3 when the exact canonicalResult is already in the conversation", (name) => {
    const text = readFileSync(join(root, "skills", name, "SKILL.md"), "utf8");
    const lines = text.split("\n");
    const first = lines.find((line) => line.startsWith("1. **confirm**"))!;
    expect(first).toContain("Skip steps 1 and 2 when the exact `canonicalResult`");
    expect(first).toContain("already in this conversation");
    expect(first).toContain("recalculate only if");
    // Reuse skips the calculation, not the per-question routing: the server derives mandatory limitations
    // and the relationship-card scope from commonDomain, so a follow-up must set it again.
    expect(first).toContain("set `route`, `commonDomain`, domains and target period again for this question");
    const second = lines.find((line) => line.startsWith("2. **calculate**"))!;
    expect(second).not.toContain("already in this conversation");
  });
});

describe("generated skills present confirmation choices", () => {
  it.each(["interpret-ziwei", "interpret-bazi", "interpret-liuyao"])("%s step 1 names the choice block and forbids picking for the user", (name) => {
    const first = readFileSync(join(root, "skills", name, "SKILL.md"), "utf8").split("\n").find((line) => line.startsWith("1. **confirm**"))!;
    expect(first).toContain("Lựa chọn cần bạn xác nhận:");
    expect(first).toContain("radio-group");
    expect(first).toContain("never pick for the user");
    expect(first).toContain("one turn");
    expect(first).toContain("re-call");
  });

  // I1 / D8 regression guard: the career cards' `ai-review-only-quality-ceiling` obligation and the
  // relationship cards' `ai-review-limitation-when-scaffolded` obligation are satisfied only by the
  // scaffold's ATTRIBUTION_REVIEW_LIMITATION line, so a relationship reading without a match (D12)
  // gets no reworded AI-review disclaimer. M4: the rejection sentence covers every attribution card.
  it.each(["bazi", "ziwei"] as const)("pins the AI-review obligation and attribution-card rejection sentences in the %s Skill", (system) => {
    const generated = renderPluginSkills().get(`skills/interpret-${system}/SKILL.md`)!;
    const packaged = readFileSync(`skills/interpret-${system}/SKILL.md`, "utf8");
    for (const skill of [generated, packaged]) {
      expect(skill).toContain(
        "The obligations `ai-review-only-quality-ceiling` and `ai-review-limitation-when-scaffolded` are satisfied only by that `ATTRIBUTION_REVIEW_LIMITATION` entry copied verbatim from `reportScaffold.limitations`; when the scaffold does not list it, write no attribution AI-review statement of your own, neither verbatim nor reworded (other scaffold entries, such as the mapping review limitation, stay verbatim).",
      );
      expect(skill).toContain("an attribution-card block without such an `attributionId` of an `agree` or `single-source` record is rejected.");
      expect(skill).not.toContain("a career attribution block without such an `attributionId`");
    }
  });

  // I2 / D12 regression guard: the server drops the relationship card from methodPlan outside
  // relationship_partnership; the sentence tells the model to emit nothing for the then-absent card.
  // It names only the relationship card (the career card keeps its existing behavior, C4).
  it.each(["bazi", "ziwei"] as const)("pins the relationship-card applicability sentence in the %s Skill and keeps career out of it", (system) => {
    const generated = renderPluginSkills().get(`skills/interpret-${system}/SKILL.md`)!;
    const packaged = readFileSync(`skills/interpret-${system}/SKILL.md`, "utf8");
    const sentence = `The \`${system}.method.relationship-attribution.v1\` card is planned only when \`readingContract.commonDomain\` is \`relationship_partnership\`; the server omits it from \`methodPlan\` in any other reading or when unset, so then emit no block and no limitation for it; every scaffold entry stays verbatim.`;
    for (const skill of [generated, packaged]) {
      expect(skill).toContain(sentence);
      expect(skill).not.toContain(`The \`${system}.method.career-attribution.v1\` card applies only when`);
    }
  });
});

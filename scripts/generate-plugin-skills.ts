import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

import { omdsCatalogData } from "../src/standards/generated/omds-catalog.js";
import { parseCanonicalId, type CanonicalId } from "../src/standards/canonical-id.js";
import type { MethodCard, OmdsCatalogData, SchoolProfile } from "../src/standards/types.js";

type System = "liuyao" | "bazi" | "ziwei";

export interface RenderedSkill {
  skillPath: string;
  skillMarkdown: string;
  referencePath: string;
  referenceMarkdown: string;
}

export type SkillRenderCatalog = OmdsCatalogData;

interface SystemConfig {
  defaultProfileId: CanonicalId;
  calculationSchemaVersion: string;
  expectedProfiles: ReadonlyArray<{
    id: CanonicalId;
    role: "default" | "opt-in" | "deferred";
    methodIds: readonly CanonicalId[];
  }>;
}

const id = parseCanonicalId;
const SYSTEM_CONFIG: Record<System, SystemConfig> = {
  liuyao: {
    defaultProfileId: id("liuyao.school.jingfang-zengshan.v1"),
    calculationSchemaVersion: "omds.liuyao-reading.v1",
    expectedProfiles: [{
      id: id("liuyao.school.jingfang-zengshan.v1"),
      role: "default",
      methodIds: [
        id("liuyao.method.question-contract.v1"),
        id("liuyao.method.use-spirit-selection.v1"),
        id("liuyao.method.month-day-strength.v1"),
        id("liuyao.method.moving-line-effects.v1"),
        id("liuyao.method.combinations.v1"),
        id("liuyao.method.tomb-storage.v1"),
        id("liuyao.method.timing.v1"),
      ],
    }],
  },
  bazi: {
    defaultProfileId: id("bazi.school.ziping-structure.v1"),
    calculationSchemaVersion: "omds.bazi-profile.v1",
    expectedProfiles: [
      {
        id: id("bazi.school.ziping-structure.v1"),
        role: "default",
        methodIds: [
          id("bazi.method.verify-chart.v1"),
          id("bazi.method.seasonal-strength.v1"),
          id("bazi.method.ziping-structure.v1"),
          id("bazi.method.relations.v1"),
          id("bazi.method.domain-analysis.v1"),
          id("bazi.method.timing.v1"),
        ],
      },
      {
        id: id("bazi.school.strength-balancing.v1"),
        role: "opt-in",
        methodIds: [id("bazi.method.strength-balancing.v1")],
      },
      {
        id: id("bazi.school.climate-adjustment.v1"),
        role: "opt-in",
        methodIds: [id("bazi.method.climate-adjustment.v1")],
      },
    ],
  },
  ziwei: {
    defaultProfileId: id("ziwei.school.zhongzhou.v1"),
    calculationSchemaVersion: "omds.ziwei-profile.v1",
    expectedProfiles: [
      {
        id: id("ziwei.school.zhongzhou.v1"),
        role: "default",
        methodIds: [
          id("ziwei.method.verify-chart.v1"),
          id("ziwei.method.global-star-system.v1"),
          id("ziwei.method.life-body-axis.v1"),
          id("ziwei.method.palace-network.v1"),
          id("ziwei.method.four-transformations.v1"),
          id("ziwei.method.domain-analysis.v1"),
          id("ziwei.method.timing.v1"),
        ],
      },
      { id: id("ziwei.school.sanhe.v1"), role: "deferred", methodIds: [] },
      { id: id("ziwei.school.feixing.v1"), role: "deferred", methodIds: [] },
      { id: id("ziwei.school.qintian-sihua.v1"), role: "deferred", methodIds: [] },
    ],
  },
};

const SKILL_DESCRIPTIONS: Record<System, string> = {
  liuyao: "Interpret a canonical Inner Lens Liuyao casting when a user asks a specific question and needs an evidence-traceable, non-predictive reading.",
  bazi: "Interpret a canonical Inner Lens Bazi profile when a user requests a school-declared, evidence-traceable natal or timing reflection.",
  ziwei: "Interpret a canonical Inner Lens Ziwei profile when a user requests a Zhongzhou, whole-chart, evidence-traceable reflection.",
};

const USER_READING_PROSE = /\b(?:you will|your career|you are destined|will definitely happen)\b/i;

function sameIds(actual: readonly CanonicalId[], expected: readonly CanonicalId[]): boolean {
  return actual.length === expected.length && actual.every((value, index) => value === expected[index]);
}

function requiredProfile(catalog: SkillRenderCatalog, profileId: CanonicalId): SchoolProfile {
  const matches = catalog.schools.filter(({ id: candidate }) => candidate === profileId);
  if (matches.length !== 1) throw new Error(`Expected one OMDS school profile ${profileId}`);
  return matches[0];
}

function requiredCard(catalog: SkillRenderCatalog, cardId: CanonicalId): MethodCard {
  const matches = catalog.methodCards.filter(({ id: candidate }) => candidate === cardId);
  if (matches.length !== 1) throw new Error(`Expected one OMDS method card ${cardId}`);
  return matches[0];
}

function assertSource(source: MethodCard["sources"][number], owner: string): void {
  if (![source.sourceId, source.locator, source.revision, source.note].every((value) => value.trim().length > 0)) {
    throw new Error(`Incomplete OMDS source locator for ${owner}`);
  }
}

function validateProfile(
  catalog: SkillRenderCatalog,
  system: System,
  expected: SystemConfig["expectedProfiles"][number],
): SchoolProfile {
  const profile = requiredProfile(catalog, expected.id);
  if (profile.system !== system) throw new Error(`OMDS system mismatch for ${profile.id}`);
  if (!sameIds(profile.primaryMethods, expected.methodIds) || profile.optionalMethods.length !== 0) {
    throw new Error(`Unexpected OMDS method order or isolation boundary for ${profile.id}`);
  }
  if (profile.sources.length === 0) throw new Error(`Missing OMDS profile source for ${profile.id}`);
  for (const source of profile.sources) assertSource(source, profile.id);
  if (expected.role === "deferred") return profile;

  for (const methodId of profile.primaryMethods) {
    const card = requiredCard(catalog, methodId);
    if (card.system !== system || card.schoolProfileId !== profile.id) {
      throw new Error(`OMDS method card ${methodId} crosses profile boundaries`);
    }
    if (card.workflow.length === 0) throw new Error(`OMDS method card ${methodId} has no workflow`);
    if (card.prohibitedInferences.length === 0) throw new Error(`OMDS method card ${methodId} has no safety boundary`);
    if (card.outputSections.length === 0) throw new Error(`OMDS method card ${methodId} has no output obligations`);
    if (card.sources.length === 0) throw new Error(`OMDS method card ${methodId} has no source locator`);
    const generatedText = [
      ...card.workflow,
      ...card.prohibitedInferences,
      ...card.outputSections,
      ...card.sources.map(({ note }) => note),
    ];
    if (generatedText.some((value) => USER_READING_PROSE.test(value))) {
      throw new Error(`User-specific interpretation prose is not allowed in ${methodId}`);
    }
    for (const source of card.sources) assertSource(source, card.id);
  }
  return profile;
}

function bullets(values: readonly string[], format: (value: string) => string = (value) => value): string {
  return values.length === 0 ? "- None declared." : values.map((value) => `- ${format(value)}`).join("\n");
}

function renderSources(sources: SchoolProfile["sources"] | MethodCard["sources"]): string {
  return sources.map((source) => [
    `- Source \`${source.sourceId}\``,
    `  - Locator: \`${source.locator}\``,
    `  - Revision: \`${source.revision}\``,
    `  - Normalization note: ${source.note}`,
  ].join("\n")).join("\n");
}

function renderCard(card: MethodCard): string {
  return [
    `## Method card \`${card.id}\``,
    "",
    `- Method card ID: \`${card.id}\``,
    `- School profile ID: \`${card.schoolProfileId}\``,
    `- Topic: \`${card.topic}\``,
    `- Version: \`${card.version}\``,
    `- Status: \`${card.status}\``,
    "",
    "### Requires",
    "",
    bullets(card.requires, (value) => `\`${value}\``),
    "",
    "### Workflow",
    "",
    card.workflow.map((step, index) => `${index + 1}. ${step}`).join("\n"),
    "",
    "### Supporting indicators",
    "",
    bullets(card.supportingIndicators, (value) => `\`${value}\``),
    "",
    "### Counter-indicators",
    "",
    bullets(card.counterIndicators, (value) => `\`${value}\``),
    "",
    "### Output obligations",
    "",
    bullets(card.outputSections, (value) => `\`${value}\``),
    "",
    "Preserve supporting, counter, conflict, and unavailable states separately. Never fill an unavailable prerequisite from memory or source narrative.",
    "",
    "### Prohibited inferences",
    "",
    bullets(card.prohibitedInferences),
    "",
    "### Source locators and revisions",
    "",
    renderSources(card.sources),
    "",
  ].join("\n");
}

function renderProfileSection(
  catalog: SkillRenderCatalog,
  expected: SystemConfig["expectedProfiles"][number],
): string {
  const profile = requiredProfile(catalog, expected.id);
  const title = expected.role === "default" ? "Default profile" : "Isolated opt-in profile";
  return [
    `# ${title}: \`${profile.id}\``,
    "",
    `Apply these cards in the declared order below. This ${expected.role} profile is isolated; do not merge cards from another profile.`,
    "",
    "## Profile source locators and revisions",
    "",
    renderSources(profile.sources),
    "",
    ...profile.primaryMethods.map((methodId) => renderCard(requiredCard(catalog, methodId))),
  ].join("\n");
}

function renderMethodReference(system: System, catalog: SkillRenderCatalog): string {
  const config = SYSTEM_CONFIG[system];
  const executable = config.expectedProfiles.filter(({ role }) => role !== "deferred");
  const deferred = config.expectedProfiles.filter(({ role }) => role === "deferred");
  return [
    `# ${system.toUpperCase()} method pack`,
    "",
    "This procedure-only reference is generated from reviewed OMDS school profiles and method cards. Returned canonical facts remain authoritative; source notes do not supply missing facts or interpretations.",
    "",
    ...executable.map((profile) => renderProfileSection(catalog, profile)),
    ...(deferred.length === 0 ? [] : [
      "# Deferred profiles",
      "",
      "These profiles have no reviewed executable method cards and cannot be selected or inherit cards from the default profile:",
      "",
      ...deferred.map(({ id: profileId }) => `- \`${profileId}\`: unavailable`),
      "",
    ]),
  ].join("\n").replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
}

function systemBoundary(system: System): string {
  if (system === "liuyao") {
    return "Treat Liuyao as question- and casting-moment-specific. Never turn it into a natal personality profile.";
  }
  if (system === "bazi") {
    return "Keep structure, strength balancing, climate adjustment, and bridging as separate unresolved positions. The default Zi Ping profile must not silently activate an opt-in lens; bridging has no executable pack and remains unavailable.";
  }
  return "Read the global system and palace network before local symbols. Sanhe, Feixing, and Qintian Sihua are deferred and cannot be selected as executable packs.";
}

function toolInstruction(system: System): string {
  if (system === "liuyao") {
    return "Call `calculate_liuyao_chart` when six supplied line values exist. Call `cast_liuyao` only when the user explicitly requests a new virtual casting; never recast supplied lines.";
  }
  return `Call \`generate_personal_profile\` with \`system: "${system}"\` and the confirmed birth details.`;
}

function renderEntrypoint(system: System): string {
  const config = SYSTEM_CONFIG[system];
  const supportedOverrides = config.expectedProfiles.filter(({ role }) => role === "opt-in").map(({ id }) => id);
  const overrideText = supportedOverrides.length === 0
    ? "No alternate executable school is available."
    : `An override is supported only when the user explicitly selects one of: ${supportedOverrides.map((profileId) => `\`${profileId}\``).join(", ")}.`;
  return [
    "---",
    `name: interpret-${system}`,
    `description: ${SKILL_DESCRIPTIONS[system]}`,
    "---",
    "",
    `# Interpret ${system.toUpperCase()}`,
    "",
    "1. Confirm the reading contract, requested domains and time horizon, input integrity, assumptions, and missing details. Stop or mark unavailable when a missing input could change the canonical calculation.",
    `2. ${toolInstruction(system)}`,
    `3. Require the returned \`system\` to be \`${system}\` and \`schemaVersion\` to be exactly \`${config.calculationSchemaVersion}\`. Treat a mismatch as unavailable; do not repair or recalculate it.`,
    `4. Declare \`${config.defaultProfileId}\` as the default method school unless the user explicitly selects a supported override. ${overrideText} An override changes the method pack only, never the returned calculation facts.`,
    "5. Read [the generated method pack](references/method-pack.md) before reasoning. Select exactly one executable profile and apply its cards in their declared order.",
    "6. Use only fact paths and canonical IDs present in the returned result. Never import a source narrative, remembered meaning, or unstated fact.",
    "7. For each card, retain supporting evidence, counter-evidence, conflicts, unavailable prerequisites, output obligations, and limitations. Do not count repeated or overlapping facts as independent support.",
    "8. Produce `inner-lens.interpretation-report.v1` and follow [the shared report contract](../shared/references/report-contract.md). Every material finding must cite returned fact paths, canonical IDs, the selected method-card ID, and its temporal layer.",
    "9. Keep recommendations reflective and conditional. Disclose input uncertainty, unavailable evidence, school boundaries, symbolic timing limits, and prohibited professional or guaranteed-outcome inferences.",
    "",
    systemBoundary(system),
    "",
  ].join("\n");
}

type JsonSchema = {
  required: string[];
  properties: Record<string, unknown>;
  $defs: Record<string, { required?: string[] }>;
};

function loadAndValidateReportSchema(rootDir: string): JsonSchema {
  const schema = JSON.parse(readFileSync(join(rootDir, "standards/schemas/interpretation-report.schema.json"), "utf8")) as JsonSchema;
  const expectedTopLevel = ["schemaVersion", "calculationSchemaVersion", "system", "schoolProfileIds", "inputConfidence", "readingContract", "structuralDiagnosis", "domainAnalysis", "timeline", "scenarios", "limitations"];
  if (!sameStrings(schema.required, expectedTopLevel)) throw new Error("Interpretation report top-level contract drifted");
  for (const name of ["readingContract", "interpretationBlock", "evidenceRef", "recommendation", "timelineEntry", "scenarioBranch"]) {
    if (!schema.$defs[name]?.required?.length) throw new Error(`Interpretation report definition ${name} is incomplete`);
  }
  return schema;
}

function sameStrings(actual: readonly string[], expected: readonly string[]): boolean {
  return actual.length === expected.length && actual.every((value, index) => value === expected[index]);
}

function renderReportReference(rootDir: string): string {
  loadAndValidateReportSchema(rootDir);
  return `# Inner Lens interpretation report v1

Produce a closed JSON object. Do not add undeclared fields, numeric probability, likelihood, confidence, compatibility, accuracy, or quality scores.

## Top-level fields

- \`schemaVersion\`: exactly \`inner-lens.interpretation-report.v1\`.
- \`calculationSchemaVersion\`: the non-empty schema version from the canonical calculation result.
- \`system\`: \`liuyao\`, \`bazi\`, \`ziwei\`, or \`cross-method\`.
- \`schoolProfileIds\`: one or more unique canonical school-profile IDs actually used.
- \`inputConfidence\`: qualitative input integrity grade \`A\`, \`B\`, \`C\`, or \`D\`.
- \`readingContract\`: the confirmed request boundary described below.
- \`structuralDiagnosis\`: zero or more closed interpretation blocks about structure.
- \`domainAnalysis\`: zero or more closed interpretation blocks about requested domains.
- \`timeline\`: zero or more closed time-window entries; include only available deterministic temporal layers.
- \`scenarios\`: zero or more closed conditional branches.
- \`limitations\`: strings describing report-wide evidence, input, method, and scope limits.

## \`readingContract\`

- \`requestType\`: \`natal\`, \`question\`, or \`cross-method\`.
- \`domains\`: one or more unique, non-empty requested domain labels.
- \`timeHorizon\`: a non-empty requested horizon or \`null\`.

## Interpretation block

- \`blockId\`: non-empty report-local identifier.
- \`domain\`: non-empty bounded domain label.
- \`centralFinding\`: non-empty conditional finding.
- \`supportingEvidence\`: evidence references supporting the finding.
- \`counterEvidence\`: evidence references that qualify or oppose it.
- \`mechanism\`: non-empty explanation constrained to selected cards and returned facts.
- \`favorableExpression\` and \`adverseExpression\`: non-empty conditional expressions, not guaranteed outcomes.
- \`activationConditions\`: non-empty strings naming conditions under which the finding applies.
- \`observableSignals\`: non-empty strings the user can verify in lived context.
- \`recommendations\`: closed recommendation objects.
- \`supportLevel\`: \`strong-support\`, \`moderate-support\`, or \`exploratory\`; this is qualitative methodological support, not statistical confidence.
- \`limitations\`: strings naming block-specific limits. An exploratory block requires at least one limitation. Strong or moderate support requires at least one supporting evidence reference.

## \`evidenceRef\`

- \`factPath\`: non-empty path into the returned canonical calculation result.
- \`canonicalIds\`: one or more canonical IDs present at that path or directly used by the selected card.
- \`methodCardId\`: canonical ID of the card applying the evidence.
- \`temporalLayer\`: \`natal\`, \`decade\`, \`year\`, \`month\`, or \`casting-moment\`.

## \`recommendation\`

- \`kind\`: \`leverage\`, \`protect\`, \`prepare\`, \`avoid\`, or \`verify\`.
- \`text\`: non-empty reflective, conditional action text.

## \`timelineEntry\`

- \`window\`: non-empty bounded time label.
- \`layer\`: one supported temporal layer.
- \`themes\`: strings naming bounded themes.
- \`conditions\`: strings naming activation and counter-conditions.
- \`clarity\`: \`clear\`, \`bounded\`, or \`broad\`.

## \`scenarioBranch\`

- \`branch\`: \`favorable\`, \`base\`, or \`adverse\`.
- \`triggers\`: strings naming branch conditions.
- \`signals\`: strings naming observable indicators.
- \`consequence\`: non-empty conditional consequence.
- \`mitigation\`: non-empty practical response.
`;
}

function validateCatalogForSkills(catalog: SkillRenderCatalog): void {
  const expectedCardIds = new Set<CanonicalId>();
  for (const system of ["liuyao", "bazi", "ziwei"] as const) {
    for (const expected of SYSTEM_CONFIG[system].expectedProfiles) {
      validateProfile(catalog, system, expected);
      for (const methodId of expected.methodIds) expectedCardIds.add(methodId);
    }
  }
  for (const card of catalog.methodCards) {
    if (!expectedCardIds.has(card.id)) {
      throw new Error(`OMDS method card ${card.id} is not covered by a generated Skill profile`);
    }
  }
}

export function renderSystemSkill(
  system: System,
  schoolProfileId: CanonicalId,
): RenderedSkill {
  const config = SYSTEM_CONFIG[system];
  if (!config.expectedProfiles.some(({ id: profileId, role }) => profileId === schoolProfileId && role !== "deferred")) {
    throw new Error(`Unsupported executable ${system} school profile ${schoolProfileId}`);
  }
  validateCatalogForSkills(omdsCatalogData);
  return {
    skillPath: `skills/interpret-${system}/SKILL.md`,
    skillMarkdown: renderEntrypoint(system),
    referencePath: `skills/interpret-${system}/references/method-pack.md`,
    referenceMarkdown: renderMethodReference(system, omdsCatalogData),
  };
}

export function renderPluginSkills(
  catalog: SkillRenderCatalog = omdsCatalogData,
  rootDir = process.cwd(),
): ReadonlyMap<string, string> {
  validateCatalogForSkills(catalog);
  const outputs = new Map<string, string>();
  for (const system of ["liuyao", "bazi", "ziwei"] as const) {
    const config = SYSTEM_CONFIG[system];
    outputs.set(`skills/interpret-${system}/SKILL.md`, renderEntrypoint(system));
    outputs.set(`skills/interpret-${system}/references/method-pack.md`, renderMethodReference(system, catalog));
  }
  outputs.set("skills/shared/references/report-contract.md", renderReportReference(rootDir));
  return outputs;
}

function runCli(args: string[]): void {
  if (args.length !== 1 || (args[0] !== "--write" && args[0] !== "--check")) {
    throw new Error("Usage: tsx scripts/generate-plugin-skills.ts --write|--check");
  }
  const rootDir = process.cwd();
  const outputs = renderPluginSkills(omdsCatalogData, rootDir);
  if (args[0] === "--write") {
    for (const [relativePath, content] of outputs) {
      const absolutePath = join(rootDir, relativePath);
      mkdirSync(dirname(absolutePath), { recursive: true });
      writeFileSync(absolutePath, content);
    }
    return;
  }
  const drift = [...outputs].filter(([relativePath, content]) => {
    const absolutePath = join(rootDir, relativePath);
    return !existsSync(absolutePath) || readFileSync(absolutePath, "utf8") !== content;
  }).map(([relativePath]) => relativePath);
  if (drift.length > 0) throw new Error(`Generated Plugin Skills are stale: ${drift.join(", ")}`);
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli(process.argv.slice(2));
}

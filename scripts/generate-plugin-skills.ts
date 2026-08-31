import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";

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

export type ReportOutputField =
  | "structuralDiagnosis"
  | "domainAnalysis"
  | "timeline"
  | "scenarios"
  | "limitations";

const OUTPUT_OBLIGATION_FIELDS: Record<ReportOutputField, readonly string[]> = {
  structuralDiagnosis: [
    "axis-integrity", "body-palace-evidence", "branch-inventory", "brightness-and-network-placement",
    "brightness-and-transformations", "calculation-and-selection-gate", "candidate-lines",
    "candidate-occurrence-evidence", "candidate-pairs-and-triads", "candidate-state-counterchecks",
    "canonical-palace-network", "clash-and-void-counterchecks", "coexisting-relations",
    "day-master-hidden-occurrences", "day-master-map", "eligible-ordinary-candidates-or-unavailable",
    "emitted-relations", "entry-source", "envelope-integrity", "exhaustive-canonical-evidence",
    "exposure-eligibility-and-precedence", "extreme-condition-and-candidate-or-unresolved",
    "focus-line-facts", "hidden-line-check", "life-palace-evidence", "luck-pillar-integrity",
    "mapped-support-and-counter-occurrences", "matched-source-rule-or-unavailable",
    "methodological-evidence-groups", "month-command", "month-season-and-element-inventory",
    "moving-lines", "natal-transformation-inventory", "ordered-month-hidden-inventory",
    "overlap-and-dependencies", "palace-integrity", "palace-level-cross-check", "participant-integrity",
    "peer-resource-assistance", "per-palace-evidence", "pillar-integrity", "primary-to-changed-facts",
    "profile-and-source-gate", "provenance", "qualitative-evidence-inventory", "relation-counterchecks",
    "role-cross-check", "same-palace-facts", "selection-basis", "static-day-clash-candidates", "strength-context",
    "structural-links-or-unavailable", "support-control-output-drain", "supporting-and-counter-evidence",
    "supporting-counter-and-limits", "time-basis",
    "tomb-candidates", "transformation-status", "visible-and-hidden-evidence",
    "visible-and-hidden-occurrences", "void-and-release-counterchecks", "void-cross-check",
    "whole-chart-inventory",
  ],
  domainAnalysis: [
    "decision-object", "element-relation-candidates", "explicit-question",
    "provenance-and-reflection", "requested-domain", "requested-domain-and-target",
    "safety-boundary-and-reflection", "selected-focus-or-clarification", "selection-handoff",
    "structural-parties", "supporting-and-counter-conditions", "target-selection",
  ],
  timeline: [
    "annual-fact-status", "annual-layer-or-unavailable", "candidate-trigger-branches", "day-markers",
    "decade-layer-or-unavailable", "focus-state", "luck-to-natal-candidates", "month-markers",
    "natal-layer", "selected-luck-pillar", "state-and-transition-classes", "target-and-prerequisites",
    "target-period", "time-horizon", "year-activation-candidates",
  ],
  scenarios: [
    "aggregate-fan-fu-checks", "competing-effects", "conditional-natal-synthesis",
    "conditional-transition-tests", "realization-test",
  ],
  limitations: [
    "alternatives-and-missing-inputs", "conflicts-and-limits", "conflicts-and-unavailable-evidence",
    "counter-evidence-and-limits", "counter-indicators-and-limits", "counter-indicators-conflicts-and-limits",
    "evidence-boundary", "inactive-and-prohibited-useful-god-lenses", "overlap-conflicts-and-limits",
    "overlap-conflicts-and-unavailable", "proposed-source-gap-evidence", "proposed-source-gap-relations",
    "root-status-unavailable", "unavailable-dynamics-and-limits", "unresolved-alternatives",
    "unresolved-conditions", "unresolved-conflicts", "unresolved-dispute", "unresolved-disputes-and-limits",
    "unresolved-strength-evidence",
  ],
};

const outputFieldByObligation = new Map<string, ReportOutputField>();
for (const [field, labels] of Object.entries(OUTPUT_OBLIGATION_FIELDS) as Array<[ReportOutputField, readonly string[]]>) {
  for (const label of labels) {
    if (outputFieldByObligation.has(label)) throw new Error(`Duplicate output obligation mapping ${label}`);
    outputFieldByObligation.set(label, field);
  }
}

export function outputObligationReportField(label: string): ReportOutputField {
  const field = outputFieldByObligation.get(label);
  if (field === undefined) throw new Error(`Unknown output obligation pending OMDS review: ${label}`);
  return field;
}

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
  if (!sameIds(profile.primaryMethods, expected.methodIds)) {
    throw new Error(`Unexpected OMDS primary method order for ${profile.id}`);
  }
  if (new Set([...profile.primaryMethods, ...profile.optionalMethods]).size !== profile.primaryMethods.length + profile.optionalMethods.length) {
    throw new Error(`Duplicate OMDS primary or optional method for ${profile.id}`);
  }
  if (profile.sources.length === 0) throw new Error(`Missing OMDS profile source for ${profile.id}`);
  for (const source of profile.sources) assertSource(source, profile.id);
  if (expected.role === "deferred") return profile;

  for (const methodId of [...profile.primaryMethods, ...profile.optionalMethods]) {
    const card = requiredCard(catalog, methodId);
    if (card.system !== system || card.schoolProfileId !== profile.id) {
      throw new Error(`OMDS method card ${methodId} crosses profile boundaries`);
    }
    if (card.workflow.length === 0) throw new Error(`OMDS method card ${methodId} has no workflow`);
    if (card.prohibitedInferences.length === 0) throw new Error(`OMDS method card ${methodId} has no safety boundary`);
    if (card.outputSections.length === 0) throw new Error(`OMDS method card ${methodId} has no output obligations`);
    if (card.sources.length === 0) throw new Error(`OMDS method card ${methodId} has no source locator`);
    for (const output of card.outputSections) outputObligationReportField(output);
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
    "### Report mapping",
    "",
    "| Output obligation | Existing report field |",
    "| --- | --- |",
    ...card.outputSections.map((output) => `| \`${output}\` | \`${outputObligationReportField(output)}\` |`),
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
    `<!-- end method-card: ${card.id} -->`,
    "",
  ].join("\n");
}

function renderProfileSection(
  catalog: SkillRenderCatalog,
  expected: SystemConfig["expectedProfiles"][number],
  selected: boolean,
): string {
  const profile = requiredProfile(catalog, expected.id);
  const title = selected
    ? "Selected profile"
    : expected.role === "default"
      ? "Separately selectable default profile"
      : "Separately selectable opt-in profile";
  return [
    `# ${title}: \`${profile.id}\``,
    "",
    `Apply these cards in the declared order below only when this profile is selected. This ${expected.role} profile is isolated; do not merge cards from another profile.`,
    "",
    "## Profile source locators and revisions",
    "",
    renderSources(profile.sources),
    "",
    ...profile.primaryMethods.map((methodId) => renderCard(requiredCard(catalog, methodId))),
    ...(profile.optionalMethods.length === 0 ? [] : [
      "## Inactive optional methods",
      "",
      "The following cards remain inactive by default. Activate them only through an explicit reading-contract selection, in the declared order shown; activation never changes calculation facts or permits school mixing.",
      "",
      ...profile.optionalMethods.map((methodId) => renderCard(requiredCard(catalog, methodId))),
    ]),
  ].join("\n");
}

function renderMethodReference(system: System, selectedProfileId: CanonicalId, catalog: SkillRenderCatalog): string {
  const config = SYSTEM_CONFIG[system];
  const executable = config.expectedProfiles.filter(({ role }) => role !== "deferred");
  const selected = executable.find(({ id: profileId }) => profileId === selectedProfileId);
  if (selected === undefined) throw new Error(`Unsupported executable ${system} school profile ${selectedProfileId}`);
  const orderedExecutable = [selected, ...executable.filter(({ id: profileId }) => profileId !== selectedProfileId)];
  const deferred = config.expectedProfiles.filter(({ role }) => role === "deferred");
  return [
    `# ${system.toUpperCase()} method pack`,
    "",
    "This procedure-only reference is generated from reviewed OMDS school profiles and method cards. Returned canonical facts remain authoritative; source notes do not supply missing facts or interpretations.",
    "",
    ...orderedExecutable.map((profile) => renderProfileSection(catalog, profile, profile.id === selectedProfileId)),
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

interface ParsedCardSection {
  id: string;
  schoolProfileId: string;
  topic: string;
  version: number;
  status: string;
  requires: string[];
  workflow: string[];
  supportingIndicators: string[];
  counterIndicators: string[];
  outputSections: string[];
  reportMappings: Array<{ obligation: string; field: string }>;
  prohibitedInferences: string[];
  sources: Array<{ sourceId: string; locator: string; revision: string; note: string }>;
}

function escaped(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function subsection(body: string, heading: string, nextHeading: string): string {
  const match = body.match(new RegExp(`^### ${escaped(heading)}\\n\\n([\\s\\S]*?)(?=^### ${escaped(nextHeading)}\\n)`, "m"));
  if (match?.[1] === undefined) throw new Error(`Generated method reference fidelity failure: missing ${heading}`);
  return match[1].trim();
}

function codeBullets(body: string): string[] {
  if (body === "- None declared.") return [];
  return [...body.matchAll(/^- `([^`]+)`$/gm)].map((match) => match[1]);
}

function textBullets(body: string): string[] {
  if (body === "- None declared.") return [];
  return body.split("\n").filter((line) => line.startsWith("- ")).map((line) => line.slice(2));
}

function parseCardSections(markdown: string): ParsedCardSection[] {
  const cards: ParsedCardSection[] = [];
  const pattern = /^## Method card `([^`]+)`\n\n([\s\S]*?)^<!-- end method-card: \1 -->$/gm;
  for (const match of markdown.matchAll(pattern)) {
    const cardId = match[1];
    const body = match[2];
    if (cardId === undefined || body === undefined) continue;
    const metadata = (label: string): string => {
      const found = body.match(new RegExp("^- " + escaped(label) + ": `([^`]+)`$", "m"));
      if (found?.[1] === undefined) throw new Error(`Generated method reference fidelity failure: ${cardId} ${label}`);
      return found[1];
    };
    const workflowBody = subsection(body, "Workflow", "Supporting indicators");
    const sourcesBody = body.split("### Source locators and revisions\n\n")[1]?.trim();
    if (sourcesBody === undefined) throw new Error(`Generated method reference fidelity failure: ${cardId} sources`);
    const sources = [...sourcesBody.matchAll(/^- Source `([^`]+)`\n  - Locator: `([^`]+)`\n  - Revision: `([^`]+)`\n  - Normalization note: ([^\n]+)$/gm)].map((source) => ({
      sourceId: source[1]!, locator: source[2]!, revision: source[3]!, note: source[4]!,
    }));
    cards.push({
      id: cardId,
      schoolProfileId: metadata("School profile ID"),
      topic: metadata("Topic"),
      version: Number(metadata("Version")),
      status: metadata("Status"),
      requires: codeBullets(subsection(body, "Requires", "Workflow")),
      workflow: [...workflowBody.matchAll(/^\d+\. ([^\n]+)$/gm)].map((step) => step[1]!),
      supportingIndicators: codeBullets(subsection(body, "Supporting indicators", "Counter-indicators")),
      counterIndicators: codeBullets(subsection(body, "Counter-indicators", "Output obligations")),
      outputSections: codeBullets(subsection(body, "Output obligations", "Report mapping")),
      reportMappings: [...subsection(body, "Report mapping", "Prohibited inferences").matchAll(/^\| `([^`]+)` \| `([^`]+)` \|$/gm)].map((row) => ({ obligation: row[1]!, field: row[2]! })),
      prohibitedInferences: textBullets(subsection(body, "Prohibited inferences", "Source locators and revisions")),
      sources,
    });
  }
  return cards;
}

export function assertMethodReferenceFidelity(
  system: System,
  markdown: string,
  catalog: SkillRenderCatalog = omdsCatalogData,
): void {
  const selectedMatch = markdown.match(/^# Selected profile: `([^`]+)`$/m);
  if (selectedMatch?.[1] === undefined) throw new Error("Generated method reference fidelity failure: selected profile");
  const selectedProfileId = selectedMatch[1];
  const config = SYSTEM_CONFIG[system];
  const executable = config.expectedProfiles.filter(({ role }) => role !== "deferred");
  const selected = executable.find(({ id: profileId }) => profileId === selectedProfileId);
  if (selected === undefined) throw new Error("Generated method reference fidelity failure: unsupported selected profile");
  const orderedProfiles = [selected, ...executable.filter(({ id: profileId }) => profileId !== selected.id)];
  const expectedCards = orderedProfiles.flatMap(({ id: profileId }) => {
    const profile = requiredProfile(catalog, profileId);
    return [...profile.primaryMethods, ...profile.optionalMethods].map((cardId) => requiredCard(catalog, cardId));
  });
  const parsed = parseCardSections(markdown);
  if (!sameStrings(parsed.map(({ id: cardId }) => cardId), expectedCards.map(({ id: cardId }) => cardId))) {
    throw new Error("Generated method reference fidelity failure: card order or coverage");
  }
  for (let index = 0; index < expectedCards.length; index += 1) {
    const card = expectedCards[index]!;
    const expected: ParsedCardSection = {
      id: card.id,
      schoolProfileId: card.schoolProfileId,
      topic: card.topic,
      version: card.version,
      status: card.status,
      requires: [...card.requires],
      workflow: [...card.workflow],
      supportingIndicators: [...card.supportingIndicators],
      counterIndicators: [...card.counterIndicators],
      outputSections: [...card.outputSections],
      reportMappings: card.outputSections.map((obligation) => ({ obligation, field: outputObligationReportField(obligation) })),
      prohibitedInferences: [...card.prohibitedInferences],
      sources: card.sources.map(({ sourceId, locator, revision, note }) => ({ sourceId, locator, revision, note })),
    };
    if (!isDeepStrictEqual(parsed[index], expected)) {
      throw new Error(`Generated method reference fidelity failure: ${card.id}`);
    }
  }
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

function renderEntrypoint(system: System, selectedProfileId: CanonicalId): string {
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
    `Selected method school: \`${selectedProfileId}\`.`,
    "",
    "1. Confirm the reading contract, requested domains and time horizon, input integrity, assumptions, and missing details. Stop or mark unavailable when a missing input could change the canonical calculation.",
    `2. ${toolInstruction(system)}`,
    `3. Require the returned \`system\` to be \`${system}\` and \`schemaVersion\` to be exactly \`${config.calculationSchemaVersion}\`. Treat a mismatch as unavailable; do not repair or recalculate it.`,
    `4. Use \`${selectedProfileId}\` as the selected method school for this rendered package. The system default is \`${config.defaultProfileId}\`. ${overrideText} A profile selection changes the method pack only, never the returned calculation facts.`,
    "5. Read [the generated method pack](references/method-pack.md) before reasoning. Apply the selected profile's primary cards in declared order. Optional cards remain inactive unless the reading contract explicitly selects them; then append only those selected cards in the profile's declared optional order.",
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
  properties: Record<string, any>;
  additionalProperties: boolean;
  $defs: Record<string, any>;
};

function requireSchemaEqual(actual: unknown, expected: unknown, label: string): void {
  if (!isDeepStrictEqual(actual, expected)) throw new Error(`Interpretation report schema drift: ${label}`);
}

function loadAndValidateReportSchema(rootDir: string): JsonSchema {
  const schema = JSON.parse(readFileSync(join(rootDir, "standards/schemas/interpretation-report.schema.json"), "utf8")) as JsonSchema;
  const expectedTopLevel = ["schemaVersion", "calculationSchemaVersion", "system", "schoolProfileIds", "inputConfidence", "readingContract", "structuralDiagnosis", "domainAnalysis", "timeline", "scenarios", "limitations"];
  requireSchemaEqual(schema.required, expectedTopLevel, "top-level required fields");
  requireSchemaEqual(Object.keys(schema.properties), expectedTopLevel, "top-level properties");
  requireSchemaEqual(schema.additionalProperties, false, "top-level closed object");
  requireSchemaEqual(schema.properties.schemaVersion?.const, "inner-lens.interpretation-report.v1", "schemaVersion const");
  requireSchemaEqual(schema.properties.system?.enum, ["liuyao", "bazi", "ziwei", "cross-method"], "system enum");
  requireSchemaEqual(schema.properties.inputConfidence?.enum, ["A", "B", "C", "D"], "inputConfidence enum");
  requireSchemaEqual(
    { minItems: schema.properties.schoolProfileIds?.minItems, uniqueItems: schema.properties.schoolProfileIds?.uniqueItems },
    { minItems: 1, uniqueItems: true },
    "schoolProfileIds cardinality and uniqueness",
  );
  requireSchemaEqual(schema.$defs.nonEmptyString?.minLength, 1, "non-empty strings");
  requireSchemaEqual(schema.$defs.temporalLayer?.enum, ["natal", "decade", "year", "month", "casting-moment"], "temporalLayer enum");

  const objectContracts = {
    readingContract: ["requestType", "domains", "timeHorizon"],
    interpretationBlock: ["blockId", "domain", "centralFinding", "supportingEvidence", "counterEvidence", "mechanism", "favorableExpression", "adverseExpression", "activationConditions", "observableSignals", "recommendations", "supportLevel", "limitations"],
    evidenceRef: ["factPath", "canonicalIds", "methodCardId", "temporalLayer"],
    recommendation: ["kind", "text"],
    timelineEntry: ["window", "layer", "themes", "conditions", "clarity"],
    scenarioBranch: ["branch", "triggers", "signals", "consequence", "mitigation"],
  } as const;
  for (const [name, required] of Object.entries(objectContracts)) {
    requireSchemaEqual(schema.$defs[name]?.required, required, `${name} required fields`);
    requireSchemaEqual(schema.$defs[name]?.additionalProperties, false, `${name} closed object`);
  }
  requireSchemaEqual(schema.$defs.readingContract?.properties?.requestType?.enum, ["natal", "question", "cross-method"], "requestType enum");
  requireSchemaEqual(
    { minItems: schema.$defs.readingContract?.properties?.domains?.minItems, uniqueItems: schema.$defs.readingContract?.properties?.domains?.uniqueItems },
    { minItems: 1, uniqueItems: true },
    "reading domains cardinality and uniqueness",
  );
  requireSchemaEqual(schema.$defs.interpretationBlock?.properties?.supportLevel?.enum, ["strong-support", "moderate-support", "exploratory"], "supportLevel enum");
  requireSchemaEqual(schema.$defs.recommendation?.properties?.kind?.enum, ["leverage", "protect", "prepare", "avoid", "verify"], "recommendation kind enum");
  requireSchemaEqual(schema.$defs.timelineEntry?.properties?.clarity?.enum, ["clear", "bounded", "broad"], "timeline clarity enum");
  requireSchemaEqual(schema.$defs.scenarioBranch?.properties?.branch?.enum, ["favorable", "base", "adverse"], "scenario branch enum");
  requireSchemaEqual(schema.$defs.evidenceRef?.properties?.canonicalIds?.minItems, 1, "evidence canonicalIds cardinality");
  requireSchemaEqual(schema.$defs.interpretationBlock?.allOf, [
    {
      if: { properties: { supportLevel: { enum: ["strong-support", "moderate-support"] } }, required: ["supportLevel"] },
      then: { properties: { supportingEvidence: { type: "array", minItems: 1 } } },
    },
    {
      if: { properties: { supportLevel: { const: "exploratory" } }, required: ["supportLevel"] },
      then: { properties: { limitations: { type: "array", minItems: 1 } } },
    },
  ], "interpretation-block conditionals");
  return schema;
}

function sameStrings(actual: readonly string[], expected: readonly string[]): boolean {
  return actual.length === expected.length && actual.every((value, index) => value === expected[index]);
}

function renderReportReference(rootDir: string): string {
  loadAndValidateReportSchema(rootDir);
  return `# Inner Lens interpretation report v1

Produce a closed JSON object. Do not add undeclared fields, numeric probability, likelihood, confidence, compatibility, accuracy, or quality scores.

## Method-card output obligations

Every generated card maps each obligation label to exactly one existing field: \`structuralDiagnosis\`, \`domainAnalysis\`, \`timeline\`, \`scenarios\`, or \`limitations\`. Follow the per-card table; never use an obligation label as an additional JSON property.

- For \`structuralDiagnosis\` or \`domainAnalysis\`, create a block only for a material bounded finding. Put exact supporting occurrences in \`supportingEvidence\` and exact qualifying or opposing occurrences in \`counterEvidence\`.
- A conflict keeps both evidence chains visible: retain support in \`supportingEvidence\`, place the conflicting occurrence in \`counterEvidence\`, describe the unresolved conflict in the block \`limitations\`, and lower \`supportLevel\` when appropriate. Never count the conflicted group as support.
- For \`timeline\`, create an entry only from an available deterministic temporal fact. For \`scenarios\`, create a branch only from an explicit card condition plus compatible user context; do not invent a consequence, trigger, or meaning to fill the shape.
- When an obligation or prerequisite is unavailable, add a concise \`limitations\` item naming the method-card ID and obligation; do not create empty evidence or an extra property. If a whole mapped block, timeline, or scenario is unavailable, omit it and retain that limitation.
- Non-material inventories remain in the canonical calculation result. Cite only occurrences that become material evidence; otherwise retain completion or unavailability as a concise \`limitations\` item rather than copying raw inventory or manufacturing a finding.
- Labels mapped directly to \`limitations\` always become limitation strings. They never satisfy a supporting-evidence gate.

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
      const profile = requiredProfile(catalog, expected.id);
      for (const methodId of [...profile.primaryMethods, ...profile.optionalMethods]) expectedCardIds.add(methodId);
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
  const referenceMarkdown = renderMethodReference(system, schoolProfileId, omdsCatalogData);
  assertMethodReferenceFidelity(system, referenceMarkdown, omdsCatalogData);
  return {
    skillPath: `skills/interpret-${system}/SKILL.md`,
    skillMarkdown: renderEntrypoint(system, schoolProfileId),
    referencePath: `skills/interpret-${system}/references/method-pack.md`,
    referenceMarkdown,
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
    const referenceMarkdown = renderMethodReference(system, config.defaultProfileId, catalog);
    assertMethodReferenceFidelity(system, referenceMarkdown, catalog);
    outputs.set(`skills/interpret-${system}/SKILL.md`, renderEntrypoint(system, config.defaultProfileId));
    outputs.set(`skills/interpret-${system}/references/method-pack.md`, referenceMarkdown);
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

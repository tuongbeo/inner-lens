import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";

import { omdsCatalogData } from "../src/standards/generated/omds-catalog.js";
import { renderMethodSafetyPolicy } from "../src/policies/method-safety-policy.js";
import { parseCanonicalId, type CanonicalId } from "../src/standards/canonical-id.js";
// Activation state is not part of the OMDS catalog: it lives in
// `standards/activation/method-activation.yaml` and reaches consumers through the generated
// runtime validation manifest. This generator reads it from exactly the same generated artifact
// the Worker's own model-facing instruction surface reads it from
// (`activationPosture()` in `src/policies/conversation-policy.ts`), so a Skill instruction and a
// tool description can never disagree about which cards this release actually activated.
// `check:runtime-manifest` regenerates that manifest before `check:skills` runs.
import { runtimeValidationManifest } from "../src/standards/generated/runtime-validation-manifest.js";
import type { GeneratedMethodCard, OmdsCatalogData, SchoolProfile } from "../src/standards/types.js";

type System = "liuyao" | "bazi" | "ziwei";

export interface RenderedSkill {
  skillPath: string;
  skillMarkdown: string;
  referencePath: string;
  referenceMarkdown: string;
}

export type SkillRenderCatalog = OmdsCatalogData;

const MARKDOWN_LINK = /\[[^\]\n]*\]\(\s*(?:<([^>\n]+)>|([^\s)\n]+))(?:\s+["'][^)\n]*["'])?\s*\)/g;
const REFERENCE_STYLE_LINK = /!?\[[^\]\n]+\]\[[^\]\n]*\]/;
const REFERENCE_STYLE_DEFINITION = /^[ \t]{0,3}\[[^\]\n]+\]:[ \t]+\S.*$/m;
const COMMONMARK_AUTOLINK = /<(?:(?:[A-Za-z][A-Za-z0-9+.-]{1,31}:[^<>\s]*)|(?:[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+))>/g;
const RAW_HTML = /<(?:!--[\s\S]*?--|!\[CDATA\[[\s\S]*?\]\]|![A-Za-z][^<>]*|\?[^<>]*\?|\/?[A-Za-z][A-Za-z0-9-]*(?:[ \t\r\n]+[^<>]*?)?\/?)>/g;

function staysInside(rootDir: string, candidate: string): boolean {
  const pathFromRoot = relative(rootDir, candidate);
  return pathFromRoot === "" || (!pathFromRoot.startsWith(`..${sep}`) && pathFromRoot !== ".." && !isAbsolute(pathFromRoot));
}

/** Fail closed when packaged Markdown points outside the plugin or at a missing/non-file target. */
export function assertLocalMarkdownLinks(files: ReadonlyMap<string, string>, rootDir = process.cwd()): void {
  const archiveRoot = realpathSync(rootDir);
  for (const [sourcePath, markdown] of files) {
    if (isAbsolute(sourcePath)) throw new Error(`Markdown source path must be plugin-relative: ${sourcePath}`);
    const sourceAbsolute = resolve(archiveRoot, sourcePath);
    if (!staysInside(archiveRoot, sourceAbsolute) || !existsSync(sourceAbsolute)) {
      throw new Error(`Markdown source is missing or escapes the plugin archive: ${sourcePath}`);
    }
    const sourceReal = realpathSync(sourceAbsolute);
    if (!staysInside(archiveRoot, sourceReal) || !statSync(sourceReal).isFile()) {
      throw new Error(`Markdown source is not a regular file inside the plugin archive: ${sourcePath}`);
    }

    if (REFERENCE_STYLE_LINK.test(markdown) || REFERENCE_STYLE_DEFINITION.test(markdown)) {
      throw new Error(`Reference-style Markdown links in ${sourcePath} are not supported`);
    }
    let rawHtmlOrdinal = 0;
    for (const _match of markdown.matchAll(RAW_HTML)) {
      rawHtmlOrdinal += 1;
      throw new Error(`Raw HTML #${rawHtmlOrdinal} in ${sourcePath} is not supported`);
    }
    let autolinkOrdinal = 0;
    for (const _match of markdown.matchAll(COMMONMARK_AUTOLINK)) {
      autolinkOrdinal += 1;
      throw new Error(`CommonMark autolink #${autolinkOrdinal} in ${sourcePath} is not supported`);
    }
    let linkOrdinal = 0;
    for (const match of markdown.matchAll(MARKDOWN_LINK)) {
      linkOrdinal += 1;
      const rawTarget = match[1] ?? match[2] ?? "";
      const targetFingerprint = createHash("sha256").update(rawTarget).digest("hex").slice(0, 12);
      const targetLabel = `link #${linkOrdinal} target sha256:${targetFingerprint}`;
      if (
        rawTarget.length === 0
        || rawTarget.startsWith("#")
        || rawTarget.startsWith("/")
        || rawTarget.startsWith("~")
        || /^[A-Za-z][A-Za-z0-9+.-]*:/.test(rawTarget)
      ) throw new Error(`Markdown ${targetLabel} in ${sourcePath} must be a local plugin-relative file`);

      let decodedTarget: string;
      try {
        decodedTarget = decodeURIComponent(rawTarget.split(/[?#]/, 1)[0]!);
      } catch {
        throw new Error(`Markdown ${targetLabel} in ${sourcePath} has invalid encoding`);
      }
      if (decodedTarget.length === 0 || decodedTarget.includes("\0")) {
        throw new Error(`Markdown ${targetLabel} in ${sourcePath} has no local file target`);
      }
      const targetAbsolute = resolve(dirname(sourceAbsolute), decodedTarget);
      if (!staysInside(archiveRoot, targetAbsolute) || !existsSync(targetAbsolute)) {
        throw new Error(`Markdown ${targetLabel} in ${sourcePath} is missing or escapes the plugin archive`);
      }
      const targetReal = realpathSync(targetAbsolute);
      if (!staysInside(archiveRoot, targetReal) || !statSync(targetReal).isFile()) {
        throw new Error(`Markdown ${targetLabel} in ${sourcePath} is not a regular file inside the plugin archive`);
      }
    }
  }
}

interface SystemConfig {
  calculationSchemaVersion: string;
  expectedProfiles: ReadonlyArray<{
    id: CanonicalId;
    methodIds: readonly CanonicalId[];
  }>;
}

const id = parseCanonicalId;
const SYSTEM_CONFIG: Record<System, SystemConfig> = {
  liuyao: {
    calculationSchemaVersion: "omds.liuyao-reading.v1",
    expectedProfiles: [{
      id: id("liuyao.school.jingfang-zengshan.v1"),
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
    calculationSchemaVersion: "omds.bazi-profile.v1",
    expectedProfiles: [
      {
        id: id("bazi.school.ziping-structure.v1"),
        methodIds: [
          id("bazi.method.verify-chart.v1"),
          id("bazi.method.seasonal-strength.v1"),
          id("bazi.method.ziping-structure.v1"),
          id("bazi.method.relations.v1"),
          id("bazi.method.domain-analysis.v1"),
          id("bazi.method.timing.v1"),
          id("bazi.method.career-attribution.v1"),
          id("bazi.method.relationship-attribution.v1"),
          id("bazi.method.family-structure.v1"),
        ],
      },
      {
        id: id("bazi.school.strength-balancing.v1"),
        methodIds: [id("bazi.method.strength-balancing.v1")],
      },
      {
        id: id("bazi.school.climate-adjustment.v1"),
        methodIds: [id("bazi.method.climate-adjustment.v1")],
      },
    ],
  },
  ziwei: {
    calculationSchemaVersion: "omds.ziwei-profile.v1",
    expectedProfiles: [
      {
        id: id("ziwei.school.zhongzhou.v1"),
        methodIds: [
          id("ziwei.method.verify-chart.v1"),
          id("ziwei.method.global-star-system.v1"),
          id("ziwei.method.life-body-axis.v1"),
          id("ziwei.method.palace-network.v1"),
          id("ziwei.method.four-transformations.v1"),
          id("ziwei.method.domain-analysis.v1"),
          id("ziwei.method.timing.v1"),
          id("ziwei.method.long-cycle.v1"),
          id("ziwei.method.annual-cycle.v1"),
          id("ziwei.method.career-attribution.v1"),
          id("ziwei.method.relationship-attribution.v1"),
          id("ziwei.method.family-property-domain.v1"),
          id("ziwei.method.inner-life-structure.v1"),
        ],
      },
      { id: id("ziwei.school.sanhe.v1"), methodIds: [] },
      { id: id("ziwei.school.feixing.v1"), methodIds: [] },
      { id: id("ziwei.school.qintian-sihua.v1"), methodIds: [] },
    ],
  },
};

const SKILL_DESCRIPTIONS: Record<System, string> = {
  liuyao: "Interpret a canonical Inner Lens Liuyao casting when a user asks a specific question and needs an evidence-traceable, non-predictive reading.",
  bazi: "Interpret a canonical Inner Lens Bazi profile when a user requests a school-declared, evidence-traceable natal or timing reflection.",
  ziwei: "Interpret a canonical Inner Lens Ziwei profile when a user requests a Zhongzhou, whole-chart, evidence-traceable reflection.",
};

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
    "agreed-attributions-with-named-texts", "closed-structural-block", "decision-object", "element-relation-candidates", "explicit-question",
    "matched-attributions-or-none", "provenance-and-reflection", "requested-domain", "requested-domain-and-target",
    "safety-boundary-and-reflection", "selected-focus-or-clarification", "selection-handoff", "single-source-attributions-with-named-texts",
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
    "ai-review-limitation-when-scaffolded", "ai-review-only-quality-ceiling", "alternatives-and-missing-inputs", "conflicts-and-limits", "conflicts-and-unavailable-evidence",
    "counter-evidence-and-limits", "counter-indicators-and-limits", "counter-indicators-conflicts-and-limits",
    "evidence-boundary", "inactive-and-prohibited-useful-god-lenses", "overlap-conflicts-and-limits",
    "overlap-conflicts-and-unavailable", "partial-or-conflicting-texts-in-limitations", "proposed-source-gap-evidence", "proposed-source-gap-relations",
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

function expectedProfilesWithRole(catalog: SkillRenderCatalog, system: System, role: SchoolProfile["selectionRole"]): SystemConfig["expectedProfiles"] {
  return SYSTEM_CONFIG[system].expectedProfiles.filter((expected) => requiredProfile(catalog, expected.id).selectionRole === role);
}

function defaultProfile(catalog: SkillRenderCatalog, system: System): SystemConfig["expectedProfiles"][number] {
  const defaults = expectedProfilesWithRole(catalog, system, "default");
  if (defaults.length !== 1) {
    throw new Error(`Expected exactly one default ${system} school profile; found ${defaults.length}`);
  }
  return defaults[0]!;
}

/** Method cards this release actually activated for one system, in prepared method-plan order. */
function activeCardIds(system: System): CanonicalId[] {
  return runtimeValidationManifest.methods
    .filter((method) => method.system === system && method.state === "active")
    .sort((left, right) => left.order - right.order)
    .map(({ id }) => id);
}

function systemCardCount(system: System): number {
  return runtimeValidationManifest.methods.filter((method) => method.system === system).length;
}

function profileOwnsActiveCard(profileId: CanonicalId): boolean {
  return runtimeValidationManifest.methods.some(
    (method) => method.schoolProfileId === profileId && method.state === "active",
  );
}

/**
 * Plan 5 final-review finding C-2. The Skill's declared default school is the school a reading
 * with no explicit override actually selects, so it must be a school that can produce a validated
 * claim. Task 6 reverted `bazi.method.ziping-structure.v1` and
 * `bazi.method.climate-adjustment.v1` to `unavailable`, which left the OMDS-declared default Bazi
 * school (`bazi.school.ziping-structure.v1`) with zero active cards: a default Bazi reading could
 * never carry a claim while the release published `systems.bazi.status: "active"`.
 *
 * This resolves the *runtime selection* the Skill instructs, never the OMDS standards data: the
 * reviewed school profiles keep their declared `selectionRole`, and the reviewed dispute waiver in
 * `standards/activation/method-activation.yaml` keeps its position that
 * `bazi.school.strength-balancing.v1` is one of four still-proposed, separately selectable lenses.
 * Preferring it here is an activation-state consequence, not a ruling on
 * `bazi.dispute.useful-god-concepts`; the generated Skill and method pack say so explicitly, and
 * `test/plugin/skills.test.ts` asserts every declared default owns at least one active card, so
 * this cannot silently rot if activation state changes again.
 */
function skillDefaultProfileId(catalog: SkillRenderCatalog, system: System): CanonicalId {
  const declared = defaultProfile(catalog, system).id;
  if (profileOwnsActiveCard(declared)) return declared;
  const withActiveCard = SYSTEM_CONFIG[system].expectedProfiles.find((expected) => (
    requiredProfile(catalog, expected.id).selectionRole !== "deferred"
    && profileOwnsActiveCard(expected.id)
  ));
  // With no active card anywhere in the system, the declared default stands and the drafting
  // instruction below states the facts-and-limitations posture instead of inventing capability.
  return withActiveCard?.id ?? declared;
}

/**
 * Task 9 (career attribution plan, D4). Once more than one Bazi school owns an active card, the
 * generated Skill must not keep claiming the default is "the one" activated school or that no
 * override owns an active card. These clauses derive that wording from the manifest; with at most
 * one active school they render exactly as before.
 */
export function defaultActivationClause(
  overrideIds: readonly CanonicalId[],
  ownsActiveCard: (profileId: CanonicalId) => boolean = profileOwnsActiveCard,
): { entrypoint: string; reference: string; basis: string } {
  if (overrideIds.some(ownsActiveCard)) {
    // More than one school owns an active card, so activation alone cannot be the basis of the
    // default: it is the catalog-declared default school, and it owns an active card.
    return {
      entrypoint: "the catalog-declared default school (selection role `default`) that owns an active card",
      reference: "the catalog-declared default school (selection role `default`) that owns an active card, which follows the declared selection role and activation state and is not a resolution",
      basis: "the declared selection role and activation state",
    };
  }
  return {
    entrypoint: "the one Bazi school whose method card the current manifest activates",
    reference: "the one Bazi school whose method card the current manifest activates, which is an activation-state fact and not a resolution",
    basis: "activation state",
  };
}

export function overrideActivationClause(
  overrideIds: readonly CanonicalId[],
  subject: "turn" | "section",
  ownsActiveCard: (profileId: CanonicalId) => boolean = profileOwnsActiveCard,
): string {
  const withActive = overrideIds.filter(ownsActiveCard);
  const without = overrideIds.filter((id) => !ownsActiveCard(id));
  const list = (ids: readonly CanonicalId[]) => ids.map((id) => `\`${id}\``).join(" and ");
  if (withActive.length === 0) {
    return subject === "turn"
      ? "the current manifest activates no card in either, so that turn keeps their obligations explicit limitations"
      : "the current manifest activates no card in those sections, so such a turn keeps every one of their obligations an explicit limitation";
  }
  const activated = `the current manifest activates cards in ${list(withActive)}`;
  return without.length === 0
    ? `${activated}, so each turn runs only the cards its own selected profile activates`
    : `${activated} but none in ${list(without)}, so a turn selecting ${list(without)} keeps its obligations explicit limitations`;
}

/** Every executable profile a reading may explicitly select instead of the declared default. */
function selectableOverrideIds(
  catalog: SkillRenderCatalog,
  system: System,
  defaultProfileId: CanonicalId,
): CanonicalId[] {
  return SYSTEM_CONFIG[system].expectedProfiles
    .filter((expected) => (
      requiredProfile(catalog, expected.id).selectionRole !== "deferred"
      && expected.id !== defaultProfileId
    ))
    .map(({ id }) => id);
}

function requiredCard(catalog: SkillRenderCatalog, cardId: CanonicalId): GeneratedMethodCard {
  const matches = catalog.methodCards.filter(({ id: candidate }) => candidate === cardId);
  if (matches.length !== 1) throw new Error(`Expected one OMDS method card ${cardId}`);
  return matches[0];
}

function assertSource(source: GeneratedMethodCard["sources"][number], owner: string): void {
  if (![source.sourceId, source.locator, source.revision, source.note].every((value) => value.trim().length > 0)) {
    throw new Error(`Incomplete OMDS source locator for ${owner}`);
  }
}

function assertRenderedSafetyPolicyFidelity(card: GeneratedMethodCard): void {
  if (!isDeepStrictEqual(card.renderedSafetyPolicy, renderMethodSafetyPolicy(card))) {
    throw new Error(`OMDS method card ${card.id} has stale or tampered rendered safety policy`);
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
  if (profile.selectionRole === "deferred") {
    if (profile.primaryMethods.length > 0 || profile.optionalMethods.length > 0) {
      throw new Error(`Deferred OMDS school ${profile.id} cannot declare executable methods`);
    }
    if (catalog.methodCards.some(({ schoolProfileId }) => schoolProfileId === profile.id)) {
      throw new Error(`Deferred OMDS school ${profile.id} cannot own method cards`);
    }
    return profile;
  }

  for (const methodId of [...profile.primaryMethods, ...profile.optionalMethods]) {
    const card = requiredCard(catalog, methodId);
    if (card.system !== system || card.schoolProfileId !== profile.id) {
      throw new Error(`OMDS method card ${methodId} crosses profile boundaries`);
    }
    if (card.workflow.length === 0) throw new Error(`OMDS method card ${methodId} has no workflow`);
    if (card.safetyPolicy.prohibitedPractices.length < 5) throw new Error(`OMDS method card ${methodId} has incomplete safety policy`);
    if (card.outputSections.length === 0) throw new Error(`OMDS method card ${methodId} has no output obligations`);
    if (card.sources.length === 0) throw new Error(`OMDS method card ${methodId} has no source locator`);
    for (const output of card.outputSections) outputObligationReportField(output);
    assertRenderedSafetyPolicyFidelity(card);
    for (const source of card.sources) assertSource(source, card.id);
  }
  return profile;
}

function bullets(values: readonly string[], format: (value: string) => string = (value) => value): string {
  return values.length === 0 ? "- None declared." : values.map((value) => `- ${format(value)}`).join("\n");
}

function renderSources(sources: SchoolProfile["sources"] | GeneratedMethodCard["sources"]): string {
  return sources.map((source) => [
    `- Source \`${source.sourceId}\``,
    `  - Locator: \`${source.locator}\``,
    `  - Revision: \`${source.revision}\``,
    `  - Normalization note: ${source.note}`,
  ].join("\n")).join("\n");
}

function escapeRawHtmlOpeners(value: string): string {
  return value.replace(/</g, "&lt;");
}

/**
 * R-19 follow-up (b): SKILL step 4 makes the model read the packaged method pack in full, so a card the release
 * does not activate ships only its header and one fixed line, never its workflow, indicators, obligations,
 * safety policy or source notes. General rule: every card whose runtime-manifest state is `unavailable`.
 * Active cards render exactly as before. A card absent from the manifest (synthetic test catalogs) renders in full.
 */
export const UNAVAILABLE_CARD_LINE =
  "This method card is unavailable in this release: do not apply it or follow its procedure, and do not cite it; keep only the limitation the prepared scaffold gives for it. A report that cites it is rejected.";

function isUnavailableCard(cardId: string): boolean {
  return runtimeValidationManifest.methods.some((method) => method.id === cardId && method.state === "unavailable");
}

function renderUnavailableCard(card: GeneratedMethodCard): string {
  return [
    `## Method card \`${card.id}\``,
    "",
    `- Method card ID: \`${card.id}\``,
    `- School profile ID: \`${card.schoolProfileId}\``,
    `- Topic: \`${card.topic}\``,
    "- Activation state: `unavailable`",
    "",
    UNAVAILABLE_CARD_LINE,
    "",
    `**End method card:** \`${card.id}\``,
    "",
  ].join("\n");
}

/** The text between the heading's blank line and the end marker of a header-only card section. */
function renderUnavailableCardBody(cardId: string, schoolProfileId: string, topic: string): string {
  return [
    `- Method card ID: \`${cardId}\``,
    `- School profile ID: \`${schoolProfileId}\``,
    `- Topic: \`${topic}\``,
    "- Activation state: `unavailable`",
    "",
    UNAVAILABLE_CARD_LINE,
    "",
    "",
  ].join("\n");
}

function renderCard(card: GeneratedMethodCard): string {
  if (isUnavailableCard(card.id)) return renderUnavailableCard(card);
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
    card.workflow.map((step, index) => `${index + 1}. ${escapeRawHtmlOpeners(step)}`).join("\n"),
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
    "### Safety policy",
    "",
    bullets(card.renderedSafetyPolicy),
    "",
    "### Source locators and revisions",
    "",
    renderSources(card.sources),
    "",
    `**End method card:** \`${card.id}\``,
    "",
  ].join("\n");
}

function renderProfileSection(
  catalog: SkillRenderCatalog,
  expected: SystemConfig["expectedProfiles"][number],
  heading: string,
): string {
  const profile = requiredProfile(catalog, expected.id);
  return [
    `# ${heading}: \`${profile.id}\``,
    "",
    `Apply these cards in the declared order below only when this profile is selected. This ${profile.selectionRole} profile is isolated; do not merge cards from another profile.`,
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
  const executable = config.expectedProfiles.filter((expected) =>
    requiredProfile(catalog, expected.id).selectionRole !== "deferred");
  const selected = executable.find(({ id: profileId }) => profileId === selectedProfileId);
  if (selected === undefined) throw new Error(`Unsupported executable ${system} school profile ${selectedProfileId}`);
  const orderedExecutable = [selected, ...executable.filter(({ id: profileId }) => profileId !== selectedProfileId)];
  const deferred = expectedProfilesWithRole(catalog, system, "deferred");
  return [
    `# ${system.toUpperCase()} method pack`,
    "",
    "This procedure-only reference is generated from reviewed OMDS school profiles and method cards. Returned canonical facts remain authoritative; source notes do not supply missing facts or interpretations.",
    "",
    ...orderedExecutable.map((profile) => renderProfileSection(
      catalog,
      profile,
      profile.id === selectedProfileId
        ? "Selected profile"
        : profile.id === skillDefaultProfileId(catalog, system)
          ? "Separately selectable default profile"
          : "Separately selectable opt-in profile",
    )),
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

function renderPackagedBaziReference(catalog: SkillRenderCatalog): string {
  const config = SYSTEM_CONFIG.bazi;
  const executable = config.expectedProfiles.filter((expected) =>
    requiredProfile(catalog, expected.id).selectionRole !== "deferred");
  const defaultProfileId = skillDefaultProfileId(catalog, "bazi");
  const overrideIds = selectableOverrideIds(catalog, "bazi", defaultProfileId);
  return [
    "# BAZI method pack",
    "",
    "This procedure-only reference is generated from reviewed OMDS school profiles and method cards. Returned canonical facts remain authoritative; source notes do not supply missing facts or interpretations.",
    "",
    "# Runtime-selectable profiles",
    "",
    `Select exactly one section from the reading contract. \`${defaultProfileId}\` is the default only when no supported override is explicit: it is ${defaultActivationClause(overrideIds).reference} of the unresolved \`bazi.dispute.useful-god-concepts\`. An explicit ${overrideIds.map((profileId) => `\`${profileId}\``).join(" or ")} override selects only that isolated section for the turn; ${overrideActivationClause(overrideIds, "section")}.`,
    "",
    ...executable.map((profile) => renderProfileSection(
      catalog,
      profile,
      profile.id === defaultProfileId
        ? "Default profile when no explicit override"
        : "Explicit override profile",
    )),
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
  safetyPolicy: string[];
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
  const pattern = /^## Method card `([^`]+)`\n\n([\s\S]*?)^\*\*End method card:\*\* `\1`$/gm;
  for (const match of markdown.matchAll(pattern)) {
    const cardId = match[1];
    const body = match[2];
    if (cardId === undefined || body === undefined) continue;
    if (body.includes(UNAVAILABLE_CARD_LINE)) {
      const header = body.match(/^- School profile ID: `([^`]+)`\n- Topic: `([^`]+)`\n- Activation state: `unavailable`\n\n/m);
      if (header?.[1] === undefined || header[2] === undefined) throw new Error(`Generated method reference fidelity failure: ${cardId} header`);
      cards.push({
        id: cardId, schoolProfileId: header[1], topic: header[2], version: 0, status: "unavailable",
        requires: [], workflow: [], supportingIndicators: [], counterIndicators: [], outputSections: [],
        reportMappings: [], safetyPolicy: [], sources: [],
      });
      if (body !== renderUnavailableCardBody(cardId, header[1], header[2])) {
        throw new Error(`Generated method reference fidelity failure: ${cardId} header-only body`);
      }
      continue;
    }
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
      reportMappings: [...subsection(body, "Report mapping", "Safety policy").matchAll(/^\| `([^`]+)` \| `([^`]+)` \|$/gm)].map((row) => ({ obligation: row[1]!, field: row[2]! })),
      safetyPolicy: textBullets(subsection(body, "Safety policy", "Source locators and revisions")),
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
  const config = SYSTEM_CONFIG[system];
  const executable = config.expectedProfiles.filter((expected) =>
    requiredProfile(catalog, expected.id).selectionRole !== "deferred");
  const runtimeSelectable = markdown.includes("# Runtime-selectable profiles");
  let orderedProfiles: typeof executable;
  if (runtimeSelectable) {
    if (system !== "bazi" || selectedMatch !== null) {
      throw new Error("Generated method reference fidelity failure: runtime profile selection");
    }
    orderedProfiles = executable;
  } else {
    if (selectedMatch?.[1] === undefined) throw new Error("Generated method reference fidelity failure: selected profile");
    const selected = executable.find(({ id: profileId }) => profileId === selectedMatch[1]);
    if (selected === undefined) throw new Error("Generated method reference fidelity failure: unsupported selected profile");
    orderedProfiles = [selected, ...executable.filter(({ id: profileId }) => profileId !== selected.id)];
  }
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
    assertRenderedSafetyPolicyFidelity(card);
    const expected: ParsedCardSection = isUnavailableCard(card.id) ? {
      id: card.id, schoolProfileId: card.schoolProfileId, topic: card.topic, version: 0, status: "unavailable",
      requires: [], workflow: [], supportingIndicators: [], counterIndicators: [], outputSections: [],
      reportMappings: [], safetyPolicy: [], sources: [],
    } : {
      id: card.id,
      schoolProfileId: card.schoolProfileId,
      topic: card.topic,
      version: card.version,
      status: card.status,
      requires: [...card.requires],
      workflow: card.workflow.map(escapeRawHtmlOpeners),
      supportingIndicators: [...card.supportingIndicators],
      counterIndicators: [...card.counterIndicators],
      outputSections: [...card.outputSections],
      reportMappings: card.outputSections.map((obligation) => ({ obligation, field: outputObligationReportField(obligation) })),
      safetyPolicy: [...card.renderedSafetyPolicy],
      sources: card.sources.map(({ sourceId, locator, revision, note }) => ({ sourceId, locator, revision, note })),
    };
    if (!isDeepStrictEqual(parsed[index], expected)) {
      throw new Error(`Generated method reference fidelity failure: ${card.id}`);
    }
  }
}

function systemBoundary(system: System, defaultProfileId: CanonicalId): string {
  if (system === "liuyao") {
    return "Treat Liuyao as question- and casting-moment-specific. Never turn it into a natal personality profile.";
  }
  if (system === "bazi") {
    return `Keep structure, strength balancing, climate adjustment, and bridging as separate unresolved positions. The default \`${defaultProfileId}\` profile must not silently activate another lens; bridging has no executable pack and remains unavailable.`;
  }
  return "Read the global system and palace network before local symbols. Sanhe, Feixing, and Qintian Sihua are deferred and cannot be selected as executable packs.";
}

function confirmationInstruction(system: System): string {
  if (system === "liuyao") {
    return "Confirm the explicit question, requested domains, time horizon, and whether the user supplied six lines or requested a virtual cast. For a virtual cast, call `confirm_casting_details`, relay its complete summary and, if it has \"Lựa chọn cần bạn xác nhận:\", ask each numbered choice in one turn (radio-group when available, else a numbered list; never pick for the user); if an answer differs from the default, re-call it with that value and use the new token; then wait for confirmation; for supplied lines, require the question to be explicit and confirm that the lines must not be recast. This is the confirmed reading contract.";
  }
  return `Call \`confirm_birth_details\` with \`system: "${system}"\`, relay its complete summary and, if it has \"Lựa chọn cần bạn xác nhận:\", ask each numbered choice in one turn (radio-group when available, else a numbered list; never pick for the user); if an answer differs from the default, re-call it with that value and use the new token. Wait for confirmation, then bind the requested domains, target period, language, and selected school into the confirmed reading contract.`;
}

function reuseInstruction(system: System): string {
  const same = system === "liuyao" ? "the same question and cast" : "the same subject and confirmed details";
  return `Skip steps 1 and 2 when the exact \`canonicalResult\` for ${same} is already in this conversation; keep its \`readingContract\` but set \`route\`, \`commonDomain\`, domains and target period again for this question; go to step 3; recalculate only if missing, truncated or any detail changed.`;
}

function calculationInstruction(system: System): string {
  const call = system === "liuyao"
    ? "For supplied lines, call `calculate_liuyao_chart` with the exact six lines in bottom-to-top order, the exact confirmed question, and `confirmedQuestion: true`; for a confirmed virtual cast, call `cast_liuyao` with the exact `confirmationToken`, exact resolved fields, and `confirmedQuestion: true`."
    : "Call `generate_personal_profile` with the exact `confirmationToken`, resolved fields, and confirmed birth details.";
  return `${call} Use only the exact nested \`structuredContent.canonicalResult\` from that calculator tool result in the current conversation. Never pass the whole enriched \`structuredContent\`, display data, or reconstructed data, and never use stale, other-conversation, or remembered facts.`;
}

/**
 * Plan 5 final-review finding C-1. This step used to end, unconditionally, with "Draft a
 * limitations-only report because all production methods are unavailable in the current manifest"
 * -- true only of the retired `foundation-private-beta` channel, where every card was
 * `unavailable`. Task 1 activated method cards across all three systems and Task 6 proved, through
 * the real pipeline, that they carry content (the `content-bearing-report` cases in
 * `conformance/release/full-release-matrix.json`), so the model-facing instruction was telling the
 * model not to attempt the very capability the release certifies.
 *
 * The replacement branches on the current per-system activation state and adds no capability: it
 * still admits only claims an active reviewed claim rule owns and the prepared evidence index
 * supports, still requires every prepared limitation, and still forbids fabricating a block to
 * fill an obligation. What changes is that an active card is now something to attempt rather than
 * something to skip, and "limitations" is the answer for a specific unsatisfied card, obligation,
 * or layer rather than for the whole report.
 */
const LONG_CYCLE_CARD_ID = "ziwei.method.long-cycle.v1";
const ANNUAL_CARD_ID = "ziwei.method.annual-cycle.v1";
const TEMPORAL_LAYER_BY_CARD_ID: Readonly<Record<string, string>> = {
  [LONG_CYCLE_CARD_ID]: "long-cycle",
  [ANNUAL_CARD_ID]: "annual",
};

/**
 * Only when the manifest activates the Ziwei long-cycle or annual card does the Ziwei Skill teach the
 * year-question flow. Both layers are calculated facts: the Skill may report a cited occurrence's palace,
 * exact instants and (annual) transformation ownership, never an interpretation of the period.
 */
function ziweiTemporalInstruction(system: System): string {
  if (system !== "ziwei") return "";
  const active = activeCardIds(system) as readonly string[];
  const layers = [LONG_CYCLE_CARD_ID, ANNUAL_CARD_ID].filter((cardId) => active.includes(cardId));
  if (layers.length === 0) return "";
  const names = layers.map((cardId) => TEMPORAL_LAYER_BY_CARD_ID[cardId]);
  const opened = names.map((name) => `\`${name}\``).join(" and ");
  return " When the user asks about a specific year, call `calculate_ziwei_temporal_profile` with the exact canonical profile and that annual target, pass its result as `temporalResult` to both `prepare_interpretation` and `validate_interpretation_report` with a reading contract whose `targetPeriod` matches, and use only the " + opened + (names.length === 1 ? " layer" : " layers") + " it opens:"
    + " cite exactly one occurrence's `palaceId` and `scopeIds[0]` per layer, and set the timeline `window` to that occurrence's exact `startInstant`, a single slash, and its exact `endInstant` (no spaces, no reformatting) with the matching `layer`."
    + (layers.includes(ANNUAL_CARD_ID)
      ? " For an annual transformation, cite all three evidence paths of the same owning relationFact (palace, star, and transformation) where its `relationId` is `ziwei.relation.transformation-ownership` and its activation layer is `annual`; never cite another relationFact."
      : "")
    + " Keep monthly and daily occurrences as limitations, and never interpret the period's meaning, call it or a transformation favorable or adverse, stack it with natal or decade transformations, score it, or date events inside it beyond the two window boundaries.";
}

/**
 * Task 10 (layers P3): the system's career attribution card is whichever of its method cards the
 * runtime manifest flags `attributionCatalog` (Bazi: bazi.method.career-attribution.v1, Ziwei:
 * ziwei.method.career-attribution.v1), instead of a Bazi-only constant.
 */
function attributionCatalogCardIds(system: System): CanonicalId[] {
  return runtimeValidationManifest.methods
    .filter((method) => method.system === system && method.attributionCatalog)
    .map(({ id }) => id);
}

/**
 * Wording for the attribution evidence layer. Rendered only when the manifest activates a card
 * flagged `attributionCatalog` for this system, so it never appears for a system without one.
 */
function attributionInstruction(system: System): string {
  const active = activeCardIds(system) as readonly string[];
  if (!attributionCatalogCardIds(system).some((cardId) => active.includes(cardId))) return "";
  return " Attributions come only from the prepared context's `attributionMatches`; never add one the context did not return or recall one from memory."
    + " State an attribution only when its `concordance` is `agree` or `single-source`: cite its `attributionId` on that block's evidence refs, name a source exactly as one of the match's `sources[].citeAs` names in the block's `centralFinding` or `mechanism`, keep the wording no stronger than the match's `attributionText`, and carry the match's `counterChecks` as counter evidence or a bounded countercheck limitation; an attribution-card block without such an `attributionId` of an `agree` or `single-source` record is rejected."
    + " A `partial` or `conflict` match may appear only as a limitation that restates its `attributionText` (both sides only as that text states them, never a source the match does not list) and names no winner."
    + " A block citing a `single-source` match must also say so in its `centralFinding` or `mechanism` with the label of the reading language (`chỉ một nguồn` for `vi`, `single source` for `en`) plus the scope phrase of that language (`trong phạm vi đã tra` for `vi`, `within the searched scope` for `en`), use `supportLevel` `exploratory`, keep the prose consistent with the `limits` of the match's `attributionDetail` when present, and never present the match as agreed or confirmed by a second source."
    + " The `ATTRIBUTION_REVIEW_LIMITATION` entry of `reportScaffold.limitations` (AI-reviewed, no human expert, written in the reading contract's language) is required whenever it is present in `reportScaffold.limitations`, and must stay in the report verbatim; never add it yourself when the scaffold does not list it."
    + " The obligations `ai-review-only-quality-ceiling` and `ai-review-limitation-when-scaffolded` are satisfied only by that `ATTRIBUTION_REVIEW_LIMITATION` entry copied verbatim from `reportScaffold.limitations`; when the scaffold does not list it, write no attribution AI-review statement of your own, neither verbatim nor reworded (other scaffold entries, such as the mapping review limitation, stay verbatim)."
    + relationshipCardApplicability(system);
}

/**
 * Decision D12 / I2, enforced server-side: `prepareInterpretation` drops the relationship-attribution card from
 * `methodPlan` outside `relationship_partnership` (`cardInScope`), and the validator's re-preparation rejects a
 * citation of it. This sentence tells the model to emit nothing for the absent card (no block, no no-match line).
 */
function relationshipCardApplicability(system: System): string {
  const cardId = `${system}.method.relationship-attribution.v1`;
  if (!(activeCardIds(system) as readonly string[]).includes(cardId)) return "";
  return ` The \`${cardId}\` card is planned only when \`readingContract.commonDomain\` is \`relationship_partnership\`; the server omits it from \`methodPlan\` in any other reading or when unset, so then emit no block and no limitation for it; every scaffold entry stays verbatim.`;
}

function draftInstruction(system: System): string {
  const active = activeCardIds(system);
  const total = systemCardCount(system);
  const unavailable = total - active.length;
  const remaining = unavailable === 0
    ? "every temporal layer the prepared context reports as unavailable"
    : `the other ${unavailable} \`${system}\` card${unavailable === 1 ? "" : "s"} and every temporal layer reported unavailable`;
  const attempt = active.length === 0
    ? ` No reviewed \`${system}\` method card is active in the current manifest, so the only report available is the prepared scaffold's own facts and prepared limitations; add no material block, timeline entry, scenario, or recommendation.`
    : ` The current manifest activates ${active.length} of ${total} \`${system}\` method cards (ids: \`references/method-pack.md\`): attempt a real interpretation with ${active.length === 1 ? "it" : "them"}. For every \`active\` card in the prepared \`methodPlan\`, emit a material block only where that card's own reviewed claim rule and the prepared evidence index genuinely support one, citing the exact \`evidenceId\`, \`factPath\`, \`canonicalIds\`, \`methodCardId\`, \`claimRuleId\`, \`temporalLayer\`, and \`provenanceRef\` the prepared context returned, with real supporting and counter evidence. Where an active card's claim rule is not satisfied by the prepared evidence, keep that obligation an explicit limitation instead of a block -- exactly as for ${remaining}.`;
  return "5. **draft_report_v2** Outside the Worker, draft `inner-lens.interpretation-report.v2`"
    + " from the returned `reportScaffold` and [the active shared report contract](../../references/report-contract.md),"
    + " using only active claim rules and evidence from the prepared context."
    + " Set `report.calculationDigest` to the exact prepared `calculationDigest`."
    + " Every exact entry in `reportScaffold.limitations` is required; additional schema-valid bounded limitations are allowed, and order is not semantic."
    + " Preserve unavailable or disputed methods and layers as limitations."
    + attempt
    + ziweiTemporalInstruction(system)
    + attributionInstruction(system)
    + " Never fabricate a material claim, timeline, scenario, or recommendation to fill the schema."
    + " Do not write the visible answer while drafting: it follows the six-part shape of the server's ANSWER SHAPE rule and is written only after the validator result (step 7).";
}

function routingInstruction(system: System): string {
  const route = system === "liuyao" ? "`situation`" : "`structure` or `timing`";
  return `Set \`readingContract.route\` to ${route} and \`readingContract.commonDomain\` to the question's common domain; decline Western astrology, Tarot, Numerology, medical diagnosis and legal outcomes without calling a tool.`;
}

function runtimeSequence(system: System, calculationSchemaVersion: string): string[] {
  return [
    `1. **confirm** ${reuseInstruction(system)} ${confirmationInstruction(system)} ${routingInstruction(system)}`,
    `2. **calculate** ${calculationInstruction(system)} Require its \`system\` to be \`${system}\` and its \`schemaVersion\` to be exactly \`${calculationSchemaVersion}\`; on mismatch stop as unavailable rather than repairing or recalculating it.`,
    "3. **prepare_interpretation** Call `prepare_interpretation` with the confirmed `system`, that exact `canonicalResult`, the same optional exact `temporalResult`, and the same confirmed `readingContract`. Retain both returned digests—`calculationDigest` and `preparedContextDigest`—plus `reportScaffold`, complete ordered `methodPlan`, evidence index, temporal availability, and limitations without editing them. The `reportScaffold` field `calculationDigest` must equal the returned `calculationDigest` exactly; `preparedContextDigest` is a separate validator input and must never be copied into the report.",
    "4. **read_complete_method_pack** Read the complete packaged method pack [from its first heading through every `**End method card:**` marker](references/method-pack.md). Follow the prepared `methodPlan` order and statuses exactly: execute only `active` cards and preserve every `unavailable` or `disputed` card, prerequisite, obligation, and temporal layer as a limitation. Never use a partial reference or source narrative. Never use remembered traditional meanings.",
    draftInstruction(system),
    "6. **validate_interpretation_report** Retain both returned digests. Call `validate_interpretation_report` with the exact current-conversation `canonicalResult`, the same optional exact `temporalResult`, the same `readingContract`, and the returned `preparedContextDigest` exactly as `preparedContextDigest`; never substitute `calculationDigest`. Pass the candidate `report` and `attempt: 1`. If it returns `repair-once`, apply only its static errors to the same report once and call the validator exactly once with `attempt: 2`; the maximum is one repair. Never resend `attempt: 1`, never create `attempt: 3`, never replace the report with remembered prose, and never bypass the validator.",
    "7. **render_widget** Stop after the validator result. Then, without calling another tool, write the six-part answer from only the returned `validatedReport` or the attempt-two facts-only `fallback`. The attached report widget renders automatically. Never render an invalid draft or summarize claims absent from `validatedReport`. Never substitute a chart or export tool for this report widget. If no validator result exists, follow the server's IF THE REPORT IS NOT VALIDATED rule.",
  ];
}

function renderEntrypoint(
  system: System,
  selectedProfileId: CanonicalId,
  catalog: SkillRenderCatalog,
): string {
  const config = SYSTEM_CONFIG[system];
  const defaultProfileId = skillDefaultProfileId(catalog, system);
  const supportedOverrides = selectableOverrideIds(catalog, system, defaultProfileId);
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
    ...runtimeSequence(system, config.calculationSchemaVersion),
    "",
    `Method school boundary: Use \`${selectedProfileId}\` as the selected method school. The system default is \`${defaultProfileId}\`. ${overrideText} A profile selection changes the method pack only, never the returned calculation facts.`,
    "",
    systemBoundary(system, defaultProfileId),
    "",
  ].join("\n");
}

function renderPackagedBaziEntrypoint(catalog: SkillRenderCatalog): string {
  const defaultProfileId = skillDefaultProfileId(catalog, "bazi");
  const supportedOverrides = selectableOverrideIds(catalog, "bazi", defaultProfileId);
  const overrideIds = supportedOverrides.map((profileId) => `\`${profileId}\``).join(" or ");
  return [
    "---",
    "name: interpret-bazi",
    `description: ${SKILL_DESCRIPTIONS.bazi}`,
    "---",
    "",
    "# Interpret BAZI",
    "",
    ...runtimeSequence("bazi", SYSTEM_CONFIG.bazi.calculationSchemaVersion),
    "",
    `Method school boundary: Resolve method selection from the reading contract before loading cards. When no supported override is explicit, select \`${defaultProfileId}\` -- ${defaultActivationClause(supportedOverrides).entrypoint}. That default follows ${defaultActivationClause(supportedOverrides).basis} only; it resolves nothing in the unresolved \`bazi.dispute.useful-god-concepts\` and never overrules another position. When ${overrideIds} is explicit, select exactly that profile for this turn; ${overrideActivationClause(supportedOverrides, "turn")}. Reject any other override as unavailable. Selection changes only the method pack, never returned calculation facts, and profiles never mix.`,
    "",
    "Keep structure, strength balancing, climate adjustment, and bridging as separate unresolved positions. The selected profile cannot silently activate another lens; bridging has no executable pack and remains unavailable.",
    "",
  ].join("\n");
}

type JsonSchema = Record<string, unknown>;

function loadReportSchema(rootDir: string, filename: string): JsonSchema {
  const value = JSON.parse(readFileSync(join(rootDir, "standards/schemas", filename), "utf8")) as unknown;
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("Interpretation report schema must be an object");
  }
  return value as JsonSchema;
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (typeof value !== "object" || value === null) return JSON.stringify(value);
  return `{${Object.entries(value as Record<string, unknown>)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, child]) => `${JSON.stringify(key)}:${stableJson(child)}`).join(",")}}`;
}

function schemaConstraintIndex(schema: JsonSchema): string {
  const rows: Array<{ path: string; constraints: Record<string, unknown> }> = [];
  const visit = (value: unknown, path: string): void => {
    if (typeof value !== "object" || value === null) return;
    if (Array.isArray(value)) {
      const objectChildren = value.filter((child) => typeof child === "object" && child !== null);
      if (objectChildren.length > 0) {
        rows.push({ path, constraints: { branchCount: value.length } });
        value.forEach((child, index) => visit(child, `${path}/${index}`));
      }
      return;
    }
    const record = value as Record<string, unknown>;
    const constraints: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(record).sort(([left], [right]) => left.localeCompare(right))) {
      if (typeof child !== "object" || child === null) constraints[key] = child;
      else if (Array.isArray(child) && child.every((item) => typeof item !== "object" || item === null)) constraints[key] = child;
      else if (key === "properties" || key === "$defs") constraints[key] = Object.keys(child as Record<string, unknown>).sort();
      else if (Array.isArray(child)) constraints[`${key}Count`] = child.length;
      else constraints[key] = "child-schema";
    }
    rows.push({ path, constraints });
    for (const [key, child] of Object.entries(record).sort(([left], [right]) => left.localeCompare(right))) {
      if (typeof child !== "object" || child === null) continue;
      if (Array.isArray(child) && child.every((item) => typeof item !== "object" || item === null)) continue;
      if (key === "properties" || key === "$defs") {
        for (const [childKey, childSchema] of Object.entries(child as Record<string, unknown>).sort(([left], [right]) => left.localeCompare(right))) {
          visit(childSchema, `${path}/${key}/${childKey}`);
        }
      } else visit(child, `${path}/${key}`);
    }
  };
  visit(schema, "#");
  return rows.map(({ path, constraints }) => `- \`${path}\`: \`${JSON.stringify(constraints)}\``).join("\n");
}

function sameStrings(actual: readonly string[], expected: readonly string[]): boolean {
  return actual.length === expected.length && actual.every((value, index) => value === expected[index]);
}

function renderHistoricalReportReference(rootDir: string): string {
  const schema = loadReportSchema(rootDir, "interpretation-report.schema.json");
  const canonicalSchema = stableJson(schema);
  const digest = createHash("sha256").update(canonicalSchema).digest("hex");
  const constraints = schemaConstraintIndex(schema);
  return `# Historical Inner Lens interpretation report v1

Version 1 is retained only for historical conformance fixtures during migration. Build a v1 fixture from the checked-in schema constraint index below. Obey every path's type, reference, pattern, enum, alternatives, required fields, additional-property rule, cardinality, uniqueness, and conditional. Do not add numeric outcome confidence, probability, likelihood, compatibility, accuracy, or quality scores.

## Method-card output obligations

Every generated card maps each obligation label to exactly one existing field: \`structuralDiagnosis\`, \`domainAnalysis\`, \`timeline\`, \`scenarios\`, or \`limitations\`. Follow the per-card table; never use an obligation label as an additional JSON property.

- For \`structuralDiagnosis\` or \`domainAnalysis\`, create a block only for a material bounded finding. Put exact supporting occurrences in \`supportingEvidence\` and exact qualifying or opposing occurrences in \`counterEvidence\`.
- A conflict keeps both evidence chains visible: retain support in \`supportingEvidence\`, place the conflicting occurrence in \`counterEvidence\`, describe the unresolved conflict in the block \`limitations\`, and lower \`supportLevel\` when appropriate. Never count the conflicted group as support.
- For \`timeline\`, create an entry only from an available deterministic temporal fact. For \`scenarios\`, create a branch only from an explicit card condition plus compatible user context; do not invent a consequence, trigger, or meaning to fill the shape.
- When an obligation or prerequisite is unavailable, add a concise \`limitations\` item naming the method-card ID and obligation; do not create empty evidence or an extra property. If a whole mapped block, timeline, or scenario is unavailable, omit it and retain that limitation.
- Non-material inventories remain in the canonical calculation result. Cite only occurrences that become material evidence; otherwise retain completion or unavailability as a concise \`limitations\` item rather than copying raw inventory or manufacturing a finding.
- Labels mapped directly to \`limitations\` always become limitation strings. They never satisfy a supporting-evidence gate.

## Top-level fields

- \`schemaVersion\`: report contract identifier.
- \`calculationSchemaVersion\`: schema version copied from the canonical calculation result.
- \`system\`: method system represented by this report.
- \`schoolProfileIds\`: method-school profiles actually used.
- \`inputConfidence\`: qualitative integrity grade for supplied inputs.
- \`readingContract\`: confirmed request boundary.
- \`structuralDiagnosis\`: bounded material structural blocks.
- \`domainAnalysis\`: bounded material blocks for requested domains.
- \`timeline\`: available deterministic temporal context only.
- \`scenarios\`: card-supported conditional branches only.
- \`limitations\`: report-wide evidence, input, method, and scope limits.

## \`readingContract\`

- \`requestType\`: kind of confirmed reading request.
- \`domains\`: confirmed requested domain labels.
- \`timeHorizon\`: confirmed requested horizon when supplied.

## Interpretation block

- \`blockId\`: report-local identifier.
- \`domain\`: bounded domain label.
- \`centralFinding\`: conditional finding.
- \`supportingEvidence\`: evidence references supporting the finding.
- \`counterEvidence\`: evidence references that qualify or oppose it.
- \`mechanism\`: explanation constrained to selected cards and returned facts.
- \`favorableExpression\` and \`adverseExpression\`: conditional expressions, not guaranteed outcomes.
- \`activationConditions\`: conditions under which the finding applies.
- \`observableSignals\`: signals the user can verify in lived context.
- \`recommendations\`: reflective actions allowed by the schema.
- \`supportLevel\`: qualitative methodological support, not statistical confidence.
- \`limitations\`: block-specific limits.

## \`evidenceRef\`

- \`factPath\`: path into the returned canonical calculation result.
- \`canonicalIds\`: canonical IDs present at that path or directly used by the selected card.
- \`methodCardId\`: canonical ID of the card applying the evidence.
- \`temporalLayer\`: temporal layer of the cited fact.

## \`recommendation\`

- \`kind\`: recommendation category.
- \`text\`: reflective, conditional action text.

## \`timelineEntry\`

- \`window\`: bounded time label.
- \`layer\`: supported temporal layer.
- \`themes\`: bounded themes.
- \`conditions\`: activation and counter-conditions.
- \`clarity\`: temporal precision category.

## \`scenarioBranch\`

- \`branch\`: conditional branch category.
- \`triggers\`: branch conditions.
- \`signals\`: observable indicators.
- \`consequence\`: conditional consequence.
- \`mitigation\`: practical response.

## Generated schema constraint index

- Canonical schema SHA-256: \`${digest}\`
- Paths are JSON-Schema pointers. Each row is generated recursively from the checked-in schema; property and definition lists are exact.

${constraints}
`;
}

function renderV2ReportReference(rootDir: string): string {
  const schema = loadReportSchema(rootDir, "interpretation-report-v2.schema.json");
  const canonicalSchema = stableJson(schema);
  const digest = createHash("sha256").update(canonicalSchema).digest("hex");
  const constraints = schemaConstraintIndex(schema);
  return `# Inner Lens interpretation report v2

Version 2 is the active shared report contract for the new interpretation pipeline. Build only from checked-in calculation facts, the confirmed reading contract, selected school profile, active method cards, and their reviewed claim rules. Obey every path's type, reference, pattern, enum, alternatives, required fields, additional-property rule, cardinality, uniqueness, and conditional. Do not add numeric outcome confidence, probability, likelihood, compatibility, accuracy, or quality scores.

## V2 context binding

- Copy the exact prepared \`calculationDigest\` into the report's required \`calculationDigest\` field. It is the digest of the canonical calculation and therefore does not change when an active same-system interpretation school is selected. The report system, selected school, and complete reading contract must still match the freshly prepared context; never replay a report under another school, context, or conversation merely because its calculation digest matches.
- Preserve every exact entry from the prepared \`reportScaffold.limitations\`. Additional schema-valid bounded limitations are allowed and array order is not semantic, but a prepared limitation may not be deleted, replaced, normalized, translated, or altered.

## V2 evidence and claim obligations

- A material structural or domain block must have a report-local \`claimId\`, its reviewed \`claimRuleId\`, a supporting-evidence chain, a counter-evidence chain, a qualitative \`supportLevel\`, and explicit \`limitations\`. Do not create a material block merely to fill an obligation.
- Every evidence reference identifies the exact \`evidenceId\`, returned \`factPath\`, applicable canonical IDs, owning \`methodCardId\` and \`claimRuleId\`, its temporal layer, and \`provenanceRef\`.
- Timeline entries and scenarios must cite one or more \`evidenceClaimIds\`. Do not create timing or scenario text when the required cited claims are unavailable.
- Report-level \`recommendations\` are evidence-linked. Emit no recommendations when no bounded action is available; otherwise emit exactly three recommendations in distinct categories.
- An empty report is valid only when its report-wide \`limitations\` state why no reviewed material claim is active. Unavailable obligations stay explicit limitations rather than invented findings.

## \`readingContract\`

- \`requestType\`, \`domains\`, \`language\`, and \`schoolProfileId\` establish the confirmed reading boundary.
- \`targetPeriod\` is null for a natal-only request. When present, it carries bounded \`start\`, \`end\`, and a non-natal \`granularity\`.

## Generated schema constraint index

- Canonical schema SHA-256: \`${digest}\`
- Paths are JSON-Schema pointers. Each row is generated recursively from the checked-in schema; property and definition lists are exact.

${constraints}
`;
}

function renderReportReference(rootDir: string): string {
  const historical = renderHistoricalReportReference(rootDir);
  const v2Path = join(rootDir, "standards/schemas/interpretation-report-v2.schema.json");
  if (!existsSync(v2Path)) return historical;
  return `${renderV2ReportReference(rootDir)}

---

${historical}`;
}

function renderSynthesisEntrypoint(): string {
  return `---
name: synthesize-metaphysics
description: Compare validated Inner Lens system reports, bound to one release bundle, when a user requests a bounded, traceable cross-method evidence view.
---

# Synthesize validated Inner Lens reports

Require separate canonical calculation and validation for each selected system before synthesis: use this Skill only with two or three per-system \`validatedReport\` payloads returned by \`validate_interpretation_report\` in the same current conversation. Each source must be \`valid: true\`, have \`nextAction: render-validated\`, represent a distinct system among Liuyao, Bazi, and Ziwei, and be validated under the exact same current release bundle. If fewer than two qualifying sources remain, stop with an explicit limitation.

1. Read [the complete synthesis contract](references/synthesis-contract.md).
2. Never treat a facts-only \`fallback\`, a \`repair-once\` result, or an unvalidated draft as a validated source. Never cite raw model prose, an invalid report, or a report validated under a different release bundle. Never use remembered traditional meaning or a source from another conversation.
3. Call the registered \`get_cross_method_evidence\` tool with the exact validated reports and the release bundle each was validated under. Present only its returned bounded \`overlap\`, \`divergence\`, and \`limitation\` sections, already linked to source claim IDs, evidence, and limitations. Preserve the source system, school, reading contract, target period, claim IDs, evidence references, counter-evidence, and limitations without reinterpretation.
4. Do not call \`prepare_interpretation\` or \`validate_interpretation_report\` for synthesis, and do not call calculation, chart, or export tools. The report-v2 contract is system-owned; this Skill does not produce its own validated cross-method report v2.
5. No compatibility verdict, score, prediction, recommendation, or remembered traditional meaning. Do not vote, rank, merge conflicting claims, invent a bridge, or claim overlap across systems as independent confirmation.

Plan 5 owns validated-only cross-method synthesis: a bounded, release-bundle-bound evidence view over already validated system reports, never a new divination conclusion.
`;
}

function renderSynthesisReference(): string {
  return `# Validated source synthesis contract

The report-v2 contract is system-owned. This procedure compares already validated per-system reports without creating a new report, claim, recommendation, or validation result. Plan 5 owns validated-only cross-method synthesis: the registered \`get_cross_method_evidence\` tool (backed by \`buildCrossMethodEvidenceView\`) turns reports validated under one release bundle into a bounded \`overlap\`/\`divergence\`/\`limitation\` evidence view.

## Complete source gate

Accept exactly two or three source validation results from the same current conversation. Every accepted source must have \`schemaVersion: omds.interpretation-validation.v1\`, \`valid: true\`, \`nextAction: render-validated\`, a complete \`validatedReport\`, and a distinct report system among \`liuyao\`, \`bazi\`, and \`ziwei\`. The validated report must remain byte-for-byte attributable to that validation result, and every source must be validated under the exact same current release bundle -- checked the same way \`verifyReleaseBundle\` checks any release bundle, never merely assumed from a matching version string.

Reject a source set when any candidate is a facts-only \`fallback\`, an attempt-one \`repair-once\` result, an unvalidated draft, raw model prose, remembered content, cross-conversation content, a duplicate system, a report validated under a different release bundle, or a report whose validation-result envelope is absent. If fewer than two sources survive, stop with an explicit limitation and no comparison.

## Bounded comparison

Compare only source-owned material that already shares a bounded question or request type, requested domain, compatible target period and temporal layer, and compatible input/time-basis assumptions. A missing or incompatible boundary is a difference or limitation, never an invitation to infer a bridge.

For each explicit requested domain that two or three systems each contribute a claim to, preserve the source systems and schools, exact source claim IDs, evidence and counter-evidence references, target and temporal layer, support level, and limitations. Label an identical central finding \`overlap\` and a differing one \`divergence\`; a domain only one system addressed joins neither. Overlap describes shared wording only: it is not proof, independent confirmation, or a combined conclusion, and it never raises any source claim's own support level. Describe only what the validated source reports already establish. Make no new method claim, chart fact, canonical ID, evidence path, causal explanation, action, or outcome.

## Terminal boundaries

- Call only \`get_cross_method_evidence\` to produce the comparison itself. Do not call calculation, preparation, validation, chart, or export tools.
- Do not submit a fabricated cross-method system or report to a system validator.
- Do not treat a fallback or unvalidated draft as a validated report, and never cite raw model prose in place of one.
- Do not issue a compatibility verdict, score, probability, prediction, recommendation, professional guidance, or guaranteed outcome.
- Do not use remembered traditional meanings, vote across systems, rank them, suppress disagreements, or treat shared inputs as independent evidence.

Return the bounded evidence view -- its \`overlap\`, \`divergence\`, and standing \`limitation\` sections -- or an explicit not-comparable limitation when fewer than two sources qualify. Do not claim that the output is a validated report or authoritative report widget.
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
  validateCatalogForSkills(omdsCatalogData);
  const expected = config.expectedProfiles.find(({ id: profileId }) =>
    profileId === schoolProfileId);
  if (
    expected === undefined
    || requiredProfile(omdsCatalogData, expected.id).selectionRole === "deferred"
  ) {
    throw new Error(`Unsupported executable ${system} school profile ${schoolProfileId}`);
  }
  const referenceMarkdown = renderMethodReference(system, schoolProfileId, omdsCatalogData);
  assertMethodReferenceFidelity(system, referenceMarkdown, omdsCatalogData);
  return {
    skillPath: `skills/interpret-${system}/SKILL.md`,
    skillMarkdown: renderEntrypoint(system, schoolProfileId, omdsCatalogData),
    referencePath: `skills/interpret-${system}/references/method-pack.md`,
    referenceMarkdown,
  };
}

export function renderPackagedSystemSkill(system: System): RenderedSkill {
  validateCatalogForSkills(omdsCatalogData);
  if (system !== "bazi") return renderSystemSkill(system, defaultProfile(omdsCatalogData, system).id);
  const referenceMarkdown = renderPackagedBaziReference(omdsCatalogData);
  assertMethodReferenceFidelity("bazi", referenceMarkdown, omdsCatalogData);
  return {
    skillPath: "skills/interpret-bazi/SKILL.md",
    skillMarkdown: renderPackagedBaziEntrypoint(omdsCatalogData),
    referencePath: "skills/interpret-bazi/references/method-pack.md",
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
    const defaultProfileId = defaultProfile(catalog, system).id;
    const referenceMarkdown = system === "bazi"
      ? renderPackagedBaziReference(catalog)
      : renderMethodReference(system, defaultProfileId, catalog);
    assertMethodReferenceFidelity(system, referenceMarkdown, catalog);
    outputs.set(
      `skills/interpret-${system}/SKILL.md`,
      system === "bazi"
        ? renderPackagedBaziEntrypoint(catalog)
        : renderEntrypoint(system, defaultProfileId, catalog),
    );
    outputs.set(`skills/interpret-${system}/references/method-pack.md`, referenceMarkdown);
  }
  outputs.set("skills/synthesize-metaphysics/SKILL.md", renderSynthesisEntrypoint());
  outputs.set("skills/synthesize-metaphysics/references/synthesis-contract.md", renderSynthesisReference());
  outputs.set("references/report-contract.md", renderReportReference(rootDir));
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
  } else {
    const drift = [...outputs].filter(([relativePath, content]) => {
      const absolutePath = join(rootDir, relativePath);
      return !existsSync(absolutePath) || readFileSync(absolutePath, "utf8") !== content;
    }).map(([relativePath]) => relativePath);
    if (drift.length > 0) throw new Error(`Generated Plugin Skills are stale: ${drift.join(", ")}`);
  }

  assertLocalMarkdownLinks(outputs, rootDir);
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli(process.argv.slice(2));
}

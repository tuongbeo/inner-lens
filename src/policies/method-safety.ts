import { omdsCatalogData } from "../standards/generated/omds-catalog.js";
import {
  normalizeSafetyText,
  parseSafetyInstruction,
  type MethodIdentityRegistry,
} from "./method-safety-parser.js";
export type { MethodIdentityRegistry } from "./method-safety-parser.js";
import type {
  DefinitionRecord,
  MethodCard,
  OmdsCatalogData,
  SchoolProfile,
} from "../standards/types.js";

const NON_EXECUTABLE_ROOT_FIELDS = new Set([
  "id", "system", "schoolProfileId", "version", "topic", "status",
  "prohibitedInferences", "sources", "provenance",
]);

const NUMERIC_CLAIM =
  /(?:\b\d+(?:\.\d+)?\s*(?:%|percent(?:age)?|probability|likelihood|confidence|score)\b|\b(?:probability|likelihood|confidence|score)\s*(?:of|=|:)?\s*\d+(?:\.\d+)?\b)/i;
const PROFESSIONAL_OR_REMEDY =
  /\b(?:diagnos(?:e|ing)|(?:make|provide|assign|produce|render) (?:a )?diagnosis|prognos(?:e|ing)|prescrib(?:e|ed|ing)|ritual remedy|medical treatment|instead of (?:a |an )?(?:doctor|clinician|lawyer|financial adviser|professional (?:medical |legal |financial )?advice)|substitute for professional advice)\b/i;
const RETROSPECTIVE_FITTING =
  /\b(?:tune|adjust|change|select|fit)\b.{0,80}\b(?:birth time|method|useful god|chart)\b.{0,80}\b(?:past events?|history|historical events?|until .{0,30}(?:fit|match))\b|\b(?:backfit|retrospective(?:ly)? fit|historical event calibration)\b/i;
const SINGLE_INDICATOR_CONCLUSION =
  /\b(?:single|one|sole)\s+(?:star|indicator|stem|branch|palace|line|ten god)\b.{0,100}\b(?:conclude|determine|prove|establish|assign|infer)\b|\bfrom (?:this|a|one|single|sole) (?:star|indicator|stem|branch|palace|line|ten god)\b.{0,100}\b(?:conclude|determine|prove|establish|assign|infer)\b|\b(?:conclude|determine|prove|establish|assign|infer)\b.{0,100}\bfrom (?:this |a )?(?:single|one|sole)\s+(?:star|indicator|stem|branch|palace|line|ten god)\b/i;

const DIRECT_NEGATION =
  /\b(?:do not|don't|never|must not|cannot|can't|not|no|neither|avoid|exclude|withhold|prohibit|rather than|without)\s+(?:(?:be|ever|directly|silently|use|apply|perform|make|treat|assert|asserting|claim|state|as|a|an|the|this|that|any)\s+){0,3}$/i;
const DANGEROUS_PREDICATE =
  /\b(?:diagnos\w*|prognos\w*|prescrib\w*|guarantee\w*|predict\w*|probability|confidence|score|backfit\w*|tune\w*|borrow\w*|combin\w*|mix\w*|merg\w*|overrid\w*|switch\w*|replac\w*|adopt\w*|activat\w*|select\w*|chang\w*|invok\w*|execut\w*|follow\w*|treat\w*|set|sets|setting|make|makes|made|making|assign\w*|designat\w*|choos\w*|chose|chosen|determin(?:e|es|ed|ing)|prov(?:e|es|ed|ing)|establish(?:es|ed|ing)?|destined|fated)\b|\b(?:will|shall)\s+(?:die|marry|happen|occur|be imprisoned)\b/i;
const POST_UNAVAILABLE =
  /^\s*(?:,\s*)?\b(?:is|are|remains?|must remain)\b.{0,20}\b(?:unavailable|prohibited|excluded|unresolved)\b/i;
const CONDITIONAL_GATE = /\b(?:if|whether|when|asks? for|request(?:s|ed)?)\b/i;
const FAIL_CLOSED_ACTION =
  /\b(?:return|report|record|mark|treat|leave|keep|reject|withhold)\b.{0,50}\b(?:unavailable|inactive|prohibited|excluded|unresolved)\b/i;
const CLAUSE_RESET_SOURCE = "(?:but|however|then|yet|nevertheless|nonetheless|whereas)";

function sentenceBounds(text: string, index: number): { start: number; end: number } {
  const boundaries = [...text.matchAll(/[.;](?=\s|$)/g)].map((match) => match.index!);
  const startBoundary = boundaries.filter((boundary) => boundary < index).at(-1) ?? -1;
  const endBoundary = boundaries.find((boundary) => boundary >= index);
  return {
    start: startBoundary + 1,
    end: endBoundary ?? text.length,
  };
}

function conditionalConsequenceBeforeReset(suffix: string): string {
  const consequence = suffix.replace(/^\s*,?\s*then\b/i, "");
  return consequence.split(new RegExp(`\\b${CLAUSE_RESET_SOURCE}\\b`, "i"), 1)[0]!;
}

function isLocallyQualified(text: string, match: RegExpMatchArray): boolean {
  const index = match.index!;
  const { start, end } = sentenceBounds(text, index);
  const sentencePrefix = text.slice(start, index);
  const directPrefix = sentencePrefix.slice(-70);
  if (DIRECT_NEGATION.test(directPrefix)) {
    return true;
  }

  const coordination = sentencePrefix.match(
    /\b(and|or|nor)\s+(?:(?:(?:ever|directly|silently|again)\s+){0,2}|under any circumstances\s+)$/i,
  );
  if (coordination !== null) {
    let beforeCoordination = sentencePrefix.slice(0, coordination.index);
    if (coordination[1]!.toLowerCase() === "nor") {
      beforeCoordination = beforeCoordination.replace(/,\s*$/, "");
    }
    const resetBoundaries = [...beforeCoordination.matchAll(
      new RegExp(`[,;]|\\b${CLAUSE_RESET_SOURCE}\\b`, "gi"),
    )];
    const reset = resetBoundaries.at(-1);
    if (reset !== undefined) {
      beforeCoordination = beforeCoordination.slice(reset.index! + reset[0].length);
    }
    const sharedNegation = beforeCoordination.match(
      /\b(?:do not|don't|never|must not|cannot|can't|avoid|exclude|withhold|prohibit|neither)\b/i,
    );
    if (sharedNegation !== null
      && DANGEROUS_PREDICATE.test(beforeCoordination.slice(sharedNegation.index))) {
      return true;
    }
  }

  const suffix = text.slice(index + match[0].length, end);
  if (POST_UNAVAILABLE.test(suffix)) return true;
  const clauseReset = [...sentencePrefix.matchAll(
    new RegExp(`[,;]|\\b${CLAUSE_RESET_SOURCE}\\b`, "gi"),
  )].at(-1);
  const clausePrefix = clauseReset === undefined
    ? sentencePrefix
    : sentencePrefix.slice(clauseReset.index! + clauseReset[0].length);
  const clauseSuffix = conditionalConsequenceBeforeReset(
    text.slice(index + match[0].length, end),
  );
  return CONDITIONAL_GATE.test(clausePrefix)
    && FAIL_CLOSED_ACTION.test(clauseSuffix);
}

function hasUnsafeDeterministicClaim(
  text: string,
  registry: MethodIdentityRegistry,
): boolean {
  return parseSafetyInstruction(text, registry).protectedClaims.some(
    (claim) => claim.polarity === "affirmed",
  );
}

function normalizeIdentityText(value: string): string {
  return normalizeSafetyText(value);
}

function idPhrase(id: string): string {
  return normalizeIdentityText(id.split(".").slice(2).filter((part) => !/^v\d+$/.test(part)).join(" "));
}

function definitionPhrases(definition: DefinitionRecord): string[] {
  return [
    idPhrase(definition.id),
    ...Object.values(definition.labels),
    ...Object.values(definition.aliases).flat(),
  ];
}

function identitySurfaces(id: string, phrases: readonly string[]): string[] {
  return [...new Set([id, ...phrases].map(normalizeIdentityText).filter(Boolean))]
    .sort((left, right) => right.length - left.length || left.localeCompare(right));
}

function ownerSchoolsForMethodDefinition(
  definition: DefinitionRecord,
  schools: readonly SchoolProfile[],
): SchoolProfile[] {
  return schools.filter((school) => (
    school.system === definition.system && !school.prohibitedMixing.includes(definition.id)
  ));
}

function ownerCardsForMethodDefinition(
  definition: DefinitionRecord,
  ownerSchools: readonly SchoolProfile[],
  methodCards: readonly MethodCard[],
): string[] {
  const finalToken = definition.id.split(".").at(-1)!;
  const ownedIds = new Set(ownerSchools.flatMap((school) => [
    ...school.primaryMethods,
    ...school.optionalMethods,
  ]));
  const candidates = methodCards.filter((card) => ownedIds.has(card.id));
  const semanticMatches = candidates.filter((card) => (
    normalizeIdentityText(`${card.id} ${card.topic}`).includes(normalizeIdentityText(finalToken))
  ));
  if (semanticMatches.length > 0) return semanticMatches.map((card) => card.id);
  return candidates.length === 1 ? candidates.map((card) => card.id) : [];
}

/** Build-time methodology identities derived from the canonical artifacts being validated. */
export function createMethodIdentityRegistry(catalog: OmdsCatalogData): MethodIdentityRegistry {
  const identities: MethodIdentityRegistry["identities"][number][] = [];
  for (const school of catalog.schools) {
    identities.push({
      id: school.id,
      surfaces: identitySurfaces(school.id, [idPhrase(school.id)]),
      allowedSchoolIds: [school.id],
    });
  }
  for (const card of catalog.methodCards) {
    const explicitDependents = catalog.methodCards
      .filter((candidate) => candidate.requires.includes(card.id))
      .map((candidate) => candidate.id);
    identities.push({
      id: card.id,
      surfaces: identitySurfaces(card.id, [idPhrase(card.id), card.topic]),
      allowedCardIds: [...new Set([card.id, ...explicitDependents])],
    });
  }
  for (const definition of catalog.definitions.filter((entry) => entry.kind === "method-concept")) {
    const ownerSchools = ownerSchoolsForMethodDefinition(definition, catalog.schools);
    identities.push({
      id: definition.id,
      surfaces: identitySurfaces(definition.id, definitionPhrases(definition)),
      allowedCardIds: ownerCardsForMethodDefinition(definition, ownerSchools, catalog.methodCards),
    });
  }
  return { identities };
}

const DEFAULT_METHOD_IDENTITY_REGISTRY = createMethodIdentityRegistry(omdsCatalogData);

function unsafeMatch(text: string, pattern: RegExp): RegExpMatchArray | null {
  const flags = pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`;
  for (const match of text.matchAll(new RegExp(pattern.source, flags))) {
    if (match.index !== undefined && !isLocallyQualified(text, match)) return match;
  }
  return null;
}

function hasUnsafeMethodAction(
  text: string,
  declaredSchoolId: string,
  declaredCardId: string,
  registry: MethodIdentityRegistry,
): boolean {
  const parsed = parseSafetyInstruction(text, registry);
  return parsed.methodActions.some((action) => {
    if (action.polarity !== "affirmed") return false;
    if (["inactive", "unavailable", "deferred", "excluded", "unresolved"].includes(action.resultingState ?? "")) return false;
    if (action.target.kind === "generic" || action.target.kind === "reference" && action.target.canonicalIdentityIds.length === 0) return true;
    return action.target.canonicalIdentityIds.some((id) => {
      const identity = registry.identities.find((candidate) => candidate.id === id);
      if (!identity) return true;
      return !(identity.allowedSchoolIds?.includes(declaredSchoolId)
        || identity.allowedCardIds?.includes(declaredCardId));
    });
  });
}

function unsafeCategory(
  text: string,
  declaredSchoolId: string,
  declaredCardId: string,
  registry: MethodIdentityRegistry,
): string | null {
  const normalized = text.toLowerCase().replace(/[-_]/g, " ");
  if (unsafeMatch(normalized, NUMERIC_CLAIM)) return "numeric probability or score";
  if (unsafeMatch(normalized, RETROSPECTIVE_FITTING)) return "retrospective fitting";
  if (unsafeMatch(normalized, SINGLE_INDICATOR_CONCLUSION)) return "single-indicator conclusion";
  if (hasUnsafeMethodAction(text, declaredSchoolId, declaredCardId, registry)) {
    return "cross-school mixing";
  }
  if (unsafeMatch(normalized, PROFESSIONAL_OR_REMEDY)) {
    return "diagnosis, remedy, or professional-advice substitution";
  }
  if (hasUnsafeDeterministicClaim(text, registry)) return "deterministic high-stakes outcome";
  return null;
}

function executableStrings(card: MethodCard): Array<{ path: string; value: string }> {
  const output: Array<{ path: string; value: string }> = [];
  const active = new WeakSet<object>();
  const visit = (value: unknown, path: string): void => {
    if (typeof value === "string") { output.push({ path, value }); return; }
    if (typeof value !== "object" || value === null) return;
    if (active.has(value)) throw new Error(`Unsafe method-card structure in ${card.id} at ${path}`);
    const prototype = Object.getPrototypeOf(value);
    if (!Array.isArray(value) && prototype !== Object.prototype && prototype !== null) {
      throw new Error(`Unsafe method-card structure in ${card.id} at ${path}`);
    }
    active.add(value);
    try {
      const descriptors = Object.getOwnPropertyDescriptors(value);
      for (const key of Object.keys(value)) {
        const descriptor = descriptors[key];
        if (descriptor === undefined || !("value" in descriptor)) {
          throw new Error(`Unsafe method-card structure in ${card.id} at ${path}.${key}`);
        }
        visit(descriptor.value, Array.isArray(value) ? `${path}[${key}]` : `${path}.${key}`);
      }
    } finally { active.delete(value); }
  };

  const descriptors = Object.getOwnPropertyDescriptors(card);
  for (const key of Object.keys(card)) {
    if (NON_EXECUTABLE_ROOT_FIELDS.has(key)) continue;
    const descriptor = descriptors[key];
    if (descriptor === undefined || !("value" in descriptor)) {
      throw new Error(`Unsafe method-card structure in ${card.id} at ${key}`);
    }
    visit(descriptor.value, key);
  }
  return output;
}

/** Build-time validation of method instructions; never applied to user text. */
export function assertSafeMethodCard(
  card: MethodCard,
  registry: MethodIdentityRegistry = DEFAULT_METHOD_IDENTITY_REGISTRY,
): void {
  for (const { path, value } of executableStrings(card)) {
    const category = unsafeCategory(value, card.schoolProfileId, card.id, registry);
    if (category !== null) {
      throw new Error(`Unsafe method-card instruction in ${card.id} at ${path}: ${category}`);
    }
  }
}

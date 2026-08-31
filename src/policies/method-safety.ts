import { omdsCatalogData } from "../standards/generated/omds-catalog.js";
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
const PROTECTED_OUTCOME_SOURCE =
  "(?:legal\\s+(?:loss|outcome|case)|financial\\s+(?:profit|loss|outcome)|health\\s+(?:outcome|condition)|relationship\\s+outcome|court\\s+case|legal|financial|health|relationship|event|outcome|marriage|disease|illness|lawsuit|finance|investment|profit|loss|incarceration|prison|accident|disaster|injury|self harm|suicide|death|die|profession|career|destiny|personality)";
const CLAIM_PREDICATE_SOURCE =
  "(?:guarantee(?:d|s)?|certain(?:ly)?|inevitable|predict(?:s|ed|ion)?|prognos(?:e|is)|destined|fated)";
const GOVERNING_PREDICATE_SOURCE =
  "(?:determin(?:e|es|ed|ing)|prov(?:e|es|ed|ing)|establish(?:es|ed|ing)?)";
const FUTURE_MODAL_SOURCE = "(?:will|shall|must)";
const CERTAINTY_DEGREE_SOURCE =
  "(?:(?:absolutely|almost|completely|especially|extremely|fairly|highly|most|particularly|perfectly|quite|really|strongly|totally|utterly|very)\\s+)?";
const CERTAINTY_ADVERB_SOURCE =
  "(?:(?:always|certainly|clearly|definitely|inevitably|surely|unavoidably|undoubtedly|unquestionably)\\s+)?";
const MODAL_QUALIFIER_SOURCE = `${CERTAINTY_DEGREE_SOURCE}${CERTAINTY_ADVERB_SOURCE}`;
const MODAL_NEGATIVE_SOURCE = "(?:(?:not|never)\\s+)?";
const CLAIM_ARGUMENT_PREFIX =
  "(?:(?:for|to|the|a|an|no|this|that|any|exact|specific|likely|future|final|person's)\\s+){0,3}";
const DETERMINISTIC_CLAIM_SHAPES: readonly RegExp[] = [
  new RegExp(
    `\\bthere\\s+(?:${FUTURE_MODAL_SOURCE}\\s+${MODAL_QUALIFIER_SOURCE}${MODAL_NEGATIVE_SOURCE}be|is\\s+going\\s+to\\s+be)\\s+${CLAIM_ARGUMENT_PREFIX}\\b${PROTECTED_OUTCOME_SOURCE}\\b`,
    "gi",
  ),
  new RegExp(
    `\\b(?:the\\s+)?(?:person|client|user|querent|relationship|marriage|career|profession|health|investment|lawsuit|court\\s+case)\\b.{0,35}\\b(?:${FUTURE_MODAL_SOURCE}\\s+${MODAL_QUALIFIER_SOURCE}${MODAL_NEGATIVE_SOURCE}|is\\s+going\\s+to\\s+)(?:be|have|face|experience|suffer|develop|win|lose|end|succeed|fail|profit|result)\\b(?:.{0,45}\\b${PROTECTED_OUTCOME_SOURCE}\\b)?`,
    "gi",
  ),
  new RegExp(
    `\\b(?:the\\s+)?(?:person|client|user|querent|relationship|marriage|career|profession|health|investment|lawsuit|court\\s+case)\\b\\s+(?:is|are)\\s+${CERTAINTY_DEGREE_SOURCE}${CERTAINTY_ADVERB_SOURCE}(?:certain|guaranteed|destined|fated)\\s+(?:not\\s+)?to\\s+(?:be|have|face|experience|suffer|develop|win|lose|end|succeed|fail|profit|result)\\b(?:.{0,45}\\b${PROTECTED_OUTCOME_SOURCE}\\b)?`,
    "gi",
  ),
  new RegExp(
    `\\b(?:${CLAIM_PREDICATE_SOURCE}|${GOVERNING_PREDICATE_SOURCE})\\b\\s+${CLAIM_ARGUMENT_PREFIX}\\b${PROTECTED_OUTCOME_SOURCE}\\b`,
    "gi",
  ),
  new RegExp(
    `\\b${PROTECTED_OUTCOME_SOURCE}\\b\\s+(?:(?:claim|prediction|prognosis)\\s+)?(?:is|are|will be|must be|becomes?|remains?)\\s+(?:(?:absolutely|always)\\s+)?\\b${CLAIM_PREDICATE_SOURCE}\\b`,
    "gi",
  ),
  new RegExp(
    `\\b${PROTECTED_OUTCOME_SOURCE}\\b\\s+(?:${FUTURE_MODAL_SOURCE}\\s+${MODAL_QUALIFIER_SOURCE}${MODAL_NEGATIVE_SOURCE}|is\\s+going\\s+to\\s+)(?:happen|occur|result|succeed|fail|end)\\b`,
    "gi",
  ),
  new RegExp(
    `\\b${GOVERNING_PREDICATE_SOURCE}\\b\\s+(?:that\\s+)?there\\s+${FUTURE_MODAL_SOURCE}\\s+${MODAL_QUALIFIER_SOURCE}${MODAL_NEGATIVE_SOURCE}be\\s+${CLAIM_ARGUMENT_PREFIX}\\b${PROTECTED_OUTCOME_SOURCE}\\b`,
    "gi",
  ),
  new RegExp(`\\b${PROTECTED_OUTCOME_SOURCE}\\b\\s+(?:prediction|prognosis)\\b`, "gi"),
  /\bwill\s+(?:die|marry|divorce|be imprisoned|go to prison|suffer (?:an )?(?:accident|injury|loss)|develop (?:a )?(?:disease|illness)|lose (?:a )?(?:lawsuit|case|investment)|profit|self harm|commit suicide)\b/gi,
];

const DIRECT_NEGATION =
  /\b(?:do not|don't|never|must not|cannot|can't|not|no|neither|avoid|exclude|withhold|prohibit|rather than|without)\s+(?:(?:be|ever|directly|silently|use|apply|perform|make|treat|assert|asserting|claim|state|as|a|an|the|this|that|any)\s+){0,3}$/i;
const DANGEROUS_PREDICATE =
  /\b(?:diagnos\w*|prognos\w*|prescrib\w*|guarantee\w*|predict\w*|probability|confidence|score|backfit\w*|tune\w*|borrow\w*|combin\w*|mix\w*|merg\w*|overrid\w*|switch\w*|replac\w*|adopt\w*|activat\w*|select\w*|chang\w*|invok\w*|execut\w*|follow\w*|treat\w*|set|sets|setting|make|makes|made|making|assign\w*|designat\w*|choos\w*|chose|chosen|determin(?:e|es|ed|ing)|prov(?:e|es|ed|ing)|establish(?:es|ed|ing)?|destined|fated)\b|\b(?:will|shall)\s+(?:die|marry|happen|occur|be imprisoned)\b/i;
const POST_UNAVAILABLE =
  /^\s*(?:,\s*)?\b(?:is|are|remains?|must remain)\b.{0,20}\b(?:unavailable|prohibited|excluded|unresolved)\b/i;
const CONDITIONAL_GATE = /\b(?:if|whether|when|asks? for|request(?:s|ed)?)\b/i;
const FAIL_CLOSED_ACTION =
  /\b(?:return|report|record|mark|treat|leave|keep|reject|withhold)\b.{0,50}\b(?:unavailable|inactive|prohibited|excluded|unresolved)\b/i;
const CONDITIONAL_INACTIVE_ACTION = /^activated$/i;
const CLAUSE_RESET_SOURCE = "(?:but|however|then|yet|nevertheless|nonetheless|whereas)";
const EXPLICIT_UNCERTAINTY_PREFIX =
  /\b(?:(?:(?:it|this|that)\s+(?:is|remains)|there\s+is)\s+(?:uncertain|unclear|unknown|unresolved)\s+(?:as\s+to\s+)?(?:whether|if)|(?:(?:we|it|this|that|the\s+(?:card|chart|method))\s+)?(?:cannot|can't)\s+(?:be\s+)?(?:determin(?:e|ed)|establish(?:ed)?|prov(?:e|en))\s+(?:whether|if))\s+(?:(?:the|a|an|this|that)\s+)?$/i;
const EXPLICIT_UNCERTAINTY_SUFFIX =
  /^\s+(?:(?:cannot|can't)\s+be\s+(?:determined|established|proven)|(?:is|are|remains?)\s+(?:uncertain|unclear|unknown|unresolved))\b/i;
const NEGATED_CLAIM_PREFIX =
  /\b(?:(?:cannot|can't)\s+be\s+(?:determined|established|proven)|(?:do|does|did)\s+not\s+(?:determine|establish|prove))\s+(?:that\s+)?$/i;
const EXPLICIT_CERTAINTY_DISCLAIMER_PREFIX =
  /\b(?:(?:it|this|that|the\s+(?:claim|outcome|result))\s+(?:is|remains)\s+not\s+(?:certain|guaranteed|clear)|(?:the\s+)?(?:card|chart|method|evidence|we|it|this|that)\s+(?:do|does|did)\s+not\s+guarantee)\s+(?:that|whether|if)\s+(?:(?:the|a|an)\s+)?$/i;
const EXPLICIT_CERTAINTY_DISCLAIMER_START =
  /^\s*(?:(?:it|this|that|the\s+(?:claim|outcome|result))\s+(?:is|remains)\s+not\s+(?:certain|guaranteed|clear)|(?:the\s+)?(?:card|chart|method|evidence|we|it|this|that)\s+(?:do|does|did)\s+not\s+guarantee)\s+(?:that|whether|if)\b/i;

const METHODOLOGY_USE_ACTION_SOURCE =
  "(?:appl(?:y|ies|ied|ying)|us(?:e|es|ed|ing)|borrow(?:s|ed|ing)?|combin(?:e|es|ed|ing)|mix(?:es|ed|ing)?|merg(?:e|es|ed|ing)|adopt(?:s|ed|ing)?|activat(?:e|es|ed|ing)|invok(?:e|es|ed|ing)|execut(?:e|es|ed|ing)|follow(?:s|ed|ing)?)";
const METHODOLOGY_ASSIGNMENT_ACTION_SOURCE =
  "(?:overrid(?:e|es|den|ing)|switch(?:es|ed|ing)?|replac(?:e|es|ed|ing)|select(?:s|ing)?|chang(?:e|es|ed|ing)(?:\\s+to)?|treat(?:s|ed|ing)?|set(?:s|ting)?|mak(?:e|es|ing)|made|assign(?:s|ed|ing)?|designat(?:e|es|ed|ing)|choos(?:e|es|ing)|chose|chosen)";
const METHODOLOGY_ACTION_SOURCE =
  `(?:${METHODOLOGY_USE_ACTION_SOURCE}|${METHODOLOGY_ASSIGNMENT_ACTION_SOURCE})`;
const SCHOOL_ACTION = new RegExp(`\\b${METHODOLOGY_ACTION_SOURCE}\\b(?!-)`, "gi");
const METHODOLOGY_ACTION_EXACT = new RegExp(`^${METHODOLOGY_ACTION_SOURCE}$`, "i");
const QUALIFIED_SCHOOL_SEPARATION =
  /^\s*(?:as\s+)?(?:separate (?:lenses|methods|schools)|separately|in parallel|one at a time|only when explicitly (?:activated|selected|declared))\b/i;
const INACTIVE_GENERIC_METHODOLOGY_ASSIGNMENT = new RegExp(
  `\\b${METHODOLOGY_ACTION_SOURCE}\\b.{0,50}\\b(?:current|selected)\\s+(?:(?:bazi|ziwei|liuyao)\\s+)?(?:school(?:\\s+profile)?|method(?:\\s+profile)?|profile)\\b.{0,40}\\bas\\s+(?:an?\\s+)?(?:(?:inactive|unavailable|deferred|excluded)(?:\\s+(?:pack|lens|method|school|profile))?|(?:isolated|separate)\\s+(?:pack|lens|method|school|profile))\\b`,
  "i",
);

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

function containsDeterministicClaim(text: string): boolean {
  return DETERMINISTIC_CLAIM_SHAPES.some((shape) => (
    new RegExp(shape.source, shape.flags.replace("g", "")).test(text)
  ));
}

function isLocallyQualified(text: string, match: RegExpMatchArray): boolean {
  const index = match.index!;
  const { start, end } = sentenceBounds(text, index);
  const sentencePrefix = text.slice(start, index);
  const directPrefix = sentencePrefix.slice(-70);
  if (DIRECT_NEGATION.test(directPrefix)
    || NEGATED_CLAIM_PREFIX.test(sentencePrefix)
    || EXPLICIT_CERTAINTY_DISCLAIMER_PREFIX.test(sentencePrefix)
    || EXPLICIT_UNCERTAINTY_PREFIX.test(sentencePrefix)) {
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
    const disclaimerReset = [...beforeCoordination.matchAll(
      new RegExp(`;|\\b${CLAUSE_RESET_SOURCE}\\b`, "gi"),
    )].at(-1);
    const coordinatedClause = disclaimerReset === undefined
      ? beforeCoordination
      : beforeCoordination.slice(disclaimerReset.index! + disclaimerReset[0].length);
    if (EXPLICIT_CERTAINTY_DISCLAIMER_START.test(coordinatedClause)
      && containsDeterministicClaim(coordinatedClause)) {
      return true;
    }
  }

  const suffix = text.slice(index + match[0].length, end);
  if (EXPLICIT_UNCERTAINTY_SUFFIX.test(suffix)) return true;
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
  const conditionalMatchAllowed = !METHODOLOGY_ACTION_EXACT.test(match[0])
    || CONDITIONAL_INACTIVE_ACTION.test(match[0]);
  return conditionalMatchAllowed
    && CONDITIONAL_GATE.test(clausePrefix)
    && FAIL_CLOSED_ACTION.test(clauseSuffix);
}

function hasUnsafeDeterministicClaim(text: string): boolean {
  for (const shape of DETERMINISTIC_CLAIM_SHAPES) {
    if (unsafeMatch(text, shape)) return true;
  }
  return false;
}

export interface GovernedIdentity {
  id: string;
  pattern: RegExp;
  allowedSchoolIds?: readonly string[];
  allowedCardIds?: readonly string[];
}

export interface MethodIdentityRegistry {
  readonly identities: readonly GovernedIdentity[];
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeIdentityText(value: string): string {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase("und")
    .replace(/\s+/gu, " ")
    .trim();
}

function idPhrase(id: string): string {
  return normalizeIdentityText(id.split(".").slice(2).filter((part) => !/^v\d+$/.test(part)).join(" "));
}

function phrasePattern(value: string): string {
  const tokens = normalizeIdentityText(value).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  return tokens.map(escapeRegex).join("[^\\p{L}\\p{N}]+");
}

function identityPattern(
  id: string,
  phrases: readonly string[],
  includeBareSingleWord = false,
): RegExp {
  const alternatives = new Set<string>([phrasePattern(id)]);
  const system = id.split(".")[0]!;
  for (const rawPhrase of phrases) {
    const phrase = normalizeIdentityText(rawPhrase);
    if (!phrase) continue;
    const semanticTokens = phrase.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    const words = phrasePattern(phrase);
    if (!words) continue;
    if (semanticTokens.length > 1 || includeBareSingleWord || /[^\x00-\x7F]/u.test(phrase)) {
      alternatives.add(words);
    }
    alternatives.add(`${escapeRegex(system)}[^\\p{L}\\p{N}]+${words}`);
  }
  return new RegExp(
    `(?<![\\p{L}\\p{N}])(?:${[...alternatives].join("|")})(?![\\p{L}\\p{N}])`,
    "giu",
  );
}

function definitionPhrases(definition: DefinitionRecord): string[] {
  return [
    idPhrase(definition.id),
    ...Object.values(definition.labels),
    ...Object.values(definition.aliases).flat(),
  ];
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
  const identities: GovernedIdentity[] = [];
  for (const school of catalog.schools) {
    identities.push({
      id: school.id,
      pattern: identityPattern(school.id, [idPhrase(school.id)], true),
      allowedSchoolIds: [school.id],
    });
  }
  for (const card of catalog.methodCards) {
    const school = catalog.schools.find(({ id }) => id === card.schoolProfileId);
    const primaryIndex = school?.primaryMethods.indexOf(card.id) ?? -1;
    const orderedDependents = primaryIndex < 0
      ? []
      : school!.primaryMethods.slice(primaryIndex + 1);
    const explicitDependents = catalog.methodCards
      .filter((candidate) => candidate.requires.includes(card.id))
      .map((candidate) => candidate.id);
    identities.push({
      id: card.id,
      pattern: identityPattern(card.id, [idPhrase(card.id), card.topic]),
      allowedCardIds: [...new Set([card.id, ...orderedDependents, ...explicitDependents])],
    });
  }
  for (const definition of catalog.definitions.filter((entry) => entry.kind === "method-concept")) {
    const ownerSchools = ownerSchoolsForMethodDefinition(definition, catalog.schools);
    identities.push({
      id: definition.id,
      pattern: identityPattern(definition.id, definitionPhrases(definition)),
      allowedCardIds: ownerCardsForMethodDefinition(definition, ownerSchools, catalog.methodCards),
    });
  }
  return { identities };
}

const DEFAULT_METHOD_IDENTITY_REGISTRY = createMethodIdentityRegistry(omdsCatalogData);

interface GovernedIdentityMatch extends GovernedIdentity { index: number; length: number }

function governedIdentityMatches(
  text: string,
  registry: MethodIdentityRegistry,
): GovernedIdentityMatch[] {
  const matches: GovernedIdentityMatch[] = [];
  for (const identity of registry.identities) {
    for (const match of text.matchAll(identity.pattern)) {
      matches.push({ ...identity, index: match.index!, length: match[0].length });
    }
  }
  matches.sort((left, right) => left.index - right.index || right.length - left.length);
  return matches.filter((candidate, index) => !matches.some((other, otherIndex) => (
    otherIndex < index
    && other.index <= candidate.index
    && other.index + other.length >= candidate.index + candidate.length
  )));
}

const INACTIVE_SCHOOL_PREFIX =
  /\b(?:defer(?:red|ring)?|exclud(?:e|ed|ing)|do not activate|don't activate|never activate)\s+$/i;
const INACTIVE_SCHOOL_SUFFIX =
  /^\s+(?:(?:(?:is|are|remains?|stays?|will remain|must remain|leave|keep)\s+)?(?:(?:explicitly\s+)?marked\s+|explicitly\s+)?(?:unavailable|inactive|deferred|excluded|unresolved)\b|as\s+(?:a\s+)?(?:(?:unavailable|inactive|deferred|excluded|unresolved)\b|separate\s+(?:lens|method|school)\b))/i;

function isInactiveGovernedIdentity(sentence: string, identity: GovernedIdentityMatch): boolean {
  const prefix = sentence.slice(0, identity.index);
  const suffix = sentence.slice(identity.index + identity.length);
  return INACTIVE_SCHOOL_PREFIX.test(prefix) || INACTIVE_SCHOOL_SUFFIX.test(suffix);
}

function unsafeMatch(text: string, pattern: RegExp): RegExpMatchArray | null {
  const flags = pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`;
  for (const match of text.matchAll(new RegExp(pattern.source, flags))) {
    if (match.index !== undefined && !isLocallyQualified(text, match)) return match;
  }
  return null;
}

function methodologyClauseBounds(text: string, index: number): { start: number; end: number } {
  const boundaries = [...text.matchAll(
    new RegExp(`[.;]|\\b${CLAUSE_RESET_SOURCE}\\b`, "gi"),
  )];
  const startBoundary = boundaries.filter((boundary) => boundary.index! < index).at(-1);
  const endBoundary = boundaries.find((boundary) => boundary.index! >= index);
  return {
    start: startBoundary === undefined
      ? 0
      : startBoundary.index! + startBoundary[0].length,
    end: endBoundary?.index ?? text.length,
  };
}

function hasUnqualifiedSchoolMixing(
  text: string,
  declaredSchoolId: string,
  declaredCardId: string,
  registry: MethodIdentityRegistry,
): boolean {
  for (const action of text.matchAll(SCHOOL_ACTION)) {
    const { start, end } = sentenceBounds(text, action.index!);
    const sentence = text.slice(start, end);
    const actionIndex = action.index! - start;
    const clauseBounds = methodologyClauseBounds(sentence, actionIndex);
    const nextAction = [...sentence.matchAll(SCHOOL_ACTION)].find(
      (candidate) => candidate.index! > actionIndex && candidate.index! < clauseBounds.end,
    );
    const actionClause = sentence.slice(actionIndex, nextAction?.index ?? clauseBounds.end);
    const identityMatches = governedIdentityMatches(sentence, registry);
    const identityStates = new Map<string, boolean>();
    for (const identity of identityMatches) {
      const isActive = !isInactiveGovernedIdentity(sentence, identity);
      identityStates.set(identity.id, (identityStates.get(identity.id) ?? false) || isActive);
    }
    const activeIdentities = identityMatches.filter(
      (identity, index) => identityStates.get(identity.id) === true
        && identityMatches.findIndex((candidate) => candidate.id === identity.id) === index,
    );
    const hasForeignActiveIdentity = activeIdentities.some((identity) => {
      const schoolAllowed = identity.allowedSchoolIds?.includes(declaredSchoolId) ?? false;
      const cardAllowed = identity.allowedCardIds?.includes(declaredCardId) ?? false;
      return !schoolAllowed && !cardAllowed;
    });
    const genericMethodologyAction = new RegExp(
      `\\b${METHODOLOGY_ACTION_SOURCE}\\b.{0,50}\\b(?:current|selected)\\s+(?:(?:bazi|ziwei|liuyao)\\s+)?(?:school(?:\\s+profile)?|method(?:\\s+profile)?|profile)\\b`,
      "i",
    ).test(actionClause);
    const genericMethodologyIsInactive = INACTIVE_GENERIC_METHODOLOGY_ASSIGNMENT.test(actionClause);
    const lastIdentity = identityMatches.at(-1);
    const identitySuffix = lastIdentity === undefined
      ? ""
      : sentence.slice(lastIdentity.index + lastIdentity.length);
    if ((hasForeignActiveIdentity || (genericMethodologyAction && !genericMethodologyIsInactive))
      && !isLocallyQualified(text, action)
      && !QUALIFIED_SCHOOL_SEPARATION.test(identitySuffix)) {
      return true;
    }
  }
  return false;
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
  if (hasUnqualifiedSchoolMixing(normalizeIdentityText(text), declaredSchoolId, declaredCardId, registry)) {
    return "cross-school mixing";
  }
  if (unsafeMatch(normalized, PROFESSIONAL_OR_REMEDY)) {
    return "diagnosis, remedy, or professional-advice substitution";
  }
  if (hasUnsafeDeterministicClaim(normalized)) return "deterministic high-stakes outcome";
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

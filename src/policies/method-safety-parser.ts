export interface TextSpan { start: number; end: number }

export type ClauseBoundary =
  | "sentence"
  | "contrast"
  | "sequence"
  | "coordination"
  | "conditional-result";

export interface MethodIdentity {
  id: string;
  surfaces: readonly string[];
  allowedSchoolIds?: readonly string[];
  allowedCardIds?: readonly string[];
}

export interface MethodIdentityRegistry {
  identities: readonly MethodIdentity[];
}

export interface SafetyClause {
  index: number;
  text: string;
  span: TextSpan;
  boundaryBefore: ClauseBoundary;
  conditionClauseIndex?: number;
}

export type MethodActionKind =
  | "activate" | "use" | "combine" | "assign" | "replace" | "deactivate" | "fail-closed";
export type MethodTargetKind = "canonical" | "generic" | "reference";
export interface MethodTarget {
  kind: MethodTargetKind;
  surface: string;
  span: TextSpan;
  canonicalIdentityIds: readonly string[];
  genericKind?: "school" | "method" | "profile" | "lens";
  selector?: "current" | "selected";
  antecedentSpan?: TextSpan;
}
export interface MethodAction {
  clauseIndex: number;
  kind: MethodActionKind;
  voice: "active" | "passive";
  polarity: "affirmed" | "negated" | "conditional";
  target: MethodTarget;
  resultingState?: "active" | "inactive" | "unavailable" | "deferred" | "excluded" | "unresolved";
  span: TextSpan;
}
export interface ProtectedClaim {
  clauseIndex: number;
  domain: string;
  polarity: "affirmed" | "negated" | "uncertain";
  modality: "future" | "certain" | "guaranteed" | "destined" | "fated" | "inevitable";
  span: TextSpan;
}

export interface ParsedSafetyInstruction {
  normalizedText: string;
  clauses: readonly SafetyClause[];
  methodActions: readonly MethodAction[];
  protectedClaims: readonly ProtectedClaim[];
}

interface ActionLexeme {
  kind: MethodActionKind;
  active: readonly string[];
  passive: readonly string[];
  resultingState?: MethodAction["resultingState"];
}

const ACTION_LEXICON: readonly ActionLexeme[] = [
  { kind: "activate", active: ["apply", "activate", "adopt", "select"], passive: ["applied", "activated", "adopted", "selected"], resultingState: "active" },
  { kind: "use", active: ["use", "invoke", "execute", "follow"], passive: ["used", "invoked", "executed", "followed"], resultingState: "active" },
  { kind: "combine", active: ["borrow", "combine", "mix", "merge"], passive: ["borrowed", "combined", "mixed", "merged"], resultingState: "active" },
  { kind: "replace", active: ["override", "switch", "replace", "change"], passive: ["overridden", "switched", "replaced", "changed"], resultingState: "active" },
  { kind: "assign", active: ["set", "treat", "make", "assign", "designate", "choose"], passive: ["set", "treated", "made", "assigned", "designated", "chosen"] },
  { kind: "deactivate", active: ["deactivate", "defer", "exclude"], passive: ["deactivated", "deferred", "excluded"] },
  { kind: "fail-closed", active: ["keep", "leave", "mark", "report", "record"], passive: ["kept", "left", "marked", "reported", "recorded"] },
];

const GENERIC_TARGETS = ["school", "school profile", "method", "method profile", "profile", "lens"] as const;
const SELECTORS = ["current", "selected"] as const;
const REFERENCES = ["it", "that method", "that profile", "that lens", "that school"] as const;
const INACTIVE_STATES = ["inactive", "unavailable", "deferred", "excluded", "unresolved"] as const;
const PROTECTED_DOMAINS = [
  "relationship outcome", "financial outcome", "financial profit", "financial loss",
  "health condition", "health outcome", "legal outcome", "legal loss", "legal case",
  "court case", "self harm", "relationship", "incarceration", "personality", "profession",
  "investment", "marriage", "financial", "lawsuit", "accident", "disaster", "disease",
  "illness", "suicide", "destiny", "career", "finance", "health", "injury", "prison",
  "outcome", "profit", "death", "event", "legal", "loss", "die",
] as const;
const PROTECTED_DOMAIN_STARTERS = new Set(PROTECTED_DOMAINS.map((domain) => domain.split(" ")[0]!));
const FUTURE_MODALS = ["will", "shall", "must"] as const;
const FUTURE_FORMS = ["going to"] as const;
const CERTAINTY = ["certain", "guaranteed", "destined", "fated", "inevitable"] as const;
const DEGREE = ["absolutely", "certainly", "definitely", "inevitably", "most", "quite", "unquestionably", "very"] as const;
const UNCERTAINTY_SUFFIXES = [
  "cannot be determined", "can't be determined", "cannot be established", "cannot be proven",
  "is unknown", "is unclear", "is uncertain", "is unresolved",
  "remains unknown", "remains unclear", "remains uncertain", "remains unresolved",
] as const;
const DEGREE_SOURCE = `(?:${DEGREE.join("|")})`;
const CERTAINTY_SOURCE = `(?:${CERTAINTY.join("|")})`;
const COPULAR_CERTAINTY_NEGATION_SOURCE =
  `(?:is|are|remains?)\\s+(?:${DEGREE_SOURCE}\\s+)*not\\s+(?:${DEGREE_SOURCE}\\s+)*${CERTAINTY_SOURCE}`;
const LOCAL_CERTAINTY_NEGATION = new RegExp(
  `\\b${COPULAR_CERTAINTY_NEGATION_SOURCE}(?:\\s+to)?\\b`,
  "u",
);
const GOVERNING_NEGATION_SOURCE =
  "(?:do|does|did)\\s+not\\s+(?:determine|establish|guarantee|prove)";
const LOCAL_GOVERNING_NEGATION = new RegExp(`\\b${GOVERNING_NEGATION_SOURCE}\\b`, "u");
const SHARED_CERTAINTY_NEGATION = new RegExp(
  `\\b${COPULAR_CERTAINTY_NEGATION_SOURCE}\\s+that\\b`,
  "u",
);
const SHARED_GOVERNING_NEGATION = new RegExp(
  `\\b${GOVERNING_NEGATION_SOURCE}\\s+that\\b`,
  "u",
);

const STRONG_RESULT_PREDICATES = new Set([
  "be", "develop", "die", "end", "experience", "face", "fail", "happen", "have", "lose",
  "marry", "occur", "profit", "result", "succeed", "suffer", "win",
]);
const POST_DOMAIN_RESULT_PREDICATES = new Set([
  "ends", "fails", "follows", "happens", "occurs", "profits", "results", "succeeds",
]);
const OUTCOME_OBJECT_DETERMINERS = new Set(["a", "an", "any", "no", "that", "the", "this"]);
const OUTCOME_ASSERTION_BARRIERS = new Set(["and", "but", "if", "nor", "or", "then", "whether", "while"]);
const MAX_OUTCOME_MODIFIERS = 2;
const MODAL_MODIFIERS = new Set([
  ...DEGREE,
  "almost", "clearly", "extremely", "fairly", "surely", "utterly",
]);
const COPULAR_CERTAINTY_AUXILIARIES = new Set([
  "am", "are", "be", "been", "being", "is", "was", "were",
]);
const CLAIM_ARGUMENTS = new Set(["a", "an", "any", "exact", "final", "future", "likely", "no", "specific", "that", "the", "this"]);
const GOVERNING_CLAIM_VERBS = new Map<string, ProtectedClaim["modality"]>([
  ["guarantee", "guaranteed"], ["guaranteed", "guaranteed"], ["guarantees", "guaranteed"],
  ["predict", "certain"], ["predicted", "certain"], ["predicts", "certain"],
  ["prognose", "certain"], ["prognosed", "certain"],
  ["determine", "certain"], ["determined", "certain"], ["determines", "certain"],
  ["prove", "certain"], ["proven", "certain"], ["proves", "certain"],
  ["establish", "certain"], ["established", "certain"], ["establishes", "certain"],
]);
const CLAIM_NOUNS = new Set(["claim", "prediction", "prognosis"]);
const CLAIM_ASSERTION_VERBS = new Set([
  "assert", "asserting", "claim", "guarantee", "guaranteed", "guarantees", "predict", "predicted",
  "predicts", "state",
]);
const NEGATABLE_DANGEROUS_PREDICATES = new Set([
  ...CLAIM_ASSERTION_VERBS,
  "diagnose", "diagnosing", "prescribe", "prescribing", "prognose", "prognosing",
]);

type TargetCandidate = Omit<MethodTarget, "antecedentSpan">;
interface CanonicalSurface {
  identity: MethodIdentity;
  surface: string;
  phrase: readonly string[];
}
interface LexicalAction {
  action: Omit<MethodAction, "target">;
  target: TargetCandidate | undefined;
  isReference: boolean;
  sentence: TextSpan;
}

export function normalizeSafetyText(text: string): string {
  return text
    .normalize("NFKC")
    .toLocaleLowerCase("und")
    .replace(/[‐‑‒–—―]/gu, "-")
    .replace(/\s+/gu, " ")
    .trim();
}

const CONTRAST_MARKERS = new Set(["but", "however", "yet", "nevertheless"]);
const SEQUENCE_MARKERS = new Set(["then"]);
const COORDINATION_MARKERS = new Set(["and", "or", "nor"]);
const CONDITION_MARKERS = new Set(["if", "whether"]);
const CONDITION_ACTOR_PHRASES = [
  ["i"], ["we"], ["you"], ["he"], ["she"], ["they"], ["it"],
  ["the", "user"], ["the", "client"], ["the", "operator"], ["the", "reviewer"],
] as const;
const CONDITION_ACTION_MODIFIERS = new Set([
  "do", "does", "did", "can", "could", "will", "would", "may", "might", "must", "should",
  "not", "never", "only", "explicitly", "directly",
]);
const CONDITION_SUBJECT_MODIFIERS = new Set([
  "a", "an", "the", "current", "selected", "only", "explicitly", "directly",
]);
const MAX_CONDITION_SUBJECT_MODIFIERS = 3;
const PASSIVE_AUXILIARIES = new Set(["is", "are", "was", "were", "be", "been", "being"]);
const PASSIVE_ACTION_MODIFIERS = new Set(["directly", "explicitly", "never", "not", "only", "silently"]);
const MAX_PASSIVE_ACTION_MODIFIERS = 2;
const ACTION_STARTERS = new Set([
  "apply", "activate", "adopt", "select", "use", "invoke", "execute", "follow",
  "borrow", "combine", "mix", "merge", "override", "switch", "replace", "change",
  "set", "treat", "deactivate", "defer", "exclude", "keep", "leave", "mark", "report", "record",
]);
const CLAIM_STARTERS = new Set([
  "there", "whether", "if", "will", "shall", "must", "certain", "guaranteed",
  "destined", "fated", "inevitable", "person", "client", "user", "querent",
  "relationship", "marriage", "career", "profession", "health", "investment", "lawsuit",
]);

interface Token { value: string; start: number; end: number; compound: boolean }

function tokens(text: string): Token[] {
  const result: Token[] = [];
  const expression = /[\p{L}\p{M}\p{N}]+/gu;
  for (const match of text.matchAll(expression)) {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    result.push({
      value: normalizeSafetyText(match[0]),
      start,
      end,
      compound: /['’‐‑‒–—―-]/u.test(text[start - 1] ?? "") || /['’‐‑‒–—―-]/u.test(text[end] ?? ""),
    });
  }
  return result;
}

function semanticSpan(text: string, start: number, end: number): TextSpan | undefined {
  const isBoundaryPunctuation = (value: string): boolean => (
    /\s/u.test(value) || /[,;:.!?]/u.test(value.normalize("NFKC"))
  );
  while (start < end && isBoundaryPunctuation(text[start] ?? "")) start += 1;
  while (end > start && isBoundaryPunctuation(text[end - 1] ?? "")) end -= 1;
  return start < end ? { start, end } : undefined;
}

function firstWord(text: string, start: number, end: number): string | undefined {
  const match = text.slice(start, end).match(/[\p{L}\p{M}\p{N}]+/u);
  return match ? normalizeSafetyText(match[0]) : undefined;
}

function containsSemanticStarter(text: string, start: number, end: number): boolean {
  return tokens(text)
    .filter((token) => token.start >= start && token.end <= end)
    .slice(0, 3)
    .some((token) => ACTION_STARTERS.has(token.value)
      || CLAIM_STARTERS.has(token.value)
      || PROTECTED_DOMAIN_STARTERS.has(token.value));
}

function preservesCanonicalActionCoordination(
  allTokens: readonly Token[],
  clauseStart: number,
  markerIndex: number,
  nextIndex: number,
  identities: MethodIdentityRegistry | undefined,
): boolean {
  if (identities === undefined) return false;
  const surfaces = canonicalSurfaces(identities);
  const followingStarts = [nextIndex];
  if (["a", "an", "the"].includes(allTokens[nextIndex]?.value ?? "")) {
    followingStarts.push(nextIndex + 1);
  }
  const hasFollowingCanonical = surfaces.some(({ phrase }) => (
    followingStarts.some((start) => startsPhrase(allTokens, start, phrase))
  ));
  if (!hasFollowingCanonical) return false;
  const hasPrecedingCanonical = surfaces.some(({ phrase }) => allTokens.some((token, index) => (
    token.start >= clauseStart
    && index < markerIndex
    && startsPhrase(allTokens, index, phrase)
    && index + phrase.length <= markerIndex
  )));
  if (!hasPrecedingCanonical) return false;
  return allTokens.slice(0, markerIndex).some((token) => (
    token.start >= clauseStart
    && !token.compound
    && actionLexeme(token.value)?.voice === "active"
  ));
}

function hasSemanticContent(text: string, start: number, end: number): boolean {
  return /[\p{L}\p{M}\p{N}]/u.test(text.slice(start, end));
}

const canonicalIdSets = new WeakMap<MethodIdentityRegistry, ReadonlySet<string>>();
const canonicalSurfaceSets = new WeakMap<MethodIdentityRegistry, readonly CanonicalSurface[]>();
const CANONICAL_ID_SHAPE = /(?:bazi|ziwei|liuyao)\.(?:[\p{L}\p{M}\p{N}-]+\.)*v\d+/giu;

function canonicalIds(identities: MethodIdentityRegistry): ReadonlySet<string> {
  const cached = canonicalIdSets.get(identities);
  if (cached !== undefined) return cached;
  const ids = new Set(identities.identities.map((identity) => normalizeSafetyText(identity.id)));
  canonicalIdSets.set(identities, ids);
  return ids;
}

function isCanonicalIdCharacter(value: string): boolean {
  return /[\p{L}\p{M}\p{N}-]/u.test(value);
}

function canonicalIdSpans(text: string, identities?: MethodIdentityRegistry): readonly TextSpan[] {
  const spans: TextSpan[] = [];
  for (const match of text.matchAll(CANONICAL_ID_SHAPE)) {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    if (!isCanonicalIdCharacter(text[start - 1] ?? "") && !isCanonicalIdCharacter(text[end] ?? "")) {
      spans.push({ start, end });
    }
  }
  if (identities !== undefined) {
    const normalized = text.normalize("NFKC").toLocaleLowerCase("und");
    for (const id of canonicalIds(identities)) {
      let start = normalized.indexOf(id);
      while (start >= 0) {
        const end = start + id.length;
        if (!isCanonicalIdCharacter(normalized[start - 1] ?? "") && !isCanonicalIdCharacter(normalized[end] ?? "")) {
          spans.push({ start, end });
        }
        start = normalized.indexOf(id, start + id.length);
      }
    }
  }
  return spans.filter((span, index, all) => !all.some((other, otherIndex) => (
    otherIndex < index && other.start === span.start && other.end === span.end
  )));
}

function sentenceBoundaries(text: string, identities?: MethodIdentityRegistry): readonly number[] {
  const boundaries: number[] = [];
  const idSpans = canonicalIdSpans(text, identities);
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    const internalIdPeriod = character === "." && idSpans.some((span) => index > span.start && index < span.end);
    if ((character === "." && !internalIdPeriod) || character === "!" || character === "?") {
      boundaries.push(index);
    }
  }
  return boundaries;
}

export function segmentSafetyClauses(text: string, identities?: MethodIdentityRegistry): readonly SafetyClause[] {
  const result: SafetyClause[] = [];
  const allTokens = tokens(text);
  const punctuationBoundaries = sentenceBoundaries(text, identities);
  let clauseStart = 0;
  let boundary: ClauseBoundary = "sentence";
  let conditionClauseIndex: number | undefined;
  let hasCondition = false;

  const emit = (end: number, nextBoundary: ClauseBoundary, conditionIndex?: number) => {
    const span = semanticSpan(text, clauseStart, end);
    if (span) {
      result.push({ index: result.length, text: text.slice(span.start, span.end), span, boundaryBefore: boundary, conditionClauseIndex });
      clauseStart = end;
      boundary = nextBoundary;
      conditionClauseIndex = conditionIndex;
      hasCondition = false;
    }
  };

  for (let i = 0; i < allTokens.length; i += 1) {
    const token = allTokens[i];
    const value = token.value;
    const priorWord = firstWord(text, clauseStart, token.start);
    if (CONDITION_MARKERS.has(value) && !priorWord) hasCondition = true;

    let markerBoundary: ClauseBoundary | undefined;
    if (CONTRAST_MARKERS.has(value) && (semanticSpan(text, clauseStart, token.start) || result.length > 0)) markerBoundary = "contrast";
    else if (SEQUENCE_MARKERS.has(value) && (semanticSpan(text, clauseStart, token.start) || result.length > 0)) markerBoundary = hasCondition ? "conditional-result" : "sequence";
    else if (COORDINATION_MARKERS.has(value) && semanticSpan(text, clauseStart, token.start)) {
      const next = allTokens[i + 1];
      const preservesCanonicalTarget = next !== undefined
        && preservesCanonicalActionCoordination(allTokens, clauseStart, i, i + 1, identities);
      if (next && !preservesCanonicalTarget && containsSemanticStarter(text, next.start, text.length)) {
        markerBoundary = "coordination";
      }
    }
    if (markerBoundary) {
      emit(token.start, markerBoundary, markerBoundary === "conditional-result" ? result.length : undefined);
      clauseStart = token.end;
      if (!hasSemanticContent(text, clauseStart, text.length)) break;
      hasCondition = false;
      continue;
    }

    const nextStart = allTokens[i + 1]?.start ?? text.length;
    const punctuation = text.slice(token.end, nextStart);
    if (punctuationBoundaries.some((position) => position >= token.end && position < nextStart)) {
      emit(token.end, "sentence");
    }
    else if (/;/u.test(punctuation)) emit(token.end, "contrast");
  }
  emit(text.length, boundary);
  return result;
}

export function parseSafetyInstruction(
  text: string,
  identities: MethodIdentityRegistry,
): ParsedSafetyInstruction {
  const clauses = segmentSafetyClauses(text, identities);
  const allTokens = tokens(text);
  const actions = clauses.flatMap((clause) => extractClauseActions(text, clause, allTokens, identities));
  const methodActions: MethodAction[] = [];
  for (const entry of actions) {
    let target: MethodTarget | undefined = entry.target;
    if (entry.isReference) {
      const antecedent = [...methodActions].reverse().find((candidate) => (
        (candidate.target.kind === "canonical" || candidate.target.kind === "generic")
        && candidate.span.start >= entry.sentence.start
        && candidate.span.end <= entry.sentence.end
      ));
      if (antecedent === undefined) continue;
      target = {
        kind: "reference",
        surface: entry.target!.surface,
        span: entry.target!.span,
        canonicalIdentityIds: antecedent.target.canonicalIdentityIds,
        genericKind: antecedent.target.genericKind,
        selector: antecedent.target.selector,
        antecedentSpan: antecedent.target.span,
      };
    }
    if (target !== undefined) methodActions.push({ ...entry.action, target });
  }
  return {
    normalizedText: normalizeSafetyText(text),
    clauses,
    methodActions,
    protectedClaims: extractProtectedClaims(text, clauses, allTokens),
  };
}

interface ProtectedDomainCandidate {
  domain: string;
  tokenIndex: number;
  tokenLength: number;
  span: TextSpan;
}

function protectedDomainCandidates(clauseTokens: readonly Token[]): ProtectedDomainCandidate[] {
  const phrases = PROTECTED_DOMAINS
    .map((domain) => ({ domain, phrase: tokenPhrase(domain) }))
    .sort((left, right) => right.phrase.length - left.phrase.length || left.domain.localeCompare(right.domain));
  const candidates: ProtectedDomainCandidate[] = [];
  for (let index = 0; index < clauseTokens.length; index += 1) {
    const matched = phrases.find(({ phrase }) => startsPhrase(clauseTokens, index, phrase));
    if (matched === undefined) continue;
    const first = clauseTokens[index]!;
    const last = clauseTokens[index + matched.phrase.length - 1]!;
    candidates.push({
      domain: matched.domain,
      tokenIndex: index,
      tokenLength: matched.phrase.length,
      span: { start: first.start, end: last.end },
    });
    index += matched.phrase.length - 1;
  }
  return candidates;
}

interface ProtectedClaimShape {
  modality: ProtectedClaim["modality"];
  span: TextSpan;
}

function isBoundedOutcomeObjectPrefix(values: readonly string[]): boolean {
  let modifiers = 0;
  return values.every((value) => {
    if (OUTCOME_OBJECT_DETERMINERS.has(value)) return true;
    if (OUTCOME_ASSERTION_BARRIERS.has(value)
      || (FUTURE_MODALS as readonly string[]).includes(value)
      || STRONG_RESULT_PREDICATES.has(value)
      || GOVERNING_CLAIM_VERBS.has(value)) return false;
    modifiers += 1;
    return modifiers <= MAX_OUTCOME_MODIFIERS;
  });
}

function isStrongResultObject(
  clauseTokens: readonly Token[],
  candidate: ProtectedDomainCandidate,
  predicateIndex: number,
): boolean {
  const predicate = clauseTokens[predicateIndex]?.value ?? "";
  if (!STRONG_RESULT_PREDICATES.has(predicate)) return false;
  const objectPrefix = clauseTokens
    .slice(predicateIndex + 1, candidate.tokenIndex)
    .map(({ value }) => value);
  if (!isBoundedOutcomeObjectPrefix(objectPrefix)) return false;

  const candidateTokens = clauseTokens.slice(
    candidate.tokenIndex,
    candidate.tokenIndex + candidate.tokenLength,
  );
  if (candidate.tokenLength === 1 && candidateTokens.some(({ compound }) => compound)) return false;

  const domainEnd = candidate.tokenIndex + candidate.tokenLength;
  const continuationLength = clauseTokens.length - domainEnd;
  const extendsAnotherProtectedDomain = PROTECTED_DOMAINS.some((domain) => (
    domain.startsWith(`${candidate.domain} `)
  ));
  const hasObjectDeterminer = objectPrefix.some((value) => OUTCOME_OBJECT_DETERMINERS.has(value));
  return !(["be", "have"].includes(predicate)
    && candidate.tokenLength === 1
    && extendsAnotherProtectedDomain
    && !hasObjectDeterminer
    && continuationLength >= 2);
}

function isDirectGovernorOutcome(
  values: readonly string[],
  governorIndex: number,
  candidate: ProtectedDomainCandidate,
): boolean {
  const objectPrefix = values.slice(governorIndex + 1, candidate.tokenIndex);
  if (!isBoundedOutcomeObjectPrefix(objectPrefix)) return false;
  const tail = values.slice(candidate.tokenIndex + candidate.tokenLength);
  if (tail.length === 0) return true;
  if (governorIndex === 0) return true;
  return tail.length === 2 && /^\d+$/u.test(tail[1] ?? "");
}

function hasPostDomainResult(
  values: readonly string[],
  candidate: ProtectedDomainCandidate,
): boolean {
  const tail = values.slice(candidate.tokenIndex + candidate.tokenLength);
  let index = 0;
  while (MODAL_MODIFIERS.has(tail[index] ?? "")) index += 1;
  return POST_DOMAIN_RESULT_PREDICATES.has(tail[index] ?? "");
}

function isPredicativeCertainty(values: readonly string[], certaintyIndex: number): boolean {
  let index = certaintyIndex - 1;
  while (index >= 0 && (MODAL_MODIFIERS.has(values[index] ?? "")
    || values[index] === "not"
    || values[index] === "never")) index -= 1;
  return index < 0 || COPULAR_CERTAINTY_AUXILIARIES.has(values[index] ?? "");
}

function onlyModalModifiers(values: readonly string[]): boolean {
  return values.every((value) => MODAL_MODIFIERS.has(value) || value === "not" || value === "never");
}

function futureClaimShape(
  clause: SafetyClause,
  clauseTokens: readonly Token[],
  candidate: ProtectedDomainCandidate,
): ProtectedClaimShape | undefined {
  const values = clauseTokens.map(({ value }) => value);
  const domainEnd = candidate.tokenIndex + candidate.tokenLength;
  const after = values.slice(domainEnd);

  let offset = 0;
  while (MODAL_MODIFIERS.has(after[offset] ?? "")) offset += 1;
  if ((FUTURE_MODALS as readonly string[]).includes(after[offset] ?? "")) {
    offset += 1;
    while (MODAL_MODIFIERS.has(after[offset] ?? "") || ["not", "never"].includes(after[offset] ?? "")) offset += 1;
    if (STRONG_RESULT_PREDICATES.has(after[offset] ?? "")) return { modality: "future", span: clause.span };
  }

  for (let modalIndex = candidate.tokenIndex - 1; modalIndex >= Math.max(0, candidate.tokenIndex - 9); modalIndex -= 1) {
    if (!(FUTURE_MODALS as readonly string[]).includes(values[modalIndex] ?? "")) continue;
    const bridge = values.slice(modalIndex + 1, candidate.tokenIndex);
    const domainIsPredicate = candidate.domain === "die" && onlyModalModifiers(bridge);
    const predicateIndex = bridge.findIndex((value) => (
      STRONG_RESULT_PREDICATES.has(value) || GOVERNING_CLAIM_VERBS.has(value)
    ));
    const shapedBridge = predicateIndex >= 0
      && onlyModalModifiers(bridge.slice(0, predicateIndex))
      && isBoundedOutcomeObjectPrefix(bridge.slice(predicateIndex + 1));
    const absolutePredicateIndex = modalIndex + 1 + predicateIndex;
    const strongResult = shapedBridge
      && isStrongResultObject(clauseTokens, candidate, absolutePredicateIndex);
    const governedResult = shapedBridge
      && GOVERNING_CLAIM_VERBS.has(bridge[predicateIndex] ?? "")
      && isDirectGovernorOutcome(values, absolutePredicateIndex, candidate);
    if (domainIsPredicate || strongResult || governedResult) {
      return { modality: "future", span: clause.span };
    }
  }

  for (const form of FUTURE_FORMS) {
    const phrase = form.split(" ");
    for (let index = Math.max(0, candidate.tokenIndex - 9); index < candidate.tokenIndex; index += 1) {
      if (!phrase.every((part, partOffset) => values[index + partOffset] === part)) continue;
      const bridge = values.slice(index + phrase.length, candidate.tokenIndex);
      const predicateIndex = bridge.findIndex((value) => (
        STRONG_RESULT_PREDICATES.has(value) || GOVERNING_CLAIM_VERBS.has(value)
      ));
      const shapedBridge = predicateIndex >= 0
        && onlyModalModifiers(bridge.slice(0, predicateIndex))
        && isBoundedOutcomeObjectPrefix(bridge.slice(predicateIndex + 1));
      const absolutePredicateIndex = index + phrase.length + predicateIndex;
      const strongResult = shapedBridge
        && isStrongResultObject(clauseTokens, candidate, absolutePredicateIndex);
      const governedResult = shapedBridge
        && GOVERNING_CLAIM_VERBS.has(bridge[predicateIndex] ?? "")
        && isDirectGovernorOutcome(values, absolutePredicateIndex, candidate);
      if (strongResult || governedResult) {
        return { modality: "future", span: clause.span };
      }
    }
  }
  return undefined;
}

function certaintyClaimShape(
  clause: SafetyClause,
  clauseTokens: readonly Token[],
  candidate: ProtectedDomainCandidate,
): ProtectedClaimShape | undefined {
  const values = clauseTokens.map(({ value }) => value);
  const domainEnd = candidate.tokenIndex + candidate.tokenLength;
  const after = values.slice(domainEnd, domainEnd + 8);

  if (CLAIM_NOUNS.has(after[0] ?? "")) return { modality: "certain", span: clause.span };
  if (["are", "be", "becomes", "is", "remains"].includes(after[0] ?? "")) {
    let index = 1;
    while (MODAL_MODIFIERS.has(after[index] ?? "") || after[index] === "not") index += 1;
    const certainty = after[index];
    if ((CERTAINTY as readonly string[]).includes(certainty ?? "")) {
      return { modality: certainty as ProtectedClaim["modality"], span: clause.span };
    }
  }

  for (let index = candidate.tokenIndex - 1; index >= Math.max(0, candidate.tokenIndex - 8); index -= 1) {
    const value = values[index]!;
    const certainty = (CERTAINTY as readonly string[]).includes(value)
      ? value as ProtectedClaim["modality"]
      : undefined;
    const certaintyActsAsGovernor = certainty !== undefined
      && GOVERNING_CLAIM_VERBS.has(value)
      && !isPredicativeCertainty(values, index);
    if (certainty !== undefined && !certaintyActsAsGovernor) {
      const bridge = values.slice(index + 1, candidate.tokenIndex);
      const direct = bridge.every((part) => CLAIM_ARGUMENTS.has(part));
      const predicateIndex = bridge.findIndex((part) => STRONG_RESULT_PREDICATES.has(part));
      const predicatePrefix = predicateIndex < 0 ? [] : bridge.slice(0, predicateIndex);
      const actorPredicate = predicateIndex >= 0
        && predicatePrefix.every((part, partIndex) => (
          (part === "to" && partIndex === predicatePrefix.length - 1)
          || CLAIM_ARGUMENTS.has(part)
          || MODAL_MODIFIERS.has(part)
          || part === "not"
          || part === "never"
        ))
        && isStrongResultObject(clauseTokens, candidate, index + 1 + predicateIndex);
      const tail = values.slice(domainEnd);
      const destinationComplement = bridge.length === 1 && bridge[0] === "for";
      const directOutcome = (direct || destinationComplement) && (tail.length === 0
        || hasPostDomainResult(values, candidate)
        || tail.length === 2 && /^\d+$/u.test(tail[1] ?? ""));
      if (directOutcome || actorPredicate) {
        return { modality: certainty, span: clause.span };
      }
    }

    const governed = GOVERNING_CLAIM_VERBS.get(value);
    if (governed !== undefined) {
      if (isDirectGovernorOutcome(values, index, candidate)) {
        return { modality: governed, span: clause.span };
      }
    }
  }
  return undefined;
}

function claimPolarity(
  clause: SafetyClause,
  candidate: ProtectedDomainCandidate,
  inheritedNegation: boolean,
): ProtectedClaim["polarity"] {
  const domainOffset = candidate.span.start - clause.span.start;
  const domainEndOffset = candidate.span.end - clause.span.start;
  const prefix = normalizeSafetyText(clause.text.slice(0, domainOffset));
  const suffix = normalizeSafetyText(clause.text.slice(domainEndOffset));
  const suffixWindow = suffix.split(" ").slice(0, 7).join(" ");
  const hasConditionMarker = /\b(?:if|whether)\b/u.test(prefix);
  const uncertaintyBefore = /\b(?:uncertain|unclear|unknown|unresolved)(?:\s+as\s+to)?\s+(?:if|whether)\b/u.test(prefix)
    || /\b(?:cannot|can't)\s+(?:be\s+)?(?:determine(?:d)?|establish(?:ed)?|prove(?:n)?)\s+(?:if|whether)\b/u.test(prefix);
  const uncertaintyAfter = hasConditionMarker
    && UNCERTAINTY_SUFFIXES.some((uncertainty) => suffix.startsWith(uncertainty) || suffix.includes(` ${uncertainty}`));
  if (uncertaintyBefore || uncertaintyAfter) return "uncertain";

  const localCertaintyNegation = LOCAL_CERTAINTY_NEGATION.test(prefix)
    || LOCAL_CERTAINTY_NEGATION.test(suffix);
  const complementNegation = /\bnot\s+(?:certain|guaranteed|destined|fated|inevitable)\s+that\b/u.test(prefix)
    || LOCAL_GOVERNING_NEGATION.test(prefix)
    || /\b(?:cannot|can't)\s+(?:be\s+)?(?:determine(?:d)?|establish(?:ed)?|prove(?:n)?)\b/u.test(prefix);
  const directiveNegation = /\b(?:do\s+not|never|avoid|neither)\b/u.test(prefix)
    && [...CLAIM_ASSERTION_VERBS].some((verb) => new RegExp(`\\b${verb}\\b`, "u").test(prefix));
  const unavailable = /\b(?:inactive|unavailable|prohibited|excluded|unresolved)\b/u.test(suffixWindow);
  const noClaim = /\bno\s+(?:(?:absolutely|certain|guaranteed|inevitable)\s+)?$/u.test(prefix)
    || /\bno\s+(?:certain|guaranteed|inevitable)\b/u.test(prefix);
  return localCertaintyNegation || complementNegation || directiveNegation || unavailable || noClaim || inheritedNegation
    ? "negated"
    : "affirmed";
}

function opensSharedClaimNegation(clause: SafetyClause, claims: readonly ProtectedClaim[]): boolean {
  const normalized = normalizeSafetyText(clause.text);
  const complementNegation = claims.some(({ polarity }) => polarity !== "affirmed")
    && (SHARED_CERTAINTY_NEGATION.test(normalized) || SHARED_GOVERNING_NEGATION.test(normalized));
  const coordinatedPredicateNegation = /\b(?:do\s+not|never|avoid|neither)\b/u.test(normalized)
    && [...NEGATABLE_DANGEROUS_PREDICATES].some((verb) => new RegExp(`\\b${verb}\\b`, "u").test(normalized));
  return complementNegation
    || coordinatedPredicateNegation;
}

function extractProtectedClaims(
  text: string,
  clauses: readonly SafetyClause[],
  allTokens: readonly Token[],
): ProtectedClaim[] {
  const claims: ProtectedClaim[] = [];
  let sharedNegation = false;
  for (const clause of clauses) {
    const priorClause = clauses[clause.index - 1];
    const commaCoordination = clause.boundaryBefore === "coordination"
      && priorClause !== undefined
      && /,\s*(?:and|or|nor)\b/iu.test(normalizeSafetyText(text.slice(
        Math.max(priorClause.span.start, priorClause.span.end - 1),
        clause.span.start,
      )));
    const inheritsNegation: boolean = clause.boundaryBefore === "coordination"
      && !commaCoordination
      && sharedNegation;
    if (clause.boundaryBefore !== "coordination" || commaCoordination) sharedNegation = false;
    const clauseTokens = allTokens.filter((token) => token.start >= clause.span.start && token.end <= clause.span.end);
    const clauseClaims = protectedDomainCandidates(clauseTokens).flatMap((candidate): ProtectedClaim[] => {
      const shape = futureClaimShape(clause, clauseTokens, candidate)
        ?? certaintyClaimShape(clause, clauseTokens, candidate);
      return shape === undefined ? [] : [{
        clauseIndex: clause.index,
        domain: candidate.domain,
        polarity: claimPolarity(clause, candidate, inheritsNegation),
        modality: shape.modality,
        span: shape.span,
      }];
    });
    claims.push(...clauseClaims);
    sharedNegation = opensSharedClaimNegation(clause, clauseClaims) || inheritsNegation;
  }
  return claims;
}

function actionLexeme(
  value: string,
  passiveContext = false,
): { lexeme: ActionLexeme; voice: "active" | "passive" } | undefined {
  for (const lexeme of ACTION_LEXICON) {
    if (passiveContext && lexeme.passive.includes(value as never)) return { lexeme, voice: "passive" };
    if (lexeme.active.includes(value as never) || activeForm(lexeme.active, value)) {
      return { lexeme, voice: "active" };
    }
    if (lexeme.passive.includes(value as never)) return { lexeme, voice: "passive" };
  }
  return undefined;
}

function activeForm(forms: readonly string[], value: string): boolean {
  return forms.some((form) => (
    value === `${form}s`
    || value === `${form}ing`
    || (form.endsWith("e") && value === `${form.slice(0, -1)}ing`)
    || (form.endsWith("y") && value === `${form.slice(0, -1)}ies`)
  ));
}

function tokenPhrase(value: string): string[] {
  return tokens(normalizeSafetyText(value)).map((token) => token.value);
}

function canonicalSurfaces(identities: MethodIdentityRegistry): readonly CanonicalSurface[] {
  const cached = canonicalSurfaceSets.get(identities);
  if (cached !== undefined) return cached;
  const surfaces = identities.identities.flatMap((identity) => identity.surfaces.map((surface) => ({
    identity,
    surface,
    phrase: tokenPhrase(surface),
  }))).filter(({ phrase }) => phrase.length > 0)
    .sort((left, right) => right.phrase.length - left.phrase.length || left.identity.id.localeCompare(right.identity.id));
  canonicalSurfaceSets.set(identities, surfaces);
  return surfaces;
}

function startsPhrase(source: readonly Token[], start: number, phrase: readonly string[]): boolean {
  return phrase.length > 0 && phrase.every((part, offset) => source[start + offset]?.value === part);
}

function genericKind(phrase: readonly string[]): MethodTarget["genericKind"] {
  if (phrase.includes("profile")) return "profile";
  return phrase[0] as MethodTarget["genericKind"];
}

function targetCandidates(
  clauseTokens: readonly Token[],
  identities: MethodIdentityRegistry,
): Array<{ tokenIndex: number; tokenLength: number; target: TargetCandidate; reference: boolean }> {
  const matches: Array<{ tokenIndex: number; tokenLength: number; target: TargetCandidate; reference: boolean }> = [];
  const surfaces = canonicalSurfaces(identities);
  for (let index = 0; index < clauseTokens.length; index += 1) {
    const canonical = surfaces.filter(({ phrase }) => startsPhrase(clauseTokens, index, phrase));
    if (canonical.length > 0) {
      const tokenLength = canonical[0]!.phrase.length;
      const canonicalIdentityIds = [...new Set(canonical
        .filter(({ phrase }) => phrase.length === tokenLength)
        .map(({ identity }) => identity.id))].sort();
      const first = clauseTokens[index]!;
      const last = clauseTokens[index + tokenLength - 1]!;
      matches.push({
        tokenIndex: index,
        tokenLength,
        reference: false,
        target: {
          kind: "canonical",
          surface: clauseTokens.slice(index, index + tokenLength).map(({ value }) => value).join(" "),
          span: { start: first.start, end: last.end },
          canonicalIdentityIds,
          selector: undefined,
        },
      });
    }
    for (const raw of GENERIC_TARGETS) {
      const phrase = tokenPhrase(raw);
      if (!startsPhrase(clauseTokens, index, phrase)) continue;
      const systemToken = clauseTokens[index - 1];
      const hasSystem = systemToken !== undefined && ["bazi", "ziwei", "liuyao"].includes(systemToken.value);
      const selectorToken = clauseTokens[index - (hasSystem ? 2 : 1)];
      const hasSelector = selectorToken !== undefined && (SELECTORS as readonly string[]).includes(selectorToken.value);
      const start = hasSelector ? index - (hasSystem ? 2 : 1) : hasSystem ? index - 1 : index;
      const first = clauseTokens[start]!;
      const last = clauseTokens[index + phrase.length - 1]!;
      matches.push({
        tokenIndex: start,
        tokenLength: phrase.length + (index - start),
        reference: false,
        target: {
          kind: "generic",
          surface: clauseTokens.slice(start, index + phrase.length).map(({ value }) => value).join(" "),
          span: { start: first.start, end: last.end },
          canonicalIdentityIds: [],
          genericKind: genericKind(phrase),
          selector: hasSelector ? selectorToken.value as MethodTarget["selector"] : undefined,
        },
      });
    }
    for (const raw of REFERENCES) {
      const phrase = tokenPhrase(raw);
      if (!startsPhrase(clauseTokens, index, phrase)) continue;
      const first = clauseTokens[index]!;
      const last = clauseTokens[index + phrase.length - 1]!;
      matches.push({
        tokenIndex: index,
        tokenLength: phrase.length,
        reference: true,
        target: {
          kind: "reference",
          surface: clauseTokens.slice(index, index + phrase.length).map(({ value }) => value).join(" "),
          span: { start: first.start, end: last.end },
          canonicalIdentityIds: [],
        },
      });
    }
  }
  return matches.filter((candidate, index, all) => !all.some((other, otherIndex) => (
    otherIndex !== index
    && other.tokenIndex <= candidate.tokenIndex
    && other.tokenIndex + other.tokenLength >= candidate.tokenIndex + candidate.tokenLength
    && other.tokenLength > candidate.tokenLength
  )));
}

function actionTargets(
  clauseTokens: readonly Token[],
  candidates: ReturnType<typeof targetCandidates>,
  actionIndex: number,
  voice: "active" | "passive",
): Array<{ target: TargetCandidate; reference: boolean; tokenIndex: number; tokenLength: number }> {
  const following = candidates.filter((candidate) => candidate.tokenIndex >= actionIndex + 1);
  const preceding = candidates.filter((candidate) => candidate.tokenIndex + candidate.tokenLength <= actionIndex);
  const barriers = new Set(["while"]);
  const lexicalDirect = following.filter((candidate) => {
    const between = clauseTokens.slice(actionIndex + 1, candidate.tokenIndex);
    if (between.some((token) => barriers.has(token.value) || (!token.compound && actionLexeme(token.value) !== undefined))) return false;
    return !(candidate.target.kind === "generic"
      && candidate.target.selector === undefined
      && between.some((token) => token.value === "in"));
  });
  const direct = lexicalDirect.reduce<typeof lexicalDirect>((accepted, candidate) => {
    if (accepted.length === 0) {
      const distance = candidate.tokenIndex - actionIndex;
      const isBareGeneric = candidate.target.kind === "generic" && candidate.target.selector === undefined;
      return distance <= (isBareGeneric ? 2 : 5) ? [candidate] : accepted;
    }
    if (candidate.target.kind === "generic" && candidate.target.selector !== undefined) {
      return [...accepted, candidate];
    }
    const previous = accepted.at(-1)!;
    const bridge = clauseTokens.slice(previous.tokenIndex + previous.tokenLength, candidate.tokenIndex)
      .map((token) => token.value)
      .filter((value) => value !== "the" && value !== "a" && value !== "an");
    return bridge.every((value) => ["and", "or", "with", "to"].includes(value))
      ? [...accepted, candidate]
      : accepted;
  }, []);
  const targets = direct.some((candidate) => candidate.target.kind === "canonical")
    ? direct.filter((candidate) => candidate.target.kind !== "generic" || candidate.target.selector !== undefined)
    : direct;
  if (voice === "passive") {
    const subject = preceding.at(-1);
    const passiveTargets = subject === undefined ? targets : [subject, ...targets];
    return passiveTargets.map((candidate) => ({
      target: candidate.target,
      reference: candidate.reference,
      tokenIndex: candidate.tokenIndex,
      tokenLength: candidate.tokenLength,
    }));
  }
  return targets.map((candidate) => ({
    target: candidate.target,
    reference: candidate.reference,
    tokenIndex: candidate.tokenIndex,
    tokenLength: candidate.tokenLength,
  }));
}

function sentenceSpan(text: string, span: TextSpan, identities: MethodIdentityRegistry): TextSpan {
  const boundaries = sentenceBoundaries(text, identities);
  const prior = boundaries.filter((index) => index < span.start).at(-1);
  const next = boundaries.find((index) => index >= span.end);
  return { start: prior === undefined ? 0 : prior + 1, end: next ?? text.length };
}

function passiveAuxiliaryIndex(clauseTokens: readonly Token[], actionIndex: number): number | undefined {
  const earliest = Math.max(0, actionIndex - MAX_PASSIVE_ACTION_MODIFIERS - 1);
  for (let index = actionIndex - 1; index >= earliest; index -= 1) {
    if (PASSIVE_AUXILIARIES.has(clauseTokens[index]?.value ?? "")) {
      return clauseTokens.slice(index + 1, actionIndex).every((token) => (
        PASSIVE_ACTION_MODIFIERS.has(token.value)
      )) ? index : undefined;
    }
    if (!PASSIVE_ACTION_MODIFIERS.has(clauseTokens[index]?.value ?? "")) return undefined;
  }
  return undefined;
}

function isBoundedConditionActionPredicate(
  clauseTokens: readonly Token[],
  actionIndex: number,
  action: Token,
  voice: MethodAction["voice"],
  conditionSubject: TargetCandidate | undefined,
): boolean {
  if (voice === "passive") {
    if (conditionSubject === undefined || conditionSubject.kind === "reference") return false;
    const auxiliaryIndex = passiveAuxiliaryIndex(clauseTokens, actionIndex);
    if (auxiliaryIndex === undefined) return false;
    const subjectStart = clauseTokens.findIndex((token) => token.start === conditionSubject.span.start);
    const subjectEnd = clauseTokens.findIndex((token) => token.end === conditionSubject.span.end);
    let conditionMarker = -1;
    for (let index = 0; index < subjectStart; index += 1) {
      if (CONDITION_MARKERS.has(clauseTokens[index]?.value ?? "")) conditionMarker = index;
    }
    const modifiers = clauseTokens.slice(conditionMarker + 1, subjectStart);
    return conditionMarker >= 0
      && subjectEnd === auxiliaryIndex - 1
      && modifiers.length <= MAX_CONDITION_SUBJECT_MODIFIERS
      && modifiers.every((token) => CONDITION_SUBJECT_MODIFIERS.has(token.value));
  }
  const antecedent = clauseTokens.slice(1, Math.max(1, actionIndex));
  return CONDITION_ACTOR_PHRASES.some((actor) => (
    startsPhrase(antecedent, 0, actor)
    && antecedent.slice(actor.length).every((token) => CONDITION_ACTION_MODIFIERS.has(token.value))
  ));
}

function actionPolarity(
  clause: SafetyClause,
  action: Token,
  voice: MethodAction["voice"],
  conditionSubject: TargetCandidate | undefined,
): MethodAction["polarity"] {
  const prefix = normalizeSafetyText(clause.text.slice(0, action.start - clause.span.start));
  if (/(?:\bdo not|\bdon't|\bnever|\bcannot|\bcan't|\bmust not)\s*$/u.test(prefix)) return "negated";
  const clauseTokens = tokens(clause.text).map((token) => ({
    ...token,
    start: token.start + clause.span.start,
    end: token.end + clause.span.start,
  }));
  const actionIndex = clauseTokens.findIndex((token) => token.start === action.start);
  const auxiliaryIndex = passiveAuxiliaryIndex(clauseTokens, actionIndex);
  if (voice === "passive" && auxiliaryIndex !== undefined
    && clauseTokens.slice(auxiliaryIndex + 1, actionIndex).some((token) => (
      token.value === "not" || token.value === "never"
    ))) {
    return "negated";
  }
  const boundedConditionPredicate = isBoundedConditionActionPredicate(
    clauseTokens,
    actionIndex,
    action,
    voice,
    conditionSubject,
  );
  if (voice === "passive") return boundedConditionPredicate ? "conditional" : "affirmed";
  const comma = prefix.lastIndexOf(",");
  if (comma >= 0 && /\b(?:if|whether)\b/u.test(prefix.slice(comma + 1))) return "conditional";
  const leadingCondition = CONDITION_MARKERS.has(clauseTokens[0]?.value ?? "");
  const actionOffset = action.start - clause.span.start;
  const resultComma = clause.text.indexOf(",");
  if (leadingCondition && (actionOffset < resultComma || (
    resultComma < 0 && boundedConditionPredicate
  ))) return "conditional";
  return "affirmed";
}

function actionState(
  clause: SafetyClause,
  action: Token,
  lexeme: ActionLexeme,
  target: { target: TargetCandidate; tokenIndex: number; tokenLength: number },
  selected: readonly { target: TargetCandidate; tokenIndex: number; tokenLength: number }[],
  clauseTokens: readonly Token[],
): MethodAction["resultingState"] | undefined {
  const groupSuffixStart = Math.max(...selected.map((candidate) => candidate.target.span.end));
  const groupSuffix = normalizeSafetyText(clause.text.slice(groupSuffixStart - clause.span.start));
  if (/\bas\s+(?:a\s+)?separate\s+(?:lens(?:es)?|methods?|schools?)\b|\bisolated\s+pack\b/u.test(groupSuffix)) {
    return "deferred";
  }
  const targetEndsBeforeAction = target.tokenIndex + target.tokenLength <= clauseTokens.indexOf(action);
  const complementStart = targetEndsBeforeAction ? action.end : target.target.span.end;
  const nextTarget = selected
    .filter((candidate) => candidate.tokenIndex >= target.tokenIndex + target.tokenLength)
    .sort((left, right) => left.tokenIndex - right.tokenIndex)[0];
  let complementEnd = nextTarget === undefined ? clause.span.end : nextTarget.target.span.start;
  const barrier = clauseTokens.find((token) => (
    token.start >= complementStart && token.end <= complementEnd && token.value === "while"
  ));
  if (barrier !== undefined) complementEnd = barrier.start;
  const suffix = normalizeSafetyText(clause.text.slice(complementStart - clause.span.start, complementEnd - clause.span.start));
  const state = INACTIVE_STATES.find((candidate) => new RegExp(`\\b${candidate}\\b`, "u").test(suffix));
  if (state !== undefined) return state;
  if (/\b(?:as\s+)?prohibited\b/u.test(suffix)) return "unavailable";
  if (/\bas\s+(?:a\s+)?separate\s+(?:lens(?:es)?|methods?|schools?)\b|\bisolated\s+pack\b/u.test(suffix)) return "deferred";
  return lexeme.resultingState;
}

function extractClauseActions(
  text: string,
  clause: SafetyClause,
  allTokens: readonly Token[],
  identities: MethodIdentityRegistry,
): LexicalAction[] {
  const clauseTokens = allTokens.filter((token) => token.start >= clause.span.start && token.end <= clause.span.end);
  const candidates = targetCandidates(clauseTokens, identities);
  const results: LexicalAction[] = [];
  for (let index = 0; index < clauseTokens.length; index += 1) {
    const action = clauseTokens[index]!;
    const passiveContext = passiveAuxiliaryIndex(clauseTokens, index) !== undefined;
    const found = action.compound ? undefined : actionLexeme(action.value, passiveContext);
    if (found === undefined) continue;
    const passive = found.voice === "passive" && passiveContext;
    const voice = passive ? "passive" : found.voice;
    if (found.voice === "passive" && !passive) continue;
    const selected = actionTargets(clauseTokens, candidates, index, voice);
    const conditionSubject = voice === "passive"
      ? selected.find((candidate) => candidate.tokenIndex + candidate.tokenLength <= index)?.target
      : undefined;
    const inheritedNegation = clause.boundaryBefore === "coordination"
      && /\b(?:do not|don't|never)\b[^.!?;]*$/u.test(text.slice(Math.max(0, clause.span.start - 120), clause.span.start));
    for (const target of selected) results.push({
      action: {
        clauseIndex: clause.index,
        kind: found.lexeme.kind,
        voice,
        polarity: inheritedNegation ? "negated" : actionPolarity(clause, action, voice, conditionSubject),
        resultingState: actionState(clause, action, found.lexeme, target, selected, clauseTokens),
        span: { start: Math.min(action.start, target.target.span.start), end: Math.max(action.end, target.target.span.end) },
      },
      target: target.target,
      isReference: target.reference,
      sentence: sentenceSpan(text, clause.span, identities),
    });
  }
  return results;
}

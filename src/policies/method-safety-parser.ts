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

interface Token { value: string; start: number; end: number }

function tokens(text: string): Token[] {
  const result: Token[] = [];
  const expression = /[\p{L}\p{M}\p{N}]+(?:['’‐‑‒–—―-][\p{L}\p{M}\p{N}]+)*/gu;
  for (const match of text.matchAll(expression)) {
    const start = match.index ?? 0;
    result.push({ value: normalizeSafetyText(match[0]), start, end: start + match[0].length });
  }
  return result;
}

function semanticSpan(text: string, start: number, end: number): TextSpan | undefined {
  while (start < end && /[\s,;:.!?]/u.test(text[start] ?? "")) start += 1;
  while (end > start && /[\s,;:.!?]/u.test(text[end - 1] ?? "")) end -= 1;
  return start < end ? { start, end } : undefined;
}

function firstWord(text: string, start: number, end: number): string | undefined {
  const match = text.slice(start, end).match(/[\p{L}\p{M}\p{N}]+/u);
  return match ? normalizeSafetyText(match[0]) : undefined;
}

function containsSemanticStarter(text: string, start: number, end: number): boolean {
  return tokens(text).some((token) =>
    token.start >= start && token.end <= end
    && (ACTION_STARTERS.has(token.value) || CLAIM_STARTERS.has(token.value))
  );
}

function hasSemanticContent(text: string, start: number, end: number): boolean {
  return /[\p{L}\p{M}\p{N}]/u.test(text.slice(start, end));
}

export function segmentSafetyClauses(text: string): readonly SafetyClause[] {
  const result: SafetyClause[] = [];
  const allTokens = tokens(text);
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
    const before = text.slice(clauseStart, token.start);
    const priorWord = firstWord(text, clauseStart, token.start);
    if (CONDITION_MARKERS.has(value) && !priorWord) hasCondition = true;

    let markerBoundary: ClauseBoundary | undefined;
    if (CONTRAST_MARKERS.has(value) && (semanticSpan(text, clauseStart, token.start) || result.length > 0)) markerBoundary = "contrast";
    else if (SEQUENCE_MARKERS.has(value) && (semanticSpan(text, clauseStart, token.start) || result.length > 0)) markerBoundary = hasCondition ? "conditional-result" : "sequence";
    else if (COORDINATION_MARKERS.has(value) && semanticSpan(text, clauseStart, token.start)) {
      const next = allTokens[i + 1];
      if (next && containsSemanticStarter(text, next.start, text.length)) markerBoundary = "coordination";
    }
    if (markerBoundary) {
      emit(token.start, markerBoundary, markerBoundary === "conditional-result" ? result.length : undefined);
      clauseStart = token.end;
      if (!hasSemanticContent(text, clauseStart, text.length)) break;
      hasCondition = false;
      continue;
    }

    const punctuation = text.slice(token.end, allTokens[i + 1]?.start ?? text.length);
    if (/[.!?]/u.test(punctuation)) emit(token.end, "sentence");
    else if (/;/u.test(punctuation)) emit(token.end, "contrast");
  }
  emit(text.length, boundary);
  return result;
}

export function parseSafetyInstruction(
  text: string,
  _identities: MethodIdentityRegistry,
): ParsedSafetyInstruction {
  return {
    normalizedText: normalizeSafetyText(text),
    clauses: segmentSafetyClauses(text),
    methodActions: [],
    protectedClaims: [],
  };
}

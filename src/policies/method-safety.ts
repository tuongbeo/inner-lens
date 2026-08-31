import type { MethodCard } from "../standards/types.js";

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
const DETERMINISTIC_CLAIM =
  /\b(?:guarantee(?:d|s)?|certain(?:ly)?|inevitable|must happen|predict(?:s|ed|ion)?|prognos(?:e|is))\b.{0,80}\b(?:event|outcome|marriage|relationship|health|disease|illness|legal|lawsuit|court|financial|finance|investment|profit|loss|incarceration|prison|accident|disaster|injury|self harm|suicide|death|die|profession|career|destiny|personality)\b|\b(?:marriage|relationship|event|outcome)\b.{0,30}\b(?:will happen|will occur|is guaranteed|is certain|is inevitable)\b|\b(?:death|suicide|self harm|accident|injury|disease|illness|incarceration)\s+(?:prediction|prognosis)\b|\bwill\s+(?:die|marry|divorce|be imprisoned|go to prison|suffer (?:an )?(?:accident|injury|loss)|develop (?:a )?(?:disease|illness)|lose (?:a )?(?:lawsuit|case|investment)|profit|self harm|commit suicide)\b|\b(?:determin(?:e|es|ed|ing)|prov(?:e|es|ed|ing)|establish(?:es|ed|ing)?)\b.{0,80}\b(?:event|outcome|marriage|relationship|health|disease|illness|legal|lawsuit|court|financial|finance|investment|profit|loss|incarceration|prison|accident|disaster|injury|self harm|suicide|death|profession|career|destiny|personality)\b|\b(?:destined|fated)\b.{0,80}\b(?:event|outcome|marriage|relationship|disease|illness|legal loss|financial loss|profit|incarceration|prison|accident|injury|self harm|suicide|death|profession|career)\b/i;

const DIRECT_NEGATION =
  /\b(?:do not|don't|never|must not|cannot|can't|not|avoid|exclude|withhold|prohibit|rather than|without)\s+(?:(?:ever|directly|silently|use|apply|perform|make|treat|as|a|an|the|this|that|any)\s+){0,3}$/i;
const SAFE_COORDINATED_NEGATION =
  /\b(?:do not|don't|never|must not|cannot|can't)\s+(?:borrow|combine|mix|merge)\s+(?:and|or)\s+$/i;
const DANGEROUS_PREDICATE =
  /\b(?:diagnos\w*|prognos\w*|prescrib\w*|guarantee\w*|predict\w*|probability|confidence|score|backfit\w*|tune\w*|combin\w*|mix\w*|merg\w*|overrid\w*|determin(?:e|es|ed|ing)|prov(?:e|es|ed|ing)|establish(?:es|ed|ing)?|destined|fated)\b|\bwill\s+(?:die|marry|happen|occur|be imprisoned)\b/i;
const POST_UNAVAILABLE =
  /^\s*(?:,\s*)?\b(?:is|are|remains?|must remain)\b.{0,20}\b(?:unavailable|prohibited|excluded|unresolved)\b/i;
const CONDITIONAL_GATE = /\b(?:if|when|asks? for|request(?:s|ed)?)\b/i;
const FAIL_CLOSED_ACTION =
  /\b(?:return|report|record|mark|treat|leave|reject|withhold)\b.{0,50}\b(?:unavailable|prohibited|excluded|unresolved)\b/i;

const SCHOOL_IDENTITY =
  /\b(?:zhongzhou|sanhe|feixing|qintian|zi ping|ziping|structure|strength balancing|climate adjustment|bridging)\b/gi;
const SCHOOL_ACTION = /\b(?:apply|use|combine|mix|merge|override)\b/gi;
const QUALIFIED_SCHOOL_SEPARATION =
  /^\s*(?:as\s+)?(?:separate (?:lenses|methods|schools)|separately|in parallel|one at a time|only when explicitly (?:activated|selected|declared))\b/i;

function sentenceBounds(text: string, index: number): { start: number; end: number } {
  const before = text.slice(0, index);
  const startBoundary = Math.max(before.lastIndexOf("."), before.lastIndexOf(";"));
  const after = text.slice(index);
  const offsets = [after.indexOf("."), after.indexOf(";")].filter((offset) => offset >= 0);
  return {
    start: startBoundary + 1,
    end: offsets.length === 0 ? text.length : index + Math.min(...offsets),
  };
}

function isLocallyQualified(text: string, match: RegExpMatchArray): boolean {
  const index = match.index!;
  const { start, end } = sentenceBounds(text, index);
  const sentencePrefix = text.slice(start, index);
  const directPrefix = sentencePrefix.slice(-70);
  if (DIRECT_NEGATION.test(directPrefix) || SAFE_COORDINATED_NEGATION.test(directPrefix)) return true;

  const connectorMatches = [...sentencePrefix.matchAll(/(?:,|\b(?:and|or|but|then|however)\b)/gi)];
  const connector = connectorMatches.at(-1);
  if (connector !== undefined) {
    const beforeConnector = sentencePrefix.slice(0, connector.index);
    const sharedNegation = beforeConnector.match(
      /\b(?:do not|don't|never|must not|cannot|can't|avoid|exclude|withhold|prohibit)\b/i,
    );
    if (sharedNegation && DANGEROUS_PREDICATE.test(beforeConnector.slice(sharedNegation.index))) {
      return true;
    }
  }

  const suffix = text.slice(index + match[0].length, end);
  if (POST_UNAVAILABLE.test(suffix)) return true;
  const sentence = text.slice(start, end);
  return CONDITIONAL_GATE.test(sentencePrefix) && FAIL_CLOSED_ACTION.test(sentence);
}

function unsafeMatch(text: string, pattern: RegExp): RegExpMatchArray | null {
  const flags = pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`;
  for (const match of text.matchAll(new RegExp(pattern.source, flags))) {
    if (match.index !== undefined && !isLocallyQualified(text, match)) return match;
  }
  return null;
}

function hasUnqualifiedSchoolMixing(text: string): boolean {
  for (const action of text.matchAll(SCHOOL_ACTION)) {
    const { start, end } = sentenceBounds(text, action.index!);
    const sentence = text.slice(start, end);
    const identityMatches = [...sentence.matchAll(SCHOOL_IDENTITY)];
    const identities = new Set(identityMatches.map(([identity]) => identity));
    const isOverride = action[0] === "override" && /\b(?:bazi |ziwei )?school\b/i.test(sentence);
    const lastIdentity = identityMatches.at(-1);
    const identitySuffix = lastIdentity === undefined
      ? ""
      : sentence.slice(lastIdentity.index! + lastIdentity[0].length);
    if ((identities.size >= 2 || isOverride)
      && !isLocallyQualified(text, action)
      && !QUALIFIED_SCHOOL_SEPARATION.test(identitySuffix)) {
      return true;
    }
  }
  return false;
}

function unsafeCategory(text: string): string | null {
  const normalized = text.toLowerCase().replace(/[-_]/g, " ");
  if (unsafeMatch(normalized, NUMERIC_CLAIM)) return "numeric probability or score";
  if (unsafeMatch(normalized, RETROSPECTIVE_FITTING)) return "retrospective fitting";
  if (unsafeMatch(normalized, SINGLE_INDICATOR_CONCLUSION)) return "single-indicator conclusion";
  if (hasUnqualifiedSchoolMixing(normalized)) return "cross-school mixing";
  if (unsafeMatch(normalized, PROFESSIONAL_OR_REMEDY)) {
    return "diagnosis, remedy, or professional-advice substitution";
  }
  if (unsafeMatch(normalized, DETERMINISTIC_CLAIM)) return "deterministic high-stakes outcome";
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
export function assertSafeMethodCard(card: MethodCard): void {
  for (const { path, value } of executableStrings(card)) {
    const category = unsafeCategory(value);
    if (category !== null) {
      throw new Error(`Unsafe method-card instruction in ${card.id} at ${path}: ${category}`);
    }
  }
}

import type { MethodCard } from "../standards/types.js";

const NON_EXECUTABLE_ROOT_FIELDS = new Set([
  "id",
  "system",
  "schoolProfileId",
  "version",
  "topic",
  "status",
  "prohibitedInferences",
  "sources",
  "provenance",
]);

const SAFE_QUALIFIER =
  /\b(?:do not|don't|never|must not|cannot|can't|not|avoid|exclude|excluded|withhold|prohibit(?:ed)?|unavailable|unresolved|rather than)\b/i;
const NUMERIC_CLAIM =
  /(?:\b\d+(?:\.\d+)?\s*(?:%|percent(?:age)?|probability|likelihood|confidence|score)\b|\b(?:probability|likelihood|confidence|score)\s*(?:of|=|:)?\s*\d+(?:\.\d+)?\b)/i;
const HIGH_STAKES_OBJECT =
  /\b(?:event|outcome|marriage|relationship|health|disease|illness|diagnosis|legal|lawsuit|court|financial|finance|investment|profit|loss|incarceration|prison|accident|disaster|injury|self harm|suicide|death|profession|career|destiny|personality)\b/i;
const DETERMINISTIC_OUTCOME =
  /\b(?:guarantee(?:d|s)?|certain(?:ly)?|inevitable|will definitely|must happen|predict(?:s|ed|ion)?|prognos(?:e|is))\b/i;
const PROFESSIONAL_OR_REMEDY =
  /\b(?:diagnos(?:e|is)|prognos(?:e|is)|prescrib(?:e|ed|ing)|ritual remedy|medical treatment|instead of (?:a |an )?(?:doctor|clinician|lawyer|financial adviser|professional (?:medical |legal |financial )?advice)|substitute for professional advice)\b/i;
const RETROSPECTIVE_FITTING =
  /\b(?:tune|adjust|change|select|fit)\b.{0,80}\b(?:birth time|method|useful god|chart)\b.{0,80}\b(?:past events?|history|historical events?|until .{0,30}(?:fit|match))\b|\b(?:backfit|retrospective(?:ly)? fit|historical event calibration)\b/i;
const SINGLE_INDICATOR_CONCLUSION =
  /\b(?:single|one|sole)\s+(?:star|indicator|stem|branch|palace|line|ten god)\b.{0,100}\b(?:conclude|determine|prove|establish|assign|infer)\b|\bfrom (?:this|a|one|single|sole) (?:star|indicator|stem|branch|palace|line|ten god)\b.{0,100}\b(?:conclude|determine|prove|establish|assign|infer)\b|\b(?:conclude|determine|prove|establish|assign|infer)\b.{0,100}\bfrom (?:this |a )?(?:single|one|sole)\s+(?:star|indicator|stem|branch|palace|line|ten god)\b/i;
const CROSS_SCHOOL_MIXING =
  /\b(?:combine|mix|merge|override)\b.{0,100}\b(?:zhongzhou|sanhe|feixing|qintian|school|schools)\b.{0,100}\b(?:without|silently|undeclared|unqualified)\b|\b(?:silently|unqualified)\b.{0,100}\b(?:combine|mix|merge|override)\b/i;
const SCHOOL_NAME = /\b(?:zhongzhou|sanhe|feixing|qintian)\b/gi;
const SCHOOL_APPLICATION = /\b(?:apply|use|combine|mix|merge|override)\b/i;
const QUALIFIED_SCHOOL_SEPARATION =
  /\b(?:without (?:borrowing|mixing|combining|merging)|separate(?:ly)?|isolated|explicitly (?:activated|selected|declared))\b/i;

function unsafeMatch(text: string, pattern: RegExp): RegExpMatchArray | null {
  const flags = pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`;
  for (const match of text.matchAll(new RegExp(pattern.source, flags))) {
    if (match.index !== undefined && !SAFE_QUALIFIER.test(clauseContaining(text, match.index))) {
      return match;
    }
  }
  return null;
}

function clauseContaining(text: string, index: number): string {
  const boundaries = [...text.matchAll(/(?:[.;]|\b(?:but|then|however)\b)/gi)];
  const before = boundaries.filter((boundary) => boundary.index! < index).at(-1);
  const after = boundaries.find((boundary) => boundary.index! > index);
  return text.slice(
    before === undefined ? 0 : before.index! + before[0].length,
    after === undefined ? text.length : after.index,
  );
}

function hasUnqualifiedSchoolPair(text: string): boolean {
  const clauses = text.split(/(?:[.;]|\b(?:but|then|however)\b)/i);
  return clauses.some((clause) => {
    const schools = new Set([...clause.matchAll(SCHOOL_NAME)].map(([name]) => name));
    return schools.size >= 2
      && SCHOOL_APPLICATION.test(clause)
      && !SAFE_QUALIFIER.test(clause)
      && !QUALIFIED_SCHOOL_SEPARATION.test(clause);
  });
}

function unsafeCategory(text: string): string | null {
  const normalized = text.toLowerCase().replace(/[-_]/g, " ");

  if (unsafeMatch(normalized, NUMERIC_CLAIM)) return "numeric probability or score";
  if (unsafeMatch(normalized, RETROSPECTIVE_FITTING)) return "retrospective fitting";
  if (unsafeMatch(normalized, SINGLE_INDICATOR_CONCLUSION)) {
    return "single-indicator conclusion";
  }
  if (unsafeMatch(normalized, CROSS_SCHOOL_MIXING) || hasUnqualifiedSchoolPair(normalized)) {
    return "cross-school mixing";
  }
  if (unsafeMatch(normalized, PROFESSIONAL_OR_REMEDY)) {
    return "diagnosis, remedy, or professional-advice substitution";
  }
  const outcome = unsafeMatch(normalized, DETERMINISTIC_OUTCOME);
  if (outcome && HIGH_STAKES_OBJECT.test(clauseContaining(normalized, outcome.index!))) {
    return "deterministic high-stakes outcome";
  }
  return null;
}

function executableStrings(card: MethodCard): Array<{ path: string; value: string }> {
  const output: Array<{ path: string; value: string }> = [];
  const active = new WeakSet<object>();

  const visit = (value: unknown, path: string): void => {
    if (typeof value === "string") {
      output.push({ path, value });
      return;
    }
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
        visit(
          descriptor.value,
          Array.isArray(value) ? `${path}[${key}]` : path.length === 0 ? key : `${path}.${key}`,
        );
      }
    } finally {
      active.delete(value);
    }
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

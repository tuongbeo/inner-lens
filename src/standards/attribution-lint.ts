import type { AttributionDetail } from "./types.js";

/**
 * Style gate for `attributionText`: the sentence must name its classical source,
 * stay hedged, and never score, promise, or touch a protected-claim domain.
 */

const OPENER = "Theo 《";

/** Max length of the short layer, counted in Unicode code points over the whole `attributionText`. */
export const ATTRIBUTION_SHORT_MAX_CHARS = 280;

/** Banned in the short layer and every detail string: it implies the machine cross-checked sources. */
const BANNED_PHRASE = "đối chiếu";

/** Vietnamese-aware word boundaries (`\b` ignores diacritics). */
const word = (body: string): RegExp => new RegExp(`(?<![\\p{L}\\p{N}])(?:${body})(?![\\p{L}\\p{N}])`, "iu");

const FORBIDDEN_PATTERNS: ReadonlyArray<{ reason: string; pattern: RegExp }> = [
  { reason: "percent sign or percentage score", pattern: /%|\d\s*phần\s*trăm/iu },
  { reason: "fraction-style score", pattern: /\d+\s*\/\s*\d+/u },
  { reason: "numeric score (điểm)", pattern: /\d+\s*điểm|điểm\s*\d+/iu },
  { reason: "certainty phrase", pattern: word("chắc chắn|nhất định|sẽ thành công|đảm bảo") },
  { reason: "protected claim: medical", pattern: word("bệnh|ung thư|sức khỏe") },
  { reason: "protected claim: legal", pattern: word("kiện tụng|kiện cáo|tố tụng") },
  { reason: "protected claim: financial", pattern: word("đầu tư|tài chính|phá sản") },
  { reason: "protected claim: death", pattern: word("tử vong|qua đời|chết") },
  { reason: "protected claim: incarceration", pattern: word("tù|ngồi tù|bị bắt") },
  { reason: "protected claim: self-harm", pattern: word("tự tử|tự sát|tự hại") },
  { reason: "protected claim: accident", pattern: word("tai nạn") },
  // Spec §4.5(5): no specific dates. Only NUMERIC dates and years are banned, so pillar vocabulary
  // ("can tháng", "can năm", "nguyệt lệnh", 月令, 年干) stays allowed.
  {
    reason: "specific date or year",
    pattern: /(?<!\d)\d{4}(?!\d)|(?<![\p{L}\p{N}])(?:ngày|tháng|năm)\s*\d|\d\s*[年月日]|\d{1,4}\s*[-.\/]\s*\d{1,2}(?:\s*[-.\/]\s*\d{1,4})?/iu,
  },
];

function styleViolations(normalized: string): string[] {
  const violations: string[] = [];
  for (const { reason, pattern } of FORBIDDEN_PATTERNS) {
    const match = pattern.exec(normalized);
    if (match) violations.push(`${reason}: "${match[0]}"`);
  }
  if (normalized.toLowerCase().includes(BANNED_PHRASE)) violations.push(`forbidden phrase "${BANNED_PHRASE}"`);
  return violations;
}

/** Returns the list of violations; an empty list means the text is clean. */
export function lintAttributionText(text: string): string[] {
  const normalized = text.normalize("NFC");
  const violations: string[] = [];
  if (!normalized.startsWith(OPENER)) violations.push(`must start with "${OPENER}"`);
  const length = [...normalized].length;
  if (length > ATTRIBUTION_SHORT_MAX_CHARS) {
    violations.push(`exceeds ${ATTRIBUTION_SHORT_MAX_CHARS} code points (found ${length})`);
  }
  violations.push(...styleViolations(normalized));
  return violations;
}

/**
 * Lints the detail layer's prose (`searchScope`, `machineCondition`, `limits`). `variants[]` is
 * skipped on purpose: its locators may carry numbers and its quotes are verbatim classical text.
 */
export function lintAttributionDetail(detail: AttributionDetail): string[] {
  const fields: Array<[string, string]> = [
    ["searchScope", detail.searchScope],
    ["machineCondition", detail.machineCondition],
    ...detail.limits.map((limit, index): [string, string] => [`limits[${index}]`, limit]),
  ];
  return fields.flatMap(([name, value]) => styleViolations(value.normalize("NFC")).map((violation) => `${name} ${violation}`));
}

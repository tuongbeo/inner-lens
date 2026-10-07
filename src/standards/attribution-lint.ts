/**
 * Style gate for `attributionText`: the sentence must name its classical source,
 * stay hedged, and never score, promise, or touch a protected-claim domain.
 */

const OPENER = "Theo 《";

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

/** Returns the list of violations; an empty list means the text is clean. */
export function lintAttributionText(text: string): string[] {
  const normalized = text.normalize("NFC");
  const violations: string[] = [];
  if (!normalized.startsWith(OPENER)) violations.push(`must start with "${OPENER}"`);
  for (const { reason, pattern } of FORBIDDEN_PATTERNS) {
    const match = pattern.exec(normalized);
    if (match) violations.push(`${reason}: "${match[0]}"`);
  }
  return violations;
}

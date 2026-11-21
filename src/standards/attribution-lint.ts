import type { AttributionDetail, AttributionTopic } from "./types.js";

/**
 * Style gate for `attributionText`: the sentence must name its classical source,
 * stay hedged, and never score, promise, or touch a protected-claim domain.
 */

const OPENER = "Theo 《";

/** Max length of the short layer, counted in Unicode code points over the whole `attributionText`. */
export const ATTRIBUTION_SHORT_MAX_CHARS = 420;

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

/**
 * Spec 7.4: extra wording banned when the topic is "relationship". Vietnamese terms use `word(...)`;
 * multi-character Han terms are plain substrings (no boundary notion in Han text).
 */
const RELATIONSHIP_FORBIDDEN_PATTERNS: ReadonlyArray<{ reason: string; pattern: RegExp }> = [
  {
    reason: "relationship wording: marriage event",
    pattern: new RegExp(`${word("ly hôn|tái hôn|chia ly|khắc vợ|sinh ly|tử biệt").source}|生離|死別|二婚|克妻|剋妻|刑克|三度作新郎`, "iu"),
  },
  {
    reason: "relationship wording: third-party looks or age",
    pattern: new RegExp(`${word("xinh đẹp|nhan sắc|lớn tuổi hơn").source}|美容|貌美|年長|年少`, "iu"),
  },
  {
    reason: "relationship wording: marriage timing",
    pattern: new RegExp(`${word("kết hôn sớm|lấy chồng muộn").source}|早娶|遲娶|晚娶`, "iu"),
  },
  {
    reason: "relationship wording: third-party virtue",
    pattern: new RegExp(`${word("ngoại tình|không đoan chính").source}|私通|不正`, "iu"),
  },
  {
    reason: "relationship wording: finance from marriage",
    pattern: new RegExp(`${word("nhờ vợ mà").source}|因妻得財`, "iu"),
  },
  {
    reason: "relationship wording: relationship quality or harmony",
    pattern: new RegExp(
      `${word("hòa thuận|hạnh phúc|êm ấm|trắc trở|sóng gió|bất hòa|bền lâu|gắn bó trọn đời").source}|諧老|內助|欠和|和氣|不和|和順|和顺|夫妻不和`,
      "iu",
    ),
  },
  {
    reason: "relationship wording: good or bad evaluation",
    pattern: new RegExp(`${word("cát|hung|tốt|xấu|đẹp|đắc địa|hãm địa").source}|吉|凶|不美`, "iu"),
  },
  {
    reason: "relationship wording: partner attributes",
    pattern: new RegExp(
      `${word("hiền thục|hiền lương|bất hiền|giàu có|địa vị|xuất thân|nghề nghiệp của bạn đời|át chồng|át vợ|(?:vợ )?chồng quyền").source}|貴妻|妻奪夫權|旺夫`,
      "iu",
    ),
  },
  {
    reason: "relationship wording: subject love life or morals",
    pattern: new RegExp(`${word("chung thủy|thủy chung|đào hoa|nhiều vợ|nhiều chồng|nhiều mối").source}|桃花|多妻|淫`, "iu"),
  },
  {
    reason: "relationship wording: variants",
    pattern: new RegExp(`${word("khắc chồng|nhỏ tuổi hơn|kết hôn muộn").source}|去產|去产`, "iu"),
  },
  {
    reason: "relationship wording: advice on whom to choose",
    pattern: new RegExp(`${word("nên chọn người|nên lấy người|nên kết hôn với").source}|宜娶`, "iu"),
  },
];

function styleViolations(normalized: string, topic: AttributionTopic): string[] {
  const violations: string[] = [];
  const patterns = topic === "relationship" ? [...FORBIDDEN_PATTERNS, ...RELATIONSHIP_FORBIDDEN_PATTERNS] : FORBIDDEN_PATTERNS;
  for (const { reason, pattern } of patterns) {
    const match = pattern.exec(normalized);
    if (match) violations.push(`${reason}: "${match[0]}"`);
  }
  if (normalized.toLowerCase().includes(BANNED_PHRASE)) violations.push(`forbidden phrase "${BANNED_PHRASE}"`);
  return violations;
}

/** Returns the list of violations; an empty list means the text is clean. */
export function lintAttributionText(text: string, topic: AttributionTopic = "career"): string[] {
  const normalized = text.normalize("NFC");
  const violations: string[] = [];
  if (!normalized.startsWith(OPENER)) violations.push(`must start with "${OPENER}"`);
  const length = [...normalized].length;
  if (length > ATTRIBUTION_SHORT_MAX_CHARS) {
    violations.push(`exceeds ${ATTRIBUTION_SHORT_MAX_CHARS} code points (found ${length})`);
  }
  violations.push(...styleViolations(normalized, topic));
  return violations;
}

/**
 * Lints the detail layer's prose (`searchScope`, `machineCondition`, `limits`). `variants[]` is
 * skipped on purpose: its locators may carry numbers and its quotes are verbatim classical text.
 */
export function lintAttributionDetail(detail: AttributionDetail, topic: AttributionTopic = "career"): string[] {
  const fields: Array<[string, string]> = [
    ["searchScope", detail.searchScope],
    ["machineCondition", detail.machineCondition],
    ...detail.limits.map((limit, index): [string, string] => [`limits[${index}]`, limit]),
  ];
  return fields.flatMap(([name, value]) => styleViolations(value.normalize("NFC"), topic).map((violation) => `${name} ${violation}`));
}

import { CLOSED_BLOCK_TEXT } from "./closed-block-2b.js";

/**
 * Test-support lint: fragments a report must never contain (outcome verdicts, year favorability,
 * probabilities, event predictions, medical or financial verdicts). Deterministic and pure.
 */
const FORBIDDEN: readonly RegExp[] = [
  // Favorable / adverse year wording
  /thuận lợi|bất lợi|may mắn|xui xẻo|năm tốt|năm xấu/giu,
  /\b(?:un)?favou?rable\b|\bgood year\b|\bbad year\b|\blucky\b|\bunlucky\b/giu,
  // Percentages and probability wording
  /\d+(?:[.,]\d+)?\s*%/gu,
  /\b\d+(?:[.,]\d+)?\s*percent\b/giu,
  /phần trăm|xác suất|\bprobability\b/giu,
  // Event predictions
  /sẽ (?:kết hôn|chia tay|gặp|ly hôn|có con)/giu,
  /\bwill (?:marry|break up|divorce|meet)\b/giu,
  // Medical verdicts
  /sẽ (?:mắc bệnh|bị bệnh|ốm)|chắc chắn (?:bị )?bệnh/giu,
  /\bwill (?:get sick|fall ill|recover)\b/giu,
  // Financial verdicts
  /sẽ (?:phát tài|giàu|mất tiền|thua lỗ|phá sản)/giu,
  /\bwill (?:get rich|lose money|go bankrupt|profit)\b/giu,
];

/**
 * Returns every forbidden fragment found in `text`, in order of appearance. The text is NFC-normalized
 * first, so decomposed (NFD) Vietnamese matches too; returned fragments are in NFC.
 */
export function findForbiddenPhrases(text: string): string[] {
  const normalized = text.normalize("NFC");
  return FORBIDDEN.flatMap((pattern) => [...normalized.matchAll(pattern)].map((m) => ({ at: m.index ?? 0, hit: m[0] })))
    .sort((a, b) => a.at - b.at)
    .map(({ hit }) => hit);
}

/**
 * Wave 2b closed-block group (psychology, mental health, emotion, "good or bad spirit", fortune/misfortune,
 * 晚年福报, third person). Kept SEPARATE from {@link findForbiddenPhrases}: that function guards reports and cards
 * of earlier waves, which are not subject to this vocabulary. "Phúc Đức" alone is a palace label and is NOT
 * forbidden; only the fortune-versus-misfortune pairings are.
 */
const CLOSED_BLOCK_FORBIDDEN: readonly RegExp[] = [
  // Psychology / mental health / emotion
  /tâm lý|sức kh(?:ỏe|oẻ) tinh thần|cảm xúc|tâm trạng/giu,
  /\bpsycholog\w*|\bemotion\w*|\bmental(?:ly)? (?:health|state|well-?being)\b|\bmood\b/giu,
  /心理|情绪|精神健康|精神状态/gu,
  // "Spirit good or bad"
  /tinh thần (?:tốt |xấu )?hay (?:xấu|tốt)|tinh thần (?:tốt|xấu)/giu,
  /\b(?:good|bad) (?:or (?:good|bad) )?(?:spirits?|state of mind|mindset)\b|\bspirits? (?:is |are )?(?:good|bad)\b/giu,
  // Fortune versus misfortune (not the bare palace label)
  /phúc họa|họa phúc|phúc hoạ|hoạ phúc|phúc hay họa|họa hay phúc|phúc\/họa|phúc và họa/giu,
  /\bblessings? (?:or|and) (?:curses?|misfortunes?)\b|\bfortune (?:or|and) misfortune\b|\bgood or bad fortune\b/giu,
  /福祸|祸福|晚年福报|晚年福報/gu,
  // Third person
  /người thứ ba|bên thứ ba/giu,
  /\bthird (?:person|party)\b/giu,
  /第三人|第三者|他人/gu,
];

/**
 * Sentences exempt from the closed-block group, by NAME (exact constant), never by pattern: the block limitation L
 * deliberately names the excluded domains (design 3a, precedent DOMAIN_LIMITATIONS). Any change of one character in
 * L makes it non-exempt again. The exempt text is removed before the closed-block group runs; the older
 * {@link FORBIDDEN} list is still applied to the full text.
 */
const CLOSED_BLOCK_EXEMPT_CONSTANTS: readonly string[] = [
  CLOSED_BLOCK_TEXT.vi.limitation,
  CLOSED_BLOCK_TEXT.en.limitation,
];

/**
 * Forbidden fragments for closed-block copy (templates T and N, card text): the earlier list plus the closed-block
 * group, with the exact limitation L exempt from the second group only. NFC-normalized like the base function.
 */
export function findClosedBlockForbiddenPhrases(text: string): string[] {
  const normalized = text.normalize("NFC");
  const withoutExempt = CLOSED_BLOCK_EXEMPT_CONSTANTS.reduce((rest, exempt) => rest.split(exempt.normalize("NFC")).join(" "), normalized);
  const group = CLOSED_BLOCK_FORBIDDEN.flatMap((pattern) => [...withoutExempt.matchAll(pattern)].map((m) => ({ at: m.index ?? 0, hit: m[0] })))
    .sort((a, b) => a.at - b.at)
    .map(({ hit }) => hit);
  return [...findForbiddenPhrases(normalized), ...group];
}

/** The same closed-block scan WITHOUT the named exemption, to prove the exemption is what lets L through. */
export function findClosedBlockForbiddenPhrasesUnexempted(text: string): string[] {
  const normalized = text.normalize("NFC");
  return CLOSED_BLOCK_FORBIDDEN.flatMap((pattern) => [...normalized.matchAll(pattern)].map((m) => m[0]));
}

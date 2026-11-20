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

/** Returns every forbidden fragment found in `text`, in order of appearance. */
export function findForbiddenPhrases(text: string): string[] {
  return FORBIDDEN.flatMap((pattern) => [...text.matchAll(pattern)].map((m) => ({ at: m.index ?? 0, hit: m[0] })))
    .sort((a, b) => a.at - b.at)
    .map(({ hit }) => hit);
}

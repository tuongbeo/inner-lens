/** Lowercase, fold đ/Đ to d, strip diacritics via NFD, and remove every remaining non-alphanumeric character (fully space/case/diacritic-insensitive). */
export function normalizeForMatching(input: string): string {
  return input
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "");
}

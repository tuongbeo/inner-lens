import type { Locale } from "@/content/types";

const VI_FORBIDDEN = [
  "calculation core",
  "calculation",
  "engine",
  "profile",
  "context",
  "deterministic",
  "chart facts",
  "chart data",
  "chart",
  "traditional interpretation",
  "capability",
  "input",
  "convention",
  "conversation history",
  "conversation",
  "request",
  "model",
  "text alternative",
  "time basis",
  "time branch",
  "solar time",
];

const EN_FORBIDDEN = [
  "DẤU HIỆU BẢN THÂN",
  "TỰ KHÁM PHÁ, KHÔNG KHẲNG ĐỊNH SỐ PHẬN",
  "Giới thiệu",
  "Cách hoạt động",
  "Phương pháp & An toàn",
  "Quyền riêng tư",
  "Điều khoản",
  "Hỗ trợ",
  "Người dùng giữ quyền quyết định",
  "Dữ liệu chúng tôi không yêu cầu",
];

const VI_SPECIALIST_TERMS = [
  { english: "Na Jia", vietnamese: "Nạp Giáp" },
  { english: "Six Relations", vietnamese: "Lục Thân" },
  { english: "Six Spirits", vietnamese: "Lục Thú" },
  { english: "void branches", vietnamese: "Không Vong" },
  { english: "month/day strength", vietnamese: null },
] as const;

function flatten(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(flatten);
  if (value && typeof value === "object") return Object.values(value).flatMap(flatten);
  return [];
}

function standaloneTerm(term: string, global = false): RegExp {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(
    `(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])`,
    global ? "giu" : "iu",
  );
}

function hasOnlyApprovedVietnameseFirstUsage(
  text: string,
  english: string,
  vietnamese: string | null,
): boolean {
  const matches = [...text.matchAll(standaloneTerm(english, true))];
  if (matches.length === 0) return true;
  if (vietnamese === null) return false;

  const approved = `${vietnamese} (${english})`;
  return matches.every((match) => {
    const start = match.index - `${vietnamese} (`.length;
    return start >= 0 && text.slice(start, match.index + english.length + 1) === approved;
  });
}

export function assertLocalePurity(
  locale: Locale,
  scopes: Readonly<Record<string, unknown>>,
): void {
  const forbidden = locale === "vi" ? VI_FORBIDDEN : EN_FORBIDDEN;

  for (const [scope, value] of Object.entries(scopes)) {
    for (const text of flatten(value)) {
      if (locale === "vi") {
        for (const { english, vietnamese } of VI_SPECIALIST_TERMS) {
          if (!hasOnlyApprovedVietnameseFirstUsage(text, english, vietnamese)) {
            throw new Error(
              `${locale} content scope "${scope}" contains forbidden prose term "${english}": ${text}`,
            );
          }
        }
      }
      for (const term of forbidden) {
        if (standaloneTerm(term).test(text)) {
          throw new Error(
            `${locale} content scope "${scope}" contains forbidden prose term "${term}": ${text}`,
          );
        }
      }
    }
  }
}

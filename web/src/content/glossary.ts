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

function flatten(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(flatten);
  if (value && typeof value === "object") return Object.values(value).flatMap(flatten);
  return [];
}

function standaloneTerm(term: string): RegExp {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])`, "iu");
}

export function assertLocalePurity(
  locale: Locale,
  scopes: Readonly<Record<string, unknown>>,
): void {
  const forbidden = locale === "vi" ? VI_FORBIDDEN : EN_FORBIDDEN;

  for (const [scope, value] of Object.entries(scopes)) {
    for (const text of flatten(value)) {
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

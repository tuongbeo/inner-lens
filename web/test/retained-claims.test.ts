import { describe, expect, it } from "vitest";

import { getPageContent } from "@/content";
import { EN_CONTENT } from "@/content/en";
import { VI_CONTENT } from "@/content/vi";
import type { Locale, PageContent, PageKey } from "@/content/types";

const REQUIRED_CLAIMS: Readonly<
  Record<
    Exclude<PageKey, "home">,
    Readonly<Record<Locale, readonly string[]>>
  >
> = {
  about: {
    vi: ["Không có “fate score”"],
    en: ["No “fate score”"],
  },
  bazi: {
    vi: [
      "civil",
      "local-mean-solar",
      "apparent-solar",
      "Không chấm điểm mức độ tương hợp",
    ],
    en: [
      "civil",
      "local-mean-solar",
      "apparent-solar",
      "does not create a compatibility or fate score",
    ],
  },
  ziwei: {
    vi: ["12 cung", "Theo cách đọc truyền thống"],
    en: ["complete twelve-palace chart"],
  },
  liuyao: {
    vi: [
      "luôn trả về Nạp Giáp (Na Jia) và Lục Thân (Six Relations)",
      "Lục Thú (Six Spirits) chỉ được trả về khi có thời điểm gieo quẻ",
      "độ vượng suy theo tháng/ngày",
      "Không Vong (void branches)",
      "phạm vi chưa hỗ trợ",
    ],
    en: [
      "always returns Na Jia and Six Relations",
      "Six Spirits only when casting time is available",
      "month/day strength",
      "void branches",
    ],
  },
  "how-it-works": {
    vi: ["Người dùng giữ quyền quyết định", "MCP"],
    en: ["You keep the decision", "MCP"],
  },
  methodology: {
    vi: [
      "apparent-solar",
      "chẩn đoán y tế",
      "luôn trả về Nạp Giáp (Na Jia) và Lục Thân (Six Relations)",
      "Lục Thú (Six Spirits) khi có thời điểm gieo quẻ",
    ],
    en: [
      "apparent-solar",
      "medical diagnosis",
      "always returns Na Jia and Six Relations",
      "Six Spirits when casting time is available",
    ],
  },
  privacy: {
    vi: ["thông tin thẻ thanh toán", "mẫu sinh trắc học", "không lưu"],
    en: ["payment-card details", "biometric template", "does not store"],
  },
  terms: {
    vi: ["OpenAI", "ChatGPT", "độc lập"],
    en: ["OpenAI", "ChatGPT", "independent"],
  },
  support: {
    vi: ["inner.lens.io.vn/health", "Không gửi qua email nếu không cần"],
    en: ["inner.lens.io.vn/health", "Do not email unless necessary"],
  },
};

function flattenStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(flattenStrings);
  if (value && typeof value === "object") {
    return Object.values(value).flatMap(flattenStrings);
  }
  return [];
}

function assertClaims(
  locale: Locale,
  pageKey: Exclude<PageKey, "home">,
  content: PageContent,
): void {
  const text = flattenStrings(content).join("\n").toLocaleLowerCase(locale);

  for (const claim of REQUIRED_CLAIMS[pageKey][locale]) {
    expect(text, `${locale}/${pageKey} is missing retained claim: ${claim}`).toContain(
      claim.toLocaleLowerCase(locale),
    );
  }
}

describe("retained public-site claims", () => {
  it("selects a complete page from one locale registry without merging prose", () => {
    expect(getPageContent("vi", "privacy")).toBe(VI_CONTENT.privacy);
    expect(getPageContent("en", "privacy")).toBe(EN_CONTENT.privacy);
  });

  it.each(Object.keys(REQUIRED_CLAIMS) as Array<Exclude<PageKey, "home">>)(
    "preserves the Vietnamese and English claims for %s",
    (pageKey) => {
      assertClaims("vi", pageKey, VI_CONTENT[pageKey]);
      assertClaims("en", pageKey, EN_CONTENT[pageKey]);
    },
  );
});

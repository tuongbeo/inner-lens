import { describe, expect, it } from "vitest";

import { EN_CONTENT } from "@/content/en";
import { EN_SITE_COPY } from "@/content/en/site";
import { assertLocalePurity } from "@/content/glossary";
import { VI_CONTENT } from "@/content/vi";
import { VI_SITE_COPY } from "@/content/vi/site";

const VI_FORBIDDEN_CASES = [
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
] as const;

const EN_FORBIDDEN_CASES = [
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
] as const;

const ALLOWED_IDENTIFIERS = [
  "Inner Lens",
  "ChatGPT",
  "MCP",
  "IANA",
  "Bát Tự",
  "Tử Vi",
  "Lục Hào",
  "civil",
  "local-mean-solar",
  "apparent-solar",
  "Na Jia",
  "Equation of Time",
];

function thrownMessage(run: () => void): string {
  try {
    run();
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  return "";
}

describe("locale purity", () => {
  it("accepts independently authored Vietnamese prose", () => {
    expect(() =>
      assertLocalePurity("vi", { site: VI_SITE_COPY, ...VI_CONTENT }),
    ).not.toThrow();
  });

  it("accepts independently authored English prose", () => {
    expect(() =>
      assertLocalePurity("en", { site: EN_SITE_COPY, ...EN_CONTENT }),
    ).not.toThrow();
  });

  it.each(VI_FORBIDDEN_CASES)(
    "reports scope and exact term for Vietnamese prose leakage: %s",
    (term) => {
      const message = thrownMessage(() =>
        assertLocalePurity("vi", { home: { intro: `Nội dung ${term} bị trộn.` } }),
      );

      expect(message).toContain('scope "home"');
      expect(message).toContain(`term "${term}"`);
    },
  );

  it.each(EN_FORBIDDEN_CASES)(
    "reports scope and exact term for English prose leakage: %s",
    (term) => {
      const message = thrownMessage(() =>
        assertLocalePurity("en", { home: { intro: `English copy with ${term} mixed in.` } }),
      );

      expect(message).toContain('scope "home"');
      expect(message).toContain(`term "${term}"`);
    },
  );

  it("preserves exact protocol, code, and proper-name identifiers", () => {
    expect(() => assertLocalePurity("vi", { home: ALLOWED_IDENTIFIERS })).not.toThrow();
    expect(() => assertLocalePurity("en", { home: ALLOWED_IDENTIFIERS })).not.toThrow();
  });

  it("does not reject a forbidden phrase embedded inside a larger Unicode word", () => {
    expect(() =>
      assertLocalePurity("en", { home: { cta: "The internal token is Hỗ trợn." } }),
    ).not.toThrow();
  });
});

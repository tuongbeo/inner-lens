import { describe, expect, it } from "vitest";

import { EN_HOME_CONTENT } from "@/content/en/home";
import { EN_SITE_COPY } from "@/content/en/site";
import { assertLocalePurity } from "@/content/glossary";
import { VI_HOME_CONTENT } from "@/content/vi/home";
import { VI_SITE_COPY } from "@/content/vi/site";

describe("locale purity", () => {
  it("accepts independently authored Vietnamese prose", () => {
    expect(() =>
      assertLocalePurity("vi", { site: VI_SITE_COPY, home: VI_HOME_CONTENT }),
    ).not.toThrow();
  });

  it("accepts independently authored English prose", () => {
    expect(() =>
      assertLocalePurity("en", { site: EN_SITE_COPY, home: EN_HOME_CONTENT }),
    ).not.toThrow();
  });

  it("reports the keyed scope and offending English term in Vietnamese content", () => {
    expect(() =>
      assertLocalePurity("vi", { home: { intro: "Một profile được lưu." } }),
    ).toThrowError(/scope "home".*term "profile"/iu);
  });

  it("covers mixed terms from the complete approved Vietnamese glossary", () => {
    expect(() =>
      assertLocalePurity("vi", { home: { intro: "Xác nhận input trước." } }),
    ).toThrowError(/scope "home".*term "input"/iu);
  });

  it("reports a Vietnamese phrase ending in a diacritic with Unicode-aware boundaries", () => {
    expect(() =>
      assertLocalePurity("en", { home: { cta: "Contact Hỗ trợ today." } }),
    ).toThrowError(/scope "home".*term "Hỗ trợ"/iu);
  });

  it("does not reject a forbidden phrase embedded inside a larger Unicode word", () => {
    expect(() =>
      assertLocalePurity("en", { home: { cta: "The internal token is Hỗ trợn." } }),
    ).not.toThrow();
  });

  it("rejects the approved Vietnamese eyebrow on an English page", () => {
    expect(() =>
      assertLocalePurity("en", {
        home: { eyebrow: "TỰ KHÁM PHÁ, KHÔNG KHẲNG ĐỊNH SỐ PHẬN" },
      }),
    ).toThrowError(/scope "home".*term "TỰ KHÁM PHÁ, KHÔNG KHẲNG ĐỊNH SỐ PHẬN"/iu);
  });
});

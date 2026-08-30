import { describe, expect, it } from "vitest";

import { publicSiteResponse } from "../src/site/public-site.js";

const ALL_ROUTES = [
  "/",
  "/about",
  "/bazi",
  "/ziwei",
  "/liuyao",
  "/how-it-works",
  "/methodology",
  "/privacy",
  "/privacy/",
  "/terms",
  "/support",
  "/en",
  "/en/about",
  "/en/bazi",
  "/en/ziwei",
  "/en/liuyao",
  "/en/how-it-works",
  "/en/methodology",
  "/en/privacy",
  "/en/terms",
  "/en/support",
];

describe("public website", () => {
  it.each(ALL_ROUTES)("serves %s", async (path) => {
    const response = publicSiteResponse(path);
    expect(response?.status).toBe(200);
    expect(response?.headers.get("content-type")).toContain("text/html");
    expect(response?.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(await response?.text()).toContain("Inner Lens");
  });

  it("does not claim unknown paths", () => {
    expect(publicSiteResponse("/not-a-page")).toBeUndefined();
  });

  it("publishes stable policy and support links from the home page", async () => {
    const html = await publicSiteResponse("/")?.text();
    expect(html).toContain('href="/privacy"');
    expect(html).toContain('href="/terms"');
    expect(html).toContain('href="/support"');
  });

  it("publishes stable policy and support links from the English home page", async () => {
    const html = await publicSiteResponse("/en")?.text();
    expect(html).toContain('href="/en/privacy"');
    expect(html).toContain('href="/en/terms"');
    expect(html).toContain('href="/en/support"');
  });

  it("cross-links each page to its other-language counterpart", async () => {
    const vi = await publicSiteResponse("/privacy")?.text();
    expect(vi).toContain('href="/en/privacy"');
    const en = await publicSiteResponse("/en/privacy")?.text();
    expect(en).toContain('href="/privacy"');
  });

  it("declares hreflang alternates for each page", async () => {
    const html = await publicSiteResponse("/terms")?.text();
    expect(html).toContain('hreflang="vi" href="https://inner.lens.io.vn/terms"');
    expect(html).toContain('hreflang="en" href="https://inner.lens.io.vn/en/terms"');
  });

  it("discloses that Inner Lens is not created or endorsed by OpenAI/ChatGPT", async () => {
    for (const path of ["/terms", "/en/terms"]) {
      const html = await publicSiteResponse(path)?.text();
      expect(html).toMatch(/OpenAI/);
      expect(html).toMatch(/ChatGPT/);
    }
  });

  it("discloses that sensitive data categories are not collected", async () => {
    const vi = await publicSiteResponse("/privacy")?.text();
    expect(vi).toContain("payment-card details");
    expect(vi).toContain("biometric template");
    const en = await publicSiteResponse("/en/privacy")?.text();
    expect(en).toContain("payment-card details");
    expect(en).toContain("biometric templates");
  });

  it("serves the About page in both locales with the design-principle sections", async () => {
    const vi = await publicSiteResponse("/about")?.text();
    expect(vi).toContain("Về Inner Lens");
    expect(vi).toContain("Nguyên tắc thiết kế");
    expect(vi).toContain("Không có “fate score”");
    const en = await publicSiteResponse("/en/about")?.text();
    expect(en).toContain("About Inner Lens");
    expect(en).toContain("Design principles");
    expect(en).toContain("No “fate score”");
  });

  it("serves the Bazi page with the three time bases and the no-fate-score disclaimer", async () => {
    const vi = await publicSiteResponse("/bazi")?.text();
    expect(vi).toContain("Ba time basis");
    expect(vi).toContain("Local mean solar time");
    expect(vi).toContain("không tạo compatibility score");
    const en = await publicSiteResponse("/en/bazi")?.text();
    expect(en).toContain("Three time bases");
    expect(en).toContain("does not create a compatibility or fate score");
  });

  it("serves the Ziwei page with the twelve-palace framing and interpretation phrasing guidance", async () => {
    const vi = await publicSiteResponse("/ziwei")?.text();
    expect(vi).toContain("Lá số trước. Diễn giải sau.");
    expect(vi).toContain("đủ 12 cung");
    expect(vi).toContain("Theo cách đọc truyền thống");
    const en = await publicSiteResponse("/en/ziwei")?.text();
    expect(en).toContain("Chart first. Interpretation second.");
    expect(en).toContain("complete twelve-palace chart");
  });

  it("serves the Liuyao page and discloses the calendrical calculation-scope limits", async () => {
    const vi = await publicSiteResponse("/liuyao")?.text();
    expect(vi).toContain("Three-coin convention");
    expect(vi).toContain("Na Jia");
    expect(vi).toContain("Six Relations");
    expect(vi).toContain("void branches");
    const en = await publicSiteResponse("/en/liuyao")?.text();
    expect(en).toContain("Na Jia");
    expect(en).toContain("void branches");
  });

  it("serves the How it works page with the pipeline diagram and the core principle", async () => {
    const vi = await publicSiteResponse("/how-it-works")?.text();
    expect(vi).toContain("<pre>");
    expect(vi).toContain("ChatGPT làm rõ và xác nhận");
    expect(vi).toContain("Người dùng giữ quyền quyết định");
    const en = await publicSiteResponse("/en/how-it-works")?.text();
    expect(en).toContain("<pre>");
    expect(en).toContain("You keep the decision");
  });

  it("serves the rewritten Home page with links to all three method pages and the how-it-works CTA", async () => {
    const vi = await publicSiteResponse("/")?.text();
    expect(vi).toContain('href="/bazi"');
    expect(vi).toContain('href="/ziwei"');
    expect(vi).toContain('href="/liuyao"');
    expect(vi).toContain('href="/how-it-works"');
    expect(vi).toContain('href="/methodology"');
    expect(vi).toContain("tính toán trước, diễn giải sau");
    const en = await publicSiteResponse("/en")?.text();
    expect(en).toContain('href="/en/bazi"');
    expect(en).toContain("calculate first, interpret second");
  });

  it("serves the Methodology & Safety page with the high-stakes-safety list and time-normalization details", async () => {
    const vi = await publicSiteResponse("/methodology")?.text();
    expect(vi).toContain("Deterministic calculation");
    expect(vi).toContain("<code>apparent-solar</code>");
    expect(vi).toContain("medical diagnosis");
    const en = await publicSiteResponse("/en/methodology")?.text();
    expect(en).toContain("High-stakes safety");
    expect(en).toContain("iana.org/time-zones");
  });

  it("serves Support with the basic service-check URLs and the do-not-email list", async () => {
    const vi = await publicSiteResponse("/support")?.text();
    expect(vi).toContain("inner.lens.io.vn/health");
    expect(vi).toContain("Không gửi qua email nếu không cần");
    expect(vi).toContain("[Inner Lens Support]");
    const en = await publicSiteResponse("/en/support")?.text();
    expect(en).toContain("inner.lens.io.vn/health");
    expect(en).toContain("Do not email unless necessary");
  });

  it("links every page from the shared primary/footer navigation", async () => {
    const html = await publicSiteResponse("/about")?.text();
    for (const path of ["/bazi", "/ziwei", "/liuyao", "/how-it-works", "/about"]) {
      expect(html).toContain(`href="${path}"`);
    }
    for (const path of ["/methodology", "/privacy", "/terms", "/support"]) {
      expect(html).toContain(`href="${path}"`);
    }
  });

  it("declares hreflang alternates for every new page, not just the legacy four", async () => {
    for (const path of ["/about", "/bazi", "/ziwei", "/liuyao", "/how-it-works", "/methodology"]) {
      const html = await publicSiteResponse(path)?.text();
      expect(html).toContain(`hreflang="vi" href="https://inner.lens.io.vn${path}"`);
      expect(html).toContain(`hreflang="en" href="https://inner.lens.io.vn/en${path}"`);
    }
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { PageApp } from "@/app/page-app";
import { renderPageDocument } from "@/app/render-page";
import { ROUTES } from "@/app/route-manifest";
import { Document } from "@/app/document";
import { EN_PRIVACY_CONTENT } from "@/content/en/privacy";
import { VI_PRIVACY_CONTENT } from "@/content/vi/privacy";

const privacyRoute =
  ROUTES.find((route) => route.pageKey === "privacy") ??
  (() => {
    throw new Error("Privacy route fixture is missing");
  })();

function renderPrivacy(locale: "vi" | "en"): string {
  const content = locale === "vi" ? VI_PRIVACY_CONTENT : EN_PRIVACY_CONTENT;

  return renderToStaticMarkup(
    <Document
      route={privacyRoute}
      locale={locale}
      content={content}
      entryFile="/assets/entry-client.js"
      cssFiles={["/assets/site.css", "/assets/fonts.css"]}
    >
      <PageApp pageKey="privacy" locale={locale} />
    </Document>,
  );
}

describe("Document", () => {
  it("renders complete Vietnamese metadata and self-hosted assets", () => {
    const html = renderPrivacy("vi");

    expect(html).toContain('<html lang="vi">');
    expect(html).toContain(`<title>${VI_PRIVACY_CONTENT.meta.title}</title>`);
    expect(html).toContain(
      '<link rel="canonical" href="https://inner.lens.io.vn/privacy"/>',
    );
    expect(html).toContain(
      '<link rel="alternate" hrefLang="vi" href="https://inner.lens.io.vn/privacy"/>',
    );
    expect(html).toContain(
      '<link rel="alternate" hrefLang="en" href="https://inner.lens.io.vn/en/privacy"/>',
    );
    expect(html).toContain(
      '<link rel="alternate" hrefLang="x-default" href="https://inner.lens.io.vn/privacy"/>',
    );
    expect(html).toContain(
      '<meta property="og:image" content="https://inner.lens.io.vn/open-graph-vi-1200x630.png"/>',
    );
    expect(html).toContain('<link rel="manifest" href="/site.webmanifest"/>');
    expect(html).toContain('<meta name="theme-color" content="#0B132B"/>');
    expect(html).toContain('<link rel="stylesheet" href="/assets/site.css"/>');
    expect(html).toContain(
      '<script type="module" src="/assets/entry-client.js"></script>',
    );
    expect(html).toContain('<div id="root">');
    expect(html).not.toContain("<style");
    expect(html).not.toMatch(/<script(?![^>]*\ssrc=)/);
  });

  it("renders English canonical and Open Graph metadata without Vietnamese copy", () => {
    const html = renderPrivacy("en");

    expect(html).toContain('<html lang="en">');
    expect(html).toContain(`<title>${EN_PRIVACY_CONTENT.meta.title}</title>`);
    expect(html).toContain(
      '<meta property="og:url" content="https://inner.lens.io.vn/en/privacy"/>',
    );
    expect(html).toContain(
      '<meta property="og:image" content="https://inner.lens.io.vn/brand/generated/open-graph-en-1200x630.png"/>',
    );
    expect(html).toContain(
      '<meta property="og:locale" content="en_US"/>',
    );
    expect(html).not.toContain("TỰ KHÁM PHÁ, KHÔNG KHẲNG ĐỊNH SỐ PHẬN");
    expect(html).not.toContain("Phương pháp &amp; An toàn");
  });

  it.each([
    "/\\evil.example/a.css",
    "/\n/evil.example/a.css",
    "//evil.example/a.css",
    '/assets/x\"><script>',
    "/assets/%2e%2e/entry.js",
    "https://cdn.example.com/entry.js",
  ])("rejects an unsafe entry URL: %s", (asset) => {
    expect(() =>
      renderToStaticMarkup(
        <Document
          route={privacyRoute}
          locale="en"
          content={EN_PRIVACY_CONTENT}
          entryFile={asset}
          cssFiles={["/assets/site.css"]}
        >
          <PageApp pageKey="privacy" locale="en" />
        </Document>,
      ),
    ).toThrow("Document assets must use root-relative URLs");
  });

  it.each([
    "/\\evil.example/a.css",
    "/\n/evil.example/a.css",
    "//evil.example/a.css",
    '/assets/x\"><script>',
    "/assets/.%2e/site.css",
    "https://cdn.example.com/site.css",
  ])("rejects an unsafe stylesheet URL: %s", (asset) => {
    expect(() =>
      renderToStaticMarkup(
        <Document
          route={privacyRoute}
          locale="en"
          content={EN_PRIVACY_CONTENT}
          entryFile="/assets/entry-client.js"
          cssFiles={[asset]}
        >
          <PageApp pageKey="privacy" locale="en" />
        </Document>,
      ),
    ).toThrow("Document assets must use root-relative URLs");
  });

  it("renders a resolved route as a complete doctype document", () => {
    const html = renderPageDocument("/en/privacy", {
      entryFile: "/assets/entry-client.js",
      cssFiles: ["/assets/site.css"],
    });

    expect(html).toMatch(/^<!doctype html><html lang="en">/);
    expect(html).toContain(EN_PRIVACY_CONTENT.meta.description);
    expect(html).toContain('<div id="root">');
  });

  it("does not render an unknown route", () => {
    expect(
      renderPageDocument("/en/not-a-page", {
        entryFile: "/assets/entry-client.js",
        cssFiles: ["/assets/site.css"],
      }),
    ).toBeUndefined();
  });
});

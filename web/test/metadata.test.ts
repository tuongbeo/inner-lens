import { describe, expect, it } from "vitest";

import { ROUTES } from "@/app/route-manifest";
import { metadataFor, SITE_ORIGIN } from "@/lib/metadata";

describe("page metadata", () => {
  const termsRoute = ROUTES.find((route) => route.pageKey === "terms");

  it("builds the Vietnamese canonical and bilingual alternates", () => {
    expect(termsRoute).toBeDefined();
    const metadata = metadataFor(termsRoute!, "vi", {
      title: "Điều khoản",
      description: "Điều khoản sử dụng Inner Lens.",
    });

    expect(metadata).toEqual({
      canonical: `${SITE_ORIGIN}/terms`,
      viUrl: `${SITE_ORIGIN}/terms`,
      enUrl: `${SITE_ORIGIN}/en/terms`,
      ogImage: "/open-graph-vi-1200x630.png",
      lang: "vi",
      title: "Điều khoản",
      description: "Điều khoản sử dụng Inner Lens.",
    });
  });

  it("builds the English canonical and locale-specific Open Graph image", () => {
    expect(termsRoute).toBeDefined();
    const metadata = metadataFor(termsRoute!, "en", {
      title: "Terms",
      description: "Terms for using Inner Lens.",
    });

    expect(metadata.canonical).toBe(`${SITE_ORIGIN}/en/terms`);
    expect(metadata.viUrl).toBe(`${SITE_ORIGIN}/terms`);
    expect(metadata.enUrl).toBe(`${SITE_ORIGIN}/en/terms`);
    expect(metadata.ogImage).toBe("/brand/generated/open-graph-en-1200x630.png");
    expect(metadata.lang).toBe("en");
  });
});

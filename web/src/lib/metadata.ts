import type { RouteDefinition } from "@/app/route-manifest";
import type { Locale, PageMetaCopy } from "@/content/types";

export const SITE_ORIGIN = "https://inner.lens.io.vn";

export interface PageMetadata {
  canonical: string;
  viUrl: string;
  enUrl: string;
  ogImage: string;
  lang: Locale;
  title: string;
  description: string;
}

export function metadataFor(
  route: RouteDefinition,
  locale: Locale,
  copy: PageMetaCopy,
): PageMetadata {
  const viUrl = `${SITE_ORIGIN}${route.viPath}`;
  const enUrl = `${SITE_ORIGIN}${route.enPath}`;

  return {
    canonical: locale === "vi" ? viUrl : enUrl,
    viUrl,
    enUrl,
    ogImage:
      locale === "vi"
        ? "/open-graph-vi-1200x630.png"
        : "/brand/generated/open-graph-en-1200x630.png",
    lang: locale,
    title: copy.title,
    description: copy.description,
  };
}

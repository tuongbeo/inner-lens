import type { ReactNode } from "react";

import type { RouteDefinition } from "@/app/route-manifest";
import type { Locale, PageContent } from "@/content/types";
import { metadataFor, SITE_ORIGIN } from "@/lib/metadata";

interface DocumentProps {
  route: RouteDefinition;
  locale: Locale;
  content: PageContent;
  entryFile: string;
  cssFiles: readonly string[];
  children: ReactNode;
}

function assertRootRelativeAssets(assets: readonly string[]): void {
  for (const asset of assets) {
    if (!asset.startsWith("/") || asset.startsWith("//")) {
      throw new Error(`Document assets must use root-relative URLs: ${asset}`);
    }
  }
}

export function Document({
  route,
  locale,
  content,
  entryFile,
  cssFiles,
  children,
}: DocumentProps) {
  assertRootRelativeAssets([entryFile, ...cssFiles]);

  const metadata = metadataFor(route, locale, content.meta);
  const ogLocale = locale === "vi" ? "vi_VN" : "en_US";
  const alternateOgLocale = locale === "vi" ? "en_US" : "vi_VN";

  return (
    <html lang={metadata.lang}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{metadata.title}</title>
        <meta name="description" content={metadata.description} />
        <meta name="theme-color" content="#0B132B" />
        <link rel="canonical" href={metadata.canonical} />
        <link rel="alternate" hrefLang="vi" href={metadata.viUrl} />
        <link rel="alternate" hrefLang="en" href={metadata.enUrl} />
        <link rel="alternate" hrefLang="x-default" href={metadata.viUrl} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Inner Lens" />
        <meta property="og:title" content={metadata.title} />
        <meta property="og:description" content={metadata.description} />
        <meta property="og:url" content={metadata.canonical} />
        <meta property="og:locale" content={ogLocale} />
        <meta property="og:locale:alternate" content={alternateOgLocale} />
        <meta
          property="og:image"
          content={`${SITE_ORIGIN}${metadata.ogImage}`}
        />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link
          rel="icon"
          href="/favicon-32x32.png"
          type="image/png"
          sizes="32x32"
        />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/site.webmanifest" />
        {cssFiles.map((cssFile) => (
          <link key={cssFile} rel="stylesheet" href={cssFile} />
        ))}
      </head>
      <body>
        <div id="root">{children}</div>
        <script type="module" src={entryFile} />
      </body>
    </html>
  );
}

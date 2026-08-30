import { renderToStaticMarkup } from "react-dom/server";

import { Document } from "@/app/document";
import { PageApp } from "@/app/page-app";
import { resolveRoute } from "@/app/route-manifest";
import { getPageContent } from "@/content";

export interface PageAssets {
  entryFile: string;
  cssFiles: readonly string[];
}

export function renderPageDocument(
  pathname: string,
  assets: PageAssets,
): string | undefined {
  const route = resolveRoute(pathname);
  if (!route) return undefined;

  const content = getPageContent(route.locale, route.pageKey);
  const markup = renderToStaticMarkup(
    <Document
      route={route}
      locale={route.locale}
      content={content}
      entryFile={assets.entryFile}
      cssFiles={assets.cssFiles}
    >
      <PageApp pageKey={route.pageKey} locale={route.locale} />
    </Document>,
  );

  return `<!doctype html>${markup}`;
}

import { ROUTES } from "@/app/route-manifest";
import type { Locale, PageKey } from "@/content/types";

export function pathFor(pageKey: PageKey, locale: Locale) {
  const route = ROUTES.find((candidate) => candidate.pageKey === pageKey);
  if (!route) throw new Error(`Unknown page key: ${pageKey}`);
  return locale === "vi" ? route.viPath : route.enPath;
}

export function alternatePath(pageKey: PageKey, locale: Locale) {
  return pathFor(pageKey, locale === "vi" ? "en" : "vi");
}

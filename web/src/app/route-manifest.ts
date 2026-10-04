import type { Locale, PageKey, PageKind } from "@/content/types";

export interface RouteDefinition {
  pageKey: PageKey;
  kind: PageKind;
  viPath: string;
  enPath: string;
}

export interface ResolvedRoute extends RouteDefinition {
  locale: Locale;
  pathname: string;
}

export const ROUTES: readonly RouteDefinition[] = [
  { pageKey: "home", kind: "landing", viPath: "/", enPath: "/en" },
  { pageKey: "about", kind: "article", viPath: "/about", enPath: "/en/about" },
  { pageKey: "bazi", kind: "method", viPath: "/bazi", enPath: "/en/bazi" },
  { pageKey: "ziwei", kind: "method", viPath: "/ziwei", enPath: "/en/ziwei" },
  { pageKey: "liuyao", kind: "method", viPath: "/liuyao", enPath: "/en/liuyao" },
  {
    pageKey: "how-it-works",
    kind: "article",
    viPath: "/how-it-works",
    enPath: "/en/how-it-works",
  },
  {
    pageKey: "methodology",
    kind: "article",
    viPath: "/methodology",
    enPath: "/en/methodology",
  },
  { pageKey: "privacy", kind: "legal", viPath: "/privacy", enPath: "/en/privacy" },
  { pageKey: "terms", kind: "legal", viPath: "/terms", enPath: "/en/terms" },
  { pageKey: "support", kind: "article", viPath: "/support", enPath: "/en/support" },
];

export function resolveRoute(pathname: string): ResolvedRoute | undefined {
  const normalized = pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;

  for (const route of ROUTES) {
    if (route.viPath === normalized) return { ...route, locale: "vi", pathname: normalized };
    if (route.enPath === normalized) return { ...route, locale: "en", pathname: normalized };
  }

  return undefined;
}

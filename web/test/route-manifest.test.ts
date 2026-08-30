import { describe, expect, it } from "vitest";

import { ROUTES, resolveRoute } from "@/app/route-manifest";
import { alternatePath, pathFor } from "@/lib/locale";

const EXPECTED_ROUTES = [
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
] as const;

describe("public route manifest", () => {
  it("defines the exact ordered bilingual route contract", () => {
    expect(ROUTES).toEqual(EXPECTED_ROUTES);
  });

  it.each(EXPECTED_ROUTES)(
    "resolves both locale paths and alternates for $pageKey",
    (route) => {
      expect(resolveRoute(route.viPath)).toEqual({
        ...route,
        locale: "vi",
        pathname: route.viPath,
      });
      expect(resolveRoute(route.enPath)).toEqual({
        ...route,
        locale: "en",
        pathname: route.enPath,
      });
      expect(pathFor(route.pageKey, "vi")).toBe(route.viPath);
      expect(pathFor(route.pageKey, "en")).toBe(route.enPath);
      expect(alternatePath(route.pageKey, "vi")).toBe(route.enPath);
      expect(alternatePath(route.pageKey, "en")).toBe(route.viPath);
    },
  );

  it.each(EXPECTED_ROUTES)("normalizes both locale paths for $pageKey", (route) => {
    const viPathWithSlash = route.viPath === "/" ? "/" : `${route.viPath}/`;

    expect(resolveRoute(viPathWithSlash)).toMatchObject({
      pageKey: route.pageKey,
      locale: "vi",
      pathname: route.viPath,
    });
    expect(resolveRoute(`${route.enPath}/`)).toMatchObject({
      pageKey: route.pageKey,
      locale: "en",
      pathname: route.enPath,
    });
  });

  it("does not accept an unknown route", () => {
    expect(resolveRoute("/en/not-a-page")).toBeUndefined();
  });
});

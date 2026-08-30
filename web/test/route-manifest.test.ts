import { describe, expect, it } from "vitest";

import { ROUTES, resolveRoute } from "@/app/route-manifest";
import { alternatePath, pathFor } from "@/lib/locale";

describe("public route manifest", () => {
  it("defines ten one-to-one bilingual pages", () => {
    expect(ROUTES).toHaveLength(10);
    expect(new Set(ROUTES.flatMap((route) => [route.viPath, route.enPath])).size).toBe(20);
  });

  it("maps paths and alternates by page key", () => {
    expect(resolveRoute("/en/bazi")).toMatchObject({ pageKey: "bazi", locale: "en" });
    expect(pathFor("privacy", "vi")).toBe("/privacy");
    expect(alternatePath("privacy", "vi")).toBe("/en/privacy");
  });

  it("normalizes a trailing slash without accepting unknown routes", () => {
    expect(resolveRoute("/en/terms/")).toMatchObject({
      pageKey: "terms",
      locale: "en",
      pathname: "/en/terms",
    });
    expect(resolveRoute("/en/not-a-page")).toBeUndefined();
  });
});

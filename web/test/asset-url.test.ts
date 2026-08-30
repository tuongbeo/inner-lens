import { describe, expect, it } from "vitest";

import { validateRootRelativeAssetUrl } from "@/lib/asset-url";

describe("root-relative asset URLs", () => {
  it("accepts a normal Vite fingerprint path", () => {
    expect(validateRootRelativeAssetUrl("/assets/site-def456.css")).toBe(
      "/assets/site-def456.css",
    );
  });

  it.each([
    "/assets/%2e/site.css",
    "/assets/%2E/site.css",
    "/assets/.%2e/site.css",
    "/assets/%2e./site.css",
  ])("rejects an encoded dot segment normalized by URL parsers: %s", (asset) => {
    expect(() => validateRootRelativeAssetUrl(asset)).toThrow(
      "Document assets must use root-relative URLs",
    );
  });
});

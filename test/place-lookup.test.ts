import { describe, expect, it } from "vitest";

import { lookupVietnamPlace, normalizePlaceName, VIETNAM_PROVINCES } from "../src/time/place-lookup.js";

describe("normalizePlaceName", () => {
  it("strips diacritics, case, and extra punctuation the same way for every spelling", () => {
    const variants = ["Hà Nội", "Ha Noi", "hanoi", "HÀ NỘI", "Hà  Nội", "Hà-Nội"];
    const normalized = variants.map(normalizePlaceName);
    expect(new Set(normalized).size).toBe(1);
    expect(normalized[0]).toBe("hanoi");
  });
});

describe("lookupVietnamPlace", () => {
  it("has exactly 63 provinces/cities", () => {
    expect(VIETNAM_PROVINCES).toHaveLength(63);
  });

  it("resolves every listed spelling variant of Hà Nội to the same coordinates", () => {
    for (const variant of ["Hà Nội", "Ha Noi", "hanoi", "HÀ NỘI"]) {
      const result = lookupVietnamPlace(variant);
      expect(result).toMatchObject({ canonicalName: "Hà Nội", timezone: "Asia/Ho_Chi_Minh" });
    }
  });

  it("resolves the Sài Gòn alias to TP. Hồ Chí Minh's coordinates", () => {
    const result = lookupVietnamPlace("Sài Gòn");
    expect(result).toMatchObject({ canonicalName: "TP. Hồ Chí Minh" });
  });

  it("resolves common English/abbreviated spellings of TP. Hồ Chí Minh", () => {
    for (const variant of ["Ho Chi Minh City", "Thanh pho Ho Chi Minh", "TPHCM"]) {
      expect(lookupVietnamPlace(variant)).toMatchObject({ canonicalName: "TP. Hồ Chí Minh" });
    }
  });

  it("returns null for an unresolvable place", () => {
    expect(lookupVietnamPlace("Atlantis")).toBeNull();
  });

  it("returns null (ambiguous) for a prefix shared by multiple provinces", () => {
    // "Hà" alone is a genuine prefix shared by many provinces (Hà Nội, Hà Nam, Hà Tĩnh, Hà Giang, and
    // others) — a true ambiguous tie, not a resolvable match.
    expect(lookupVietnamPlace("Hà")).toBeNull();
  });

  it("marks an exact match differently from a partial match", () => {
    expect(lookupVietnamPlace("Đà Nẵng")).toMatchObject({ matchType: "exact" });
    expect(lookupVietnamPlace("Đà Nẵng, Việt Nam")).toMatchObject({ matchType: "partial", canonicalName: "Đà Nẵng" });
  });

  it("resolves an ASCII (no-diacritics) spelling of Đà Nẵng via the đ→d fold", () => {
    expect(lookupVietnamPlace("Da Nang")).toMatchObject({ canonicalName: "Đà Nẵng", matchType: "exact" });
  });
});

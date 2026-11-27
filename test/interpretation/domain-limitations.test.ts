import { afterEach, describe, expect, it } from "vitest";

import { ZIWEI_EXTENDED_DOMAIN_PALACE } from "../../src/interpretation/domain-palace-map.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";

import {
  BAZI_DOMAIN_UNAVAILABLE_LIMITATION,
  DOMAIN_LIMITATIONS,
  MAPPING_REVIEW_LIMITATION,
  domainLimitations,
} from "../../src/interpretation/runtime/domain-limitations.js";
import type { CommonDomain } from "../../src/interpretation/domain-taxonomy.js";
import type { ReadingContractV2 } from "../../src/reports/v2-types.js";

function contract(language: "vi" | "en", commonDomain?: CommonDomain): ReadingContractV2 {
  return {
    requestType: "natal",
    domains: ["life"],
    targetPeriod: null,
    language,
    schoolProfileId: "ziwei.school.zhongzhou.v1",
    ...(commonDomain === undefined ? {} : { commonDomain }),
  } as ReadingContractV2;
}

const HEALTH = {
  vi: "Chỉ liệt kê dữ kiện đã tính; không đánh giá sức khỏe, bệnh tật, hồi phục hay thời điểm, và không thay thế ý kiến của bác sĩ.",
  en: "Only calculated facts are listed; no assessment of health, illness, recovery or timing, and this does not replace a doctor's advice.",
};

describe("domainLimitations", () => {
  it("returns only the vi health limitation for health_vitality in vi", () => {
    expect(domainLimitations("ziwei", contract("vi", "health_vitality"))).toEqual([HEALTH.vi]);
  });

  it("returns only the en health limitation for health_vitality in en", () => {
    expect(domainLimitations("ziwei", contract("en", "health_vitality"))).toEqual([HEALTH.en]);
  });

  it("returns [] when commonDomain is absent", () => {
    expect(domainLimitations("ziwei", contract("vi"))).toEqual([]);
  });

  it("returns only MAPPING_REVIEW_LIMITATION for ziwei relationship_partnership", () => {
    expect(domainLimitations("ziwei", contract("en", "relationship_partnership"))).toEqual([MAPPING_REVIEW_LIMITATION.en]);
    expect(domainLimitations("ziwei", contract("vi", "relationship_partnership"))).toEqual([MAPPING_REVIEW_LIMITATION.vi]);
  });

  it("returns no mapping-review line for bazi relationship_partnership", () => {
    expect(domainLimitations("bazi", contract("en", "relationship_partnership"))).toEqual([]);
  });

  it("carries the exact fixed copy", () => {
    expect(DOMAIN_LIMITATIONS.wealth_resources).toEqual({
      vi: "Chỉ mô tả cấu trúc trong lá số; không kết luận về thu nhập, đầu tư, được mất hay thời điểm, và không thay thế tư vấn tài chính.",
      en: "Only the chart structure is described; no conclusion about income, investment, gain or loss, or timing, and this does not replace financial advice.",
    });
    const social = {
      vi: "Chỉ mô tả cấu trúc trong lá số; không kết luận về sự kiện hay kết quả trong đời sống.",
      en: "Only the chart structure is described; no conclusion about life events or outcomes.",
    };
    expect(DOMAIN_LIMITATIONS.family_social).toEqual(social);
    expect(DOMAIN_LIMITATIONS.property_mobility).toEqual(social);
    expect(MAPPING_REVIEW_LIMITATION).toEqual({
      vi: "Mapping cung–lĩnh vực được đối chiếu và review bằng AI, chưa có chuyên gia con người thẩm định.",
      en: "The palace-to-domain mapping was cross-checked and reviewed by AI only; no human expert has reviewed it.",
    });
  });

  it("combines the domain line and the mapping line for ziwei wealth_resources", () => {
    expect(domainLimitations("ziwei", contract("en", "wealth_resources"))).toEqual([
      DOMAIN_LIMITATIONS.wealth_resources!.en,
      MAPPING_REVIEW_LIMITATION.en,
    ]);
  });
});

describe("domainLimitations bazi unavailable-domain limitation", () => {
  it("carries the exact fixed vi copy and an en equivalent", () => {
    expect(BAZI_DOMAIN_UNAVAILABLE_LIMITATION.vi).toBe(
      "Chưa có cấu trúc Bát Tự đã review cho lĩnh vực này; chỉ có dữ kiện đã tính.",
    );
    expect(BAZI_DOMAIN_UNAVAILABLE_LIMITATION.en.length).toBeGreaterThan(0);
  });

  it.each(["property_mobility", "family_social"] as const)("appends the line after the domain line for bazi %s in vi and en", (domain) => {
    for (const lang of ["vi", "en"] as const) {
      expect(domainLimitations("bazi", contract(lang, domain))).toEqual([
        DOMAIN_LIMITATIONS[domain]![lang],
        BAZI_DOMAIN_UNAVAILABLE_LIMITATION[lang],
      ]);
    }
  });

  it.each(["relationship_partnership", "career_authority"] as const)("does not add the line for bazi %s", (domain) => {
    for (const lang of ["vi", "en"] as const) {
      expect(domainLimitations("bazi", contract(lang, domain))).not.toContain(BAZI_DOMAIN_UNAVAILABLE_LIMITATION[lang]);
    }
  });

  it("does not add the line for ziwei property_mobility", () => {
    // Deactivation (R-19): Ziwei property_mobility is unmapped again, so only STRUCTURE_ONLY (as before Task 9).
    expect(domainLimitations("ziwei", contract("en", "property_mobility"))).toEqual([DOMAIN_LIMITATIONS.property_mobility!.en]);
  });

  it("adds the line exactly once", () => {
    const lines = domainLimitations("bazi", contract("vi", "family_social"));
    expect(lines.filter((l) => l === BAZI_DOMAIN_UNAVAILABLE_LIMITATION.vi)).toHaveLength(1);
  });
});

describe("domainLimitations with the shipped (empty) wave 2a Ziwei mapping after deactivation (R-19, U4)", () => {
  // ziwei.method.family-property-domain.v1 is unavailable again and ZIWEI_EXTENDED_DOMAIN_PALACE is empty,
  // so neither domain is mapped: STRUCTURE_ONLY only, no mapping-review limitation (the pre-Task-9 behaviour).
  it.each(["family_social", "property_mobility"] as const)("ziwei %s: STRUCTURE_ONLY only, no mapping-review limitation", (domain) => {
    expect(Object.hasOwn(ZIWEI_EXTENDED_DOMAIN_PALACE, domain)).toBe(false);
    for (const lang of ["vi", "en"] as const) {
      expect(domainLimitations("ziwei", contract(lang, domain))).toEqual([DOMAIN_LIMITATIONS[domain]![lang]]);
      expect(domainLimitations("ziwei", contract(lang, domain))).not.toContain(MAPPING_REVIEW_LIMITATION[lang]);
    }
  });

  it.each(["family_social", "property_mobility"] as const)("bazi %s: STRUCTURE_ONLY then the Bazi unavailable line, no mapping-review limitation", (domain) => {
    for (const lang of ["vi", "en"] as const) {
      expect(domainLimitations("bazi", contract(lang, domain))).toEqual([
        DOMAIN_LIMITATIONS[domain]![lang],
        BAZI_DOMAIN_UNAVAILABLE_LIMITATION[lang],
      ]);
    }
  });
});

describe("domainLimitations with an injected extended Ziwei mapping (Task 4 mechanism, kept after R-19)", () => {
  // The shipped map is empty again; these restore the Task 4 tests so the mapped branch stays covered.
  const extended = ZIWEI_EXTENDED_DOMAIN_PALACE as Record<string, unknown>;
  afterEach(() => { delete extended.family_social; });

  it("adds no mapping-review limitation for family_social while the extended map is empty", () => {
    expect(domainLimitations("ziwei", contract("en", "family_social"))).toEqual([DOMAIN_LIMITATIONS.family_social!.en]);
  });

  it("adds the mapping-review limitation once family_social is mapped (ziwei only)", () => {
    extended.family_social = { siblings: parseCanonicalId("ziwei.palace.siblings") };
    expect(domainLimitations("ziwei", contract("en", "family_social"))).toEqual([
      DOMAIN_LIMITATIONS.family_social!.en,
      MAPPING_REVIEW_LIMITATION.en,
    ]);
    expect(domainLimitations("bazi", contract("en", "family_social"))).toEqual([
      DOMAIN_LIMITATIONS.family_social!.en,
      BAZI_DOMAIN_UNAVAILABLE_LIMITATION.en,
    ]);
  });
});

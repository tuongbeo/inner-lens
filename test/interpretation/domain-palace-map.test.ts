import { describe, expect, it } from "vitest";

import { ZIWEI_DOMAIN_PALACE, isZiweiDomainMapped } from "../../src/interpretation/domain-palace-map.js";

describe("ZIWEI_DOMAIN_PALACE", () => {
  it("maps exactly four common domains", () => {
    expect(Object.keys(ZIWEI_DOMAIN_PALACE).sort()).toEqual(
      ["career_authority", "relationship_partnership", "self_operating_style", "wealth_resources"],
    );
    expect(ZIWEI_DOMAIN_PALACE.relationship_partnership).toBe("ziwei.palace.spouse");
    expect(ZIWEI_DOMAIN_PALACE.career_authority).toBe("ziwei.palace.career");
    expect(ZIWEI_DOMAIN_PALACE.self_operating_style).toBe("ziwei.palace.life");
    expect(ZIWEI_DOMAIN_PALACE.wealth_resources).toBe("ziwei.palace.wealth");
  });

  it("reports mapped and unmapped ziwei domains", () => {
    for (const domain of ["relationship", "career", "life", "wealth"]) expect(isZiweiDomainMapped(domain)).toBe(true);
    for (const domain of ["health", "social", "mobility", "unknown"]) expect(isZiweiDomainMapped(domain)).toBe(false);
  });
});

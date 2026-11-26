import { describe, expect, it } from "vitest";

import {
  ZIWEI_DOMAIN_PALACE,
  ZIWEI_EXTENDED_DOMAIN_PALACE,
  isZiweiCommonDomainMapped,
  isZiweiDomainMapped,
  ziweiTargetPalaces,
} from "../../src/interpretation/domain-palace-map.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";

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

describe("extended Ziwei domain-palace infrastructure", () => {
  const siblings = parseCanonicalId("ziwei.palace.siblings");
  const parents = parseCanonicalId("ziwei.palace.parents");
  const ext = { family_social: { siblings, parents } } as const;

  it("ships an empty extended map in this task", () => {
    expect(ZIWEI_EXTENDED_DOMAIN_PALACE).toEqual({});
  });

  it("resolves a method domain to its single extended palace", () => {
    expect(ziweiTargetPalaces("siblings", "family_social", ext)).toEqual([siblings]);
  });

  it("returns every palace of the extended common domain when domain === commonDomain", () => {
    expect(ziweiTargetPalaces("family_social", "family_social", ext)).toEqual([siblings, parents]);
  });

  it("returns [] for an unknown method domain of an extended common domain", () => {
    expect(ziweiTargetPalaces("foo", "family_social", ext)).toEqual([]);
  });

  it("keeps the four Phase-1a domains on ZIWEI_DOMAIN_PALACE (R3)", () => {
    expect(ziweiTargetPalaces("relationship", "relationship_partnership")).toEqual([parseCanonicalId("ziwei.palace.spouse")]);
    expect(ziweiTargetPalaces("relationship_partnership", "relationship_partnership")).toEqual([parseCanonicalId("ziwei.palace.spouse")]);
    expect(ziweiTargetPalaces("career", "career_authority")).toEqual([parseCanonicalId("ziwei.palace.career")]);
    expect(ziweiTargetPalaces("life", "self_operating_style")).toEqual([parseCanonicalId("ziwei.palace.life")]);
    expect(ziweiTargetPalaces("wealth", "wealth_resources")).toEqual([parseCanonicalId("ziwei.palace.wealth")]);
  });

  it("does not force a 1a common domain onto a foreign method domain", () => {
    expect(ziweiTargetPalaces("career", "relationship_partnership")).toEqual([]);
    expect(ziweiTargetPalaces("foo", "relationship_partnership")).toEqual([]);
  });

  it("returns [] for an unmapped common domain", () => {
    expect(ziweiTargetPalaces("health", "health_vitality")).toEqual([]);
    expect(ziweiTargetPalaces("social", "family_social")).toEqual([]);
  });

  it("reports whether a common domain is mapped", () => {
    expect(isZiweiCommonDomainMapped("family_social")).toBe(false);
    expect(isZiweiCommonDomainMapped("family_social", ext)).toBe(true);
    expect(isZiweiCommonDomainMapped("health_vitality")).toBe(false);
    for (const domain of ["relationship_partnership", "career_authority", "self_operating_style", "wealth_resources"] as const) {
      expect(isZiweiCommonDomainMapped(domain)).toBe(true);
    }
  });

  it("isZiweiDomainMapped is also true for a method domain of an extended map", () => {
    expect(isZiweiDomainMapped("siblings")).toBe(false);
    expect(isZiweiDomainMapped("siblings", ext)).toBe(true);
    expect(isZiweiDomainMapped("foo", ext)).toBe(false);
  });
});

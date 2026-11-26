import { describe, expect, it } from "vitest";

import {
  ZIWEI_DOMAIN_PALACE,
  ZIWEI_EXTENDED_DOMAIN_PALACE,
  isZiweiCommonDomainMapped,
  isZiweiDomainMapped,
  ziweiDomainResolvesTo,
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
    // Task 9 (wave 2a, U2): the six extension method domains are mapped; health (Tật Ách) and unknown names are not.
    for (const domain of ["siblings", "children", "parents", "social", "mobility", "property"]) expect(isZiweiDomainMapped(domain)).toBe(true);
    for (const domain of ["health", "unknown", "fortune", "family_social"]) expect(isZiweiDomainMapped(domain)).toBe(false);
  });
});

describe("extended Ziwei domain-palace infrastructure", () => {
  const siblings = parseCanonicalId("ziwei.palace.siblings");
  const parents = parseCanonicalId("ziwei.palace.parents");
  const ext = { family_social: { siblings, parents } } as const;

  it("ships the wave 2a map: four family palaces and two property/mobility palaces (U1)", () => {
    expect(ZIWEI_EXTENDED_DOMAIN_PALACE).toEqual({
      family_social: {
        siblings: "ziwei.palace.siblings",
        children: "ziwei.palace.children",
        parents: "ziwei.palace.parents",
        social: "ziwei.palace.friends",
      },
      property_mobility: {
        mobility: "ziwei.palace.travel",
        property: "ziwei.palace.property",
      },
    });
  });

  it("resolves every wave 2a method domain to its one palace and back to its common domain (U1)", () => {
    const cases = [
      ["siblings", "family_social", "ziwei.palace.siblings"],
      ["children", "family_social", "ziwei.palace.children"],
      ["parents", "family_social", "ziwei.palace.parents"],
      ["social", "family_social", "ziwei.palace.friends"],
      ["mobility", "property_mobility", "ziwei.palace.travel"],
      ["property", "property_mobility", "ziwei.palace.property"],
    ] as const;
    for (const [domain, commonDomain, palace] of cases) {
      expect(ziweiTargetPalaces(domain, commonDomain)).toEqual([palace]);
      expect(ziweiDomainResolvesTo(domain, commonDomain)).toBe(true);
      const other = commonDomain === "family_social" ? "property_mobility" : "family_social";
      expect(ziweiDomainResolvesTo(domain, other)).toBe(false);
      expect(ziweiTargetPalaces(domain, other)).toEqual([]);
    }
    expect(ziweiTargetPalaces("family_social", "family_social")).toEqual(
      ["ziwei.palace.siblings", "ziwei.palace.children", "ziwei.palace.parents", "ziwei.palace.friends"],
    );
    expect(ziweiTargetPalaces("property_mobility", "property_mobility")).toEqual(["ziwei.palace.travel", "ziwei.palace.property"]);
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
    expect(ziweiTargetPalaces("social", "family_social", {})).toEqual([]);
  });

  it("reports whether a common domain is mapped", () => {
    expect(isZiweiCommonDomainMapped("family_social", {})).toBe(false);
    expect(isZiweiCommonDomainMapped("family_social", ext)).toBe(true);
    expect(isZiweiCommonDomainMapped("family_social")).toBe(true);
    expect(isZiweiCommonDomainMapped("property_mobility")).toBe(true);
    expect(isZiweiCommonDomainMapped("health_vitality")).toBe(false);
    for (const domain of ["relationship_partnership", "career_authority", "self_operating_style", "wealth_resources"] as const) {
      expect(isZiweiCommonDomainMapped(domain)).toBe(true);
    }
  });

  it("isZiweiDomainMapped is also true for a method domain of an extended map", () => {
    expect(isZiweiDomainMapped("siblings", {})).toBe(false);
    expect(isZiweiDomainMapped("siblings", ext)).toBe(true);
    expect(isZiweiDomainMapped("foo", ext)).toBe(false);
  });
});

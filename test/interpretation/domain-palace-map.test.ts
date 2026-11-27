import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";
import { parse } from "yaml";

import {
  ZIWEI_DOMAIN_PALACE,
  ZIWEI_EXTENDED_DOMAIN_PALACE,
  ZIWEI_EXTENSION_DOMAINS,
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
    // Deactivation (R-19, U2): the six extension method domains are unmapped again, as are health (Tật Ách) and unknown names.
    for (const domain of ["siblings", "children", "parents", "social", "mobility", "property"]) expect(isZiweiDomainMapped(domain)).toBe(false);
    for (const domain of ["health", "unknown", "fortune", "family_social"]) expect(isZiweiDomainMapped(domain)).toBe(false);
  });
});

describe("extended Ziwei domain-palace infrastructure", () => {
  const siblings = parseCanonicalId("ziwei.palace.siblings");
  const parents = parseCanonicalId("ziwei.palace.parents");
  const ext = { family_social: { siblings, parents } } as const;

  /** The wave 2a map Task 9 shipped; injected below so the resolution logic stays covered after R-19. */
  const WAVE_2A = {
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
  } as const;

  it("ships only the wave 2b inner_life_leisure entry after the deactivation of the family/property card (R-19, U1)", () => {
    expect(ZIWEI_EXTENDED_DOMAIN_PALACE).toEqual({ inner_life_leisure: { inner_life_leisure: "ziwei.palace.fortune" } });
  });

  it("the shipped map (only the wave 2b inner_life_leisure entry) resolves no wave 2a method domain to a palace and never throws (R-19, U1)", () => {
    const cases = [
      ["siblings", "family_social", false],
      ["children", "family_social", false],
      ["parents", "family_social", false],
      ["social", "family_social", true],
      ["mobility", "property_mobility", true],
      ["property", "property_mobility", false],
    ] as const;
    for (const [domain, commonDomain, inTaxonomy] of cases) {
      expect(ziweiTargetPalaces(domain, commonDomain)).toEqual([]);
      // The pre-Task-9 taxonomy lists only social and mobility for the two domains.
      expect(ziweiDomainResolvesTo(domain, commonDomain)).toBe(inTaxonomy);
      const other = commonDomain === "family_social" ? "property_mobility" : "family_social";
      expect(ziweiDomainResolvesTo(domain, other)).toBe(false);
      expect(ziweiTargetPalaces(domain, other)).toEqual([]);
    }
    expect(ziweiTargetPalaces("family_social", "family_social")).toEqual([]);
    expect(ziweiTargetPalaces("property_mobility", "property_mobility")).toEqual([]);
  });

  it("an injected wave 2a map resolves every method domain to its one palace (U1 logic, kept after R-19)", () => {
    const cases = [
      ["siblings", "family_social", "ziwei.palace.siblings"],
      ["children", "family_social", "ziwei.palace.children"],
      ["parents", "family_social", "ziwei.palace.parents"],
      ["social", "family_social", "ziwei.palace.friends"],
      ["mobility", "property_mobility", "ziwei.palace.travel"],
      ["property", "property_mobility", "ziwei.palace.property"],
    ] as const;
    const map = WAVE_2A as unknown as typeof ZIWEI_EXTENDED_DOMAIN_PALACE;
    for (const [domain, commonDomain, palace] of cases) {
      expect(ziweiTargetPalaces(domain, commonDomain, map)).toEqual([palace]);
      expect(isZiweiDomainMapped(domain, map)).toBe(true);
      const other = commonDomain === "family_social" ? "property_mobility" : "family_social";
      expect(ziweiTargetPalaces(domain, other, map)).toEqual([]);
    }
    expect(ziweiTargetPalaces("family_social", "family_social", map)).toEqual(
      ["ziwei.palace.siblings", "ziwei.palace.children", "ziwei.palace.parents", "ziwei.palace.friends"],
    );
    expect(ziweiTargetPalaces("property_mobility", "property_mobility", map)).toEqual(["ziwei.palace.travel", "ziwei.palace.property"]);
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
    expect(ziweiTargetPalaces("social", "family_social")).toEqual([]);
    expect(ziweiTargetPalaces("mobility", "property_mobility")).toEqual([]);
  });

  it("reports whether a common domain is mapped", () => {
    expect(isZiweiCommonDomainMapped("family_social", {})).toBe(false);
    expect(isZiweiCommonDomainMapped("family_social", ext)).toBe(true);
    // Deactivation (R-19): neither domain is mapped by the shipped map.
    expect(isZiweiCommonDomainMapped("family_social")).toBe(false);
    expect(isZiweiCommonDomainMapped("property_mobility")).toBe(false);
    expect(isZiweiCommonDomainMapped("health_vitality")).toBe(false);
    for (const domain of ["relationship_partnership", "career_authority", "self_operating_style", "wealth_resources"] as const) {
      expect(isZiweiCommonDomainMapped(domain)).toBe(true);
    }
  });

  it("isZiweiDomainMapped is also true for a method domain of an extended map", () => {
    expect(isZiweiDomainMapped("siblings", {})).toBe(false);
    expect(isZiweiDomainMapped("siblings")).toBe(false);
    expect(isZiweiDomainMapped("siblings", ext)).toBe(true);
    expect(isZiweiDomainMapped("foo", ext)).toBe(false);
  });
});

/**
 * S4 drift guard (R-19 follow-up). The precedence rule of the runtime validator reads the static
 * ZIWEI_EXTENSION_DOMAINS set, not ZIWEI_EXTENDED_DOMAIN_PALACE, so a re-activation that adds map keys must not
 * silently diverge from it.
 */
describe("ZIWEI_EXTENSION_DOMAINS (static S4 set)", () => {
  const root = join(import.meta.dirname, "..", "..");
  /** Task 9's shipped map (`git show 375f6eb:src/interpretation/domain-palace-map.ts`) and taxonomy lists. */
  const TASK_9_MAP: Record<string, readonly string[]> = {
    family_social: ["siblings", "children", "parents", "social"],
    property_mobility: ["mobility", "property"],
  };

  it("lists exactly the three common domains (wave 2a pair plus wave 2b inner_life_leisure) and six wave 2a method domains", () => {
    expect([...ZIWEI_EXTENSION_DOMAINS].sort()).toEqual(
      ["children", "family_social", "inner_life_leisure", "mobility", "parents", "property", "property_mobility", "siblings", "social"],
    );
  });

  it("contains every common domain and key of the shipped extended map and of the Task 9 map", () => {
    for (const map of [ZIWEI_EXTENDED_DOMAIN_PALACE as Record<string, Record<string, unknown> | undefined>, Object.fromEntries(
      Object.entries(TASK_9_MAP).map(([commonDomain, keys]) => [commonDomain, Object.fromEntries(keys.map((key) => [key, true]))]),
    )]) {
      for (const [commonDomain, palaces] of Object.entries(map)) {
        expect(ZIWEI_EXTENSION_DOMAINS.has(commonDomain), commonDomain).toBe(true);
        for (const key of Object.keys(palaces ?? {})) expect(ZIWEI_EXTENSION_DOMAINS.has(key), key).toBe(true);
      }
    }
  });

  it("contains every method domain of the card's FAMILY_PROPERTY_PALACE_MAP", () => {
    const card = parse(readFileSync(join(root, "standards/method-cards/ziwei/family-property-domain-v1.yaml"), "utf8")) as { workflow: string[] };
    const line = card.workflow.find((step) => step.includes("FAMILY_PROPERTY_PALACE_MAP:="))!;
    expect(line).toBeDefined();
    const entries = /FAMILY_PROPERTY_PALACE_MAP:=(\S+?),/.exec(line)![1]!.split("|").map((pair) => pair.split("=")[0]!);
    expect(entries).toHaveLength(6);
    for (const domain of entries) expect(ZIWEI_EXTENSION_DOMAINS.has(domain), domain).toBe(true);
  });

  it("contains no Phase-1a method or common domain", () => {
    for (const domain of ["life", "career", "wealth", "relationship", "health", ...Object.keys(ZIWEI_DOMAIN_PALACE), "health_vitality"]) {
      expect(ZIWEI_EXTENSION_DOMAINS.has(domain), domain).toBe(false);
    }
  });
});

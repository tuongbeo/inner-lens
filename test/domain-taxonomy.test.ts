import { describe, expect, it } from "vitest";

import { BAZI_REQUIRED_DOMAINS } from "../src/interpretation/bazi-brief.js";
import { DOMAIN_TAXONOMY, METHOD_ROUTER, type MethodId } from "../src/interpretation/domain-taxonomy.js";
import { LIUYAO_REQUIRED_DOMAINS } from "../src/interpretation/liuyao-brief.js";
import { ZIWEI_REQUIRED_DOMAINS } from "../src/interpretation/ziwei-brief.js";

describe("DOMAIN_TAXONOMY", () => {
  it("covers every required Bazi, Ziwei, and Liuyao domain in at least one common domain", () => {
    const mentioned: Record<MethodId, Set<string>> = { bazi: new Set(), ziwei: new Set(), liuyao: new Set() };
    for (const entry of DOMAIN_TAXONOMY) {
      for (const method of Object.keys(entry.methodDomains) as MethodId[]) {
        for (const domain of entry.methodDomains[method] ?? []) mentioned[method].add(domain);
      }
    }
    for (const domain of BAZI_REQUIRED_DOMAINS) expect(mentioned.bazi.has(domain)).toBe(true);
    for (const domain of ZIWEI_REQUIRED_DOMAINS) expect(mentioned.ziwei.has(domain)).toBe(true);
    for (const domain of LIUYAO_REQUIRED_DOMAINS) expect(mentioned.liuyao.has(domain)).toBe(true);
  });
});

// Deactivation (ruling R-19): ziwei.method.family-property-domain.v1 is unavailable again, so the two
// domains keep their pre-Task-9 Ziwei lists (social only; mobility only) and stay unmapped.
describe("DOMAIN_TAXONOMY wave 2a after deactivation (R-19)", () => {
  const ziweiOf = (commonDomain: string) => DOMAIN_TAXONOMY.find((entry) => entry.commonDomain === commonDomain)?.methodDomains.ziwei;

  it("lists only the pre-Task-9 Ziwei method domains for family_social and property_mobility", () => {
    expect(ziweiOf("family_social")).toEqual(["social"]);
    expect(ziweiOf("property_mobility")).toEqual(["mobility"]);
  });

  it("has nine common domains (wave 2b adds inner_life_leisure) and the Phase-1a Ziwei lists unchanged", () => {
    expect(DOMAIN_TAXONOMY.map(({ commonDomain }) => commonDomain)).toHaveLength(9);
    expect(DOMAIN_TAXONOMY.map(({ commonDomain }) => commonDomain)).toContain("inner_life_leisure");
    expect(ziweiOf("self_operating_style")).toEqual(["life"]);
    expect(ziweiOf("career_authority")).toEqual(["career"]);
    expect(ziweiOf("wealth_resources")).toEqual(["wealth"]);
    expect(ziweiOf("relationship_partnership")).toEqual(["relationship"]);
    expect(ziweiOf("health_vitality")).toEqual(["health"]);
  });

  it("adds no Bazi entry for the two domains", () => {
    for (const commonDomain of ["family_social", "property_mobility"]) {
      expect(DOMAIN_TAXONOMY.find((entry) => entry.commonDomain === commonDomain)?.methodDomains.bazi).toBeUndefined();
    }
  });
});

describe("METHOD_ROUTER", () => {
  it("only names methods Inner Lens actually implements", () => {
    const validMethods = new Set<MethodId>(["bazi", "ziwei", "liuyao"]);
    for (const entry of METHOD_ROUTER) {
      for (const method of [...entry.primaryMethods, ...(entry.secondaryMethods ?? [])]) {
        expect(validMethods.has(method)).toBe(true);
      }
    }
  });

  it("is non-empty and every entry has non-empty guidance text", () => {
    expect(METHOD_ROUTER.length).toBeGreaterThan(0);
    for (const entry of METHOD_ROUTER) expect(entry.guidance.trim().length).toBeGreaterThan(0);
  });
});

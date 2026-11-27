import { parseCanonicalId, type CanonicalId } from "../standards/canonical-id.js";
import { DOMAIN_TAXONOMY, type CommonDomain } from "./domain-taxonomy.js";

/**
 * Reviewed Ziwei common-domain -> palace mapping. Health is tier 3 and social/mobility are
 * deferred to Phase 2, so only four domains are mapped.
 */
export const ZIWEI_DOMAIN_PALACE: Readonly<Partial<Record<CommonDomain, CanonicalId>>> = {
  relationship_partnership: parseCanonicalId("ziwei.palace.spouse"),
  career_authority: parseCanonicalId("ziwei.palace.career"),
  self_operating_style: parseCanonicalId("ziwei.palace.life"),
  wealth_resources: parseCanonicalId("ziwei.palace.wealth"),
};

/** The Ziwei method domains DOMAIN_TAXONOMY lists for one common domain. */
function ziweiMethodDomains(commonDomain: CommonDomain): readonly string[] {
  return DOMAIN_TAXONOMY.find((entry) => entry.commonDomain === commonDomain)?.methodDomains.ziwei ?? [];
}

/**
 * Extended (Phase 2) Ziwei mapping: common domain -> method domain -> palace. Parallel to
 * ZIWEI_DOMAIN_PALACE, which stays the untouched Phase-1a map. The wave 2a entries were removed
 * when ziwei.method.family-property-domain.v1 was set back to unavailable (ruling R-19, redesign pending); only the wave 2b inner_life_leisure entry remains.
 */
export const ZIWEI_EXTENDED_DOMAIN_PALACE: Readonly<Partial<Record<CommonDomain, Readonly<Record<string, CanonicalId>>>>> = {
  // Wave 2b: the method domain equals the common domain; the single target palace is Phúc Đức.
  inner_life_leisure: { inner_life_leisure: parseCanonicalId("ziwei.palace.fortune") },
};

/**
 * Static set of the extension domains (wave 2a plus inner_life_leisure of wave 2b): the common domains family_social and property_mobility and the
 * method domains of FAMILY_PROPERTY_PALACE_MAP of ziwei.method.family-property-domain.v1. Independent of
 * ZIWEI_EXTENDED_DOMAIN_PALACE (holds no wave 2a entry while that card is unavailable, ruling R-19; it holds only the wave 2b inner_life_leisure entry), so the runtime validator's
 * S4 precedence rule keeps ziwei.method.domain-analysis.v1 off these domains in every state. A drift-guard test
 * requires every extended-map key and every card map entry to be listed here.
 */
export const ZIWEI_EXTENSION_DOMAINS: ReadonlySet<string> = new Set([
  "family_social",
  "property_mobility",
  "siblings",
  "children",
  "parents",
  "social",
  "mobility",
  "property",
  // Wave 2b: keeps ziwei.method.domain-analysis.v1 off this domain (S4 precedence).
  "inner_life_leisure",
]);

type ExtendedMap = typeof ZIWEI_EXTENDED_DOMAIN_PALACE;

export function isZiweiDomainMapped(ziweiDomain: string, extended: ExtendedMap = ZIWEI_EXTENDED_DOMAIN_PALACE): boolean {
  return DOMAIN_TAXONOMY.some(({ commonDomain }) =>
    ziweiMethodDomains(commonDomain).includes(ziweiDomain) && ZIWEI_DOMAIN_PALACE[commonDomain] !== undefined)
    || Object.values(extended).some((palaces) => palaces !== undefined && Object.hasOwn(palaces, ziweiDomain));
}

/** True when the common domain has a reviewed Ziwei palace mapping (Phase 1a or extended). */
export function isZiweiCommonDomainMapped(commonDomain: CommonDomain, extended: ExtendedMap = ZIWEI_EXTENDED_DOMAIN_PALACE): boolean {
  return Object.hasOwn(ZIWEI_DOMAIN_PALACE, commonDomain) || Object.hasOwn(extended, commonDomain);
}

/**
 * True when a domain-analysis block's domain belongs to the given common domain: it is the
 * common domain itself, or one of the Ziwei method domains DOMAIN_TAXONOMY lists for it.
 */
export function ziweiDomainResolvesTo(domain: string, commonDomain: CommonDomain): boolean {
  return domain === commonDomain || ziweiMethodDomains(commonDomain).includes(domain);
}

/**
 * Target palaces a block of method domain `domain` must cite under `commonDomain`. An extended
 * method domain gives its one palace; the common domain itself gives every palace of that domain;
 * a Phase-1a domain keeps its single ZIWEI_DOMAIN_PALACE palace. Anything else is `[]` (no check).
 */
export function ziweiTargetPalaces(
  domain: string,
  commonDomain: CommonDomain,
  extended: ExtendedMap = ZIWEI_EXTENDED_DOMAIN_PALACE,
): readonly CanonicalId[] {
  const palaces = Object.hasOwn(extended, commonDomain) ? extended[commonDomain] : undefined;
  if (palaces !== undefined) {
    if (domain === commonDomain) return Object.values(palaces);
    return Object.hasOwn(palaces, domain) ? [palaces[domain]!] : [];
  }
  const palace = ZIWEI_DOMAIN_PALACE[commonDomain];
  return palace !== undefined && ziweiDomainResolvesTo(domain, commonDomain) ? [palace] : [];
}

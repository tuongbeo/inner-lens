import { parseCanonicalId, type CanonicalId } from "../standards/canonical-id.js";
import { DOMAIN_TAXONOMY, type CommonDomain } from "./domain-taxonomy.js";

/**
 * Reviewed Phase-1a Ziwei common-domain -> palace mapping (four domains). Health is tier 3;
 * family_social and property_mobility are mapped by ZIWEI_EXTENDED_DOMAIN_PALACE (Phase 2, wave 2a).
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
 * ZIWEI_DOMAIN_PALACE, which stays the untouched Phase-1a map. Wave 2a entries mirror
 * FAMILY_PROPERTY_PALACE_MAP of ziwei.method.family-property-domain.v1 (reviewed claim rule
 * ziwei.claim.family-property-domain.v1); the method-domain keys equal DOMAIN_TAXONOMY's Ziwei lists.
 */
export const ZIWEI_EXTENDED_DOMAIN_PALACE: Readonly<Partial<Record<CommonDomain, Readonly<Record<string, CanonicalId>>>>> = {
  family_social: {
    siblings: parseCanonicalId("ziwei.palace.siblings"),
    children: parseCanonicalId("ziwei.palace.children"),
    parents: parseCanonicalId("ziwei.palace.parents"),
    social: parseCanonicalId("ziwei.palace.friends"),
  },
  property_mobility: {
    mobility: parseCanonicalId("ziwei.palace.travel"),
    property: parseCanonicalId("ziwei.palace.property"),
  },
};

type ExtendedMap = typeof ZIWEI_EXTENDED_DOMAIN_PALACE;

/**
 * The extended branch matches a key of any common domain's extended map, not only the taxonomy list
 * of that domain; the shipped map's keys equal DOMAIN_TAXONOMY's Ziwei lists (pinned by tests), so
 * both readings agree.
 */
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

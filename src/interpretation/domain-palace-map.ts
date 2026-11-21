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

export function isZiweiDomainMapped(ziweiDomain: string): boolean {
  return DOMAIN_TAXONOMY.some(({ commonDomain }) =>
    ziweiMethodDomains(commonDomain).includes(ziweiDomain) && ZIWEI_DOMAIN_PALACE[commonDomain] !== undefined);
}

/**
 * True when a domain-analysis block's domain belongs to the given common domain: it is the
 * common domain itself, or one of the Ziwei method domains DOMAIN_TAXONOMY lists for it.
 */
export function ziweiDomainResolvesTo(domain: string, commonDomain: CommonDomain): boolean {
  return domain === commonDomain || ziweiMethodDomains(commonDomain).includes(domain);
}

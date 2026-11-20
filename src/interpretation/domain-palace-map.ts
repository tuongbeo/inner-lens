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

export function isZiweiDomainMapped(ziweiDomain: string): boolean {
  return DOMAIN_TAXONOMY.some((entry) =>
    (entry.methodDomains.ziwei ?? []).includes(ziweiDomain) && ZIWEI_DOMAIN_PALACE[entry.commonDomain] !== undefined);
}

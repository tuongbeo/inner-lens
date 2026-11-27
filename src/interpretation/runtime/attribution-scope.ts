import type { AttributionRecord } from "../../standards/types.js";
import type { CommonDomain } from "../domain-taxonomy.js";

/**
 * Positive topic mapping: career records are always in scope; relationship records only for the
 * relationship_partnership domain. Any other (future) topic is out of scope until mapped here.
 */
export function attributionRecordInScope(record: Pick<AttributionRecord, "topic">, commonDomain: CommonDomain | undefined): boolean {
  return record.topic === "relationship" ? commonDomain === "relationship_partnership" : record.topic === "career";
}

/**
 * Method cards planned only for some common domains, keyed by card id (spec I2, enforced
 * server-side; the validator re-prepares, so citing an out-of-scope card is METHOD_SCHOOL_MISMATCH).
 * Explicit on purpose: career cards are attribution-flagged too and are never dropped. Wave 2a adds
 * the family/property extension card, planned only for family_social and property_mobility; wave 2c adds
 * the Bazi family card, planned only for family_social.
 */
const DOMAIN_SCOPED_METHOD_CARDS: ReadonlyMap<string, ReadonlySet<CommonDomain>> = new Map<string, ReadonlySet<CommonDomain>>([
  ["ziwei.method.relationship-attribution.v1", new Set<CommonDomain>(["relationship_partnership"])],
  ["bazi.method.relationship-attribution.v1", new Set<CommonDomain>(["relationship_partnership"])],
  ["ziwei.method.family-property-domain.v1", new Set<CommonDomain>(["family_social", "property_mobility"])],
  // Wave 2c (whole-branch review I1): the unavailable Bazi family card is planned only for family_social, so
  // it adds no plan entry or "is unavailable" scaffold line to any other Bazi reading.
  ["bazi.method.family-structure.v1", new Set<CommonDomain>(["family_social"])],
  // Wave 2b: the closed-block card (in the manifest as unavailable since Task 5; the plan carries it only for inner_life_leisure).
  ["ziwei.method.inner-life-structure.v1", new Set<CommonDomain>(["inner_life_leisure"])],
]);

/** False for a domain-scoped card outside its domains (undefined included); true for every other card. */
export function cardInScope(methodCardId: string, commonDomain: CommonDomain | undefined): boolean {
  const domains = DOMAIN_SCOPED_METHOD_CARDS.get(methodCardId);
  return domains === undefined || (commonDomain !== undefined && domains.has(commonDomain));
}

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
 * Method cards that exist only for the relationship_partnership domain (spec I2, enforced
 * server-side). Explicit on purpose: career cards are attribution-flagged too and are never dropped.
 */
const RELATIONSHIP_ONLY_METHOD_CARD_IDS: ReadonlySet<string> = new Set([
  "ziwei.method.relationship-attribution.v1",
  "bazi.method.relationship-attribution.v1",
]);

/** False for a relationship-only card outside relationship_partnership (undefined included); true for every other card. */
export function cardInScope(methodCardId: string, commonDomain: CommonDomain | undefined): boolean {
  return !RELATIONSHIP_ONLY_METHOD_CARD_IDS.has(methodCardId) || commonDomain === "relationship_partnership";
}

import type { AttributionRecord } from "../../standards/types.js";
import type { CommonDomain } from "../domain-taxonomy.js";

/**
 * Positive topic mapping: career records are always in scope; relationship records only for the
 * relationship_partnership domain. Any other (future) topic is out of scope until mapped here.
 */
export function attributionRecordInScope(record: Pick<AttributionRecord, "topic">, commonDomain: CommonDomain | undefined): boolean {
  return record.topic === "relationship" ? commonDomain === "relationship_partnership" : record.topic === "career";
}

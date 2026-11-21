import type { AttributionRecord } from "../../standards/types.js";
import type { CommonDomain } from "../domain-taxonomy.js";

/** Career records are always in scope; relationship records only for the relationship_partnership domain. */
export function attributionRecordInScope(record: Pick<AttributionRecord, "topic">, commonDomain: CommonDomain | undefined): boolean {
  return record.topic === "career" || commonDomain === "relationship_partnership";
}

import { createHash } from "node:crypto";
import type { AttributionRecord } from "./types.js";

function stable(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stable);
  if (typeof value !== "object" || value === null) return value;
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .filter(([, child]) => child !== undefined)
      .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
      .map(([key, child]) => [key, stable(child)]),
  );
}

/**
 * sha256 hex of the stable JSON (keys sorted recursively) of the two reader-facing layers.
 * An approving review pins this digest so later edits to either layer invalidate the approval.
 */
export function reviewedTextDigest(record: Pick<AttributionRecord, "attributionText" | "attributionDetail">): string {
  const json = JSON.stringify(stable({ attributionText: record.attributionText, attributionDetail: record.attributionDetail }));
  return createHash("sha256").update(json).digest("hex");
}

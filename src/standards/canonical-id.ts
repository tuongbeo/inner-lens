import type { InsightSystem } from "../core/contracts.js";

export type CanonicalId = string & { readonly __canonicalId: unique symbol };

const CANONICAL_ID = /^(common|bazi|ziwei|liuyao)\.[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)+$/;

export function isCanonicalId(value: unknown): value is CanonicalId {
  return typeof value === "string" && CANONICAL_ID.test(value);
}

export function parseCanonicalId(value: string): CanonicalId {
  if (!isCanonicalId(value)) throw new Error(`Invalid canonical ID: ${value}`);
  return value as CanonicalId;
}

export function makeCanonicalId(system: InsightSystem | "common", kind: string, slug: string): CanonicalId {
  return parseCanonicalId(`${system}.${kind}.${slug}`);
}

import type { AttributionRecord } from "../types.js";

export interface AttributionCatalogSourceInfo {
  title: string;
  citeAs: string[];
  lineageGroup: string;
}

export const attributionCatalogData = {
  "records": [],
  "sources": {},
  "version": 1
} as unknown as {
  version: 1;
  records: readonly AttributionRecord[];
  sources: Record<string, AttributionCatalogSourceInfo>;
};

export type AttributionCatalogData = typeof attributionCatalogData;

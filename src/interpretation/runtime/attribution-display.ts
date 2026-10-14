import type { InterpretationReportV2 } from "../../reports/v2-types.js";
import type { AttributionCatalogData } from "../../standards/generated/attribution-catalog.js";
import type { AttributionRecord } from "../../standards/types.js";
import { copyAttributionDetail } from "./attribution-matcher.js";
import type { AttributionDisplay } from "./contracts.js";
import { reportEvidenceReferences } from "./report-evidence.js";

/** Fixed reader-facing badges (plan Global Constraints), keyed by `readingContract.language`. */
export const ATTRIBUTION_DISPLAY_BADGES = Object.freeze({
  vi: Object.freeze({ always: "Theo cổ thư", singleSource: "Chưa có nguồn độc lập thứ hai", exploratory: "Mức thăm dò, độ tin cậy thấp" }),
  en: Object.freeze({ always: "Per classical text", singleSource: "No independent second source", exploratory: "Exploratory, low confidence" }),
} as const);

function badgesFor(record: AttributionRecord, language: "vi" | "en"): string[] {
  const labels = ATTRIBUTION_DISPLAY_BADGES[language];
  return record.concordance === "single-source"
    ? [labels.always, labels.singleSource, labels.exploratory]
    : [labels.always];
}

/**
 * Builds the reader-facing displays for a validated report: one entry per distinct `attributionId`
 * cited on any evidence reference, in first-citation order, for catalog records whose concordance is
 * `agree` or `single-source`. Content depends only on the catalog and the cited ids, never on the
 * report's prose; ids missing from the catalog and `partial` / `conflict` records produce nothing.
 */
export function buildAttributionDisplays(
  report: { readingContract: { language: "vi" | "en" } } & Record<string, unknown>,
  catalog: AttributionCatalogData,
): AttributionDisplay[] {
  const language = report.readingContract.language;
  const records = new Map(catalog.records.map((record) => [record.id as string, record]));
  const seen = new Set<string>();
  const displays: AttributionDisplay[] = [];
  for (const reference of reportEvidenceReferences(report as unknown as InterpretationReportV2)) {
    const attributionId = reference.evidence.attributionId;
    if (attributionId === undefined || seen.has(attributionId)) continue;
    seen.add(attributionId);
    const record = records.get(attributionId);
    if (record === undefined || (record.concordance !== "agree" && record.concordance !== "single-source")) continue;
    displays.push({
      attributionId: record.id,
      concordance: record.concordance,
      short: record.attributionText,
      ...(record.attributionDetail === undefined ? {} : { detail: copyAttributionDetail(record.attributionDetail) }),
      badges: badgesFor(record, language),
    });
  }
  return displays;
}

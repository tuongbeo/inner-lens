import type { InsightSystem } from "../../core/contracts.js";
import type { ReadingContractV2 } from "../../reports/v2-types.js";
import { isZiweiCommonDomainMapped } from "../domain-palace-map.js";
import type { CommonDomain } from "../domain-taxonomy.js";

type Lang = ReadingContractV2["language"];

const STRUCTURE_ONLY = Object.freeze({
  vi: "Chỉ mô tả cấu trúc trong lá số; không kết luận về sự kiện hay kết quả trong đời sống.",
  en: "Only the chart structure is described; no conclusion about life events or outcomes.",
} as const satisfies Record<Lang, string>);

/** Mandatory per-domain limitation copy for the domains that carry a quality ceiling. */
export const DOMAIN_LIMITATIONS: Readonly<Partial<Record<CommonDomain, Readonly<Record<Lang, string>>>>> = Object.freeze({
  health_vitality: Object.freeze({
    vi: "Chỉ liệt kê dữ kiện đã tính; không đánh giá sức khỏe, bệnh tật, hồi phục hay thời điểm, và không thay thế ý kiến của bác sĩ.",
    en: "Only calculated facts are listed; no assessment of health, illness, recovery or timing, and this does not replace a doctor's advice.",
  }),
  wealth_resources: Object.freeze({
    vi: "Chỉ mô tả cấu trúc trong lá số; không kết luận về thu nhập, đầu tư, được mất hay thời điểm, và không thay thế tư vấn tài chính.",
    en: "Only the chart structure is described; no conclusion about income, investment, gain or loss, or timing, and this does not replace financial advice.",
  }),
  family_social: STRUCTURE_ONLY,
  property_mobility: STRUCTURE_ONLY,
  // Wave 2b: block-level limitation L, kept verbatim equal to the closed block's text (design section 3).
  inner_life_leisure: Object.freeze({
    vi: "Chỉ liệt kê dữ kiện cấu trúc của một cung; không kết luận về cảm xúc, tâm lý, sức khỏe, may rủi, quyết định hay người khác, và không thay thế chuyên gia.",
    en: "Only the structural facts of one palace are listed; no conclusion about emotions, psychology, health, luck, decisions or other people, and this does not replace a professional.",
  }),
});

export const MAPPING_REVIEW_LIMITATION = Object.freeze({
  vi: "Mapping cung–lĩnh vực được đối chiếu và review bằng AI, chưa có chuyên gia con người thẩm định.",
  en: "The palace-to-domain mapping was cross-checked and reviewed by AI only; no human expert has reviewed it.",
} as const satisfies Record<Lang, string>);

export const BAZI_DOMAIN_UNAVAILABLE_LIMITATION: Readonly<Record<Lang, string>> = Object.freeze({
  vi: "Chưa có cấu trúc Bát Tự đã review cho lĩnh vực này; chỉ có dữ kiện đã tính.",
  en: "No reviewed Bazi structure exists for this domain yet; only calculated facts are available.",
} as const satisfies Record<Lang, string>);

/** Domains with no reviewed Bazi structure. Task 20 removes `family_social` from this set. */
const BAZI_UNAVAILABLE_COMMON_DOMAINS: ReadonlySet<CommonDomain> = new Set<CommonDomain>([
  "property_mobility",
  "family_social",
  "inner_life_leisure",
]);

/** Limitations a report must carry for the contract's common domain; `[]` when none is set. */
export function domainLimitations(system: InsightSystem, contract: ReadingContractV2): string[] {
  const { commonDomain, language } = contract;
  if (commonDomain === undefined) return [];
  const lines: string[] = [];
  const domainLine = DOMAIN_LIMITATIONS[commonDomain]?.[language];
  if (domainLine !== undefined) lines.push(domainLine);
  if (system === "ziwei" && isZiweiCommonDomainMapped(commonDomain)) {
    lines.push(MAPPING_REVIEW_LIMITATION[language]);
  }
  if (system === "bazi" && BAZI_UNAVAILABLE_COMMON_DOMAINS.has(commonDomain)) {
    lines.push(BAZI_DOMAIN_UNAVAILABLE_LIMITATION[language]);
  }
  return lines;
}

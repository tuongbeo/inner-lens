import type { InsightSystem } from "../../core/contracts.js";
import type { ReadingContractV2 } from "../../reports/v2-types.js";
import { ZIWEI_DOMAIN_PALACE } from "../domain-palace-map.js";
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
});

export const MAPPING_REVIEW_LIMITATION = Object.freeze({
  vi: "Mapping cung–lĩnh vực được đối chiếu và review bằng AI, chưa có chuyên gia con người thẩm định.",
  en: "The palace-to-domain mapping was cross-checked and reviewed by AI only; no human expert has reviewed it.",
} as const satisfies Record<Lang, string>);

/** Limitations a report must carry for the contract's common domain; `[]` when none is set. */
export function domainLimitations(system: InsightSystem, contract: ReadingContractV2): string[] {
  const { commonDomain, language } = contract;
  if (commonDomain === undefined) return [];
  const lines: string[] = [];
  const domainLine = DOMAIN_LIMITATIONS[commonDomain]?.[language];
  if (domainLine !== undefined) lines.push(domainLine);
  if (system === "ziwei" && Object.hasOwn(ZIWEI_DOMAIN_PALACE, commonDomain)) {
    lines.push(MAPPING_REVIEW_LIMITATION[language]);
  }
  return lines;
}

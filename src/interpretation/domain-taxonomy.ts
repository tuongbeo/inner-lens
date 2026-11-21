import type { InsightSystem } from "../core/contracts.js";

/** Alias of the existing cross-system InsightSystem type (src/core/contracts.ts), so this taxonomy never drifts from the system identifiers the rest of the codebase already uses. */
export type MethodId = InsightSystem;

export type CommonDomain =
  | "self_operating_style" | "career_authority" | "wealth_resources" | "relationship_partnership"
  | "health_vitality" | "family_social" | "property_mobility" | "specific_decision_event";

export interface DomainTaxonomyEntry {
  commonDomain: CommonDomain;
  methodDomains: Partial<Record<MethodId, readonly string[]>>;
}

/**
 * Liuyao has no fixed per-topic domain — its only topic-carrying section is "application-line"
 * (the keyword-matched candidate lines from liuyao-brief.ts), so every question-specific common
 * domain routes to it. "specific_decision_event" is the one common domain where Liuyao's full
 * structural domain set applies, since that is Liuyao's own primary strength (IL-TIF §10.6).
 */
export const DOMAIN_TAXONOMY: readonly DomainTaxonomyEntry[] = [
  { commonDomain: "self_operating_style", methodDomains: { bazi: ["character"], ziwei: ["life"] } },
  { commonDomain: "career_authority", methodDomains: { bazi: ["career"], ziwei: ["career"], liuyao: ["application-line"] } },
  { commonDomain: "wealth_resources", methodDomains: { bazi: ["wealth"], ziwei: ["wealth"], liuyao: ["application-line"] } },
  { commonDomain: "relationship_partnership", methodDomains: { bazi: ["relationship"], ziwei: ["relationship"], liuyao: ["application-line"] } },
  { commonDomain: "health_vitality", methodDomains: { bazi: ["wellbeing"], ziwei: ["health"] } },
  { commonDomain: "family_social", methodDomains: { ziwei: ["social"], liuyao: ["application-line"] } },
  // Ziwei maps `mobility` (Thiên Di) only; Điền Trạch mapping is deferred to Phase 2 (spec section 11).
  { commonDomain: "property_mobility", methodDomains: { ziwei: ["mobility"], liuyao: ["application-line"] } },
  { commonDomain: "specific_decision_event", methodDomains: { liuyao: ["world-response", "changing-lines", "hexagram-transformation", "application-line"] } },
];

export interface MethodRouterEntry {
  category: string;
  primaryMethods: MethodId[];
  secondaryMethods?: MethodId[];
  guidance: string;
}

/** Static encoding of IL-TIF §11.1's method-routing table. */
export const METHOD_ROUTER: readonly MethodRouterEntry[] = [
  { category: "identity_and_fit", primaryMethods: ["bazi", "ziwei"],
    guidance: "Câu hỏi kiểu \"tôi là người như thế nào, phù hợp môi trường nào\" — dùng Bát Tự và/hoặc Tử Vi." },
  { category: "long_term_career", primaryMethods: ["bazi", "ziwei"],
    guidance: "Sự nghiệp dài hạn và các giai đoạn lớn — dùng Bát Tự và/hoặc Tử Vi." },
  { category: "annual_activation", primaryMethods: ["bazi", "ziwei"],
    guidance: "Năm tới lĩnh vực nào được kích hoạt — dùng Bát Tự và/hoặc Tử Vi với đại vận/lưu niên." },
  { category: "specific_decision", primaryMethods: ["liuyao"], secondaryMethods: ["bazi", "ziwei"],
    guidance: "Có nên nhận một lựa chọn cụ thể hay không — dùng Lục Hào; Bát Tự/Tử Vi chỉ làm bối cảnh chiến lược." },
  { category: "relationship_progress", primaryMethods: ["liuyao"], secondaryMethods: ["bazi", "ziwei"],
    guidance: "Một mối quan hệ hiện tại có tiến triển không — Lục Hào cho tình huống hiện tại; Bát Tự/Tử Vi cho mô hình dài hạn." },
  { category: "choose_between_alternatives", primaryMethods: ["liuyao"],
    guidance: "Chọn giữa hai phương án cụ thể — dùng Lục Hào sau khi định nghĩa rõ các phương án." },
  { category: "general_wellbeing", primaryMethods: ["bazi", "ziwei"],
    guidance: "Sức khỏe tổng quát — chỉ chủ đề wellness mang tính biểu tượng, không chẩn đoán." },
];

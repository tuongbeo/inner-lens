/**
 * Shared bilingual (vi/en) label table and HTML-escaping primitive for the
 * authoritative interpretation report renderer
 * (`src/presentation/report-renderer.ts`, consumed both by the live MCP
 * widget resource and by the standalone `renderInterpretationReport`
 * export). Only UI chrome lives here -- canonical IDs, source locators, and
 * user-supplied names always flow through untranslated.
 */

export type ReportLocale = "vi" | "en";

export interface ReportLabels {
  documentTitle: string;
  brand: string;
  skipLink: string;
  title: string;
  factsOnlyTitle: string;
  verifiedFactsBanner: string;
  repairTitle: string;
  repairNote: string;
  unavailableTitle: string;
  unavailableNote: string;
  status: string;
  statusValidated: string;
  digest: string;
  schema: string;
  system: string;
  calculation: string;
  school: string;
  confidence: string;
  request: string;
  language: string;
  target: string;
  noTarget: string;
  subject: string;
  timeBasis: string;
  unavailableValue: string;
  structuralDiagnosis: string;
  domainAnalysis: string;
  timeline: string;
  scenarios: string;
  actions: string;
  limitations: string;
  factGroups: string;
  support: string;
  mechanism: string;
  favorable: string;
  adverse: string;
  conditions: string;
  signals: string;
  limits: string;
  audit: string;
  attribution: string;
  attrDetailSummary: string;
  attrScope: string;
  attrMachine: string;
  attrVariants: string;
  attrLimits: string;
  claimIds: string;
}

const vi: ReportLabels = {
  documentTitle: "Inner Lens · Báo cáo diễn giải",
  brand: "內 · Inner Lens",
  skipLink: "Đi tới nội dung báo cáo",
  title: "Báo cáo diễn giải đã xác thực",
  factsOnlyTitle: "Chỉ hiển thị dữ kiện đã tính",
  // Exact safety-banner text: never touch a rejected candidate, show only verified facts.
  verifiedFactsBanner: "Chỉ hiển thị dữ kiện đã xác minh",
  repairTitle: "Báo cáo cần được sửa một lần",
  repairNote: "Chưa có báo cáo hoặc dữ kiện thay thế để hiển thị.",
  unavailableTitle: "Báo cáo không khả dụng",
  unavailableNote: "Không thể xác thực báo cáo cho dữ liệu này.",
  status: "Trạng thái xác thực",
  statusValidated: "Đã xác thực",
  digest: "Mã kiểm chứng",
  schema: "Phiên bản báo cáo",
  system: "Hệ thống",
  calculation: "Phiên bản tính toán",
  school: "Trường phái",
  confidence: "Độ tin cậy đầu vào",
  request: "Loại yêu cầu",
  language: "Ngôn ngữ",
  target: "Mục tiêu thời gian",
  noTarget: "Không có mục tiêu thời gian",
  subject: "Đương số",
  timeBasis: "Cơ sở thời gian",
  unavailableValue: "Không khả dụng",
  structuralDiagnosis: "Chẩn đoán cấu trúc",
  domainAnalysis: "Phân tích lĩnh vực",
  timeline: "Dòng thời gian",
  scenarios: "Các kịch bản",
  actions: "Ba hành động phản tư",
  limitations: "Cơ sở và giới hạn",
  factGroups: "Nhóm dữ kiện chuẩn",
  support: "Mức hỗ trợ",
  mechanism: "Cơ chế được báo cáo",
  favorable: "Biểu hiện thuận",
  adverse: "Biểu hiện nghịch",
  conditions: "Điều kiện kích hoạt",
  signals: "Tín hiệu quan sát",
  limits: "Giới hạn",
  audit: "Chi tiết kiểm chứng",
  attribution: "Theo cổ thư",
  attrDetailSummary: "Chi tiết nguồn",
  attrScope: "Phạm vi đã tra",
  attrMachine: "Máy kiểm gì và không kiểm gì",
  attrVariants: "Chữ khác",
  attrLimits: "Giới hạn",
  claimIds: "Mã tuyên bố liên kết",
};

const en: ReportLabels = {
  documentTitle: "Inner Lens · Interpretation report",
  brand: "內 · Inner Lens",
  skipLink: "Skip to report content",
  title: "Validated interpretation report",
  factsOnlyTitle: "Calculated facts only",
  verifiedFactsBanner: "Only verified facts are shown.",
  repairTitle: "The report needs one repair",
  repairNote: "No report or fallback facts are available to display.",
  unavailableTitle: "Report unavailable",
  unavailableNote: "This report could not be validated.",
  status: "Validation status",
  statusValidated: "Validated",
  digest: "Calculation digest",
  schema: "Report version",
  system: "System",
  calculation: "Calculation version",
  school: "School",
  confidence: "Input confidence",
  request: "Request type",
  language: "Language",
  target: "Time target",
  noTarget: "No time target",
  subject: "Subject",
  timeBasis: "Time basis",
  unavailableValue: "Unavailable",
  structuralDiagnosis: "Structural diagnosis",
  domainAnalysis: "Domain analysis",
  timeline: "Timeline",
  scenarios: "Scenarios",
  actions: "Three reflective actions",
  limitations: "Basis and limitations",
  factGroups: "Canonical fact groups",
  support: "Support level",
  mechanism: "Reported mechanism",
  favorable: "Favorable expression",
  adverse: "Adverse expression",
  conditions: "Activation conditions",
  signals: "Observable signals",
  limits: "Limitations",
  audit: "Audit details",
  attribution: "Per classical text",
  attrDetailSummary: "Source detail",
  attrScope: "Searched scope",
  attrMachine: "What the machine checks and does not check",
  attrVariants: "Textual variants",
  attrLimits: "Limits",
  claimIds: "Linked claim IDs",
};

export const REPORT_LABELS: Record<ReportLocale, ReportLabels> = { vi, en };

export function resolveReportLocale(locale: unknown): ReportLocale {
  return locale === "en" ? "en" : "vi";
}

const ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  "\"": "&quot;",
  "'": "&#39;",
};

/**
 * The only text-insertion primitive the renderer uses. Every dynamic value
 * (claim text, user-supplied names, canonical IDs) is routed through this
 * before it reaches the returned HTML string, so nothing interpolated can
 * ever be parsed back out as markup.
 */
export function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value).replace(/[&<>"']/g, (char) => ESCAPE_MAP[char] ?? char);
}

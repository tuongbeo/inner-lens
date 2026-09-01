import { normalizeForMatching } from "../text/normalize.js";
import { createLiuyaoPresentationProfile } from "../presentation/liuyao-profile.js";
import { PROHIBITED_CERTAINTY_CATEGORIES, type Overview, type OverviewEvidence, type OverviewSection } from "./overview.js";

export const LIUYAO_REQUIRED_DOMAINS = ["world-response", "changing-lines", "hexagram-transformation", "application-line"] as const;
export type LiuyaoDomain = (typeof LIUYAO_REQUIRED_DOMAINS)[number];

type UnknownRecord = Record<string, unknown>;

function record(value: unknown, label: string): UnknownRecord {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`Invalid Liuyao profile: ${label} is missing.`);
  return value as UnknownRecord;
}
function string(value: unknown, label: string): string {
  if (typeof value !== "string" || !value.trim()) throw new Error(`Invalid Liuyao profile: ${label} is missing.`);
  return value;
}
function text(value: unknown): string { return typeof value === "string" ? value : ""; }
function num(value: unknown): number { return typeof value === "number" ? value : 0; }

interface NaJiaLike { stem?: unknown; branch?: unknown }
interface LineLike { position?: unknown; liuQin?: unknown; changing?: unknown; isShi?: unknown; isYing?: unknown; naJia?: unknown }
interface HexagramLike { kingWenNumber?: unknown; nameHanViet?: unknown }

const SCHOOL_DECLARATION = "Nạp Giáp, Lục Thân và Thế/Ứng được tính theo phép Kinh Phòng (Jing Fang) tiêu chuẩn; khi có thời điểm gieo quẻ, kết quả còn tính Can Chi, Lục Thú, Tuần Không và trạng thái vượng suy nguyệt/nhật độc lập.";

function lineSummary(line: LineLike): string {
  const naJia = record(line.naJia, "line naJia") as NaJiaLike;
  return `${text(naJia.stem)}${text(naJia.branch)} ${text(line.liuQin)}${line.changing === true ? " (động)" : ""}`;
}

function lineEvidence(line: LineLike, idPrefix: string): OverviewEvidence {
  const position = num(line.position);
  return { id: `${idPrefix}.${position}`, kind: "line", anchor: `position-${position}`, value: lineSummary(line) };
}

function hexagramEvidence(hexagram: HexagramLike, anchor: "primary" | "changed"): OverviewEvidence {
  return { id: `hexagram.${anchor}`, kind: "hexagram", anchor, value: `#${num(hexagram.kingWenNumber)} ${text(hexagram.nameHanViet)}` };
}

const KEYWORD_TO_LIU_QIN: ReadonlyArray<{ keywords: readonly string[]; liuQin: readonly string[] }> = [
  { keywords: ["công việc", "sự nghiệp", "thăng chức", "xin việc", "đi làm"], liuQin: ["Quan Quỷ"] },
  { keywords: ["tiền bạc", "tài chính", "kinh doanh", "đầu tư", "buôn bán"], liuQin: ["Thê Tài"] },
  { keywords: ["hôn nhân", "kết hôn", "người yêu", "vợ chồng", "tình cảm"], liuQin: ["Thê Tài", "Quan Quỷ"] },
  { keywords: ["sức khỏe", "bệnh tật", "khám bệnh"], liuQin: ["Quan Quỷ"] },
  { keywords: ["cha mẹ", "giấy tờ", "xe cộ", "nhà cửa", "hợp đồng", "học hành", "thi cử"], liuQin: ["Phụ Mẫu"] },
  { keywords: ["con cái"], liuQin: ["Tử Tôn"] },
  { keywords: ["anh em", "bạn bè", "đối thủ", "cạnh tranh"], liuQin: ["Huynh Đệ"] },
];

// Keyword matching here is a loose substring match over a fully space/diacritic-stripped
// normalized form (via normalizeForMatching), so it can produce false positives across word
// boundaries (e.g. an unrelated compound word that happens to contain a keyword as a
// substring). This is acceptable because the section is already labeled non-authoritative
// in its `note` field.
// KEYWORD_TO_LIU_QIN never changes at runtime, so its keywords are normalized once here at
// module load rather than on every matchLiuQinCategories call.
const NORMALIZED_KEYWORD_TO_LIU_QIN: ReadonlyArray<{ normalizedKeywords: readonly string[]; liuQin: readonly string[] }> =
  KEYWORD_TO_LIU_QIN.map((entry) => ({
    normalizedKeywords: entry.keywords.map((keyword) => normalizeForMatching(keyword)),
    liuQin: entry.liuQin,
  }));

function matchLiuQinCategories(question: string): string[] {
  const normalizedQuestion = normalizeForMatching(question);
  const matched = new Set<string>();
  for (const entry of NORMALIZED_KEYWORD_TO_LIU_QIN) {
    if (entry.normalizedKeywords.some((keyword) => normalizedQuestion.includes(keyword))) {
      entry.liuQin.forEach((category) => matched.add(category));
    }
  }
  return [...matched];
}

const prompts: Record<LiuyaoDomain, string> = {
  "world-response": "Có thể dùng dữ kiện Thế/Ứng để suy ngẫm về vị trí của bản thân và đối tượng liên quan trong tình huống này.",
  "changing-lines": "Có thể dùng các hào động để suy ngẫm về những điểm đang biến chuyển trong tình huống.",
  "hexagram-transformation": "Có thể dùng sự chuyển dịch từ quẻ chủ sang quẻ biến để phản tư về xu hướng phát triển.",
  "application-line": "Chỉ là gợi ý từ khóa, không xác thực; cân nhắc cùng với các dữ kiện khác của quẻ.",
};

/** Builds a fact-only brief. The application-line hint is a keyword heuristic, never an authoritative reading. */
export function createLiuyaoInterpretationBrief(rawProfile: unknown, suppliedSubject?: string): Overview<LiuyaoDomain> {
  if (!rawProfile || typeof rawProfile !== "object") throw new Error("A complete Liuyao rawProfile is required for interpretation.");
  const profile = createLiuyaoPresentationProfile(rawProfile, suppliedSubject) as { lines?: unknown; primary?: unknown; changed?: unknown; question?: unknown; subjectName?: unknown };
  if (!Array.isArray(profile.lines) || profile.lines.length !== 6) throw new Error("A complete six-line Liuyao rawProfile is required for interpretation.");
  const lines = profile.lines as LineLike[];
  const primary = record(profile.primary, "primary") as HexagramLike;
  const question = string(profile.question, "question");

  const worldLine = lines.find((line) => line.isShi === true);
  const responseLine = lines.find((line) => line.isYing === true);
  if (!worldLine || !responseLine) throw new Error("A Liuyao rawProfile with a marked World (Thế) and Response (Ứng) line is required for interpretation.");
  const worldResponseEvidence: OverviewEvidence[] = [
    lineEvidence(worldLine, "line.world"),
    lineEvidence(responseLine, "line.response"),
  ];

  const changingLinesEvidence = lines.filter((line) => line.changing === true).map((line) => lineEvidence(line, "line.changing"));

  const hexagramTransformationEvidence: OverviewEvidence[] = [hexagramEvidence(primary, "primary")];
  if (profile.changed) hexagramTransformationEvidence.push(hexagramEvidence(record(profile.changed, "changed") as HexagramLike, "changed"));

  const matchedCategories = matchLiuQinCategories(question);
  const candidateLines = lines.filter((line) => matchedCategories.includes(text(line.liuQin)));
  const applicationLineEvidence = candidateLines.map((line) => lineEvidence(line, "line.candidate"));
  const applicationLineNote = matchedCategories.length
    ? `keyword-heuristic-not-authoritative: matched ${matchedCategories.join(", ")}`
    : "keyword-heuristic-not-authoritative: no keyword match for this question";

  const sections: OverviewSection<LiuyaoDomain>[] = [
    { domain: "world-response", evidence: worldResponseEvidence, mechanism: "interpretation-rule-not-yet-sourced",
      allowedMeaning: { prompt: prompts["world-response"], conditional: true, prohibitedCertaintyCategories: PROHIBITED_CERTAINTY_CATEGORIES } },
    { domain: "changing-lines", evidence: changingLinesEvidence, mechanism: "interpretation-rule-not-yet-sourced",
      allowedMeaning: { prompt: prompts["changing-lines"], conditional: true, prohibitedCertaintyCategories: PROHIBITED_CERTAINTY_CATEGORIES } },
    { domain: "hexagram-transformation", evidence: hexagramTransformationEvidence, mechanism: "interpretation-rule-not-yet-sourced",
      allowedMeaning: { prompt: prompts["hexagram-transformation"], conditional: true, prohibitedCertaintyCategories: PROHIBITED_CERTAINTY_CATEGORIES } },
    { domain: "application-line", evidence: applicationLineEvidence, mechanism: "interpretation-rule-not-yet-sourced",
      allowedMeaning: { prompt: prompts["application-line"], conditional: true, prohibitedCertaintyCategories: PROHIBITED_CERTAINTY_CATEGORIES },
      note: applicationLineNote },
  ];

  const subject = suppliedSubject?.trim() || text(profile.subjectName).trim();
  return {
    kind: "liuyao-overview",
    schoolDeclaration: SCHOOL_DECLARATION,
    subjectLabel: subject || "Đương số (chưa cung cấp tên)",
    requiredDomains: LIUYAO_REQUIRED_DOMAINS, requiredActionCount: 3, contextScope: "current-conversation-only",
    disclaimer: "Lục Hào là khung diễn giải truyền thống để tự phản tư, không được khoa học xác nhận và không thay thế tư vấn y khoa, pháp lý, tài chính hay an toàn.",
    sections,
  };
}

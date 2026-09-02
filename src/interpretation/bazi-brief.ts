import { PROHIBITED_CERTAINTY_CATEGORIES, type Overview, type OverviewEvidence, type OverviewSection } from "./overview.js";

export const BAZI_REQUIRED_DOMAINS = ["character", "career", "wealth", "relationship", "wellbeing"] as const;
export type BaziDomain = (typeof BAZI_REQUIRED_DOMAINS)[number];

type UnknownRecord = Record<string, unknown>;

function record(value: unknown, label: string): UnknownRecord {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`Invalid Bazi profile: ${label} is missing.`);
  return value as UnknownRecord;
}
function string(value: unknown, label: string): string {
  if (typeof value !== "string" || !value.trim()) throw new Error(`Invalid Bazi profile: ${label} is missing.`);
  return value;
}
function text(value: unknown): string { return typeof value === "string" ? value : ""; }

interface HiddenStemLike { stem?: unknown; tenGod?: unknown }
interface PillarLike { stem?: unknown; branch?: unknown; tenGod?: unknown; hiddenStems?: unknown }

const PILLAR_NAMES = ["year", "month", "day", "hour"] as const;
const PEER_TEN_GODS = new Set(["比肩", "劫财"]);
const OFFICER_TEN_GODS = new Set(["正官", "七杀"]);
const WEALTH_TEN_GODS = new Set(["正财", "偏财"]);

const SCHOOL_DECLARATION = "Thập Thần, tàng can và Ngũ Hành được tính theo quy ước Tử Bình chuẩn qua thư viện lunar-typescript đã ghim phiên bản; chưa khai báo trường phái Dụng Thần cụ thể (格局/扶抑/调候/通关).";

function tenGodOccurrences(fourPillars: UnknownRecord, matchSet: Set<string>, idPrefix: string): OverviewEvidence[] {
  const evidence: OverviewEvidence[] = [];
  for (const pillarName of PILLAR_NAMES) {
    const pillar = record(fourPillars[pillarName], `${pillarName} pillar`) as PillarLike;
    const stemTenGod = text(pillar.tenGod);
    if (matchSet.has(stemTenGod)) {
      evidence.push({ id: `${idPrefix}.${pillarName}.stem`, kind: "ten-god", anchor: pillarName, value: `${text(pillar.stem)}:${stemTenGod}` });
    }
    const hiddenStems = Array.isArray(pillar.hiddenStems) ? pillar.hiddenStems : [];
    hiddenStems.forEach((entry, index) => {
      const hidden = record(entry, `${pillarName} hidden stem`) as HiddenStemLike;
      const hiddenTenGod = text(hidden.tenGod);
      if (matchSet.has(hiddenTenGod)) {
        evidence.push({ id: `${idPrefix}.${pillarName}.hidden.${index}`, kind: "ten-god", anchor: pillarName, value: `${text(hidden.stem)}:${hiddenTenGod}` });
      }
    });
  }
  return evidence;
}

const prompts: Record<BaziDomain, string> = {
  character: "Có thể dùng dữ kiện Nhật Chủ và Tỷ/Kiếp để suy ngẫm về cách đương số nhìn nhận bản thân.",
  career: "Có thể dùng dữ kiện Quan Sát để đặt câu hỏi về môi trường làm việc phù hợp.",
  wealth: "Có thể dùng dữ kiện Tài Tinh để suy ngẫm về thói quen nguồn lực.",
  relationship: "Có thể dùng dữ kiện trụ Ngày và Tài/Quan Tinh tương ứng để phản tư về nhu cầu trong quan hệ.",
  wellbeing: "Chỉ dùng tỷ lệ Ngũ Hành như gợi ý phản tư, không phải chẩn đoán y khoa.",
};

/** Builds a fact-only brief. It deliberately does not score day-master strength or label element balance. */
export function createBaziInterpretationBrief(rawProfile: unknown, suppliedSubject?: string): Overview<BaziDomain> {
  if (!rawProfile || typeof rawProfile !== "object") throw new Error("A complete Bazi rawProfile is required for interpretation.");
  const root = rawProfile as { schemaVersion?: unknown; display?: unknown; fourPillars?: unknown; fiveElementsCount?: unknown; dayMaster?: unknown; input?: { subjectName?: unknown; gender?: unknown } };
  const profile = root.schemaVersion === "omds.bazi-profile.v1"
    ? record(record(root.display, "display").presentation, "display.presentation") as typeof root
    : root;
  const fourPillars = record(profile.fourPillars, "fourPillars");
  const fiveElementsCount = record(profile.fiveElementsCount, "fiveElementsCount") as unknown as Record<string, number>;
  const dayMaster = string(profile.dayMaster, "dayMaster");
  const gender = profile.input?.gender;
  if (gender !== "M" && gender !== "F") throw new Error("A Bazi rawProfile with input.gender M or F is required for interpretation.");
  const dayPillar = record(fourPillars.day, "day pillar") as PillarLike;

  const characterEvidence: OverviewEvidence[] = [
    { id: "dayMaster", kind: "day-master", anchor: "day", value: dayMaster },
    ...tenGodOccurrences(fourPillars, PEER_TEN_GODS, "tenGod.peer"),
  ];
  const careerEvidence = tenGodOccurrences(fourPillars, OFFICER_TEN_GODS, "tenGod.officer");
  const wealthEvidence = tenGodOccurrences(fourPillars, WEALTH_TEN_GODS, "tenGod.wealth");
  const spouseStarSet = gender === "F" ? OFFICER_TEN_GODS : WEALTH_TEN_GODS;
  const relationshipEvidence: OverviewEvidence[] = [
    { id: "pillar.day.spouse", kind: "pillar", anchor: "day", value: `${text(dayPillar.stem)}${text(dayPillar.branch)}` },
    ...tenGodOccurrences(fourPillars, spouseStarSet, "tenGod.spouseStar"),
  ];
  const wellbeingEvidence: OverviewEvidence[] = Object.entries(fiveElementsCount).map(([element, count]) => ({
    id: `fiveElement.${element}`, kind: "five-element-count", anchor: "chart", value: `${element}:${count}`,
  }));

  const evidenceByDomain: Record<BaziDomain, OverviewEvidence[]> = {
    character: characterEvidence, career: careerEvidence, wealth: wealthEvidence,
    relationship: relationshipEvidence, wellbeing: wellbeingEvidence,
  };

  const sections: OverviewSection<BaziDomain>[] = BAZI_REQUIRED_DOMAINS.map((domain) => ({
    domain, evidence: evidenceByDomain[domain], mechanism: "interpretation-rule-not-yet-sourced",
    allowedMeaning: { prompt: prompts[domain], conditional: true, prohibitedCertaintyCategories: PROHIBITED_CERTAINTY_CATEGORIES },
  }));

  const subject = suppliedSubject?.trim() || text(profile.input?.subjectName).trim();
  return {
    kind: "bazi-overview",
    schoolDeclaration: SCHOOL_DECLARATION,
    subjectLabel: subject || "Đương số (chưa cung cấp tên)",
    requiredDomains: BAZI_REQUIRED_DOMAINS, requiredActionCount: 3, contextScope: "current-conversation-only",
    disclaimer: "Bát Tự là khung diễn giải truyền thống để tự phản tư, không được khoa học xác nhận và không thay thế tư vấn y khoa, pháp lý, tài chính hay an toàn.",
    sections,
  };
}

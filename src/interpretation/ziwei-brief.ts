import { PROHIBITED_CERTAINTY_CATEGORIES, type Overview, type OverviewEvidence, type OverviewSection } from "./overview.js";

export const ZIWEI_REQUIRED_DOMAINS = ["life", "career", "wealth", "relationship", "health"] as const;

export type ZiweiDomain = (typeof ZIWEI_REQUIRED_DOMAINS)[number] | "social" | "mobility";

export type ZiweiEvidence = OverviewEvidence;
export type ZiweiInterpretationSection = OverviewSection<ZiweiDomain>;
export type ZiweiInterpretationBrief = Overview<ZiweiDomain>;

interface StarLike { name?: unknown; brightness?: unknown; mutagen?: unknown; scope?: unknown }
interface PalaceLike {
  name?: unknown;
  isBodyPalace?: unknown;
  majorStars?: unknown;
  minorStars?: unknown;
  adjectiveStars?: unknown;
}

const domainPalaceNames: Record<ZiweiDomain, readonly string[]> = {
  life: ["命宫", "命宮", "Mệnh"],
  career: ["官禄", "官祿", "事业", "事業", "Quan Lộc"],
  wealth: ["财帛", "財帛", "Tài Bạch"],
  relationship: ["夫妻", "Phu Thê"],
  health: ["疾厄", "Tật Ách"],
  social: ["仆役", "僕役", "交友", "Nô Bộc"],
  mobility: ["迁移", "遷移", "Thiên Di"],
};

const prompts: Record<ZiweiDomain, string> = {
  life: "Có thể dùng các dữ kiện cung Mệnh để suy ngẫm về cách đương số nhìn nhận bản thân.",
  career: "Có thể dùng các dữ kiện cung Quan Lộc để đặt câu hỏi về môi trường làm việc phù hợp.",
  wealth: "Có thể dùng các dữ kiện cung Tài Bạch để suy ngẫm về thói quen nguồn lực.",
  relationship: "Có thể dùng các dữ kiện cung Phu Thê để phản tư về nhu cầu trong quan hệ.",
  health: "Chỉ dùng các dữ kiện cung Tật Ách như gợi ý phản tư, không phải chẩn đoán y khoa.",
  social: "Có thể dùng các dữ kiện cung Nô Bộc để phản tư về quan hệ xã hội.",
  mobility: "Có thể dùng các dữ kiện cung Thiên Di để phản tư về bối cảnh bên ngoài.",
};

const SCHOOL_DECLARATION = "Lá số được tính theo cấu hình mặc định của thư viện iztro đã ghim phiên bản; trường phái Tam Hợp/Phi Tinh cụ thể chưa được khai báo riêng.";

function text(value: unknown): string { return typeof value === "string" ? value : ""; }
function record(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`Invalid Ziwei profile: ${label} is missing.`);
  return value as Record<string, unknown>;
}
function stars(palace: PalaceLike): StarLike[] {
  return [palace.majorStars, palace.minorStars, palace.adjectiveStars]
    .flatMap((value) => Array.isArray(value) ? value : []) as StarLike[];
}

function evidenceFor(domain: ZiweiDomain, palace: PalaceLike): OverviewEvidence[] {
  const palaceName = text(palace.name);
  const evidence: OverviewEvidence[] = [{ id: `palace.${domain}`, kind: "palace", anchor: palaceName, value: palaceName }];
  for (const star of stars(palace)) {
    const name = text(star.name);
    if (!name) continue;
    evidence.push({
      id: `palace.${domain}.${Array.isArray(palace.majorStars) && palace.majorStars.includes(star) ? "major" : "supporting"}.${name}`,
      kind: "star", anchor: palaceName, value: name,
    });
    const mutagen = text(star.mutagen);
    if (mutagen) evidence.push({ id: `mutagen.${name}.${mutagen}`, kind: "mutagen", anchor: palaceName, value: mutagen });
  }
  if (palace.isBodyPalace === true) evidence.push({ id: `palace.${domain}.body`, kind: "body-palace", anchor: palaceName, value: "Thân cư" });
  return evidence;
}

/** Builds a fact-only brief. It deliberately does not turn traditional rules into calculator facts. */
export function createZiweiInterpretationBrief(rawProfile: unknown, suppliedSubject?: string): Overview<ZiweiDomain> {
  if (!rawProfile || typeof rawProfile !== "object") throw new Error("A complete Ziwei rawProfile is required for interpretation.");
  const root = rawProfile as { schemaVersion?: unknown; display?: unknown; palaces?: unknown; input?: { subjectName?: unknown } };
  const profile = root.schemaVersion === "omds.ziwei-profile.v1"
    ? record(root.display, "display") as typeof root
    : root;
  if (!Array.isArray(profile.palaces) || profile.palaces.length !== 12) throw new Error("A complete twelve-palace Ziwei rawProfile is required for interpretation.");
  const palaces = profile.palaces as PalaceLike[];
  const domains = (Object.keys(domainPalaceNames) as ZiweiDomain[]).filter((domain) =>
    palaces.some((palace) => domainPalaceNames[domain].includes(text(palace.name))),
  );
  for (const required of ZIWEI_REQUIRED_DOMAINS) {
    if (!domains.includes(required)) throw new Error(`Ziwei rawProfile is missing the ${required} palace.`);
  }
  const sections: OverviewSection<ZiweiDomain>[] = domains.map((domain) => {
    const palace = palaces.find((candidate) => domainPalaceNames[domain].includes(text(candidate.name)))!;
    return { domain, evidence: evidenceFor(domain, palace), mechanism: "interpretation-rule-not-yet-sourced" as const,
      allowedMeaning: { prompt: prompts[domain], conditional: true as const, prohibitedCertaintyCategories: PROHIBITED_CERTAINTY_CATEGORIES } };
  });
  const subject = suppliedSubject?.trim() || text(profile.input?.subjectName).trim();
  return {
    kind: "ziwei-overview",
    schoolDeclaration: SCHOOL_DECLARATION,
    subjectLabel: subject || "Đương số (chưa cung cấp tên)", requiredDomains: ZIWEI_REQUIRED_DOMAINS,
    requiredActionCount: 3, contextScope: "current-conversation-only",
    disclaimer: "Tử Vi là khung diễn giải truyền thống để tự phản tư, không được khoa học xác nhận và không thay thế tư vấn y khoa, pháp lý, tài chính hay an toàn.",
    sections,
  };
}

export const ZIWEI_REQUIRED_DOMAINS = ["life", "career", "wealth", "relationship", "health"] as const;

export type ZiweiDomain = (typeof ZIWEI_REQUIRED_DOMAINS)[number] | "social" | "mobility";

export interface ZiweiEvidence {
  id: string;
  kind: "palace" | "star" | "mutagen" | "body-palace";
  palace: string;
  value: string;
}

export interface ZiweiInterpretationSection {
  domain: ZiweiDomain;
  evidence: ZiweiEvidence[];
  mechanism: "interpretation-rule-not-yet-sourced";
  allowedMeaning: {
    prompt: string;
    conditional: true;
    prohibitedCertaintyCategories: readonly string[];
  };
}

export interface ZiweiInterpretationBrief {
  subjectLabel: string;
  requiredDomains: typeof ZIWEI_REQUIRED_DOMAINS;
  requiredActionCount: 3;
  contextScope: "current-conversation-only";
  disclaimer: string;
  sections: ZiweiInterpretationSection[];
}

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

const prohibited = ["guaranteed-outcome", "medical-diagnosis", "legal-advice", "financial-prescription", "safety-critical-direction"] as const;

function text(value: unknown): string { return typeof value === "string" ? value : ""; }
function stars(palace: PalaceLike): StarLike[] {
  return [palace.majorStars, palace.minorStars, palace.adjectiveStars]
    .flatMap((value) => Array.isArray(value) ? value : []) as StarLike[];
}

function evidenceFor(domain: ZiweiDomain, palace: PalaceLike): ZiweiEvidence[] {
  const palaceName = text(palace.name);
  const evidence: ZiweiEvidence[] = [{ id: `palace.${domain}`, kind: "palace", palace: palaceName, value: palaceName }];
  for (const star of stars(palace)) {
    const name = text(star.name);
    if (!name) continue;
    evidence.push({
      id: `palace.${domain}.${Array.isArray(palace.majorStars) && palace.majorStars.includes(star) ? "major" : "supporting"}.${name}`,
      kind: "star", palace: palaceName, value: name,
    });
    const mutagen = text(star.mutagen);
    if (mutagen) evidence.push({ id: `mutagen.${name}.${mutagen}`, kind: "mutagen", palace: palaceName, value: mutagen });
  }
  if (palace.isBodyPalace === true) evidence.push({ id: `palace.${domain}.body`, kind: "body-palace", palace: palaceName, value: "Thân cư" });
  return evidence;
}

/** Builds a fact-only brief. It deliberately does not turn traditional rules into calculator facts. */
export function createZiweiInterpretationBrief(rawProfile: unknown, suppliedSubject?: string): ZiweiInterpretationBrief {
  if (!rawProfile || typeof rawProfile !== "object") throw new Error("A complete Ziwei rawProfile is required for interpretation.");
  const profile = rawProfile as { palaces?: unknown; input?: { subjectName?: unknown } };
  if (!Array.isArray(profile.palaces) || profile.palaces.length !== 12) throw new Error("A complete twelve-palace Ziwei rawProfile is required for interpretation.");
  const palaces = profile.palaces as PalaceLike[];
  const domains = (Object.keys(domainPalaceNames) as ZiweiDomain[]).filter((domain) =>
    palaces.some((palace) => domainPalaceNames[domain].includes(text(palace.name))),
  );
  for (const required of ZIWEI_REQUIRED_DOMAINS) {
    if (!domains.includes(required)) throw new Error(`Ziwei rawProfile is missing the ${required} palace.`);
  }
  const sections = domains.map((domain) => {
    const palace = palaces.find((candidate) => domainPalaceNames[domain].includes(text(candidate.name)))!;
    return { domain, evidence: evidenceFor(domain, palace), mechanism: "interpretation-rule-not-yet-sourced" as const,
      allowedMeaning: { prompt: prompts[domain], conditional: true as const, prohibitedCertaintyCategories: prohibited } };
  });
  const subject = suppliedSubject?.trim() || text(profile.input?.subjectName).trim();
  return {
    subjectLabel: subject || "Đương số (chưa cung cấp tên)", requiredDomains: ZIWEI_REQUIRED_DOMAINS,
    requiredActionCount: 3, contextScope: "current-conversation-only",
    disclaimer: "Tử Vi là khung diễn giải truyền thống để tự phản tư, không được khoa học xác nhận và không thay thế tư vấn y khoa, pháp lý, tài chính hay an toàn.",
    sections,
  };
}

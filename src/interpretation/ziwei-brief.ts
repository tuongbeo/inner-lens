import { isZiweiDomainMapped } from "./domain-palace-map.js";
import { type Overview, type OverviewEvidence, type OverviewSection } from "./overview.js";

export const ZIWEI_REQUIRED_DOMAINS = ["life", "career", "wealth", "relationship", "health"] as const;

export type ZiweiDomain = (typeof ZIWEI_REQUIRED_DOMAINS)[number] | "social" | "mobility"
  | "siblings" | "children" | "parents" | "property";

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
  siblings: ["兄弟", "Huynh Đệ"],
  children: ["子女", "子息", "Tử Nữ", "Tử Tức"],
  parents: ["父母", "Phụ Mẫu"],
  property: ["田宅", "Điền Trạch"],
};

const SCHOOL_DECLARATION = "ziwei.school.zhongzhou.v1";

/** Wave 2a: the six extension domains belong to the extension card, never to ziwei.method.domain-analysis.v1. */
const EXTENSION_DOMAINS: ReadonlySet<ZiweiDomain> = new Set(["social", "mobility", "siblings", "children", "parents", "property"]);

function methodCardFor(domain: ZiweiDomain): string {
  return EXTENSION_DOMAINS.has(domain) ? "ziwei.method.family-property-domain.v1" : "ziwei.method.domain-analysis.v1";
}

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
    const mapped = isZiweiDomainMapped(domain);
    return {
      domain,
      evidence: evidenceFor(domain, palace),
      mechanism: mapped ? "reviewed-method-card" as const : "unavailable-no-reviewed-canonical-mapping" as const,
      mappingStatus: mapped ? "available" as const : "unavailable" as const,
      methodCardIds: mapped ? [methodCardFor(domain)] : [],
    };
  });
  const subject = suppliedSubject?.trim() || text(profile.input?.subjectName).trim();
  return {
    kind: "ziwei-overview",
    schoolDeclaration: SCHOOL_DECLARATION,
    subjectLabel: subject || "Đương số (chưa cung cấp tên)", requiredDomains: ZIWEI_REQUIRED_DOMAINS,
    contextScope: "current-conversation-only",
    disclaimer: "Tử Vi là khung diễn giải truyền thống để tự phản tư, không được khoa học xác nhận và không thay thế tư vấn y khoa, pháp lý, tài chính hay an toàn.",
    sections,
  };
}

// src/presentation/liuyao-view-model.ts
import { type DisplayValue, translateValue, stemTranslations, branchTranslations, fiveElementTranslations } from "./ganzhi-translations.js";
import { createLiuyaoPresentationProfile } from "./liuyao-profile.js";

/** Hán-Việt names of the eight trigrams, keyed by the calculator's English trigram name. */
export const trigramNameTranslations: Record<string, string> = {
  Qian: "Càn", Kun: "Khôn", Zhen: "Chấn", Xun: "Tốn",
  Kan: "Khảm", Li: "Ly", Gen: "Cấn", Dui: "Đoài",
};

type UnknownRecord = Record<string, unknown>;

function record(value: unknown, label: string): UnknownRecord {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`Invalid Liuyao profile: ${label} is missing.`);
  return value as UnknownRecord;
}
function string(value: unknown, label: string): string {
  if (typeof value !== "string" || !value.trim()) throw new Error(`Invalid Liuyao profile: ${label} is missing.`);
  return value;
}

export interface LiuyaoDisplayLine {
  position: number;
  polarity: "yin" | "yang";
  changing: boolean;
  naJia: { stem: DisplayValue; branch: DisplayValue; fiveElement: DisplayValue };
  liuQin: string;
  liuShou: string | null;
  isShi: boolean;
  isYing: boolean;
}

export interface LiuyaoHexagramDisplay {
  kingWenNumber: number;
  nameHanViet: string;
}

export interface LiuyaoViewModel extends UnknownRecord {
  kind: "liuyao-view-model";
  subject: { label: string };
  question: string;
  palace: { trigramName: DisplayValue; element: DisplayValue };
  primary: LiuyaoHexagramDisplay;
  changed: LiuyaoHexagramDisplay | null;
  lines: LiuyaoDisplayLine[];
  hiddenSpirits: Array<{ liuQin: string; stem: DisplayValue; branch: DisplayValue }>;
  castingSummary: string | null;
  /**
   * The local time the user cast at and its IANA timezone, present only when a casting time was recorded.
   * `correctedLocalDateTime` (solar-corrected traditional wall time) and `traditionalDate` appear only when they differ.
   */
  cast?: { localDateTime: string; timezone: string; correctedLocalDateTime?: string; traditionalDate?: string };
  plainText: string;
}

export function isLiuyaoViewModel(value: unknown): value is LiuyaoViewModel {
  return !!value && typeof value === "object" && (value as { kind?: unknown }).kind === "liuyao-view-model";
}

function hexagramOf(item: unknown): LiuyaoHexagramDisplay {
  const h = record(item, "hexagram");
  return { kingWenNumber: h.kingWenNumber as number, nameHanViet: string(h.nameHanViet, "hexagram nameHanViet") };
}

function lineOf(item: unknown): LiuyaoDisplayLine {
  const l = record(item, "line");
  const naJiaRaw = record(l.naJia, "line naJia");
  return {
    position: l.position as number,
    polarity: l.polarity as "yin" | "yang",
    changing: l.changing === true,
    naJia: {
      stem: translateValue(string(naJiaRaw.stem, "naJia stem"), stemTranslations),
      branch: translateValue(string(naJiaRaw.branch, "naJia branch"), branchTranslations),
      fiveElement: translateValue(string(naJiaRaw.fiveElement, "naJia fiveElement"), fiveElementTranslations),
    },
    liuQin: string(l.liuQin, "line liuQin"),
    liuShou: typeof l.liuShou === "string" ? l.liuShou : null,
    isShi: l.isShi === true,
    isYing: l.isYing === true,
  };
}

function linePlainText(line: LiuyaoDisplayLine): string {
  const marker = line.isShi ? " [THẾ]" : line.isYing ? " [ỨNG]" : "";
  const beast = line.liuShou ? `${line.liuShou} — ` : "";
  return `Hào ${line.position}: ${beast}${line.naJia.stem.translated} ${line.naJia.branch.translated} (${line.naJia.fiveElement.translated}), ${line.liuQin}${line.changing ? " (động)" : ""}${marker}`;
}

/**
 * Summarizes the casting time actually recorded on the raw profile: the
 * corrected local datetime and its timezone, plus the effective traditional
 * date whenever normalization materially moved the day boundary.
 */
function castingSummaryOf(castingTime: unknown): string | null {
  if (!castingTime || typeof castingTime !== "object") return null;
  const audit = (castingTime as UnknownRecord).timeAudit;
  if (!audit || typeof audit !== "object") return "Giờ gieo quẻ đã ghi nhận.";
  const { correctedLocalDateTime, timezone } = audit as UnknownRecord;
  const parts: string[] = [];
  if (typeof correctedLocalDateTime === "string") parts.push(`Giờ gieo quẻ (đã hiệu chỉnh): ${correctedLocalDateTime.replace("T", " ")}`);
  if (typeof timezone === "string") parts.push(`Múi giờ: ${timezone}`);
  const sensitivity = (castingTime as UnknownRecord).boundarySensitivity;
  if (sensitivity && typeof sensitivity === "object") {
    const { materialChange, effectiveTraditionalDate } = sensitivity as UnknownRecord;
    if (materialChange === true && typeof effectiveTraditionalDate === "string") {
      parts.push(`Ngày truyền thống hiệu lực: ${effectiveTraditionalDate}`);
    }
  }
  return parts.length ? parts.join(" · ") : "Giờ gieo quẻ đã ghi nhận.";
}

function castOf(castingTime: unknown): NonNullable<LiuyaoViewModel["cast"]> | null {
  if (!castingTime || typeof castingTime !== "object") return null;
  const record_ = castingTime as UnknownRecord;
  const audit = record_.timeAudit;
  if (!audit || typeof audit !== "object") return null;
  const { inputLocalDateTime, correctedLocalDateTime, timezone } = audit as UnknownRecord;
  const corrected = typeof correctedLocalDateTime === "string" ? correctedLocalDateTime : null;
  // The user's own cast time is what a chip must state; payloads that only carry the corrected time fall back to it.
  const local = typeof inputLocalDateTime === "string" ? inputLocalDateTime : corrected;
  if (local === null || typeof timezone !== "string") return null;
  const cast: NonNullable<LiuyaoViewModel["cast"]> = { localDateTime: local, timezone };
  if (corrected !== null && corrected !== local) cast.correctedLocalDateTime = corrected;
  const sensitivity = record_.boundarySensitivity;
  if (sensitivity && typeof sensitivity === "object") {
    const { materialChange, effectiveTraditionalDate } = sensitivity as UnknownRecord;
    if (materialChange === true && typeof effectiveTraditionalDate === "string") cast.traditionalDate = effectiveTraditionalDate;
  }
  return cast;
}

export function createLiuyaoViewModel(rawProfile: unknown): LiuyaoViewModel {
  const raw = record(createLiuyaoPresentationProfile(rawProfile), "profile");
  if (!Array.isArray(raw.lines) || raw.lines.length !== 6) throw new Error("Invalid Liuyao profile: lines must contain exactly six entries.");
  const lines = raw.lines.map(lineOf);
  const palaceRaw = record(raw.palace, "palace");
  const hiddenSpiritsRaw = Array.isArray(raw.hiddenSpirits) ? raw.hiddenSpirits : [];
  const hiddenSpirits = hiddenSpiritsRaw.map((item) => {
    const h = record(item, "hidden spirit");
    return {
      liuQin: string(h.liuQin, "hidden spirit liuQin"),
      stem: translateValue(string(h.stem, "hidden spirit stem"), stemTranslations),
      branch: translateValue(string(h.branch, "hidden spirit branch"), branchTranslations),
    };
  });
  const subjectLabel = (typeof raw.subjectName === "string" && raw.subjectName.trim()) || "Đương số chưa nêu tên";
  const question = string(raw.question, "question");
  const changed = raw.changed ? hexagramOf(raw.changed) : null;
  const primary = hexagramOf(raw.primary);
  const palace = {
    trigramName: translateValue(string(palaceRaw.trigramName, "palace trigramName"), trigramNameTranslations),
    element: translateValue(string(palaceRaw.element, "palace element"), fiveElementTranslations),
  };
  const castingSummary = castingSummaryOf(raw.castingTime);
  const cast = castOf(raw.castingTime);
  const plainText = [
    `Quẻ Lục Hào của ${subjectLabel} — Câu hỏi: ${question}`,
    `Quẻ chủ: #${primary.kingWenNumber} ${primary.nameHanViet}${changed ? `; Quẻ biến: #${changed.kingWenNumber} ${changed.nameHanViet}` : ""}`,
    `Cung: ${palace.trigramName.translated} (${palace.element.translated})`,
    ...(castingSummary ? [castingSummary] : []),
    ...lines.slice().reverse().map(linePlainText),
    hiddenSpirits.length ? `Phục Thần: ${hiddenSpirits.map((h) => `${h.liuQin} (${h.stem.translated} ${h.branch.translated})`).join(", ")}` : "Phục Thần: không có (đủ 5 loại Lục Thân trên các hào hiện).",
  ].join("\n");
  return {
    kind: "liuyao-view-model",
    subject: { label: subjectLabel }, question,
    palace,
    primary, changed, lines, hiddenSpirits,
    castingSummary,
    ...(cast ? { cast } : {}),
    plainText,
  };
}

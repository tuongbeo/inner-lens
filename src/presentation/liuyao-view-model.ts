// src/presentation/liuyao-view-model.ts
import { type DisplayValue, translateValue, stemTranslations, branchTranslations } from "./ganzhi-translations.js";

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
  naJia: { stem: DisplayValue; branch: DisplayValue };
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
  palace: { trigramName: string; element: string };
  primary: LiuyaoHexagramDisplay;
  changed: LiuyaoHexagramDisplay | null;
  lines: LiuyaoDisplayLine[];
  hiddenSpirits: Array<{ liuQin: string; stem: DisplayValue; branch: DisplayValue }>;
  castingSummary: string | null;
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
  return `Hào ${line.position}: ${beast}${line.naJia.stem.translated} ${line.naJia.branch.translated}, ${line.liuQin}${line.changing ? " (động)" : ""}${marker}`;
}

export function createLiuyaoViewModel(rawProfile: unknown): LiuyaoViewModel {
  const raw = record(rawProfile, "rawProfile");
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
  const castingSummary = raw.castingTime ? `Giờ gieo quẻ đã ghi nhận (đối chiếu múi giờ/thời gian).` : null;
  const plainText = [
    `Quẻ Lục Hào của ${subjectLabel} — Câu hỏi: ${question}`,
    `Quẻ chủ: #${primary.kingWenNumber} ${primary.nameHanViet}${changed ? `; Quẻ biến: #${changed.kingWenNumber} ${changed.nameHanViet}` : ""}`,
    `Cung: ${palaceRaw.trigramName as string} (${palaceRaw.element as string})`,
    ...lines.slice().reverse().map(linePlainText),
    hiddenSpirits.length ? `Phục Thần: ${hiddenSpirits.map((h) => `${h.liuQin} (${h.stem.translated} ${h.branch.translated})`).join(", ")}` : "Phục Thần: không có (đủ 5 loại Lục Thân trên các hào hiện).",
  ].join("\n");
  return {
    kind: "liuyao-view-model",
    subject: { label: subjectLabel }, question,
    palace: { trigramName: palaceRaw.trigramName as string, element: palaceRaw.element as string },
    primary, changed, lines, hiddenSpirits,
    castingSummary,
    plainText,
  };
}

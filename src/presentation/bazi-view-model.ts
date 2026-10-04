import type { FiveElement } from "../calculators/ganzhi-elements.js";
import { type DisplayValue, translateBranchPair, translateGanZhi, translateValue, stemTranslations, branchTranslations, naYinTranslations, fiveElementTranslations, fiveElementOrder } from "./ganzhi-translations.js";

const tenGodTranslations: Record<string, string> = {
  比肩: "Tỷ Kiên", 劫财: "Kiếp Tài", 食神: "Thực Thần", 伤官: "Thương Quan",
  偏财: "Thiên Tài", 正财: "Chính Tài", 偏印: "Thiên Ấn", 正印: "Chính Ấn",
  七杀: "Thất Sát", 正官: "Chính Quan", 日主: "Nhật Chủ",
};

type UnknownRecord = Record<string, unknown>;

function record(value: unknown, label: string): UnknownRecord {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`Invalid Bazi profile: ${label} is missing.`);
  return value as UnknownRecord;
}
function string(value: unknown, label: string): string {
  if (typeof value !== "string" || !value.trim()) throw new Error(`Invalid Bazi profile: ${label} is missing.`);
  return value;
}

export interface BaziDisplayPillar {
  stem: DisplayValue;
  branch: DisplayValue;
  tenGod: DisplayValue;
  hiddenStems: Array<{ stem: DisplayValue; tenGod: DisplayValue }>;
  naYin: DisplayValue;
}

export interface BaziDisplayDaYunStep {
  step: number;
  ganZhi: DisplayValue;
  startAge: number;
  endAge: number;
  startYear: number;
  endYear: number;
  isCurrent: boolean;
}

export interface BaziViewModel extends UnknownRecord {
  kind: "bazi-view-model";
  subject: { label: string };
  dayMaster: DisplayValue;
  voidBranches: DisplayValue;
  pillars: { year: BaziDisplayPillar; month: BaziDisplayPillar; day: BaziDisplayPillar; hour: BaziDisplayPillar };
  fiveElementsCount: Record<FiveElement, number>;
  /** The same tally in fixed display order, with its Vietnamese label already resolved. */
  fiveElements: Array<{ element: FiveElement; label: string; count: number }>;
  lifeCycles: { begins: string; currentYear: number; daYun: BaziDisplayDaYunStep[] };
  plainText: string;
}

export function isBaziViewModel(value: unknown): value is BaziViewModel {
  return !!value && typeof value === "object" && (value as { kind?: unknown }).kind === "bazi-view-model";
}

function pillarOf(item: unknown, label: string): BaziDisplayPillar {
  const p = record(item, label);
  const hiddenStems = Array.isArray(p.hiddenStems) ? p.hiddenStems : [];
  return {
    stem: translateValue(string(p.stem, `${label} stem`), stemTranslations),
    branch: translateValue(string(p.branch, `${label} branch`), branchTranslations),
    tenGod: translateValue(string(p.tenGod, `${label} tenGod`), tenGodTranslations),
    naYin: translateValue(string(p.naYin, `${label} naYin`), naYinTranslations),
    hiddenStems: hiddenStems.map((h) => {
      const hidden = record(h, `${label} hidden stem`);
      return {
        stem: translateValue(string(hidden.stem, "hidden stem"), stemTranslations),
        tenGod: translateValue(string(hidden.tenGod, "hidden stem tenGod"), tenGodTranslations),
      };
    }),
  };
}

function pillarPlainText(label: string, pillar: BaziDisplayPillar): string {
  const hidden = pillar.hiddenStems.map((h) => `${h.stem.translated} (${h.tenGod.translated})`).join(", ");
  return `${label}: ${pillar.stem.translated} ${pillar.branch.translated} — Thập Thần ${pillar.tenGod.translated}, Tàng Can: ${hidden || "không có"}, Nạp Âm ${pillar.naYin.translated}`;
}

export function createBaziViewModel(rawProfile: unknown): BaziViewModel {
  const candidate = record(rawProfile, "profile");
  const raw = candidate.schemaVersion === "omds.bazi-profile.v1"
    ? record(record(candidate.display, "display").presentation, "display.presentation")
    : candidate;
  const fourPillars = record(raw.fourPillars, "fourPillars");
  const input = record(raw.input, "input");
  const pillars = {
    year: pillarOf(fourPillars.year, "year pillar"),
    month: pillarOf(fourPillars.month, "month pillar"),
    day: pillarOf(fourPillars.day, "day pillar"),
    hour: pillarOf(fourPillars.hour, "hour pillar"),
  };
  const fiveElementsCount = record(raw.fiveElementsCount, "fiveElementsCount") as unknown as Record<FiveElement, number>;
  const lifeCyclesRaw = record(raw.lifeCycles, "lifeCycles");
  const daYunRaw = Array.isArray(lifeCyclesRaw.daYun) ? lifeCyclesRaw.daYun : [];
  const daYun = daYunRaw.map((entry) => {
    const e = record(entry, "daYun step");
    return {
      step: e.step as number,
      ganZhi: translateGanZhi(string(e.ganZhi, "daYun ganZhi")),
      startAge: e.startAge as number, endAge: e.endAge as number,
      startYear: e.startYear as number, endYear: e.endYear as number,
      isCurrent: e.isCurrent === true,
    };
  });
  const subjectLabel = (typeof input.subjectName === "string" && input.subjectName.trim()) || "Đương số chưa nêu tên";
  const dayMaster = translateValue(string(raw.dayMaster, "dayMaster"), stemTranslations);
  const voidBranches = translateBranchPair(string(raw.voidBranches, "voidBranches"));
  const begins = string(lifeCyclesRaw.begins, "lifeCycles.begins");
  const fiveElements = fiveElementOrder.map((element) => ({
    element, label: fiveElementTranslations[element], count: fiveElementsCount[element],
  }));
  // The tally deliberately counts stems and hidden stems only, not the branches themselves.
  const elementsLine = `Ngũ Hành (Can + Tàng Can): ${fiveElements.map((e) => `${e.label} ${e.count}`).join(", ")}`;
  const factsLine = `Nhật Chủ: ${dayMaster.translated} — Tuần Không: ${voidBranches.translated} — Mốc Đại Vận: ${begins}`;
  const daYunLine = `Đại Vận: ${daYun.map((d) => `${d.ganZhi.translated} (${d.startAge}-${d.endAge} tuổi, ${d.startYear}-${d.endYear})${d.isCurrent ? " [hiện tại]" : ""}`).join("; ")}`;
  const plainText = [
    `Lá số Bát Tự của ${subjectLabel}`,
    factsLine,
    pillarPlainText("Năm", pillars.year), pillarPlainText("Tháng", pillars.month),
    pillarPlainText("Ngày", pillars.day), pillarPlainText("Giờ", pillars.hour),
    elementsLine, daYunLine,
  ].join("\n");
  return {
    kind: "bazi-view-model",
    subject: { label: subjectLabel },
    dayMaster, voidBranches,
    pillars, fiveElementsCount, fiveElements,
    lifeCycles: { begins, currentYear: lifeCyclesRaw.currentYear as number, daYun },
    plainText,
  };
}

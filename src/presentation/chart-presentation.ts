import type { FiveElement } from "../calculators/ganzhi-elements.js";
import { branchElement, stemElement } from "../calculators/ganzhi-elements.js";
import type { BaziViewModel } from "./bazi-view-model.js";
import {
  type DisplayValue,
  branchTranslations,
  fiveElementTranslations,
  stemTranslations,
  translateValue,
} from "./ganzhi-translations.js";

/** Key under a tool result's `_meta` that carries presentation-only chart data. */
export const CHART_PRESENTATION_META_KEY = "chartPresentation";
/** Budget for the serialized payload, measured as UTF-8 bytes of JSON.stringify. */
export const CHART_PRESENTATION_MAX_BYTES = 262144;

export type PillarKey = "year" | "month" | "day" | "hour";
export interface ElementTag { element: FiveElement; label: string }

export interface BaziChartPresentation {
  schemaVersion: 1;
  system: "bazi";
  pillars: Record<PillarKey, { stem: ElementTag; branch: ElementTag; hiddenStems: ElementTag[] }>;
  voidPillars: PillarKey[];
}

export interface LiuyaoChartPresentation {
  schemaVersion: 1;
  system: "liuyao";
  header: { year: string; month: string; day: string; hour: string; voidBranches: [string, string] } | null;
  changedLines: Array<{
    position: number;
    polarity: "yin" | "yang";
    naJia: { stem: DisplayValue; branch: DisplayValue; fiveElement: DisplayValue };
    liuQin: string;
  }>;
  hiddenByLine: Array<{ position: number; liuQin: string; stem: DisplayValue; branch: DisplayValue }>;
}

const pillarKeys: PillarKey[] = ["year", "month", "day", "hour"];

function tag(element: FiveElement): ElementTag {
  return { element, label: fiveElementTranslations[element] };
}

export function createBaziChartPresentation(vm: BaziViewModel): BaziChartPresentation {
  // The calculator only reports the day pillar's Không Vong pair; mark pillars whose branch falls in it.
  const voidSet = new Set(Array.from(vm.voidBranches.source));
  const pillars = {} as BaziChartPresentation["pillars"];
  const voidPillars: PillarKey[] = [];
  for (const key of pillarKeys) {
    const p = vm.pillars[key];
    pillars[key] = {
      stem: tag(stemElement(p.stem.source)),
      branch: tag(branchElement(p.branch.source)),
      hiddenStems: p.hiddenStems.map((h) => tag(stemElement(h.stem.source))),
    };
    if (voidSet.has(p.branch.source)) voidPillars.push(key);
  }
  return { schemaVersion: 1, system: "bazi", pillars, voidPillars };
}

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => !!v && typeof v === "object" && !Array.isArray(v);

function pillarText(value: unknown): string | null {
  if (!isRec(value) || typeof value.stem !== "string" || typeof value.branch !== "string") return null;
  return `${stemTranslations[value.stem] ?? value.stem} ${branchTranslations[value.branch] ?? value.branch}`;
}

function displayOf(value: unknown, dictionary: Record<string, string>): DisplayValue | null {
  return typeof value === "string" ? translateValue(value, dictionary) : null;
}

/** Returns null when the profile is not a canonical Liuyao presentation profile. */
export function createLiuyaoChartPresentation(profile: Record<string, unknown>): LiuyaoChartPresentation | null {
  if (!isRec(profile) || !Array.isArray(profile.changedLines) || !Array.isArray(profile.hiddenByLine)) return null;

  let header: LiuyaoChartPresentation["header"] = null;
  if (isRec(profile.ganzhi)) {
    const g = profile.ganzhi;
    const year = pillarText(g.year);
    const month = pillarText(g.month);
    const day = pillarText(g.day);
    const hour = pillarText(g.hour);
    const voids = Array.isArray(g.voidBranches) ? g.voidBranches : [];
    if (year === null || month === null || day === null || hour === null || voids.length !== 2) return null;
    if (!voids.every((b) => typeof b === "string" && b !== "")) return null;
    const names = voids.map((b) => branchTranslations[b as string] ?? (b as string));
    header = { year, month, day, hour, voidBranches: [names[0]!, names[1]!] };
  }

  const changedLines: LiuyaoChartPresentation["changedLines"] = [];
  for (const item of profile.changedLines) {
    if (!isRec(item) || !isRec(item.naJia) || typeof item.position !== "number" || typeof item.liuQin !== "string") return null;
    const stem = displayOf(item.naJia.stem, stemTranslations);
    const branch = displayOf(item.naJia.branch, branchTranslations);
    const fiveElement = displayOf(item.naJia.fiveElement, fiveElementTranslations);
    if (!stem || !branch || !fiveElement) return null;
    if (item.polarity !== "yang" && item.polarity !== "yin") return null;
    changedLines.push({
      position: item.position,
      polarity: item.polarity,
      naJia: { stem, branch, fiveElement },
      liuQin: item.liuQin,
    });
  }

  const hiddenByLine: LiuyaoChartPresentation["hiddenByLine"] = [];
  for (const item of profile.hiddenByLine) {
    if (!isRec(item) || typeof item.position !== "number" || typeof item.liuQin !== "string") return null;
    const stem = displayOf(item.stem, stemTranslations);
    const branch = displayOf(item.branch, branchTranslations);
    if (!stem || !branch) return null;
    hiddenByLine.push({ position: item.position, liuQin: item.liuQin, stem, branch });
  }

  return { schemaVersion: 1, system: "liuyao", header, changedLines, hiddenByLine };
}

export function chartPresentationMeta(
  p: BaziChartPresentation | LiuyaoChartPresentation | null | undefined,
): { chartPresentation: BaziChartPresentation | LiuyaoChartPresentation } | undefined {
  if (!p) return undefined;
  const bytes = new TextEncoder().encode(JSON.stringify(p)).length;
  if (bytes > CHART_PRESENTATION_MAX_BYTES) return undefined;
  return { [CHART_PRESENTATION_META_KEY]: p } as { chartPresentation: BaziChartPresentation | LiuyaoChartPresentation };
}

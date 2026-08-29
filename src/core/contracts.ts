import type { BoundarySensitivity, DayBoundaryConvention, RepeatedTimeDisambiguation, SolarTimeAudit, TimeBasis } from "../time/contracts.js";

export const insightSystems = ["bazi", "ziwei", "liuyao"] as const;

export type InsightSystem = (typeof insightSystems)[number];

export interface TimeSelection {
  timezone: string;
  longitude?: number;
  timeBasis?: TimeBasis;
  dayBoundaryConvention?: DayBoundaryConvention;
  repeatedTimeDisambiguation?: RepeatedTimeDisambiguation;
}

export interface BirthDetails extends TimeSelection {
  subjectName?: string;
  birthDate: string;
  birthTime: string;
  place?: string;
  calendar?: "gregorian" | "lunar";
  isLeapMonth?: boolean;
  gender?: "M" | "F";
}

export type LiuyaoLineValue = 6 | 7 | 8 | 9;

export interface LiuyaoDetails {
  /** Six line values in casting order (bottom line first). */
  lines: [LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue];
  question: string;
  subjectName?: string;
  castingTime?: CastingTimeDetails;
}

export interface CastingTimeDetails extends TimeSelection {
  localDateTime: string;
}

export type CalculationRequest =
  | { system: "bazi" | "ziwei"; birth: BirthDetails; liuyao?: never }
  | { system: "liuyao"; liuyao: LiuyaoDetails; birth?: never };

export interface CalculationResult extends Record<string, unknown> {
  system: InsightSystem;
  rawProfile: Record<string, unknown>;
  assumptions: string[];
}

export interface ZiweiStar {
  name: string;
  type: string;
  scope: string;
  brightness: string;
  mutagen?: string;
}

export interface ZiweiPalace {
  index: number;
  name: string;
  earthlyBranch: string;
  heavenlyStem: string;
  isBodyPalace: boolean;
  isSoulPalace: boolean;
  majorStars: ZiweiStar[];
  minorStars: ZiweiStar[];
  adjectiveStars: ZiweiStar[];
  changsheng12: string;
  decadal: { range: [number, number]; heavenlyStem: string; earthlyBranch: string };
  ages: number[];
}

export interface ZiweiMutagen {
  star: string;
  mutagen: string;
  palace: string;
  earthlyBranch: string;
}

export interface ZiweiRawProfile extends Record<string, unknown> {
  input: {
    subjectName?: string; localDate: string; calendar: "gregorian" | "lunar";
    sourceCalendar: "gregorian" | "lunar"; sourceCalendarDate: string;
    civilGregorianDateTime: string; chartSolarDate: string; timeIndex: number;
    timeBasis: TimeBasis; dayBoundaryConvention: DayBoundaryConvention;
    timeAudit: SolarTimeAudit; boundarySensitivity: BoundarySensitivity;
    gender: "M" | "F"; timezone: string; place?: string;
  };
  dates: { solar: string; lunar: string; chinese: string };
  identity: {
    soulPalaceBranch: string; bodyPalaceBranch: string; soulPalaceName: string;
    bodyPalaceName: string; soulMainStar: string; bodyMainStar: string; fiveElementsClass: string;
    mingNaYin: string;
  };
  yearlyMutagens: ZiweiMutagen[];
  palaces: ZiweiPalace[];
}

export interface ZiweiCalculationResult extends CalculationResult {
  system: "ziwei";
  rawProfile: ZiweiRawProfile;
}

export type { FiveElement } from "../calculators/ganzhi-elements.js";
import type { FiveElement } from "../calculators/ganzhi-elements.js";

export interface BaziPillar {
  stem: string;
  branch: string;
  tenGod: string;
  hiddenStems: Array<{ stem: string; tenGod: string }>;
  naYin: string;
}

export interface BaziDaYunStep {
  step: number;
  ganZhi: string;
  startAge: number;
  endAge: number;
  startYear: number;
  endYear: number;
  isCurrent: boolean;
}

export interface BaziRawProfile extends Record<string, unknown> {
  input: Record<string, unknown>;
  fourPillars: { year: BaziPillar; month: BaziPillar; day: BaziPillar; hour: BaziPillar };
  dayMaster: string;
  voidBranches: string;
  fiveElementsCount: Record<FiveElement, number>;
  lifeCycles: { begins: string; currentYear: number; daYun: BaziDaYunStep[] };
}

export interface BaziCalculationResult extends CalculationResult {
  system: "bazi";
  rawProfile: BaziRawProfile;
}

export interface HexagramDescription {
  kingWenNumber: number;
  name: string;
  nameHanViet: string;
  binary: string;
  lowerTrigram: { name: string; chinese: string; element: FiveElement };
  upperTrigram: { name: string; chinese: string; element: FiveElement };
}

export interface LiuyaoLine {
  position: number;
  value: LiuyaoLineValue;
  polarity: "yin" | "yang";
  changing: boolean;
  naJia: { stem: string; branch: string; fiveElement: FiveElement };
  liuQin: string;
  liuShou: string | null;
  isShi: boolean;
  isYing: boolean;
}

export interface LiuyaoPalace {
  trigramName: string;
  element: FiveElement;
}

export interface LiuyaoHiddenSpirit {
  liuQin: string;
  stem: string;
  branch: string;
}

export interface LiuyaoRawProfile extends Record<string, unknown> {
  subjectName?: string;
  question: string;
  lineOrder: "bottom-to-top";
  lines: LiuyaoLine[];
  changingLines: number[];
  primary: HexagramDescription;
  changed: HexagramDescription | null;
  palace: LiuyaoPalace;
  hiddenSpirits: LiuyaoHiddenSpirit[];
  castingTime: Record<string, unknown> | null;
}

export interface LiuyaoCalculationResult extends CalculationResult {
  system: "liuyao";
  rawProfile: LiuyaoRawProfile;
}

/**
 * The only boundary that migration code needs to implement. No persistence,
 * session, or HTTP concerns belong in calculator modules.
 */
export interface CalculatorPort {
  calculate(request: CalculationRequest): Promise<CalculationResult>;
}

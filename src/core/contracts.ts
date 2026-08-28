import type { DayBoundaryConvention, RepeatedTimeDisambiguation, TimeBasis } from "../time/contracts.js";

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
  /** Deprecated core-only compatibility input; new MCP schemas never expose it. */
  standardLongitude?: number;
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

/**
 * The only boundary that migration code needs to implement. No persistence,
 * session, or HTTP concerns belong in calculator modules.
 */
export interface CalculatorPort {
  calculate(request: CalculationRequest): Promise<CalculationResult>;
}

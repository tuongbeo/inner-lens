import type { BaziProfile } from "../calculators/bazi/types.js";
import type { LiuyaoReading } from "../calculators/liuyao/types.js";
import type { ZiweiProfile } from "../calculators/ziwei/types.js";
import type { CanonicalId } from "../standards/canonical-id.js";
import type { SourceRef } from "../standards/types.js";
import type { DayBoundaryConvention, RepeatedTimeDisambiguation, TimeBasis } from "../time/contracts.js";

export const insightSystems = ["bazi", "ziwei", "liuyao"] as const;

export type InsightSystem = (typeof insightSystems)[number];

export interface TimeSelection {
  timezone?: string;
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
  /** Legacy longitude basis retained only for direct calculator compatibility. */
  standardLongitude?: number;
}

export type LiuyaoLineValue = 6 | 7 | 8 | 9;

/** Non-canonical presentation shape used only by Bazi follow-up helpers. */
export interface BaziPillar {
  stem: string;
  branch: string;
  tenGod: string;
  hiddenStems: Array<{ stem: string; tenGod: string }>;
  naYin: string;
}

export interface CastingTimeDetails extends TimeSelection {
  localDateTime: string;
  timezone: string;
}

export interface LiuyaoDetails {
  /** Six line values in casting order (bottom line first). */
  lines: [LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue];
  question?: string;
  subjectName?: string;
  /** Canonical offset-bearing instant used by the deterministic Liuyao core. */
  castAt?: string;
  timezone?: string;
  /** Recorded alongside castAt/timezone only for temporal-context provenance; the calculator never re-derives castAt from this. */
  timeBasis?: TimeBasis;
  /**
   * Free-text time horizon for the confirmed question (e.g. IL-TIF classification.timeHorizon).
   * Consumed only to derive `temporalContext.questionHorizon`'s normalized bucket; never persisted
   * verbatim in canonical output and never used to project a future natal-style pillar sequence.
   */
  timeHorizon?: string;
  /** Civil-time selection accepted by the confirmation-facing tool adapter. */
  castingTime?: CastingTimeDetails;
}

export type CalculationRequest =
  | { system: "bazi" | "ziwei"; birth: BirthDetails; liuyao?: never }
  | { system: "liuyao"; liuyao: LiuyaoDetails; birth?: never };

export interface CalculationResult extends Record<string, unknown> {
  system: InsightSystem;
  schemaVersion?: string;
  schoolProfileId?: CanonicalId;
  display?: Record<string, unknown>;
  assumptions: string[];
  provenance?: SourceRef[];
}

export type CanonicalCalculationResult = BaziProfile | ZiweiProfile | LiuyaoReading;

/** Stateless calculator boundary; persistence, sessions, and HTTP stay outside. */
export interface CalculatorPort {
  calculate(request: CalculationRequest): Promise<CalculationResult>;
}

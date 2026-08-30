import type { CanonicalId } from "../standards/canonical-id.js";
import type { SourceRef } from "../standards/types.js";
import type { BaziProfile } from "../calculators/bazi/types.js";
import type { LiuyaoReading } from "../calculators/liuyao/types.js";
import type { ZiweiProfile } from "../calculators/ziwei/types.js";

export const insightSystems = ["bazi", "ziwei", "liuyao"] as const;

export type InsightSystem = (typeof insightSystems)[number];

export interface BirthDetails {
  birthDate: string;
  birthTime?: string;
  timezone?: string;
  place?: string;
  calendar?: "gregorian" | "lunar";
  isLeapMonth?: boolean;
  gender?: "M" | "F";
  longitude?: number;
  standardLongitude?: number;
}

export type LiuyaoLineValue = 6 | 7 | 8 | 9;

export interface LiuyaoDetails {
  /** Six line values in casting order (bottom line first). */
  lines: [LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue];
  question?: string;
  castAt?: string;
  timezone?: string;
}

export type CalculationRequest =
  | { system: "bazi" | "ziwei"; birth: BirthDetails; liuyao?: never }
  | { system: "liuyao"; liuyao: LiuyaoDetails; birth?: never };

export interface CalculationResult extends Record<string, unknown> {
  system: InsightSystem;
  schemaVersion?: string;
  schoolProfileId?: CanonicalId;
  rawProfile?: Record<string, unknown>;
  display?: Record<string, unknown>;
  assumptions: string[];
  provenance?: SourceRef[];
}

export type CanonicalCalculationResult = BaziProfile | ZiweiProfile | LiuyaoReading;

/**
 * The only boundary that migration code needs to implement. No persistence,
 * session, or HTTP concerns belong in calculator modules.
 */
export interface CalculatorPort {
  calculate(request: CalculationRequest): Promise<CalculationResult>;
}

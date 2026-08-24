export const insightSystems = ["bazi", "ziwei"] as const;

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

export interface CalculationRequest {
  system: InsightSystem;
  birth: BirthDetails;
}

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

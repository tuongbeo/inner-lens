export const timeBases = ["civil", "local-mean-solar", "apparent-solar"] as const;
export type TimeBasis = (typeof timeBases)[number];

export const dayBoundaryConventions = ["civil-midnight", "zi-hour-start"] as const;
export type DayBoundaryConvention = (typeof dayBoundaryConventions)[number];

export type RepeatedTimeDisambiguation = "earlier" | "later";

export interface CivilDateTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

export interface SolarTimeInput {
  civilDateTime: CivilDateTimeParts;
  timezone: string;
  longitude?: number;
  timeBasis: TimeBasis;
  repeatedTimeDisambiguation?: RepeatedTimeDisambiguation;
}

export interface SolarTimeAudit {
  timeBasis: TimeBasis;
  timezone: string;
  longitude: number | null;
  inputLocalDateTime: string;
  utcInstant: string;
  utcOffsetMinutes: number;
  longitudeCorrectionMinutes: number | null;
  equationOfTimeMinutes: number;
  totalCorrectionMinutes: number;
  correctedLocalDateTime: string;
  corrected: CivilDateTimeParts;
  crossedCivilDate: boolean;
  changedHourBranch: boolean;
  algorithm: "noaa-gmd-fractional-year-v1";
  timezoneDataSource: "runtime-intl-iana";
  runtimeCompatibilityDate: "2026-05-03";
}

export interface BoundarySensitivity {
  materialChange: boolean;
  changedFields: Array<"civil-date" | "hour-branch" | "zi-day-convention">;
  dayBoundaryConvention: DayBoundaryConvention;
  effectiveTraditionalDate: string;
}

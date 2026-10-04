import { z } from "zod";

import type { DayBoundaryConvention, RepeatedTimeDisambiguation, TimeBasis } from "../time/contracts.js";

export const timeBasisField = z.enum(["civil", "local-mean-solar", "apparent-solar"])
  .optional()
  .describe("Time basis: civil, local mean solar, or apparent/true solar time. Omit to let the tool choose the traditionally appropriate default.");
export const dayBoundaryConventionField = z.enum(["civil-midnight", "zi-hour-start"])
  .default("civil-midnight")
  .describe("Late-Zi convention: keep 23:00-23:59 on the civil date or assign it to the next traditional day.");
export const repeatedTimeDisambiguationField = z.enum(["earlier", "later"])
  .optional()
  .describe("Required only when a historical DST rollback repeats the supplied local time.");
export const timezoneField = z.string().min(1).describe("Confirmed IANA timezone, for example Asia/Ho_Chi_Minh.");
export const longitudeField = z.number().min(-180).max(180).optional()
  .describe("Longitude in degrees, positive east; required for either solar time basis.");
export const localDateTimeField = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/)
  .describe("Local datetime without UTC offset: YYYY-MM-DDTHH:MM[:SS].");

export interface ToolTimeSelection {
  timezone: string;
  longitude?: number;
  timeBasis?: TimeBasis;
  dayBoundaryConvention?: DayBoundaryConvention;
  repeatedTimeDisambiguation?: RepeatedTimeDisambiguation;
}

export function validateSolarTimeSelection(input: ToolTimeSelection): string | null {
  const basis = input.timeBasis ?? "civil";
  if (basis !== "civil" && input.longitude === undefined) return `longitude is required for ${basis}`;
  return null;
}

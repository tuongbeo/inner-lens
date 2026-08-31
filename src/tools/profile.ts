import { z } from "zod";

import type { InsightSystem } from "../core/contracts.js";
import type { CanonicalNatalProfile, InsightService } from "../core/insight-service.js";

export const profileInputSchema = {
  system: z.enum(["bazi", "ziwei"]).describe("Traditional system to calculate: bazi or ziwei."),
  birthDate: z.string().date().describe("Birth date in ISO-8601 format: YYYY-MM-DD."),
  birthTime: z.string().time().optional().describe("Local birth time in 24-hour HH:MM format, if known."),
  timezone: z.string().optional().describe("IANA timezone, for example Asia/Ho_Chi_Minh. Required when birthTime is supplied."),
  place: z.string().trim().min(1).max(120).optional().describe("Birthplace, only when it materially affects the calculator."),
  calendar: z.enum(["gregorian", "lunar"]).default("gregorian").describe("Calendar used for the supplied date."),
  isLeapMonth: z.boolean().default(false).describe("Set true only for a leap lunar month."),
  gender: z.enum(["M", "F"]).describe("Gender used by the traditional Bazi life-cycle convention."),
  longitude: z.number().min(-180).max(180).optional().describe("Birthplace longitude for optional true-solar-time correction."),
  standardLongitude: z.number().min(-180).max(180).optional().describe("Standard longitude of the birth timezone, for example 105 for UTC+7."),
};

export type ProfileInput = {
  system: Exclude<InsightSystem, "liuyao">;
  birthDate: string;
  birthTime?: string;
  timezone?: string;
  place?: string;
  calendar?: "gregorian" | "lunar";
  isLeapMonth?: boolean;
  gender: "M" | "F";
  longitude?: number;
  standardLongitude?: number;
};

type ProfileTextContent = { type: "text"; text: string };

export type ProfileToolResult =
  | { content: ProfileTextContent[]; structuredContent: CanonicalNatalProfile; isError?: never }
  | { content: ProfileTextContent[]; isError: true; structuredContent?: never };

export async function generateProfile(service: InsightService, input: ProfileInput): Promise<ProfileToolResult> {
  if (input.birthTime && !input.timezone) {
    return {
      content: [{ type: "text" as const, text: "Please provide an IANA timezone when supplying a birth time." }],
      isError: true,
    };
  }

  try {
    const result = await service.getProfile({
      system: input.system,
      birth: {
        birthDate: input.birthDate,
        birthTime: input.birthTime,
        timezone: input.timezone,
        place: input.place,
        calendar: input.calendar ?? "gregorian",
        isLeapMonth: input.isLeapMonth ?? false,
        gender: input.gender,
        longitude: input.longitude,
        standardLongitude: input.standardLongitude,
      },
    });

    return {
      content: [{ type: "text" as const, text: JSON.stringify(result) }],
      structuredContent: result,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to calculate the requested profile.";
    return { content: [{ type: "text" as const, text: message }], isError: true };
  }
}

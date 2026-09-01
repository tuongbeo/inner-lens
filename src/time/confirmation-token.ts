import type { DayBoundaryConvention, RepeatedTimeDisambiguation, TimeBasis } from "./contracts.js";

export interface BirthConfirmationPayload {
  kind: "birth";
  system: "bazi" | "ziwei";
  subjectName?: string;
  birthDate: string;
  birthTime: string;
  calendar: "gregorian" | "lunar";
  isLeapMonth: boolean;
  gender: "M" | "F";
  timezone: string;
  longitude?: number;
  timeBasis: TimeBasis;
  dayBoundaryConvention: DayBoundaryConvention;
  repeatedTimeDisambiguation?: RepeatedTimeDisambiguation;
  place?: string;
}

export interface CastingConfirmationPayload {
  kind: "casting";
  castAtLocal: string;
  timezone: string;
  longitude?: number;
  timeBasis: TimeBasis;
  dayBoundaryConvention: DayBoundaryConvention;
  repeatedTimeDisambiguation?: RepeatedTimeDisambiguation;
}

export type ConfirmationPayload = BirthConfirmationPayload | CastingConfirmationPayload;

export interface BuildBirthConfirmationPayloadInput {
  system: "bazi" | "ziwei";
  subjectName?: string;
  birthDate: string;
  birthTime: string;
  gender: "M" | "F";
  timezone: string;
  longitude?: number;
  calendar?: "gregorian" | "lunar";
  isLeapMonth?: boolean;
  timeBasis?: TimeBasis;
  dayBoundaryConvention?: DayBoundaryConvention;
  repeatedTimeDisambiguation?: RepeatedTimeDisambiguation;
  place?: string;
}

/** Single source of truth for the birth-payload defaulting logic shared by confirm_birth_details and generate_personal_profile — keeps their tokens from silently drifting apart. */
export function buildBirthConfirmationPayload(input: BuildBirthConfirmationPayloadInput): BirthConfirmationPayload {
  return {
    kind: "birth",
    system: input.system,
    subjectName: input.subjectName,
    birthDate: input.birthDate,
    birthTime: input.birthTime,
    calendar: input.calendar ?? "gregorian",
    isLeapMonth: input.isLeapMonth ?? false,
    gender: input.gender,
    timezone: input.timezone,
    longitude: input.longitude,
    timeBasis: input.timeBasis ?? (input.longitude !== undefined ? "apparent-solar" : "civil"),
    dayBoundaryConvention: input.dayBoundaryConvention ?? "civil-midnight",
    repeatedTimeDisambiguation: input.repeatedTimeDisambiguation,
    place: input.place,
  };
}

export interface BuildCastingConfirmationPayloadInput {
  castAtLocal: string;
  timezone: string;
  longitude?: number;
  timeBasis?: TimeBasis;
  dayBoundaryConvention?: DayBoundaryConvention;
  repeatedTimeDisambiguation?: RepeatedTimeDisambiguation;
}

/** Single source of truth for the casting-payload defaulting logic shared by confirm_casting_details and cast_liuyao. */
export function buildCastingConfirmationPayload(input: BuildCastingConfirmationPayloadInput): CastingConfirmationPayload {
  return {
    kind: "casting",
    castAtLocal: input.castAtLocal,
    timezone: input.timezone,
    longitude: input.longitude,
    timeBasis: input.timeBasis ?? "civil",
    dayBoundaryConvention: input.dayBoundaryConvention ?? "civil-midnight",
    repeatedTimeDisambiguation: input.repeatedTimeDisambiguation,
  };
}

export const CONFIRMATION_TTL_MINUTES = 10;

interface EncodedToken {
  payload: ConfirmationPayload;
  issuedAt: number;
}

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(input: string): string {
  const paddingNeeded = (4 - (input.length % 4)) % 4;
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat(paddingNeeded);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeConfirmationToken(payload: ConfirmationPayload, issuedAt: number): string {
  return toBase64Url(JSON.stringify({ payload, issuedAt }));
}

export function decodeConfirmationToken(token: string): EncodedToken | null {
  try {
    const parsed = JSON.parse(fromBase64Url(token));
    if (
      typeof parsed !== "object" || parsed === null ||
      typeof parsed.issuedAt !== "number" ||
      typeof parsed.payload !== "object" || parsed.payload === null
    ) {
      return null;
    }
    return parsed as EncodedToken;
  } catch {
    return null;
  }
}

export type ConfirmationValidation =
  | { valid: true }
  | { valid: false; reason: "missing" | "malformed" | "expired" | `mismatched:${string}` };

export function validateConfirmationToken(
  token: string | undefined,
  currentPayload: ConfirmationPayload,
  ttlMinutes: number,
  now: number,
): ConfirmationValidation {
  if (!token) return { valid: false, reason: "missing" };
  const decoded = decodeConfirmationToken(token);
  if (!decoded) return { valid: false, reason: "malformed" };
  if (now - decoded.issuedAt > ttlMinutes * 60_000) return { valid: false, reason: "expired" };
  if (decoded.issuedAt > now) return { valid: false, reason: "malformed" };

  const decodedRecord = decoded.payload as unknown as Record<string, unknown>;
  const currentRecord = currentPayload as unknown as Record<string, unknown>;
  const allKeys = new Set([...Object.keys(decodedRecord), ...Object.keys(currentRecord)]);
  // Every ConfirmationPayload field is a JSON primitive (string/number/boolean/undefined); a future
  // nested-object field would always compare unequal here by reference, not by value.
  for (const key of allKeys) {
    if (decodedRecord[key] !== currentRecord[key]) {
      return { valid: false, reason: `mismatched:${key}` };
    }
  }
  return { valid: true };
}

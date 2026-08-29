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

  const decodedRecord = decoded.payload as unknown as Record<string, unknown>;
  const currentRecord = currentPayload as unknown as Record<string, unknown>;
  const allKeys = new Set([...Object.keys(decodedRecord), ...Object.keys(currentRecord)]);
  for (const key of allKeys) {
    if (decodedRecord[key] !== currentRecord[key]) {
      return { valid: false, reason: `mismatched:${key}` };
    }
  }
  return { valid: true };
}

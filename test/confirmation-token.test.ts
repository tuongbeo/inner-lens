import { describe, expect, it } from "vitest";

import {
  buildBirthConfirmationPayload,
  buildCastingConfirmationPayload,
  CONFIRMATION_TTL_MINUTES,
  decodeConfirmationToken,
  encodeConfirmationToken,
  validateConfirmationToken,
  type BirthConfirmationPayload,
  type CastingConfirmationPayload,
} from "../src/time/confirmation-token.js";

const birthPayload: BirthConfirmationPayload = {
  kind: "birth",
  system: "ziwei",
  subjectName: "Nguyễn Văn A",
  birthDate: "1991-02-01",
  birthTime: "19:45",
  calendar: "gregorian",
  isLeapMonth: false,
  gender: "M",
  timezone: "Asia/Ho_Chi_Minh",
  longitude: undefined,
  timeBasis: "civil",
  dayBoundaryConvention: "civil-midnight",
  repeatedTimeDisambiguation: undefined,
  place: "Hà Nội",
};

describe("buildBirthConfirmationPayload effective time basis", () => {
  const base = {
    system: "ziwei" as const, birthDate: "1991-02-01", birthTime: "19:45", gender: "M" as const,
    timezone: "Asia/Ho_Chi_Minh",
  };

  it("defaults to apparent-solar when timeBasis is omitted and a longitude is available", () => {
    const payload = buildBirthConfirmationPayload({ ...base, longitude: 105.8542 });
    expect(payload.timeBasis).toBe("apparent-solar");
  });

  it("defaults to civil when timeBasis is omitted and no longitude is available", () => {
    const payload = buildBirthConfirmationPayload({ ...base });
    expect(payload.timeBasis).toBe("civil");
  });

  it("keeps an explicit civil choice even when a longitude is available", () => {
    const payload = buildBirthConfirmationPayload({ ...base, longitude: 105.8542, timeBasis: "civil" });
    expect(payload.timeBasis).toBe("civil");
  });

  it("keeps an explicit apparent-solar choice unchanged", () => {
    const payload = buildBirthConfirmationPayload({ ...base, longitude: 105.8542, timeBasis: "apparent-solar" });
    expect(payload.timeBasis).toBe("apparent-solar");
  });
});

describe("buildCastingConfirmationPayload effective time basis (unchanged default)", () => {
  it("stays civil when timeBasis is omitted even when a longitude is available (Liuyao casting carve-out)", () => {
    const payload = buildCastingConfirmationPayload({
      castAtLocal: "2026-08-28T22:15:00", timezone: "Asia/Ho_Chi_Minh", longitude: 105.8542,
    });
    expect(payload.timeBasis).toBe("civil");
  });
});

describe("confirmation-token", () => {
  it("round-trips a payload through encode/decode", () => {
    const issuedAt = 1_000_000;
    const token = encodeConfirmationToken(birthPayload, issuedAt);
    const decoded = decodeConfirmationToken(token);
    expect(decoded).toEqual({ payload: birthPayload, issuedAt });
  });

  it("returns null for a malformed token", () => {
    expect(decodeConfirmationToken("not-a-real-token")).toBeNull();
    expect(decodeConfirmationToken("")).toBeNull();
  });

  it("accepts a token within the TTL and rejects one past it", () => {
    const issuedAt = 1_000_000;
    const token = encodeConfirmationToken(birthPayload, issuedAt);
    const withinTtl = validateConfirmationToken(token, birthPayload, CONFIRMATION_TTL_MINUTES, issuedAt + CONFIRMATION_TTL_MINUTES * 60_000 - 1);
    expect(withinTtl).toEqual({ valid: true });
    const pastTtl = validateConfirmationToken(token, birthPayload, CONFIRMATION_TTL_MINUTES, issuedAt + CONFIRMATION_TTL_MINUTES * 60_000 + 1);
    expect(pastTtl).toEqual({ valid: false, reason: "expired" });
  });

  it("rejects a missing token", () => {
    expect(validateConfirmationToken(undefined, birthPayload, CONFIRMATION_TTL_MINUTES, 1_000_000)).toEqual({
      valid: false, reason: "missing",
    });
  });

  it("rejects a malformed token", () => {
    expect(validateConfirmationToken("garbage", birthPayload, CONFIRMATION_TTL_MINUTES, 1_000_000)).toEqual({
      valid: false, reason: "malformed",
    });
  });

  it("detects a field mismatch by name", () => {
    const issuedAt = 1_000_000;
    const token = encodeConfirmationToken(birthPayload, issuedAt);
    const changed: BirthConfirmationPayload = { ...birthPayload, birthTime: "20:00" };
    expect(validateConfirmationToken(token, changed, CONFIRMATION_TTL_MINUTES, issuedAt)).toEqual({
      valid: false, reason: "mismatched:birthTime",
    });
  });

  it("rejects a token whose kind does not match the current payload's kind", () => {
    const issuedAt = 1_000_000;
    const token = encodeConfirmationToken(birthPayload, issuedAt);
    const castingPayload: CastingConfirmationPayload = {
      kind: "casting", castAtLocal: "2026-08-28T22:15:00", timezone: "Asia/Ho_Chi_Minh",
      longitude: undefined, timeBasis: "civil", dayBoundaryConvention: "civil-midnight",
      repeatedTimeDisambiguation: undefined,
    };
    expect(validateConfirmationToken(token, castingPayload, CONFIRMATION_TTL_MINUTES, issuedAt)).toEqual({
      valid: false, reason: "mismatched:kind",
    });
  });
});

import { describe, expect, it } from "vitest";

import { confirmBirthDetails } from "../src/tools/confirm-birth-details.js";
import {
  buildBirthConfirmationPayload,
  CONFIRMATION_TTL_MINUTES,
  decodeConfirmationToken,
  validateConfirmationToken,
} from "../src/time/confirmation-token.js";

describe("confirmBirthDetails", () => {
  it("returns a Vietnamese summary and a token with no token/expiry text leaked into content", () => {
    const result = confirmBirthDetails({
      system: "bazi", birthDate: "1990-01-01", birthTime: "08:00", timezone: "Asia/Ho_Chi_Minh", gender: "M",
    });
    expect(result.isError).toBeUndefined();
    const text = result.content[0]!.text;
    expect(text).toContain("Ngày giờ sinh");
    expect(text).not.toMatch(/token/i);
    const structured = result.structuredContent as { confirmationToken: string };
    expect(typeof structured.confirmationToken).toBe("string");
    expect(decodeConfirmationToken(structured.confirmationToken)).not.toBeNull();
  });

  it("resolves timezone and longitude from a recognized Vietnamese place when timezone is omitted", () => {
    const result = confirmBirthDetails({
      system: "ziwei", birthDate: "1991-02-01", birthTime: "19:45", place: "Hà Nội", gender: "M",
    });
    expect(result.isError).toBeUndefined();
    const structured = result.structuredContent as { resolvedFields: { timezone: string; longitude?: number } };
    expect(structured.resolvedFields).toMatchObject({ timezone: "Asia/Ho_Chi_Minh", longitude: 105.8542 });
    expect(result.content[0]!.text).toContain("Kinh độ ước tính theo trung tâm hành chính Hà Nội");
  });

  it("recommends apparent-solar and previews both bases when a longitude is available", () => {
    const result = confirmBirthDetails({
      system: "bazi", birthDate: "1991-02-01", birthTime: "19:45", place: "Hà Nội", gender: "M",
    });
    const text = result.content[0]!.text;
    expect(text).toContain("Giờ mặt trời thực");
    expect(text).toContain("Giờ dân sự");
  });

  it("errors clearly when neither timezone nor a resolvable place is supplied", () => {
    const result = confirmBirthDetails({
      system: "bazi", birthDate: "1990-01-01", birthTime: "08:00", gender: "M",
    });
    expect(result.isError).toBe(true);
    expect(result.content[0]!.text).toContain("múi giờ IANA");
  });

  it("errors clearly when the place is not in the Vietnam table and no timezone is supplied", () => {
    const result = confirmBirthDetails({
      system: "bazi", birthDate: "1990-01-01", birthTime: "08:00", place: "Atlantis", gender: "M",
    });
    expect(result.isError).toBe(true);
  });

  it("surfaces the ambiguous-time error for a repeated DST-fallback local time when disambiguation is omitted", () => {
    const result = confirmBirthDetails({
      system: "bazi", birthDate: "2024-11-03", birthTime: "01:30", timezone: "America/New_York", gender: "M",
    });
    expect(result.isError).toBe(true);
    expect(result.content[0]!.text).toMatch(/ambiguous/i);
  });

  it("resolves a repeated DST-fallback local time without error when repeatedTimeDisambiguation is supplied", () => {
    const result = confirmBirthDetails({
      system: "bazi", birthDate: "2024-11-03", birthTime: "01:30", timezone: "America/New_York", gender: "M",
      repeatedTimeDisambiguation: "earlier",
    });
    expect(result.isError).toBeUndefined();
  });

  it("regression: a first call's civil-bound token does not validate an apparent-solar calculation, but a second call made with timeBasis=apparent-solar (Finding 1's two-call pattern) does", () => {
    const baseArgs = {
      system: "bazi" as const, subjectName: "An", birthDate: "1991-02-01", birthTime: "19:45",
      place: "Hà Nội", gender: "M" as const,
    };

    // First call: no explicit timeBasis, so Zod's real-transport default (and the tool's own
    // fallback) binds the token to "civil" even though the summary recommends apparent-solar.
    const firstCall = confirmBirthDetails(baseArgs);
    expect(firstCall.isError).toBeUndefined();
    const firstStructured = firstCall.structuredContent as {
      confirmationToken: string;
      resolvedFields: { timezone: string; longitude?: number };
    };
    const { timezone, longitude } = firstStructured.resolvedFields;
    expect(longitude).toBe(105.8542);

    const apparentSolarCalculationPayload = buildBirthConfirmationPayload({
      ...baseArgs, timezone, longitude, timeBasis: "apparent-solar",
    });

    const firstTokenAgainstApparentSolar = validateConfirmationToken(
      firstStructured.confirmationToken, apparentSolarCalculationPayload, CONFIRMATION_TTL_MINUTES, Date.now(),
    );
    expect(firstTokenAgainstApparentSolar).toEqual({ valid: false, reason: "mismatched:timeBasis" });

    // Second call: the model now knows the user chose apparent-solar, and relays the same
    // resolvedFields from the first call — this produces a token actually bound to apparent-solar.
    const secondCall = confirmBirthDetails({ ...baseArgs, timezone, longitude, timeBasis: "apparent-solar" });
    expect(secondCall.isError).toBeUndefined();
    expect(secondCall.content[0]!.text).toContain("đã dùng giờ mặt trời thực theo lựa chọn của bạn");
    const secondStructured = secondCall.structuredContent as { confirmationToken: string };

    const secondTokenAgainstApparentSolar = validateConfirmationToken(
      secondStructured.confirmationToken, apparentSolarCalculationPayload, CONFIRMATION_TTL_MINUTES, Date.now(),
    );
    expect(secondTokenAgainstApparentSolar).toEqual({ valid: true });
  });
});

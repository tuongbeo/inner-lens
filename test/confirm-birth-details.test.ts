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

  it("marks apparent-solar as the default and civil as the alternative when timeBasis is omitted and a longitude is available", () => {
    const result = confirmBirthDetails({
      system: "bazi", birthDate: "1991-02-01", birthTime: "19:45", place: "Hà Nội", gender: "M",
    });
    const text = result.content[0]!.text;
    expect(text).toContain("đang dùng làm mặc định");
    expect(text).toContain("Bạn có muốn đổi sang giờ dân sự thay vì giờ mặt trời thực không?");
  });

  it("marks civil as the explicit choice and apparent-solar as the alternative when timeBasis is explicitly civil", () => {
    const result = confirmBirthDetails({
      system: "bazi", birthDate: "1991-02-01", birthTime: "19:45", place: "Hà Nội", gender: "M",
      timeBasis: "civil",
    });
    const text = result.content[0]!.text;
    expect(text).toContain("theo lựa chọn của bạn");
    expect(text).not.toContain("đang dùng làm mặc định");
  });

  it("asks only whether the details are correct when no longitude is available at all", () => {
    const result = confirmBirthDetails({
      system: "bazi", birthDate: "1990-01-01", birthTime: "08:00", timezone: "Asia/Ho_Chi_Minh", gender: "M",
    });
    const text = result.content[0]!.text;
    expect(text).not.toContain("Giờ mặt trời thực");
    expect(text.trim().endsWith("Thông tin trên đã đúng chưa?")).toBe(true);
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

  it("regression: a first call's apparent-solar-bound token (the new default when a longitude is available) does not validate a civil calculation, but a second call made with timeBasis=\"civil\" (the user opts out of the default) does", () => {
    const baseArgs = {
      system: "bazi" as const, subjectName: "An", birthDate: "1991-02-01", birthTime: "19:45",
      place: "Hà Nội", gender: "M" as const,
    };

    // First call: no explicit timeBasis, so the new default binds the token to apparent-solar
    // because a longitude resolves from the place table.
    const firstCall = confirmBirthDetails(baseArgs);
    expect(firstCall.isError).toBeUndefined();
    const firstStructured = firstCall.structuredContent as {
      confirmationToken: string;
      resolvedFields: { timezone: string; longitude?: number };
    };
    const { timezone, longitude } = firstStructured.resolvedFields;
    expect(longitude).toBe(105.8542);

    const civilCalculationPayload = buildBirthConfirmationPayload({
      ...baseArgs, timezone, longitude, timeBasis: "civil",
    });

    const firstTokenAgainstCivil = validateConfirmationToken(
      firstStructured.confirmationToken, civilCalculationPayload, CONFIRMATION_TTL_MINUTES, Date.now(),
    );
    expect(firstTokenAgainstCivil).toEqual({ valid: false, reason: "mismatched:timeBasis" });

    // Second call: the user prefers civil time, so the model calls confirm_birth_details again
    // with timeBasis="civil" explicitly, relaying the same resolvedFields from the first call.
    const secondCall = confirmBirthDetails({ ...baseArgs, timezone, longitude, timeBasis: "civil" });
    expect(secondCall.isError).toBeUndefined();
    const secondStructured = secondCall.structuredContent as { confirmationToken: string };

    const secondTokenAgainstCivil = validateConfirmationToken(
      secondStructured.confirmationToken, civilCalculationPayload, CONFIRMATION_TTL_MINUTES, Date.now(),
    );
    expect(secondTokenAgainstCivil).toEqual({ valid: true });
  });

  it("states both previews and names the actual basis when an explicit basis other than civil/apparent-solar is requested", () => {
    const result = confirmBirthDetails({
      system: "bazi", birthDate: "1991-02-01", birthTime: "19:45", place: "Hà Nội", gender: "M",
      timeBasis: "local-mean-solar",
    });
    const text = result.content[0]!.text;
    expect(text).toContain("Giờ dân sự");
    expect(text).toContain("Giờ mặt trời thực");
    expect(text).toContain("Đã yêu cầu dùng local-mean-solar");
    expect(text).not.toContain("theo lựa chọn của bạn");
  });
});

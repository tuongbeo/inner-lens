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

describe("confirmBirthDetails numbered choices", () => {
  const BLOCK = "Lựa chọn cần bạn xác nhận:";
  const summary = (input: Partial<Parameters<typeof confirmBirthDetails>[0]>) =>
    (confirmBirthDetails({ system: "bazi", birthDate: "1991-09-01", birthTime: "08:30", place: "Hà Nội", gender: "M", ...input } as never).content[0] as { text: string }).text;

  it("adds no choice block when nothing is ambiguous", () => {
    for (const text of [summary({}), summary({ birthTime: "12:30" }), summary({ timezone: "Asia/Ho_Chi_Minh", place: undefined })]) {
      expect(text).not.toContain(BLOCK);
      expect(text).not.toContain("Tháng nhuận");
      expect(text).not.toContain("Ranh giới giờ Tý");
    }
  });

  it("lists civil and solar time as numbered options when the correction moves the two-hour branch", () => {
    const text = summary({ birthTime: "06:58" });
    expect(text).toContain(BLOCK);
    expect(text).toMatch(/1\. Giờ mặt trời thực[^\n]*1991-09-01T07:00:58/);
    expect(text).toMatch(/2\. Giờ dân sự[^\n]*1991-09-01T06:58:00/);
    const lines = text.split("\n");
    expect(lines.at(-1)).toContain("Thông tin trên đã đúng chưa?");
    expect(lines.indexOf(BLOCK)).toBeLessThan(lines.length - 1);
  });

  it("does not ask again when the user already chose civil time", () => {
    expect(summary({ birthTime: "06:58", timeBasis: "civil" })).not.toContain(BLOCK);
  });

  it("lists the leap month choice only for a lunar year whose leap month equals the stated month", () => {
    const leap = summary({ calendar: "lunar", birthDate: "2023-02-10", place: undefined, timezone: "Asia/Ho_Chi_Minh" });
    expect(leap).toContain(BLOCK);
    expect(leap).toMatch(/Tháng nhuận/);
    expect(leap).toMatch(/1\. Không nhuận/);
    expect(leap).toMatch(/2\. Nhuận/);
    const none = summary({ calendar: "lunar", birthDate: "2024-02-10", place: undefined, timezone: "Asia/Ho_Chi_Minh" });
    expect(none).not.toContain(BLOCK);
    expect(none).not.toContain("Tháng nhuận");
    const otherMonth = summary({ calendar: "lunar", birthDate: "2023-03-10", place: undefined, timezone: "Asia/Ho_Chi_Minh" });
    expect(otherMonth).not.toContain("Tháng nhuận");
  });

  it("lists the Zi-hour boundary choice with both dates only when the corrected hour is 23", () => {
    const late = summary({ birthTime: "23:40", timeBasis: "civil", place: undefined, timezone: "Asia/Ho_Chi_Minh" });
    expect(late).toContain(BLOCK);
    expect(late).toContain("Ranh giới giờ Tý");
    expect(late).toMatch(/1\. [^\n]*1991-09-01/);
    expect(late).toMatch(/2\. [^\n]*1991-09-02/);
    expect(summary({ birthTime: "22:40", timeBasis: "civil", place: undefined, timezone: "Asia/Ho_Chi_Minh" })).not.toContain("Ranh giới giờ Tý");
  });
  it("does not ask a choice again once the matching input already carries the answer", () => {
    expect(summary({ birthTime: "06:58", timeBasis: "apparent-solar" })).not.toContain(BLOCK);
    const leap = summary({ calendar: "lunar", isLeapMonth: true, birthDate: "2023-02-10", place: undefined, timezone: "Asia/Ho_Chi_Minh" });
    expect(leap).not.toContain("Tháng nhuận (năm");
    const zi = summary({ birthTime: "23:40", timeBasis: "civil", dayBoundaryConvention: "zi-hour-start", place: undefined, timezone: "Asia/Ho_Chi_Minh" });
    expect(zi).not.toContain("Ranh giới giờ Tý");
  });

  it("asks the Zi boundary for whichever basis the user may pick in the same turn", () => {
    const solarLate = summary({ birthTime: "22:58" });
    expect(solarLate).toContain("Giờ tính lá số");
    expect(solarLate).toContain("Ranh giới giờ Tý");
    expect(solarLate).toMatch(/Ranh giới giờ Tý[^\n]*giờ mặt trời thực/);
    const civilLate = summary({ birthTime: "23:02", longitude: 104, timezone: "Asia/Ho_Chi_Minh", place: undefined });
    expect(civilLate).toContain("Giờ tính lá số");
    expect(civilLate).toContain("Ranh giới giờ Tý");
    expect(civilLate).toMatch(/Ranh giới giờ Tý[^\n]*giờ dân sự/);
  });

  it("does not offer a leap month the calendar cannot represent", () => {
    expect(summary({ calendar: "lunar", birthDate: "2023-02-30", place: undefined, timezone: "Asia/Ho_Chi_Minh" })).not.toContain("Tháng nhuận (năm");
  });
});

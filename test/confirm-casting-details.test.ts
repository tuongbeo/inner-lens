import { describe, expect, it } from "vitest";

import { confirmCastingDetails } from "../src/tools/confirm-casting-details.js";
import { decodeConfirmationToken } from "../src/time/confirmation-token.js";

describe("confirmCastingDetails", () => {
  it("returns a Vietnamese summary and a token with no token/expiry text leaked into content", () => {
    const result = confirmCastingDetails({ castAtLocal: "2026-08-28T22:15:00", timezone: "Asia/Ho_Chi_Minh" });
    expect(result.isError).toBeUndefined();
    const text = result.content[0]!.text;
    expect(text).toContain("Thời điểm gieo quẻ");
    expect(text).not.toMatch(/token/i);
    const structured = result.structuredContent as { confirmationToken: string };
    expect(decodeConfirmationToken(structured.confirmationToken)).not.toBeNull();
  });

  it("resolves timezone and longitude from a recognized Vietnamese place when timezone is omitted", () => {
    const result = confirmCastingDetails({ castAtLocal: "2026-08-28T22:15:00", place: "Đà Nẵng" });
    expect(result.isError).toBeUndefined();
    const structured = result.structuredContent as { resolvedFields: { timezone: string; longitude?: number } };
    expect(structured.resolvedFields).toMatchObject({ timezone: "Asia/Ho_Chi_Minh", longitude: 108.2022 });
  });

  it("states the casting-time audit does not add Na Jia or calendrical features", () => {
    const result = confirmCastingDetails({ castAtLocal: "2026-08-28T22:15:00", timezone: "Asia/Ho_Chi_Minh" });
    expect(result.content[0]!.text).toContain("không tính Nạp Giáp");
  });

  it("errors clearly when neither timezone nor a resolvable place is supplied", () => {
    const result = confirmCastingDetails({ castAtLocal: "2026-08-28T22:15:00" });
    expect(result.isError).toBe(true);
    expect(result.content[0]!.text).toContain("múi giờ IANA");
  });

  it("errors clearly on an invalid castAtLocal value", () => {
    const result = confirmCastingDetails({ castAtLocal: "not-a-datetime", timezone: "Asia/Ho_Chi_Minh" });
    expect(result.isError).toBe(true);
  });
});

describe("confirmCastingDetails numbered choices", () => {
  const BLOCK = "Lựa chọn cần bạn xác nhận:";
  const summary = (input: Record<string, unknown>) => (confirmCastingDetails(input as never).content[0] as { text: string }).text;

  it("lists civil and solar time only when the correction moves the date or the two-hour branch", () => {
    const crossing = summary({ castAtLocal: "2026-09-01T06:58:00", place: "Hà Nội" });
    expect(crossing).toContain(BLOCK);
    expect(crossing).toMatch(/1\. Giờ dân sự/);
    expect(crossing).toMatch(/2\. Giờ mặt trời thực/);
    expect(summary({ castAtLocal: "2026-09-01T08:30:00", place: "Hà Nội" })).not.toContain(BLOCK);
    expect(summary({ castAtLocal: "2026-09-01T06:58:00", timezone: "Asia/Ho_Chi_Minh" })).not.toContain(BLOCK);
  });
});

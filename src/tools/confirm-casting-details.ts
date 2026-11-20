import { z } from "zod";

import type { DayBoundaryConvention, RepeatedTimeDisambiguation, TimeBasis } from "../time/contracts.js";
import { buildCastingConfirmationPayload, encodeConfirmationToken } from "../time/confirmation-token.js";
import { lookupVietnamPlace } from "../time/place-lookup.js";
import { normalizeSolarTime, parseLocalDateTime } from "../time/solar-time-normalizer.js";
import {
  dayBoundaryConventionField,
  localDateTimeField,
  longitudeField,
  repeatedTimeDisambiguationField,
  timeBasisField,
  timezoneField,
  validateSolarTimeSelection,
} from "./time-input.js";

export const confirmCastingDetailsInputSchema = {
  castAtLocal: localDateTimeField,
  timezone: timezoneField.optional().describe("Confirmed IANA timezone. Omit only when place resolves to a known Vietnamese province/city."),
  place: z.string().trim().min(1).max(120).optional().describe("Casting location exactly as the user stated it; used to resolve timezone/longitude when timezone is omitted."),
  longitude: longitudeField,
  timeBasis: timeBasisField,
  dayBoundaryConvention: dayBoundaryConventionField,
  repeatedTimeDisambiguation: repeatedTimeDisambiguationField,
};

export const confirmCastingDetailsOutputSchema = {
  confirmationToken: z.string(),
  confirmationSummary: z.string().min(1).describe("Vietnamese confirmation summary. Relay verbatim and wait for explicit user agreement before using the token."),
  resolvedFields: z.object({ timezone: z.string(), longitude: z.number().optional() }),
};

export type ConfirmCastingDetailsInput = {
  castAtLocal: string;
  timezone?: string;
  place?: string;
  longitude?: number;
  timeBasis?: TimeBasis;
  dayBoundaryConvention?: DayBoundaryConvention;
  repeatedTimeDisambiguation?: RepeatedTimeDisambiguation;
};

export function confirmCastingDetails(input: ConfirmCastingDetailsInput) {
  let resolvedTimezone = input.timezone;
  let resolvedLongitude = input.longitude;
  let placeNote: string | null = null;

  if (input.place) {
    const looked = lookupVietnamPlace(input.place);
    if (looked) {
      if (!resolvedTimezone) resolvedTimezone = looked.timezone;
      if (resolvedLongitude === undefined) resolvedLongitude = looked.lon;
      placeNote = `Kinh độ ước tính theo trung tâm hành chính ${looked.canonicalName} (${looked.matchType === "exact" ? "khớp chính xác" : "khớp gần đúng"} với "${input.place}").`;
    }
  }

  if (!resolvedTimezone) {
    return {
      content: [{
        type: "text" as const,
        text: `Cần biết múi giờ IANA (ví dụ Asia/Ho_Chi_Minh) hoặc một tỉnh/thành Việt Nam nhận diện được cho địa điểm gieo quẻ "${input.place ?? "(chưa cung cấp)"}" trước khi xác nhận.`,
      }],
      isError: true,
    };
  }

  const solarTimeError = validateSolarTimeSelection({
    timezone: resolvedTimezone, longitude: resolvedLongitude,
    timeBasis: input.timeBasis, dayBoundaryConvention: input.dayBoundaryConvention,
    repeatedTimeDisambiguation: input.repeatedTimeDisambiguation,
  });
  if (solarTimeError) {
    return {
      content: [{ type: "text" as const, text: `Chưa đủ kinh độ để dùng ${input.timeBasis ?? "giờ đã chọn"} — cần cung cấp kinh độ hoặc một địa điểm gieo quẻ nhận diện được để tự tính kinh độ.` }],
      isError: true,
    };
  }

  let civilAudit;
  let apparentAudit;
  try {
    const civil = parseLocalDateTime(input.castAtLocal);
    civilAudit = normalizeSolarTime({
      civilDateTime: civil, timezone: resolvedTimezone, timeBasis: "civil",
      repeatedTimeDisambiguation: input.repeatedTimeDisambiguation,
    });
    apparentAudit = resolvedLongitude === undefined ? null : normalizeSolarTime({
      civilDateTime: civil, timezone: resolvedTimezone, longitude: resolvedLongitude, timeBasis: "apparent-solar",
      repeatedTimeDisambiguation: input.repeatedTimeDisambiguation,
    });
  } catch (error) {
    const message = error instanceof Error ? `Không thể chuẩn hoá thời điểm gieo quẻ: ${error.message}` : "Không thể chuẩn hoá thời điểm gieo quẻ.";
    return { content: [{ type: "text" as const, text: message }], isError: true };
  }

  const lines: string[] = [
    "Trước khi gieo quẻ, xác nhận lại với bạn:",
    `- Thời điểm gieo quẻ: ${input.castAtLocal}`,
    `- Địa điểm: ${input.place ?? "chưa cung cấp"}`,
    `- Múi giờ: ${resolvedTimezone}${placeNote ? " — " + placeNote : ""}`,
    `- Giờ dân sự (civil): ${civilAudit.correctedLocalDateTime}`,
  ];
  if (apparentAudit) {
    lines.push(`- Giờ mặt trời thực (apparent-solar, kinh độ ${resolvedLongitude}°): ${apparentAudit.correctedLocalDateTime}.`);
  }
  if (apparentAudit && input.timeBasis === undefined && (apparentAudit.crossedCivilDate || apparentAudit.changedHourBranch)) {
    lines.push(
      "Lựa chọn cần bạn xác nhận:",
      "1) Giờ tính quẻ",
      `   1. Giờ dân sự: ${civilAudit.correctedLocalDateTime} (mặc định)`,
      `   2. Giờ mặt trời thực: ${apparentAudit.correctedLocalDateTime}`,
    );
  }
  const alreadyChoseApparentSolar = apparentAudit !== null && input.timeBasis === "apparent-solar";
  lines.push(
    `Lưu ý: đây chỉ là bản ghi thời gian gieo quẻ, không tính Nạp Giáp, Lục Thân, Lục Thú, hay Không Vong. Thông tin trên đã đúng chưa?${alreadyChoseApparentSolar ? " (đã dùng giờ mặt trời thực theo lựa chọn của bạn)" : ""}`,
  );

  const payload = buildCastingConfirmationPayload({
    castAtLocal: input.castAtLocal,
    timezone: resolvedTimezone,
    longitude: resolvedLongitude,
    timeBasis: input.timeBasis,
    dayBoundaryConvention: input.dayBoundaryConvention,
    repeatedTimeDisambiguation: input.repeatedTimeDisambiguation,
  });

  return {
    content: [{ type: "text" as const, text: lines.join("\n") }],
    structuredContent: {
      confirmationSummary: lines.join("\n"),
      confirmationToken: encodeConfirmationToken(payload, Date.now()),
      resolvedFields: { timezone: resolvedTimezone, longitude: resolvedLongitude },
    },
  };
}

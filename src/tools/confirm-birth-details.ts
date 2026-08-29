import { z } from "zod";

import type { DayBoundaryConvention, RepeatedTimeDisambiguation, TimeBasis } from "../time/contracts.js";
import { encodeConfirmationToken, type BirthConfirmationPayload } from "../time/confirmation-token.js";
import { resolveBirthCivilDateTime } from "../time/birth-civil-time.js";
import { lookupVietnamPlace } from "../time/place-lookup.js";
import { normalizeSolarTime } from "../time/solar-time-normalizer.js";
import {
  dayBoundaryConventionField,
  longitudeField,
  repeatedTimeDisambiguationField,
  timeBasisField,
  timezoneField,
} from "./time-input.js";

export const confirmBirthDetailsInputSchema = {
  system: z.enum(["bazi", "ziwei"]).describe("Traditional system this confirmation is for: bazi or ziwei."),
  subjectName: z.string().trim().min(1).max(120).optional().describe("Name of the chart subject as stated in this conversation; omit when the user did not provide one."),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("Confirmed birth date in unambiguous YYYY-MM-DD form; validation uses the selected calendar."),
  birthTime: z.string().time().describe("Confirmed local birth time in 24-hour HH:MM format."),
  timezone: timezoneField.optional().describe("Confirmed IANA timezone. Omit only when place resolves to a known Vietnamese province/city."),
  place: z.string().trim().min(1).max(120).optional().describe("Birthplace exactly as the user stated it; used to resolve timezone/longitude when timezone is omitted."),
  calendar: z.enum(["gregorian", "lunar"]).default("gregorian").describe("Calendar used for the supplied date."),
  isLeapMonth: z.boolean().default(false).describe("Set true only for a leap lunar month."),
  gender: z.enum(["M", "F"]).describe("Gender used by the traditional Bazi life-cycle convention."),
  longitude: longitudeField,
  timeBasis: timeBasisField,
  dayBoundaryConvention: dayBoundaryConventionField,
  repeatedTimeDisambiguation: repeatedTimeDisambiguationField,
};

export type ConfirmBirthDetailsInput = {
  system: "bazi" | "ziwei";
  subjectName?: string;
  birthDate: string;
  birthTime: string;
  timezone?: string;
  place?: string;
  calendar?: "gregorian" | "lunar";
  isLeapMonth?: boolean;
  gender: "M" | "F";
  longitude?: number;
  timeBasis?: TimeBasis;
  dayBoundaryConvention?: DayBoundaryConvention;
  repeatedTimeDisambiguation?: RepeatedTimeDisambiguation;
};

export function confirmBirthDetails(input: ConfirmBirthDetailsInput) {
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
        text: `Cần biết múi giờ IANA (ví dụ Asia/Ho_Chi_Minh) hoặc một tỉnh/thành Việt Nam nhận diện được cho nơi sinh "${input.place ?? "(chưa cung cấp)"}" trước khi xác nhận.`,
      }],
      isError: true,
    };
  }

  const calendar = input.calendar ?? "gregorian";
  const isLeapMonth = input.isLeapMonth ?? false;

  let civilAudit;
  let apparentAudit;
  try {
    const civil = resolveBirthCivilDateTime({
      birthDate: input.birthDate, birthTime: input.birthTime, calendar, isLeapMonth, timezone: resolvedTimezone,
    });
    civilAudit = normalizeSolarTime({
      civilDateTime: civil, timezone: resolvedTimezone, timeBasis: "civil",
      repeatedTimeDisambiguation: input.repeatedTimeDisambiguation,
    });

    apparentAudit = resolvedLongitude === undefined ? null : normalizeSolarTime({
      civilDateTime: civil, timezone: resolvedTimezone, longitude: resolvedLongitude, timeBasis: "apparent-solar",
      repeatedTimeDisambiguation: input.repeatedTimeDisambiguation,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Không thể chuẩn hoá thời gian sinh.";
    return { content: [{ type: "text" as const, text: message }], isError: true };
  }

  const lines: string[] = [
    "Trước khi lập lá số, xác nhận lại với bạn:",
    `- Họ tên: ${input.subjectName ?? "chưa có tên"}`,
    `- Giới tính: ${input.gender === "M" ? "Nam" : "Nữ"}`,
    `- Ngày giờ sinh: ${input.birthDate} ${input.birthTime} (${calendar === "lunar" ? `âm lịch${isLeapMonth ? ", tháng nhuận" : ""}` : "dương lịch"})`,
    `- Nơi sinh: ${input.place ?? "chưa cung cấp"}`,
    `- Múi giờ: ${resolvedTimezone}${placeNote ? " — " + placeNote : ""}`,
    `- Giờ dân sự (civil): ${civilAudit.correctedLocalDateTime}`,
  ];
  if (apparentAudit) {
    lines.push(
      `- Giờ mặt trời thực (apparent-solar, kinh độ ${resolvedLongitude}°): ${apparentAudit.correctedLocalDateTime} — chính xác hơn theo vị trí mặt trời tại nơi sinh, vì giờ Tý/Sửu... trong Bát Tự/Tử Vi cổ điển vốn dựa trên giờ mặt trời địa phương.`,
      apparentAudit.crossedCivilDate || apparentAudit.changedHourBranch
        ? "⚠️ Hiệu chỉnh này đổi cả ngày hoặc canh giờ so với giờ dân sự — cần xác nhận rõ bạn muốn dùng giờ nào."
        : "Sai lệch nhỏ, không đổi canh giờ, nhưng bạn vẫn có thể chọn giờ dân sự nếu muốn.",
    );
  }
  lines.push("Thông tin trên đã đúng chưa, và bạn muốn dùng giờ dân sự hay giờ mặt trời thực?");

  const payload: BirthConfirmationPayload = {
    kind: "birth",
    system: input.system,
    subjectName: input.subjectName,
    birthDate: input.birthDate,
    birthTime: input.birthTime,
    calendar,
    isLeapMonth,
    gender: input.gender,
    timezone: resolvedTimezone,
    longitude: resolvedLongitude,
    timeBasis: input.timeBasis ?? "civil",
    dayBoundaryConvention: input.dayBoundaryConvention ?? "civil-midnight",
    repeatedTimeDisambiguation: input.repeatedTimeDisambiguation,
    place: input.place,
  };

  return {
    content: [{ type: "text" as const, text: lines.join("\n") }],
    structuredContent: {
      confirmationToken: encodeConfirmationToken(payload, Date.now()),
      resolvedFields: { timezone: resolvedTimezone, longitude: resolvedLongitude },
    },
  };
}

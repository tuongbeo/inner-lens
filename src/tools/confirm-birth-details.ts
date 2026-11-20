import { LunarYear } from "lunar-typescript";
import { z } from "zod";

import type { DayBoundaryConvention, RepeatedTimeDisambiguation, TimeBasis } from "../time/contracts.js";
import { buildBirthConfirmationPayload, encodeConfirmationToken } from "../time/confirmation-token.js";
import { resolveBirthCivilDateTime } from "../time/birth-civil-time.js";
import { lookupVietnamPlace } from "../time/place-lookup.js";
import { normalizeSolarTime } from "../time/solar-time-normalizer.js";
import { buildBoundarySensitivity } from "../time/traditional-boundary.js";
import {
  dayBoundaryConventionField,
  longitudeField,
  repeatedTimeDisambiguationField,
  timeBasisField,
  timezoneField,
  validateSolarTimeSelection,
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

export const confirmBirthDetailsOutputSchema = {
  confirmationToken: z.string(),
  confirmationSummary: z.string().min(1).describe("Vietnamese confirmation summary. Relay verbatim and wait for explicit user agreement before using the token."),
  resolvedFields: z.object({ timezone: z.string(), longitude: z.number().optional() }),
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

function leapVariantExists(input: ConfirmBirthDetailsInput, calendar: "gregorian" | "lunar", timezone: string): boolean {
  try {
    resolveBirthCivilDateTime({ birthDate: input.birthDate, birthTime: input.birthTime, calendar, isLeapMonth: true, timezone });
    return true;
  } catch {
    return false;
  }
}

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

  const solarTimeError = validateSolarTimeSelection({
    timezone: resolvedTimezone, longitude: resolvedLongitude,
    timeBasis: input.timeBasis, dayBoundaryConvention: input.dayBoundaryConvention,
    repeatedTimeDisambiguation: input.repeatedTimeDisambiguation,
  });
  if (solarTimeError) {
    return {
      content: [{ type: "text" as const, text: `Chưa đủ kinh độ để dùng ${input.timeBasis ?? "giờ đã chọn"} — cần cung cấp kinh độ hoặc một nơi sinh nhận diện được để tự tính kinh độ.` }],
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
    const message = error instanceof Error ? `Không thể chuẩn hoá thời gian sinh: ${error.message}` : "Không thể chuẩn hoá thời gian sinh.";
    return { content: [{ type: "text" as const, text: message }], isError: true };
  }

  const payload = buildBirthConfirmationPayload({
    system: input.system,
    subjectName: input.subjectName,
    birthDate: input.birthDate,
    birthTime: input.birthTime,
    gender: input.gender,
    timezone: resolvedTimezone,
    longitude: resolvedLongitude,
    calendar,
    isLeapMonth,
    timeBasis: input.timeBasis,
    dayBoundaryConvention: input.dayBoundaryConvention,
    repeatedTimeDisambiguation: input.repeatedTimeDisambiguation,
    place: input.place,
  });

  const lines: string[] = [
    "Trước khi lập lá số, xác nhận lại với bạn:",
    `- Họ tên: ${input.subjectName ?? "chưa có tên"}`,
    `- Giới tính: ${input.gender === "M" ? "Nam" : "Nữ"}`,
    `- Ngày giờ sinh: ${input.birthDate} ${input.birthTime} (${calendar === "lunar" ? `âm lịch${isLeapMonth ? ", tháng nhuận" : ""}` : "dương lịch"})`,
    `- Nơi sinh: ${input.place ?? "chưa cung cấp"}`,
    `- Múi giờ: ${resolvedTimezone}${placeNote ? " — " + placeNote : ""}`,
  ];

  const effectiveBasis = payload.timeBasis;

  if (apparentAudit && effectiveBasis === "apparent-solar") {
    lines.push(
      `- Giờ mặt trời thực (apparent-solar, kinh độ ${resolvedLongitude}°): ${apparentAudit.correctedLocalDateTime} — đang dùng làm mặc định vì đây là cách tính truyền thống chính xác hơn (giờ Tý/Sửu... trong Bát Tự/Tử Vi cổ điển vốn dựa trên giờ mặt trời địa phương).`,
      `- Giờ dân sự (civil, nếu muốn dùng thay): ${civilAudit.correctedLocalDateTime}`,
      apparentAudit.crossedCivilDate || apparentAudit.changedHourBranch
        ? "⚠️ Hiệu chỉnh này đổi cả ngày hoặc canh giờ so với giờ dân sự — cho tôi biết nếu bạn muốn dùng giờ dân sự thay vì giờ mặt trời thực."
        : "Sai lệch nhỏ, không đổi canh giờ, nhưng bạn vẫn có thể chọn giờ dân sự nếu muốn.",
      "Thông tin trên đã đúng chưa? Bạn có muốn đổi sang giờ dân sự thay vì giờ mặt trời thực không?",
    );
  } else if (apparentAudit && effectiveBasis === "civil") {
    lines.push(
      `- Giờ dân sự (civil): ${civilAudit.correctedLocalDateTime} — theo lựa chọn của bạn.`,
      `- Giờ mặt trời thực (apparent-solar, kinh độ ${resolvedLongitude}°, chính xác hơn theo truyền thống nếu muốn đổi): ${apparentAudit.correctedLocalDateTime}`,
      "Thông tin trên đã đúng chưa?",
    );
  } else if (apparentAudit) {
    lines.push(
      `- Giờ dân sự (civil): ${civilAudit.correctedLocalDateTime}`,
      `- Giờ mặt trời thực (apparent-solar, kinh độ ${resolvedLongitude}°): ${apparentAudit.correctedLocalDateTime}`,
      `- Đã yêu cầu dùng ${effectiveBasis} — Inner Lens sẽ dùng đúng lựa chọn này khi lập lá số.`,
      "Thông tin trên đã đúng chưa?",
    );
  } else {
    lines.push(
      `- Giờ dân sự (civil): ${civilAudit.correctedLocalDateTime}`,
      "Thông tin trên đã đúng chưa?",
    );
  }

  const choices: string[][] = [];
  const solarOpen = apparentAudit !== null && effectiveBasis === "apparent-solar" && input.timeBasis === undefined
    && (apparentAudit.crossedCivilDate || apparentAudit.changedHourBranch);
  if (apparentAudit && solarOpen) {
    choices.push([
      "Giờ tính lá số",
      `1. Giờ mặt trời thực: ${apparentAudit.correctedLocalDateTime} (mặc định)`,
      `2. Giờ dân sự: ${civilAudit.correctedLocalDateTime}`,
    ]);
  }
  if (calendar === "lunar" && !isLeapMonth) {
    const year = Number(input.birthDate.slice(0, 4));
    const month = Number(input.birthDate.slice(5, 7));
    if (LunarYear.fromYear(year).getLeapMonth() === month && leapVariantExists(input, calendar, resolvedTimezone)) {
      choices.push([
        `Tháng nhuận (năm ${year} có tháng ${month} nhuận)`,
        `1. Không nhuận: tháng ${month} thường`,
        `2. Nhuận: tháng ${month} nhuận`,
      ]);
    }
  }
  if (input.dayBoundaryConvention !== "zi-hour-start") {
    const candidates: Array<{ label: string; audit: typeof civilAudit }> = [];
    if (solarOpen && apparentAudit) candidates.push({ label: "giờ mặt trời thực", audit: apparentAudit }, { label: "giờ dân sự", audit: civilAudit });
    else candidates.push({ label: effectiveBasis === "apparent-solar" && apparentAudit ? "giờ mặt trời thực" : "giờ dân sự", audit: effectiveBasis === "apparent-solar" && apparentAudit ? apparentAudit : civilAudit });
    const relevant = candidates.filter((c) => c.audit.corrected.hour === 23);
    if (relevant.length > 0) {
      const basisNote = candidates.length > 1 ? ` (áp dụng khi dùng ${relevant.map((c) => c.label).join(" hoặc ")})` : "";
      const dates = (convention: "civil-midnight" | "zi-hour-start") =>
        relevant.map((c) => `${candidates.length > 1 ? `${c.label} ` : ""}${buildBoundarySensitivity(c.audit, convention).effectiveTraditionalDate}`).join("; ");
      choices.push([
        `Ranh giới giờ Tý${basisNote}`,
        `1. Tính 23:00–23:59 vào ngày dân sự: ${dates("civil-midnight")}`,
        `2. Tính vào ngày hôm sau: ${dates("zi-hour-start")}`,
      ]);
    }
  }
  if (choices.length > 0) {
    lines.splice(lines.length - 1, 0, "Lựa chọn cần bạn xác nhận:", ...choices.flatMap((c, i) => [`${i + 1}) ${c[0]}`, ...c.slice(1).map((o) => `   ${o}`)]));
  }

  return {
    content: [{ type: "text" as const, text: lines.join("\n") }],
    structuredContent: {
      confirmationSummary: lines.join("\n"),
      confirmationToken: encodeConfirmationToken(payload, Date.now()),
      resolvedFields: { timezone: resolvedTimezone, longitude: resolvedLongitude },
    },
  };
}

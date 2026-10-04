import type { BoundarySensitivity, CivilDateTimeParts, DayBoundaryConvention, SolarTimeAudit } from "./contracts.js";

export function traditionalTimeIndex(time: Pick<CivilDateTimeParts, "hour" | "minute">): number {
  if (time.hour === 23) return 12;
  if (time.hour === 0) return 0;
  return Math.floor((time.hour + 1) / 2);
}

function isoDate(parts: Pick<CivilDateTimeParts, "year" | "month" | "day">) {
  return `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
}

export function traditionalEffectiveDate(parts: CivilDateTimeParts, convention: DayBoundaryConvention): string {
  if (convention !== "zi-hour-start" || parts.hour !== 23) return isoDate(parts);
  const next = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + 1));
  return isoDate({ year: next.getUTCFullYear(), month: next.getUTCMonth() + 1, day: next.getUTCDate() });
}

export function buildBoundarySensitivity(audit: SolarTimeAudit, convention: DayBoundaryConvention): BoundarySensitivity {
  const changedFields: BoundarySensitivity["changedFields"] = [];
  if (audit.crossedCivilDate) changedFields.push("civil-date");
  if (audit.changedHourBranch) changedFields.push("hour-branch");
  if (audit.corrected.hour === 23) changedFields.push("zi-day-convention");
  return {
    materialChange: changedFields.length > 0,
    changedFields,
    dayBoundaryConvention: convention,
    effectiveTraditionalDate: traditionalEffectiveDate(audit.corrected, convention),
  };
}

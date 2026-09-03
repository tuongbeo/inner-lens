import { Temporal } from "@js-temporal/polyfill";

import type { CivilDateTimeParts, SolarTimeAudit, SolarTimeInput } from "./contracts.js";
import { equationOfTimeMinutes } from "./equation-of-time.js";
import { traditionalTimeIndex } from "./traditional-boundary.js";

const LOCAL_DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;
const LOCAL_DATE_TIME_ERROR = "local datetime must use YYYY-MM-DDTHH:MM[:SS] without a UTC offset";

export function parseLocalDateTime(value: string): CivilDateTimeParts {
  const match = LOCAL_DATE_TIME.exec(value);
  if (!match) throw new Error(LOCAL_DATE_TIME_ERROR);
  const [, year, month, day, hour, minute, second = "0"] = match;
  const parts = {
    year: Number(year),
    month: Number(month),
    day: Number(day),
    hour: Number(hour),
    minute: Number(minute),
    second: Number(second),
  };
  try {
    Temporal.PlainDateTime.from(parts, { overflow: "reject" });
  } catch {
    throw new Error(LOCAL_DATE_TIME_ERROR);
  }
  return parts;
}

function toIso(parts: CivilDateTimeParts) {
  return `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}T${String(parts.hour).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}:${String(parts.second).padStart(2, "0")}`;
}

function fromPlain(value: Temporal.PlainDateTime): CivilDateTimeParts {
  return {
    year: value.year,
    month: value.month,
    day: value.day,
    hour: value.hour,
    minute: value.minute,
    second: value.second,
  };
}

function resolvesToInput(value: Temporal.ZonedDateTime, input: CivilDateTimeParts) {
  return toIso(fromPlain(value.toPlainDateTime())) === toIso(input);
}

function resolveZonedDateTime(input: SolarTimeInput) {
  const item = { timeZone: input.timezone, ...input.civilDateTime };
  let candidates: Temporal.ZonedDateTime[];
  try {
    candidates = [
      Temporal.ZonedDateTime.from(item, { disambiguation: "earlier" }),
      Temporal.ZonedDateTime.from(item, { disambiguation: "later" }),
    ];
  } catch {
    throw new Error(`unrecognized IANA timezone: ${input.timezone}`);
  }
  if (!candidates.some((candidate) => resolvesToInput(candidate, input.civilDateTime))) {
    throw new Error("local datetime does not exist in timezone");
  }
  try {
    return Temporal.ZonedDateTime.from(item, {
      disambiguation: input.repeatedTimeDisambiguation ?? "reject",
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes("multiple instants found")) {
      throw new Error("local datetime is ambiguous in timezone; specify repeatedTimeDisambiguation as earlier or later");
    }
    throw error;
  }
}

export function normalizeSolarTime(input: SolarTimeInput): SolarTimeAudit {
  if (input.timeBasis !== "civil" && input.longitude === undefined) {
    throw new Error(`longitude is required for ${input.timeBasis}`);
  }
  if (input.longitude !== undefined && (input.longitude < -180 || input.longitude > 180)) {
    throw new Error("longitude must be between -180 and 180 degrees");
  }

  const zoned = resolveZonedDateTime(input);
  const plain = zoned.toPlainDateTime();
  const utcOffsetMinutes = zoned.offsetNanoseconds / 60_000_000_000;
  const longitudeCorrectionMinutes = input.longitude === undefined
    ? null
    : 4 * input.longitude - 60 * (utcOffsetMinutes / 60);
  const equationMinutes = equationOfTimeMinutes(input.civilDateTime);
  const totalCorrectionMinutes = input.timeBasis === "civil"
    ? 0
    : (longitudeCorrectionMinutes ?? 0) + (input.timeBasis === "apparent-solar" ? equationMinutes : 0);
  const correctedPlain = plain.add({ seconds: Math.round(totalCorrectionMinutes * 60) });
  const corrected = fromPlain(correctedPlain);

  return {
    timeBasis: input.timeBasis,
    timezone: input.timezone,
    longitude: input.longitude ?? null,
    inputLocalDateTime: toIso(input.civilDateTime),
    utcInstant: zoned.toInstant().toString(),
    utcOffsetMinutes,
    longitudeCorrectionMinutes,
    equationOfTimeMinutes: equationMinutes,
    totalCorrectionMinutes,
    correctedLocalDateTime: toIso(corrected),
    corrected,
    crossedCivilDate: plain.toPlainDate().toString() !== correctedPlain.toPlainDate().toString(),
    changedHourBranch: traditionalTimeIndex(input.civilDateTime) !== traditionalTimeIndex(corrected),
    algorithm: "noaa-gmd-fractional-year-v1",
    timezoneDataSource: "runtime-intl-iana",
    runtimeCompatibilityDate: "2026-05-03",
  };
}

/** Serialize a real instant using the wall time and UTC offset of its declared IANA zone. */
export function offsetDateTimeInZone(instant: string, timezone: string): string {
  try {
    return Temporal.Instant.from(instant)
      .toZonedDateTimeISO(timezone)
      .toString({ smallestUnit: "second", timeZoneName: "never" });
  } catch {
    throw new Error(`unable to serialize instant in IANA timezone: ${timezone}`);
  }
}

/**
 * Resolve the real instant for a solar-time audit's corrected wall-clock reading in its own
 * declared IANA zone. `audit.correctedLocalDateTime` is a wall-clock relabeling (the traditional
 * hour a civil reading maps to under the chosen time basis), not a shift in the underlying
 * instant, so this re-resolves it through the same IANA zone rather than shifting `utcInstant`.
 *
 * Uses `disambiguation: "reject"` deliberately: if the correction pushes the wall-clock reading
 * into a DST spring-forward gap (nonexistent local time) or a fall-back repeat (ambiguous local
 * time), silently accepting the polyfill's default "compatible" resolution there would let the
 * chart-basis instant quietly diverge from whatever the casting summary already told the user in
 * `correctedLocalDateTime` -- the exact class of summary/chart inconsistency this correction step
 * exists to close. Failing closed instead means the caller must choose how to handle it explicitly
 * rather than proceeding on a silently guessed instant. For any wall time that is not gap/ambiguous
 * (the overwhelming majority of real corrections), "reject" and "compatible" resolve identically.
 */
export function correctedInstant(audit: SolarTimeAudit, timezone: string): string {
  if (audit.correctedLocalDateTime === audit.inputLocalDateTime) return audit.utcInstant;
  try {
    return Temporal.ZonedDateTime.from(
      { timeZone: timezone, ...audit.corrected },
      { disambiguation: "reject" },
    ).toInstant().toString();
  } catch (error) {
    if (error instanceof RangeError) {
      throw new Error(
        `solar-time correction resolves to a nonexistent or ambiguous local time (${audit.correctedLocalDateTime}) in IANA timezone ${timezone}; the corrected instant cannot be resolved without silently guessing across a DST transition`,
      );
    }
    throw new Error(`unable to resolve corrected local datetime in IANA timezone: ${timezone}`);
  }
}

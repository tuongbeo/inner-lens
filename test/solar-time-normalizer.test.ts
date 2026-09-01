import { describe, expect, it } from "vitest";

import { normalizeSolarTime, offsetDateTimeInZone, parseLocalDateTime } from "../src/time/solar-time-normalizer.js";

describe("parseLocalDateTime", () => {
  it("accepts local ISO date-times only and supplies omitted seconds", () => {
    expect(parseLocalDateTime("2000-08-01T16:54")).toEqual({
      year: 2000, month: 8, day: 1, hour: 16, minute: 54, second: 0,
    });
    expect(() => parseLocalDateTime("2000-08-01T16:54:00Z")).toThrow(
      "local datetime must use YYYY-MM-DDTHH:MM[:SS] without a UTC offset",
    );
  });

  it.each(["2024-02-30T12:00:00", "2024-01-01T25:00:00"])("rejects impossible local value %s", (value) => {
    expect(() => parseLocalDateTime(value)).toThrow(
      "local datetime must use YYYY-MM-DDTHH:MM[:SS] without a UTC offset",
    );
  });
});

describe("normalizeSolarTime", () => {
  it("leaves civil time unchanged and resolves its instant", () => {
    const audit = normalizeSolarTime({
      civilDateTime: parseLocalDateTime("2000-08-01T16:54:00"),
      timezone: "Asia/Shanghai",
      timeBasis: "civil",
    });
    expect(audit).toMatchObject({
      utcInstant: "2000-08-01T08:54:00Z",
      utcOffsetMinutes: 480,
      totalCorrectionMinutes: 0,
      correctedLocalDateTime: "2000-08-01T16:54:00",
      algorithm: "noaa-gmd-fractional-year-v1",
      timezoneDataSource: "runtime-intl-iana",
      runtimeCompatibilityDate: "2026-08-24",
    });
  });

  it("uses the longitude component alone for local mean solar time", () => {
    const audit = normalizeSolarTime({
      civilDateTime: parseLocalDateTime("2000-08-01T16:54:00"),
      timezone: "Asia/Shanghai",
      longitude: 104.0668,
      timeBasis: "local-mean-solar",
    });
    expect(audit).toMatchObject({
      longitudeCorrectionMinutes: -63.7328,
      totalCorrectionMinutes: -63.7328,
      correctedLocalDateTime: "2000-08-01T15:50:16",
    });
  });

  it("combines longitude and Equation of Time for apparent solar time", () => {
    const audit = normalizeSolarTime({
      civilDateTime: parseLocalDateTime("2000-08-01T16:54:00"),
      timezone: "Asia/Shanghai",
      longitude: 104.0668,
      timeBasis: "apparent-solar",
    });
    expect(audit.longitudeCorrectionMinutes).toBeCloseTo(-63.7328, 6);
    expect(audit.equationOfTimeMinutes).toBeCloseTo(-6.4750042679, 9);
    expect(audit.totalCorrectionMinutes).toBeCloseTo(-70.2078042679, 9);
    expect(audit.correctedLocalDateTime).toBe("2000-08-01T15:43:48");
    expect(audit.changedHourBranch).toBe(false);
  });

  it("reports a 23:45 correction that crosses midnight", () => {
    const audit = normalizeSolarTime({
      civilDateTime: parseLocalDateTime("2026-11-03T23:45:00"),
      timezone: "Asia/Ho_Chi_Minh",
      longitude: 105.8342,
      timeBasis: "apparent-solar",
    });
    expect(audit.totalCorrectionMinutes).toBeCloseTo(19.6903830025, 9);
    expect(audit.correctedLocalDateTime).toBe("2026-11-04T00:04:41");
    expect(audit).toMatchObject({ crossedCivilDate: true, changedHourBranch: true });
  });

  it.each(["local-mean-solar", "apparent-solar"] as const)("requires longitude for %s", (timeBasis) => {
    expect(() => normalizeSolarTime({
      civilDateTime: parseLocalDateTime("2026-01-01T12:00:00"),
      timezone: "Asia/Ho_Chi_Minh",
      timeBasis,
    })).toThrow(`longitude is required for ${timeBasis}`);
  });

  it("rejects longitude outside the geographic range", () => {
    expect(() => normalizeSolarTime({
      civilDateTime: parseLocalDateTime("2026-01-01T12:00:00"),
      timezone: "Asia/Ho_Chi_Minh",
      longitude: 180.0001,
      timeBasis: "local-mean-solar",
    })).toThrow("longitude must be between -180 and 180 degrees");
  });

  it("returns stable errors for invalid zones, DST gaps, and unresolved repeated times", () => {
    expect(() => normalizeSolarTime({
      civilDateTime: parseLocalDateTime("2026-01-01T12:00:00"), timezone: "Mars/Olympus", timeBasis: "civil",
    })).toThrow("unrecognized IANA timezone: Mars/Olympus");
    expect(() => normalizeSolarTime({
      civilDateTime: parseLocalDateTime("2024-03-10T02:30:00"), timezone: "America/New_York", timeBasis: "civil",
    })).toThrow();
    expect(() => normalizeSolarTime({
      civilDateTime: parseLocalDateTime("2024-11-03T01:30:00"), timezone: "America/New_York", timeBasis: "civil",
    })).toThrow("local datetime is ambiguous in timezone; specify repeatedTimeDisambiguation as earlier or later");
  });

  it.each(["earlier", "later"] as const)("rejects DST gaps even when %s is requested", (repeatedTimeDisambiguation) => {
    expect(() => normalizeSolarTime({
      civilDateTime: parseLocalDateTime("2024-03-10T02:30:00"),
      timezone: "America/New_York",
      timeBasis: "civil",
      repeatedTimeDisambiguation,
    })).toThrow("local datetime does not exist in timezone");
  });

  it("accepts explicit earlier/later disambiguation for a repeated time", () => {
    const base = {
      civilDateTime: parseLocalDateTime("2024-11-03T01:30:00"), timezone: "America/New_York", timeBasis: "civil" as const,
    };
    const earlier = normalizeSolarTime({ ...base, repeatedTimeDisambiguation: "earlier" });
    const later = normalizeSolarTime({ ...base, repeatedTimeDisambiguation: "later" });
    expect(earlier.utcInstant).toBe("2024-11-03T05:30:00Z");
    expect(later.utcInstant).toBe("2024-11-03T06:30:00Z");
  });
});

describe("offsetDateTimeInZone", () => {
  it("serializes the real instant with the matching wall time and offset", () => {
    expect(offsetDateTimeInZone("2026-11-03T16:45:00Z", "Asia/Ho_Chi_Minh")).toBe(
      "2026-11-03T23:45:00+07:00",
    );
  });

  it("fails closed for an invalid instant or IANA zone", () => {
    expect(() => offsetDateTimeInZone("not-an-instant", "Asia/Ho_Chi_Minh")).toThrow();
    expect(() => offsetDateTimeInZone("2026-11-03T16:45:00Z", "Mars/Olympus")).toThrow();
  });
});

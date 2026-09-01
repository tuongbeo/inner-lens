import { describe, expect, it } from "vitest";

import {
  parseReadingContract,
  parseTemporalEnvelope,
} from "../../src/interpretation/runtime/contracts.js";

describe("interpretation runtime contracts", () => {
  it("accepts a closed-world annual reading contract", () => {
    expect(parseReadingContract({
      requestType: "natal",
      domains: ["career"],
      targetPeriod: { start: "2026", end: "2030", granularity: "annual" },
      language: "vi",
      schoolProfileId: "bazi.school.ziping-structure.v1",
    })).toMatchObject({
      targetPeriod: { start: "2026", end: "2030", granularity: "annual" },
    });
  });

  it("rejects a year range declared with daily granularity", () => {
    expect(() => parseReadingContract({
      requestType: "natal",
      domains: ["career"],
      targetPeriod: { start: "2026-01-01", end: "2030-12-31", granularity: "daily" },
      language: "vi",
      schoolProfileId: "bazi.school.ziping-structure.v1",
    })).toThrow(/granularity does not match target precision/);
  });

  it("accepts casting-moment only for Liuyao", () => {
    expect(() => parseTemporalEnvelope({
      system: "ziwei",
      target: {
        start: "2026-09-01T10:00:00",
        end: "2026-09-01T10:00:00",
        granularity: "casting-moment",
      },
    })).toThrow(/casting-moment is Liuyao-only/);
  });

  it("rejects an unsupported school, imprecise target, and reversed annual range", () => {
    const base = {
      requestType: "natal",
      domains: ["career"],
      targetPeriod: { start: "2026", end: "2030", granularity: "annual" },
      language: "vi",
      schoolProfileId: "bazi.school.ziping-structure.v1",
    };

    expect(() => parseReadingContract({ ...base, schoolProfileId: "bazi.school.invented.v1" }))
      .toThrow(/Invalid enum value/);
    expect(() => parseReadingContract({
      ...base,
      targetPeriod: { start: "2026-09", end: "2026-10", granularity: "monthly" },
    })).toThrow(/granularity does not match target precision/);
    expect(() => parseReadingContract({
      ...base,
      targetPeriod: { start: "2030", end: "2026", granularity: "annual" },
    })).toThrow(/start must be before or equal to end/);
  });

  it("accepts a complete Liuyao casting-moment envelope", () => {
    expect(parseTemporalEnvelope({
      schemaVersion: "omds.temporal-envelope.v1",
      system: "liuyao",
      target: {
        start: "2026-09-01T10:00:00",
        end: "2026-09-01T10:00:00",
        granularity: "casting-moment",
      },
      calendarConventionId: "common.calendar.gregorian.v1",
      schoolProfileId: "liuyao.school.jingfang-zengshan.v1",
      timeBasis: "civil",
      layers: [{}],
      provenance: [{}],
    })).toMatchObject({ system: "liuyao", target: { granularity: "casting-moment" } });
  });
});

import { describe, expect, it } from "vitest";

import { buildBoundarySensitivity, traditionalEffectiveDate, traditionalTimeIndex } from "../src/time/traditional-boundary.js";
import type { SolarTimeAudit } from "../src/time/contracts.js";

describe("traditional boundaries", () => {
  it.each([[0, 0], [1, 1], [21, 11], [23, 12]])("maps hour %i to iztro index %i", (hour, expected) => {
    expect(traditionalTimeIndex({ hour, minute: 0 })).toBe(expected);
  });

  it("models the two late-Zi day conventions without overlap", () => {
    const lateZi = { year: 2026, month: 11, day: 3, hour: 23, minute: 45, second: 0 };
    expect(traditionalEffectiveDate(lateZi, "civil-midnight")).toBe("2026-11-03");
    expect(traditionalEffectiveDate(lateZi, "zi-hour-start")).toBe("2026-11-04");
  });

  it("marks 23:45 as convention-sensitive even without a correction", () => {
    const audit = {
      corrected: { year: 2026, month: 11, day: 3, hour: 23, minute: 45, second: 0 },
      crossedCivilDate: false,
      changedHourBranch: false,
    } as SolarTimeAudit;
    expect(buildBoundarySensitivity(audit, "civil-midnight")).toEqual({
      materialChange: true,
      changedFields: ["zi-day-convention"],
      dayBoundaryConvention: "civil-midnight",
      effectiveTraditionalDate: "2026-11-03",
    });
  });
});

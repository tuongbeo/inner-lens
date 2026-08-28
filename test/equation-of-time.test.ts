import { describe, expect, it } from "vitest";

import { equationOfTimeMinutes } from "../src/time/equation-of-time.js";

describe("equationOfTimeMinutes", () => {
  it.each([
    [{ year: 2000, month: 8, day: 1, hour: 16, minute: 54, second: 0 }, -6.4750042679],
    [{ year: 2026, month: 2, day: 11, hour: 12, minute: 0, second: 0 }, -14.1997476828],
    [{ year: 2026, month: 6, day: 13, hour: 12, minute: 0, second: 0 }, 0.3922542347],
    [{ year: 2026, month: 11, day: 3, hour: 23, minute: 45, second: 0 }, 16.3535830025],
  ])("matches NOAA fractional-year output for %o", (parts, expected) => {
    expect(equationOfTimeMinutes(parts)).toBeCloseTo(expected, 9);
  });

  it("stays within the documented approximation tolerance of the NREL SPA example", () => {
    const noaaApproximation = equationOfTimeMinutes({
      year: 2003, month: 10, day: 17, hour: 12, minute: 30, second: 30,
    });
    const nrelSpaEquationOfTime = 14.641510;
    expect(Math.abs(noaaApproximation - nrelSpaEquationOfTime)).toBeLessThan(0.25);
  });
});

import { describe, expect, it } from "vitest";

import { activationRatio, buildSampleInputs, SAMPLE_CLOCK_TIMES, streamSampleCharts } from "../../scripts/measure-attribution-activation.js";

describe("measure-attribution-activation helpers", () => {
  it("sample builder yields 2640 charts", async () => {
    let calls = 0;
    const stub = { calculate: async () => { calls += 1; return { pillars: [] }; } };
    let yielded = 0;
    for await (const chart of streamSampleCharts(stub)) {
      expect(chart).toEqual({ pillars: [] });
      yielded += 1;
    }
    expect(yielded).toBe(2640);
    expect(calls).toBe(2640);
    expect(buildSampleInputs()).toHaveLength(2640);
    expect(SAMPLE_CLOCK_TIMES).toHaveLength(12);
    expect(SAMPLE_CLOCK_TIMES[0]).toBe("00:30");
    expect(SAMPLE_CLOCK_TIMES[11]).toBe("22:30");
  });

  it("ratio helper returns activated/total", () => {
    expect(activationRatio(1, 4)).toBe(0.25);
    expect(activationRatio(0, 4)).toBe(0);
    expect(activationRatio(0, 0)).toBe(0);
  });
});

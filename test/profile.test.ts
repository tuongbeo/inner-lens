import { describe, expect, it } from "vitest";

import type { CalculatorPort } from "../src/core/contracts.js";
import { InsightService } from "../src/core/insight-service.js";
import { generateProfile } from "../src/tools/profile.js";

const calculator: CalculatorPort = {
  async calculate(request) {
    return { system: request.system, rawProfile: { marker: "test" }, assumptions: [] };
  },
};

describe("generateProfile", () => {
  it("requires a timezone when a birth time is supplied", async () => {
    const result = await generateProfile(new InsightService(calculator), {
      system: "bazi",
      birthDate: "1990-01-01",
      birthTime: "08:00",
      gender: "M",
    });

    expect(result.isError).toBe(true);
  });

  it("passes explicit birth details to the calculator boundary", async () => {
    const result = await generateProfile(new InsightService(calculator), {
      system: "bazi",
      birthDate: "1990-01-01",
      birthTime: "08:00",
      timezone: "Asia/Ho_Chi_Minh",
      gender: "M",
    });

    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toMatchObject({ system: "bazi", rawProfile: { marker: "test" } });
  });
});

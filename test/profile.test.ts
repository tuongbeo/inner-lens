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
  it("requires current-conversation confirmation before calculation", async () => {
    const result = await generateProfile(new InsightService(calculator), {
      system: "bazi",
      birthDate: "1990-01-01",
      birthTime: "08:00",
      timezone: "Asia/Ho_Chi_Minh",
      gender: "M",
      confirmedBirthDetails: false,
    } as unknown as Parameters<typeof generateProfile>[1]);

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("Confirm the complete birth-detail summary");
  });

  it("passes explicit birth details to the calculator boundary", async () => {
    const result = await generateProfile(new InsightService(calculator), {
      system: "bazi",
      birthDate: "1990-01-01",
      birthTime: "08:00",
      timezone: "Asia/Ho_Chi_Minh",
      gender: "M",
      subjectName: "Nguyen Van A",
      confirmedBirthDetails: true,
    });

    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toMatchObject({
      system: "bazi",
      rawProfile: { marker: "test" },
      interpretationPolicy: {
        subject: "Nguyen Van A",
        contextScope: "current-conversation-only",
      },
    });
  });
});

import { describe, expect, it } from "vitest";

import type { CalculatorPort } from "../src/core/contracts.js";
import { InsightService } from "../src/core/insight-service.js";
import { generateProfile } from "../src/tools/profile.js";
import { ZiweiCalculator } from "../src/calculators/ziwei-calculator.js";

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

  it("passes explicit apparent-solar choices to CalculatorPort", async () => {
    let captured: unknown;
    const capturing: CalculatorPort = {
      async calculate(request) {
        captured = request;
        return { system: request.system, rawProfile: {}, assumptions: [] };
      },
    };
    await generateProfile(new InsightService(capturing), {
      system: "ziwei",
      birthDate: "2026-11-03",
      birthTime: "23:45",
      timezone: "Asia/Ho_Chi_Minh",
      longitude: 105.8342,
      timeBasis: "apparent-solar",
      dayBoundaryConvention: "zi-hour-start",
      gender: "F",
      confirmedBirthDetails: true,
    });
    expect(captured).toMatchObject({
      birth: {
        timeBasis: "apparent-solar",
        dayBoundaryConvention: "zi-hour-start",
        repeatedTimeDisambiguation: undefined,
      },
    });
  });

  it("rejects apparent solar time without longitude", async () => {
    const result = await generateProfile(new InsightService(calculator), {
      system: "bazi",
      birthDate: "1990-01-01",
      birthTime: "08:00",
      timezone: "Asia/Ho_Chi_Minh",
      timeBasis: "apparent-solar",
      dayBoundaryConvention: "civil-midnight",
      gender: "M",
      confirmedBirthDetails: true,
    });
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("longitude is required for apparent-solar");
  });

  it("attaches an evidence-addressable brief only to Ziwei output", async () => {
    const result = await generateProfile(new InsightService(new ZiweiCalculator()), {
      system: "ziwei", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh",
      gender: "M", subjectName: "Nguyễn Văn A", confirmedBirthDetails: true,
    });
    expect(result.structuredContent).toMatchObject({
      interpretationBrief: {
        subjectLabel: "Nguyễn Văn A", contextScope: "current-conversation-only", requiredActionCount: 3,
        requiredDomains: ["life", "career", "wealth", "relationship", "health"],
      },
    });
  });

  it("attaches a translated, grid-positioned view model to Ziwei output for immediate widget rendering", async () => {
    const result = await generateProfile(new InsightService(new ZiweiCalculator()), {
      system: "ziwei", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh",
      gender: "M", subjectName: "Nguyễn Văn A", confirmedBirthDetails: true,
    });
    expect(result.structuredContent).toMatchObject({
      viewModel: { kind: "ziwei-view-model", subject: { label: "Nguyễn Văn A" } },
    });
    expect((result.structuredContent as { viewModel: { palaces: unknown[] } }).viewModel.palaces).toHaveLength(12);
  });

  it("never fails the profile call if view-model construction cannot handle the calculator output", async () => {
    const brokenCalculator: CalculatorPort = {
      async calculate(request) {
        return { system: request.system, rawProfile: { not: "a valid ziwei profile" }, assumptions: [] };
      },
    };
    const result = await generateProfile(new InsightService(brokenCalculator), {
      system: "ziwei", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh",
      gender: "M", confirmedBirthDetails: true,
    });
    expect(result.isError).toBeUndefined();
    expect((result.structuredContent as { viewModel?: unknown }).viewModel).toBeUndefined();
  });
});

import { describe, expect, it, vi } from "vitest";

import { InnerLensCalculator } from "../src/calculators/inner-lens-calculator.js";
import type { CalculatorPort } from "../src/core/contracts.js";
import { InsightService } from "../src/core/insight-service.js";
import { parseCanonicalId } from "../src/standards/canonical-id.js";
import { generateProfile } from "../src/tools/profile.js";

const baziInput = {
  system: "bazi" as const,
  birthDate: "2000-08-01",
  birthTime: "16:54",
  timezone: "Asia/Ho_Chi_Minh",
  gender: "M" as const,
};

const ziweiInput = {
  system: "ziwei" as const,
  birthDate: "1991-09-01",
  birthTime: "21:00",
  timezone: "Asia/Ho_Chi_Minh",
  gender: "M" as const,
};

function serialized(value: unknown): string {
  return JSON.stringify(value).toLowerCase();
}

describe("generateProfile", () => {
  it("requires a timezone before calling the calculator when a birth time is supplied", async () => {
    const calculate = vi.fn<CalculatorPort["calculate"]>();
    const result = await generateProfile(new InsightService({ calculate }), {
      system: "bazi",
      birthDate: "1990-01-01",
      birthTime: "08:00",
      gender: "M",
    });

    expect(result).toEqual({
      content: [{ type: "text", text: "Please provide an IANA timezone when supplying a birth time." }],
      isError: true,
    });
    expect(calculate).not.toHaveBeenCalled();
  });

  it("returns exact canonical Bazi and Ziwei discriminants through the existing tool", async () => {
    const service = new InsightService(new InnerLensCalculator());
    const bazi = await generateProfile(service, baziInput);
    const ziwei = await generateProfile(service, ziweiInput);

    expect(bazi.structuredContent).toMatchObject({
      system: "bazi",
      schemaVersion: "omds.bazi-profile.v1",
      schoolProfileId: "bazi.school.ziping-structure.v1",
      display: { nonCanonical: true },
    });
    expect(ziwei.structuredContent).toMatchObject({
      system: "ziwei",
      schemaVersion: "omds.ziwei-profile.v1",
      schoolProfileId: "ziwei.school.zhongzhou.v1",
      display: { nonCanonical: true },
    });

  });

  it("rejects a legacy partial result instead of publishing it as canonical structured content", async () => {
    const calculator: CalculatorPort = {
      async calculate(request) {
        return { system: request.system, rawProfile: { marker: "legacy" }, assumptions: [] };
      },
    };

    const result = await generateProfile(new InsightService(calculator), baziInput);

    expect(result).toEqual({
      content: [{ type: "text", text: "Calculator returned a non-canonical natal profile." }],
      isError: true,
    });
  });

  it("rejects a canonical profile whose system does not match the request", async () => {
    const inner = new InnerLensCalculator();
    const bazi = await inner.calculate({
      system: "bazi",
      birth: {
        birthDate: baziInput.birthDate,
        birthTime: baziInput.birthTime,
        timezone: baziInput.timezone,
        gender: baziInput.gender,
      },
    });
    const calculator: CalculatorPort = { async calculate() { return bazi; } };

    const result = await generateProfile(new InsightService(calculator), ziweiInput);

    expect(result).toEqual({
      content: [{ type: "text", text: "Calculator returned a non-canonical natal profile." }],
      isError: true,
    });
  });

  it("rejects cross-system and opt-in methodology schools as natal calculation conventions", async () => {
    const inner = new InnerLensCalculator();
    const cases = [
      {
        input: baziInput,
        invalidSchoolIds: ["ziwei.school.zhongzhou.v1", "bazi.school.strength-balancing.v1"],
      },
      {
        input: ziweiInput,
        invalidSchoolIds: ["bazi.school.ziping-structure.v1", "ziwei.school.sanhe.v1"],
      },
    ] as const;

    for (const testCase of cases) {
      const request = {
        system: testCase.input.system,
        birth: {
          birthDate: testCase.input.birthDate,
          birthTime: testCase.input.birthTime,
          timezone: testCase.input.timezone,
          gender: testCase.input.gender,
        },
      };
      const valid = await inner.calculate(request);
      for (const invalidSchoolId of testCase.invalidSchoolIds) {
        const calculator: CalculatorPort = {
          async calculate() {
            return { ...valid, schoolProfileId: parseCanonicalId(invalidSchoolId) };
          },
        };

        await expect(new InsightService(calculator).getProfile(request)).rejects.toThrowError(
          "Calculator returned a non-canonical natal profile.",
        );
      }
    }
  });

  it("keeps labels display-only and excludes methodology payloads recursively", async () => {
    const service = new InsightService(new InnerLensCalculator());
    const results = [
      await generateProfile(service, baziInput),
      await generateProfile(service, ziweiInput),
    ];

    for (const result of results) {
      const profile = result.structuredContent;
      expect(profile?.display).toMatchObject({ nonCanonical: true });
      expect(profile).not.toHaveProperty("rawProfile");
      const output = serialized(profile);
      for (const forbidden of [
        "methodcards", "method_cards", "omdscatalog", "schoolprocedures",
        "vendoredsource", "normalization", "disputes", "prohibitedinferences",
      ]) {
        expect(output).not.toContain(forbidden);
      }
      expect(output).not.toContain("first verify deterministic chart");
    }
  });

  it("returns fresh canonical values that cannot mutate a later call", async () => {
    const service = new InsightService(new InnerLensCalculator());
    const first = await generateProfile(service, baziInput);
    const firstProfile = first.structuredContent;
    if (firstProfile?.system !== "bazi") throw new Error("Expected a Bazi profile");
    firstProfile.assumptions.push("caller mutation");
    firstProfile.pillars[0].hiddenStemIds.push(firstProfile.dayMasterId);
    if (firstProfile.display) firstProfile.display.nonCanonical = false;

    const second = await generateProfile(service, baziInput);
    expect(second.structuredContent?.assumptions).not.toContain("caller mutation");
    if (second.structuredContent?.system !== "bazi") throw new Error("Expected a Bazi profile");
    expect(second.structuredContent.display).toMatchObject({ nonCanonical: true });
    expect(second.structuredContent.pillars[0].hiddenStemIds).not.toEqual(
      firstProfile.pillars[0].hiddenStemIds,
    );
  });
});

import { describe, expect, it } from "vitest";

import { ZiweiCalculator } from "../../src/calculators/ziwei-calculator.js";
import { validateZiweiProfile } from "../../src/calculators/ziwei/runtime-contract.js";

async function canonicalProfile() {
  return new ZiweiCalculator().calculate({
    system: "ziwei",
    birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
  });
}

describe("Ziwei canonical runtime contract", () => {
  it("accepts a real calculator profile", async () => {
    const profile = await canonicalProfile();
    expect(validateZiweiProfile(profile)).toEqual(profile);
  });

  it.each([
    ["an invented namespace-valid star", (profile: any) => { profile.palaces[0].stars[0].starId = "ziwei.star.invented"; }, /canonical Ziwei star/i],
    ["a duplicate palace identity", (profile: any) => { profile.palaces[1].palaceId = profile.palaces[0].palaceId; }, /unique palace/i],
    ["a life-palace header mismatch", (profile: any) => { profile.lifePalaceId = profile.palaces[1].palaceId; }, /life palace/i],
    ["a transformation reference mismatch", (profile: any) => { profile.palaces[0].stars[0].transformationId = "ziwei.transformation.lu"; }, /transformations/i],
    ["a presentation hybrid", (profile: any) => { profile.viewModel = { claim: "not canonical" }; }, /hybrid/i],
  ])("rejects %s", async (_label, mutate, message) => {
    const profile = structuredClone(await canonicalProfile());
    mutate(profile);
    expect(() => validateZiweiProfile(profile)).toThrow(message);
  });
});

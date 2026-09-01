import { describe, expect, it } from "vitest";

import { BaziCalculator } from "../../src/calculators/bazi-calculator.js";
import { validateBaziProfile } from "../../src/calculators/bazi/runtime-contract.js";

async function canonicalProfile() {
  return new BaziCalculator().calculate({
    system: "bazi",
    birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
  });
}

describe("Bazi canonical runtime contract", () => {
  it("accepts a real calculator profile", async () => {
    const profile = await canonicalProfile();
    expect(validateBaziProfile(profile)).toEqual(profile);
  });

  it.each([
    ["an invented namespace-valid stem", (profile: any) => { profile.pillars[0].stemId = "common.stem.invented"; }, /canonical stem/i],
    ["a day-master reference mismatch", (profile: any) => { profile.dayMasterId = "common.stem.gui"; }, /day master/i],
    ["a duplicate pillar position", (profile: any) => { profile.pillars[1].position = "year"; }, /positions/i],
    ["a missing required luck structure", (profile: any) => { profile.luckPillars = []; }, /luck pillars/i],
    ["a relation fact that does not match the pinned derivation", (profile: any) => { profile.relationFacts = []; }, /relation facts/i],
    ["a presentation hybrid", (profile: any) => { profile.overview = { claim: "not canonical" }; }, /hybrid/i],
  ])("rejects %s", async (_label, mutate, message) => {
    const profile = structuredClone(await canonicalProfile());
    mutate(profile);
    expect(() => validateBaziProfile(profile)).toThrow(message);
  });
});

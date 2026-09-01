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
    ["Bazi visible/hidden Ten-God IDs must be exact functions of dayMaster and the relevant stem, not merely members", (profile: any) => { profile.pillars[0].tenGodIds[0] = "bazi.ten-god.friend"; }, /Ten-God/i],
    ["a hidden Ten-God ID that is catalog-valid but belongs to a different stem relationship", (profile: any) => { profile.pillars[0].tenGodIds[1] = "bazi.ten-god.direct-resource"; }, /Ten-God/i],
    ["Nayin ID must exactly match each stem+branch pair via adapter/source-locked mapping", (profile: any) => { profile.pillars[0].nayinId = "bazi.nayin.sea-gold"; }, /Nayin/i],
    ["luck pillars must have valid ordered, non-overlapping chronology and internally correct IDs", (profile: any) => { profile.luckPillars[1].startYear = profile.luckPillars[0].endYear; }, /chronology/i],
    ["a luck pillar with a namespace-valid but non-sexagenary stem/branch pair", (profile: any) => { profile.luckPillars[0].branchId = "common.branch.zi"; }, /sexagenary/i],
    ["a relation fact that does not match the pinned derivation", (profile: any) => { profile.relationFacts = []; }, /relation facts/i],
    ["a presentation hybrid", (profile: any) => { profile.overview = { claim: "not canonical" }; }, /hybrid/i],
  ])("rejects %s", async (_label, mutate, message) => {
    const profile = structuredClone(await canonicalProfile());
    mutate(profile);
    expect(() => validateBaziProfile(profile)).toThrow(message);
  });
});

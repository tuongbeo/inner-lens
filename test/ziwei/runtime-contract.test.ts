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
    ["an invented namespace-valid star", (profile: any) => { profile.palaces[0].stars[0].starId = "ziwei.star.invented"; }, /star identity tuple/i],
    ["a duplicate palace identity", (profile: any) => { profile.palaces[1].palaceId = profile.palaces[0].palaceId; }, /unique palace/i],
    ["Ziwei palace branch identities must be unique and exactly consistent with adapter-emitted palace/branch mapping", (profile: any) => { [profile.palaces[0].branchId, profile.palaces[1].branchId] = [profile.palaces[1].branchId, profile.palaces[0].branchId]; }, /palace.branch/i],
    ["a duplicate Ziwei palace branch identity", (profile: any) => { profile.palaces[1].branchId = profile.palaces[0].branchId; }, /palace.branch/i],
    ["a life-palace header mismatch", (profile: any) => { profile.lifePalaceId = profile.palaces[1].palaceId; }, /life palace/i],
    ["a transformation reference mismatch", (profile: any) => { profile.palaces[0].stars[0].transformationId = "ziwei.transformation.lu"; }, /transformation/i],
    ["star scope/brightness/transformation/type tuple must exactly match calculator-owned adapter invariant, not any known enum combination", (profile: any) => { profile.palaces[0].stars[0].scopeId = "ziwei.star-scope.yearly"; }, /star identity tuple/i],
    ["a catalog-valid brightness that does not match its adapter-emitted branch", (profile: any) => { profile.palaces[0].stars[0].brightnessId = "ziwei.brightness.miao"; }, /star identity tuple/i],
    ["a complete but wrong natal-transformation star assignment", (profile: any) => {
      const transformed = profile.palaces.flatMap((palace: any) => palace.stars).filter((star: any) => star.transformationId !== null);
      [transformed[0].transformationId, transformed[1].transformationId] = [transformed[1].transformationId, transformed[0].transformationId];
    }, /transformation tuple/i],
    ["a catalog-valid star type that does not match its adapter-owned star identity", (profile: any) => { profile.palaces[0].stars[1].typeId = "ziwei.star-type.minor-tough"; }, /star identity tuple/i],
    ["a presentation hybrid", (profile: any) => { profile.viewModel = { claim: "not canonical" }; }, /hybrid/i],
  ])("rejects %s", async (_label, mutate, message) => {
    const profile = structuredClone(await canonicalProfile());
    mutate(profile);
    expect(() => validateZiweiProfile(profile)).toThrow(message);
  });
});

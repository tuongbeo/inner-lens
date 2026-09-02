import { describe, expect, it } from "vitest";

import { ZiweiCalculator } from "../../src/calculators/ziwei-calculator.js";
import { validateZiweiProfile } from "../../src/calculators/ziwei/runtime-contract.js";

async function canonicalProfile() {
  return new ZiweiCalculator().calculate({
    system: "ziwei",
    birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
  });
}

function starOccurrence(profile: any, starId: string) {
  for (const [palaceIndex, palace] of profile.palaces.entries()) {
    const starIndex = palace.stars.findIndex((star: any) => star.starId === starId);
    if (starIndex !== -1) return { palaceIndex, starIndex, star: palace.stars[starIndex] };
  }
  throw new Error(`Missing fixture star ${starId}`);
}

function duplicateStar(profile: any, starId: string, destinationPalaceIndex?: number): void {
  const occurrence = starOccurrence(profile, starId);
  profile.palaces[destinationPalaceIndex ?? occurrence.palaceIndex].stars.push(
    structuredClone(occurrence.star),
  );
}

function removeStar(profile: any, starId: string): void {
  const { palaceIndex, starIndex } = starOccurrence(profile, starId);
  profile.palaces[palaceIndex].stars.splice(starIndex, 1);
}

describe("Ziwei canonical runtime contract", () => {
  it("accepts a real calculator profile", async () => {
    const profile = await canonicalProfile();
    expect(validateZiweiProfile(profile)).toEqual(profile);
  });

  it("rejects the reviewer Tan Lang 68-to-69 duplicate occurrence", async () => {
    const profile = structuredClone(await canonicalProfile());
    expect(profile.palaces.flatMap(({ stars }: any) => stars)).toHaveLength(68);
    duplicateStar(profile, "ziwei.star.tan-lang");
    expect(profile.palaces.flatMap(({ stars }: any) => stars)).toHaveLength(69);
    expect(() => validateZiweiProfile(profile)).toThrow(/star occurrence/i);
  });

  it.each([
    ["major", "ziwei.star.tan-lang"],
    ["minor", "ziwei.star.zuo-fu"],
    ["Zhongzhou adjective", "ziwei.star.hong-luan"],
  ])("rejects an add-only duplicate in the %s category", async (_category, starId) => {
    const profile = structuredClone(await canonicalProfile());
    duplicateStar(profile, starId);
    expect(() => validateZiweiProfile(profile)).toThrow(/star occurrence/i);
  });

  it.each([
    ["major", "ziwei.star.tan-lang", "ziwei.star.zi-wei"],
    ["minor", "ziwei.star.zuo-fu", "ziwei.star.you-bi"],
    ["Zhongzhou adjective", "ziwei.star.hong-luan", "ziwei.star.tian-xi"],
  ])("rejects a preserve-total duplicate/removal in the %s category", async (_category, duplicateId, removedId) => {
    const profile = structuredClone(await canonicalProfile());
    duplicateStar(profile, duplicateId);
    removeStar(profile, removedId);
    expect(profile.palaces.flatMap(({ stars }: any) => stars)).toHaveLength(68);
    expect(() => validateZiweiProfile(profile)).toThrow(/star occurrence/i);
  });

  it("rejects an otherwise tuple-valid cross-palace duplicate", async () => {
    const profile = structuredClone(await canonicalProfile());
    const { palaceIndex } = starOccurrence(profile, "ziwei.star.hong-luan");
    duplicateStar(profile, "ziwei.star.hong-luan", (palaceIndex + 1) % 12);
    expect(() => validateZiweiProfile(profile)).toThrow(/star occurrence/i);
  });

  it("rejects an untransformed duplicate of a transformed star", async () => {
    const profile = structuredClone(await canonicalProfile());
    const transformed = profile.palaces
      .flatMap(({ stars }: any) => stars)
      .find(({ transformationId }: any) => transformationId !== null);
    expect(transformed).toBeDefined();
    const duplicate = structuredClone(transformed);
    duplicate.transformationId = null;
    const { palaceIndex } = starOccurrence(profile, transformed.starId);
    profile.palaces[palaceIndex].stars.push(duplicate);
    expect(profile.palaces.flatMap(({ stars }: any) => stars)
      .filter(({ transformationId }: any) => transformationId !== null)).toHaveLength(4);
    expect(() => validateZiweiProfile(profile)).toThrow(/star occurrence/i);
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

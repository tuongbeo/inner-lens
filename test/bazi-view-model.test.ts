import { describe, expect, it } from "vitest";
import { BaziCalculator } from "../src/calculators/bazi-calculator.js";
import { createBaziViewModel } from "../src/presentation/bazi-view-model.js";

async function canonicalRawProfile() {
  const result = await new BaziCalculator().calculate({
    system: "bazi",
    birth: { subjectName: "Nguyễn An", birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender: "M" },
  });
  return result.rawProfile;
}

describe("createBaziViewModel", () => {
  it("translates every pillar's stem, branch, Thập Thần, Tàng Can, and Nạp Âm", async () => {
    const vm = createBaziViewModel(await canonicalRawProfile());
    expect(vm.pillars.year.stem.translated).toBe("Canh");
    expect(vm.pillars.year.branch.translated).toBe("Thìn");
    expect(vm.pillars.year.tenGod.translated).toBe("Kiếp Tài");
    expect(vm.pillars.year.naYin.translated).toBe("Bạch Lạp Kim");
    expect(vm.pillars.year.hiddenStems[0].stem.translated).toBe("Mậu");
    expect(vm.pillars.year.hiddenStems[0].tenGod.translated).toBe("Chính Ấn");
  });

  it("labels the Day pillar's own stem as Nhật Chủ, not a Thập Thần", async () => {
    const vm = createBaziViewModel(await canonicalRawProfile());
    expect(vm.pillars.day.tenGod.translated).toBe("Nhật Chủ");
  });

  it("never leaves a raw Hán character in the translated fields", async () => {
    const vm = createBaziViewModel(await canonicalRawProfile());
    expect(vm.plainText).not.toMatch(/[一-鿿]/);
  });

  it("translates voidBranches as a branch+branch pair, not a stem+branch pair", async () => {
    const vm = createBaziViewModel(await canonicalRawProfile());
    // the fixture's day Xun Kong is "午未" (Ngọ Mùi) — both are Earthly Branches
    expect(vm.voidBranches.translated).toBe("Ngọ Mùi");
  });

  it("rejects a profile missing fourPillars", () => {
    expect(() => createBaziViewModel({})).toThrow(/fourPillars/);
  });
});

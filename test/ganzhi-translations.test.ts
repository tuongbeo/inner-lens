import { describe, expect, it } from "vitest";
import { branchTranslations, naYinTranslations, stemTranslations, translateBranchPair, translateGanZhi, translateValue } from "../src/presentation/ganzhi-translations.js";

describe("ganzhi-translations", () => {
  it("translates a known source and passes through an unknown one", () => {
    expect(translateValue("甲", stemTranslations)).toEqual({ source: "甲", translated: "Giáp", isTranslated: true });
    expect(translateValue("999", stemTranslations)).toEqual({ source: "999", translated: "999", isTranslated: false });
  });

  it("translates a combined stem+branch string with a space", () => {
    expect(translateGanZhi("甲申").translated).toBe("Giáp Thân");
  });

  it("translates a branch+branch pair (e.g. Tuần Không) with a space, not as stem+branch", () => {
    expect(translateBranchPair("午未").translated).toBe("Ngọ Mùi");
    expect(translateBranchPair("申酉").translated).toBe("Thân Dậu");
  });

  it("has the full 60-jiazi Nạp Âm set", () => {
    expect(naYinTranslations["白蜡金"]).toBe("Bạch Lạp Kim");
    expect(Object.keys(naYinTranslations)).toHaveLength(30);
  });

  it("has all 12 branches", () => {
    expect(Object.keys(branchTranslations)).toHaveLength(12);
  });
});

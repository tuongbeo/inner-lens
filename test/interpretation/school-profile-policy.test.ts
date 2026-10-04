import { describe, expect, it } from "vitest";

import {
  activeSchoolProfileIds,
  isActiveSchoolProfileForSystem,
} from "../../src/interpretation/runtime/school-profile-policy.js";
import { compatibilityManifest } from "../../src/standards/generated/compatibility-manifest.js";

describe("runtime school-profile policy", () => {
  it("derives the exact supported profiles and system ownership from compatibility", () => {
    expect([...activeSchoolProfileIds].sort()).toEqual(Object.keys(compatibilityManifest.schools).sort());
    expect(isActiveSchoolProfileForSystem("bazi", "bazi.school.ziping-structure.v1")).toBe(true);
    expect(isActiveSchoolProfileForSystem("bazi", "bazi.school.strength-balancing.v1")).toBe(true);
    expect(isActiveSchoolProfileForSystem("bazi", "bazi.school.climate-adjustment.v1")).toBe(true);
    expect(isActiveSchoolProfileForSystem("bazi", "ziwei.school.zhongzhou.v1")).toBe(false);
    expect(isActiveSchoolProfileForSystem("bazi", "bazi.school.invented.v1")).toBe(false);
  });
});

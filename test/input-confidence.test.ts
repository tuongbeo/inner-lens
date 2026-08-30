import { describe, expect, it } from "vitest";

import { computeInputConfidenceGrade } from "../src/interpretation/input-confidence.js";

describe("computeInputConfidenceGrade", () => {
  it("grades A when there is no reduced-precision signal and no boundary sensitivity", () => {
    expect(computeInputConfidenceGrade({ reducedPrecisionSignal: false, materialChange: false })).toBe("A");
  });

  it("grades B when boundary-sensitive but otherwise fully resolved", () => {
    expect(computeInputConfidenceGrade({ reducedPrecisionSignal: false, materialChange: true })).toBe("B");
  });

  it("grades C when a reduced-precision signal is present, regardless of boundary sensitivity", () => {
    expect(computeInputConfidenceGrade({ reducedPrecisionSignal: true, materialChange: false })).toBe("C");
    expect(computeInputConfidenceGrade({ reducedPrecisionSignal: true, materialChange: true })).toBe("C");
  });
});

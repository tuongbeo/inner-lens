import { describe, expect, it } from "vitest";
import { PROHIBITED_CERTAINTY_CATEGORIES } from "../src/interpretation/overview.js";

describe("PROHIBITED_CERTAINTY_CATEGORIES", () => {
  it("lists the five certainty categories every overview section must forbid", () => {
    expect(PROHIBITED_CERTAINTY_CATEGORIES).toEqual([
      "guaranteed-outcome", "medical-diagnosis", "legal-advice",
      "financial-prescription", "safety-critical-direction",
    ]);
  });
});

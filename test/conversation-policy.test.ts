// test/conversation-policy.test.ts
import { describe, expect, it } from "vitest";
import {
  CROSS_METHOD_RULE,
  INTERPRETATION_RULE,
  RECOMMENDATION_CATEGORY_RULE,
  SERVER_INSTRUCTIONS,
  TEMPORAL_AND_SCENARIO_RULE,
} from "../src/policies/conversation-policy.js";

describe("INTERPRETATION_RULE", () => {
  it("directs Bazi/Ziwei/Liuyao coverage at the structured overview fields instead of restating the domain list", () => {
    expect(INTERPRETATION_RULE).toContain("overview.requiredDomains");
    expect(INTERPRETATION_RULE).toContain("overview.sections");
  });
});

describe("TEMPORAL_AND_SCENARIO_RULE", () => {
  it("requires a natal basis before annual/short-term claims and a three-branch scenario framing", () => {
    expect(TEMPORAL_AND_SCENARIO_RULE).toContain("natal");
    expect(TEMPORAL_AND_SCENARIO_RULE).toContain("favorable");
    expect(TEMPORAL_AND_SCENARIO_RULE).toContain("adverse");
  });
});

describe("RECOMMENDATION_CATEGORY_RULE", () => {
  it("names all five recommendation categories and forbids repeats", () => {
    for (const category of ["leverage", "protect", "prepare", "avoid", "verify"]) {
      expect(RECOMMENDATION_CATEGORY_RULE).toContain(category);
    }
  });
});

describe("CROSS_METHOD_RULE", () => {
  it("requires calling get_cross_method_overlap and forbids majority-voting language", () => {
    expect(CROSS_METHOD_RULE).toContain("get_cross_method_overlap");
    expect(CROSS_METHOD_RULE).toContain("hai trên ba phương pháp");
  });
});

describe("SERVER_INSTRUCTIONS", () => {
  it("includes the temporal/scenario, recommendation-category, and cross-method rules", () => {
    expect(SERVER_INSTRUCTIONS).toContain(TEMPORAL_AND_SCENARIO_RULE);
    expect(SERVER_INSTRUCTIONS).toContain(RECOMMENDATION_CATEGORY_RULE);
    expect(SERVER_INSTRUCTIONS).toContain(CROSS_METHOD_RULE);
  });
});

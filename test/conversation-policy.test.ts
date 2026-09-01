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
  it("requires registered preparation while it leaves direct interpretation unavailable", () => {
    expect(INTERPRETATION_RULE).toContain("prepare_interpretation");
    expect(INTERPRETATION_RULE).toContain("registered");
    expect(INTERPRETATION_RULE).toContain("rich interpretation remains unavailable");
    expect(INTERPRETATION_RULE).not.toContain("not registered");
    expect(INTERPRETATION_RULE).toContain("Do not interpret directly from overview");
    expect(INTERPRETATION_RULE).not.toContain("overview.requiredDomains");
  });
});

describe("TEMPORAL_AND_SCENARIO_RULE", () => {
  it("does not infer timing or scenarios before prepared availability exists", () => {
    expect(TEMPORAL_AND_SCENARIO_RULE).toContain("current clock");
    expect(TEMPORAL_AND_SCENARIO_RULE).toContain("display values");
    expect(TEMPORAL_AND_SCENARIO_RULE).toContain("unavailable");
  });
});

describe("RECOMMENDATION_CATEGORY_RULE", () => {
  it("forbids manufactured actions while interpretation is unavailable", () => {
    expect(RECOMMENDATION_CATEGORY_RULE).toContain("Do not manufacture action points");
    expect(RECOMMENDATION_CATEGORY_RULE).toContain("unavailable");
  });
});

describe("CROSS_METHOD_RULE", () => {
  it("keeps cross-method interpretation unavailable without validated reports", () => {
    expect(CROSS_METHOD_RULE).toContain("Do not synthesize overview payloads");
    expect(CROSS_METHOD_RULE).toContain("validated report");
  });
});

describe("SERVER_INSTRUCTIONS", () => {
  it("includes the temporal/scenario, recommendation-category, and cross-method rules", () => {
    expect(SERVER_INSTRUCTIONS).toContain(TEMPORAL_AND_SCENARIO_RULE);
    expect(SERVER_INSTRUCTIONS).toContain(RECOMMENDATION_CATEGORY_RULE);
    expect(SERVER_INSTRUCTIONS).toContain(CROSS_METHOD_RULE);
  });
});

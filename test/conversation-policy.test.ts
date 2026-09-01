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
  it("defines the active ordered report-v2 route and its stateless retry boundary", () => {
    expect(INTERPRETATION_RULE).toContain("prepare_interpretation");
    expect(INTERPRETATION_RULE).toContain("registered");
    expect(INTERPRETATION_RULE).toContain("matching generated Skill");
    expect(INTERPRETATION_RULE).toContain("complete the ordered method pack");
    expect(INTERPRETATION_RULE).toContain("validate_interpretation_report");
    expect(INTERPRETATION_RULE).toContain("attempt 2 becomes facts-only");
    expect(INTERPRETATION_RULE).toContain("report widget");
    expect(INTERPRETATION_RULE).toContain("validatedReport");
    expect(INTERPRETATION_RULE).toContain("fallback");
    expect(INTERPRETATION_RULE).not.toContain("not registered");
    expect(INTERPRETATION_RULE).not.toMatch(/future|later validator|when .* released/i);
    expect(INTERPRETATION_RULE).toContain("Do not interpret directly from overview");
    expect(INTERPRETATION_RULE).not.toContain("overview.requiredDomains");

    const orderedSteps = [
      "successful calculation",
      "prepare_interpretation",
      "matching generated Skill",
      "complete the ordered method pack",
      "validate_interpretation_report",
      "report widget",
    ];
    const positions = orderedSteps.map((step) => INTERPRETATION_RULE.indexOf(step));
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((left, right) => left - right));
  });
});

describe("TEMPORAL_AND_SCENARIO_RULE", () => {
  it("does not infer timing or scenarios while rich temporal schemas are unavailable", () => {
    expect(TEMPORAL_AND_SCENARIO_RULE).toContain("current clock");
    expect(TEMPORAL_AND_SCENARIO_RULE).toContain("display values");
    expect(TEMPORAL_AND_SCENARIO_RULE).toContain("unavailable");
    expect(TEMPORAL_AND_SCENARIO_RULE).toMatch(/rich temporal schemas/i);
    expect(TEMPORAL_AND_SCENARIO_RULE).toContain("timing and domain conclusions");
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

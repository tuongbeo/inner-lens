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
  // Task 6 finding M-3: this used to require the phrase "timing and domain conclusions"
  // (from "timing and domain conclusions remain unavailable until reviewed methods and temporal
  // oracles are activated"), which is no longer true — five Ziwei domain-reflection cards and one
  // Liuyao timing-reflection card are active. What must still hold, and is asserted instead, is
  // the boundary that genuinely remains: no forecast layer, no rich temporal schema, and no
  // calendar-dated conclusion.
  it("keeps every forecast layer and the rich temporal schemas unavailable, with no dated conclusion", () => {
    expect(TEMPORAL_AND_SCENARIO_RULE).toContain("current clock");
    expect(TEMPORAL_AND_SCENARIO_RULE).toContain("display values");
    expect(TEMPORAL_AND_SCENARIO_RULE).toContain("unavailable");
    expect(TEMPORAL_AND_SCENARIO_RULE).toMatch(/rich temporal schemas/i);
    expect(TEMPORAL_AND_SCENARIO_RULE).toMatch(/forecast layers \(long-cycle\/annual\/monthly\/daily\)/i);
    expect(TEMPORAL_AND_SCENARIO_RULE).toContain("no calendar-dated forecast");
    expect(TEMPORAL_AND_SCENARIO_RULE).toContain("never a dated conclusion");
    expect(TEMPORAL_AND_SCENARIO_RULE).toContain("timing-reflection card");
  });
});

describe("RECOMMENDATION_CATEGORY_RULE", () => {
  // Task 6 finding M-3: "Do not manufacture action points while interpretation methods are
  // unavailable" was conditioned on a premise that is no longer true. The prohibition itself is
  // kept — and tightened to bind each action point to a claim that actually validated.
  it("forbids manufactured actions and binds every action point to a validated claim", () => {
    expect(RECOMMENDATION_CATEGORY_RULE).toContain("Never manufacture an action point");
    expect(RECOMMENDATION_CATEGORY_RULE).toContain("unavailable");
    expect(RECOMMENDATION_CATEGORY_RULE).toContain("active reviewed obligation");
    expect(RECOMMENDATION_CATEGORY_RULE).toContain("must link to a material claim that itself validated");
    expect(RECOMMENDATION_CATEGORY_RULE).toContain("never a remedy, prescription, ritual, purchase, or guaranteed outcome");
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

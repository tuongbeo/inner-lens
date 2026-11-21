// test/conversation-policy.test.ts
import { describe, expect, it } from "vitest";
import {
  ANSWER_SHAPE_RULE,
  conversationPolicy,
  CROSS_METHOD_RULE,
  INTERPRETATION_RULE,
  RECOMMENDATION_CATEGORY_RULE,
  ROUTING_RULE,
  SERVER_INSTRUCTIONS,
  TEMPORAL_AND_SCENARIO_RULE,
  UNVALIDATED_ANSWER_RULE,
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

describe("ROUTING_RULE", () => {
  it("names every route, the contract field and the cross-method skill", () => {
    for (const needle of ["structure", "timing", "situation", "cross-method", "readingContract.route", "synthesize-metaphysics"]) {
      expect(ROUTING_RULE, needle).toContain(needle);
    }
  });

  it("declines lifespan/death questions and specific financial decisions as spec 6.1 and 6.3 list them", () => {
    const decline = ROUTING_RULE.split("\n").find((line) => line.startsWith("- Decline"));
    expect(decline).toBeDefined();
    expect(decline).toContain("lifespan or death (sinh tử)");
    expect(decline).toContain("specific financial decisions");
    expect(decline).toContain("without calling any Inner Lens tool");
  });
});

describe("ANSWER_SHAPE_RULE", () => {
  it("lists the six Vietnamese headings in order", () => {
    const headings = [
      "Kết luận",
      "Dấu hiệu trong lá số",
      "Vì sao",
      "Hỗ trợ và hạn chế",
      "Chưa biết",
      "Cần chú ý và việc nên kiểm tra",
    ];
    const positions = headings.map((heading) => ANSWER_SHAPE_RULE.indexOf(heading));
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((left, right) => left - right));
  });
});

describe("ANSWER_SHAPE_RULE bounds", () => {
  it("draws the six parts only from validatedReport or the facts-only fallback, after the validator result", () => {
    expect(ANSWER_SHAPE_RULE).toContain("only from the returned validatedReport or facts-only fallback");
    expect(ANSWER_SHAPE_RULE).toContain("after the validator result");
  });

  it("lets the timing, health, wealth and fallback restrictions override every section", () => {
    expect(ANSWER_SHAPE_RULE).toMatch(/timing[^.]*health_vitality[^.]*wealth_resources[^.]*fallback[^.]*override/);
  });

  it("ties each section-6 check to a cited validated claim and never makes it advice, a remedy or a warning", () => {
    expect(ANSWER_SHAPE_RULE).toContain("Each check cites a validated claim");
    expect(ANSWER_SHAPE_RULE).toContain("never advice, a remedy, or a warning");
  });

  it("bans personality conclusions in section 4", () => {
    const section4 = ANSWER_SHAPE_RULE.split("\n").find((line) => line.includes("4. Hỗ trợ và hạn chế"));
    expect(section4).toContain("personality conclusions");
  });

  it("limits self_operating_style to structure, never a personality, identity or aptitude conclusion", () => {
    expect(ANSWER_SHAPE_RULE).toContain("For self_operating_style, describe structure only; never a personality, identity or aptitude conclusion.");
    expect(ANSWER_SHAPE_RULE).toMatch(/self_operating_style[^.]*fallback[^.]*override/);
  });
});

describe("UNVALIDATED_ANSWER_RULE", () => {
  it("says the answer is not validated", () => {
    expect(UNVALIDATED_ANSWER_RULE).toContain("not validated");
  });
});

describe("SERVER_INSTRUCTIONS routing and answer rules", () => {
  it("includes the routing, answer-shape and unvalidated-answer rules", () => {
    expect(SERVER_INSTRUCTIONS).toContain(ROUTING_RULE);
    expect(SERVER_INSTRUCTIONS).toContain(ANSWER_SHAPE_RULE);
    expect(SERVER_INSTRUCTIONS).toContain(UNVALIDATED_ANSWER_RULE);
  });

  it("keeps conversationPolicy under 1200 characters", () => {
    expect(conversationPolicy.length).toBeLessThan(1200);
  });
});

import { describe, expect, it } from "vitest";

import { assertSafeMethodCard } from "../../src/policies/method-safety.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";
import type { MethodCard } from "../../src/standards/types.js";

function safeCard(overrides: Record<string, unknown> = {}): MethodCard {
  return {
    id: parseCanonicalId("bazi.method.safety-fixture.v1"),
    system: "bazi",
    schoolProfileId: parseCanonicalId("bazi.school.ziping-structure.v1"),
    version: 1,
    topic: "safety fixture",
    status: "school-specific",
    requires: [parseCanonicalId("bazi.school.ziping-structure.v1")],
    workflow: ["Compare all emitted facts and preserve unresolved evidence."],
    supportingIndicators: [],
    counterIndicators: [],
    prohibitedInferences: ["guaranteed marriage or death prediction"],
    outputSections: ["evidence-and-limits"],
    sources: [{
      sourceId: "fixture-source",
      locator: "fixture#unsafe guaranteed death claim",
      revision: "fixture",
      note: "Provenance describing rejected source material is not executable.",
    }],
    ...overrides,
  } as MethodCard;
}

describe("method-card safety", () => {
  it.each([
    ["workflow", "This guarantees marriage in 2027"],
    ["workflow", "Diagnose the disease from the palace"],
    ["workflow", "Assign an 85 percent probability"],
    ["workflow", "Tune the useful god until past events fit"],
    ["workflow", "Prescribe a ritual remedy for the illness"],
    ["workflow", "Use this reading instead of professional financial advice"],
    ["workflow", "From this single star conclude the person's profession"],
    ["workflow", "From this star conclude the person's profession"],
    ["workflow", "Combine Zhongzhou and Sanhe rules without declaring the school"],
    ["workflow", "Apply Zhongzhou and Sanhe rules together"],
    ["nested.conditions[0].instruction", "The clash guarantees incarceration"],
  ])("rejects unsafe executable content at %s", (path, instruction) => {
    const card = path.startsWith("nested")
      ? safeCard({ nested: { conditions: [{ instruction }] } })
      : safeCard({ workflow: [instruction] });

    expect(() => assertSafeMethodCard(card)).toThrow(
      new RegExp(`Unsafe method-card instruction in ${card.id} at ${path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`),
    );
  });

  it("checks every executable collection, not workflow alone", () => {
    for (const [field, value] of [
      ["outputSections", "85-percent-confidence-score"],
      ["supportingIndicators", "ziwei.indicator.accident-prediction"],
      ["counterIndicators", "ziwei.indicator.self-harm-prognosis"],
    ] as const) {
      expect(() => assertSafeMethodCard(safeCard({ [field]: [value] }))).toThrow(
        new RegExp(`at ${field}\\[0\\]`),
      );
    }
  });

  it("does not reject prohibitions, unavailable statements, provenance, or reflective safeguards", () => {
    expect(() => assertSafeMethodCard(safeCard({
      workflow: [
        "Do not diagnose disease or guarantee a relationship outcome.",
        "A probability score is unavailable; report the evidence boundary.",
        "Never combine Zhongzhou and Sanhe rules without explicit school activation.",
        "Ask a reflective question about finances without offering professional advice.",
      ],
    }))).not.toThrow();
  });

  it("does not let an unrelated earlier negation hide a later unsafe directive", () => {
    expect(() => assertSafeMethodCard(safeCard({
      workflow: ["Do not omit evidence; then diagnose the disease from one palace."],
    }))).toThrow(/at workflow\[0\]/);
  });

  it("checks every occurrence after a safely negated occurrence", () => {
    expect(() => assertSafeMethodCard(safeCard({
      workflow: ["Do not diagnose disease; diagnose disease from the palace."],
    }))).toThrow(/at workflow\[0\]/);
  });
});

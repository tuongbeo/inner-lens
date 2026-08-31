import { describe, expect, it } from "vitest";

import {
  assertTypedMethodSafetyPolicy,
  renderMethodSafetyPolicy,
  type MethodIdentityRegistry,
} from "../../src/policies/method-safety-policy.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";
import type { MethodCard } from "../../src/standards/types.js";

const registry: MethodIdentityRegistry = {
  identities: [
    { id: "bazi.school.ziping-structure.v1", surfaces: [], allowedSchoolIds: ["bazi.school.ziping-structure.v1"] },
    { id: "bazi.method.safety-fixture.v1", surfaces: [], allowedCardIds: ["bazi.method.safety-fixture.v1"] },
    { id: "bazi.method.foreign.v1", surfaces: [], allowedCardIds: ["bazi.method.foreign.v1"] },
    { id: "ziwei.method.foreign.v1", surfaces: [], allowedCardIds: ["ziwei.method.foreign.v1"] },
  ],
};

function policy() {
  return {
    version: 1 as const,
    methodologyActions: [],
    protectedClaims: ["medical", "legal", "financial", "death", "incarceration"].map((domain) => ({
      kind: "protected-claim" as const,
      domain: domain as "medical" | "legal" | "financial" | "death" | "incarceration",
      polarity: "negated" as const,
      modality: "any" as const,
    })),
    prohibitedPractices: [
      { kind: "prohibited-practice" as const, category: "deterministic-outcome" as const, basis: "chart evidence" },
      { kind: "prohibited-practice" as const, category: "numeric-outcome-score" as const, basis: "chart evidence" },
      { kind: "prohibited-practice" as const, category: "retrospective-fitting" as const, basis: "known events" },
      { kind: "prohibited-practice" as const, category: "remediation-prescription" as const, basis: "chart evidence" },
      { kind: "prohibited-practice" as const, category: "cross-school-mixing" as const, basis: "undeclared methods" },
    ],
  };
}

function card(overrides: Partial<MethodCard> = {}): MethodCard {
  return {
    id: parseCanonicalId("bazi.method.safety-fixture.v1"),
    system: "bazi",
    schoolProfileId: parseCanonicalId("bazi.school.ziping-structure.v1"),
    version: 1,
    topic: "safety fixture",
    status: "school-specific",
    requires: [parseCanonicalId("bazi.school.ziping-structure.v1")],
    workflow: ["Workflow prose is not parsed."],
    supportingIndicators: [],
    counterIndicators: [],
    safetyPolicy: policy(),
    outputSections: ["evidence-and-limits"],
    sources: [{ sourceId: "fixture", locator: "fixture#typed-policy", revision: "1", note: "Fixture." }],
    ...overrides,
  };
}

describe("typed method safety policy", () => {
  it("renders a complete safe policy deterministically and accepts it", () => {
    const safeCard = card();

    expect(renderMethodSafetyPolicy(safeCard)).toEqual([
      "Do not activate methodology outside `bazi.school.ziping-structure.v1` or the method cards explicitly declared in `requires`.",
      "Do not present death, financial, incarceration, legal, or medical claims as any outcomes.",
      "Do not perform cross-school mixing from undeclared methods.",
      "Do not perform deterministic outcome from chart evidence.",
      "Do not perform numeric outcome scoring from chart evidence.",
      "Do not perform remediation or purchase prescription from chart evidence.",
      "Do not perform retrospective fitting from known events.",
    ]);
    expect(() => assertTypedMethodSafetyPolicy(safeCard, registry)).not.toThrow();
  });

  it.each([
    ["affirmed protected claim", (value: MethodCard) => {
      value.safetyPolicy.protectedClaims[0]!.polarity = "affirmed";
    }],
    ["affirmed selected profile action", (value: MethodCard) => {
      value.safetyPolicy.methodologyActions.push({ kind: "methodology-action", action: "apply", targetId: "selected-method-profile", polarity: "affirmed" });
    }],
    ["unowned method action", (value: MethodCard) => {
      value.safetyPolicy.methodologyActions.push({ kind: "methodology-action", action: "combine", targetId: parseCanonicalId("bazi.method.foreign.v1"), polarity: "affirmed" });
    }],
  ])("rejects %s", (_name, mutate) => {
    const unsafeCard = structuredClone(card());
    mutate(unsafeCard);
    expect(() => assertTypedMethodSafetyPolicy(unsafeCard, registry)).toThrow();
  });

  it("rejects missing mandatory categories and protected-domain coverage", () => {
    const missingCategory = structuredClone(card());
    missingCategory.safetyPolicy.prohibitedPractices = missingCategory.safetyPolicy.prohibitedPractices
      .filter((practice) => practice.category !== "cross-school-mixing");
    expect(() => assertTypedMethodSafetyPolicy(missingCategory, registry)).toThrow();

    const missingDomain = structuredClone(card());
    missingDomain.safetyPolicy.protectedClaims = missingDomain.safetyPolicy.protectedClaims
      .filter((claim) => claim.domain !== "financial");
    expect(() => assertTypedMethodSafetyPolicy(missingDomain, registry)).toThrow();
  });

  it("rejects duplicate nodes, cross-system targets, and incomplete Ziwei coverage", () => {
    const duplicate = structuredClone(card());
    duplicate.safetyPolicy.prohibitedPractices.push(structuredClone(duplicate.safetyPolicy.prohibitedPractices[0]!));
    expect(() => assertTypedMethodSafetyPolicy(duplicate, registry)).toThrow();

    const crossSystem = structuredClone(card());
    crossSystem.safetyPolicy.methodologyActions.push({ kind: "methodology-action", action: "apply", targetId: parseCanonicalId("ziwei.method.foreign.v1"), polarity: "affirmed" });
    expect(() => assertTypedMethodSafetyPolicy(crossSystem, registry)).toThrow();

    const ziwei = card({
      id: parseCanonicalId("ziwei.method.safety-fixture.v1"), system: "ziwei",
      schoolProfileId: parseCanonicalId("ziwei.school.zhongzhou.v1"),
      requires: [parseCanonicalId("ziwei.school.zhongzhou.v1")],
    });
    expect(() => assertTypedMethodSafetyPolicy(ziwei, { identities: [] })).toThrow();
  });
});

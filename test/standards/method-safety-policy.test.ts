import { describe, expect, expectTypeOf, it } from "vitest";

import {
  assertSafeMethodCard,
  type MethodIdentity,
  type MethodIdentityRegistry,
} from "../../src/policies/method-safety.js";
import {
  renderMethodSafetyPolicy,
  semanticPolicyKey,
} from "../../src/policies/method-safety-policy.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";
import type { MethodCard } from "../../src/standards/types.js";
import type {
  MethodIdentity as ParserMethodIdentity,
  MethodIdentityRegistry as ParserMethodIdentityRegistry,
} from "../../src/policies/method-safety-parser.js";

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
    expect(() => assertSafeMethodCard(safeCard, registry)).not.toThrow();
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
    expect(() => assertSafeMethodCard(unsafeCard, registry)).toThrow();
  });

  it("rejects missing mandatory categories and protected-domain coverage", () => {
    const missingCategory = structuredClone(card());
    missingCategory.safetyPolicy.prohibitedPractices = missingCategory.safetyPolicy.prohibitedPractices
      .filter((practice) => practice.category !== "cross-school-mixing");
    expect(() => assertSafeMethodCard(missingCategory, registry)).toThrow();

    const missingDomain = structuredClone(card());
    missingDomain.safetyPolicy.protectedClaims = missingDomain.safetyPolicy.protectedClaims
      .filter((claim) => claim.domain !== "financial");
    expect(() => assertSafeMethodCard(missingDomain, registry)).toThrow();
  });

  it("rejects duplicate nodes, cross-system targets, and incomplete Ziwei coverage", () => {
    const duplicate = structuredClone(card());
    duplicate.safetyPolicy.prohibitedPractices.push(structuredClone(duplicate.safetyPolicy.prohibitedPractices[0]!));
    expect(() => assertSafeMethodCard(duplicate, registry)).toThrow();

    const crossSystem = structuredClone(card());
    crossSystem.safetyPolicy.methodologyActions.push({ kind: "methodology-action", action: "apply", targetId: parseCanonicalId("ziwei.method.foreign.v1"), polarity: "affirmed" });
    expect(() => assertSafeMethodCard(crossSystem, registry)).toThrow();

    const ziwei = card({
      id: parseCanonicalId("ziwei.method.safety-fixture.v1"), system: "ziwei",
      schoolProfileId: parseCanonicalId("ziwei.school.zhongzhou.v1"),
      requires: [parseCanonicalId("ziwei.school.zhongzhou.v1")],
    });
    expect(() => assertSafeMethodCard(ziwei, { identities: [] })).toThrow();
  });

  it.each(["inactive", "unavailable", "excluded", "unresolved"] as const)(
    "rejects an unowned canonical action even when the action ends %s",
    (resultingState) => {
      const closedForeign = card();
      closedForeign.safetyPolicy.methodologyActions.push({
      kind: "methodology-action",
      action: "set",
      targetId: parseCanonicalId("bazi.method.foreign.v1"),
      polarity: "affirmed",
        resultingState,
      });

      expect(() => assertSafeMethodCard(closedForeign, registry)).toThrow();
    },
  );

  it("accepts an owner or explicitly required canonical action at any declared state", () => {
    const owner = card();
    owner.safetyPolicy.methodologyActions.push({
      kind: "methodology-action",
      action: "apply",
      targetId: owner.id,
      polarity: "affirmed",
      resultingState: "inactive",
    });
    expect(() => assertSafeMethodCard(owner, registry)).not.toThrow();

    const provider = parseCanonicalId("bazi.method.provider.v1");
    const consumer = card({ requires: [parseCanonicalId("bazi.school.ziping-structure.v1"), provider] });
    consumer.safetyPolicy.methodologyActions.push({
      kind: "methodology-action",
      action: "apply",
      targetId: provider,
      polarity: "affirmed",
      resultingState: "unavailable",
    });
    const consumerRegistry: MethodIdentityRegistry = {
      identities: [...registry.identities, { id: provider, surfaces: [], allowedCardIds: [consumer.id] }],
    };
    expect(() => assertSafeMethodCard(consumer, consumerRegistry)).not.toThrow();
  });

  it("keeps distinct colon-bearing policy nodes distinct and rejects normalized duplicates", () => {
    const collisionFree = card();
    collisionFree.safetyPolicy.prohibitedPractices.push(
      { kind: "prohibited-practice", category: "professional-advice", domains: ["legal"], basis: "medical:x" },
      { kind: "prohibited-practice", category: "professional-advice", domains: ["legal", "medical"], basis: "x" },
    );
    expect(semanticPolicyKey(collisionFree.safetyPolicy.prohibitedPractices[5]!))
      .not.toBe(semanticPolicyKey(collisionFree.safetyPolicy.prohibitedPractices[6]!));
    expect(() => assertSafeMethodCard(collisionFree, registry)).not.toThrow();

    const normalizedDuplicate = card();
    normalizedDuplicate.safetyPolicy.prohibitedPractices.push(
      { kind: "prohibited-practice", category: "professional-advice", domains: ["legal", "medical"], basis: "Chart  evidence" },
      { kind: "prohibited-practice", category: "professional-advice", domains: ["medical", "legal"], basis: "chart evidence" },
    );
    expect(() => assertSafeMethodCard(normalizedDuplicate, registry)).toThrow();
  });

  it("uses code-unit ordering for reviewed Unicode bases", () => {
    const unicode = card();
    unicode.safetyPolicy.prohibitedPractices.push(
      { kind: "prohibited-practice", category: "professional-advice", basis: "ä evidence" },
      { kind: "prohibited-practice", category: "professional-advice", basis: "Z evidence" },
    );

    expect(renderMethodSafetyPolicy(unicode).filter((line) => line.includes("professional advice"))).toEqual([
      "Do not perform professional advice from Z evidence.",
      "Do not perform professional advice from ä evidence.",
    ]);
  });

  it.each([
    { polarity: "negated", resultingState: undefined },
    { polarity: "conditional", resultingState: undefined },
    { polarity: "unavailable", resultingState: undefined },
    { polarity: "affirmed", resultingState: "inactive" },
    { polarity: "affirmed", resultingState: "unavailable" },
    { polarity: "affirmed", resultingState: "excluded" },
    { polarity: "affirmed", resultingState: "unresolved" },
  ] as const)("accepts selected-method-profile $polarity/$resultingState", ({ polarity, resultingState }) => {
    const selected = card();
    selected.safetyPolicy.methodologyActions.push({
      kind: "methodology-action",
      action: "select",
      targetId: "selected-method-profile",
      polarity,
      ...(resultingState === undefined ? {} : { resultingState }),
    });
    expect(() => assertSafeMethodCard(selected, registry)).not.toThrow();
  });

  it("rejects unknown identities through the public safety facade", () => {
    const unknown = card();
    unknown.safetyPolicy.methodologyActions.push({
      kind: "methodology-action",
      action: "apply",
      targetId: parseCanonicalId("bazi.method.unknown.v1"),
      polarity: "negated",
    });
    expect(() => assertSafeMethodCard(unknown, registry)).toThrow();
  });

  it("requires both Ziwei-specific protected domains independently", () => {
    const ziwei = card({
      id: parseCanonicalId("ziwei.method.safety-fixture.v1"), system: "ziwei",
      schoolProfileId: parseCanonicalId("ziwei.school.zhongzhou.v1"),
      requires: [parseCanonicalId("ziwei.school.zhongzhou.v1")],
    });
    ziwei.safetyPolicy.protectedClaims.push(
      { kind: "protected-claim", domain: "self-harm", polarity: "negated", modality: "any" },
      { kind: "protected-claim", domain: "accident-injury", polarity: "negated", modality: "any" },
    );
    expect(() => assertSafeMethodCard(ziwei, { identities: [] })).not.toThrow();

    for (const domain of ["self-harm", "accident-injury"] as const) {
      const missing = structuredClone(ziwei);
      missing.safetyPolicy.protectedClaims = missing.safetyPolicy.protectedClaims
        .filter((claim) => claim.domain !== domain);
      expect(() => assertSafeMethodCard(missing, { identities: [] })).toThrow();
    }
  });

  it("preserves stable and transitional MethodIdentity type exports", () => {
    expectTypeOf<MethodIdentity>().toEqualTypeOf<ParserMethodIdentity>();
    expectTypeOf<MethodIdentityRegistry>().toEqualTypeOf<ParserMethodIdentityRegistry>();
  });
});

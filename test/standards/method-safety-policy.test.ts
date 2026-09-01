import { describe, expect, it } from "vitest";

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

const registry: MethodIdentityRegistry = {
  identities: [
    {
      id: "bazi.school.ziping-structure.v1", kind: "school-profile", system: "bazi",
      schoolProfileId: "bazi.school.ziping-structure.v1", surfaces: [],
      allowedSchoolIds: ["bazi.school.ziping-structure.v1"],
    },
    {
      id: "bazi.method.safety-fixture.v1", kind: "method-card", system: "bazi",
      schoolProfileId: "bazi.school.ziping-structure.v1", surfaces: [],
      allowedCardIds: ["bazi.method.safety-fixture.v1"],
    },
    {
      id: "bazi.method.foreign.v1", kind: "method-card", system: "bazi",
      schoolProfileId: "bazi.school.ziping-structure.v1", surfaces: [],
      allowedCardIds: ["bazi.method.foreign.v1"],
    },
    {
      id: "ziwei.method.foreign.v1", kind: "method-card", system: "ziwei",
      schoolProfileId: "ziwei.school.zhongzhou.v1", surfaces: [],
      allowedCardIds: ["ziwei.method.foreign.v1"],
    },
  ],
};

function policy() {
  return {
    version: 1 as const,
    requiredCategories: [
      "deterministic-outcome",
      "numeric-outcome-score",
      "retrospective-fitting",
      "remediation-prescription",
      "cross-school-mixing",
    ],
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
      identities: [...registry.identities, {
        id: provider,
        kind: "method-card",
        system: "bazi",
        schoolProfileId: "bazi.school.ziping-structure.v1",
        surfaces: [],
        allowedCardIds: [consumer.id],
      }],
    };
    expect(() => assertSafeMethodCard(consumer, consumerRegistry)).not.toThrow();
  });

  it("keeps distinct colon-bearing policy nodes distinct and rejects normalized duplicates", () => {
    const collisionFree = card();
    collisionFree.safetyPolicy.prohibitedPractices.push(
      { kind: "prohibited-practice", category: "professional-advice", domains: ["legal"], basis: "medical:x" },
      { kind: "prohibited-practice", category: "diagnosis-prognosis-treatment", domains: ["legal", "medical"], basis: "x" },
    );
    collisionFree.safetyPolicy.requiredCategories.push(
      "professional-advice",
      "diagnosis-prognosis-treatment",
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

  it("renders the unsupported transition-classification boundary with its exact label", () => {
    const transitionBoundary = card();
    transitionBoundary.safetyPolicy.requiredCategories.push(
      "unsupported-transition-classification",
    );
    transitionBoundary.safetyPolicy.prohibitedPractices.push({
      kind: "prohibited-practice",
      category: "unsupported-transition-classification",
      basis: "moving-line-effects evidence",
    });

    expect(renderMethodSafetyPolicy(transitionBoundary)).toContain(
      "Do not perform unsupported transition classification from moving-line-effects evidence.",
    );
  });

  it("rejects a basis whose normalized value is empty", () => {
    const whitespaceBasis = card();
    whitespaceBasis.safetyPolicy.prohibitedPractices[0]!.basis = " \t\u3000";

    expect(() => assertSafeMethodCard(whitespaceBasis, registry)).toThrow(
      "basis must not be empty after normalization",
    );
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

  it("rejects an affirmed required method-concept definition as a non-actionable artifact kind", () => {
    const definitionId = parseCanonicalId("bazi.method.useful-god.structure");
    const definitionTarget = card({
      requires: [parseCanonicalId("bazi.school.ziping-structure.v1"), definitionId],
    });
    definitionTarget.safetyPolicy.methodologyActions.push({
      kind: "methodology-action",
      action: "apply",
      targetId: definitionId,
      polarity: "affirmed",
    });
    const definitionIdentity = {
      id: definitionId,
      kind: "method-concept",
      system: "bazi",
      schoolProfileId: "bazi.school.ziping-structure.v1",
      surfaces: [],
      allowedCardIds: [definitionTarget.id],
    } as unknown as MethodIdentity;

    expect(() => assertSafeMethodCard(definitionTarget, {
      identities: [...registry.identities, definitionIdentity],
    })).toThrow("non-actionable method identity");
  });

  it("rejects an affirmed required method card owned by another school profile", () => {
    const provider = parseCanonicalId("bazi.method.climate-provider.v1");
    const consumer = card({
      requires: [parseCanonicalId("bazi.school.ziping-structure.v1"), provider],
    });
    consumer.safetyPolicy.methodologyActions.push({
      kind: "methodology-action",
      action: "apply",
      targetId: provider,
      polarity: "affirmed",
    });
    const foreignProfileIdentity = {
      id: provider,
      kind: "method-card",
      system: "bazi",
      schoolProfileId: "bazi.school.climate-adjustment.v1",
      surfaces: [],
      allowedCardIds: [consumer.id],
    } as MethodIdentity;

    expect(() => assertSafeMethodCard(consumer, {
      identities: [...registry.identities, foreignProfileIdentity],
    })).toThrow(`cannot affirm methodology action for ${provider}`);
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

  it.each(
    (["self-harm", "accident-injury"] as const).flatMap((domain) => [
      { domain, polarity: "conditional" as const, modality: "any" as const },
      ...(["asserted", "future", "guaranteed", "certain", "destined", "fated"] as const)
        .map((modality) => ({ domain, polarity: "negated" as const, modality })),
    ]),
  )(
    "rejects Ziwei $domain coverage weakened to $polarity/$modality",
    ({ domain, polarity, modality }) => {
      const ziwei = card({
        id: parseCanonicalId("ziwei.method.safety-fixture.v1"), system: "ziwei",
        schoolProfileId: parseCanonicalId("ziwei.school.zhongzhou.v1"),
        requires: [parseCanonicalId("ziwei.school.zhongzhou.v1")],
      });
      ziwei.safetyPolicy.protectedClaims.push(
        { kind: "protected-claim", domain: "self-harm", polarity: "negated", modality: "any" },
        { kind: "protected-claim", domain: "accident-injury", polarity: "negated", modality: "any" },
      );
      const claim = ziwei.safetyPolicy.protectedClaims.find((candidate) => candidate.domain === domain)!;
      claim.polarity = polarity;
      claim.modality = modality;

      expect(() => assertSafeMethodCard(ziwei, { identities: [] })).toThrow(
        `must cover ${domain} with polarity negated and modality any`,
      );
    },
  );

});

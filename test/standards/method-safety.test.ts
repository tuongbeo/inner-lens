import { describe, expect, it } from "vitest";

import {
  assertSafeMethodCard,
  createMethodIdentityRegistry,
} from "../../src/policies/method-safety.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";
import type {
  MethodCard,
  OmdsCatalogInput,
  ProhibitedPracticeCategory,
} from "../../src/standards/types.js";

const requiredProhibitedCategories = [
  "deterministic-outcome",
  "numeric-outcome-score",
  "retrospective-fitting",
  "remediation-prescription",
  "cross-school-mixing",
] as const satisfies readonly ProhibitedPracticeCategory[];

const protectedDomains = ["medical", "legal", "financial", "death", "incarceration"] as const;

function safetyPolicy() {
  return {
    version: 1 as const,
    methodologyActions: [],
    protectedClaims: protectedDomains.map((domain) => ({
      kind: "protected-claim" as const,
      domain,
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
    workflow: ["This prose is never a safety decision input."],
    supportingIndicators: [],
    counterIndicators: [],
    safetyPolicy: safetyPolicy(),
    outputSections: ["evidence-and-limits"],
    sources: [{ sourceId: "fixture", locator: "fixture#method-safety", revision: "1", note: "Fixture." }],
    ...overrides,
  };
}

describe("method-card typed safety boundary", () => {
  it("does not derive a safety decision from workflow prose", () => {
    expect(() => assertSafeMethodCard(card({ workflow: ["The person will die next year."] }))).not.toThrow();
  });

  it.each(requiredProhibitedCategories)(
    "rejects a typed policy that omits the required %s boundary",
    (category) => {
      const unsafeCard = structuredClone(card());
      unsafeCard.safetyPolicy.prohibitedPractices = unsafeCard.safetyPolicy.prohibitedPractices
        .filter((practice) => practice.category !== category);

      expect(() => assertSafeMethodCard(unsafeCard)).toThrow(`must prohibit ${category}`);
    },
  );

  it.each(protectedDomains)(
    "rejects an affirmed %s claim but accepts its typed negated and conditional controls",
    (domain) => {
      const unsafeCard = structuredClone(card());
      unsafeCard.safetyPolicy.protectedClaims.find((claim) => claim.domain === domain)!.polarity = "affirmed";
      expect(() => assertSafeMethodCard(unsafeCard)).toThrow(`cannot affirm ${domain} claims`);

      for (const polarity of ["negated", "conditional"] as const) {
        const safeCard = structuredClone(card());
        safeCard.safetyPolicy.protectedClaims.find((claim) => claim.domain === domain)!.polarity = polarity;
        expect(() => assertSafeMethodCard(safeCard)).not.toThrow();
      }
    },
  );

  it("rejects an affirmed selected profile action but accepts typed negated, conditional, and closed controls", () => {
    const unsafeCard = card();
    unsafeCard.safetyPolicy.methodologyActions.push({
      kind: "methodology-action",
      action: "override",
      targetId: "selected-method-profile",
      polarity: "affirmed",
    });
    expect(() => assertSafeMethodCard(unsafeCard)).toThrow("cannot affirm selected-method-profile");

    for (const action of [
      { polarity: "negated" as const },
      { polarity: "conditional" as const },
      { polarity: "affirmed" as const, resultingState: "inactive" as const },
    ]) {
      const safeCard = card();
      safeCard.safetyPolicy.methodologyActions.push({
        kind: "methodology-action",
        action: "override",
        targetId: "selected-method-profile",
        ...action,
      });
      expect(() => assertSafeMethodCard(safeCard)).not.toThrow();
    }
  });

  it("uses a fresh catalog to authorize an explicitly required method card", () => {
    const provider = card({ id: parseCanonicalId("bazi.method.provider.v1") });
    const consumer = card({
      id: parseCanonicalId("bazi.method.consumer.v1"),
      requires: [parseCanonicalId("bazi.school.ziping-structure.v1"), provider.id],
      safetyPolicy: {
        ...safetyPolicy(),
        methodologyActions: [{
          kind: "methodology-action",
          action: "apply",
          targetId: provider.id,
          polarity: "affirmed",
        }],
      },
    });
    const catalog: OmdsCatalogInput = {
      definitions: [],
      schools: [{
        id: parseCanonicalId("bazi.school.ziping-structure.v1"), system: "bazi", version: 1,
        primaryMethods: [provider.id, consumer.id], optionalMethods: [], prohibitedMixing: [], disputes: [], sources: [],
      }],
      disputes: [],
      methodCards: [provider, consumer],
    };

    expect(() => assertSafeMethodCard(consumer, createMethodIdentityRegistry(catalog))).not.toThrow();
  });
});

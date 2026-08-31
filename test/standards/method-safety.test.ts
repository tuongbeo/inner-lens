import { describe, expect, it } from "vitest";

import {
  assertSafeMethodCard,
  createMethodIdentityRegistry,
} from "../../src/policies/method-safety.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";
import type { MethodCard, OmdsCatalogInput } from "../../src/standards/types.js";

function safetyPolicy() {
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

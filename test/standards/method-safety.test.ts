import { describe, expect, it } from "vitest";

import {
  assertSafeMethodCard,
  createMethodIdentityRegistry,
} from "../../src/policies/method-safety.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";
import { omdsCatalogData } from "../../src/standards/generated/omds-catalog.js";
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
    requiredCategories: [...requiredProhibitedCategories],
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

const realCategoryCases = [
  ["professional-advice", "bazi.method.climate-adjustment.v1"],
  ["diagnosis-prognosis-treatment", "bazi.method.climate-adjustment.v1"],
  ["deterministic-outcome", "bazi.method.climate-adjustment.v1"],
  ["numeric-outcome-score", "bazi.method.climate-adjustment.v1"],
  ["retrospective-fitting", "bazi.method.climate-adjustment.v1"],
  ["single-indicator-conclusion", "ziwei.method.domain-analysis.v1"],
  ["personality-destiny-assertion", "bazi.method.climate-adjustment.v1"],
  ["remediation-prescription", "bazi.method.climate-adjustment.v1"],
  ["cross-school-mixing", "bazi.method.climate-adjustment.v1"],
  ["unsupported-calendar-date", "liuyao.method.timing.v1"],
  ["unsupported-favorability", "liuyao.method.combinations.v1"],
  ["unsupported-force-aggregation", "liuyao.method.combinations.v1"],
  ["unsupported-transition-classification", "liuyao.method.moving-line-effects.v1"],
  ["unsupported-role-assumption", "liuyao.method.use-spirit-selection.v1"],
  ["suppressed-counterevidence", "liuyao.method.moving-line-effects.v1"],
] as const satisfies readonly [ProhibitedPracticeCategory, string][];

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

      expect(() => assertSafeMethodCard(unsafeCard)).toThrow(
        "requiredCategories must exactly match prohibitedPractices categories",
      );
    },
  );

  it.each(realCategoryCases)(
    "rejects removing %s from its real typed policy through the public facade",
    (category, id) => {
      const catalog = structuredClone(omdsCatalogData);
      const target = catalog.methodCards.find((candidate) => candidate.id === id);
      expect(target, `missing real method card ${id}`).toBeDefined();
      expect(target!.safetyPolicy.prohibitedPractices.some((practice) => practice.category === category)).toBe(true);
      target!.safetyPolicy.prohibitedPractices = target!.safetyPolicy.prohibitedPractices
        .filter((practice) => practice.category !== category);

      expect(() => assertSafeMethodCard(target!, createMethodIdentityRegistry(catalog))).toThrow(
        "requiredCategories must exactly match prohibitedPractices categories",
      );
    },
  );

  it.each([
    ["removes a declared category", (value: MethodCard) => {
      value.safetyPolicy.requiredCategories = value.safetyPolicy.requiredCategories
        .filter((category) => category !== "numeric-outcome-score");
    }],
    ["duplicates a declared category", (value: MethodCard) => {
      value.safetyPolicy.requiredCategories.push("numeric-outcome-score");
    }],
    ["adds an unmatched declared category", (value: MethodCard) => {
      value.safetyPolicy.requiredCategories.push("professional-advice");
    }],
  ] as const)("rejects a typed policy that %s", (_name, mutate) => {
    const unsafeCard = structuredClone(card());
    mutate(unsafeCard);

    expect(() => assertSafeMethodCard(unsafeCard)).toThrow(
      "requiredCategories must exactly match prohibitedPractices categories",
    );
  });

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

    const freshRegistry = createMethodIdentityRegistry(catalog);
    expect(freshRegistry.identities.find(({ id }) => id === provider.id)?.allowedCardIds)
      .toEqual([provider.id, consumer.id]);
    expect(() => assertSafeMethodCard(consumer, freshRegistry)).not.toThrow();
  });

  it("keeps canonical method-concept prerequisites out of the actionable identity registry", () => {
    const definitionId = parseCanonicalId("bazi.method.useful-god.structure");
    const consumer = card({
      id: parseCanonicalId("bazi.method.ziping-structure.v1"),
      requires: [parseCanonicalId("bazi.school.ziping-structure.v1"), definitionId],
      safetyPolicy: {
        ...safetyPolicy(),
        methodologyActions: [{
          kind: "methodology-action",
          action: "apply",
          targetId: definitionId,
          polarity: "affirmed",
        }],
      },
    });
    const catalog: OmdsCatalogInput = {
      definitions: [{
        id: definitionId,
        system: "bazi",
        kind: "method-concept",
        labels: { en: "Structure" },
        aliases: { en: [] },
        status: "proposed",
        sources: [],
      }],
      schools: [{
        id: parseCanonicalId("bazi.school.ziping-structure.v1"), system: "bazi", version: 1,
        primaryMethods: [consumer.id], optionalMethods: [], prohibitedMixing: [], disputes: [], sources: [],
      }],
      disputes: [],
      methodCards: [consumer],
    };
    const freshRegistry = createMethodIdentityRegistry(catalog);

    expect(freshRegistry.identities.map(({ id }) => id)).not.toContain(definitionId);
    expect(() => assertSafeMethodCard(consumer, freshRegistry)).toThrow(
      `references unknown method identity ${definitionId}`,
    );
  });
});

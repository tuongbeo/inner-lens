import { describe, expect, it } from "vitest";

import type { AttributionTopic } from "../../src/standards/types.js";
import { attributionRecordInScope, cardInScope } from "../../src/interpretation/runtime/attribution-scope.js";
import { COMMON_DOMAINS } from "../../src/interpretation/routing.js";

describe("attributionRecordInScope", () => {
  it("career records are always in scope", () => {
    for (const domain of [undefined, "career_authority", "relationship_partnership"] as const) {
      expect(attributionRecordInScope({ topic: "career" }, domain)).toBe(true);
    }
  });

  it("relationship records are in scope only for relationship_partnership", () => {
    expect(attributionRecordInScope({ topic: "relationship" }, "relationship_partnership")).toBe(true);
  });

  it("relationship records are out of scope when commonDomain is undefined or career_authority", () => {
    expect(attributionRecordInScope({ topic: "relationship" }, undefined)).toBe(false);
    expect(attributionRecordInScope({ topic: "relationship" }, "career_authority")).toBe(false);
  });

  it("an unknown topic is out of scope in every domain, including relationship_partnership", () => {
    const unknown = { topic: "health" as unknown as AttributionTopic };
    for (const domain of [undefined, "career_authority", "relationship_partnership"] as const) {
      expect(attributionRecordInScope(unknown, domain)).toBe(false);
    }
  });
});

describe("cardInScope", () => {
  const ALL = [...COMMON_DOMAINS, undefined];

  it("relationship cards are planned only for relationship_partnership", () => {
    for (const cardId of ["ziwei.method.relationship-attribution.v1", "bazi.method.relationship-attribution.v1"]) {
      for (const domain of ALL) expect(cardInScope(cardId, domain)).toBe(domain === "relationship_partnership");
    }
  });

  it("the wave 2a extension card is planned only for family_social and property_mobility", () => {
    for (const domain of ALL) {
      expect(cardInScope("ziwei.method.family-property-domain.v1", domain), String(domain))
        .toBe(domain === "family_social" || domain === "property_mobility");
    }
  });

  it("the wave 2c Bazi family card is planned only for family_social (whole-branch review I1)", () => {
    expect(ALL).toHaveLength(10); // nine common domains (wave 2b) plus undefined
    for (const domain of ALL) {
      expect(cardInScope("bazi.method.family-structure.v1", domain), String(domain)).toBe(domain === "family_social");
    }
  });

  it("every other card stays in scope in every domain, including the career cards", () => {
    for (const cardId of ["ziwei.method.domain-analysis.v1", "ziwei.method.career-attribution.v1", "bazi.method.career-attribution.v1"]) {
      for (const domain of ALL) expect(cardInScope(cardId, domain)).toBe(true);
    }
  });
});

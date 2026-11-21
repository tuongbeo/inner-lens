import { describe, expect, it } from "vitest";

import type { AttributionTopic } from "../../src/standards/types.js";
import { attributionRecordInScope } from "../../src/interpretation/runtime/attribution-scope.js";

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

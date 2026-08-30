// test/conversation-policy.test.ts
import { describe, expect, it } from "vitest";
import { INTERPRETATION_RULE } from "../src/policies/conversation-policy.js";

describe("INTERPRETATION_RULE", () => {
  it("directs Bazi/Ziwei/Liuyao coverage at the structured overview fields instead of restating the domain list", () => {
    expect(INTERPRETATION_RULE).toContain("overview.requiredDomains");
    expect(INTERPRETATION_RULE).toContain("overview.sections");
  });
});

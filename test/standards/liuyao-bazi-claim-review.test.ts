import { describe, expect, it } from "vitest";
import { loadClaimRuleReviews } from "../../src/standards/claim-rule-review.js";
import { loadMethodActivationRegistry } from "../../src/standards/method-activation.js";

const claimRuleReviews = loadClaimRuleReviews(process.cwd());
const sourceRegistry = loadMethodActivationRegistry(process.cwd());

describe("Liuyao and Bazi claim-rule reviews", () => {
  it.each([
    "liuyao.school.jingfang-zengshan.v1",
    "bazi.school.ziping-structure.v1",
    "bazi.school.strength-balancing.v1",
    "bazi.school.climate-adjustment.v1",
  ])("has approved domain claim rules for %s", (schoolProfileId) => {
    const records = claimRuleReviews.filter((record) => record.schoolProfileId === schoolProfileId);
    expect(records.length).toBeGreaterThan(0);
    for (const record of records) {
      expect(record.sourceRefs.length).toBeGreaterThan(0);
      const authority = record.sourceRefs
        .map(({ sourceId }) => sourceRegistry.sourceRecords.get(sourceId))
        .find((source) => source?.role === "method-authority");
      expect(authority?.reviewStatus).toBe("owner-attested");
      expect(
        (authority?.attestationIds ?? []).some(
          (attestationId) => sourceRegistry.attestations.get(attestationId)?.revision === authority?.revision,
        ),
      ).toBe(true);
      expect(
        record.reviews.some(({ role, decision }) => role === "normalization-safety-review" && decision === "approved"),
      ).toBe(true);
      expect(record.reviews.every(({ decision }) => decision === "approved")).toBe(true);
    }
  });
});

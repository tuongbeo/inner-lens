import { describe, expect, it } from "vitest";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";
import {
  assertClaimRuleReviews,
  loadClaimRuleReviews,
  type ClaimRuleReviewAttestation,
  type ClaimRuleReviewAuthoritySource,
  type ClaimRuleReviewRecord,
} from "../../src/standards/claim-rule-review.js";
import { loadMethodActivationRegistry } from "../../src/standards/method-activation.js";
import type { MethodCard, OmdsCatalogInput } from "../../src/standards/types.js";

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

describe("assertClaimRuleReviews", () => {
  const methodCardId = parseCanonicalId("liuyao.method.question-contract.v1");
  const schoolProfileId = parseCanonicalId("liuyao.school.jingfang-zengshan.v1");
  const claimRuleId = parseCanonicalId("liuyao.claim.question-contract-scope.v1");
  const revision = "1a5a78b513c0e7b46dfb29f74043bcf978c32a3e";
  const attestationId = "private-owner-attestation.fixture.2026-09-03";

  const catalog = {
    definitions: [],
    schools: [],
    disputes: [],
    methodCards: [{ id: methodCardId, system: "liuyao", schoolProfileId } as MethodCard],
  } satisfies OmdsCatalogInput;

  function reviewRecord(overrides: Partial<ClaimRuleReviewRecord> = {}): ClaimRuleReviewRecord {
    return {
      claimRuleId,
      methodCardId,
      schoolProfileId,
      domain: "question-contract",
      allowedObservation: "fixture",
      requiredEvidenceGroups: ["fixture evidence"],
      counterChecks: ["fixture counter-check"],
      prohibitedConclusions: ["fixture prohibited conclusion"],
      sourceRefs: [{ sourceId: "fixture-method-authority", locator: "fixture#1", revision, note: "fixture" }],
      reviews: [{
        role: "normalization-safety-review",
        reviewer: "inner-lens-independent-reviewer",
        revision: "fixture-review",
        decision: "approved",
      }],
      ...overrides,
    };
  }

  const registeredRevisions = new Map([["fixture-method-authority", revision]]);

  function sources(
    overrides: Partial<ClaimRuleReviewAuthoritySource> = {},
  ): ReadonlyMap<string, ClaimRuleReviewAuthoritySource> {
    return new Map([[
      "fixture-method-authority",
      {
        role: "method-authority",
        revision,
        reviewStatus: "owner-attested",
        attestationIds: [attestationId],
        ...overrides,
      },
    ]]);
  }

  function attestations(
    overrides: Partial<ClaimRuleReviewAttestation> = {},
  ): ReadonlyMap<string, ClaimRuleReviewAttestation> {
    return new Map([[attestationId, { revision, ...overrides }]]);
  }

  it("accepts a review backed by an owner-attested method-authority source with a matching attestation", () => {
    expect(() =>
      assertClaimRuleReviews([reviewRecord()], catalog, registeredRevisions, sources(), attestations()),
    ).not.toThrow();
  });

  it("rejects a review whose cited source is not a method-authority source", () => {
    expect(() =>
      assertClaimRuleReviews(
        [reviewRecord()],
        catalog,
        registeredRevisions,
        sources({ role: "methodology-reference" }),
        attestations(),
      ),
    ).toThrow(/requires a method-authority source/);
  });

  it("rejects a review whose method-authority source is not owner-attested", () => {
    expect(() =>
      assertClaimRuleReviews(
        [reviewRecord()],
        catalog,
        registeredRevisions,
        sources({ reviewStatus: "cross-validated" }),
        attestations(),
      ),
    ).toThrow(/must be owner-attested/);
  });

  it("rejects a review whose attestation revision does not match the source revision", () => {
    expect(() =>
      assertClaimRuleReviews(
        [reviewRecord()],
        catalog,
        registeredRevisions,
        sources(),
        attestations({ revision: "9999999999999999999999999999999999999999" }),
      ),
    ).toThrow(/no attested authority revision/);
  });

  it("rejects a review whose method-authority source has no attestation IDs at all", () => {
    expect(() =>
      assertClaimRuleReviews(
        [reviewRecord()],
        catalog,
        registeredRevisions,
        sources({ attestationIds: undefined }),
        attestations(),
      ),
    ).toThrow(/no attested authority revision/);
  });
});

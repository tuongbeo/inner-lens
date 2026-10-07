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
import { omdsCatalogData } from "../../src/standards/generated/omds-catalog.js";
import type { MethodCard, OmdsCatalogInput } from "../../src/standards/types.js";

const claimRuleReviews = loadClaimRuleReviews(process.cwd());
const sourceRegistry = loadMethodActivationRegistry(process.cwd());
const attributionCatalogCardIds = new Set<string>(
  omdsCatalogData.methodCards.filter(({ attributionCatalog }) => attributionCatalog === true).map(({ id }) => id),
);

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
      // D3: an attribution-catalog card's claim rule is backed by pinned classical texts instead of
      // an owner-attested method authority; that path is covered by the career-attribution case below.
      if (attributionCatalogCardIds.has(record.methodCardId)) continue;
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

describe("bazi.claim.career-attribution.v1 review record (Task 10A)", () => {
  it("is approved, keyed to the career card, and backed only by the pinned Bazi classics, in exactly two lineage groups", () => {
    const record = claimRuleReviews.find(({ claimRuleId }) => claimRuleId === "bazi.claim.career-attribution.v1")!;
    expect(record).toBeDefined();
    expect(record.methodCardId).toBe("bazi.method.career-attribution.v1");
    expect(record.schoolProfileId).toBe("bazi.school.ziping-structure.v1");
    expect(record.domain).toBe("career-attribution");
    expect(record.reviews).toEqual([{
      role: "normalization-safety-review",
      reviewer: "ai-automated-review-no-human-expert",
      revision: "task-career-claim-rule-review.2026-10-07",
      decision: "approved",
    }]);
    expect([...new Set(record.sourceRefs.map(({ sourceId }) => sourceId))].sort())
      .toEqual(["classic.ditiansui", "classic.sanming-tonghui", "classic.yuanhai-ziping"]);
    for (const ref of record.sourceRefs) {
      const source = sourceRegistry.sourceRecords.get(ref.sourceId)!;
      expect(source.role).toBe("classical-text");
      expect(ref.revision).toBe(source.revision);
    }
    const lineages = new Set(record.sourceRefs.map(({ sourceId }) => sourceRegistry.sourceRecords.get(sourceId)!.lineageGroup));
    expect(lineages.size).toBe(2);
    // The unverified-lineage text is never cited as backing.
    expect(record.sourceRefs.some(({ sourceId }) => sourceId === "classic.qiongtong-baojian")).toBe(false);
    expect(record.prohibitedConclusions.join(" ")).toMatch(/trường phái/);
  });
});

describe("assertClaimRuleReviews with classical-text sources (D3)", () => {
  const methodCardId = parseCanonicalId("bazi.method.career-attribution.v1");
  const schoolProfileId = parseCanonicalId("bazi.school.ziping-structure.v1");
  const claimRuleId = parseCanonicalId("bazi.claim.career-attribution.v1");
  const classicRevision = "844410";
  const otherRevision = "1a5a78b513c0e7b46dfb29f74043bcf978c32a3e";

  const catalogFor = (attributionCatalog?: boolean) => ({
    definitions: [],
    schools: [],
    disputes: [],
    methodCards: [{
      id: methodCardId,
      system: "bazi",
      schoolProfileId,
      ...(attributionCatalog === undefined ? {} : { attributionCatalog }),
    } as MethodCard],
  } satisfies OmdsCatalogInput);

  const review = (sourceIds: string[]): ClaimRuleReviewRecord => ({
    claimRuleId,
    methodCardId,
    schoolProfileId,
    domain: "career-attribution",
    allowedObservation: "fixture",
    requiredEvidenceGroups: ["fixture evidence"],
    counterChecks: ["fixture counter-check"],
    prohibitedConclusions: ["fixture prohibited conclusion"],
    sourceRefs: sourceIds.map((sourceId) => ({
      sourceId,
      locator: "fixture#1",
      revision: sourceId.startsWith("classic") ? classicRevision : otherRevision,
      note: "fixture",
    })),
    reviews: [{ role: "normalization-safety-review", reviewer: "ai-automated-review-no-human-expert", revision: "fixture", decision: "approved" }],
  });

  const classic: ClaimRuleReviewAuthoritySource = {
    role: "classical-text",
    revision: classicRevision,
    reviewStatus: "source-checked",
    systems: ["bazi"],
    schoolProfileIds: [],
    lineageGroup: "ditiansui",
  };
  const sources = new Map<string, ClaimRuleReviewAuthoritySource>([
    ["classic-fixture", classic],
    ["classic-ziwei", { ...classic, systems: ["ziwei"] }],
    ["classic-other-school", { ...classic, schoolProfileIds: ["bazi.school.strength-balancing.v1"] }],
    ["classic-proposed", { ...classic, reviewStatus: "proposed" }],
    ["classic-unverified", { ...classic, lineageGroup: "unverified" }],
    ["classic-no-lineage", { role: "classical-text", revision: classicRevision, reviewStatus: "source-checked", systems: ["bazi"], schoolProfileIds: [] }],
    ["dissent-fixture", { role: "dissent", revision: otherRevision, reviewStatus: "source-checked" }],
    ["calc-library-fixture", { role: "calculation-library", revision: otherRevision, reviewStatus: "cross-validated" }],
  ]);
  const revisions = new Map([...sources].map(([sourceId, { revision }]) => [sourceId, revision]));
  const check = (attributionCatalog: boolean | undefined, sourceIds: string[]) => () =>
    assertClaimRuleReviews([review(sourceIds)], catalogFor(attributionCatalog), revisions, sources, new Map());

  it("(a) rejects a classical-text source cited for a card without attributionCatalog", () => {
    expect(check(undefined, ["classic-fixture"])).toThrow(/classical-text source classic-fixture, .*attributionCatalog/);
    expect(check(false, ["classic-fixture"])).toThrow(/attributionCatalog/);
  });

  it("(b) accepts it for a flagged card without any owner attestation", () => {
    expect(check(true, ["classic-fixture"])).not.toThrow();
  });

  it("(c) rejects a flagged card's review that cites a source that is neither method-authority nor classical-text", () => {
    for (const sourceId of ["dissent-fixture", "calc-library-fixture"]) {
      expect(check(true, [sourceId]), sourceId).toThrow(/requires a method-authority or classical-text source/);
      expect(check(true, ["classic-fixture", sourceId]), sourceId)
        .toThrow(new RegExp(`${sourceId} .*must be method-authority or classical-text`));
    }
  });

  it("(d) rejects a classical-text source for a different system or school, or one not source-checked", () => {
    expect(check(true, ["classic-ziwei"])).toThrow(/classic-ziwei .*wrong system scope/);
    expect(check(true, ["classic-other-school"])).toThrow(/classic-other-school .*wrong school scope/);
    expect(check(true, ["classic-proposed"])).toThrow(/classic-proposed .*source-checked/);
  });

  // Ruling R7, defense in depth: an unverified (or missing) lineage never backs a flagged card's review.
  it("(e) rejects a classical-text source with an unverified or missing lineageGroup", () => {
    for (const sourceId of ["classic-unverified", "classic-no-lineage"]) {
      expect(check(true, [sourceId]), sourceId).toThrow(new RegExp(`${sourceId} .*unverified lineage`));
      expect(check(true, ["classic-fixture", sourceId]), sourceId).toThrow(new RegExp(`${sourceId} .*unverified lineage`));
    }
  });

  it("leaves the unflagged method-authority requirement unchanged", () => {
    expect(check(undefined, ["dissent-fixture"])).toThrow(/requires a method-authority source$/);
  });
});

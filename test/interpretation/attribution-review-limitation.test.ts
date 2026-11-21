import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import type { CommonDomain } from "../../src/interpretation/domain-taxonomy.js";
import type { AttributionMatch, MethodPlanEntry, TemporalAvailability } from "../../src/interpretation/runtime/contracts.js";
import {
  ATTRIBUTION_REVIEW_LIMITATION,
  buildReportScaffold,
  shouldAddAttributionReviewLimitation,
  type ReportScaffoldContextHeader,
} from "../../src/interpretation/runtime/report-scaffold.js";
import type { CanonicalId } from "../../src/standards/canonical-id.js";

/**
 * Final review I4: spec §4.3 fixes the Vietnamese wording of the mandatory AI-review line. The `vi`
 * text must be that sentence exactly (sentence-cased, with a closing full stop); `en` is the honest
 * English equivalent, and both name the AI-only review and the missing human expert.
 */
describe("ATTRIBUTION_REVIEW_LIMITATION", () => {
  it("uses the spec §4.3 Vietnamese sentence verbatim for vi", () => {
    const spec = readFileSync("docs/superpowers/specs/2026-10-06-career-attribution-design.md", "utf8");
    const line = spec.split("\n").find((candidate) => candidate.includes("luôn chứa dòng bắt buộc:"))!;
    const fragment = line.split("dòng bắt buộc: ")[1]!.trim();
    expect(fragment).toBe("mapping trích từ văn bản cổ, đối chiếu và review bằng AI, chưa có chuyên gia con người thẩm định.");
    expect(ATTRIBUTION_REVIEW_LIMITATION.vi).toBe(`M${fragment.slice(1)}`);
  });

  it("has exactly one entry per report language and an English sentence that states the same ceiling", () => {
    expect(Object.keys(ATTRIBUTION_REVIEW_LIMITATION).sort()).toEqual(["en", "vi"]);
    expect(ATTRIBUTION_REVIEW_LIMITATION.en).toMatch(/classical texts/);
    expect(ATTRIBUTION_REVIEW_LIMITATION.en).toMatch(/reviewed by AI only/);
    expect(ATTRIBUTION_REVIEW_LIMITATION.en).toMatch(/no human expert/);
  });
});

const CAREER = "bazi.method.career-attribution.v1";
const RELATIONSHIP = "bazi.method.relationship-attribution.v1";
const CONCORDANCES = ["agree", "single-source", "partial", "conflict"] as const;

function match(concordance: AttributionMatch["concordance"], methodCardId = RELATIONSHIP): AttributionMatch {
  return {
    attributionId: "bazi.attribution.fixture.v1" as CanonicalId,
    methodCardId: methodCardId as CanonicalId,
    claimRuleId: "bazi.claim.fixture.v1" as CanonicalId,
    concordance,
    temporalLayer: "natal",
    evidenceIds: [],
    sourceIds: [],
    sources: [],
    attributionText: "fixture",
    counterChecks: [],
  };
}

/**
 * Decisions D8/D12: a relationship reading carries the AI-review line only when an attribution is
 * actually matched; every other domain keeps the line whenever an "always" card (the career cards)
 * is active, or when a match exists.
 */
describe("shouldAddAttributionReviewLimitation", () => {
  const none = new Set<string>();
  const whenMatched = new Set([RELATIONSHIP]);
  const cases: Array<{
    name: string;
    commonDomain: CommonDomain | undefined;
    active: string[];
    matches: AttributionMatch[];
    expected: boolean;
  }> = [
    { name: "R4: relationship, only the career card active, no match", commonDomain: "relationship_partnership", active: [CAREER], matches: [], expected: false },
    { name: "relationship, both cards active, no match", commonDomain: "relationship_partnership", active: [CAREER, RELATIONSHIP], matches: [], expected: false },
    ...CONCORDANCES.map((concordance) => ({
      name: `relationship, one ${concordance} match`,
      commonDomain: "relationship_partnership" as const,
      active: [CAREER, RELATIONSHIP],
      matches: [match(concordance)],
      expected: true,
    })),
    { name: "relationship, a career match counts too", commonDomain: "relationship_partnership", active: [CAREER], matches: [match("agree", CAREER)], expected: true },
    { name: "R2: career_authority with the career card active", commonDomain: "career_authority", active: [CAREER], matches: [], expected: true },
    { name: "R2: undefined domain with the career card active", commonDomain: undefined, active: [CAREER], matches: [], expected: true },
    { name: "undefined domain, only a when-matched card active, no match", commonDomain: undefined, active: [RELATIONSHIP], matches: [], expected: false },
    { name: "undefined domain, only a when-matched card active, one match", commonDomain: undefined, active: [RELATIONSHIP], matches: [match("partial")], expected: true },
    { name: "no active flagged card and no match", commonDomain: "career_authority", active: [], matches: [], expected: false },
    { name: "no active flagged card and no match (undefined domain)", commonDomain: undefined, active: [], matches: [], expected: false },
  ];

  for (const testCase of cases) {
    it(testCase.name, () => {
      expect(shouldAddAttributionReviewLimitation({
        commonDomain: testCase.commonDomain,
        activeFlaggedCardIds: new Set(testCase.active),
        whenMatchedCardIds: whenMatched,
        matches: testCase.matches,
      })).toBe(testCase.expected);
    });
  }

  it("treats every flagged card as always-mode when whenMatchedCardIds is empty", () => {
    expect(shouldAddAttributionReviewLimitation({
      commonDomain: "family_social", activeFlaggedCardIds: new Set([RELATIONSHIP]), whenMatchedCardIds: none, matches: [],
    })).toBe(true);
  });
});

describe("buildReportScaffold review-limitation modes", () => {
  const temporalAvailability = Object.fromEntries(
    (["natal", "long-cycle", "annual", "monthly", "daily", "casting-moment"] as const)
      .map((layer) => [layer, { available: true, reason: null }]),
  ) as TemporalAvailability;

  function header(language: "vi" | "en", commonDomain?: CommonDomain): ReportScaffoldContextHeader {
    return {
      calculationDigest: "a".repeat(64),
      calculationSchemaVersion: "fixture",
      system: "bazi",
      schoolProfileId: "bazi.school.ziping-structure.v1" as CanonicalId,
      inputConfidence: "D",
      readingContract: {
        requestType: "natal",
        domains: ["relationship"],
        targetPeriod: null,
        language,
        schoolProfileId: "bazi.school.ziping-structure.v1" as CanonicalId,
        ...(commonDomain === undefined ? {} : { commonDomain }),
      },
      temporalAvailability,
    };
  }

  function entry(methodCardId: string, status: MethodPlanEntry["status"] = "active"): MethodPlanEntry {
    return { methodCardId: methodCardId as CanonicalId, order: 1, classification: "primary", temporalLayer: "natal", status, prerequisites: [], obligations: [] };
  }

  const plan = [entry(CAREER), entry(RELATIONSHIP)];
  const flagged = new Set([CAREER, RELATIONSHIP]);
  const whenMatchedCardIds = new Set([RELATIONSHIP]);

  for (const language of ["vi", "en"] as const) {
    const line = ATTRIBUTION_REVIEW_LIMITATION[language];

    it(`keeps the three-argument behavior (${language})`, () => {
      expect(buildReportScaffold(header(language, "relationship_partnership"), [entry(CAREER)]).limitations).toContain(line);
      expect(buildReportScaffold(header(language, "relationship_partnership"), plan, flagged).limitations).toContain(line);
      expect(buildReportScaffold(header(language), [entry(CAREER, "disputed")]).limitations).not.toContain(line);
    });

    it(`omits the line for a relationship reading without a match (${language})`, () => {
      const scaffold = buildReportScaffold(header(language, "relationship_partnership"), plan, flagged, { matches: [], whenMatchedCardIds });
      expect(scaffold.limitations).not.toContain(line);
    });

    it(`R4: omits the line for a relationship reading with only the career card and no match (${language})`, () => {
      const scaffold = buildReportScaffold(header(language, "relationship_partnership"), [entry(CAREER)], undefined, { matches: [] });
      expect(scaffold.limitations).not.toContain(line);
    });

    it(`adds the line once for a relationship reading with a match (${language})`, () => {
      const scaffold = buildReportScaffold(header(language, "relationship_partnership"), plan, flagged, { matches: [match("conflict")], whenMatchedCardIds });
      expect(scaffold.limitations.filter((candidate) => candidate === line)).toHaveLength(1);
    });

    it(`ignores a match whose card is not flagged attributionCatalog (${language})`, () => {
      const unflagged = "bazi.method.strength-balancing.v1";
      for (const commonDomain of ["relationship_partnership", undefined] as const) {
        const scaffold = buildReportScaffold(header(language, commonDomain), [entry(unflagged)], undefined, { matches: [match("agree", unflagged)] });
        expect(scaffold.limitations).not.toContain(line);
      }
    });

    it(`R2: keeps the line for career_authority and undefined domains with the career card active (${language})`, () => {
      for (const commonDomain of ["career_authority", undefined] as const) {
        const scaffold = buildReportScaffold(header(language, commonDomain), [entry(CAREER)], undefined, { matches: [] });
        expect(scaffold.limitations).toContain(line);
      }
    });
  }
});

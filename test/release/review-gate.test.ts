import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import {
  DRAFT_COMMIT_SHA_PLACEHOLDER,
  loadReleaseReviews,
  parseReleaseReviewDocument,
  releaseReviews,
} from "../../src/release/release-reviews.js";

const VALID_FRONTMATTER = {
  reviewType: "methodology" as const,
  commitSha: "abc123",
  decision: "approved" as const,
  reviewer: "someone",
  date: "2026-09-04",
  scope: "the release",
};

function frontmatterBlock(fields: Record<string, unknown>): string {
  const lines = Object.entries(fields).map(([key, value]) => {
    if (value === null || value === undefined) {
      return `${key}: null`;
    }
    return `${key}: ${JSON.stringify(value)}`;
  });
  return `---\n${lines.join("\n")}\n---\n\n# body\n`;
}

/**
 * Builds a scratch `<tmp>/docs/reviews/` directory with the given raw
 * document sources, so `loadReleaseReviews(rootDir)` can be exercised
 * against controlled (including malformed) fixtures without touching the
 * real docs/reviews/ files this repo ships.
 */
function withFixtureReviewDocs(docs: Record<string, string>): string {
  const rootDir = mkdtempSync(join(tmpdir(), "review-gate-test-"));
  const reviewsDir = join(rootDir, "docs", "reviews");
  mkdirSync(reviewsDir, { recursive: true });
  for (const [filename, source] of Object.entries(docs)) {
    writeFileSync(join(reviewsDir, filename), source, "utf8");
  }
  return rootDir;
}

const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

describe("release review gate", () => {
  // Brief's exact Step 1 test. This is the release gate itself: while the
  // two docs/reviews/full-release-*.md documents are drafts (decision:
  // "draft", not "approved"), this test is EXPECTED to fail — that is the
  // correct RED state per Step 2, because independent review approval is
  // genuinely absent. It will go green only once a real, independent
  // reviewer completes each review and flips decision: draft -> approved
  // in that document's own frontmatter, pinned to a shared, real commitSha.
  it("requires methodology and security approval for the same release candidate", () => {
    expect(releaseReviews.map(({ reviewType }) => reviewType).sort()).toEqual(["methodology", "security"]);
    expect(new Set(releaseReviews.map(({ commitSha }) => commitSha)).size).toBe(1);
    expect(releaseReviews.every(({ decision }) => decision === "approved")).toBe(true);
  });

  it("loads exactly one methodology record and one security record from docs/reviews/", () => {
    expect(releaseReviews).toHaveLength(2);
    const byType = Object.fromEntries(releaseReviews.map((review) => [review.reviewType, review]));
    expect(byType.methodology).toBeDefined();
    expect(byType.security).toBeDefined();
  });

  it("never lets a review record be a half-filled mixture of the draft and approved states", () => {
    for (const review of releaseReviews) {
      if (review.decision === "draft") {
        expect(review.commitSha).toBe(DRAFT_COMMIT_SHA_PLACEHOLDER);
        expect(review.reviewer).toBeNull();
        expect(review.date).toBeNull();
      } else {
        expect(review.decision).toBe("approved");
        expect(review.commitSha).toMatch(/^[0-9a-f]{40}$/);
        expect(typeof review.reviewer).toBe("string");
        expect((review.reviewer as string).length).toBeGreaterThan(0);
        expect(typeof review.date).toBe("string");
        expect((review.date as string).length).toBeGreaterThan(0);
      }
    }
  });

  it("carries a non-empty scope on every record", () => {
    for (const review of releaseReviews) {
      expect(typeof review.scope).toBe("string");
      expect(review.scope.length).toBeGreaterThan(0);
    }
  });
});

describe("parseReleaseReviewDocument", () => {
  it("parses a well-formed frontmatter block", () => {
    const record = parseReleaseReviewDocument("fixture.md", frontmatterBlock(VALID_FRONTMATTER));
    expect(record).toEqual(VALID_FRONTMATTER);
  });

  it("accepts null reviewer/date on a draft record", () => {
    const record = parseReleaseReviewDocument(
      "fixture.md",
      frontmatterBlock({ ...VALID_FRONTMATTER, decision: "draft", reviewer: null, date: null }),
    );
    expect(record.decision).toBe("draft");
    expect(record.reviewer).toBeNull();
    expect(record.date).toBeNull();
  });

  it("fails closed when the frontmatter delimiter is missing entirely", () => {
    expect(() => parseReleaseReviewDocument("fixture.md", "# just a heading, no frontmatter\n")).toThrow(
      /missing YAML frontmatter/,
    );
  });

  it("fails closed on unparsable YAML inside the frontmatter block", () => {
    const malformed = "---\nreviewType: [unclosed\n---\n\nbody\n";
    expect(() => parseReleaseReviewDocument("fixture.md", malformed)).toThrow();
  });

  it("fails closed when frontmatter parses to a non-mapping (e.g. a bare scalar)", () => {
    const malformed = "---\njust a string\n---\n\nbody\n";
    expect(() => parseReleaseReviewDocument("fixture.md", malformed)).toThrow(/must parse to a YAML mapping/);
  });

  it("fails closed on an invalid reviewType value", () => {
    const source = frontmatterBlock({ ...VALID_FRONTMATTER, reviewType: "vibes" });
    expect(() => parseReleaseReviewDocument("fixture.md", source)).toThrow(/invalid "reviewType" value/);
  });

  it("fails closed on a decision value other than draft/approved", () => {
    const source = frontmatterBlock({ ...VALID_FRONTMATTER, decision: "approved-ish" });
    expect(() => parseReleaseReviewDocument("fixture.md", source)).toThrow(/invalid "decision" value/);
  });

  it("fails closed when a required field is missing", () => {
    const fields: Record<string, unknown> = { ...VALID_FRONTMATTER };
    delete fields.commitSha;
    expect(() => parseReleaseReviewDocument("fixture.md", frontmatterBlock(fields))).toThrow(/"commitSha"/);
  });

  it("fails closed when a required string field is empty", () => {
    const source = frontmatterBlock({ ...VALID_FRONTMATTER, scope: "" });
    expect(() => parseReleaseReviewDocument("fixture.md", source)).toThrow(/"scope"/);
  });
});

describe("loadReleaseReviews (rootDir-scoped, fixture-driven)", () => {
  it("loads two approved records pinned to the same commitSha as passing the gate shape", () => {
    const rootDir = withFixtureReviewDocs({
      "full-release-methodology-review.md": frontmatterBlock({
        ...VALID_FRONTMATTER,
        reviewType: "methodology",
        commitSha: "deadbeef",
      }),
      "full-release-security-review.md": frontmatterBlock({
        ...VALID_FRONTMATTER,
        reviewType: "security",
        commitSha: "deadbeef",
      }),
    });
    tempDirs.push(rootDir);

    const reviews = loadReleaseReviews(rootDir);
    expect(reviews.map(({ reviewType }) => reviewType).sort()).toEqual(["methodology", "security"]);
    expect(new Set(reviews.map(({ commitSha }) => commitSha)).size).toBe(1);
    expect(reviews.every(({ decision }) => decision === "approved")).toBe(true);
  });

  it("a decision other than approved on either record fails the gate condition", () => {
    const rootDir = withFixtureReviewDocs({
      "full-release-methodology-review.md": frontmatterBlock({
        ...VALID_FRONTMATTER,
        reviewType: "methodology",
        commitSha: "deadbeef",
        decision: "approved",
      }),
      "full-release-security-review.md": frontmatterBlock({
        ...VALID_FRONTMATTER,
        reviewType: "security",
        commitSha: "deadbeef",
        decision: "draft",
      }),
    });
    tempDirs.push(rootDir);

    const reviews = loadReleaseReviews(rootDir);
    expect(reviews.every(({ decision }) => decision === "approved")).toBe(false);
  });

  it("mismatched commitSha across the two records fails the shared-candidate condition", () => {
    const rootDir = withFixtureReviewDocs({
      "full-release-methodology-review.md": frontmatterBlock({
        ...VALID_FRONTMATTER,
        reviewType: "methodology",
        commitSha: "aaaaaaa",
        decision: "approved",
      }),
      "full-release-security-review.md": frontmatterBlock({
        ...VALID_FRONTMATTER,
        reviewType: "security",
        commitSha: "bbbbbbb",
        decision: "approved",
      }),
    });
    tempDirs.push(rootDir);

    const reviews = loadReleaseReviews(rootDir);
    expect(new Set(reviews.map(({ commitSha }) => commitSha)).size).toBe(2);
  });

  it("propagates a malformed document's parse failure rather than silently skipping it", () => {
    const rootDir = withFixtureReviewDocs({
      "full-release-methodology-review.md": "no frontmatter at all\n",
      "full-release-security-review.md": frontmatterBlock({ ...VALID_FRONTMATTER, reviewType: "security" }),
    });
    tempDirs.push(rootDir);

    expect(() => loadReleaseReviews(rootDir)).toThrow(/missing YAML frontmatter/);
  });

  it("throws when a review document is missing from disk entirely", () => {
    const rootDir = withFixtureReviewDocs({
      "full-release-methodology-review.md": frontmatterBlock({ ...VALID_FRONTMATTER, reviewType: "methodology" }),
      // security review intentionally absent
    });
    tempDirs.push(rootDir);

    expect(() => loadReleaseReviews(rootDir)).toThrow();
  });
});

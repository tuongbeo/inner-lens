import { readFileSync } from "node:fs";
import { join } from "node:path";

import { parse as parseYaml } from "yaml";

/**
 * Release-review record schema (release-level, NOT the claim-rule review
 * schema under standards/reviews/*.yaml — a genuinely separate concept).
 *
 * Each `docs/reviews/full-release-*.md` file carries exactly one of these
 * records as YAML frontmatter at the top of the file, delimited by a pair
 * of `---` lines. The body below the frontmatter is the human-readable
 * review write-up; only the frontmatter is machine-checked.
 *
 * Fields:
 * - reviewType: which independent audit this record is ("methodology" or
 *   "security"). Plan 5 Task 6 requires exactly one of each.
 * - commitSha: the git commit SHA this review is scoped to. All release
 *   reviews for one release must share the same commitSha — a review of
 *   one commit does not certify a different, later commit. Draft records
 *   (before a reviewer has actually audited the diff) MUST NOT carry a
 *   real approved commit SHA — see the placeholder convention below.
 * - decision: "draft" while the review is unwritten or in progress,
 *   "approved" only once an independent reviewer (who did not implement
 *   the reviewed work) has completed the audit and found no blocking
 *   issues. Never set by the same agent that did the implementation work.
 * - reviewer: identity/handle of the reviewer, or null while still draft.
 * - date: ISO 8601 date the review was completed, or null while still draft.
 * - scope: one-line description of what diff/commit range this review covers.
 */

export type ReleaseReviewType = "methodology" | "security";
export type ReleaseReviewDecision = "draft" | "approved";

export interface ReleaseReviewRecord {
  reviewType: ReleaseReviewType;
  commitSha: string;
  decision: ReleaseReviewDecision;
  reviewer: string | null;
  date: string | null;
  scope: string;
}

/**
 * Placeholder commitSha carried by draft review records. Deliberately not a
 * real, resolvable commit SHA (it fails `/^[0-9a-f]{40}$/`) so it can never
 * be mistaken for — or accidentally satisfy checks meant for — an actual
 * pinned approval. Every review doc must move off this value together, to
 * the same real commit SHA, only once every review on it is approved
 * (Task 6 brief Step 5: "Do not write a prospective SHA or self-approval").
 */
export const DRAFT_COMMIT_SHA_PLACEHOLDER = "PENDING-INDEPENDENT-REVIEW";

const REVIEW_DOC_FILENAMES = [
  "full-release-methodology-review.md",
  "full-release-security-review.md",
] as const;

const VALID_REVIEW_TYPES: readonly ReleaseReviewType[] = ["methodology", "security"];
const VALID_DECISIONS: readonly ReleaseReviewDecision[] = ["draft", "approved"];

const FRONTMATTER_PATTERN = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/;

function extractFrontmatterSource(source: string, filename: string): string {
  const match = FRONTMATTER_PATTERN.exec(source);
  if (!match) {
    throw new Error(
      `release review "${filename}" is missing YAML frontmatter delimited by a leading and trailing "---" line`,
    );
  }
  return match[1];
}

function parseFrontmatter(source: string, filename: string): Record<string, unknown> {
  let parsed: unknown;
  try {
    parsed = parseYaml(source);
  } catch (cause) {
    throw new Error(`release review "${filename}" has malformed YAML frontmatter: ${String(cause)}`);
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`release review "${filename}" frontmatter must parse to a YAML mapping, got ${JSON.stringify(parsed)}`);
  }
  return parsed as Record<string, unknown>;
}

function requireNonEmptyString(value: unknown, field: string, filename: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`release review "${filename}" frontmatter field "${field}" must be a non-empty string, got ${JSON.stringify(value)}`);
  }
  return value;
}

function requireNullableString(value: unknown, field: string, filename: string): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`release review "${filename}" frontmatter field "${field}" must be a non-empty string or null, got ${JSON.stringify(value)}`);
  }
  return value;
}

function requireOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
  field: string,
  filename: string,
): T {
  const asString = requireNonEmptyString(value, field, filename);
  if (!(allowed as readonly string[]).includes(asString)) {
    throw new Error(
      `release review "${filename}" has invalid "${field}" value "${asString}" (must be one of: ${allowed.join(", ")})`,
    );
  }
  return asString as T;
}

/**
 * Parses one release-review Markdown document's frontmatter. Fails closed:
 * any missing delimiter, unparsable YAML, wrong shape, missing field, or
 * out-of-enum value throws rather than silently defaulting — an
 * unreadable or malformed review record must never be treated as an
 * absent (and therefore harmlessly un-approving) one, nor as a
 * accidentally-valid one.
 */
export function parseReleaseReviewDocument(filename: string, source: string): ReleaseReviewRecord {
  const frontmatterSource = extractFrontmatterSource(source, filename);
  const frontmatter = parseFrontmatter(frontmatterSource, filename);

  return {
    reviewType: requireOneOf(frontmatter.reviewType, VALID_REVIEW_TYPES, "reviewType", filename),
    commitSha: requireNonEmptyString(frontmatter.commitSha, "commitSha", filename),
    decision: requireOneOf(frontmatter.decision, VALID_DECISIONS, "decision", filename),
    reviewer: requireNullableString(frontmatter.reviewer, "reviewer", filename),
    date: requireNullableString(frontmatter.date, "date", filename),
    scope: requireNonEmptyString(frontmatter.scope, "scope", filename),
  };
}

/**
 * Loads both full-release review records from docs/reviews/. `rootDir`
 * defaults to the process working directory, matching the convention used
 * by `loadReleaseBundle` (src/release/release-bundle.ts) and
 * `loadMethodActivationRegistry` (src/standards/method-activation.ts)
 * elsewhere in this repo.
 */
export function loadReleaseReviews(rootDir: string = process.cwd()): ReleaseReviewRecord[] {
  return REVIEW_DOC_FILENAMES.map((filename) => {
    const path = join(rootDir, "docs", "reviews", filename);
    const source = readFileSync(path, "utf8");
    return parseReleaseReviewDocument(filename, source);
  });
}

export const releaseReviews: ReleaseReviewRecord[] = loadReleaseReviews();

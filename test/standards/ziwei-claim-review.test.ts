import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadClaimRuleReviews, type ClaimRuleReviewRecord } from "../../src/standards/claim-rule-review.js";
import { loadMethodActivationRegistry } from "../../src/standards/method-activation.js";
import { omdsCatalogData } from "../../src/standards/generated/omds-catalog.js";

const ZIWEI_SCHOOL_ID = "ziwei.school.zhongzhou.v1";
const NORMALIZATION_TABLE_PATH = join(
  "standards",
  "references",
  "ziwei",
  "linden-normalization.md",
);
const QUARANTINED_DECISIONS = new Set(["exclude-safety", "separate-school"]);
const SAFE_DECISIONS = new Set(["adopt-mechanical", "adapt-procedure"]);

const claimRuleReviews = loadClaimRuleReviews(process.cwd());
const sourceRegistry = loadMethodActivationRegistry(process.cwd());
const attributionCatalogCardIds = new Set<string>(
  omdsCatalogData.methodCards.filter(({ attributionCatalog }) => attributionCatalog === true).map(({ id }) => id),
);

interface NormalizationRow {
  file: string;
  start: number;
  end: number;
  decision: string;
}

/**
 * Parses every `| \`file#Lx-Ly\` | decision | target | reason |` row out of
 * `standards/references/ziwei/linden-normalization.md`. This table is the
 * actual per-locator provenance decision Inner Lens recorded for the pinned
 * Linden vendored text: `adopt-mechanical`/`adapt-procedure` rows are safe to
 * ground a claim rule in, while `exclude-safety` (quarantined high-stakes or
 * deterministic content) and `separate-school` (taxonomy/packaging with no
 * reviewed person-level mapping) rows must never back one. Parsing the real
 * table — rather than checking for a sentinel string that will never appear
 * in real data — is what makes the "does not promote quarantined Linden
 * text" assertion below falsifiable.
 */
function loadNormalizationRows(rootDir: string): NormalizationRow[] {
  const markdown = readFileSync(join(rootDir, NORMALIZATION_TABLE_PATH), "utf8");
  const rows: NormalizationRow[] = [];
  const rowPattern = /^\|\s*`([^`]+)`\s*\|\s*([a-z-]+)\s*\|/gm;
  let match: RegExpExecArray | null;
  while ((match = rowPattern.exec(markdown)) !== null) {
    const [, locator, decision] = match;
    const parsed = parseLocator(locator!);
    if (!parsed) continue;
    rows.push({ ...parsed, decision: decision! });
  }
  if (rows.length === 0) {
    throw new Error(`No normalization rows parsed from ${NORMALIZATION_TABLE_PATH}; parser or fixture is broken`);
  }
  return rows;
}

/** Parses a `file#Lstart-Lend` (or single-line `file#Lstart`) locator. */
function parseLocator(locator: string): { file: string; start: number; end: number } | undefined {
  const match = /^(.+)#L(\d+)(?:-L(\d+))?$/.exec(locator);
  if (!match) return undefined;
  const [, file, startText, endText] = match;
  const start = Number.parseInt(startText!, 10);
  const end = endText === undefined ? start : Number.parseInt(endText, 10);
  return { file: file!, start, end };
}

const normalizationRows = loadNormalizationRows(process.cwd());

function rowsForLocator(locator: ReturnType<typeof parseLocator>): NormalizationRow[] {
  if (!locator) return [];
  return normalizationRows.filter((row) => row.file === locator.file);
}

describe("Ziwei Zhongzhou claim-rule reviews", () => {
  it("has approved domain claim rules for ziwei.school.zhongzhou.v1", () => {
    const records = claimRuleReviews.filter((record) => record.schoolProfileId === ZIWEI_SCHOOL_ID);
    expect(records.length).toBeGreaterThan(0);
    for (const record of records) {
      expect(record.sourceRefs.length).toBeGreaterThan(0);
      // D3: an attribution-catalog card's claim rule is backed by a pinned classical text instead of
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

  it("does not promote quarantined Linden interpretation text", () => {
    const records = claimRuleReviews.filter((record) => record.schoolProfileId === ZIWEI_SCHOOL_ID);
    expect(records.length).toBeGreaterThan(0);

    const violations: string[] = [];
    for (const record of records) {
      for (const sourceRef of record.sourceRefs) {
        // Only the vendored Linden skill text is registered in the
        // normalization decision table; other cited sources (e.g. the
        // calculation library) have no row there and are out of scope for
        // this cross-check.
        if (sourceRef.sourceId !== "linden-ziwei-method-authority" && sourceRef.sourceId !== "linden-ziwei-doushu-skill") {
          continue;
        }
        const locator = parseLocator(sourceRef.locator);
        if (!locator) {
          violations.push(`${record.claimRuleId} cites unparsable locator ${sourceRef.locator}`);
          continue;
        }
        const candidateRows = rowsForLocator(locator);
        if (candidateRows.length === 0) {
          violations.push(
            `${record.claimRuleId} cites ${sourceRef.locator}, which has no row in ${NORMALIZATION_TABLE_PATH}`,
          );
          continue;
        }

        const quarantinedOverlap = candidateRows.some(
          (row) => QUARANTINED_DECISIONS.has(row.decision) && locator.start <= row.end && row.start <= locator.end,
        );
        if (quarantinedOverlap) {
          violations.push(
            `${record.claimRuleId} cites ${sourceRef.locator}, which overlaps an exclude-safety/separate-school row`,
          );
          continue;
        }

        const containingSafeRow = candidateRows.find(
          (row) => SAFE_DECISIONS.has(row.decision) && row.start <= locator.start && locator.end <= row.end,
        );
        if (!containingSafeRow) {
          violations.push(
            `${record.claimRuleId} cites ${sourceRef.locator}, which is not fully contained in an `
              + "adopt-mechanical/adapt-procedure row",
          );
        }
      }
    }

    expect(violations).toEqual([]);
  });
});

describe("Ziwei claim-rule review fixture sanity", () => {
  it("the normalization table actually records quarantined rows (parser self-check)", () => {
    expect(normalizationRows.some((row) => row.decision === "exclude-safety")).toBe(true);
    expect(normalizationRows.some((row) => row.decision === "separate-school")).toBe(true);
  });

  it("a locator drawn from a real exclude-safety row would be caught", () => {
    // SKILL.md#L206-L224 is registered exclude-safety (quarantined pattern
    // and remediation output). A claim rule citing it must be rejected by
    // the same logic the suite above exercises.
    const quarantinedLocator = parseLocator("SKILL.md#L206-L224")!;
    const candidateRows = rowsForLocator(quarantinedLocator);
    const overlapsQuarantine = candidateRows.some(
      (row) =>
        QUARANTINED_DECISIONS.has(row.decision)
        && quarantinedLocator.start <= row.end
        && row.start <= quarantinedLocator.end,
    );
    expect(overlapsQuarantine).toBe(true);
  });
});

describe("assertClaimRuleReviews wiring for Ziwei", () => {
  it("every Ziwei claim-rule review record actually belongs to ziwei.school.zhongzhou.v1", () => {
    const ziweiRecords = claimRuleReviews.filter(({ claimRuleId }) => claimRuleId.startsWith("ziwei."));
    expect(ziweiRecords.length).toBeGreaterThan(0);
    for (const record of ziweiRecords as ClaimRuleReviewRecord[]) {
      expect(record.schoolProfileId).toBe(ZIWEI_SCHOOL_ID);
      expect(record.claimRuleId.startsWith("ziwei.claim.")).toBe(true);
    }
  });
});

describe("ziwei.claim.career-attribution.v1 review record (Task 10, layers P3)", () => {
  it("is approved, keyed to the career card, and backed only by the single pinned Ziwei classic", () => {
    const record = claimRuleReviews.find(({ claimRuleId }) => claimRuleId === "ziwei.claim.career-attribution.v1")!;
    expect(record).toBeDefined();
    expect(record.methodCardId).toBe("ziwei.method.career-attribution.v1");
    expect(record.schoolProfileId).toBe(ZIWEI_SCHOOL_ID);
    expect(record.domain).toBe("career-attribution");
    expect(record.reviews).toEqual([{
      role: "normalization-safety-review",
      reviewer: "ai-automated-review-no-human-expert",
      revision: "task-ziwei-career-claim-rule-review.2026-10-14",
      decision: "approved",
    }]);
    expect(record.sourceRefs.map(({ sourceId }) => sourceId)).toEqual(["classic.ziwei-doushu-quanshu"]);
    const source = sourceRegistry.sourceRecords.get("classic.ziwei-doushu-quanshu")!;
    expect(source.role).toBe("classical-text");
    expect(record.sourceRefs[0]!.revision).toBe(source.revision);
    // One lineage group only: no Ziwei record can reach agree.
    expect(record.counterChecks.join(" ")).toMatch(/không bản ghi Tử Vi nào được đạt agree/);
    expect(record.prohibitedConclusions.join(" ")).toMatch(/trường phái/);
  });
});

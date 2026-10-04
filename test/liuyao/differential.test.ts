import cases from "../../conformance/liuyao/cases.json";
import yaomancy from "../../conformance/liuyao/oracles/yaomancy-53291663.json";
import bopo from "../../conformance/liuyao/oracles/bopo-9cf11916.json";
import disputes from "../../conformance/liuyao/disputes.json";
import { describe, expect, it } from "vitest";
import {
  compareOracleCase,
  compareOracleCaseObservations,
} from "../../scripts/sync-liuyao-oracles.js";

describe("Liuyao differential conformance", () => {
  it.each(cases)("matches pinned oracles for $caseId", async (testCase) => {
    const differences = await compareOracleCase(testCase, { yaomancy, bopo });
    expect(differences).toEqual([]);
  });

  it("keeps every changed-relation divergence while testing the primary-palace resolution", async () => {
    const changedRelationDisputes = disputes.filter((dispute) => dispute.field === "facts.changed.lines[0].relationId");
    expect(changedRelationDisputes).toHaveLength(4);
    for (const dispute of changedRelationDisputes) {
      expect(dispute).toMatchObject({
        field: "facts.changed.lines[0].relationId",
        innerLens: "liuyao.relation.parents",
        bopo: "liuyao.relation.parents",
        resolutionStatus: "resolved",
      });
      expect(dispute.yaomancy).not.toBe(dispute.innerLens);
      expect(dispute.sourceNotes.innerLens).toContain("assemble-lines.ts");
      expect(dispute.sourceNotes.yaomancy).toContain("53291663a4c733c4cbdfa174a8d3075475c07fd3");
      expect(dispute.sourceNotes.bopo).toContain("9cf119169d7eb8e48febc05274aebf3f7106d647");
      expect(dispute.resolutionRationale).toContain("primary palace");
      expect(dispute.innerLensTest).toBe(
        "test/liuyao/differential.test.ts:keeps every changed-relation divergence while testing the primary-palace resolution",
      );
      const testCase = cases.find(({ caseId }) => caseId === dispute.caseId)!;
      await expect(compareOracleCaseObservations(testCase, { yaomancy, bopo })).resolves.toContainEqual(
        expect.objectContaining({
          caseId: dispute.caseId,
          field: dispute.field,
          innerLens: dispute.innerLens,
          yaomancy: dispute.yaomancy,
          bopo: dispute.bopo,
        }),
      );
    }
  });

  it("keeps every Bopo hour-truncation divergence while testing full-precision boundary instants", async () => {
    // Genuinely a whole-hour truncation artifact: both the "before" and "after" Jing Zhe probes
    // truncate to the identical wall-clock hour in Bopo's najia CLI, so it cannot see the
    // sub-hour transition Inner Lens and Yaomancy both resolve at full precision.
    const hourTruncationDisputes = disputes.filter((dispute) => dispute.caseId === "landmark-month-boundary-at-jingzhe");
    expect(hourTruncationDisputes).toHaveLength(2);
    for (const dispute of hourTruncationDisputes) {
      expect(dispute).toMatchObject({
        innerLens: dispute.yaomancy,
        resolutionStatus: "resolved",
      });
      expect(dispute.field).toMatch(/^facts\.ganzhi\.month\.(stemId|branchId)$/);
      expect(dispute.bopo).not.toBe(dispute.innerLens);
      expect(dispute.sourceNotes.innerLens).toContain("ganzhi.ts");
      expect(dispute.sourceNotes.yaomancy).toContain("53291663a4c733c4cbdfa174a8d3075475c07fd3");
      expect(dispute.sourceNotes.bopo).toContain("9cf119169d7eb8e48febc05274aebf3f7106d647");
      expect(dispute.sourceNotes.bopo).toContain("najia.py:70");
      expect(dispute.resolutionRationale).toContain("truncates the casting instant to the whole hour");
      expect(dispute.innerLensTest).toBe(
        "test/liuyao/differential.test.ts:keeps every Bopo hour-truncation divergence while testing full-precision boundary instants",
      );
      const testCase = cases.find(({ caseId }) => caseId === dispute.caseId)!;
      await expect(compareOracleCaseObservations(testCase, { yaomancy, bopo })).resolves.toContainEqual(
        expect.objectContaining({
          caseId: dispute.caseId,
          field: dispute.field,
          innerLens: dispute.innerLens,
          yaomancy: dispute.yaomancy,
          bopo: dispute.bopo,
        }),
      );
    }
  });

  it("keeps every late-Zi day-boundary convention divergence honestly attributed, not as a truncation artifact", async () => {
    // landmark-day-boundary-at-zi is cast at exactly 23:00:00, where truncating to the whole hour
    // is a no-op, yet Bopo still lags a full civil day -- proving this is a genuine day-boundary
    // CONVENTION difference (lunar_python's default sect=2), not a precision limitation.
    const lateZiDisputes = disputes.filter((dispute) => (
      dispute.caseId === "landmark-day-boundary-at-zi" || dispute.caseId === "landmark-timebasis-apparent-solar"
    ));
    expect(lateZiDisputes).toHaveLength(10);
    const affectedCaseIds = new Set(lateZiDisputes.map((dispute) => dispute.caseId));
    expect([...affectedCaseIds].sort()).toEqual([
      "landmark-day-boundary-at-zi",
      "landmark-timebasis-apparent-solar",
    ]);
    for (const dispute of lateZiDisputes) {
      expect(dispute).toMatchObject({
        innerLens: dispute.yaomancy,
        resolutionStatus: "resolved",
      });
      expect(dispute.field).toMatch(/^facts\.ganzhi\.day\.(stemId|branchId)$|^facts\.lines\[\d\]\.spiritId$/);
      expect(dispute.bopo).not.toBe(dispute.innerLens);
      // Must NOT be misattributed to truncation/precision -- this is the exact factual error a
      // prior round of this record made and a review caught: truncation to the whole hour is a
      // mathematical no-op at 23:00:00 exactly, so it cannot explain this divergence.
      expect(dispute.resolutionRationale).toContain("not a truncation or precision artifact");
      expect(dispute.resolutionRationale).toContain("mathematical no-op");
      expect(dispute.resolutionRationale).toContain("late-Zi");
      expect(dispute.resolutionRationale).toContain("CONVENTION difference");
      expect(dispute.resolutionRationale).toContain("sect=2");
      expect(dispute.resolutionRationale).toContain("is not decided by this record");
      expect(dispute.resolutionRationale).toContain("open question");
      expect(dispute.resolutionRationale).toContain("dayBoundaryConvention");
      expect(dispute.sourceNotes.innerLens).toContain("ganzhi.ts");
      expect(dispute.sourceNotes.yaomancy).toContain("53291663a4c733c4cbdfa174a8d3075475c07fd3");
      expect(dispute.sourceNotes.bopo).toContain("9cf119169d7eb8e48febc05274aebf3f7106d647");
      expect(dispute.sourceNotes.bopo).toContain("lunar-python==1.3.2");
      expect(dispute.sourceNotes.bopo).toContain("sect");
      expect(dispute.innerLensTest).toBe(
        "test/liuyao/differential.test.ts:keeps every late-Zi day-boundary convention divergence honestly attributed, not as a truncation artifact",
      );
      const testCase = cases.find(({ caseId }) => caseId === dispute.caseId)!;
      await expect(compareOracleCaseObservations(testCase, { yaomancy, bopo })).resolves.toContainEqual(
        expect.objectContaining({
          caseId: dispute.caseId,
          field: dispute.field,
          innerLens: dispute.innerLens,
          yaomancy: dispute.yaomancy,
          bopo: dispute.bopo,
        }),
      );
    }
  });
});

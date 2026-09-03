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
    const boundaryTruncationDisputes = disputes.filter((dispute) => dispute.field !== "facts.changed.lines[0].relationId");
    expect(boundaryTruncationDisputes).toHaveLength(12);
    const affectedCaseIds = new Set(boundaryTruncationDisputes.map((dispute) => dispute.caseId));
    expect([...affectedCaseIds].sort()).toEqual([
      "landmark-day-boundary-at-zi",
      "landmark-month-boundary-at-jingzhe",
      "landmark-timebasis-apparent-solar",
    ]);
    for (const dispute of boundaryTruncationDisputes) {
      expect(dispute).toMatchObject({
        innerLens: dispute.yaomancy,
        resolutionStatus: "resolved",
      });
      expect(dispute.field).toMatch(/^facts\.ganzhi\.(day|month)\.(stemId|branchId)$|^facts\.lines\[\d\]\.spiritId$/);
      expect(dispute.bopo).not.toBe(dispute.innerLens);
      expect(dispute.sourceNotes.innerLens).toContain("ganzhi.ts");
      expect(dispute.sourceNotes.yaomancy).toContain("53291663a4c733c4cbdfa174a8d3075475c07fd3");
      expect(dispute.sourceNotes.bopo).toContain("9cf119169d7eb8e48febc05274aebf3f7106d647");
      expect(dispute.sourceNotes.bopo).toContain("najia.py:58-70");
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
});

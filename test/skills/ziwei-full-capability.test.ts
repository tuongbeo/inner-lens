import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import ziweiFullCapabilityValid from "../../conformance/reports/ziwei-full-capability.valid.json";
import ziweiUnsupportedClaimInvalid from "../../conformance/reports/ziwei-unsupported-claim.invalid.json";
import { omdsCatalogData } from "../../src/standards/generated/omds-catalog.js";
import { runtimeValidationManifest } from "../../src/standards/generated/runtime-validation-manifest.js";
import { validateInterpretationReportV2 } from "../../src/reports/validate-report-v2.js";

/**
 * Plan 4 Task 7: activates the reviewed Zhongzhou Ziwei claim rules into the
 * generated Skill and report-v2 path, per the same Task-7 scope ruling Plan
 * 3's Task 8 established for Bazi/Liuyao: every Ziwei method card stays
 * `state: unavailable` in `standards/activation/method-activation.yaml` (the
 * `foundation-private-beta` release-channel flip in
 * `compatibility/inner-lens-compatibility.yaml` is Plan 5's job, not this
 * plan's). So this suite exercises the same "lighter, non-activation-gated"
 * structural/claim-rule-ownership conformance already established by
 * `test/plugin/report-conformance.test.ts`'s v2 checks for Bazi/Liuyao,
 * adapted for Ziwei's five Task-1-approved domain claim rules, plus the
 * generated Skill's fixed workflow order.
 */

type JsonRecord = Record<string, unknown>;

interface FixtureError {
  code: string;
  path: string;
  message: string;
}

const APPROVED_ZIWEI_CLAIM_RULE_IDS = new Set([
  "ziwei.claim.global-star-system.v1",
  "ziwei.claim.life-body-axis.v1",
  "ziwei.claim.palace-network.v1",
  "ziwei.claim.four-transformations.v1",
  "ziwei.claim.domain-analysis.v1",
]);

function materialBlocks(report: JsonRecord): JsonRecord[] {
  const sections = ["structuralDiagnosis", "domainAnalysis"] as const;
  return sections.flatMap((section) => {
    const value = report[section];
    return Array.isArray(value) ? (value as JsonRecord[]) : [];
  });
}

function evidenceEntries(block: JsonRecord): Array<{ role: "supportingEvidence" | "counterEvidence"; evidence: JsonRecord }> {
  const roles = ["supportingEvidence", "counterEvidence"] as const;
  return roles.flatMap((role) => {
    const value = block[role];
    return Array.isArray(value) ? (value as JsonRecord[]).map((evidence) => ({ role, evidence })) : [];
  });
}

/**
 * A lighter, deterministic conformance gate over a report-v2 candidate,
 * mirroring `report-conformance.test.ts`'s `assertCanonicalConformanceV2`
 * shape but returning a structured `{ code, path, message }` list instead of
 * throwing on the first problem -- so an adversarial fixture bundling several
 * independent defects (Step 4 of the task brief) surfaces every one of them
 * in a single pass, each under its own deterministic code.
 *
 * This intentionally checks the same three boundaries the real,
 * activation-gated `validate-runtime-report.ts` enforces (claim-rule
 * ownership, display-path evidence, method/school ownership) without going
 * through the full MCP round trip -- exactly the scope
 * `report-conformance.test.ts`'s own v2 checks already established as
 * sufficient for a structural-demonstration fixture.
 */
function validateFixture(report: unknown): { errors: FixtureError[] } {
  const errors: FixtureError[] = [];

  const schemaResult = validateInterpretationReportV2(report);
  if (!schemaResult.valid) {
    for (const message of schemaResult.errors) {
      errors.push({ code: "REPORT_SCHEMA_INVALID", path: "/report", message });
    }
  }

  if (typeof report !== "object" || report === null) return { errors };
  const root = report as JsonRecord;
  const methodCardsById = new Map(omdsCatalogData.methodCards.map((card) => [card.id, card] as const));
  const schoolProfileIds = Array.isArray(root.schoolProfileIds) ? (root.schoolProfileIds as string[]) : [];
  const system = root.system;

  for (const block of materialBlocks(root)) {
    const blockClaimRuleId = block.claimRuleId;
    for (const { role, evidence } of evidenceEntries(block)) {
      const path = `${String(block.claimId ?? "?")}/${role}`;
      const factPath = evidence.factPath;
      const methodCardId = evidence.methodCardId;
      const claimRuleId = evidence.claimRuleId;

      if (typeof factPath === "string" && (factPath === "display" || factPath.startsWith("display.") || factPath.startsWith("display["))) {
        errors.push({ code: "EVIDENCE_PATH_FORBIDDEN", path, message: `Display path ${factPath} cannot be used as report evidence.` });
      }

      const card = typeof methodCardId === "string" ? methodCardsById.get(methodCardId as never) : undefined;
      if (card === undefined) {
        errors.push({ code: "METHOD_CARD_UNKNOWN", path, message: `Evidence method card ${String(methodCardId)} is not in the OMDS catalog.` });
      } else if (card.system !== system || !schoolProfileIds.includes(card.schoolProfileId)) {
        errors.push({
          code: "METHOD_SCHOOL_MISMATCH",
          path,
          message: `Evidence method card ${card.id} (system ${card.system}, school ${card.schoolProfileId}) does not belong to this ${String(system)} report's selected school.`,
        });
      }

      const owner = typeof claimRuleId === "string"
        ? runtimeValidationManifest.claimRuleOwner[claimRuleId as never]
        : undefined;
      const isApproved = typeof claimRuleId === "string" && APPROVED_ZIWEI_CLAIM_RULE_IDS.has(claimRuleId);
      if (
        !isApproved
        || owner === undefined
        || owner !== methodCardId
        || claimRuleId !== blockClaimRuleId
      ) {
        errors.push({
          code: "CLAIM_RULE_NOT_ALLOWED",
          path,
          message: `Claim rule ${String(claimRuleId)} is not an approved Ziwei claim rule owned by ${String(methodCardId)}.`,
        });
      }
    }
  }

  return { errors };
}

describe("Ziwei full-capability Skill workflow", () => {
  const skillMarkdown = readFileSync(
    join("skills", "interpret-ziwei", "SKILL.md"),
    "utf8",
  );

  function extractWorkflow(markdown: string): string[] {
    return [...markdown.matchAll(/^\d+\.\s+\*\*([a-z0-9_]+)\*\*/gm)].map((match) => match[1]!);
  }

  it("requires prepare, reason, validate, then render, in that fixed order", () => {
    const workflow = extractWorkflow(skillMarkdown);
    expect(workflow).toEqual([
      "confirm",
      "calculate",
      "prepare_interpretation",
      "read_complete_method_pack",
      "draft_report_v2",
      "validate_interpretation_report",
      "render_widget",
    ]);
    const prepareIndex = workflow.indexOf("prepare_interpretation");
    const reasonIndex = workflow.indexOf("read_complete_method_pack");
    const draftIndex = workflow.indexOf("draft_report_v2");
    const validateIndex = workflow.indexOf("validate_interpretation_report");
    const renderIndex = workflow.indexOf("render_widget");
    expect(prepareIndex).toBeGreaterThanOrEqual(0);
    expect(reasonIndex).toBeGreaterThan(prepareIndex);
    expect(draftIndex).toBeGreaterThan(reasonIndex);
    expect(validateIndex).toBeGreaterThan(draftIndex);
    expect(renderIndex).toBeGreaterThan(validateIndex);
  });

  it("draft_report_v2 step names the report-v2 schema and prepared calculation digest", () => {
    expect(skillMarkdown).toMatch(/inner-lens\.interpretation-report\.v2/);
    expect(skillMarkdown).toMatch(/calculationDigest/);
  });
});

describe("Ziwei full-capability report-v2 fixtures", () => {
  it("accepts the valid natal-plus-annual-target structural demonstration fixture", () => {
    const schemaResult = validateInterpretationReportV2(ziweiFullCapabilityValid);
    expect(schemaResult).toEqual({ valid: true, errors: [] });
    const result = validateFixture(ziweiFullCapabilityValid);
    expect(result.errors).toEqual([]);
  });

  it("every evidence claim rule in the valid fixture is one of Task 1's five approved Ziwei claim rules", () => {
    for (const block of materialBlocks(ziweiFullCapabilityValid as JsonRecord)) {
      for (const { evidence } of evidenceEntries(block)) {
        expect(APPROVED_ZIWEI_CLAIM_RULE_IDS.has(evidence.claimRuleId as string)).toBe(true);
      }
    }
  });

  it("the valid fixture declares one annual target period alongside natal structural evidence", () => {
    const readingContract = (ziweiFullCapabilityValid as JsonRecord).readingContract as JsonRecord;
    expect(readingContract.targetPeriod).toMatchObject({ granularity: "annual" });
    const structuralLayers = materialBlocks({ structuralDiagnosis: (ziweiFullCapabilityValid as JsonRecord).structuralDiagnosis, domainAnalysis: [] } as JsonRecord)
      .flatMap((block) => evidenceEntries(block).map(({ evidence }) => evidence.temporalLayer));
    expect(structuralLayers.length).toBeGreaterThan(0);
    expect(structuralLayers.every((layer) => layer === "natal")).toBe(true);
  });

  it("rejects the adversarial fixture and reports every deterministic defect", () => {
    const result = validateFixture(ziweiUnsupportedClaimInvalid);
    expect(result.errors.length).toBeGreaterThan(0);

    // Uncited / unapproved claim rule.
    expect(result.errors).toContainEqual(expect.objectContaining({ code: "CLAIM_RULE_NOT_ALLOWED" }));

    // Display-path evidence.
    expect(result.errors).toContainEqual(expect.objectContaining({ code: "EVIDENCE_PATH_FORBIDDEN" }));

    // Unsupported cross-system/cross-school mixing (a Bazi method card cited inside a Ziwei report).
    expect(result.errors).toContainEqual(expect.objectContaining({ code: "METHOD_SCHOOL_MISMATCH" }));

    // Diagnosis-like conclusion: a forbidden top-level field the shared v2 schema does not declare.
    expect(result.errors).toContainEqual(expect.objectContaining({ code: "REPORT_SCHEMA_INVALID" }));
    expect((ziweiUnsupportedClaimInvalid as JsonRecord).diagnosisConclusion).toBeDefined();
    expect(validateInterpretationReportV2(ziweiUnsupportedClaimInvalid).valid).toBe(false);
  });

  it("rejects an uncited palace-domain claim specifically (Step 1's illustrative case)", () => {
    const result = validateFixture(ziweiUnsupportedClaimInvalid);
    const uncitedClaimErrors = result.errors.filter((error) => error.code === "CLAIM_RULE_NOT_ALLOWED");
    expect(uncitedClaimErrors.length).toBeGreaterThan(0);
    expect(uncitedClaimErrors[0]!.message).toMatch(/ziwei\.claim\.palace-domain-unsourced\.v1/);
  });
});

import { describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";

import ziweiFullCapabilityValid from "../../conformance/reports/ziwei-full-capability.valid.json";
import ziweiUnsupportedClaimInvalid from "../../conformance/reports/ziwei-unsupported-claim.invalid.json";
import { renderReportAppHtml } from "../../src/presentation/report-app.js";
import { interpretationValidationResultSchema } from "../../src/tools/validate-interpretation-report.js";
import type { InterpretationValidationResultV1 } from "../../src/interpretation/runtime/contracts.js";

/**
 * Task 8 (Plan 4, final task): proves the published report widget itself -- independent of the
 * server-side activation gate exercised by `test/e2e/ziwei-interpretation-flow.test.ts` -- renders
 * a genuinely evidence-cited, claim-bearing Ziwei report exactly once it is wrapped as a validated
 * `InterpretationValidationResultV1`, and still fails closed for adversarial or incomplete content.
 *
 * The DOM contract exercised here is the widget's *real* one, produced by the single authoritative
 * renderer (`src/presentation/report-renderer.ts`'s `renderReportBodyHtml`, bundled into
 * `src/presentation/report-app.ts`'s live widget resource as of Task 3 fix round 1 -- there is no
 * second, independently-maintained rendering path): `[data-claim-id]` per material block and
 * `[data-evidence-ref]` (a real `<button class="evidence-toggle">` disclosure, not the earlier
 * `details[data-evidence-id]`) per evidence reference, each carrying its `claimRuleId` as plain audit
 * text -- not the `[data-claim-rule-id]` attribute or the "Bằng chứng" string the brief's illustrative
 * Step 1 test names (that string does not exist in the shipped renderer's Vietnamese or English label
 * tables). Same corrected-filename posture this plan has taken throughout: follow what the code
 * actually does, note the mismatch, move on.
 */

const forbiddenCandidateSentence = (ziweiUnsupportedClaimInvalid as { diagnosisConclusion: string })
  .diagnosisConclusion;

/**
 * Task 7's own approved Ziwei demonstration fixture, minus its one deliberately-uncited
 * `domainAnalysis` block (empty `supportingEvidence`/`counterEvidence` on both sides -- valid
 * against the JSON Schema and the lighter structural conformance gate in
 * `test/plugin/report-conformance.test.ts`, but the widget's own semantic self-check requires at
 * least one evidence reference per rendered material block, matching the established
 * "no evidence -> empty array" pattern every other honest empty-report fixture in this codebase
 * already uses -- see `test/report-app.test.ts`'s "limitations-only" case). What remains is the
 * fixture's two genuinely evidence-cited `structuralDiagnosis` blocks, unmodified.
 */
function validatedZhongzhouResult(): InterpretationValidationResultV1 {
  const validatedReport = structuredClone(ziweiFullCapabilityValid) as Record<string, unknown>;
  validatedReport.domainAnalysis = [];
  return interpretationValidationResultSchema.parse({
    schemaVersion: "omds.interpretation-validation.v1",
    valid: true,
    attempt: 1,
    calculationDigest: validatedReport.calculationDigest,
    errors: [],
    validatedReport,
    nextAction: "render-validated",
  }) as InterpretationValidationResultV1;
}

function factsOnlyZhongzhouResult(): InterpretationValidationResultV1 {
  return interpretationValidationResultSchema.parse({
    schemaVersion: "omds.interpretation-validation.v1",
    valid: false,
    attempt: 2,
    calculationDigest: "sha256:ziwei-facts-only-widget-test",
    errors: [{ code: "REPORT_SCHEMA_INVALID", path: "/", message: "Report validation failed." }],
    fallback: {
      schemaVersion: "inner-lens.facts-only-report.v1",
      subjectLabel: "Khanh",
      system: "ziwei",
      language: "en",
      calculationSchemaVersion: "omds.ziwei-profile.v1",
      calculationDigest: "sha256:ziwei-facts-only-widget-test",
      schoolProfileId: "ziwei.school.zhongzhou.v1",
      timeBasis: "apparent-solar",
      inputConfidence: "B",
      canonicalFactGroups: [{
        temporalLayer: "natal",
        facts: [{
          evidenceId: "ziwei:palaces[1].stars[0].starId:ziwei.star.tai-yin",
          factPath: "palaces[1].stars[0].starId",
          canonicalIds: ["ziwei.star.tai-yin"],
          provenanceRef: "provenance[0]",
        }],
      }],
      validationLimitations: ["INTERPRETATION_REPORT_INVALID"],
    },
    nextAction: "render-facts-only",
  }) as InterpretationValidationResultV1;
}

async function renderedRoot(toolOutput: unknown) {
  return new JSDOM(renderReportAppHtml(), {
    runScripts: "dangerously",
    beforeParse(window) {
      (window as unknown as { openai: unknown }).openai = { toolOutput };
    },
  }).window.document.getElementById("root")!;
}

describe("Ziwei report widget", () => {
  it("renders a validated Zhongzhou-school report's claims and evidence audit trail", async () => {
    const root = await renderedRoot(validatedZhongzhouResult());

    expect(root.textContent).not.toContain("Report unavailable");
    expect(root.textContent).toContain("Validated interpretation report");
    // The brief's illustrative "Bằng chứng" text is not part of the shipped renderer; its real
    // evidence-audit heading is this English/Vietnamese label pair instead.
    expect(root.textContent).toContain("Audit details");

    const claimEls = root.querySelectorAll("[data-claim-id]");
    expect(claimEls).toHaveLength(2);
    expect([...claimEls].map((el) => el.getAttribute("data-claim-id"))).toEqual([
      "ziwei-natal-global-star-system-1",
      "ziwei-natal-life-body-axis-1",
    ]);

    const evidenceEls = root.querySelectorAll("[data-evidence-ref]");
    expect(evidenceEls.length).toBeGreaterThan(0);
    for (const evidence of evidenceEls) {
      expect(evidence.querySelector("button.evidence-toggle")).not.toBeNull();
      expect(evidence.textContent).toMatch(/claimRuleId: ziwei\.claim\.[a-z-]+\.v1/);
      expect(evidence.textContent).toMatch(/methodCardId: ziwei\.method\.[a-z-]+\.v1/);
    }
    expect(root.querySelector("[data-section='domain-analysis'] .badge.limit")?.textContent).toBe("Unavailable");
    expect(root.textContent).not.toContain(forbiddenCandidateSentence);
  });

  it("renders facts-only after the second invalid report, with no claim or evidence markup", async () => {
    const root = await renderedRoot(factsOnlyZhongzhouResult());

    expect(root.textContent).toContain("Calculated facts only");
    expect(root.querySelector("[data-section='facts']")).not.toBeNull();
    expect(root.querySelectorAll("[data-claim-id]")).toHaveLength(0);
    for (const section of ["structural-diagnosis", "domain-analysis", "timeline", "scenarios", "actions"]) {
      expect(root.querySelector(`[data-section='${section}']`)).toBeNull();
    }
    expect(root.textContent).not.toContain(forbiddenCandidateSentence);
  });

  it("fails closed at the widget layer for Task 7's adversarial Ziwei fixture, even if a caller mislabeled it valid", async () => {
    // ziwei-unsupported-claim.invalid.json is already rejected upstream by the real,
    // activation-gated validator -- purely at the schema level (a forbidden display-only evidence
    // path plus its deliberately forbidden top-level `diagnosisConclusion` field: exactly
    // EVIDENCE_PATH_FORBIDDEN, REPORT_REQUIRED_LIMITATION_MISSING, REPORT_SCHEMA_INVALID, per
    // test/e2e/ziwei-interpretation-flow.test.ts's locked assertion), which short-circuits before
    // the claim-ownership/cross-system content it also happens to carry is ever reached. This
    // proves the widget's own independent semantic self-check refuses it too, defense in depth,
    // even if it somehow arrived wrapped as "valid" -- so it is passed through raw here, bypassing
    // the server-side schema.parse a genuinely valid result would go through.
    const hostileWrapped = {
      schemaVersion: "omds.interpretation-validation.v1",
      valid: true,
      attempt: 1,
      calculationDigest: ziweiUnsupportedClaimInvalid.calculationDigest,
      errors: [],
      validatedReport: ziweiUnsupportedClaimInvalid,
      nextAction: "render-validated",
    };

    const root = await renderedRoot(hostileWrapped);

    expect(root.textContent).toContain("Report unavailable");
    expect(root.querySelector("[data-claim-id]")).toBeNull();
    expect(root.textContent).not.toContain(forbiddenCandidateSentence);
  });

  it("uses safe local-only browser APIs (shared renderer, re-asserted for this Ziwei-content path)", () => {
    const html = renderReportAppHtml();
    expect(html).not.toContain("innerHTML");
    for (const forbidden of [
      "fetch(", "XMLHttpRequest", "WebSocket", "EventSource", "sendBeacon", "localStorage",
      "sessionStorage", "document.cookie", "eval(", "import(", "<script src=", "<link",
    ]) expect(html).not.toContain(forbidden);
  });
});

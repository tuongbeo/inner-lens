import { describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";

import ziweiFullCapabilityValid from "../../conformance/reports/ziwei-full-capability.valid.json";
import { renderReportAppHtml } from "../../src/presentation/report-app.js";
import { interpretationValidationResultSchema } from "../../src/tools/validate-interpretation-report.js";
import type { InterpretationValidationResultV1 } from "../../src/interpretation/runtime/contracts.js";

type Report = {
  domainAnalysis: unknown[];
  structuralDiagnosis: Array<{ supportingEvidence: Array<Record<string, unknown>> }>;
  readingContract: unknown;
  [key: string]: unknown;
};

function result(report: Report): InterpretationValidationResultV1 {
  return interpretationValidationResultSchema.parse({
    schemaVersion: "omds.interpretation-validation.v1",
    valid: true,
    attempt: 1,
    calculationDigest: report.calculationDigest,
    errors: [],
    validatedReport: report,
    nextAction: "render-validated",
  }) as InterpretationValidationResultV1;
}

function baseReport(language: "vi" | "en"): Report {
  const report = structuredClone(ziweiFullCapabilityValid) as unknown as Report;
  report.domainAnalysis = [];
  (report.readingContract as { language: string }).language = language;
  return report;
}

function root(toolOutput: unknown) {
  return new JSDOM(renderReportAppHtml(), {
    runScripts: "dangerously",
    beforeParse(window) {
      (window as unknown as { openai: unknown }).openai = { toolOutput };
    },
  }).window.document.getElementById("root")!;
}

const ATTRIBUTION_ID = "bazi.attribution.test-record.v1";

describe("attribution evidence marker", () => {
  for (const [language, label] of [["vi", "Theo cổ thư"], ["en", "Per classical text"]] as const) {
    it(`marks evidence carrying attributionId (${language})`, () => {
      const report = baseReport(language);
      report.structuralDiagnosis[0]!.supportingEvidence[0]!.attributionId = ATTRIBUTION_ID;
      const marked = root(result(report)).querySelectorAll("[data-attribution-id]");
      expect(marked).toHaveLength(1);
      expect(marked[0]!.getAttribute("data-attribution-id")).toBe(ATTRIBUTION_ID);
      expect(marked[0]!.textContent).toContain(label);
      expect(marked[0]!.getAttribute("title")).toContain(ATTRIBUTION_ID);
      expect(marked[0]!.closest("[data-evidence-ref]")).not.toBeNull();
    });

    it(`renders evidence without attributionId exactly as before (${language})`, () => {
      const plain = baseReport(language);
      const withEmptyKey = baseReport(language);
      // Same report; the absence of attributionId must yield no marker and no extra markup.
      const html = root(result(plain)).innerHTML;
      expect(html).not.toContain("data-attribution-id");
      expect(html).not.toContain(label);
      expect(root(result(withEmptyKey)).innerHTML).toBe(html);
    });
  }

  it("only the marker differs when attributionId is added", () => {
    const plain = baseReport("en");
    const marked = baseReport("en");
    marked.structuralDiagnosis[0]!.supportingEvidence[0]!.attributionId = ATTRIBUTION_ID;
    const before = root(result(plain)).innerHTML;
    const after = root(result(marked)).innerHTML;
    const stripped = after.replace(/<span class="badge attribution"[^>]*>[^<]*<\/span>/, "");
    expect(stripped).toBe(before);
  });
});

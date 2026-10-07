import { describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";

import ziweiFullCapabilityValid from "../../conformance/reports/ziwei-full-capability.valid.json";
import { renderReportAppHtml } from "../../src/presentation/report-app.js";
import { renderInterpretationReport } from "../../src/presentation/report-renderer.js";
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

    it(`renders evidence without attributionId exactly as the pre-feature renderer did (${language})`, () => {
      const audit = language === "vi" ? "Chi tiết kiểm chứng" : "Audit details";
      // Literal captured from the renderer BEFORE the attribution marker existed (commit a776b00):
      // `<div class="audit" data-evidence-ref>` + toggle button + hidden panel with six rows, and
      // nothing between the opening div and the button. Any markup added on this path fails here.
      const expected =
        '<div class="audit" data-evidence-ref="ziwei:palaces[1].stars[0].starId:ziwei.star.tai-yin">' +
        '<button type="button" class="evidence-toggle" aria-expanded="false" ' +
        'aria-controls="evidence-panel-ziwei-palaces-1-stars-0-starId-ziwei-star-tai-yin-support-0">' +
        `${audit} · support · ziwei:palaces[1].stars[0].starId:ziwei.star.tai-yin</button>` +
        '<div id="evidence-panel-ziwei-palaces-1-stars-0-starId-ziwei-star-tai-yin-support-0" class="evidence-panel" hidden="">' +
        "<div>factPath: palaces[1].stars[0].starId</div>" +
        "<div>canonicalIds: ziwei.star.tai-yin</div>" +
        "<div>methodCardId: ziwei.method.global-star-system.v1</div>" +
        "<div>claimRuleId: ziwei.claim.global-star-system.v1</div>" +
        "<div>temporalLayer: natal</div>" +
        "<div>provenanceRef: provenance[0]</div>" +
        "</div></div>";
      const document = root(result(baseReport(language)));
      const rendered = document.querySelector("[data-evidence-ref]")!;
      expect(rendered.outerHTML).toBe(expected);
      expect(document.innerHTML).not.toContain("data-attribution-id");
      expect(document.innerHTML).not.toContain(label);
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

  it("escapes a hostile attributionId in the data attribute and the title attribute", () => {
    const hostile = `x"><img src=x onerror=alert(1)>&amp;'`;
    const report = baseReport("en");
    report.structuralDiagnosis[0]!.supportingEvidence[0]!.attributionId = hostile;
    // The widget and the result schema both constrain attributionId to a canonical-id shape, so a
    // hostile id never gets that far. The renderer is the last line of defence, so this test feeds
    // it the hostile id directly, bypassing those schemas on purpose.
    const output = {
      schemaVersion: "omds.interpretation-validation.v1",
      valid: true,
      attempt: 1,
      errors: [],
      nextAction: "render-validated",
      calculationDigest: report.calculationDigest,
      validatedReport: report,
    };
    const markup = renderInterpretationReport(output, "en");
    const escaped = "x&quot;&gt;&lt;img src=x onerror=alert(1)&gt;&amp;amp;&#39;";
    // Raw markup: both attributes carry the fully escaped id, and nothing from it stays live.
    expect(markup).toContain(`data-attribution-id="${escaped}"`);
    expect(markup).toContain(`title="${escaped}"`);
    expect(markup).not.toContain(`x"`);
    expect(markup).not.toContain("<img");
    expect(markup).not.toContain("onerror=alert(1)>");
    // Parsed DOM: the id round-trips as plain attribute text and spawns no element or handler.
    const document = new JSDOM(markup).window.document;
    const marked = document.querySelectorAll("[data-attribution-id]");
    expect(marked).toHaveLength(1);
    expect(marked[0]!.getAttribute("data-attribution-id")).toBe(hostile);
    expect(marked[0]!.getAttribute("title")).toBe(hostile);
    expect(marked[0]!.hasAttribute("onerror")).toBe(false);
    expect(document.querySelector("img")).toBeNull();
  });
});

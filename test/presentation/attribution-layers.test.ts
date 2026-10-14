import { describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";

import ziweiFullCapabilityValid from "../../conformance/reports/ziwei-full-capability.valid.json";
import { renderReportAppHtml } from "../../src/presentation/report-app.js";
import { renderInterpretationReport } from "../../src/presentation/report-renderer.js";
import { interpretationValidationResultSchema } from "../../src/tools/validate-interpretation-report.js";

type Report = {
  domainAnalysis: unknown[];
  structuralDiagnosis: Array<{ supportingEvidence: Array<Record<string, unknown>> }>;
  readingContract: unknown;
  [key: string]: unknown;
};

const ID = "bazi.attribution.layer-record.v1";

function baseReport(language: "vi" | "en", cited: string | null = ID): Report {
  const report = structuredClone(ziweiFullCapabilityValid) as unknown as Report;
  report.domainAnalysis = [];
  (report.readingContract as { language: string }).language = language;
  if (cited !== null) report.structuralDiagnosis[0]!.supportingEvidence[0]!.attributionId = cited;
  return report;
}

function display(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    attributionId: ID,
    concordance: "single-source",
    short: "Theo 《Alpha》, short layer text.",
    detail: {
      searchScope: "Scope text.",
      machineCondition: "Machine text.",
      variants: [{ sourceId: "src-alpha", locator: "loc", quote: "variant quote" }],
      limits: ["Limit one.", "Limit two."],
    },
    badges: ["Single source", "Career"],
    ...over,
  };
}

function output(report: Report, attributionDisplays?: unknown): Record<string, unknown> {
  return {
    schemaVersion: "omds.interpretation-validation.v1",
    valid: true,
    attempt: 1,
    calculationDigest: report.calculationDigest,
    errors: [],
    validatedReport: report,
    nextAction: "render-validated",
    ...(attributionDisplays === undefined ? {} : { attributionDisplays }),
  };
}

function widgetRoot(toolOutput: unknown) {
  return new JSDOM(renderReportAppHtml(), {
    runScripts: "dangerously",
    beforeParse(window) {
      (window as unknown as { openai: unknown }).openai = { toolOutput };
    },
  }).window.document.getElementById("root")!;
}

function widgetRootParsed(report: Report, displays: unknown) {
  const parsed = interpretationValidationResultSchema.parse(output(report, displays));
  return widgetRoot(parsed);
}

function staticDoc(out: unknown, locale: "vi" | "en" = "en") {
  return new JSDOM(renderInterpretationReport(out, locale)).window.document;
}

describe("attribution layers in the widget", () => {
  it("renders badges and short layer for a cited id", () => {
    const root = widgetRootParsed(baseReport("en"), [display()]);
    const section = root.querySelector("section.attribution-layers")!;
    expect(section).not.toBeNull();
    expect(section.getAttribute("data-attribution-id")).toBe(ID);
    const badges = [...section.querySelectorAll("span.badge")].map((el) => el.textContent);
    expect(badges).toEqual(expect.arrayContaining(["Single source", "Career"]));
    expect(section.querySelector("p.attribution-short")!.textContent).toBe("Theo 《Alpha》, short layer text.");
    expect(section.querySelector("details.attribution-detail")).not.toBeNull();
  });

  it("detail element is closed by default", () => {
    const root = widgetRootParsed(baseReport("en"), [display()]);
    const details = root.querySelector("details.attribution-detail") as HTMLDetailsElement;
    expect(details.hasAttribute("open")).toBe(false);
    expect(details.open).toBe(false);
  });

  it("omits the detail element when the display has no detail", () => {
    const root = widgetRootParsed(baseReport("en"), [display({ detail: undefined })]);
    expect(root.querySelector("section.attribution-layers")).not.toBeNull();
    expect(root.querySelector("details.attribution-detail")).toBeNull();
  });

  for (const [language, headings] of [
    ["vi", ["Phạm vi đã tra", "Máy kiểm gì và không kiểm gì", "Chữ khác", "Giới hạn"]],
    ["en", ["Searched scope", "What the machine checks and does not check", "Textual variants", "Limits"]],
  ] as const) {
    it(`renders the four headings in ${language}`, () => {
      const root = widgetRootParsed(baseReport(language), [display()]);
      const found = [...root.querySelectorAll("details.attribution-detail .label")].map((el) => el.textContent);
      expect(found).toEqual(headings);
      const text = root.querySelector("details.attribution-detail")!.textContent!;
      expect(text).toContain("Scope text.");
      expect(text).toContain("Machine text.");
      expect(text).toContain("variant quote");
      expect(text).toContain("Limit two.");
    });
  }

  it("escapes html in short, detail and badges", () => {
    const evil = "<img src=x onerror=alert(1)>";
    const report = baseReport("en");
    const hostile = display({
      short: `s ${evil}`,
      badges: [`b ${evil}`],
      detail: {
        searchScope: `a ${evil}`,
        machineCondition: `m ${evil}`,
        variants: [{ sourceId: "src", locator: `l ${evil}`, quote: `q ${evil}` }],
        limits: [`x ${evil}`],
      },
    });
    for (const doc of [widgetRootParsed(report, [hostile]), staticDoc(output(report, [hostile])).getElementById("root")!]) {
      const section = doc.querySelector("section.attribution-layers")!;
      expect(section.querySelector("img")).toBeNull();
      expect(section.querySelector("[onerror]")).toBeNull();
      expect(section.textContent).toContain(`s ${evil}`);
      expect(section.textContent).toContain(`b ${evil}`);
      expect(section.textContent).toContain(`a ${evil}`);
      expect(section.textContent).toContain(`m ${evil}`);
      expect(section.textContent).toContain(`q ${evil}`);
      expect(section.textContent).toContain(`x ${evil}`);
    }
  });

  it("ignores a display whose attributionId the report does not cite", () => {
    const report = baseReport("en");
    const other = display({ attributionId: "bazi.attribution.not-cited.v1" });
    const doc = staticDoc(output(report, [other]));
    expect(doc.querySelector("section.attribution-layers")).toBeNull();
    expect(doc.body.innerHTML).not.toContain("not-cited");
    const uncitedReport = baseReport("en", null);
    expect(staticDoc(output(uncitedReport, [display()])).querySelector("section.attribution-layers")).toBeNull();
  });

  it("ignores a malformed attributionDisplays entry (non-array, missing short, non-string badge)", () => {
    const report = baseReport("en");
    for (const bad of [
      "nope",
      { 0: display() },
      null,
      [display({ short: undefined })],
      [display({ short: "" })],
      [display({ badges: ["ok", 3] })],
      [display({ badges: [] })],
      [display({ detail: { searchScope: "x" } })],
      [display({ detail: { searchScope: "a", machineCondition: "b", variants: [{ quote: 1 }], limits: ["l"] } })],
      [display({ detail: { searchScope: "a", machineCondition: "b", variants: [], limits: [7] } })],
      [null, 5, "x"],
    ]) {
      const doc = staticDoc(output(report, bad));
      expect(doc.querySelector("section.attribution-layers"), JSON.stringify(bad)).toBeNull();
    }
    // A good entry next to a bad one still renders.
    const mixed = staticDoc(output(report, [display({ short: undefined }), display()]));
    expect(mixed.querySelectorAll("section.attribution-layers")).toHaveLength(1);
  });

  it("renders blocks without attributionDisplays exactly as before", () => {
    const report = baseReport("en");
    const withKeyAbsent = staticDoc(output(report)).getElementById("root")!.innerHTML;
    const withEmpty = staticDoc(output(report, [])).getElementById("root")!.innerHTML;
    expect(withEmpty).toBe(withKeyAbsent);
    expect(withKeyAbsent).not.toContain("attribution-layers");
    expect(widgetRoot(interpretationValidationResultSchema.parse(output(report))).querySelector(".attribution-layers")).toBeNull();
  });
});

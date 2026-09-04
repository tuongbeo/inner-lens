import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";

import { renderInterpretationReport } from "../../src/presentation/report-app.js";

const validatedFixtureJson = JSON.parse(readFileSync(
  new URL("../fixtures/reports/validated-ziwei-v2.json", import.meta.url),
  "utf8",
)) as unknown;

function validatedOutputFixture(): Record<string, unknown> {
  return structuredClone(validatedFixtureJson) as Record<string, unknown>;
}

/**
 * A `render-facts-only` output where an implementation defect (or a hostile
 * caller) has additionally attached the rejected candidate under a `report`
 * key, plus a top-level `candidateMarker` for the test to search for. The
 * real production tool never does this (`validate-interpretation-report.ts`
 * only ever spreads `errors`/`fallback` at attempt 2), but the renderer must
 * stay safe even if some future caller regresses that guarantee.
 */
function invalidAttemptTwoFixture() {
  const candidateMarker = "CANDIDATE-LEAK-MARKER-88421::do-not-render";
  return {
    schemaVersion: "omds.interpretation-validation.v1",
    valid: false,
    attempt: 2,
    calculationDigest: "sha256:facts-only-safety",
    errors: [{ code: "REPORT_SCHEMA_INVALID", path: "/", message: "Report validation failed." }],
    // Simulated leak: a raw rejected candidate attached under a field this
    // renderer must never read.
    report: { centralFinding: candidateMarker, note: candidateMarker },
    candidateMarker,
    fallback: {
      schemaVersion: "inner-lens.facts-only-report.v1",
      subjectLabel: "Khách kiểm thử",
      system: "ziwei",
      language: "vi",
      calculationSchemaVersion: "omds.ziwei-profile.v1",
      calculationDigest: "sha256:facts-only-safety",
      schoolProfileId: "ziwei.school.zhongzhou.v1",
      timeBasis: null,
      inputConfidence: "D",
      canonicalFactGroups: [{
        temporalLayer: "natal",
        facts: [{
          evidenceId: "evidence-1",
          factPath: "palaces[0].majorStarIds",
          canonicalIds: ["ziwei.star.ziwei.v1"],
          provenanceRef: "canonical-result",
        }],
      }],
      validationLimitations: ["INTERPRETATION_REPORT_INVALID", "TIME_BASIS_NOT_CANONICAL"],
    },
    nextAction: "render-facts-only" as const,
    candidateMarker,
  };
}

function repairFixture() {
  return {
    schemaVersion: "omds.interpretation-validation.v1",
    valid: false,
    attempt: 1,
    calculationDigest: "sha256:repair",
    errors: [{ code: "REPORT_SCHEMA_INVALID", path: "/", message: "Report validation failed." }],
    nextAction: "repair-once" as const,
  };
}

function renderDocument(output: unknown, locale: "vi" | "en") {
  const html = renderInterpretationReport(output, locale);
  return new JSDOM(html).window.document;
}

describe("renderInterpretationReport", () => {
  it.each(["vi", "en"] as const)("renders a complete accessible %s report", (locale) => {
    const document = renderDocument(validatedOutputFixture(), locale);

    expect(document.querySelector("main")).not.toBeNull();
    expect(document.querySelectorAll("[data-evidence-ref]").length).toBeGreaterThan(0);
    expect(document.querySelectorAll("button").length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toContain("undefined");
  });

  it("never renders invalid candidate prose in fallback mode", () => {
    const html = renderInterpretationReport(invalidAttemptTwoFixture(), "vi");

    expect(html).not.toContain(invalidAttemptTwoFixture().candidateMarker);
    expect(html).toContain("Chỉ hiển thị dữ kiện đã xác minh");
  });

  it("renders the same safety banner in English chrome without translating it into a different string", () => {
    const html = renderInterpretationReport(invalidAttemptTwoFixture(), "en");

    expect(html).not.toContain(invalidAttemptTwoFixture().candidateMarker);
    expect(html).toContain("Only verified facts are shown.");
  });

  it("preserves the facts-only fallback's user-supplied subject label exactly, as inert text", () => {
    const document = renderDocument(invalidAttemptTwoFixture(), "vi");

    expect(document.body.textContent).toContain("Khách kiểm thử");
    expect(document.querySelectorAll("[data-evidence-ref]").length).toBe(1);
  });

  it("controls UI chrome from the locale parameter, independent of the report's own embedded language", () => {
    const fixture = validatedOutputFixture();
    // The fixture's own readingContract.language is "vi"; ask for English chrome anyway.
    const document = renderDocument(fixture, "en");

    expect(document.querySelector("h1")?.textContent).toBe("Validated interpretation report");
    expect(document.body.textContent).not.toContain("Cơ sở và giới hạn");
    expect(document.documentElement.lang).toBe("en");
  });

  it("shows a bounded neutral status for repair-once, with no claim markup", () => {
    const document = renderDocument(repairFixture(), "vi");

    expect(document.querySelector("[data-state='repair']")).not.toBeNull();
    expect(document.body.textContent).toContain("Báo cáo cần được sửa một lần");
    expect(document.querySelector("[data-claim-id]")).toBeNull();
  });

  it("fails closed to a bounded unavailable state for a malformed or unrecognized payload", () => {
    for (const bad of [null, undefined, "hello", 42, {}, { nextAction: "hostile" }]) {
      const document = renderDocument(bad, "vi");
      expect(document.querySelector("[data-state='unavailable']")).not.toBeNull();
      expect(document.querySelector("[data-claim-id]")).toBeNull();
    }
  });

  it("keeps malicious claim text and fallback labels inert -- escaped text, never parsed markup", () => {
    const malicious = validatedOutputFixture() as { validatedReport: Record<string, unknown> };
    (malicious.validatedReport.structuralDiagnosis as Array<Record<string, unknown>>)[0]!.centralFinding =
      "<img src=x onerror=alert(1)>";
    (malicious.validatedReport as Record<string, unknown>).limitations = ["<script>window.pwned=true</script>"];

    const document = renderDocument(malicious, "vi");

    expect(document.body.textContent).toContain("<img src=x onerror=alert(1)>");
    expect(document.body.textContent).toContain("<script>window.pwned=true</script>");
    expect(document.querySelector("img")).toBeNull();
    expect(document.querySelector("main script")).toBeNull();
  });

  it("shows the validation status and calculation digest for a validated report", () => {
    const document = renderDocument(validatedOutputFixture(), "vi");

    expect(document.body.textContent).toContain("Đã xác thực");
    expect(document.body.textContent).toContain("sha256:validated-ziwei-v2-fixture");
  });

  it("renders exactly one data-evidence-ref per supporting/counter evidence reference", () => {
    const fixture = validatedOutputFixture() as { validatedReport: Record<string, unknown> };
    const blocks = [
      ...(fixture.validatedReport.structuralDiagnosis as Array<Record<string, unknown>>),
      ...(fixture.validatedReport.domainAnalysis as Array<Record<string, unknown>>),
    ];
    const expectedCount = blocks.reduce((total, block) => {
      const supporting = (block.supportingEvidence as unknown[]).length;
      const counter = (block.counterEvidence as unknown[]).length;
      return total + supporting + counter;
    }, 0);

    const document = renderDocument(fixture, "vi");

    expect(document.querySelectorAll("[data-evidence-ref]").length).toBe(expectedCount);
  });

  it("uses only safe local-only markup: no remote scripts, network calls, or storage APIs", () => {
    const html = renderInterpretationReport(validatedOutputFixture(), "vi");

    expect(html).not.toContain("innerHTML");
    for (const forbidden of [
      "fetch(", "XMLHttpRequest", "WebSocket", "EventSource", "sendBeacon", "localStorage",
      "sessionStorage", "document.cookie", "eval(", "import(", "<script src=", "<link",
    ]) expect(html).not.toContain(forbidden);
  });

  it("normalizes an unrecognized locale to the vi default rather than throwing", () => {
    const document = renderDocument(validatedOutputFixture(), "fr" as never);

    expect(document.documentElement.lang).toBe("vi");
    expect(document.body.textContent).toContain("Báo cáo diễn giải đã xác thực");
  });
});

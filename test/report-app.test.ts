import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";

import {
  interpretationValidationResultSchema,
} from "../src/tools/validate-interpretation-report.js";
import {
  createReportViewModel,
} from "../src/presentation/report-view-model.js";
import {
  renderReportAppHtml,
} from "../src/presentation/report-app.js";
import type { InterpretationValidationResultV1 } from "../src/interpretation/runtime/contracts.js";

const fixture = JSON.parse(readFileSync(
  new URL("./fixtures/reports/validated-ziwei-v2.json", import.meta.url),
  "utf8",
)) as unknown;
const validatedFixture = interpretationValidationResultSchema.parse(fixture) as InterpretationValidationResultV1;

function factsOnlyFixture(language: "vi" | "en" = "vi"): InterpretationValidationResultV1 {
  return interpretationValidationResultSchema.parse({
    schemaVersion: "omds.interpretation-validation.v1",
    valid: false,
    attempt: 2,
    calculationDigest: "sha256:facts-only",
    errors: [{ code: "REPORT_SCHEMA_INVALID", path: "/", message: "Report validation failed." }],
    fallback: {
      schemaVersion: "inner-lens.facts-only-report.v1",
      subjectLabel: "Nguyễn <img src=x onerror=alert(1)>",
      system: "ziwei",
      language,
      calculationSchemaVersion: "omds.ziwei-profile.v1",
      calculationDigest: "sha256:facts-only",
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
    nextAction: "render-facts-only",
  }) as InterpretationValidationResultV1;
}

function repairFixture(): InterpretationValidationResultV1 {
  return interpretationValidationResultSchema.parse({
    schemaVersion: "omds.interpretation-validation.v1",
    valid: false,
    attempt: 1,
    calculationDigest: "sha256:repair",
    errors: [{ code: "REPORT_SCHEMA_INVALID", path: "/", message: "Report validation failed." }],
    nextAction: "repair-once",
  }) as InterpretationValidationResultV1;
}

async function renderedRoot(toolOutput: unknown) {
  return (await renderedDom(toolOutput)).window.document.getElementById("root")!;
}

async function renderedDom(toolOutput: unknown) {
  return new JSDOM(renderReportAppHtml(), {
    runScripts: "dangerously",
    beforeParse(window) {
      (window as unknown as { openai: unknown }).openai = { toolOutput };
    },
  });
}

describe("authoritative report view model", () => {
  it("parses the complete fixture and maps every validated section without changing claim text", () => {
    const viewModel = createReportViewModel(validatedFixture);

    expect(viewModel).toMatchObject({ state: "validated", language: "vi" });
    if (viewModel.state !== "validated") throw new Error("expected validated view model");
    expect(viewModel.header.schemaVersion).toBe("inner-lens.interpretation-report.v2");
    expect(viewModel.structuralDiagnosis).toHaveLength(1);
    expect(viewModel.domainAnalysis).toHaveLength(1);
    expect(viewModel.timeline).toHaveLength(1);
    expect(viewModel.scenarios).toHaveLength(3);
    expect(viewModel.recommendations).toHaveLength(3);
    expect(viewModel.structuralDiagnosis[0]!.centralFinding).toBe(
      validatedFixture.valid && "validatedReport" in validatedFixture
        ? validatedFixture.validatedReport.structuralDiagnosis[0]!.centralFinding
        : "",
    );
  });

  it("maps facts-only language only from the authoritative fallback field", () => {
    expect(createReportViewModel(factsOnlyFixture("en"))).toMatchObject({
      state: "facts-only",
      language: "en",
    });
  });

  it("returns a neutral no-report state for repair-once", () => {
    expect(createReportViewModel(repairFixture())).toEqual({ state: "repair" });
  });

  it("rejects both, neither, and action/payload mismatches even across a typed call boundary", () => {
    const valid = structuredClone(validatedFixture) as Record<string, unknown>;
    expect(() => createReportViewModel({ ...valid, fallback: factsOnlyFixture().fallback } as never)).toThrow();
    const { validatedReport: _report, ...neither } = valid;
    expect(() => createReportViewModel(neither as never)).toThrow();
    expect(() => createReportViewModel({ ...valid, nextAction: "render-facts-only" } as never)).toThrow();
  });
});

describe("authoritative report app", () => {
  it("renders validated sections, exactly three actions, claim IDs, and evidence audit details", async () => {
    const root = await renderedRoot(validatedFixture);

    expect(root.textContent).toContain("Cơ sở và giới hạn");
    expect(root.querySelectorAll("[data-claim-id]")).toHaveLength(2);
    expect(root.querySelectorAll("[data-section='actions'] article")).toHaveLength(3);
    expect(root.querySelectorAll("details[data-evidence-id]")).toHaveLength(3);
    expect(root.querySelector("[data-section='structural-diagnosis']")).not.toBeNull();
    expect(root.querySelector("[data-section='domain-analysis']")).not.toBeNull();
    expect(root.querySelector("[data-section='timeline']")).not.toBeNull();
    expect(root.querySelector("[data-section='scenarios']")).not.toBeNull();
    expect(root.querySelector("[data-section='limitations'] .badge.limit")).not.toBeNull();
    expect(root.textContent).not.toContain("probability");
  });

  it("renders an honest validated limitations-only report with actions explicitly unavailable", async () => {
    const limitationsOnly = structuredClone(validatedFixture) as any;
    limitationsOnly.validatedReport.structuralDiagnosis = [];
    limitationsOnly.validatedReport.domainAnalysis = [];
    limitationsOnly.validatedReport.timeline = [];
    limitationsOnly.validatedReport.scenarios = [];
    limitationsOnly.validatedReport.recommendations = [];
    limitationsOnly.validatedReport.limitations = ["No active reviewed claim is available."];
    const root = await renderedRoot(interpretationValidationResultSchema.parse(limitationsOnly));

    expect(root.textContent).toContain("Cơ sở và giới hạn");
    expect(root.querySelector("[data-section='actions'] .badge.limit")?.textContent).toBe("Không khả dụng");
    expect(root.querySelectorAll("[data-section='actions'] article")).toHaveLength(0);
    for (const section of ["structural-diagnosis", "domain-analysis", "timeline", "scenarios"]) {
      expect(root.querySelector(`[data-section='${section}'] .badge.limit`)?.textContent).toBe("Không khả dụng");
    }
  });

  it("renders the complete validated reading-contract header structurally", async () => {
    const root = await renderedRoot(validatedFixture);
    const header = root.querySelector(".hero")!;

    expect(header.textContent).toContain("natal");
    expect(header.textContent).toContain("career");
    expect(header.textContent).toContain("vi");
    expect(header.textContent).toContain("Không có mục tiêu thời gian");
    expect(header.textContent).toContain("inner-lens.interpretation-report.v2");
  });

  it.each([
    ["wrong result schema", (value: any) => { value.schemaVersion = "hostile.v9"; }],
    ["impossible attempt", (value: any) => { value.attempt = 99; }],
    ["nonempty valid errors", (value: any) => { value.errors = [{ code: "STALE", path: "/", message: "stale" }]; }],
    ["stale candidate payload", (value: any) => { value.report = { centralFinding: "STALE-CANDIDATE" }; }],
    ["duplicate material claim IDs", (value: any) => {
      value.validatedReport.domainAnalysis[0].claimId = value.validatedReport.structuralDiagnosis[0].claimId;
    }],
    ["unexpected nested report key", (value: any) => { value.validatedReport.timeline[0].unexpected = "STALE"; }],
    ["invalid target-period semantics", (value: any) => {
      value.validatedReport.readingContract.targetPeriod = {
        start: "2026-02-30",
        end: "2026-02-30",
        granularity: "daily",
      };
    }],
    ["unresolved rendered claim link", (value: any) => {
      value.validatedReport.recommendations[0].evidenceClaimIds = ["missing-claim"];
    }],
  ])("fails closed in the actual widget for %s", async (_label, mutate) => {
    const invalid = structuredClone(validatedFixture) as any;
    mutate(invalid);
    const root = await renderedRoot(invalid);

    expect(root.textContent).toContain("Report unavailable");
    expect(root.querySelector("[data-claim-id]")).toBeNull();
    expect(root.querySelector("[data-section='facts']")).toBeNull();
    expect(root.textContent).not.toContain("STALE-CANDIDATE");
  });

  it("fails closed on malformed facts-only structure", async () => {
    const invalid = structuredClone(factsOnlyFixture()) as any;
    invalid.fallback.canonicalFactGroups[0].facts[0].unexpected = "STALE-FALLBACK";
    const root = await renderedRoot(invalid);

    expect(root.textContent).toContain("Report unavailable");
    expect(root.querySelector("[data-section='facts']")).toBeNull();
    expect(root.textContent).not.toContain("STALE-FALLBACK");
  });

  it("clears prior claims when openai:set_globals delivers an invalid payload", async () => {
    const dom = await renderedDom(validatedFixture);
    const root = dom.window.document.getElementById("root")!;
    expect(root.querySelectorAll("[data-claim-id]")).toHaveLength(2);
    const invalid = structuredClone(validatedFixture) as any;
    invalid.schemaVersion = "hostile.v9";

    dom.window.dispatchEvent(new dom.window.CustomEvent("openai:set_globals", {
      detail: { globals: { toolOutput: invalid } },
    }));

    expect(root.textContent).toContain("Report unavailable");
    expect(root.querySelector("[data-claim-id]")).toBeNull();
  });

  it("renders facts only with no interpretation, timeline, scenario, or action sections", async () => {
    const root = await renderedRoot(factsOnlyFixture());

    expect(root.textContent).toContain("Chỉ hiển thị dữ kiện đã tính");
    expect(root.querySelector("[data-section='facts']")).not.toBeNull();
    for (const section of ["structural-diagnosis", "domain-analysis", "timeline", "scenarios", "actions"]) {
      expect(root.querySelector(`[data-section='${section}']`)).toBeNull();
    }
  });

  it("uses the authoritative English language for report and facts-only labels", async () => {
    const englishReport = structuredClone(validatedFixture) as any;
    englishReport.validatedReport.readingContract.language = "en";
    const [reportRoot, fallbackRoot] = await Promise.all([
      renderedRoot(interpretationValidationResultSchema.parse(englishReport)),
      renderedRoot(factsOnlyFixture("en")),
    ]);

    expect(reportRoot.textContent).toContain("Basis and limitations");
    expect(fallbackRoot.textContent).toContain("Calculated facts only");
    expect(reportRoot.textContent).not.toContain("Cơ sở và giới hạn");
    expect(fallbackRoot.textContent).not.toContain("Chỉ hiển thị dữ kiện đã tính");
  });

  it("keeps malicious labels and validated claim markup inert text", async () => {
    const malicious = structuredClone(validatedFixture) as any;
    malicious.validatedReport.structuralDiagnosis[0].centralFinding = "<img src=x onerror=alert(1)>";
    malicious.validatedReport.limitations = ["<script>window.pwned=true</script>"];
    const root = await renderedRoot(interpretationValidationResultSchema.parse(malicious));
    const fallbackRoot = await renderedRoot(factsOnlyFixture());

    expect(root.textContent).toContain("<img src=x onerror=alert(1)>");
    expect(root.textContent).toContain("<script>window.pwned=true</script>");
    expect(root.querySelector("img")).toBeNull();
    expect(root.querySelector("script")).toBeNull();
    expect(fallbackRoot.textContent).toContain("Nguyễn <img src=x onerror=alert(1)>");
    expect(fallbackRoot.querySelector("img")).toBeNull();
  });

  it("wraps 100k-character schema-valid text without allowing dynamic blocks to widen the layout", async () => {
    const longText = "A".repeat(100_000);
    const longReport = structuredClone(validatedFixture) as any;
    longReport.validatedReport.structuralDiagnosis[0].centralFinding = longText;
    longReport.validatedReport.limitations = [longText];
    const dom = await renderedDom(interpretationValidationResultSchema.parse(longReport));
    const root = dom.window.document.getElementById("root")!;
    const claim = root.querySelector("[data-claim-id]")!;
    const style = dom.window.getComputedStyle(claim);

    expect(root.textContent).toContain(longText);
    expect(style.minWidth).toBe("0");
    expect(style.maxWidth).toBe("100%");
    expect(style.overflowWrap).toBe("anywhere");
    expect(style.wordBreak).toBe("break-word");
  });

  it("shows only a bounded neutral status for repair-once", async () => {
    const root = await renderedRoot(repairFixture());

    expect(root.textContent).toContain("Báo cáo cần được sửa một lần");
    expect(root.querySelector("[data-state='repair']")).not.toBeNull();
    expect(root.querySelector("[data-claim-id]")).toBeNull();
    expect(root.querySelector("[data-section='facts']")).toBeNull();
  });

  it("uses safe local-only browser APIs", () => {
    const html = renderReportAppHtml();
    expect(html).not.toContain("innerHTML");
    for (const forbidden of [
      "fetch(", "XMLHttpRequest", "WebSocket", "EventSource", "sendBeacon", "localStorage",
      "sessionStorage", "document.cookie", "eval(", "import(", "<script src=", "<link",
    ]) expect(html).not.toContain(forbidden);
  });
});

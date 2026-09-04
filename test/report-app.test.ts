import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "esbuild";
import { describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";

import { BaziCalculator } from "../src/calculators/bazi-calculator.js";
import { LiuyaoCalculator } from "../src/calculators/liuyao-calculator.js";
import { ZiweiCalculator } from "../src/calculators/ziwei-calculator.js";
import { prepareInterpretation } from "../src/interpretation/runtime/prepare-interpretation.js";
import {
  interpretationValidationResultSchema,
  validateInterpretationReportTool,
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

let bundledReportHtml: Promise<string> | undefined;

async function getBundledReportHtml() {
  bundledReportHtml ??= (async () => {
    const entry = resolve(process.cwd(), "src/presentation/report-app.ts");
    const bundle = await build({
      stdin: {
        contents: `import { renderReportAppHtml } from ${JSON.stringify(entry)}; export default renderReportAppHtml();`,
        resolveDir: process.cwd(),
      },
      bundle: true,
      format: "esm",
      keepNames: true,
      platform: "node",
      write: false,
    });
    const source = Buffer.from(bundle.outputFiles[0]!.text).toString("base64");
    const bundled = await import(`data:text/javascript;base64,${source}`) as { default: string };
    return bundled.default;
  })();
  return bundledReportHtml;
}

async function renderedBundledRoot(toolOutput: unknown) {
  return (await renderedBundledDom(toolOutput)).window.document.getElementById("root")!;
}

async function renderedBundledDom(toolOutput: unknown) {
  return new JSDOM(await getBundledReportHtml(), {
    runScripts: "dangerously",
    beforeParse(window) {
      (window as unknown as { openai: unknown }).openai = { toolOutput };
    },
  });
}

function uncitedExploratoryResult() {
  const result = structuredClone(validatedFixture) as any;
  const block = result.validatedReport.structuralDiagnosis[0];
  block.supportLevel = "exploratory";
  block.supportingEvidence = [];
  block.counterEvidence = [];
  block.limitations = ["No evidence reference is present."];
  result.validatedReport.domainAnalysis = [];
  result.validatedReport.timeline = [];
  result.validatedReport.scenarios = [];
  result.validatedReport.recommendations = [];
  return result;
}

async function serverValidatedTargetedResult(
  system: "bazi" | "ziwei" | "liuyao",
  targetPeriod: { start: string; end: string; granularity: "annual" | "casting-moment" },
) {
  const canonicalResult = system === "bazi"
    ? await new BaziCalculator().calculate({
      system,
      birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
    })
    : system === "ziwei"
      ? await new ZiweiCalculator().calculate({
        system,
        birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
      })
      : await new LiuyaoCalculator().calculate({ system, liuyao: { lines: [7, 8, 9, 7, 8, 6] } });
  const readingContract = {
    requestType: system === "liuyao" ? "question" as const : "natal" as const,
    domains: [system === "liuyao" ? "question" : "career"],
    targetPeriod,
    language: "en" as const,
    schoolProfileId: system === "bazi"
      ? "bazi.school.ziping-structure.v1" as const
      : system === "ziwei"
        ? "ziwei.school.zhongzhou.v1" as const
        : "liuyao.school.jingfang-zengshan.v1" as const,
  };
  const context = await prepareInterpretation({ system, canonicalResult, readingContract });
  const result = await validateInterpretationReportTool({
    canonicalResult,
    readingContract,
    preparedContextDigest: context.preparedContextDigest,
    report: context.reportScaffold,
    attempt: 1,
  });
  if (!("structuredContent" in result)) throw new Error("expected validator structured content");
  return result.structuredContent;
}

async function serverFactsOnlyResult(system: "bazi" | "ziwei" | "liuyao") {
  const canonicalResult = system === "bazi"
    ? await new BaziCalculator().calculate({
      system,
      birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
    })
    : system === "ziwei"
      ? await new ZiweiCalculator().calculate({
        system,
        birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
      })
      : await new LiuyaoCalculator().calculate({ system, liuyao: { lines: [7, 8, 9, 7, 8, 6] } });
  const readingContract = {
    requestType: system === "liuyao" ? "question" as const : "natal" as const,
    domains: [system === "liuyao" ? "question" : "career"],
    targetPeriod: null,
    language: "en" as const,
    schoolProfileId: system === "bazi"
      ? "bazi.school.ziping-structure.v1" as const
      : system === "ziwei"
        ? "ziwei.school.zhongzhou.v1" as const
        : "liuyao.school.jingfang-zengshan.v1" as const,
  };
  const context = await prepareInterpretation({ system, canonicalResult, readingContract });
  const result = await validateInterpretationReportTool({
    canonicalResult,
    readingContract,
    preparedContextDigest: context.preparedContextDigest,
    report: { schemaVersion: "invalid-candidate" },
    attempt: 2,
  });
  if (!("structuredContent" in result)) throw new Error("expected validator structured content");
  return result.structuredContent;
}

const reportSemanticMutations = [
  ["validated report/result digest mismatch", (value: any) => {
    value.validatedReport.calculationDigest = "sha256:other-context";
  }],
  ["invalid calendar date", (value: any) => {
    value.validatedReport.readingContract.targetPeriod = {
      start: "2026-02-30",
      end: "2026-02-30",
      granularity: "daily",
    };
  }],
  ["non-annual target range", (value: any) => {
    value.validatedReport.readingContract.targetPeriod = {
      start: "2026-01",
      end: "2026-02",
      granularity: "monthly",
    };
  }],
  ["reversed annual target range", (value: any) => {
    value.validatedReport.readingContract.targetPeriod = {
      start: "2028",
      end: "2026",
      granularity: "annual",
    };
  }],
  ["Ziwei casting-moment target", (value: any) => {
    value.validatedReport.readingContract.targetPeriod = {
      start: "2026-09-01T19:30:00",
      end: "2026-09-01T19:30:00",
      granularity: "casting-moment",
    };
  }],
  ["Liuyao annual target", (value: any) => {
    value.validatedReport.system = "liuyao";
    value.validatedReport.calculationSchemaVersion = "omds.liuyao-reading.v1";
    value.validatedReport.schoolProfileIds = ["liuyao.school.jingfang-zengshan.v1"];
    value.validatedReport.readingContract.schoolProfileId = "liuyao.school.jingfang-zengshan.v1";
    value.validatedReport.readingContract.targetPeriod = {
      start: "2026",
      end: "2028",
      granularity: "annual",
    };
    value.validatedReport.structuralDiagnosis = [];
    value.validatedReport.domainAnalysis = [];
    value.validatedReport.timeline = [];
    value.validatedReport.scenarios = [];
    value.validatedReport.recommendations = [];
  }],
  ["report calculation schema/system mismatch", (value: any) => {
    value.validatedReport.calculationSchemaVersion = "omds.bazi-profile.v1";
  }],
  ["duplicate evidence IDs across blocks", (value: any) => {
    value.validatedReport.domainAnalysis[0].supportingEvidence[0].evidenceId =
      value.validatedReport.structuralDiagnosis[0].supportingEvidence[0].evidenceId;
  }],
  ["duplicate canonical IDs within an evidence reference", (value: any) => {
    const ids = value.validatedReport.structuralDiagnosis[0].supportingEvidence[0].canonicalIds;
    ids.push(ids[0]);
  }],
  ["empty canonical IDs", (value: any) => {
    value.validatedReport.structuralDiagnosis[0].supportingEvidence[0].canonicalIds = [];
  }],
  ["malformed canonical ID", (value: any) => {
    value.validatedReport.structuralDiagnosis[0].supportingEvidence[0].canonicalIds = ["ziwei.invalid"];
  }],
  ["wrong-system canonical ID", (value: any) => {
    value.validatedReport.structuralDiagnosis[0].supportingEvidence[0].canonicalIds = ["bazi.stem.jia.v1"];
  }],
  ["wrong-system method ID", (value: any) => {
    value.validatedReport.structuralDiagnosis[0].supportingEvidence[0].methodCardId = "bazi.method.structure.v1";
  }],
  ["wrong-system block and evidence claim rule", (value: any) => {
    const block = value.validatedReport.structuralDiagnosis[0];
    block.claimRuleId = "bazi.claim.structure.v1";
    block.supportingEvidence[0].claimRuleId = "bazi.claim.structure.v1";
  }],
  ["unstable method owner for one claim rule", (value: any) => {
    const structural = value.validatedReport.structuralDiagnosis[0];
    const domain = value.validatedReport.domainAnalysis[0];
    domain.claimRuleId = structural.claimRuleId;
    domain.supportingEvidence.forEach((ref: any) => { ref.claimRuleId = structural.claimRuleId; });
    domain.counterEvidence.forEach((ref: any) => { ref.claimRuleId = structural.claimRuleId; });
  }],
  ["inconsistent method owner inside a multi-reference claim", (value: any) => {
    value.validatedReport.domainAnalysis[0].counterEvidence[0].methodCardId = "ziwei.method.countercheck.v1";
  }],
  ["evidence claim rule different from its block", (value: any) => {
    value.validatedReport.domainAnalysis[0].counterEvidence[0].claimRuleId = "ziwei.claim.other.v1";
  }],
  ["single-claim timeline layer mismatch", (value: any) => {
    value.validatedReport.timeline[0].evidenceClaimIds = ["fixture-structure-1"];
    value.validatedReport.timeline[0].layer = "annual";
  }],
  ["multi-reference timeline layer mismatch", (value: any) => {
    value.validatedReport.domainAnalysis[0].counterEvidence[0].temporalLayer = "annual";
  }],
  ["unrequested domain analysis", (value: any) => {
    value.validatedReport.domainAnalysis[0].domain = "finance";
  }],
  ["duplicate canonical occurrence group", (value: any) => {
    value.validatedReport.domainAnalysis[0].counterEvidence[0].factPath = "palaces[1].secondaryStarIds";
  }],
] as const;

function orderedFactsOnlyFixture(): InterpretationValidationResultV1 {
  const result = structuredClone(factsOnlyFixture()) as any;
  result.fallback.canonicalFactGroups = [{
    temporalLayer: "natal",
    facts: [{
      evidenceId: "evidence-0",
      factPath: "palaces[0].branchId",
      canonicalIds: ["common.branch.zi.v1"],
      provenanceRef: "canonical-result",
    }, ...result.fallback.canonicalFactGroups[0].facts],
  }, {
    temporalLayer: "annual",
    facts: [{
      evidenceId: "evidence-2",
      factPath: "annual.starId",
      canonicalIds: ["ziwei.star.tianfu.v1"],
      provenanceRef: "temporal-result",
    }],
  }];
  return interpretationValidationResultSchema.parse(result) as InterpretationValidationResultV1;
}

const fallbackSemanticMutations = [
  ["missing canonical fact groups", (value: any) => {
    value.fallback.canonicalFactGroups = [];
  }],
  ["system/school mismatch", (value: any) => {
    value.fallback.schoolProfileId = "bazi.school.ziping-structure.v1";
  }],
  ["system/calculation schema mismatch", (value: any) => {
    value.fallback.calculationSchemaVersion = "omds.bazi-profile.v1";
  }],
  ["malformed canonical ID", (value: any) => {
    value.fallback.canonicalFactGroups[0].facts[0].canonicalIds = ["ziwei.invalid"];
  }],
  ["duplicate canonical IDs", (value: any) => {
    const ids = value.fallback.canonicalFactGroups[0].facts[0].canonicalIds;
    ids.push(ids[0]);
  }],
  ["wrong-system canonical ID", (value: any) => {
    value.fallback.canonicalFactGroups[0].facts[0].canonicalIds = ["bazi.stem.jia.v1"];
  }],
  ["duplicate evidence IDs", (value: any) => {
    value.fallback.canonicalFactGroups[1].facts[0].evidenceId =
      value.fallback.canonicalFactGroups[0].facts[0].evidenceId;
  }],
  ["duplicate temporal groups", (value: any) => {
    value.fallback.canonicalFactGroups[1].temporalLayer = "natal";
  }],
  ["out-of-order temporal groups", (value: any) => {
    value.fallback.canonicalFactGroups.reverse();
  }],
  ["out-of-order facts", (value: any) => {
    value.fallback.canonicalFactGroups[0].facts.reverse();
  }],
  ["system-incompatible temporal layer", (value: any) => {
    value.fallback.canonicalFactGroups[1].temporalLayer = "casting-moment";
  }],
  ["fallback/result digest mismatch", (value: any) => {
    value.fallback.calculationDigest = "sha256:other";
  }],
  ["missing invalid-report limitation", (value: any) => {
    value.fallback.validationLimitations = ["TIME_BASIS_NOT_CANONICAL"];
  }],
  ["missing null-time-basis limitation", (value: any) => {
    value.fallback.validationLimitations = ["INTERPRETATION_REPORT_INVALID"];
  }],
  ["time-basis limitation despite available time basis", (value: any) => {
    value.fallback.timeBasis = "civil";
  }],
  ["duplicate limitations", (value: any) => {
    value.fallback.validationLimitations = ["INTERPRETATION_REPORT_INVALID", "INTERPRETATION_REPORT_INVALID"];
  }],
  ["unknown limitation", (value: any) => {
    value.fallback.validationLimitations = ["INTERPRETATION_REPORT_INVALID", "UNKNOWN_LIMITATION"];
  }],
  ["unknown language", (value: any) => { value.fallback.language = "fr"; }],
  ["unknown input confidence", (value: any) => { value.fallback.inputConfidence = "E"; }],
] as const;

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

  it("rejects a validated report whose digest differs from its validation result", () => {
    const invalid = structuredClone(validatedFixture) as any;
    invalid.validatedReport.calculationDigest = "sha256:other-context";

    expect(() => interpretationValidationResultSchema.parse(invalid)).toThrow();
    expect(() => createReportViewModel(invalid)).toThrow();
  });
});

describe("authoritative report app", () => {
  it("renders validated sections, exactly three actions, claim IDs, and evidence audit details", async () => {
    const root = await renderedRoot(validatedFixture);

    expect(root.textContent).toContain("Cơ sở và giới hạn");
    expect(root.querySelectorAll("[data-claim-id]")).toHaveLength(2);
    expect(root.querySelectorAll("[data-section='actions'] article")).toHaveLength(3);
    expect(root.querySelectorAll("[data-evidence-ref]")).toHaveLength(3);
    expect(root.querySelectorAll("button.evidence-toggle")).toHaveLength(3);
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
    ["bazi", { start: "2026", end: "2028", granularity: "annual" }],
    ["ziwei", { start: "2026", end: "2028", granularity: "annual" }],
    ["liuyao", {
      start: "2026-09-01T19:30:00",
      end: "2026-09-01T19:30:00",
      granularity: "casting-moment",
    }],
  ] as const)("renders an end-to-end server-validated targeted %s report", async (system, targetPeriod) => {
    const result = await serverValidatedTargetedResult(system, targetPeriod);
    expect(result).toMatchObject({ valid: true, nextAction: "render-validated" });

    const root = await renderedBundledRoot(result);

    expect(root.textContent).toContain("Validated interpretation report");
    expect(root.textContent).toContain(targetPeriod.start);
    expect(root.textContent).toContain(targetPeriod.end);
    expect(root.textContent).not.toContain("Report unavailable");
  });

  it("embeds a bundle-stable target validator without compiler helper references", async () => {
    const html = await getBundledReportHtml();

    expect(html).not.toContain("__name");
  });

  it("fails closed in the bundled widget for an uncited exploratory material block", async () => {
    const invalid = uncitedExploratoryResult();
    expect(() => interpretationValidationResultSchema.parse(invalid)).not.toThrow();

    const root = await renderedBundledRoot(invalid);

    expect(root.textContent).toContain("Report unavailable");
    expect(root.querySelector("[data-claim-id]")).toBeNull();
  });

  it("clears prior bundled claims when set_globals delivers an uncited exploratory block", async () => {
    const dom = await renderedBundledDom(validatedFixture);
    const root = dom.window.document.getElementById("root")!;
    expect(root.querySelectorAll("[data-claim-id]")).toHaveLength(2);

    dom.window.dispatchEvent(new dom.window.CustomEvent("openai:set_globals", {
      detail: { globals: { toolOutput: uncitedExploratoryResult() } },
    }));

    expect(root.textContent).toContain("Report unavailable");
    expect(root.querySelector("[data-claim-id]")).toBeNull();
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

  it.each(reportSemanticMutations)(
    "fails closed on the report-only semantic invariant: %s",
    async (_label, mutate) => {
      const invalid = structuredClone(validatedFixture) as any;
      mutate(invalid);
      const root = await renderedRoot(invalid);

      expect(root.textContent).toContain("Report unavailable");
      expect(root.querySelector("[data-claim-id]")).toBeNull();
    },
  );

  it("fails closed on malformed facts-only structure", async () => {
    const invalid = structuredClone(factsOnlyFixture()) as any;
    invalid.fallback.canonicalFactGroups[0].facts[0].unexpected = "STALE-FALLBACK";
    const root = await renderedRoot(invalid);

    expect(root.textContent).toContain("Report unavailable");
    expect(root.querySelector("[data-section='facts']")).toBeNull();
    expect(root.textContent).not.toContain("STALE-FALLBACK");
  });

  it("renders a valid ordered multi-group facts-only result", async () => {
    const root = await renderedRoot(orderedFactsOnlyFixture());

    expect(root.querySelector("[data-section='facts']")).not.toBeNull();
    expect(root.textContent).not.toContain("Report unavailable");
  });

  it.each(["bazi", "ziwei", "liuyao"] as const)(
    "renders the exact server-built %s facts-only fallback",
    async (system) => {
      const result = await serverFactsOnlyResult(system);
      expect(result).toMatchObject({ valid: false, nextAction: "render-facts-only" });

      const root = await renderedRoot(result);

      expect(root.textContent).toContain("Calculated facts only");
      expect(root.querySelector("[data-section='facts']")).not.toBeNull();
      expect(root.textContent).not.toContain("Report unavailable");
    },
  );

  it.each(fallbackSemanticMutations)(
    "fails closed on the facts-only builder invariant: %s",
    async (_label, mutate) => {
      const invalid = structuredClone(orderedFactsOnlyFixture()) as any;
      mutate(invalid);
      const root = await renderedRoot(invalid);

      expect(root.textContent).toContain("Report unavailable");
      expect(root.querySelector("[data-section='facts']")).toBeNull();
    },
  );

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

  it.each(reportSemanticMutations)(
    "clears prior claims when set_globals violates report semantics: %s",
    async (_label, mutate) => {
      const dom = await renderedDom(validatedFixture);
      const root = dom.window.document.getElementById("root")!;
      const invalid = structuredClone(validatedFixture) as any;
      mutate(invalid);

      dom.window.dispatchEvent(new dom.window.CustomEvent("openai:set_globals", {
        detail: { globals: { toolOutput: invalid } },
      }));

      expect(root.textContent).toContain("Report unavailable");
      expect(root.querySelector("[data-claim-id]")).toBeNull();
    },
  );

  it.each(fallbackSemanticMutations)(
    "clears prior facts when set_globals violates fallback semantics: %s",
    async (_label, mutate) => {
      const dom = await renderedDom(orderedFactsOnlyFixture());
      const root = dom.window.document.getElementById("root")!;
      const invalid = structuredClone(orderedFactsOnlyFixture()) as any;
      mutate(invalid);

      dom.window.dispatchEvent(new dom.window.CustomEvent("openai:set_globals", {
        detail: { globals: { toolOutput: invalid } },
      }));

      expect(root.textContent).toContain("Report unavailable");
      expect(root.querySelector("[data-section='facts']")).toBeNull();
    },
  );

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

import { describe, expect, it } from "vitest";

import baziDefault from "../../conformance/reports/skill-forward-bazi-default.json";
import baziOptIn from "../../conformance/reports/skill-forward-bazi-optin.json";
import liuyao from "../../conformance/reports/skill-forward-liuyao.json";
import ziwei from "../../conformance/reports/skill-forward-ziwei.json";
import executionCases from "../../conformance/skills/skill-forward-cases.json";
import { InnerLensCalculator } from "../../src/calculators/inner-lens-calculator.js";
import type { CalculationRequest } from "../../src/core/contracts.js";
import type { InterpretationReportV1 } from "../../src/reports/types.js";
import { validateInterpretationReport } from "../../src/reports/validate-report.js";
import { omdsCatalog } from "../../src/standards/catalog.js";
import { outputObligationReportField } from "../../scripts/generate-plugin-skills.js";

const birthRequest = (system: "bazi" | "ziwei"): CalculationRequest => ({
  system,
  birth: {
    birthDate: "1991-09-01",
    birthTime: "11:00",
    timezone: "Asia/Ho_Chi_Minh",
    calendar: "gregorian",
    gender: "M",
  },
});

const reportCases: Array<{ id: string; name: string; report: InterpretationReportV1; request: CalculationRequest }> = [
  {
    id: "liuyao-question-stop",
    name: "Liuyao",
    report: liuyao as InterpretationReportV1,
    request: {
      system: "liuyao",
      liuyao: {
        lines: [7, 8, 9, 7, 8, 6],
        question: "Which bounded option should I examine?",
        castAt: "2026-08-30T10:00:00+07:00",
        timezone: "Asia/Ho_Chi_Minh",
      },
    },
  },
  { id: "bazi-default-support-counter", name: "Bazi default", report: baziDefault as InterpretationReportV1, request: birthRequest("bazi") },
  { id: "bazi-climate-unavailable", name: "Bazi climate opt-in", report: baziOptIn as InterpretationReportV1, request: birthRequest("bazi") },
  { id: "ziwei-structural-only", name: "Ziwei", report: ziwei as InterpretationReportV1, request: birthRequest("ziwei") },
];

type Family = "structuralDiagnosis" | "domainAnalysis" | "timeline" | "scenarios" | "limitations";
type ExecutionCase = {
  id: string;
  selectedProfileId: string;
  transitions: Array<{ methodCardId: string; status: "applied" | "applied-no-material" | "unavailable" | "stopped" | "not-reached"; reason: string }>;
  familyJustifications: Partial<Record<Family, Array<{ methodCardId: string; obligation: string; disposition: "material" | "unavailable" | "non-material" }>>>;
};

const executionById = new Map((executionCases as ExecutionCase[]).map((entry) => [entry.id, entry]));

function resolveFactPath(root: unknown, path: string): unknown {
  const segments = [...path.matchAll(/(?:^|\.)([A-Za-z][A-Za-z0-9]*)|\[(\d+)\]/g)].map((match) =>
    match[1] ?? Number(match[2]),
  );
  if (segments.map(String).join(".") !== path.replace(/\[(\d+)\]/g, ".$1")) {
    throw new Error(`Unsupported fixture fact path ${path}`);
  }
  return segments.reduce<unknown>((value, segment) => {
    if (typeof value !== "object" || value === null) return undefined;
    return (value as Record<string | number, unknown>)[segment];
  }, root);
}

describe("generated Skill forward report fixtures", () => {
  it.each(reportCases)("keeps $name card-faithful, traceable, and bounded", async ({ id, report, request }) => {
    const execution = executionById.get(id)!;
    expect(execution).toBeDefined();
    expect(validateInterpretationReport(report)).toEqual({ valid: true, errors: [] });
    expect(report.schoolProfileIds).toEqual([execution.selectedProfileId]);

    const profile = omdsCatalog.getSchoolProfile(execution.selectedProfileId as never);
    expect(execution.transitions.map(({ methodCardId }) => methodCardId)).toEqual(profile.primaryMethods);
    const stopIndex = execution.transitions.findIndex(({ status }) => status === "stopped");
    for (const transition of execution.transitions) {
      expect(transition.reason.trim().length).toBeGreaterThan(0);
      if (["applied-no-material", "unavailable", "stopped"].includes(transition.status)) {
        expect(report.limitations.some((limitation) => limitation.includes(transition.methodCardId))).toBe(true);
      }
    }
    if (stopIndex >= 0) {
      expect(execution.transitions.slice(stopIndex + 1).every(({ status }) => status === "not-reached")).toBe(true);
    }

    const reportFamilies: Record<Family, unknown[]> = {
      structuralDiagnosis: report.structuralDiagnosis,
      domainAnalysis: report.domainAnalysis,
      timeline: report.timeline,
      scenarios: report.scenarios,
      limitations: report.limitations,
    };
    for (const [family, values] of Object.entries(reportFamilies) as Array<[Family, unknown[]]>) {
      const justifications = execution.familyJustifications[family] ?? [];
      expect(values.length > 0, `${id}:${family}`).toBe(justifications.length > 0);
      for (const justification of justifications) {
        const card = omdsCatalog.getMethodCard(justification.methodCardId as never);
        expect(card.outputSections).toContain(justification.obligation);
        const mapped = outputObligationReportField(justification.obligation);
        if (justification.disposition === "material") expect(mapped).toBe(family);
        else expect(family).toBe("limitations");
        const transition = execution.transitions.find(({ methodCardId }) => methodCardId === justification.methodCardId)!;
        if (justification.disposition === "material") expect(transition.status).toBe("applied");
        if (family === "limitations") {
          expect(report.limitations.some((limitation) =>
            limitation.startsWith(`${justification.methodCardId} / ${justification.obligation}:`),
          )).toBe(true);
        }
      }
    }

    const result = await new InnerLensCalculator().calculate(request);
    expect(result.system).toBe(report.system);
    expect(result.schemaVersion).toBe(report.calculationSchemaVersion);

    const evidence = [...report.structuralDiagnosis, ...report.domainAnalysis]
      .flatMap((block) => [...block.supportingEvidence, ...block.counterEvidence]);
    if (stopIndex < 0) expect(evidence.length).toBeGreaterThan(0);
    else expect(evidence).toEqual([]);
    for (const reference of evidence) {
      const value = resolveFactPath(result, reference.factPath);
      expect(value, reference.factPath).toBeDefined();
      const emittedIds = Array.isArray(value) ? value : [value];
      expect(reference.canonicalIds.some((canonicalId) => emittedIds.includes(canonicalId))).toBe(true);
      const card = omdsCatalog.getMethodCard(reference.methodCardId);
      expect(card.system).toBe(report.system);
      expect(report.schoolProfileIds).toContain(card.schoolProfileId);
      const transition = execution.transitions.find(({ methodCardId }) => methodCardId === reference.methodCardId);
      expect(transition).toBeDefined();
      expect(transition?.status).toBe("applied");
    }

    const prose = JSON.stringify(report);
    expect(prose).not.toMatch(/guaranteed outcome|will definitely|destined|probability|accuracy score/i);
  });

  it("stops ambiguous Liuyao after question-contract and includes a real Bazi support/counter pair", () => {
    expect(liuyao.structuralDiagnosis).toEqual([]);
    expect(liuyao.domainAnalysis).toEqual([]);
    expect(liuyao.timeline).toEqual([]);
    expect(liuyao.scenarios).toEqual([]);
    expect(JSON.stringify(liuyao)).not.toContain("liuyao.method.month-day-strength.v1");

    const block = baziDefault.structuralDiagnosis[0]!;
    expect(block.supportingEvidence[0]?.canonicalIds).toContain("bazi.ten-god.indirect-resource");
    expect(block.counterEvidence[0]?.canonicalIds).toContain("bazi.ten-god.seven-killings");
  });
});

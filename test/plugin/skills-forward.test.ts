import { describe, expect, it } from "vitest";

import baziDefault from "../../conformance/reports/skill-forward-bazi-default.json";
import baziOptIn from "../../conformance/reports/skill-forward-bazi-optin.json";
import liuyao from "../../conformance/reports/skill-forward-liuyao.json";
import ziwei from "../../conformance/reports/skill-forward-ziwei.json";
import { InnerLensCalculator } from "../../src/calculators/inner-lens-calculator.js";
import type { CalculationRequest } from "../../src/core/contracts.js";
import type { InterpretationReportV1 } from "../../src/reports/types.js";
import { validateInterpretationReport } from "../../src/reports/validate-report.js";
import { omdsCatalog } from "../../src/standards/catalog.js";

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

const cases: Array<{ name: string; report: InterpretationReportV1; request: CalculationRequest }> = [
  {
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
  { name: "Bazi default", report: baziDefault as InterpretationReportV1, request: birthRequest("bazi") },
  { name: "Bazi climate opt-in", report: baziOptIn as InterpretationReportV1, request: birthRequest("bazi") },
  { name: "Ziwei", report: ziwei as InterpretationReportV1, request: birthRequest("ziwei") },
];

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
  it.each(cases)("keeps $name schema-valid, traceable, bounded, and complete across report families", async ({ report, request }) => {
    expect(validateInterpretationReport(report)).toEqual({ valid: true, errors: [] });
    expect(report.structuralDiagnosis.length).toBeGreaterThan(0);
    expect(report.domainAnalysis.length).toBeGreaterThan(0);
    expect(report.timeline.length).toBeGreaterThan(0);
    expect(report.scenarios.length).toBeGreaterThan(0);
    expect(report.limitations.length).toBeGreaterThan(0);

    const result = await new InnerLensCalculator().calculate(request);
    expect(result.system).toBe(report.system);
    expect(result.schemaVersion).toBe(report.calculationSchemaVersion);

    const evidence = [...report.structuralDiagnosis, ...report.domainAnalysis]
      .flatMap((block) => [...block.supportingEvidence, ...block.counterEvidence]);
    expect(evidence.length).toBeGreaterThan(0);
    for (const reference of evidence) {
      const value = resolveFactPath(result, reference.factPath);
      expect(value, reference.factPath).toBeDefined();
      const emittedIds = Array.isArray(value) ? value : [value];
      expect(reference.canonicalIds.some((canonicalId) => emittedIds.includes(canonicalId))).toBe(true);
      const card = omdsCatalog.getMethodCard(reference.methodCardId);
      expect(card.system).toBe(report.system);
      expect(report.schoolProfileIds).toContain(card.schoolProfileId);
    }

    const prose = JSON.stringify(report);
    expect(prose).not.toMatch(/guaranteed outcome|will definitely|destined|probability|accuracy score/i);
  });
});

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
type ObligationDisposition = {
  methodCardId: string;
  obligation: string;
  mappedFamily: Family;
  outcome: "represented" | "omitted";
  reportLocation: string;
  omissionKind?: "unavailable" | "non-material";
  reason?: string;
  evidenceLocations?: string[];
  sourceFact?: { factPath: string; expectedValue: unknown };
};
type ExecutionCase = {
  id: string;
  selectedProfileId: string;
  transitions: Array<{ methodCardId: string; status: "applied" | "applied-no-material" | "unavailable" | "stopped" | "not-reached"; reason: string }>;
  obligationSummary: { reached: number; represented: number; omitted: number };
  obligationDispositions: ObligationDisposition[];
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

function dispositionKey({ methodCardId, obligation }: Pick<ObligationDisposition, "methodCardId" | "obligation">): string {
  return `${methodCardId}/${obligation}`;
}

function assertExhaustiveDispositions(execution: ExecutionCase): void {
  const reached = execution.transitions.filter(({ status }) => status !== "not-reached");
  const expected = reached.flatMap(({ methodCardId }) =>
    omdsCatalog.getMethodCard(methodCardId as never).outputSections.map((obligation) => `${methodCardId}/${obligation}`),
  );
  const actual = execution.obligationDispositions.map(dispositionKey);
  if (new Set(actual).size !== actual.length) throw new Error(`${execution.id}: duplicate obligation disposition`);
  if (expected.length !== actual.length || [...expected].sort().join("\n") !== [...actual].sort().join("\n")) {
    throw new Error(`${execution.id}: reached-card obligation disposition mismatch`);
  }
  const notReached = new Set(execution.transitions.filter(({ status }) => status === "not-reached").map(({ methodCardId }) => methodCardId));
  if (execution.obligationDispositions.some(({ methodCardId }) => notReached.has(methodCardId))) {
    throw new Error(`${execution.id}: not-reached card has an obligation disposition`);
  }
  if (execution.obligationDispositions.some(({ mappedFamily, outcome }) => mappedFamily === "limitations" && outcome !== "represented")) {
    throw new Error(`${execution.id}: limitation-mapped obligation must be represented`);
  }
  const represented = execution.obligationDispositions.filter(({ outcome }) => outcome === "represented").length;
  const omitted = execution.obligationDispositions.filter(({ outcome }) => outcome === "omitted").length;
  if (execution.obligationSummary.reached !== expected.length || execution.obligationSummary.represented !== represented || execution.obligationSummary.omitted !== omitted) {
    throw new Error(`${execution.id}: obligation summary mismatch`);
  }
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

    const result = await new InnerLensCalculator().calculate(request);
    expect(result.system).toBe(report.system);
    expect(result.schemaVersion).toBe(report.calculationSchemaVersion);

    assertExhaustiveDispositions(execution);
    for (let index = 0; index < execution.obligationDispositions.length; index += 1) {
      const mutated = structuredClone(execution);
      mutated.obligationDispositions.splice(index, 1);
      expect(() => assertExhaustiveDispositions(mutated), `${id}: deletion ${index}`).toThrow(/obligation disposition mismatch/);
    }

    for (let index = 0; index < execution.obligationDispositions.length; index += 1) {
      if (execution.obligationDispositions[index]!.mappedFamily !== "limitations") continue;
      const mutated = structuredClone(execution);
      mutated.obligationDispositions[index]!.outcome = "omitted";
      expect(
        () => assertExhaustiveDispositions(mutated),
        `${id}: limitation-mapped disposition mutation ${index}`,
      ).toThrow(/limitation-mapped obligation must be represented/);
    }

    for (const disposition of execution.obligationDispositions) {
      expect(outputObligationReportField(disposition.obligation)).toBe(disposition.mappedFamily);
      const transition = execution.transitions.find(({ methodCardId }) => methodCardId === disposition.methodCardId)!;
      expect(transition.status).not.toBe("not-reached");
      const representedValue = resolveFactPath(report, disposition.reportLocation);
      expect(representedValue, `${id}:${disposition.reportLocation}`).toBeDefined();
      if (disposition.outcome === "represented") {
        expect(disposition.reportLocation.split(/[.[]/, 1)[0]).toBe(disposition.mappedFamily);
        expect(disposition.reason).toBeUndefined();
        expect(disposition.omissionKind).toBeUndefined();
      } else {
        expect(disposition.reportLocation).toMatch(/^limitations\[\d+\]$/);
        expect(["unavailable", "non-material"]).toContain(disposition.omissionKind);
        expect(disposition.reason?.trim().length).toBeGreaterThan(0);
        expect(representedValue).toBe(disposition.reason);
        expect(disposition.reason).toMatch(new RegExp(`^${disposition.methodCardId} / ${disposition.obligation}:`));
      }
      for (const evidenceLocation of disposition.evidenceLocations ?? []) {
        const reference = resolveFactPath(report, evidenceLocation) as InterpretationReportV1["structuralDiagnosis"][number]["supportingEvidence"][number] | undefined;
        expect(reference, `${id}:${evidenceLocation}`).toBeDefined();
        expect(reference?.methodCardId).toBe(disposition.methodCardId);
        expect(reference?.factPath, `${id}:${evidenceLocation}`).not.toMatch(/^display(?:\.|\[)/);
      }
      if (disposition.sourceFact !== undefined) {
        expect(resolveFactPath(result, disposition.sourceFact.factPath)).toEqual(disposition.sourceFact.expectedValue);
        expect(JSON.stringify(representedValue)).toContain(String(disposition.sourceFact.expectedValue));
      }
    }
    const limitationLocations = execution.obligationDispositions
      .map(({ reportLocation }) => reportLocation)
      .filter((location) => location.startsWith("limitations["));
    const documentedLimitationLocations = new Set(limitationLocations);
    expect(documentedLimitationLocations.size).toBe(limitationLocations.length);
    expect([...documentedLimitationLocations].sort()).toEqual(report.limitations.map((_, index) => `limitations[${index}]`).sort());

    const evidence = [...report.structuralDiagnosis, ...report.domainAnalysis]
      .flatMap((block) => [...block.supportingEvidence, ...block.counterEvidence]);
    if (stopIndex < 0) expect(evidence.length).toBeGreaterThan(0);
    else {
      expect(evidence).toEqual([]);
      const notReachedCards = new Set(execution.transitions.slice(stopIndex + 1).map(({ methodCardId }) => methodCardId));
      expect(execution.obligationDispositions.some(({ methodCardId }) => notReachedCards.has(methodCardId))).toBe(false);
    }
    for (const reference of evidence) {
      expect(reference.factPath).not.toMatch(/^display(?:\.|\[)/);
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

  it("retains exact unapplied true-solar context with non-A confidence", () => {
    for (const report of [baziDefault, baziOptIn, ziwei]) expect(report.inputConfidence).not.toBe("A");
    const baziTimeBasis = executionById.get("bazi-default-support-counter")!.obligationDispositions
      .find(({ methodCardId, obligation }) => methodCardId === "bazi.method.verify-chart.v1" && obligation === "time-basis")!;
    expect(baziTimeBasis.sourceFact).toEqual({
      factPath: "assumptions[1]",
      expectedValue: "Time basis civil was applied with the confirmed IANA timezone.",
    });
    const ziweiTimeBasis = executionById.get("ziwei-structural-only")!.obligationDispositions
      .find(({ methodCardId, obligation }) => methodCardId === "ziwei.method.verify-chart.v1" && obligation === "time-basis")!;
    expect(ziweiTimeBasis.sourceFact).toEqual({
      factPath: "assumptions[1]",
      expectedValue: "Time basis civil was applied with the confirmed IANA timezone.",
    });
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

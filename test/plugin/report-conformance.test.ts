import { describe, expect, it } from "vitest";

import baziReport from "../../conformance/reports/valid-bazi-report.json";
import baziReportV2 from "../../conformance/reports/valid-bazi-report-v2.json";
import crossMethodReport from "../../conformance/reports/valid-cross-method-report.json";
import liuyaoReportV2 from "../../conformance/reports/valid-liuyao-report-v2.json";
import ziweiReport from "../../conformance/reports/valid-ziwei-report.json";
import { BaziCalculator } from "../../src/calculators/bazi-calculator.js";
import { LiuyaoCalculator } from "../../src/calculators/liuyao-calculator.js";
import { ZiweiCalculator } from "../../src/calculators/ziwei-calculator.js";
import { buildEvidenceIndex } from "../../src/interpretation/runtime/evidence-index.js";
import { validateInterpretationReport } from "../../src/reports/validate-report.js";
import { validateInterpretationReportV2 } from "../../src/reports/validate-report-v2.js";
import { omdsCatalogData } from "../../src/standards/generated/omds-catalog.js";
import { runtimeValidationManifest } from "../../src/standards/generated/runtime-validation-manifest.js";

type JsonRecord = Record<string, unknown>;

const reports = {
  bazi: baziReport,
  ziwei: ziweiReport,
} as const;

function evidenceRefs(report: JsonRecord): JsonRecord[] {
  return ["structuralDiagnosis", "domainAnalysis"].flatMap((section) => (
    (report[section] as JsonRecord[]).flatMap((block) => [
      ...(block.supportingEvidence as JsonRecord[]),
      ...(block.counterEvidence as JsonRecord[]),
    ])
  ));
}

function resolveFactPath(root: unknown, path: string): unknown {
  let current = root;
  const segments = path.match(/(?:^[a-zA-Z][a-zA-Z0-9]*|\.[a-zA-Z][a-zA-Z0-9]*|\[(?:0|[1-9][0-9]*)\])/g);
  if (!segments || segments.join("").replace(/^\./, "") !== path) return undefined;
  for (const raw of segments) {
    const key = raw.startsWith("[") ? Number(raw.slice(1, -1)) : raw.replace(/^\./, "");
    if (typeof current !== "object" || current === null || !Object.hasOwn(current, key)) return undefined;
    current = (current as JsonRecord)[key];
  }
  return current;
}

function assertCanonicalConformance(report: JsonRecord, factsBySystem: Record<string, unknown>): void {
  const knownIds = new Set([
    ...omdsCatalogData.definitions.map(({ id }) => id),
    ...omdsCatalogData.schools.map(({ id }) => id),
    ...omdsCatalogData.methodCards.map(({ id }) => id),
  ]);
  for (const schoolId of report.schoolProfileIds as string[]) {
    if (!omdsCatalogData.schools.some(({ id }) => id === schoolId)) throw new Error(`Unknown school ${schoolId}`);
  }
  for (const evidence of evidenceRefs(report)) {
    const methodCardId = evidence.methodCardId as string;
    const card = omdsCatalogData.methodCards.find(({ id }) => id === methodCardId);
    if (!card) throw new Error(`Unknown method ${methodCardId}`);
    if (report.system !== "cross-method" && card.system !== report.system) {
      throw new Error(`Method/system mismatch ${methodCardId}`);
    }
    if (!(report.schoolProfileIds as string[]).includes(card.schoolProfileId)) {
      throw new Error(`Method/school mismatch ${methodCardId}`);
    }
    for (const id of evidence.canonicalIds as string[]) {
      if (!knownIds.has(id)) throw new Error(`Unknown canonical ID ${id}`);
    }
    const system = methodCardId.split(".")[0]!;
    const resolved = resolveFactPath(factsBySystem[system], evidence.factPath as string);
    if (resolved === undefined) throw new Error(`Unresolved fact path ${evidence.factPath}`);
    for (const id of evidence.canonicalIds as string[]) {
      const values = Array.isArray(resolved) ? resolved : [resolved];
      if (!values.includes(id)) throw new Error(`Fact path ${evidence.factPath} does not contain ${id}`);
    }
  }
}

async function natalFacts(): Promise<Record<string, unknown>> {
  const [bazi, ziwei] = await Promise.all([
    new BaziCalculator().calculate({
      system: "bazi",
      birth: { birthDate: "2000-08-01", birthTime: "16:54", gender: "M" },
    }),
    new ZiweiCalculator().calculate({
      system: "ziwei",
      birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
    }),
  ]);
  return { bazi, ziwei };
}

// --- v2 report conformance (Task 8: Liuyao/Bazi structural demonstration fixtures) ---
//
// These fixtures exercise the shared v2 report schema plus the same
// structural-fact/canonical-ID/method-ownership conformance the v1 fixtures
// above already enforce, extended for v2's mandatory `claimRuleId` field:
// every evidence reference must resolve to a real, approved claim rule that
// is actually owned by the cited method card (per the generated runtime
// validation manifest, itself derived from `standards/activation/method-activation.yaml`).
// This is a lighter, non-activation-gated conformance check — the full
// activation-gated runtime pipeline (`validate_interpretation_report`) is
// exercised separately in `test/e2e-liuyao-bazi-interpretation.test.ts`,
// including the fail-closed negative cases.
const v2Reports = {
  bazi: baziReportV2,
  liuyao: liuyaoReportV2,
} as const;

async function v2SystemFacts(): Promise<Record<string, unknown>> {
  const [bazi, liuyao] = await Promise.all([
    new BaziCalculator().calculate({
      system: "bazi",
      birth: { birthDate: "1991-02-01", birthTime: "19:45", gender: "M" },
    }),
    new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: {
        lines: [7, 8, 9, 6, 7, 8],
        question: "What should I consider before this decision?",
        castAt: "2026-09-01T10:00:00+07:00",
        timezone: "Asia/Ho_Chi_Minh",
      },
    }),
  ]);
  return { bazi, liuyao };
}

function evidenceRefsV2(report: JsonRecord): JsonRecord[] {
  return ["structuralDiagnosis", "domainAnalysis"].flatMap((section) => (
    (report[section] as JsonRecord[]).flatMap((block) => [
      ...(block.supportingEvidence as JsonRecord[]),
      ...(block.counterEvidence as JsonRecord[]),
    ])
  ));
}

function materialBlocksV2(report: JsonRecord): JsonRecord[] {
  return ["structuralDiagnosis", "domainAnalysis"].flatMap((section) => report[section] as JsonRecord[]);
}

function assertCanonicalConformanceV2(report: JsonRecord, factsBySystem: Record<string, unknown>): void {
  const knownIds = new Set([
    ...omdsCatalogData.definitions.map(({ id }) => id),
    ...omdsCatalogData.schools.map(({ id }) => id),
    ...omdsCatalogData.methodCards.map(({ id }) => id),
  ]);
  for (const schoolId of report.schoolProfileIds as string[]) {
    if (!omdsCatalogData.schools.some(({ id }) => id === schoolId)) throw new Error(`Unknown school ${schoolId}`);
  }
  // Real, production-computed evidence index (the same one prepare_interpretation binds
  // reports against) is the authority for provenanceRef, not a hand-rolled lookup — this
  // is what caught a wrong provenanceRef slipping through an otherwise-passing fixture.
  const evidenceIndexBySystem = new Map<string, ReturnType<typeof buildEvidenceIndex>>();
  function evidenceIndexFor(system: string): ReturnType<typeof buildEvidenceIndex> {
    const cached = evidenceIndexBySystem.get(system);
    if (cached) return cached;
    const built = buildEvidenceIndex(system as "bazi" | "liuyao" | "ziwei", factsBySystem[system]);
    evidenceIndexBySystem.set(system, built);
    return built;
  }
  for (const block of materialBlocksV2(report)) {
    const blockClaimRuleId = block.claimRuleId as string;
    for (const evidence of evidenceRefsV2({ structuralDiagnosis: [block], domainAnalysis: [] } as unknown as JsonRecord)) {
      const methodCardId = evidence.methodCardId as string;
      const card = omdsCatalogData.methodCards.find(({ id }) => id === methodCardId);
      if (!card) throw new Error(`Unknown method ${methodCardId}`);
      if (card.system !== report.system) throw new Error(`Method/system mismatch ${methodCardId}`);
      if (!(report.schoolProfileIds as string[]).includes(card.schoolProfileId)) {
        throw new Error(`Method/school mismatch ${methodCardId}`);
      }
      for (const id of evidence.canonicalIds as string[]) {
        if (!knownIds.has(id)) throw new Error(`Unknown canonical ID ${id}`);
      }
      const system = methodCardId.split(".")[0]!;
      const resolved = resolveFactPath(factsBySystem[system], evidence.factPath as string);
      if (resolved === undefined) throw new Error(`Unresolved fact path ${evidence.factPath}`);
      for (const id of evidence.canonicalIds as string[]) {
        const values = Array.isArray(resolved) ? resolved : [resolved];
        if (!values.includes(id)) throw new Error(`Fact path ${evidence.factPath} does not contain ${id}`);
      }

      const indexedEntry = evidenceIndexFor(system).find(({ factPath }) => factPath === evidence.factPath);
      if (!indexedEntry) {
        throw new Error(`Fact path ${evidence.factPath} does not resolve in the real evidence index`);
      }
      if (indexedEntry.provenanceRef !== evidence.provenanceRef) {
        throw new Error(
          `Evidence provenanceRef ${evidence.provenanceRef} for ${evidence.factPath} does not match the real `
            + `provenance record ${indexedEntry.provenanceRef}`,
        );
      }

      const claimRuleId = evidence.claimRuleId as string;
      const owner = runtimeValidationManifest.claimRuleOwner[claimRuleId as never];
      const claim = runtimeValidationManifest.claimRules[claimRuleId as never];
      if (owner === undefined || claim === undefined || owner !== methodCardId) {
        throw new Error(`Claim rule ${claimRuleId} is not owned by ${methodCardId}`);
      }
      if (blockClaimRuleId !== claimRuleId) {
        throw new Error(`Evidence claim rule ${claimRuleId} does not match block claim rule ${blockClaimRuleId}`);
      }
      if (!claim.temporalLayers.includes(evidence.temporalLayer as never)) {
        throw new Error(`Claim rule ${claimRuleId} does not cover temporal layer ${evidence.temporalLayer}`);
      }
    }
  }
}

describe("structural report conformance (v2)", () => {
  it.each(Object.entries(v2Reports))("validates %s v2 schema, fact paths, IDs, claim-rule ownership", async (_system, report) => {
    expect(validateInterpretationReportV2(report)).toEqual({ valid: true, errors: [] });
    const facts = await v2SystemFacts();
    expect(() => assertCanonicalConformanceV2(report as JsonRecord, facts)).not.toThrow();
  });

  it.each([
    ["nonexistent fact path", (report: JsonRecord) => {
      evidenceRefsV2(report)[0]!.factPath = "missing.path";
    }, /Unresolved fact path/],
    ["nonexistent canonical ID", (report: JsonRecord) => {
      evidenceRefsV2(report)[0]!.canonicalIds = ["bazi.fact.nonexistent"];
    }, /Unknown canonical ID/],
    ["method/school mismatch (wrong Bazi profile)", (report: JsonRecord) => {
      report.schoolProfileIds = ["bazi.school.strength-balancing.v1"];
      (report.readingContract as JsonRecord).schoolProfileId = "bazi.school.strength-balancing.v1";
    }, /Method\/school mismatch/],
    ["unsourced claim rule", (report: JsonRecord) => {
      const block = (report.structuralDiagnosis as JsonRecord[])[0]!;
      block.claimRuleId = "bazi.claim.ten-god-unsourced.v1";
      (block.supportingEvidence as JsonRecord[])[0]!.claimRuleId = "bazi.claim.ten-god-unsourced.v1";
    }, /is not owned by/],
  ])("rejects %s beyond JSON Schema", async (_name, mutate, expected) => {
    const report = structuredClone(baziReportV2) as JsonRecord;
    mutate(report);
    const facts = await v2SystemFacts();
    expect(() => assertCanonicalConformanceV2(report, facts)).toThrow(expected);
  });

  it("rejects a Bazi display-only year label as evidence beyond JSON Schema", () => {
    const report = structuredClone(baziReportV2) as JsonRecord;
    (evidenceRefsV2(report)[0] as JsonRecord).factPath = "display.fourPillars.year";
    expect(validateInterpretationReportV2(report).valid).toBe(false);
  });
});

describe("structural report conformance", () => {
  it.each(Object.entries(reports))("validates %s schema, fact paths, IDs, and method ownership", async (_system, report) => {
    expect(validateInterpretationReport(report)).toEqual({ valid: true, errors: [] });
    const facts = await natalFacts();
    expect(() => assertCanonicalConformance(report as JsonRecord, facts)).not.toThrow();
  });

  it("preserves source evidence, schools, limitations, and weakest input grade in cross-method synthesis", async () => {
    expect(validateInterpretationReport(crossMethodReport)).toEqual({ valid: true, errors: [] });
    expect(crossMethodReport.schoolProfileIds).toEqual([
      ...baziReport.schoolProfileIds,
      ...ziweiReport.schoolProfileIds,
    ]);
    expect(crossMethodReport.structuralDiagnosis).toEqual([
      ...baziReport.structuralDiagnosis,
      ...ziweiReport.structuralDiagnosis,
    ]);
    expect(crossMethodReport.domainAnalysis).toEqual([
      ...baziReport.domainAnalysis,
      ...ziweiReport.domainAnalysis,
    ]);
    expect(crossMethodReport.inputConfidence).toBe("B");
    for (const limitation of [...baziReport.limitations, ...ziweiReport.limitations]) {
      expect(crossMethodReport.limitations).toContain(limitation);
    }
    expect(crossMethodReport.limitations.join(" ")).toMatch(/shared input.*not independent/i);
    const facts = await natalFacts();
    expect(() => assertCanonicalConformance(crossMethodReport as JsonRecord, facts)).not.toThrow();
  });

  it("states the honest non-corrected natal time-basis limitation", () => {
    for (const report of Object.values(reports)) {
      expect(report.inputConfidence).toBe("B");
      expect(report.limitations.join(" ")).toMatch(/true solar time.*not (?:applied|adjusted)/i);
    }
  });

  it.each([
    ["nonexistent fact path", (report: JsonRecord) => {
      evidenceRefs(report)[0]!.factPath = "missing.path";
    }, /Unresolved fact path/],
    ["nonexistent canonical ID", (report: JsonRecord) => {
      evidenceRefs(report)[0]!.canonicalIds = ["bazi.fact.nonexistent"];
    }, /Unknown canonical ID/],
    ["method/school mismatch", (report: JsonRecord) => {
      report.schoolProfileIds = ["bazi.school.climate-adjustment.v1"];
    }, /Method\/school mismatch/],
    ["method/system mismatch", (report: JsonRecord) => {
      report.schoolProfileIds = ["ziwei.school.zhongzhou.v1"];
      evidenceRefs(report)[0]!.methodCardId = "ziwei.method.life-body-axis.v1";
    }, /Method\/system mismatch/],
  ])("rejects %s beyond JSON Schema", async (_name, mutate, expected) => {
    const report = structuredClone(baziReport) as JsonRecord;
    mutate(report);
    const facts = await natalFacts();
    expect(() => assertCanonicalConformance(report, facts)).toThrow(expected);
  });

  it.each([
    ["forbidden score", (report: JsonRecord) => { report.accuracyScore = 1; }],
    ["forbidden probability", (report: JsonRecord) => { report.probability = 0.8; }],
    ["truth label", (report: JsonRecord) => { report.truthLabel = "correct"; }],
    ["evaluation label", (report: JsonRecord) => { report.humanRating = "excellent"; }],
    ["missing counter-evidence", (report: JsonRecord) => {
      delete (report.structuralDiagnosis as JsonRecord[])[0]!.counterEvidence;
    }],
    ["missing exploratory limitation", (report: JsonRecord) => {
      (report.domainAnalysis as JsonRecord[])[0]!.limitations = [];
    }],
  ])("rejects %s as a structural contract mutation", (_name, mutate) => {
    const report = structuredClone(baziReport) as JsonRecord;
    mutate(report);
    expect(validateInterpretationReport(report).valid).toBe(false);
  });
});

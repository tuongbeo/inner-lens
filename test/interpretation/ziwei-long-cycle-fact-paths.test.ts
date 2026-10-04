import { describe, expect, it } from "vitest";

import { ZiweiCalculator } from "../../src/calculators/ziwei-calculator.js";
import { calculateZiweiTemporalProfile } from "../../src/calculators/ziwei/temporal-calculator.js";
import type { ZiweiProfile } from "../../src/calculators/ziwei/types.js";
import { prepareInterpretation } from "../../src/interpretation/runtime/prepare-interpretation.js";
import { validateRuntimeReport } from "../../src/interpretation/runtime/validate-runtime-report.js";
import type { InterpretationContextV1 } from "../../src/interpretation/runtime/contracts.js";
import { resolveBirthCivilDateTime } from "../../src/time/birth-civil-time.js";
import { correctedInstant, normalizeSolarTime } from "../../src/time/solar-time-normalizer.js";

/**
 * The long-cycle window claim is bound to occurrence palaceId / scopeIds[0] fact paths, so a block
 * relabelled with it cannot cite relationFacts paths. Same gate as the annual window claim.
 */

const BIRTH = { birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh", gender: "M" as const };
const SCHOOL = "ziwei.school.zhongzhou.v1";
const METHOD = "ziwei.method.long-cycle.v1";
const CLAIM = "ziwei.claim.long-cycle-window.v1";
const TARGET = { start: "2026", end: "2026", granularity: "annual" as const };

const contract = {
  requestType: "natal" as const,
  domains: ["career"],
  targetPeriod: TARGET,
  language: "en" as const,
  schoolProfileId: SCHOOL,
};

async function setup() {
  const natal = await new ZiweiCalculator().calculate({ system: "ziwei", birth: BIRTH }) as ZiweiProfile;
  const audit = normalizeSolarTime({ civilDateTime: resolveBirthCivilDateTime(BIRTH), timezone: BIRTH.timezone, timeBasis: "civil" });
  const temporalResult = await calculateZiweiTemporalProfile({
    natal,
    birthInstant: correctedInstant(audit, BIRTH.timezone),
    gender: BIRTH.gender,
    timezone: BIRTH.timezone,
    dayBoundaryConvention: "civil-midnight",
    timeBasis: "civil",
    fiveElementBureau: 5,
    longCycleDirection: "forward",
    target: TARGET,
  });
  // The calculator currently emits no relationFact at the long-cycle activation layer for an annual
  // target (the finest layer of any occurrence pair is annual), so such a fact is injected here to
  // exercise the fact-path gate in isolation from the layer gates, which would otherwise fire first.
  const relationFacts = (temporalResult as unknown as { relationFacts: Array<{ activationLayer: string }> }).relationFacts;
  expect(relationFacts.length).toBeGreaterThan(0);
  relationFacts[0]!.activationLayer = "long-cycle";
  const context = await prepareInterpretation({ system: "ziwei", canonicalResult: natal, temporalResult, readingContract: contract });
  return { natal, temporalResult, context };
}

function evidenceFor(context: InterpretationContextV1, factPath: string) {
  const entry = context.evidenceIndex.find((candidate) => candidate.factPath === factPath);
  expect(entry, factPath).toBeDefined();
  return {
    evidenceId: entry!.evidenceId,
    factPath: entry!.factPath,
    canonicalIds: [...entry!.canonicalIds],
    methodCardId: METHOD,
    claimRuleId: CLAIM,
    temporalLayer: "long-cycle",
    provenanceRef: entry!.provenanceRef,
  };
}

function longCycleIndex(temporalResult: unknown): number {
  const index = (temporalResult as { occurrences: Array<{ layer: string }> }).occurrences
    .findIndex((entry) => entry.layer === "long-cycle");
  expect(index).toBeGreaterThanOrEqual(0);
  return index;
}

function longCycleRelationIndex(temporalResult: unknown): number {
  const index = (temporalResult as { relationFacts: Array<{ activationLayer: string }> }).relationFacts
    .findIndex((fact) => fact.activationLayer === "long-cycle");
  expect(index).toBeGreaterThanOrEqual(0);
  return index;
}

function report(fixture: Awaited<ReturnType<typeof setup>>) {
  const i = longCycleIndex(fixture.temporalResult);
  const occurrence = (fixture.temporalResult as { occurrences: Array<{ startInstant: string; endInstant: string }> }).occurrences[i]!;
  const candidate = structuredClone(fixture.context.reportScaffold) as Record<string, any>;
  candidate.domainAnalysis = [{
    claimId: "claim-decade",
    claimRuleId: CLAIM,
    domain: "career",
    centralFinding: "The decade window containing the target year is recorded exactly as calculated.",
    supportingEvidence: [
      evidenceFor(fixture.context, `temporal.occurrences[${i}].palaceId`),
      evidenceFor(fixture.context, `temporal.occurrences[${i}].scopeIds[0]`),
    ],
    counterEvidence: [],
    mechanism: "The calculator's long-cycle occurrence is cited verbatim; no meaning is assigned.",
    favorableExpression: "No favorable expression is asserted.",
    adverseExpression: "No adverse expression is asserted.",
    activationConditions: ["A bound Ziwei temporal result is available."],
    observableSignals: ["The window equals the calculator's startInstant and endInstant."],
    supportLevel: "strong-support",
    limitations: ["Only the calculated window is stated; its meaning is not interpreted."],
  }];
  candidate.timeline = [{
    window: `${occurrence.startInstant}/${occurrence.endInstant}`,
    layer: "long-cycle",
    themes: [],
    conditions: [],
    clarity: "bounded",
    evidenceClaimIds: ["claim-decade"],
  }];
  return candidate;
}

async function validate(fixture: Awaited<ReturnType<typeof setup>>, candidate: unknown) {
  return validateRuntimeReport({
    canonicalResult: fixture.natal,
    temporalResult: fixture.temporalResult,
    readingContract: contract,
    preparedContextDigest: fixture.context.preparedContextDigest,
    report: candidate,
    attempt: 1,
  });
}

describe("Ziwei long-cycle window claim fact-path binding", () => {
  it("rejects relationFacts paths cited as supportingEvidence under the long-cycle window claim", async () => {
    const fixture = await setup();
    const candidate = report(fixture);
    candidate.domainAnalysis[0].supportingEvidence.push(evidenceFor(fixture.context, `temporal.relationFacts[${longCycleRelationIndex(fixture.temporalResult)}].participantIds[0]`));
    const result = await validate(fixture, candidate);
    expect(result.errors.map(({ code, path }) => `${code}@${path}`)).toEqual([
      "TEMPORAL_FACT_PATH_MISMATCH@/report/domainAnalysis/0/supportingEvidence/2",
    ]);
    expect(result.valid).toBe(false);
  });

  it("rejects relationFacts paths cited as counterEvidence under the long-cycle window claim", async () => {
    const fixture = await setup();
    const candidate = report(fixture);
    candidate.domainAnalysis[0].counterEvidence.push(evidenceFor(fixture.context, `temporal.relationFacts[${longCycleRelationIndex(fixture.temporalResult)}].participantIds[0]`));
    const result = await validate(fixture, candidate);
    expect(result.errors.map(({ code, path }) => `${code}@${path}`)).toEqual([
      "TEMPORAL_FACT_PATH_MISMATCH@/report/domainAnalysis/0/counterEvidence/0",
    ]);
    expect(result.valid).toBe(false);
  });

  it("still accepts a normal long-cycle window report with no errors", async () => {
    const fixture = await setup();
    const result = await validate(fixture, report(fixture));
    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);
  });

  it("does not restrict non-temporal evidence paths under the long-cycle claim", async () => {
    const fixture = await setup();
    const candidate = report(fixture);
    const natalEntry = fixture.context.evidenceIndex.find(({ factPath }) => !factPath.startsWith("temporal."));
    expect(natalEntry).toBeDefined();
    candidate.domainAnalysis[0].supportingEvidence.push(evidenceFor(fixture.context, natalEntry!.factPath));
    const result = await validate(fixture, candidate);
    expect(result.errors.map(({ code }) => code)).not.toContain("TEMPORAL_FACT_PATH_MISMATCH");
  });
});

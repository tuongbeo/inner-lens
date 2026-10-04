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
 * P3-lite end-to-end: the real production manifest, preparation, and validator accept a
 * calculated decade window cited from a bound Ziwei temporal result, and reject everything around
 * it -- a missing temporal result, an invented window, an annual layer, and an unreviewed meaning.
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
  const context = await prepareInterpretation({
    system: "ziwei",
    canonicalResult: natal,
    temporalResult,
    readingContract: contract,
  });
  return { natal, temporalResult, context };
}

function occurrenceIndex(temporalResult: unknown, layer: string): number {
  const occurrences = (temporalResult as { occurrences: Array<{ layer: string }> }).occurrences;
  const index = occurrences.findIndex((entry) => entry.layer === layer);
  expect(index).toBeGreaterThanOrEqual(0);
  return index;
}

function evidenceFor(context: InterpretationContextV1, factPath: string, temporalLayer = "long-cycle") {
  const entry = context.evidenceIndex.find((candidate) => candidate.factPath === factPath);
  expect(entry, factPath).toBeDefined();
  return {
    evidenceId: entry!.evidenceId,
    factPath: entry!.factPath,
    canonicalIds: [...entry!.canonicalIds],
    methodCardId: METHOD,
    claimRuleId: CLAIM,
    temporalLayer,
    provenanceRef: entry!.provenanceRef,
  };
}

function longCycleReport(
  context: InterpretationContextV1,
  temporalResult: unknown,
  overrides: { window?: string; finding?: string } = {},
) {
  const i = occurrenceIndex(temporalResult, "long-cycle");
  const occurrence = (temporalResult as { occurrences: Array<{ startInstant: string; endInstant: string }> }).occurrences[i]!;
  const candidate = structuredClone(context.reportScaffold) as Record<string, any>;
  candidate.domainAnalysis = [{
    claimId: "claim-decade",
    claimRuleId: CLAIM,
    domain: "career",
    centralFinding: overrides.finding ?? "The decade window containing the target year is recorded exactly as calculated.",
    supportingEvidence: [
      evidenceFor(context, `temporal.occurrences[${i}].palaceId`),
      evidenceFor(context, `temporal.occurrences[${i}].scopeIds[0]`),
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
    window: overrides.window ?? `${occurrence.startInstant}/${occurrence.endInstant}`,
    layer: "long-cycle",
    themes: [],
    conditions: [],
    clarity: "bounded",
    evidenceClaimIds: ["claim-decade"],
  }];
  return candidate;
}

async function validate(
  fixture: Awaited<ReturnType<typeof setup>>,
  report: unknown,
  options: { withTemporal?: boolean } = {},
) {
  return validateRuntimeReport({
    canonicalResult: fixture.natal,
    ...(options.withTemporal === false ? {} : { temporalResult: fixture.temporalResult }),
    readingContract: contract,
    preparedContextDigest: fixture.context.preparedContextDigest,
    report,
    attempt: 1,
  });
}

describe("Ziwei long-cycle (P3-lite) runtime pipeline", () => {
  it("opens only the long-cycle and annual layers, and only with a bound temporal result", async () => {
    const { context, natal } = await setup();
    for (const layer of ["long-cycle", "annual"] as const) {
      expect(context.temporalAvailability[layer]).toMatchObject({ available: true, reason: null });
    }
    for (const layer of ["monthly", "daily"] as const) {
      expect(context.temporalAvailability[layer]).toMatchObject({ available: false });
    }
    const unbound = await prepareInterpretation({ system: "ziwei", canonicalResult: natal, readingContract: contract });
    for (const layer of ["long-cycle", "annual"] as const) {
      expect(unbound.temporalAvailability[layer]).toMatchObject({ available: false });
    }
    expect(unbound.methodPlan.find(({ methodCardId }) => methodCardId === METHOD)?.prerequisites
      .some(({ satisfied }) => !satisfied)).toBe(true);
  });

  it("accepts a decade claim whose timeline window equals the cited occurrence's exact instants", async () => {
    const fixture = await setup();
    const result = await validate(fixture, longCycleReport(fixture.context, fixture.temporalResult));
    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);
  });

  it("rejects an invented or reformatted window with TEMPORAL_WINDOW_MISMATCH", async () => {
    const fixture = await setup();
    for (const window of ["2026-01-01/2026-12-31", "2020", "1991-02-01T00:00:00Z/2030-01-01T00:00:00Z"]) {
      const result = await validate(fixture, longCycleReport(fixture.context, fixture.temporalResult, { window }));
      expect(result.valid, window).toBe(false);
      expect(result.errors.map(({ code }) => code), window).toContain("TEMPORAL_WINDOW_MISMATCH");
    }
  });

  it("rejects a long-cycle claim when no temporal result is supplied to the validator", async () => {
    const fixture = await setup();
    const result = await validate(fixture, longCycleReport(fixture.context, fixture.temporalResult), { withTemporal: false });
    expect(result.valid).toBe(false);
  });

  it("rejects a claim at the annual layer, which stays unavailable", async () => {
    const fixture = await setup();
    const annual = occurrenceIndex(fixture.temporalResult, "annual");
    const report = longCycleReport(fixture.context, fixture.temporalResult);
    const entry = fixture.context.evidenceIndex.find(({ factPath }) => factPath === `temporal.occurrences[${annual}].palaceId`)!;
    report.domainAnalysis[0].supportingEvidence = [{
      ...evidenceFor(fixture.context, entry.factPath, "annual"),
    }];
    report.timeline[0].layer = "annual";
    const result = await validate(fixture, report);
    expect(result.valid).toBe(false);
    expect(result.errors.map(({ code }) => code)).toContain("TEMPORAL_LAYER_UNAVAILABLE");
  });
});

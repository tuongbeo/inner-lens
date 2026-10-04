import { describe, expect, it } from "vitest";

import { ZiweiCalculator } from "../../src/calculators/ziwei-calculator.js";
import { calculateZiweiTemporalProfile } from "../../src/calculators/ziwei/temporal-calculator.js";
import type { ZiweiProfile } from "../../src/calculators/ziwei/types.js";
import { prepareInterpretation } from "../../src/interpretation/runtime/prepare-interpretation.js";
import {
  validateRuntimeReport,
  validateRuntimeReportForTest,
} from "../../src/interpretation/runtime/validate-runtime-report.js";
import type { InterpretationContextV1 } from "../../src/interpretation/runtime/contracts.js";
import { runtimeValidationManifest } from "../../src/standards/generated/runtime-validation-manifest.js";
import { resolveBirthCivilDateTime } from "../../src/time/birth-civil-time.js";
import { correctedInstant, normalizeSolarTime } from "../../src/time/solar-time-normalizer.js";

/**
 * Ziwei annual (Phase B) end-to-end: the real production manifest, preparation, and validator
 * accept an annual window and an annual transformation tuple cited from a bound Ziwei temporal
 * result, and reject windows and tuples that are not exactly what the calculator emitted.
 */

const BIRTH = { birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh", gender: "M" as const };
const SCHOOL = "ziwei.school.zhongzhou.v1";
const ANNUAL_METHOD = "ziwei.method.annual-cycle.v1";
const WINDOW_CLAIM = "ziwei.claim.annual-window.v1";
const TUPLE_CLAIM = "ziwei.claim.annual-transformations.v1";
const LONG_METHOD = "ziwei.method.long-cycle.v1";
const LONG_CLAIM = "ziwei.claim.long-cycle-window.v1";
const OWNERSHIP = "ziwei.relation.transformation-ownership";
const ANNUAL_WINDOW = "2026-02-16T17:00:00Z/2027-02-05T17:00:00Z";
const TARGET = { start: "2026", end: "2026", granularity: "annual" as const };

function contractFor(targetPeriod: { start: string; end: string; granularity: "annual" | "monthly" | "daily" }) {
  return {
    requestType: "natal" as const,
    domains: ["career"],
    targetPeriod,
    language: "en" as const,
    schoolProfileId: SCHOOL,
  };
}

async function setup(targetPeriod: { start: string; end: string; granularity: "annual" | "monthly" | "daily" } = TARGET) {
  const contract = contractFor(targetPeriod);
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
    target: targetPeriod,
  });
  const context = await prepareInterpretation({ system: "ziwei", canonicalResult: natal, temporalResult, readingContract: contract });
  return { natal, temporalResult, context, contract };
}

type Fixture = Awaited<ReturnType<typeof setup>>;
type Occurrence = { layer: string; occurrenceKey: string; startInstant: string; endInstant: string };
type RelationFact = { relationId: string; activationLayer: string; transformationId: string | null };

function occurrences(temporalResult: unknown): Occurrence[] {
  return (temporalResult as { occurrences: Occurrence[] }).occurrences;
}

function relationFacts(temporalResult: unknown): RelationFact[] {
  return (temporalResult as { relationFacts: RelationFact[] }).relationFacts;
}

function occurrenceIndex(temporalResult: unknown, layer: string): number {
  const index = occurrences(temporalResult).findIndex((entry) => entry.layer === layer);
  expect(index).toBeGreaterThanOrEqual(0);
  return index;
}

function relationIndex(temporalResult: unknown, predicate: (fact: RelationFact) => boolean, skip = 0): number {
  const hits = relationFacts(temporalResult).flatMap((fact, index) => (predicate(fact) ? [index] : []));
  expect(hits.length).toBeGreaterThan(skip);
  return hits[skip]!;
}

const isAnnualOwnership = (fact: RelationFact) => fact.relationId === OWNERSHIP && fact.activationLayer === "annual";

function evidenceFor(
  context: InterpretationContextV1,
  factPath: string,
  options: { method: string; claim: string; layer: string },
) {
  const entry = context.evidenceIndex.find((candidate) => candidate.factPath === factPath);
  expect(entry, factPath).toBeDefined();
  return {
    evidenceId: entry!.evidenceId,
    factPath: entry!.factPath,
    canonicalIds: [...entry!.canonicalIds],
    methodCardId: options.method,
    claimRuleId: options.claim,
    temporalLayer: options.layer,
    provenanceRef: entry!.provenanceRef,
  };
}

function block(claimId: string, claimRuleId: string, supportingEvidence: unknown[]) {
  return {
    claimId,
    claimRuleId,
    domain: "career",
    centralFinding: "The calculated value is recorded exactly as the calculator emitted it.",
    supportingEvidence,
    counterEvidence: [],
    mechanism: "The calculator's temporal fact is cited verbatim; no meaning is assigned.",
    favorableExpression: "No favorable expression is asserted.",
    adverseExpression: "No adverse expression is asserted.",
    activationConditions: ["A bound Ziwei temporal result is available."],
    observableSignals: ["The cited values equal the calculator's output."],
    supportLevel: "strong-support",
    limitations: ["Only the calculated value is stated; its meaning is not interpreted."],
  };
}

function annualWindowReport(
  fixture: Fixture,
  overrides: { window?: string } = {},
) {
  const i = occurrenceIndex(fixture.temporalResult, "annual");
  const real = occurrences(fixture.temporalResult)[i]!;
  const evidence = (path: string) => evidenceFor(fixture.context, path, { method: ANNUAL_METHOD, claim: WINDOW_CLAIM, layer: "annual" });
  const candidate = structuredClone(fixture.context.reportScaffold) as Record<string, any>;
  candidate.domainAnalysis = [block("claim-annual", WINDOW_CLAIM, [
    evidence(`temporal.occurrences[${i}].palaceId`),
    evidence(`temporal.occurrences[${i}].scopeIds[0]`),
  ])];
  candidate.timeline = [{
    window: overrides.window ?? `${real.startInstant}/${real.endInstant}`,
    layer: "annual",
    themes: [],
    conditions: [],
    clarity: "bounded",
    evidenceClaimIds: ["claim-annual"],
  }];
  return candidate;
}

function tupleReport(fixture: Fixture, paths: string[]) {
  const candidate = structuredClone(fixture.context.reportScaffold) as Record<string, any>;
  candidate.domainAnalysis = [block("claim-tuple", TUPLE_CLAIM, paths.map((path) => (
    evidenceFor(fixture.context, path, { method: ANNUAL_METHOD, claim: TUPLE_CLAIM, layer: "annual" })
  )))];
  candidate.timeline = [];
  return candidate;
}

function tuplePaths(i: number): string[] {
  return [
    `temporal.relationFacts[${i}].participantIds[0]`,
    `temporal.relationFacts[${i}].participantIds[1]`,
    `temporal.relationFacts[${i}].transformationId`,
  ];
}

async function validate(fixture: Fixture, report: unknown, options: { withTemporal?: boolean } = {}) {
  return validateRuntimeReport({
    canonicalResult: fixture.natal,
    ...(options.withTemporal === false ? {} : { temporalResult: fixture.temporalResult }),
    readingContract: fixture.contract,
    preparedContextDigest: fixture.context.preparedContextDigest,
    report,
    attempt: 1,
  });
}

const WITHOUT_TEMPORAL_ERRORS = [
  "EVIDENCE_UNRESOLVED@/report/domainAnalysis/0/supportingEvidence/0",
  "EVIDENCE_UNRESOLVED@/report/domainAnalysis/0/supportingEvidence/1",
  "METHOD_PREREQUISITE_UNSATISFIED@/report/domainAnalysis/0",
  "REPORT_DIGEST_MISMATCH@/preparedContextDigest",
  "REPORT_REQUIRED_LIMITATION_MISSING@/report/limitations",
  "TEMPORAL_LAYER_UNAVAILABLE@/report/domainAnalysis/0/supportingEvidence/0",
  "TEMPORAL_LAYER_UNAVAILABLE@/report/domainAnalysis/0/supportingEvidence/1",
  "TEMPORAL_TIMELINE_LAYER_MISMATCH@/report/timeline/0/layer",
  "TEMPORAL_WINDOW_MISMATCH@/report/timeline/0/window",
];
const codes = (result: { errors: Array<{ code: string }> }) => result.errors.map(({ code }) => code);

describe("Ziwei annual (Phase B) runtime pipeline: window gate", () => {
  it("accepts an annual claim whose window equals annual-self instants", async () => {
    const fixture = await setup();
    const real = occurrences(fixture.temporalResult)[occurrenceIndex(fixture.temporalResult, "annual")]!;
    expect(real.occurrenceKey).toBe("annual-self");
    expect(`${real.startInstant}/${real.endInstant}`).toBe(ANNUAL_WINDOW);
    const result = await validate(fixture, annualWindowReport(fixture));
    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);
  });

  it("rejects a year-form or Gregorian window", async () => {
    const fixture = await setup();
    for (const window of ["2026", "2026-01-01/2026-12-31"]) {
      const result = await validate(fixture, annualWindowReport(fixture, { window }));
      expect(result.valid, window).toBe(false);
      expect(codes(result), window).toContain("TEMPORAL_WINDOW_MISMATCH");
    }
  });

  it("rejects the long-cycle window under the annual layer", async () => {
    const fixture = await setup();
    const long = occurrences(fixture.temporalResult)[occurrenceIndex(fixture.temporalResult, "long-cycle")]!;
    const result = await validate(fixture, annualWindowReport(fixture, { window: `${long.startInstant}/${long.endInstant}` }));
    expect(result.valid).toBe(false);
    expect(codes(result)).toContain("TEMPORAL_WINDOW_MISMATCH");
  });

  it("rejects an annual claim without a temporalResult", async () => {
    const fixture = await setup();
    const result = await validate(fixture, annualWindowReport(fixture), { withTemporal: false });
    expect(result.valid).toBe(false);
    // Order-independent but multiplicity- and location-preserving: one entry per offending reference.
    expect(result.errors.map(({ code, path }) => `${code}@${path}`).sort()).toEqual(WITHOUT_TEMPORAL_ERRORS);
  });

  it("rejects annual claims for a monthly target", async () => {
    const monthly = await setup({ start: "2026-03", end: "2026-03", granularity: "monthly" });
    expect(monthly.context.temporalAvailability.annual.available).toBe(false);
    expect(monthly.context.evidenceIndex.some((entry) => entry.temporalLayer === "annual")).toBe(false);
    const annualFixture = await setup();
    // Evidence ids come from the annual-bound context; the validator re-prepares for the monthly target.
    const report = annualWindowReport(annualFixture);
    const result = await validateRuntimeReport({
      canonicalResult: monthly.natal,
      temporalResult: monthly.temporalResult,
      readingContract: monthly.contract,
      preparedContextDigest: monthly.context.preparedContextDigest,
      report,
      attempt: 1,
    });
    expect(result.valid).toBe(false);
    expect(codes(result)).toContain("TEMPORAL_LAYER_UNAVAILABLE");
  });

  it("rejects annual claims for a daily target", async () => {
    const daily = await setup({ start: "2026-03-15", end: "2026-03-15", granularity: "daily" });
    expect(daily.context.temporalAvailability.annual.available).toBe(false);
    expect(daily.context.evidenceIndex.some((entry) => entry.temporalLayer === "annual")).toBe(false);
    const annualFixture = await setup();
    const result = await validateRuntimeReport({
      canonicalResult: daily.natal,
      temporalResult: daily.temporalResult,
      readingContract: daily.contract,
      preparedContextDigest: daily.context.preparedContextDigest,
      report: annualWindowReport(annualFixture),
      attempt: 1,
    });
    expect(result.valid).toBe(false);
    expect(codes(result)).toContain("TEMPORAL_LAYER_UNAVAILABLE");
  });

  it("rejects an annual timeline entry that cites the long-cycle occurrence with that occurrence's own window", async () => {
    const fixture = await setup();
    const i = occurrenceIndex(fixture.temporalResult, "long-cycle");
    const long = occurrences(fixture.temporalResult)[i]!;
    const candidate = structuredClone(fixture.context.reportScaffold) as Record<string, any>;
    candidate.domainAnalysis = [block("claim-decade", LONG_CLAIM, [
      `temporal.occurrences[${i}].palaceId`,
      `temporal.occurrences[${i}].scopeIds[0]`,
    ].map((path) => evidenceFor(fixture.context, path, { method: LONG_METHOD, claim: LONG_CLAIM, layer: "long-cycle" })))];
    candidate.timeline = [{
      window: `${long.startInstant}/${long.endInstant}`,
      layer: "annual",
      themes: [],
      conditions: [],
      clarity: "bounded",
      evidenceClaimIds: ["claim-decade"],
    }];
    const result = await validate(fixture, candidate);
    expect(result.valid).toBe(false);
    // The window equals the cited occurrence's own instants, so only the `record.layer !== timeline.layer`
    // branch can reject it. The layer-mismatch gate fires for the same entry at its own path.
    expect(result.errors.map(({ code, path }) => `${code}@${path}`).sort()).toEqual([
      "TEMPORAL_TIMELINE_LAYER_MISMATCH@/report/timeline/0/layer",
      "TEMPORAL_WINDOW_MISMATCH@/report/timeline/0/window",
    ]);
  });

  it("keeps the long-cycle window gate unchanged for a long-cycle entry", async () => {
    const fixture = await setup();
    const i = occurrenceIndex(fixture.temporalResult, "long-cycle");
    const real = occurrences(fixture.temporalResult)[i]!;
    const evidence = (path: string) => evidenceFor(fixture.context, path, { method: LONG_METHOD, claim: LONG_CLAIM, layer: "long-cycle" });
    const build = (window: string) => {
      const candidate = structuredClone(fixture.context.reportScaffold) as Record<string, any>;
      candidate.domainAnalysis = [block("claim-decade", LONG_CLAIM, [
        evidence(`temporal.occurrences[${i}].palaceId`),
        evidence(`temporal.occurrences[${i}].scopeIds[0]`),
      ])];
      candidate.timeline = [{ window, layer: "long-cycle", themes: [], conditions: [], clarity: "bounded", evidenceClaimIds: ["claim-decade"] }];
      return candidate;
    };
    const good = await validate(fixture, build(`${real.startInstant}/${real.endInstant}`));
    expect(good.errors).toEqual([]);
    const bad = await validate(fixture, build(ANNUAL_WINDOW));
    expect(codes(bad)).toContain("TEMPORAL_WINDOW_MISMATCH");
  });

  it("does not accept the annual layer when the annual card is not active, while long-cycle stays accepted", async () => {
    const fixture = await setup();
    const manifest = {
      ...runtimeValidationManifest,
      methods: runtimeValidationManifest.methods.map((method) => (
        method.id === ANNUAL_METHOD ? { ...method, state: "unavailable" as const, temporalLayers: [] } : method
      )),
    } as typeof runtimeValidationManifest;
    const dependencies = {
      runtimeManifest: manifest,
      prepareInterpretation: async (input: Parameters<typeof prepareInterpretation>[0]) => {
        const context = await prepareInterpretation(input);
        return {
          ...context,
          temporalAvailability: {
            ...context.temporalAvailability,
            annual: { available: false, reason: "The annual card is not active." },
          },
        } as InterpretationContextV1;
      },
    };
    const run = (report: unknown) => validateRuntimeReportForTest({
      canonicalResult: fixture.natal,
      temporalResult: fixture.temporalResult,
      readingContract: fixture.contract,
      preparedContextDigest: fixture.context.preparedContextDigest,
      report,
      attempt: 1,
    }, dependencies as never);
    const annual = await run(annualWindowReport(fixture));
    expect(annual.valid).toBe(false);
    expect(codes(annual)).toContain("TEMPORAL_LAYER_UNAVAILABLE");

    const i = occurrenceIndex(fixture.temporalResult, "long-cycle");
    const real = occurrences(fixture.temporalResult)[i]!;
    const candidate = structuredClone(fixture.context.reportScaffold) as Record<string, any>;
    candidate.domainAnalysis = [block("claim-decade", LONG_CLAIM, [
      `temporal.occurrences[${i}].palaceId`,
      `temporal.occurrences[${i}].scopeIds[0]`,
    ].map((path) => evidenceFor(fixture.context, path, { method: LONG_METHOD, claim: LONG_CLAIM, layer: "long-cycle" })))];
    candidate.timeline = [{
      window: `${real.startInstant}/${real.endInstant}`,
      layer: "long-cycle",
      themes: [],
      conditions: [],
      clarity: "bounded",
      evidenceClaimIds: ["claim-decade"],
    }];
    const long = await run(candidate);
    expect(long.errors).toEqual([]);
    expect(long.valid).toBe(true);
  });
});

describe("Ziwei annual (Phase B) runtime pipeline: transformation-tuple gate", () => {
  it("accepts a transformation tuple from one ownership relationFact", async () => {
    const fixture = await setup();
    const i = relationIndex(fixture.temporalResult, isAnnualOwnership);
    const result = await validate(fixture, tupleReport(fixture, tuplePaths(i)));
    expect(codes(result)).not.toContain("EVIDENCE_OCCURRENCE_DUPLICATE");
    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);
  });

  it("rejects a tuple mixed from two relationFacts", async () => {
    const fixture = await setup();
    const a = relationIndex(fixture.temporalResult, isAnnualOwnership, 0);
    const b = relationIndex(fixture.temporalResult, isAnnualOwnership, 1);
    const paths = [tuplePaths(a)[0]!, tuplePaths(a)[1]!, tuplePaths(b)[2]!];
    const result = await validate(fixture, tupleReport(fixture, paths));
    expect(result.valid).toBe(false);
    expect(codes(result)).toContain("TEMPORAL_TUPLE_MISMATCH");
  });

  it("rejects a tuple missing one of the three paths", async () => {
    const fixture = await setup();
    const i = relationIndex(fixture.temporalResult, isAnnualOwnership);
    for (const dropped of [0, 1, 2]) {
      const paths = tuplePaths(i).filter((_, index) => index !== dropped);
      const result = await validate(fixture, tupleReport(fixture, paths));
      expect(result.valid, `dropped ${dropped}`).toBe(false);
      expect(codes(result), `dropped ${dropped}`).toContain("TEMPORAL_TUPLE_MISMATCH");
    }
  });

  it("rejects a tuple citing a non-ownership annual relationFact", async () => {
    const fixture = await setup();
    const i = relationIndex(fixture.temporalResult, (fact) => (
      fact.relationId === "ziwei.relation.palace-co-location" && fact.activationLayer === "annual"
    ));
    // A co-location fact carries no transformationId, so only two participant paths exist: this
    // rejection is by incompleteness. The relationId branch is isolated by the next test.
    const paths = [
      `temporal.relationFacts[${i}].participantIds[0]`,
      `temporal.relationFacts[${i}].participantIds[1]`,
      `temporal.relationFacts[${i}].transformationId`,
    ].filter((path) => fixture.context.evidenceIndex.some((entry) => entry.factPath === path));
    const result = await validate(fixture, tupleReport(fixture, paths));
    expect(result.valid).toBe(false);
    expect(codes(result)).toContain("TEMPORAL_TUPLE_MISMATCH");
  });

  it("rejects a complete three-path tuple whose relationFact is not an ownership relation", async () => {
    const base = await setup();
    const coLocation = relationIndex(base.temporalResult, (fact) => (
      fact.relationId === "ziwei.relation.palace-co-location" && fact.activationLayer === "annual"
    ));
    const mutated = structuredClone(base.temporalResult) as { relationFacts: RelationFact[] };
    mutated.relationFacts[coLocation]!.transformationId = "ziwei.transformation.lu";
    const context = await prepareInterpretation({
      system: "ziwei",
      canonicalResult: base.natal,
      temporalResult: mutated as never,
      readingContract: base.contract,
    });
    const fixture: Fixture = { ...base, temporalResult: mutated as never, context };
    const paths = tuplePaths(coLocation);
    for (const path of paths) {
      expect(context.evidenceIndex.some((entry) => entry.factPath === path), path).toBe(true);
    }
    const result = await validate(fixture, tupleReport(fixture, paths));
    const base0 = "/report/domainAnalysis/0/supportingEvidence";
    expect(result.errors.map(({ code, path }) => `${code}@${path}`)).toEqual([
      `TEMPORAL_TUPLE_MISMATCH@${base0}/0`,
      `TEMPORAL_TUPLE_MISMATCH@${base0}/1`,
      `TEMPORAL_TUPLE_MISMATCH@${base0}/2`,
    ]);
    expect(result.valid).toBe(false);
  });

  it("rejects relationFacts paths cited under the annual-window claim", async () => {
    const fixture = await setup();
    const ownership = relationIndex(fixture.temporalResult, isAnnualOwnership);
    const coLocation = relationIndex(fixture.temporalResult, (fact) => (
      fact.relationId === "ziwei.relation.palace-co-location" && fact.activationLayer === "annual"
    ));
    const cases: Array<[string, string]> = [
      ["ownership participant", `temporal.relationFacts[${ownership}].participantIds[0]`],
      ["co-location participant", `temporal.relationFacts[${coLocation}].participantIds[0]`],
    ];
    for (const [label, path] of cases) {
      const report = annualWindowReport(fixture);
      report.domainAnalysis[0].supportingEvidence.push(
        evidenceFor(fixture.context, path, { method: ANNUAL_METHOD, claim: WINDOW_CLAIM, layer: "annual" }),
      );
      const result = await validate(fixture, report);
      expect(result.errors.map(({ code, path: at }) => `${code}@${at}`), label).toEqual([
        "TEMPORAL_FACT_PATH_MISMATCH@/report/domainAnalysis/0/supportingEvidence/2",
      ]);
    }
  });

  it("rejects relationFacts paths cited as counterEvidence under the annual-window claim", async () => {
    const fixture = await setup();
    const ownership = relationIndex(fixture.temporalResult, isAnnualOwnership);
    const report = annualWindowReport(fixture);
    report.domainAnalysis[0].counterEvidence.push(
      evidenceFor(fixture.context, `temporal.relationFacts[${ownership}].participantIds[0]`, { method: ANNUAL_METHOD, claim: WINDOW_CLAIM, layer: "annual" }),
    );
    const result = await validate(fixture, report);
    expect(result.errors.map(({ code, path }) => `${code}@${path}`)).toEqual([
      "TEMPORAL_FACT_PATH_MISMATCH@/report/domainAnalysis/0/counterEvidence/0",
    ]);
    expect(result.valid).toBe(false);
  });

  it("still accepts a normal annual-window report with no errors", async () => {
    const fixture = await setup();
    const result = await validate(fixture, annualWindowReport(fixture));
    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);
  });
});

import { describe, expect, it, vi } from "vitest";

import { BaziCalculator } from "../src/calculators/bazi-calculator.js";
import { LiuyaoCalculator } from "../src/calculators/liuyao-calculator.js";
import { ZiweiCalculator } from "../src/calculators/ziwei-calculator.js";
import { prepareInterpretation } from "../src/interpretation/runtime/prepare-interpretation.js";
import { validateInterpretationReportV2 } from "../src/reports/validate-report-v2.js";
import {
  interpretationValidationResultSchema,
  validateInterpretationReportInputSchema,
  validateInterpretationReportTool,
  validateInterpretationReportToolForTest,
} from "../src/tools/validate-interpretation-report.js";

function questionContract() {
  return {
    requestType: "question" as const,
    domains: ["question"],
    targetPeriod: null,
    language: "en" as const,
    schoolProfileId: "liuyao.school.jingfang-zengshan.v1",
  };
}

async function invalidInput(attempt: 1 | 2) {
  const canonicalResult = await new LiuyaoCalculator().calculate({
    system: "liuyao",
    liuyao: { lines: [7, 8, 9, 7, 8, 6] },
  });
  const readingContract = questionContract();
  const context = await prepareInterpretation({ system: "liuyao", canonicalResult, readingContract });
  return {
    canonicalResult,
    readingContract,
    preparedContextDigest: context.preparedContextDigest,
    report: { schemaVersion: "not-report-v2" },
    attempt,
  };
}

async function factsOnlyFixture(
  system: "bazi" | "ziwei" | "liuyao",
  attempt: 1 | 2 = 2,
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
    targetPeriod: null,
    language: "en" as const,
    schoolProfileId: system === "bazi"
      ? "bazi.school.ziping-structure.v1" as const
      : system === "ziwei"
        ? "ziwei.school.zhongzhou.v1" as const
        : "liuyao.school.jingfang-zengshan.v1" as const,
  };
  const context = await prepareInterpretation({ system, canonicalResult, readingContract });
  return {
    context,
    input: {
      canonicalResult,
      readingContract,
      preparedContextDigest: context.preparedContextDigest,
      report: { schemaVersion: "invalid-candidate", candidateText: "CANDIDATE-PROSE-MARKER" },
      attempt,
    },
  };
}

describe("validate_interpretation_report tool", () => {
  it("accepts a closed-world optional temporal result", async () => {
    const { input } = await factsOnlyFixture("bazi", 1);
    const temporalResult = { marker: "exact-temporal-object", nested: { layer: 1 } };

    expect(validateInterpretationReportInputSchema.safeParse({ ...input, temporalResult }).success).toBe(true);
    expect(validateInterpretationReportInputSchema.safeParse({
      ...input,
      temporalResult,
      unexpectedSibling: true,
    }).success).toBe(false);
  });

  it("snapshots and forwards the exact temporal object to validation and attempt-two fallback preparation", async () => {
    const { context, input } = await factsOnlyFixture("bazi", 2);
    const temporalResult = { marker: "exact-temporal-object", nested: { layer: 1 } };
    const expectedTemporal = structuredClone(temporalResult);
    const validationInputs: any[] = [];
    const fallbackInputs: any[] = [];
    let releaseValidation!: () => void;
    const validationBarrier = new Promise<void>((resolve) => { releaseValidation = resolve; });

    const pending = validateInterpretationReportToolForTest({
      ...input,
      temporalResult,
      preparedContextDigest: context.preparedContextDigest,
    }, {
      validateRuntimeReport: async (captured) => {
        validationInputs.push(captured);
        await validationBarrier;
        return {
          schemaVersion: "omds.interpretation-validation.v1" as const,
          valid: false,
          attempt: 2 as const,
          calculationDigest: context.calculationDigest,
          errors: [{ code: "REPORT_SCHEMA_INVALID", path: "/report", message: "Static error." }],
        };
      },
      prepareInterpretation: async (captured) => {
        fallbackInputs.push(captured);
        return context;
      },
    });
    temporalResult.marker = "caller-mutation";
    temporalResult.nested.layer = 9;
    releaseValidation();
    const result = await pending;

    expect(result).toMatchObject({ structuredContent: { nextAction: "render-facts-only" } });
    expect(validationInputs).toHaveLength(1);
    expect(fallbackInputs).toHaveLength(1);
    expect(validationInputs[0].temporalResult).toEqual(expectedTemporal);
    expect(fallbackInputs[0].temporalResult).toEqual(expectedTemporal);
    expect(validationInputs[0].temporalResult).not.toBe(temporalResult);
    expect(fallbackInputs[0].temporalResult).toBe(validationInputs[0].temporalResult);
  });

  it("returns an isolated valid report snapshot when the caller mutates nested candidate data during recomputation", async () => {
    const canonicalResult = await new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: { lines: [7, 8, 9, 7, 8, 6] },
    });
    const readingContract = questionContract();
    const context = await prepareInterpretation({ system: "liuyao", canonicalResult, readingContract });
    const candidate = structuredClone(context.reportScaffold);
    const expected = structuredClone(candidate);

    const pending = validateInterpretationReportTool({
      canonicalResult,
      readingContract,
      preparedContextDigest: context.preparedContextDigest,
      report: candidate,
      attempt: 1,
    });
    candidate.limitations.length = 0;
    candidate.readingContract.domains.push("mutation-marker");
    candidate.readingContract.language = "vi";
    const result = await pending;

    expect(result).toMatchObject({
      structuredContent: { valid: true, nextAction: "render-validated" },
    });
    expect(result.structuredContent.validatedReport).toEqual(expected);
    expect(validateInterpretationReportV2(result.structuredContent.validatedReport)).toEqual({ valid: true, errors: [] });
  });

  it.each([
    ["bazi", "bazi.school.ziping-structure.v1", "career"],
    ["ziwei", "ziwei.school.zhongzhou.v1", "career"],
    ["liuyao", "liuyao.school.jingfang-zengshan.v1", "question"],
  ] as const)("returns the exact validated %s report", async (system, schoolProfileId, domain) => {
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
      domains: [domain],
      targetPeriod: null,
      language: "en" as const,
      schoolProfileId,
    };
    const context = await prepareInterpretation({ system, canonicalResult, readingContract });
    const candidate = context.reportScaffold;

    const result = await validateInterpretationReportTool({
      canonicalResult,
      readingContract,
      preparedContextDigest: context.preparedContextDigest,
      report: candidate,
      attempt: 1,
    });

    expect(result).toMatchObject({
      structuredContent: {
        valid: true,
        attempt: 1,
        calculationDigest: context.calculationDigest,
        nextAction: "render-validated",
        validatedReport: {
          ...candidate,
          calculationDigest: context.calculationDigest,
        },
        errors: [],
      },
    });
    expect(result.structuredContent).not.toHaveProperty("fallback");
  });

  it("returns repair errors but no widget report on attempt one", async () => {
    const result = await validateInterpretationReportTool(await invalidInput(1));

    expect(result).toMatchObject({
      structuredContent: { valid: false, attempt: 1, nextAction: "repair-once" },
    });
    expect(result.structuredContent).not.toHaveProperty("fallback");
    expect(result.structuredContent).not.toHaveProperty("validatedReport");
  });

  it("returns facts-only fallback on attempt two", async () => {
    const result = await validateInterpretationReportTool(await invalidInput(2));

    expect(result).toMatchObject({
      structuredContent: { valid: false, attempt: 2, nextAction: "render-facts-only" },
    });
    expect(result.structuredContent.fallback.schemaVersion).toBe("inner-lens.facts-only-report.v1");
    expect(result.structuredContent).not.toHaveProperty("validatedReport");
  });

  it("keeps required-limitation failures static across actual attempt one and attempt two", async () => {
    const { context, input } = await factsOnlyFixture("bazi", 1);
    const marker = "PRIVATE-TOOL-LIMITATION-MARKER";
    const candidate = structuredClone(context.reportScaffold) as any;
    candidate.limitations = [marker];

    const attemptOne = await validateInterpretationReportTool({ ...input, report: candidate, attempt: 1 });
    const attemptTwo = await validateInterpretationReportTool({ ...input, report: candidate, attempt: 2 });

    expect(attemptOne).toMatchObject({
      structuredContent: {
        valid: false,
        attempt: 1,
        nextAction: "repair-once",
        errors: expect.arrayContaining([expect.objectContaining({
          code: "REPORT_REQUIRED_LIMITATION_MISSING",
          path: "/report/limitations",
        })]),
      },
    });
    expect(attemptOne.structuredContent).not.toHaveProperty("validatedReport");
    expect(attemptOne.structuredContent).not.toHaveProperty("fallback");
    expect(attemptTwo).toMatchObject({
      structuredContent: {
        valid: false,
        attempt: 2,
        nextAction: "render-facts-only",
        errors: expect.arrayContaining([expect.objectContaining({
          code: "REPORT_REQUIRED_LIMITATION_MISSING",
          path: "/report/limitations",
        })]),
        fallback: { calculationDigest: context.calculationDigest },
      },
    });
    expect(JSON.stringify(attemptOne)).not.toContain(marker);
    expect(JSON.stringify(attemptTwo)).not.toContain(marker);
  });

  it.each(["bazi", "ziwei", "liuyao"] as const)(
    "builds a deterministic %s fallback from available authoritative evidence only",
    async (system) => {
      const { context, input } = await factsOnlyFixture(system);

      const [first, second] = await Promise.all([
        validateInterpretationReportTool(input),
        validateInterpretationReportTool(input),
      ]);

      expect(first).toEqual(second);
      expect(first).toMatchObject({
        structuredContent: {
          calculationDigest: context.calculationDigest,
          fallback: {
            subjectLabel: "Subject",
            system,
            language: context.readingContract.language,
            calculationSchemaVersion: context.calculationSchemaVersion,
            calculationDigest: context.calculationDigest,
            schoolProfileId: context.schoolProfile.id,
            timeBasis: null,
            inputConfidence: context.reportScaffold.inputConfidence,
            validationLimitations: ["INTERPRETATION_REPORT_INVALID", "TIME_BASIS_NOT_CANONICAL"],
          },
        },
      });
      const fallback = first.structuredContent.fallback;
      const actualFacts = fallback.canonicalFactGroups.flatMap(({ facts }) => facts);
      const expectedFacts = context.evidenceIndex
        .filter(({ availability }) => availability === "available")
        .map(({ availability: _availability, temporalLayer: _temporalLayer, ...fact }) => fact);
      expect(actualFacts).toEqual(expectedFacts);
      const serialized = JSON.stringify(fallback);
      expect(serialized).not.toContain("CANDIDATE-PROSE-MARKER");
      for (const forbidden of ["interpretations", "recommendations", "scenarios", "timeline", "display", "viewModel", "methodPlan"]) {
        expect(fallback).not.toHaveProperty(forbidden);
      }
    },
  );

  it("uses the recomputed digest for stale attempt-two input and never echoes candidate prose", async () => {
    const { context, input } = await factsOnlyFixture("liuyao");
    const result = await validateInterpretationReportTool({
      ...input,
      preparedContextDigest: "stale-digest-marker",
    });

    expect(result).toMatchObject({
      structuredContent: {
        valid: false,
        attempt: 2,
        calculationDigest: context.calculationDigest,
        errors: expect.arrayContaining([expect.objectContaining({ code: "REPORT_DIGEST_MISMATCH" })]),
        fallback: { calculationDigest: context.calculationDigest },
      },
    });
    expect(JSON.stringify(result)).not.toContain("stale-digest-marker");
    expect(JSON.stringify(result)).not.toContain("CANDIDATE-PROSE-MARKER");
  });

  it("falls back when a candidate cites a currently unavailable production method", async () => {
    const { context, input } = await factsOnlyFixture("ziwei");
    const source = context.evidenceIndex[0]!;
    const candidate = structuredClone(context.reportScaffold) as any;
    candidate.domainAnalysis = [{
      claimId: "candidate-claim",
      claimRuleId: "ziwei.claim.inactive.v1",
      domain: "career",
      centralFinding: "CANDIDATE-UNAVAILABLE-METHOD-MARKER",
      supportingEvidence: [{
        evidenceId: source.evidenceId,
        factPath: source.factPath,
        canonicalIds: source.canonicalIds,
        methodCardId: context.methodPlan[0]!.methodCardId,
        claimRuleId: "ziwei.claim.inactive.v1",
        temporalLayer: source.temporalLayer,
        provenanceRef: source.provenanceRef,
      }],
      counterEvidence: [],
      mechanism: "candidate mechanism",
      favorableExpression: "candidate favorable",
      adverseExpression: "candidate adverse",
      activationConditions: ["candidate condition"],
      observableSignals: ["candidate signal"],
      supportLevel: "strong-support",
      limitations: ["candidate limitation"],
    }];

    const result = await validateInterpretationReportTool({ ...input, report: candidate });

    expect(result).toMatchObject({
      structuredContent: {
        valid: false,
        nextAction: "render-facts-only",
        errors: expect.arrayContaining([expect.objectContaining({ code: "METHOD_CARD_UNAVAILABLE" })]),
      },
    });
    expect(JSON.stringify(result)).not.toContain("CANDIDATE-UNAVAILABLE-METHOD-MARKER");
  });

  it("sorts attempt-one errors by path then code and returns no report payload", async () => {
    const { input } = await factsOnlyFixture("liuyao", 1);
    const result = await validateInterpretationReportTool({
      ...input,
      preparedContextDigest: "stale-attempt-one",
    });

    expect(result).toMatchObject({ structuredContent: { nextAction: "repair-once" } });
    const errors = result.structuredContent.errors;
    expect(errors).toEqual([...errors].sort((left, right) => (
      left.path.localeCompare(right.path) || left.code.localeCompare(right.code)
    )));
    expect(result.structuredContent).not.toHaveProperty("fallback");
    expect(result.structuredContent).not.toHaveProperty("validatedReport");
  });

  it("returns only the fixed safe envelope for malformed or hostile direct inputs", async () => {
    const { input } = await factsOnlyFixture("liuyao");
    const marker = "VALIDATION-DIRECT-HOSTILE-MARKER";
    const getter = vi.fn(() => marker);
    const accessorInput: Record<string, unknown> = { ...input };
    Object.defineProperty(accessorInput, "report", { enumerable: true, get: getter });
    const temporalGetter = vi.fn(() => marker);
    const temporalAccessor = { nested: {} as Record<string, unknown> };
    Object.defineProperty(temporalAccessor.nested, "marker", { enumerable: true, get: temporalGetter });
    const customPrototype = Object.setPrototypeOf({ ...input }, { inheritedMarker: marker });
    const cyclic: Record<string, unknown> = { ...input };
    cyclic.self = cyclic;
    const enrichedCanonical = {
      ...input,
      canonicalResult: { ...input.canonicalResult, unexpectedPersonName: marker },
    };
    const incompatibleTarget = {
      ...input,
      readingContract: {
        ...input.readingContract,
        targetPeriod: { start: "2026", end: "2026", granularity: "annual" },
      },
    };
    const cases = [
      { ...input, unexpectedKey: marker },
      { ...input, attempt: 3, report: { marker } },
      { ...input, report: [marker] },
      accessorInput,
      { ...input, temporalResult: temporalAccessor },
      customPrototype,
      cyclic,
      enrichedCanonical,
      incompatibleTarget,
    ];

    for (const hostile of cases) {
      const result = await validateInterpretationReportTool(hostile);
      expect(result).toEqual({
        isError: true,
        content: [{ type: "text", text: "VALIDATION_UNAVAILABLE: Interpretation report validation is unavailable for this input." }],
      });
      expect(JSON.stringify(result)).not.toContain(marker);
    }
    expect(getter).not.toHaveBeenCalled();
    expect(temporalGetter).not.toHaveBeenCalled();
  });

  it("rejects proxy-backed direct input with the fixed result and documents reflective trap side effects", async () => {
    const { context, input } = await factsOnlyFixture("liuyao", 1);
    const marker = "NESTED-REPORT-SAFETY-MARKER";
    const get = vi.fn(() => {
      throw new Error(marker);
    });
    const getPrototypeOf = vi.fn(Reflect.getPrototypeOf);
    const ownKeys = vi.fn(Reflect.ownKeys);
    const getOwnPropertyDescriptor = vi.fn(Reflect.getOwnPropertyDescriptor);
    const proxiedReport = new Proxy(structuredClone(context.reportScaffold), {
      get,
      getOwnPropertyDescriptor,
      getPrototypeOf,
      ownKeys,
    });
    const proxied = await validateInterpretationReportTool({ ...input, report: proxiedReport });

    expect(proxied).toEqual({
      isError: true,
      content: [{ type: "text", text: "VALIDATION_UNAVAILABLE: Interpretation report validation is unavailable for this input." }],
    });
    expect(JSON.stringify(proxied)).not.toContain(marker);
    expect(getPrototypeOf.mock.calls.length + ownKeys.mock.calls.length + getOwnPropertyDescriptor.mock.calls.length)
      .toBeGreaterThan(0);
    expect(get).not.toHaveBeenCalled();
  });

  it("rejects nested unsafe ordinary JSON without invoking accessors", async () => {
    const { context, input } = await factsOnlyFixture("liuyao", 1);
    const marker = "NESTED-REPORT-SAFETY-MARKER";
    const nestedAccessor = structuredClone(context.reportScaffold) as any;
    const getter = vi.fn(() => marker);
    Object.defineProperty(nestedAccessor.readingContract, "language", { enumerable: true, get: getter });
    const nestedCycle = structuredClone(context.reportScaffold) as any;
    nestedCycle.readingContract.self = nestedCycle.readingContract;
    const nestedPrototype = structuredClone(context.reportScaffold) as any;
    Object.setPrototypeOf(nestedPrototype.readingContract.domains, { marker });

    for (const report of [nestedAccessor, nestedCycle, nestedPrototype]) {
      const result = await validateInterpretationReportTool({ ...input, report });
      expect(result).toEqual({
        isError: true,
        content: [{ type: "text", text: "VALIDATION_UNAVAILABLE: Interpretation report validation is unavailable for this input." }],
      });
      expect(JSON.stringify(result)).not.toContain(marker);
    }
    expect(getter).not.toHaveBeenCalled();
  });

  it("rejects impossible both/neither render payload states", async () => {
    const valid = await validateInterpretationReportTool(await invalidInput(2));
    const fallbackResult = valid.structuredContent;

    expect(interpretationValidationResultSchema.safeParse({
      ...fallbackResult,
      validatedReport: {},
    }).success).toBe(false);
    const { fallback: _fallback, ...neither } = fallbackResult;
    expect(interpretationValidationResultSchema.safeParse(neither).success).toBe(false);
    expect(interpretationValidationResultSchema.safeParse({
      schemaVersion: "omds.interpretation-validation.v1",
      valid: true,
      attempt: 1,
      calculationDigest: "digest",
      errors: [],
      validatedReport: { schemaVersion: "not-report-v2" },
      nextAction: "render-validated",
    }).success).toBe(false);
  });
});

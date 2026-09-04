import { describe, expect, it } from "vitest";

import { BaziCalculator } from "../../src/calculators/bazi-calculator.js";
import { LiuyaoCalculator } from "../../src/calculators/liuyao-calculator.js";
import { ZiweiCalculator } from "../../src/calculators/ziwei-calculator.js";
import type { InterpretationContextV1 } from "../../src/interpretation/runtime/contracts.js";
import {
  validateRuntimeReport,
  validateRuntimeReportForTest,
} from "../../src/interpretation/runtime/validate-runtime-report.js";
import {
  runtimeValidationManifest,
  type RuntimeValidationManifestV2,
} from "../../src/standards/generated/runtime-validation-manifest.js";
import { compatibilityManifest } from "../../src/standards/generated/compatibility-manifest.js";
import { preparedContextDigest } from "../../src/interpretation/runtime/prepared-context-digest.js";

const schoolProfileId = "ziwei.school.zhongzhou.v1";
const methodCardId = "ziwei.method.synthetic-binding.v1";
const claimRuleId = "ziwei.claim.synthetic-binding.v1";

function contract() {
  return {
    requestType: "natal" as const,
    domains: ["life"],
    targetPeriod: null,
    language: "en" as const,
    schoolProfileId,
  };
}

async function canonicalZiweiProfile() {
  return new ZiweiCalculator().calculate({
    system: "ziwei",
    birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
  });
}

async function canonicalBaziProfile(birthDate: string) {
  return new BaziCalculator().calculate({
    system: "bazi",
    birth: { birthDate, birthTime: "21:00", gender: "M" },
  });
}

async function productionPreparationInput(system: "liuyao" | "bazi" | "ziwei") {
  if (system === "liuyao") {
    return {
      system,
      canonicalResult: await new LiuyaoCalculator().calculate({
        system,
        liuyao: { lines: [7, 8, 9, 7, 8, 6] },
      }),
      readingContract: {
        requestType: "question" as const,
        domains: ["question"],
        targetPeriod: null,
        language: "en" as const,
        schoolProfileId: "liuyao.school.jingfang-zengshan.v1" as const,
      },
    };
  }
  if (system === "bazi") {
    return {
      system,
      canonicalResult: await canonicalBaziProfile("1991-09-01"),
      readingContract: {
        requestType: "natal" as const,
        domains: ["career"],
        targetPeriod: null,
        language: "en" as const,
        schoolProfileId: "bazi.school.ziping-structure.v1" as const,
      },
    };
  }
  return {
    system,
    canonicalResult: await canonicalZiweiProfile(),
    readingContract: contract(),
  };
}

const activeManifest: RuntimeValidationManifestV2 = Object.freeze({
  version: 2,
  methods: [Object.freeze({
    id: methodCardId,
    version: 1,
    system: "ziwei",
    schoolProfileId,
    order: 1,
    classification: "primary",
    state: "active",
    requires: [schoolProfileId],
    claimRuleIds: [claimRuleId],
    allowedClaimCategories: ["domain-reflection"],
    prohibitedClaimCategories: [],
    obligationIds: ["counter-evidence-and-limits"],
    requiresCountercheck: true,
    temporalLayers: ["natal"],
    requiredSafetyCategories: [],
  })],
  claimRuleOwner: { [claimRuleId]: methodCardId },
  claimRules: {
    [claimRuleId]: Object.freeze({
      id: claimRuleId,
      owner: methodCardId,
      claimType: "domain-reflection",
      temporalLayers: ["natal"],
    }),
  },
});

async function activeContext(): Promise<InterpretationContextV1> {
  const { prepareInterpretation } = await import("../../src/interpretation/runtime/prepare-interpretation.js");
  const canonicalResult = await canonicalZiweiProfile();
  const prepared = await prepareInterpretation({
    system: "ziwei",
    canonicalResult,
    readingContract: contract(),
  });
  return Object.freeze({
    ...prepared,
    methodPlan: Object.freeze([{
      methodCardId,
      order: 1,
      classification: "primary" as const,
      temporalLayer: "natal" as const,
      status: "active" as const,
      prerequisites: [{ id: schoolProfileId, satisfied: true, reason: null }],
      obligations: ["counter-evidence-and-limits"],
    }]),
  });
}

function material(context: InterpretationContextV1) {
  const source = context.evidenceIndex[0]!;
  const evidence = {
    evidenceId: source.evidenceId,
    factPath: source.factPath,
    canonicalIds: [...source.canonicalIds],
    methodCardId,
    claimRuleId,
    temporalLayer: source.temporalLayer,
    provenanceRef: source.provenanceRef,
  };
  return {
    claimId: "claim-1",
    claimRuleId,
    domain: "life",
    centralFinding: "Bounded synthetic fixture finding.",
    supportingEvidence: [evidence],
    counterEvidence: [],
    mechanism: "Bounded synthetic mechanism.",
    favorableExpression: "Bounded synthetic favorable expression.",
    adverseExpression: "Bounded synthetic adverse expression.",
    activationConditions: ["The canonical fact is available."],
    observableSignals: ["The canonical fact can be checked."],
    supportLevel: "strong-support" as const,
    limitations: ["Counter evidence is unavailable for this bounded fixture."],
  };
}

function report(context: InterpretationContextV1) {
  const candidate = structuredClone(context.reportScaffold) as Record<string, unknown>;
  candidate.domainAnalysis = [material(context)];
  return candidate;
}

async function activeInput() {
  const [canonicalResult, context] = await Promise.all([canonicalZiweiProfile(), activeContext()]);
  return {
    canonicalResult,
    readingContract: contract(),
    preparedContextDigest: context.preparedContextDigest,
    report: report(context),
    attempt: 1 as const,
    context,
  };
}

async function validateActive(input: Awaited<ReturnType<typeof activeInput>>) {
  return validateRuntimeReportForTest({
    canonicalResult: input.canonicalResult,
    readingContract: input.readingContract,
    preparedContextDigest: input.preparedContextDigest,
    report: input.report,
    attempt: input.attempt,
  }, {
    runtimeManifest: activeManifest,
    prepareInterpretation: async () => input.context,
  });
}

describe("runtime report validation", () => {
  it("accepts the current limitations-only production report without activating a claim", async () => {
    const canonicalResult = await canonicalZiweiProfile();
    const { prepareInterpretation } = await import("../../src/interpretation/runtime/prepare-interpretation.js");
    const context = await prepareInterpretation({ system: "ziwei", canonicalResult, readingContract: contract() });
    const result = await validateRuntimeReport({
      canonicalResult,
      readingContract: contract(),
      preparedContextDigest: context.preparedContextDigest,
      report: context.reportScaffold,
      attempt: 1,
    });
    expect(result).toMatchObject({ valid: true, errors: [] });
  });

  it("rejects foreign domain, target, school, and compatibility identities even with current report headers", async () => {
    const { prepareInterpretation } = await import("../../src/interpretation/runtime/prepare-interpretation.js");
    const canonicalResult = await canonicalBaziProfile("1991-09-01");
    const currentContract = {
      requestType: "natal" as const,
      domains: ["career"],
      targetPeriod: null,
      language: "en" as const,
      schoolProfileId: "bazi.school.ziping-structure.v1" as const,
    };
    const current = await prepareInterpretation({ system: "bazi", canonicalResult, readingContract: currentContract });
    const [otherDomain, otherTarget, otherSchool] = await Promise.all([
      prepareInterpretation({
        system: "bazi",
        canonicalResult,
        readingContract: { ...currentContract, domains: ["relationships"] },
      }),
      prepareInterpretation({
        system: "bazi",
        canonicalResult,
        readingContract: {
          ...currentContract,
          targetPeriod: { start: "2026", end: "2026", granularity: "annual" as const },
        },
      }),
      prepareInterpretation({
        system: "bazi",
        canonicalResult,
        readingContract: {
          ...currentContract,
          schoolProfileId: "bazi.school.strength-balancing.v1" as const,
        },
      }),
    ]);
    const otherCompatibility = await preparedContextDigest({
      calculation: {
        digest: current.calculationDigest,
        schemaVersion: current.calculationSchemaVersion,
      },
      readingContract: current.readingContract,
      schoolProfile: current.schoolProfile,
      evidenceIndex: current.evidenceIndex,
      methodPlan: current.methodPlan,
      temporalAvailability: current.temporalAvailability,
      compatibility: { ...structuredClone(compatibilityManifest), version: 999 },
    });

    for (const foreignDigest of [
      otherDomain.preparedContextDigest,
      otherTarget.preparedContextDigest,
      otherSchool.preparedContextDigest,
      otherCompatibility,
    ]) {
      const result = await validateRuntimeReportForTest({
        canonicalResult,
        readingContract: currentContract,
        preparedContextDigest: foreignDigest,
        report: current.reportScaffold,
        attempt: 1,
      }, {
        runtimeManifest: runtimeValidationManifest,
        prepareInterpretation: async () => current,
      });
      expect(result.errors).toEqual([{
        code: "REPORT_DIGEST_MISMATCH",
        path: "/preparedContextDigest",
        message: "Prepared context digest does not match the authoritative context.",
      }]);
      expect(JSON.stringify(result.errors)).not.toContain(foreignDigest);
    }
  });

  it("recomputes preparation so canonical-result drift fails the digest and reading-contract drift fails the header", async () => {
    const { prepareInterpretation } = await import("../../src/interpretation/runtime/prepare-interpretation.js");
    const original = await canonicalZiweiProfile();
    const originalContext = await prepareInterpretation({ system: "ziwei", canonicalResult: original, readingContract: contract() });
    const drifted = await new ZiweiCalculator().calculate({
      system: "ziwei",
      birth: { birthDate: "1992-09-01", birthTime: "21:00", gender: "M" },
    });
    const canonicalDrift = await validateRuntimeReport({
      canonicalResult: drifted,
      readingContract: contract(),
      preparedContextDigest: originalContext.preparedContextDigest,
      report: originalContext.reportScaffold,
      attempt: 1,
    });
    const contractDrift = await validateRuntimeReport({
      canonicalResult: original,
      readingContract: { ...contract(), language: "vi" },
      preparedContextDigest: originalContext.preparedContextDigest,
      report: originalContext.reportScaffold,
      attempt: 1,
    });
    expect(canonicalDrift.errors).toContainEqual(expect.objectContaining({ code: "REPORT_DIGEST_MISMATCH" }));
    expect(contractDrift.errors).toContainEqual(expect.objectContaining({ code: "SCHOOL_HEADER_MISMATCH" }));
  });

  it("rejects cross-school Bazi report replay despite the unchanged calculation digest", async () => {
    const { prepareInterpretation } = await import("../../src/interpretation/runtime/prepare-interpretation.js");
    const canonicalResult = await canonicalBaziProfile("1991-09-01");
    const zipingContract = {
      requestType: "natal" as const,
      domains: ["career"],
      targetPeriod: null,
      language: "en" as const,
      schoolProfileId: "bazi.school.ziping-structure.v1" as const,
    };
    const strengthContract = {
      ...zipingContract,
      schoolProfileId: "bazi.school.strength-balancing.v1" as const,
    };
    const [ziping, strength] = await Promise.all([
      prepareInterpretation({ system: "bazi", canonicalResult, readingContract: zipingContract }),
      prepareInterpretation({ system: "bazi", canonicalResult, readingContract: strengthContract }),
    ]);
    expect(ziping.calculationDigest).toBe(strength.calculationDigest);

    await expect(validateRuntimeReport({
      canonicalResult,
      readingContract: zipingContract,
      preparedContextDigest: ziping.preparedContextDigest,
      report: ziping.reportScaffold,
      attempt: 1,
    })).resolves.toMatchObject({ valid: true, errors: [] });

    const replay = await validateRuntimeReport({
      canonicalResult,
      readingContract: strengthContract,
      preparedContextDigest: strength.preparedContextDigest,
      report: ziping.reportScaffold,
      attempt: 1,
    });
    expect(replay.valid).toBe(false);
    expect(replay.errors).toContainEqual(expect.objectContaining({ code: "SCHOOL_HEADER_MISMATCH" }));
  });

  it("rejects replay of a limitations-only Bazi report against a fresh Bazi context and caller digest", async () => {
    const { prepareInterpretation } = await import("../../src/interpretation/runtime/prepare-interpretation.js");
    const readingContract = {
      requestType: "natal" as const,
      domains: ["career"],
      targetPeriod: null,
      language: "en" as const,
      schoolProfileId: "bazi.school.ziping-structure.v1" as const,
    };
    const [canonicalA, canonicalB] = await Promise.all([
      canonicalBaziProfile("1991-09-01"),
      canonicalBaziProfile("1992-09-01"),
    ]);
    const [contextA, contextB] = await Promise.all([
      prepareInterpretation({ system: "bazi", canonicalResult: canonicalA, readingContract }),
      prepareInterpretation({ system: "bazi", canonicalResult: canonicalB, readingContract }),
    ]);
    expect(contextA.calculationDigest).not.toBe(contextB.calculationDigest);

    const result = await validateRuntimeReport({
      canonicalResult: canonicalB,
      readingContract,
      preparedContextDigest: contextB.preparedContextDigest,
      report: contextA.reportScaffold,
      attempt: 1,
    });

    expect(result.valid).toBe(false);
    expect(result.calculationDigest).toBe(contextB.calculationDigest);
    expect(result.errors).toContainEqual(expect.objectContaining({
      code: "REPORT_DIGEST_MISMATCH",
      path: "/report/calculationDigest",
    }));
  });

  it("returns a static marker-free error for a marker-bearing report digest", async () => {
    const canonicalResult = await canonicalBaziProfile("1991-09-01");
    const readingContract = {
      requestType: "natal" as const,
      domains: ["career"],
      targetPeriod: null,
      language: "en" as const,
      schoolProfileId: "bazi.school.ziping-structure.v1" as const,
    };
    const { prepareInterpretation } = await import("../../src/interpretation/runtime/prepare-interpretation.js");
    const context = await prepareInterpretation({ system: "bazi", canonicalResult, readingContract });
    const marker = "PRIVATE-REPORT-DIGEST-MARKER";
    const candidate = structuredClone(context.reportScaffold) as Record<string, unknown>;
    candidate.calculationDigest = marker;

    const result = await validateRuntimeReport({
      canonicalResult,
      readingContract,
      preparedContextDigest: context.preparedContextDigest,
      report: candidate,
      attempt: 1,
    });

    expect(result.errors).toContainEqual(expect.objectContaining({
      code: "REPORT_DIGEST_MISMATCH",
      path: "/report/calculationDigest",
    }));
    expect(JSON.stringify(result.errors)).not.toContain(marker);
  });

  it("requires every exact limitation prepared in the authoritative scaffold", async () => {
    const canonicalResult = await canonicalZiweiProfile();
    const { prepareInterpretation } = await import("../../src/interpretation/runtime/prepare-interpretation.js");
    const context = await prepareInterpretation({ system: "ziwei", canonicalResult, readingContract: contract() });
    const candidate = structuredClone(context.reportScaffold) as Record<string, unknown>;
    candidate.limitations = context.reportScaffold.limitations.slice(1);

    const result = await validateRuntimeReport({
      canonicalResult,
      readingContract: contract(),
      preparedContextDigest: context.preparedContextDigest,
      report: candidate,
      attempt: 1,
    });

    expect(result.errors).toContainEqual({
      code: "REPORT_REQUIRED_LIMITATION_MISSING",
      path: "/report/limitations",
      message: "Report limitations must include every limitation required by authoritative preparation.",
    });
  });

  it.each(["liuyao", "bazi", "ziwei"] as const)(
    "rejects removed or replaced required limitations for %s without echoing replacements",
    async (system) => {
      const input = await productionPreparationInput(system);
      const { prepareInterpretation } = await import("../../src/interpretation/runtime/prepare-interpretation.js");
      const context = await prepareInterpretation(input);
      const marker = `PRIVATE-${system.toUpperCase()}-LIMITATION-MARKER`;
      const required = [...context.reportScaffold.limitations];
      expect(required.length).toBeGreaterThan(1);
      const candidates = [
        required.filter((_, index) => index !== 1),
        required.map((value, index) => index === 1 ? marker : value),
        [],
        [marker],
      ];

      for (const limitations of candidates) {
        const candidate = { ...structuredClone(context.reportScaffold), limitations };
        const result = await validateRuntimeReport({
          canonicalResult: input.canonicalResult,
          readingContract: input.readingContract,
          preparedContextDigest: context.preparedContextDigest,
          report: candidate,
          attempt: 1,
        });
        expect(result.errors).toContainEqual(expect.objectContaining({
          code: "REPORT_REQUIRED_LIMITATION_MISSING",
          path: "/report/limitations",
        }));
        expect(JSON.stringify(result.errors)).not.toContain(marker);
        expect(result.errors).toEqual([...result.errors].sort((left, right) => (
          left.path.localeCompare(right.path) || left.code.localeCompare(right.code)
        )));
      }
    },
  );

  it.each(["liuyao", "bazi", "ziwei"] as const)(
    "allows nonsemantic required-limitation reordering and an additional bounded limitation for %s",
    async (system) => {
      const input = await productionPreparationInput(system);
      const { prepareInterpretation } = await import("../../src/interpretation/runtime/prepare-interpretation.js");
      const context = await prepareInterpretation(input);
      const candidate = {
        ...structuredClone(context.reportScaffold),
        limitations: [
          ...context.reportScaffold.limitations.toReversed(),
          "Additional bounded limitation supplied by the report author.",
        ],
      };

      await expect(validateRuntimeReport({
        canonicalResult: input.canonicalResult,
        readingContract: input.readingContract,
        preparedContextDigest: context.preparedContextDigest,
        report: candidate,
        attempt: 1,
      })).resolves.toMatchObject({ valid: true, errors: [] });
    },
  );

  it("rejects a material claim supported by a current production-unavailable method", async () => {
    const canonicalResult = await canonicalZiweiProfile();
    const { prepareInterpretation } = await import("../../src/interpretation/runtime/prepare-interpretation.js");
    const context = await prepareInterpretation({ system: "ziwei", canonicalResult, readingContract: contract() });
    const source = context.evidenceIndex[0]!;
    const candidate = structuredClone(context.reportScaffold) as any;
    candidate.domainAnalysis = [{
      ...material(context),
      claimRuleId: "ziwei.claim.inactive.v1",
      supportingEvidence: [{
        evidenceId: source.evidenceId,
        factPath: source.factPath,
        canonicalIds: source.canonicalIds,
        methodCardId: context.methodPlan[0]!.methodCardId,
        claimRuleId: "ziwei.claim.inactive.v1",
        temporalLayer: source.temporalLayer,
        provenanceRef: source.provenanceRef,
      }],
    }];
    const result = await validateRuntimeReport({
      canonicalResult,
      readingContract: contract(),
      preparedContextDigest: context.preparedContextDigest,
      report: candidate,
      attempt: 1,
    });
    expect(result.errors).toContainEqual(expect.objectContaining({ code: "METHOD_CARD_UNAVAILABLE" }));
  });

  it("binds a future active claim to its exact canonical occurrence", async () => {
    const result = await validateActive(await activeInput());
    expect(result).toMatchObject({ valid: true, errors: [], validatedReport: { system: "ziwei" } });
  });

  it("binds report input confidence to the freshly prepared scaffold", async () => {
    const input = await activeInput();
    (input.report as any).inputConfidence = "A";
    expect((await validateActive(input)).errors).toContainEqual(expect.objectContaining({ code: "REPORT_INPUT_CONFIDENCE_MISMATCH" }));
  });

  it("rejects a timeline layer that differs from its cited natal claim while annual timing is unavailable", async () => {
    const input = await activeInput();
    (input.report as any).timeline = [{
      window: "2026",
      layer: "annual",
      themes: ["fixture"],
      conditions: ["fixture"],
      clarity: "bounded",
      evidenceClaimIds: ["claim-1"],
    }];
    expect((await validateActive(input)).errors).toContainEqual(expect.objectContaining({ code: "TEMPORAL_TIMELINE_LAYER_MISMATCH" }));
  });

  it("rejects a timeline whose cited claim mixes canonical temporal layers", async () => {
    const input = await activeInput();
    const candidate = input.report as any;
    candidate.domainAnalysis[0].supportingEvidence.push({
      ...candidate.domainAnalysis[0].supportingEvidence[0],
      temporalLayer: "annual",
    });
    candidate.timeline = [{
      window: "2026",
      layer: "natal",
      themes: ["fixture"],
      conditions: ["fixture"],
      clarity: "bounded",
      evidenceClaimIds: ["claim-1"],
    }];
    expect((await validateActive(input)).errors).toContainEqual(expect.objectContaining({ code: "TEMPORAL_TIMELINE_LAYER_MISMATCH" }));
  });

  it("rejects two canonical fields from one nested source occurrence", async () => {
    const input = await activeInput();
    const occurrences = input.context.evidenceIndex.filter(({ factPath }) => factPath.startsWith("palaces[0].stars[0]."));
    expect(occurrences).toHaveLength(4);
    const candidate = input.report as any;
    candidate.domainAnalysis[0].supportingEvidence = occurrences.slice(0, 2).map((source) => ({
      evidenceId: source.evidenceId,
      factPath: source.factPath,
      canonicalIds: source.canonicalIds,
      methodCardId,
      claimRuleId,
      temporalLayer: source.temporalLayer,
      provenanceRef: source.provenanceRef,
    }));
    expect((await validateActive(input)).errors).toContainEqual(expect.objectContaining({ code: "EVIDENCE_OCCURRENCE_DUPLICATE" }));
  });

  it("rejects a domain analysis block outside the requested domains", async () => {
    const input = await activeInput();
    (input.report as any).domainAnalysis[0].domain = "health";
    expect((await validateActive(input)).errors).toContainEqual(expect.objectContaining({ code: "REPORT_DOMAIN_UNREQUESTED" }));
  });

  it("does not treat structural diagnosis labels as requested subject domains", async () => {
    const input = await activeInput();
    const candidate = input.report as any;
    candidate.structuralDiagnosis = [structuredClone(candidate.domainAnalysis[0])];
    candidate.structuralDiagnosis[0].domain = "health";
    candidate.domainAnalysis = [];
    expect(await validateActive(input)).toMatchObject({ valid: true, errors: [] });
  });

  it("rejects duplicate material claim IDs before links can become ambiguous", async () => {
    const input = await activeInput();
    const source = input.context.evidenceIndex.find(({ factPath }) => factPath === "lifePalaceId")!;
    const candidate = input.report as any;
    candidate.structuralDiagnosis = [{
      ...structuredClone(candidate.domainAnalysis[0]),
      supportingEvidence: [{
        evidenceId: source.evidenceId,
        factPath: source.factPath,
        canonicalIds: source.canonicalIds,
        methodCardId,
        claimRuleId,
        temporalLayer: source.temporalLayer,
        provenanceRef: source.provenanceRef,
      }],
    }];
    expect((await validateActive(input)).errors).toContainEqual(expect.objectContaining({ code: "REPORT_CLAIM_ID_DUPLICATE" }));
  });

  it("rejects an uncited material block without attempting to read its prose", async () => {
    const input = await activeInput();
    (input.report as any).domainAnalysis[0].supportingEvidence = [];
    (input.report as any).domainAnalysis[0].supportLevel = "exploratory";
    const result = await validateActive(input);
    expect(result.errors).toContainEqual(expect.objectContaining({ code: "EVIDENCE_MATERIAL_BLOCK_UNCITED" }));
  });

  it.each([
    ["prepared digest drift", (input: Awaited<ReturnType<typeof activeInput>>) => { input.preparedContextDigest = "wrong-digest"; }, "REPORT_DIGEST_MISMATCH"],
    ["header calculation drift", (input: Awaited<ReturnType<typeof activeInput>>) => { (input.report as any).calculationSchemaVersion = "omds.ziwei-profile.other"; }, "SCHOOL_HEADER_MISMATCH"],
    ["header system drift", (input: Awaited<ReturnType<typeof activeInput>>) => {
      (input.report as any).system = "bazi";
      (input.report as any).schoolProfileIds = ["bazi.school.ziping-structure.v1"];
      (input.report as any).readingContract.schoolProfileId = "bazi.school.ziping-structure.v1";
    }, "SCHOOL_HEADER_MISMATCH"],
    ["display evidence", (input: Awaited<ReturnType<typeof activeInput>>) => { (input.report as any).domainAnalysis[0].supportingEvidence[0].factPath = "display.marker"; }, "EVIDENCE_PATH_FORBIDDEN"],
    ["wrong canonical ID", (input: Awaited<ReturnType<typeof activeInput>>) => { (input.report as any).domainAnalysis[0].supportingEvidence[0].canonicalIds = ["ziwei.star.invented.v1"]; }, "EVIDENCE_CANONICAL_ID_MISMATCH"],
    ["wrong provenance", (input: Awaited<ReturnType<typeof activeInput>>) => { (input.report as any).domainAnalysis[0].supportingEvidence[0].provenanceRef = "provenance[999]"; }, "EVIDENCE_PROVENANCE_MISMATCH"],
    ["wrong claim owner", (input: Awaited<ReturnType<typeof activeInput>>) => { (input.report as any).domainAnalysis[0].supportingEvidence[0].claimRuleId = "bazi.claim.domain.work.v1"; }, "METHOD_CLAIM_OWNER_MISMATCH"],
    ["wrong temporal layer", (input: Awaited<ReturnType<typeof activeInput>>) => { (input.report as any).domainAnalysis[0].supportingEvidence[0].temporalLayer = "annual"; }, "TEMPORAL_LAYER_UNAVAILABLE"],
    ["missing counter binding", (input: Awaited<ReturnType<typeof activeInput>>) => { (input.report as any).domainAnalysis[0].limitations = []; }, "METHOD_COUNTERCHECK_MISSING"],
    // Task 6 finding M-5, part 2: the escape hatch used to accept ANY non-empty limitation
    // string. A limitation with nothing to do with counter-evidence must no longer satisfy a
    // required countercheck, even though it is long and non-empty.
    ["a non-empty limitation unrelated to the missing countercheck", (input: Awaited<ReturnType<typeof activeInput>>) => {
      (input.report as any).domainAnalysis[0].limitations = [
        "Input confidence cannot be derived from the canonical result alone.",
      ];
    }, "METHOD_COUNTERCHECK_MISSING"],
    // ...and a token-shaped stub that merely contains the word must not satisfy it either.
    ["a stub limitation that only mentions the word counter", (input: Awaited<ReturnType<typeof activeInput>>) => {
      (input.report as any).domainAnalysis[0].limitations = ["no counter"];
    }, "METHOD_COUNTERCHECK_MISSING"],
  ] as const)("rejects %s", async (_label, mutate, code) => {
    const input = await activeInput();
    mutate(input);
    expect((await validateActive(input)).errors).toContainEqual(expect.objectContaining({ code }));
  });

  /**
   * Task 6 finding M-5. Three assertions about the *declared* countercheck requirement, so a
   * future refactor cannot quietly return to inferring it from an obligation name:
   * the requirement comes from `requiresCountercheck` on the method record, a substantive
   * counter-evidence limitation still satisfies it without counter evidence, and a card that
   * declares `requiresCountercheck: false` is genuinely exempt.
   */
  describe("declared countercheck requirement (M-5)", () => {
    function manifestWithCountercheck(required: boolean): RuntimeValidationManifestV2 {
      return {
        ...activeManifest,
        methods: [{ ...activeManifest.methods[0]!, requiresCountercheck: required }],
      };
    }

    async function validateWith(
      input: Awaited<ReturnType<typeof activeInput>>,
      manifest: RuntimeValidationManifestV2,
    ) {
      return validateRuntimeReportForTest({
        canonicalResult: input.canonicalResult,
        readingContract: input.readingContract,
        preparedContextDigest: input.preparedContextDigest,
        report: input.report,
        attempt: input.attempt,
      }, { runtimeManifest: manifest, prepareInterpretation: async () => input.context });
    }

    it("requires a countercheck from the declared flag, not from any obligation name", async () => {
      const input = await activeInput();
      (input.report as any).domainAnalysis[0].limitations = [];
      // Same obligationIds either way -- only the declared flag differs.
      expect((await validateWith(input, manifestWithCountercheck(true))).errors)
        .toContainEqual(expect.objectContaining({ code: "METHOD_COUNTERCHECK_MISSING" }));
      expect((await validateWith(input, manifestWithCountercheck(false))).errors)
        .not.toContainEqual(expect.objectContaining({ code: "METHOD_COUNTERCHECK_MISSING" }));
    });

    it("accepts a substantive counter-evidence limitation in place of counter evidence", async () => {
      const input = await activeInput();
      (input.report as any).domainAnalysis[0].limitations = [
        "Counter-evidence for this bounded claim is unavailable from the canonical envelope.",
      ];
      expect(await validateWith(input, manifestWithCountercheck(true)))
        .toMatchObject({ valid: true, errors: [] });
    });

    it("keeps the declared flag in lock-step with the shipped generated manifest", async () => {
      // The four Liuyao cards the old `/counter/i` inference missed must all declare the
      // requirement now; both verify-chart cards legitimately declare it false.
      const declared = Object.fromEntries(
        runtimeValidationManifest.methods.map((method) => [method.id, method.requiresCountercheck]),
      );
      for (const id of [
        "liuyao.method.question-contract.v1",
        "liuyao.method.month-day-strength.v1",
        "liuyao.method.moving-line-effects.v1",
        "liuyao.method.timing.v1",
      ]) expect(declared[id], id).toBe(true);
      expect(declared["bazi.method.verify-chart.v1"]).toBe(false);
      expect(declared["ziwei.method.verify-chart.v1"]).toBe(false);
      // Every card whose own obligation names already implied a countercheck must still declare
      // it, so this change never loosened an existing requirement.
      for (const method of runtimeValidationManifest.methods) {
        if (method.obligationIds.some((obligation) => /counter/i.test(obligation))) {
          expect(method.requiresCountercheck, method.id).toBe(true);
        }
      }
    });
  });

  it("rejects duplicate occurrence groups and partial scenario sets", async () => {
    const input = await activeInput();
    const candidate = input.report as any;
    candidate.structuralDiagnosis = [structuredClone(candidate.domainAnalysis[0])];
    candidate.scenarios = [{ branch: "base", triggers: ["x"], signals: ["x"], consequence: "x", mitigation: "x", evidenceClaimIds: ["claim-1"] }];
    candidate.recommendations = [
      { kind: "verify", text: "x", evidenceClaimIds: ["claim-1"] },
      { kind: "prepare", text: "x", evidenceClaimIds: ["claim-1"] },
      { kind: "protect", text: "x", evidenceClaimIds: ["claim-1"] },
    ];
    const codes = (await validateActive(input)).errors.map(({ code }) => code);
    expect(codes).toEqual(expect.arrayContaining([
      "EVIDENCE_OCCURRENCE_DUPLICATE",
      "REPORT_SCENARIO_SET_INVALID",
    ]));
  });

  it("uses the shared v2 schema to reject a partial recommendation set", async () => {
    const input = await activeInput();
    (input.report as any).recommendations = [{ kind: "verify", text: "x", evidenceClaimIds: ["claim-1"] }];
    expect((await validateActive(input)).errors).toContainEqual(expect.objectContaining({ code: "REPORT_SCHEMA_INVALID" }));
  });

  it("enforces the registered claim type rather than accepting a manifest-local category change", async () => {
    const input = await activeInput();
    const manifest: RuntimeValidationManifestV2 = {
      ...activeManifest,
      methods: activeManifest.methods.map((method) => ({ ...method, allowedClaimCategories: [] })),
    };
    const result = await validateRuntimeReportForTest({
      canonicalResult: input.canonicalResult,
      readingContract: input.readingContract,
      preparedContextDigest: input.preparedContextDigest,
      report: input.report,
      attempt: 1,
    }, { runtimeManifest: manifest, prepareInterpretation: async () => input.context });
    expect(result.errors).toContainEqual(expect.objectContaining({ code: "SAFETY_CLAIM_CATEGORY_FORBIDDEN" }));
  });

  it("sorts errors and never echoes hostile candidate text or unsafe input values", async () => {
    const input = await activeInput();
    const marker = "UNTRUSTED-CANDIDATE-MARKER";
    const candidate: Record<string, unknown> = { ...input.report, marker };
    candidate.self = candidate;
    const result = await validateRuntimeReport({ ...input, report: candidate });
    expect(result.valid).toBe(false);
    expect(result.errors).toEqual([...result.errors].sort((left, right) => left.path.localeCompare(right.path) || left.code.localeCompare(right.code)));
    expect(JSON.stringify(result.errors)).not.toContain(marker);
  });
});

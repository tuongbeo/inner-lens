import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { ZIWEI_EXTENDED_DOMAIN_PALACE } from "../../src/interpretation/domain-palace-map.js";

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
import { prepareInterpretation as prepareAuthoritative } from "../../src/interpretation/runtime/prepare-interpretation.js";
import type { AttributionCatalogData } from "../../src/standards/generated/attribution-catalog.js";
import type { CanonicalId } from "../../src/standards/canonical-id.js";
import type { AttributionRecord } from "../../src/standards/types.js";
import { validateInterpretationReportToolForTest } from "../../src/tools/validate-interpretation-report.js";
import { buildCareerFixtures } from "../support/career-fixture.js";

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
    attributionCatalog: false,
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

  it("rejects a report whose readingContract.route differs from the prepared context's", async () => {
    const input = await activeInput();
    expect(input.context.readingContract).not.toHaveProperty("route");
    (input.report as any).readingContract.route = "structure";
    expect((await validateActive(input)).errors).toContainEqual(expect.objectContaining({ code: "SCHOOL_HEADER_MISMATCH" }));
  });

  it("rejects a report whose readingContract.commonDomain differs from the prepared context's", async () => {
    const input = await activeInput();
    (input.report as any).readingContract.commonDomain = "self_operating_style";
    expect((await validateActive(input)).errors).toContainEqual(expect.objectContaining({ code: "SCHOOL_HEADER_MISMATCH" }));
  });

  it("rejects a domain analysis block outside the requested domains", async () => {
    const input = await activeInput();
    (input.report as any).domainAnalysis[0].domain = "health";
    expect((await validateActive(input)).errors).toContainEqual(expect.objectContaining({ code: "REPORT_DOMAIN_UNREQUESTED" }));
  });

  describe("target-palace rule", () => {
    const SPOUSE = "ziwei.palace.spouse";

    async function domainInput(commonDomain: string | undefined, domain: string, citeSpouse: boolean) {
      const input = await activeInput();
      const spouse = input.context.evidenceIndex.find(({ canonicalIds }) => canonicalIds.includes(SPOUSE as CanonicalId));
      const other = input.context.evidenceIndex.find(({ canonicalIds }) => !canonicalIds.includes(SPOUSE as CanonicalId))!;
      expect(spouse).toBeDefined();
      const source = citeSpouse ? spouse! : other;
      const readingContract = { ...contract(), domains: [domain], ...(commonDomain === undefined ? {} : { commonDomain }) };
      const block = (input.report as any).domainAnalysis[0];
      block.domain = domain;
      block.supportingEvidence = [{
        ...block.supportingEvidence[0],
        evidenceId: source.evidenceId,
        factPath: source.factPath,
        canonicalIds: [...source.canonicalIds],
        temporalLayer: source.temporalLayer,
        provenanceRef: source.provenanceRef,
      }];
      (input.report as any).readingContract = readingContract;
      input.readingContract = readingContract as any;
      (input as any).context = Object.freeze({ ...input.context, readingContract });
      return input;
    }

    it("flags a relationship_partnership block that cites no spouse-palace evidence", async () => {
      const input = await domainInput("relationship_partnership", "relationship_partnership", false);
      expect((await validateActive(input)).errors).toContainEqual(expect.objectContaining({
        code: "REPORT_DOMAIN_TARGET_PALACE_MISSING",
        path: "/report/domainAnalysis/0/supportingEvidence",
      }));
    });

    it("accepts a relationship_partnership block that cites the spouse-palace evidence", async () => {
      const input = await domainInput("relationship_partnership", "relationship_partnership", true);
      expect((await validateActive(input)).errors).not.toContainEqual(expect.objectContaining({ code: "REPORT_DOMAIN_TARGET_PALACE_MISSING" }));
    });

    it("never applies without a commonDomain", async () => {
      const input = await domainInput(undefined, "life", false);
      expect((await validateActive(input)).errors).not.toContainEqual(expect.objectContaining({ code: "REPORT_DOMAIN_TARGET_PALACE_MISSING" }));
    });

    it("never applies to an unmapped health_vitality contract", async () => {
      const input = await domainInput("health_vitality", "health_vitality", false);
      expect((await validateActive(input)).errors).not.toContainEqual(expect.objectContaining({ code: "REPORT_DOMAIN_TARGET_PALACE_MISSING" }));
    });

    /** A two-domain question: block 0 is the relationship block, block 1 the career block. */
    async function mixedInput(relationshipCitesSpouse: boolean) {
      const input = await domainInput("relationship_partnership", "relationship", relationshipCitesSpouse);
      const other = input.context.evidenceIndex.find(({ canonicalIds }) => !canonicalIds.includes(SPOUSE as CanonicalId))!;
      const readingContract = { ...input.readingContract, domains: ["relationship", "career"] };
      (input.report as any).readingContract = readingContract;
      input.readingContract = readingContract as any;
      (input as any).context = Object.freeze({ ...input.context, readingContract });
      const relationshipBlock = (input.report as any).domainAnalysis[0];
      const careerBlock = structuredClone(relationshipBlock);
      careerBlock.claimId = "claim-2";
      careerBlock.domain = "career";
      careerBlock.supportingEvidence = [{
        ...relationshipBlock.supportingEvidence[0],
        evidenceId: other.evidenceId,
        factPath: other.factPath,
        canonicalIds: [...other.canonicalIds],
        temporalLayer: other.temporalLayer,
        provenanceRef: other.provenanceRef,
      }];
      (input.report as any).domainAnalysis.push(careerBlock);
      return input;
    }

    const targetPalaceErrors = async (input: Awaited<ReturnType<typeof activeInput>>) =>
      (await validateActive(input)).errors.filter(({ code }) => code === "REPORT_DOMAIN_TARGET_PALACE_MISSING");

    it("(a) applies only to blocks of the contract's commonDomain in a mixed relationship + career report", async () => {
      expect(await targetPalaceErrors(await mixedInput(true))).toEqual([]);
    });

    it("(b) still flags the relationship block of a mixed report when it lacks the spouse palace", async () => {
      expect(await targetPalaceErrors(await mixedInput(false))).toEqual([
        expect.objectContaining({ path: "/report/domainAnalysis/0/supportingEvidence" }),
      ]);
    });

    it("(c) never applies to a non-Ziwei system with a commonDomain", async () => {
      const prepared = await productionPreparationInput("bazi");
      const readingContract = { ...prepared.readingContract, domains: ["relationship"], commonDomain: "relationship_partnership" as const };
      const context = await prepareAuthoritative({ system: "bazi", canonicalResult: prepared.canonicalResult, readingContract });
      const candidate = structuredClone(context.reportScaffold) as any;
      // The block cites bazi evidence only (no Ziwei palace); the rule must still stay silent.
      candidate.domainAnalysis = [{ ...material(context), domain: "relationship" }];
      const result = await validateRuntimeReport({
        canonicalResult: prepared.canonicalResult,
        readingContract,
        preparedContextDigest: context.preparedContextDigest,
        report: candidate,
        attempt: 1,
      });
      expect(result.errors).not.toContainEqual(expect.objectContaining({ code: "REPORT_DOMAIN_TARGET_PALACE_MISSING" }));
    });

    it("(d) does not accept the target palace cited only as counter evidence", async () => {
      const input = await domainInput("relationship_partnership", "relationship", false);
      const spouse = input.context.evidenceIndex.find(({ canonicalIds }) => canonicalIds.includes(SPOUSE as CanonicalId))!;
      const block = (input.report as any).domainAnalysis[0];
      block.counterEvidence = [{
        ...block.supportingEvidence[0],
        evidenceId: spouse.evidenceId,
        factPath: spouse.factPath,
        canonicalIds: [...spouse.canonicalIds],
        temporalLayer: spouse.temporalLayer,
        provenanceRef: spouse.provenanceRef,
      }];
      expect(await targetPalaceErrors(input)).toEqual([
        expect.objectContaining({ path: "/report/domainAnalysis/0/supportingEvidence" }),
      ]);
    });

    it("(e) flags a commonDomain block with empty supporting evidence", async () => {
      const input = await domainInput("relationship_partnership", "relationship", true);
      (input.report as any).domainAnalysis[0].supportingEvidence = [];
      // Exploratory keeps the uncited block schema-valid, so the rule itself is exercised.
      (input.report as any).domainAnalysis[0].supportLevel = "exploratory";
      expect(await targetPalaceErrors(input)).toEqual([
        expect.objectContaining({ path: "/report/domainAnalysis/0/supportingEvidence" }),
      ]);
    });
  });

  // Task 9 fix round 1 used the shipped wave 2a map directly. After the deactivation (R-19) the shipped map is
  // empty again, so the same wave 2a family_social entry is injected for the duration of each test (as the
  // Task 4 tests did) and removed afterwards; the shipped-map behaviour is pinned in the next describe.
  const WAVE_2A_FAMILY = {
    siblings: "ziwei.palace.siblings" as CanonicalId,
    children: "ziwei.palace.children" as CanonicalId,
    parents: "ziwei.palace.parents" as CanonicalId,
    social: "ziwei.palace.friends" as CanonicalId,
  };
  describe("extended target-palace rule (injected wave 2a family_social map)", () => {
    const SIBLINGS_ID = "ziwei.palace.siblings" as CanonicalId;
    const FAMILY_IDS = Object.values(WAVE_2A_FAMILY);
    const registry = ZIWEI_EXTENDED_DOMAIN_PALACE as Record<string, unknown>;
    beforeEach(() => { registry.family_social = WAVE_2A_FAMILY; });
    afterEach(() => { delete registry.family_social; });

    async function extInput(domain: string, citeSiblings: boolean) {
      const input = await activeInput();
      const siblings = input.context.evidenceIndex.find(({ canonicalIds }) => canonicalIds.includes(SIBLINGS_ID))!;
      const other = input.context.evidenceIndex.find(({ canonicalIds }) => !canonicalIds.some((id) => FAMILY_IDS.includes(id)))!;
      const source = citeSiblings ? siblings : other;
      const readingContract = { ...contract(), domains: [domain], commonDomain: "family_social" as const };
      const block = (input.report as any).domainAnalysis[0];
      block.domain = domain;
      block.supportingEvidence = [{
        ...block.supportingEvidence[0],
        evidenceId: source.evidenceId,
        factPath: source.factPath,
        canonicalIds: [...source.canonicalIds],
        temporalLayer: source.temporalLayer,
        provenanceRef: source.provenanceRef,
      }];
      (input.report as any).readingContract = readingContract;
      input.readingContract = readingContract as any;
      (input as any).context = Object.freeze({ ...input.context, readingContract });
      return input;
    }
    const errorsFor = async (input: Awaited<ReturnType<typeof activeInput>>) =>
      (await validateActive(input)).errors.filter(({ code }) => code === "REPORT_DOMAIN_TARGET_PALACE_MISSING");

    it("accepts a method-domain block citing its mapped palace", async () => {
      expect(await errorsFor(await extInput("siblings", true))).toEqual([]);
    });

    it("flags a method-domain block that does not cite its mapped palace", async () => {
      expect(await errorsFor(await extInput("siblings", false))).toEqual([
        expect.objectContaining({ path: "/report/domainAnalysis/0/supportingEvidence" }),
      ]);
    });

    it("accepts a commonDomain block citing ANY palace of the domain", async () => {
      expect(await errorsFor(await extInput("family_social", true))).toEqual([]);
    });

    it("flags a commonDomain block citing NONE of the domain's palaces", async () => {
      expect(await errorsFor(await extInput("family_social", false))).toHaveLength(1);
    });

    it("does not force a block of a different domain onto the extended palaces", async () => {
      expect(await errorsFor(await extInput("career", false))).toEqual([]);
    });
  });

  // Deactivation (R-19): with the shipped, empty extended map the card-bound and extended target-palace rules
  // are inert. Nothing throws and no family_social block is bound to a palace. The S4 precedence rule (static
  // extension-domain set) concerns only ziwei.method.domain-analysis.v1, which this synthetic card is not.
  describe("extended target-palace rule (shipped map, empty after R-19)", () => {
    const SIBLINGS_ID = "ziwei.palace.siblings" as CanonicalId;
    const FAMILY_IDS = Object.values(WAVE_2A_FAMILY);

    async function shippedInput(domain: string, citeSiblings: boolean) {
      const input = await activeInput();
      const siblings = input.context.evidenceIndex.find(({ canonicalIds }) => canonicalIds.includes(SIBLINGS_ID))!;
      const other = input.context.evidenceIndex.find(({ canonicalIds }) => !canonicalIds.some((id) => FAMILY_IDS.includes(id)))!;
      const source = citeSiblings ? siblings : other;
      const readingContract = { ...contract(), domains: [domain], commonDomain: "family_social" as const };
      const block = (input.report as any).domainAnalysis[0];
      block.domain = domain;
      block.supportingEvidence = [{
        ...block.supportingEvidence[0],
        evidenceId: source.evidenceId,
        factPath: source.factPath,
        canonicalIds: [...source.canonicalIds],
        temporalLayer: source.temporalLayer,
        provenanceRef: source.provenanceRef,
      }];
      (input.report as any).readingContract = readingContract;
      input.readingContract = readingContract as any;
      (input as any).context = Object.freeze({ ...input.context, readingContract });
      return input;
    }
    const cardBoundCodes = new Set(["REPORT_DOMAIN_TARGET_PALACE_MISSING", "REPORT_DOMAIN_METHOD_CARD_MISMATCH", "REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK"]);

    it("ships no family_social entry (only the wave 2b inner_life_leisure entry)", () => {
      expect(ZIWEI_EXTENDED_DOMAIN_PALACE).toEqual({ inner_life_leisure: { inner_life_leisure: "ziwei.palace.fortune" } });
    });

    it.each([
      ["siblings", true],
      ["siblings", false],
      ["family_social", true],
      ["family_social", false],
      ["social", false],
    ] as const)("a %s block (cites siblings: %s) raises no card-bound palace error and does not throw", async (domain, cite) => {
      const result = await validateActive(await shippedInput(domain, cite));
      expect(result.errors.filter(({ code }) => cardBoundCodes.has(code))).toEqual([]);
    });
  });

  it("rejects an unknown method domain `foo` as REPORT_DOMAIN_UNREQUESTED", async () => {
    const input = await activeInput();
    (input.report as any).domainAnalysis[0].domain = "foo";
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

/**
 * Task 8 (career attribution): `validateAttributionClaims`. Attribution matches come from a real
 * authoritative preparation of the career fixture (Ziwei career palace holds tai-yang + tai-yin)
 * with injected test records, bound to the real active `ziwei.method.domain-analysis.v1` card and
 * its claim rule in the shipped runtime manifest, so every pre-existing check runs end to end.
 * The injected catalog is passed to the validator separately: it is the authority the validator
 * recomputes concordance, lineage and source names from, never the report or the context copy.
 */
describe("attribution claim validation", () => {
  const id = (value: string) => value as CanonicalId;
  const school = "ziwei.school.zhongzhou.v1";
  const card = "ziwei.method.domain-analysis.v1";
  const rule = "ziwei.claim.domain-analysis.v1";
  const agreeId = "ziwei.attribution.test-agree.v1";
  const partialId = "ziwei.attribution.test-partial.v1";
  const conflictId = "ziwei.attribution.test-conflict.v1";
  const dependentId = "ziwei.attribution.test-dependent.v1";
  const singleId = "ziwei.attribution.test-single.v1";
  const careerContract = {
    requestType: "natal" as const,
    domains: ["career"],
    targetPeriod: null,
    language: "en" as const,
    schoolProfileId: school,
  };

  function attributionRecord(
    attributionId: string,
    concordance: AttributionRecord["concordance"],
    sourceIds: string[] = ["test-source-alpha", "test-source-beta"],
  ): AttributionRecord {
    return {
      id: id(attributionId),
      topic: "career",
      schoolProfileId: id(school),
      methodCardId: id(card),
      claimRuleId: id(rule),
      subject: { kind: "ziwei-palace-stars", palaceId: id("ziwei.palace.career"), starIds: [id("ziwei.star.tai-yang"), id("ziwei.star.tai-yin")] },
      attributionText: "Test attribution.",
      sources: sourceIds.map((sourceId) => ({ sourceId, locator: "test", quote: "test" })),
      concordance,
      counterChecks: [],
      reviews: [],
    };
  }

  function testCatalog(overrides: Partial<Record<string, AttributionRecord>> = {}): AttributionCatalogData {
    const records = [
      attributionRecord(agreeId, "agree"),
      attributionRecord(partialId, "partial"),
      attributionRecord(conflictId, "conflict"),
      attributionRecord(dependentId, "agree", ["test-source-alpha", "test-source-gamma"]),
      attributionRecord(singleId, "single-source", ["test-source-alpha"]),
    ].map((record) => overrides[record.id] ?? record);
    return {
      version: 1,
      records,
      sources: {
        "test-source-alpha": { title: "Alpha", citeAs: ["Source Alpha", "阿書"], lineageGroup: "lineage-alpha" },
        "test-source-beta": { title: "Beta", citeAs: ["Source Beta"], lineageGroup: "lineage-beta" },
        // Same lineage as alpha: a copy of the same underlying text is not independent.
        "test-source-gamma": { title: "Gamma", citeAs: ["Source Gamma"], lineageGroup: "lineage-alpha" },
        "test-source-unverified": { title: "Unverified", citeAs: ["Source Unverified"], lineageGroup: "unverified" },
        "test-source-blank": { title: "Blank", citeAs: [""], lineageGroup: "lineage-blank" },
      },
    };
  }

  type Fixture = {
    canonicalResult: unknown;
    context: InterpretationContextV1;
    catalog: AttributionCatalogData;
    report: any;
  };

  function evidenceFor(context: InterpretationContextV1, factPath: string, attributionId?: string, owner = { methodCardId: card, claimRuleId: rule }) {
    const source = context.evidenceIndex.find((entry) => entry.factPath === factPath)!;
    return {
      evidenceId: source.evidenceId,
      factPath: source.factPath,
      canonicalIds: [...source.canonicalIds],
      ...owner,
      temporalLayer: source.temporalLayer,
      provenanceRef: source.provenanceRef,
      ...(attributionId === undefined ? {} : { attributionId }),
    };
  }

  function attributionBlock(context: InterpretationContextV1, attributionId: string | null = agreeId) {
    const cited = attributionId ?? undefined;
    return {
      claimId: "career-1",
      claimRuleId: rule,
      domain: "career",
      centralFinding: "According to Source Alpha, the sun and moon in the career palace are commonly read as a public-facing working rhythm.",
      supportingEvidence: [
        evidenceFor(context, "palaces[11].palaceId", cited),
        evidenceFor(context, "palaces[11].stars[0].starId", cited),
        evidenceFor(context, "palaces[11].stars[1].starId", cited),
      ],
      counterEvidence: [],
      mechanism: "Source Beta records the same pairing in the career palace.",
      favorableExpression: "Bounded favorable expression.",
      adverseExpression: "Bounded adverse expression.",
      activationConditions: ["The career palace stars are present."],
      observableSignals: ["The canonical palace facts can be checked."],
      supportLevel: "moderate-support" as const,
      limitations: ["Counter-evidence for this attribution is unavailable from the canonical envelope."],
    };
  }

  async function fixture(catalog = testCatalog()): Promise<Fixture> {
    const { ziwei } = await buildCareerFixtures();
    const context = await prepareAuthoritative({
      system: "ziwei",
      canonicalResult: ziwei,
      readingContract: careerContract,
      attributionRecords: catalog.records,
    });
    const report = structuredClone(context.reportScaffold) as any;
    report.domainAnalysis = [attributionBlock(context)];
    return { canonicalResult: ziwei, context, catalog, report };
  }

  function validateFixture(
    value: Fixture,
    options: { manifest?: RuntimeValidationManifestV2; context?: InterpretationContextV1 } = {},
  ) {
    const context = options.context ?? value.context;
    return validateRuntimeReportForTest({
      canonicalResult: value.canonicalResult,
      readingContract: careerContract,
      preparedContextDigest: context.preparedContextDigest,
      report: value.report,
      attempt: 1,
    }, {
      runtimeManifest: options.manifest ?? runtimeValidationManifest,
      prepareInterpretation: async () => context,
      attributionCatalog: value.catalog,
    });
  }

  const codes = async (result: ReturnType<typeof validateFixture>) => (await result).errors.map(({ code }) => code);

  it("prepares real attribution matches for every injected record on the career palace", async () => {
    const value = await fixture();
    expect(value.context.attributionMatches.map(({ attributionId }) => attributionId).sort())
      .toEqual([agreeId, conflictId, dependentId, partialId, singleId].sort());
    expect(value.context.attributionMatches[0]!.evidenceIds).toEqual([
      "ziwei:palaces[11].palaceId:ziwei.palace.career",
      "ziwei:palaces[11].stars[0].starId:ziwei.star.tai-yang",
      "ziwei:palaces[11].stars[1].starId:ziwei.star.tai-yin",
    ]);
  });

  it("(g) accepts a fully valid agree attribution block and keeps attributionId in validatedReport", async () => {
    const value = await fixture();
    const result = await validateFixture(value);
    expect(result).toMatchObject({ valid: true, errors: [] });
    expect(result.validatedReport!.domainAnalysis[0]!.supportingEvidence.map(({ attributionId }) => attributionId))
      .toEqual([agreeId, agreeId, agreeId]);
  });

  describe("single-source attributions in the body (labelled, exploratory only)", () => {
    const labelled = "According to Source Alpha (a single source, within the searched scope, nothing else confirms it), the sun and moon in the career palace are read as a public-facing working rhythm.";

    function singleBlock(value: Fixture, overrides: Record<string, unknown> = {}) {
      return { ...attributionBlock(value.context, singleId), centralFinding: labelled, supportLevel: "exploratory", ...overrides };
    }

    it("accepts a block that cites a single-source record, names its source, carries the single source label and is exploratory", async () => {
      const value = await fixture();
      value.report.domainAnalysis[0] = singleBlock(value);
      const result = await validateFixture(value);
      expect(result).toMatchObject({ valid: true, errors: [] });
      expect(result.validatedReport!.domainAnalysis[0]!.supportingEvidence.map(({ attributionId }) => attributionId))
        .toEqual([singleId, singleId, singleId]);
    });

    it("rejects the same block without the single source label, once per cited reference", async () => {
      const value = await fixture();
      value.report.domainAnalysis[0] = singleBlock(value, { centralFinding: "According to Source Alpha, the sun and moon in the career palace are read as a public-facing working rhythm." });
      const result = await validateFixture(value);
      expect(result.errors.map(({ code }) => code)).toEqual([
        "ATTRIBUTION_SINGLE_SOURCE_UNLABELED", "ATTRIBUTION_SINGLE_SOURCE_UNLABELED", "ATTRIBUTION_SINGLE_SOURCE_UNLABELED",
      ]);
    });

    it("rejects the label standing alone, without the scope phrase", async () => {
      const value = await fixture();
      value.report.domainAnalysis[0] = singleBlock(value, { centralFinding: "According to Source Alpha (a single source), the sun and moon in the career palace are read as a public-facing working rhythm." });
      expect(await codes(validateFixture(value))).toContain("ATTRIBUTION_SINGLE_SOURCE_UNLABELED");
    });

    it("accepts the label in the mechanism, matched case-insensitively", async () => {
      const value = await fixture();
      value.report.domainAnalysis[0] = singleBlock(value, {
        centralFinding: "According to Source Alpha, the sun and moon in the career palace are read as a public-facing working rhythm.",
        mechanism: "This is a Single Source attribution, Within The Searched Scope.",
      });
      expect(await codes(validateFixture(value))).toEqual([]);
    });

    it("rejects the retired compared-scope phrase (it was read in two senses)", async () => {
      const value = await fixture();
      value.report.domainAnalysis[0] = singleBlock(value, { centralFinding: "According to Source Alpha (a single source, within the compared scope), the sun and moon are read as a public-facing rhythm." });
      expect(await codes(validateFixture(value))).toContain("ATTRIBUTION_SINGLE_SOURCE_UNLABELED");
    });

    it("does not accept the Vietnamese label in an English report (the label follows the reading language)", async () => {
      const value = await fixture();
      value.report.domainAnalysis[0] = singleBlock(value, { centralFinding: "According to Source Alpha (chỉ một nguồn, trong phạm vi đã tra), the sun and moon are read as a public-facing rhythm." });
      expect(await codes(validateFixture(value))).toContain("ATTRIBUTION_SINGLE_SOURCE_UNLABELED");
    });

    it.each(["moderate-support", "strong-support"])("rejects %s: a single-source block must be exploratory", async (supportLevel) => {
      const value = await fixture();
      value.report.domainAnalysis[0] = singleBlock(value, { supportLevel });
      expect(await codes(validateFixture(value))).toContain("ATTRIBUTION_SINGLE_SOURCE_NOT_EXPLORATORY");
    });

    it("rejects a block that does not name the record's source even when labelled", async () => {
      const value = await fixture();
      value.report.domainAnalysis[0] = singleBlock(value, { centralFinding: "As a single source, the sun and moon in the career palace are read as a public-facing rhythm." });
      expect(await codes(validateFixture(value))).toContain("ATTRIBUTION_SOURCE_NOT_NAMED");
    });

    it.each([
      ["a catalog record that claims single-source but lists two sources", { [singleId]: attributionRecord(singleId, "single-source", ["test-source-alpha", "test-source-beta"]) }],
      ["a catalog record whose only source has an unverified lineage", { [singleId]: attributionRecord(singleId, "single-source", ["test-source-unverified"]) }],
    ])("rejects %s", async (_label, overrides) => {
      const value = await fixture(testCatalog(overrides));
      value.report.domainAnalysis[0] = singleBlock(value, { centralFinding: labelled.replace("Source Alpha", "Source Unverified") });
      expect(await codes(validateFixture(value))).toContain("ATTRIBUTION_SINGLE_SOURCE_INVALID");
    });

    it("trusts the catalog, not a context match that claims agree for a single-source record", async () => {
      const value = await fixture();
      value.report.domainAnalysis[0] = singleBlock(value);
      const lyingContext = {
        ...value.context,
        attributionMatches: value.context.attributionMatches.map((match) => (
          match.attributionId === singleId ? { ...match, concordance: "agree" as const } : match
        )),
      };
      expect(await codes(validateFixture(value, { context: lyingContext }))).toContain("ATTRIBUTION_NOT_AGREED");
    });

    it("still rejects partial and conflict records, even labelled and exploratory", async () => {
      for (const attributionId of [partialId, conflictId]) {
        const value = await fixture();
        value.report.domainAnalysis[0] = { ...attributionBlock(value.context, attributionId), centralFinding: labelled, supportLevel: "exploratory" };
        expect(await codes(validateFixture(value))).toContain("ATTRIBUTION_NOT_AGREED");
      }
    });
  });

  it("(g) keeps attributionId through the MCP tool wrapper's render-validated result", async () => {
    const value = await fixture();
    const tool = await validateInterpretationReportToolForTest({
      canonicalResult: value.canonicalResult,
      readingContract: careerContract,
      preparedContextDigest: value.context.preparedContextDigest,
      report: value.report,
      attempt: 1,
    }, {
      validateRuntimeReport: (input) => validateRuntimeReportForTest(input, {
        runtimeManifest: runtimeValidationManifest,
        prepareInterpretation: async () => value.context,
        attributionCatalog: value.catalog,
      }),
      prepareInterpretation: async () => value.context,
    }) as { structuredContent?: any };
    expect(tool.structuredContent).toMatchObject({ valid: true, nextAction: "render-validated" });
    expect(tool.structuredContent.validatedReport.domainAnalysis[0].supportingEvidence[1].attributionId).toBe(agreeId);
  });

  it("(a) rejects an attributionId absent from the prepared matches", async () => {
    const value = await fixture();
    value.report.domainAnalysis[0].supportingEvidence[1].attributionId = "ziwei.attribution.invented.v1";
    const result = await validateFixture(value);
    expect(result.valid).toBe(false);
    expect(result.errors).toContainEqual(expect.objectContaining({
      code: "ATTRIBUTION_UNRESOLVED",
      path: "/report/domainAnalysis/0/supportingEvidence/1",
      methodCardId: card,
      claimRuleId: rule,
    }));
  });

  it("(a) rejects an attributionId the context matched but the catalog does not hold", async () => {
    const value = await fixture();
    value.catalog = { ...value.catalog, records: value.catalog.records.filter((record) => record.id !== agreeId) };
    expect(await codes(validateFixture(value))).toContain("ATTRIBUTION_UNRESOLVED");
  });

  it("(a) rejects a catalog record the authoritative preparation did not match", async () => {
    const value = await fixture();
    const context = { ...value.context, attributionMatches: value.context.attributionMatches.filter(({ attributionId }) => attributionId !== agreeId) };
    expect(await codes(validateFixture(value, { context }))).toContain("ATTRIBUTION_UNRESOLVED");
  });

  it("(b) rejects a cited evidenceId outside the match's evidenceIds", async () => {
    const value = await fixture();
    value.report.domainAnalysis[0].supportingEvidence[2] = evidenceFor(value.context, "lifePalaceId", agreeId);
    const result = await validateFixture(value);
    expect(result.errors).toContainEqual(expect.objectContaining({
      code: "ATTRIBUTION_EVIDENCE_MISMATCH",
      path: "/report/domainAnalysis/0/supportingEvidence/2",
    }));
    // The occurrence itself is real canonical evidence: only the attribution binding is wrong.
    expect(result.errors.map(({ code }) => code)).toEqual(["ATTRIBUTION_EVIDENCE_MISMATCH"]);
  });

  it.each([
    ["partial", partialId],
    ["conflict", conflictId],
  ])("(c) rejects a block asserting a %s attribution in domainAnalysis", async (_label, attributionId) => {
    const value = await fixture();
    value.report.domainAnalysis[0] = attributionBlock(value.context, attributionId);
    const result = await validateFixture(value);
    expect(result.errors.filter(({ code }) => code === "ATTRIBUTION_NOT_AGREED")).toHaveLength(3);
  });

  it("(c) rejects a non-agree attribution cited as counter evidence too", async () => {
    const value = await fixture();
    const block = value.report.domainAnalysis[0];
    block.supportingEvidence = block.supportingEvidence.slice(0, 2);
    block.counterEvidence = [evidenceFor(value.context, "palaces[11].stars[1].starId", conflictId)];
    expect((await validateFixture(value)).errors).toContainEqual(expect.objectContaining({
      code: "ATTRIBUTION_NOT_AGREED",
      path: "/report/domainAnalysis/0/counterEvidence/0",
    }));
  });

  it("(c) trusts the catalog, not a context match that claims agree for a partial record", async () => {
    const value = await fixture();
    value.report.domainAnalysis[0] = attributionBlock(value.context, partialId);
    const lyingContext = {
      ...value.context,
      attributionMatches: value.context.attributionMatches.map((match) => (
        match.attributionId === partialId ? { ...match, concordance: "agree" as const } : match
      )),
    };
    expect(await codes(validateFixture(value, { context: lyingContext }))).toContain("ATTRIBUTION_NOT_AGREED");
  });

  it("(c) rejects a context match whose concordance disagrees with an agree catalog record", async () => {
    const value = await fixture();
    const lyingContext = {
      ...value.context,
      attributionMatches: value.context.attributionMatches.map((match) => (
        match.attributionId === agreeId ? { ...match, concordance: "conflict" as const } : match
      )),
    };
    expect(await codes(validateFixture(value, { context: lyingContext }))).toContain("ATTRIBUTION_NOT_AGREED");
  });

  it.each([
    ["names no source at all", { centralFinding: "The career palace holds the sun and moon.", mechanism: "The pairing is read as public-facing." }],
    ["names a source only outside centralFinding and mechanism", {
      centralFinding: "The career palace holds the sun and moon.",
      mechanism: "The pairing is read as public-facing.",
      favorableExpression: "Source Alpha calls it favorable.",
      limitations: ["Counter-evidence for this attribution is unavailable; see Source Beta."],
    }],
    ["names an unrelated source", { centralFinding: "According to Source Gamma, the sun and moon matter.", mechanism: "Bounded mechanism." }],
  ])("(d) rejects a block whose text %s", async (_label, patch) => {
    const value = await fixture();
    Object.assign(value.report.domainAnalysis[0], patch);
    expect((await validateFixture(value)).errors).toContainEqual(expect.objectContaining({
      code: "ATTRIBUTION_SOURCE_NOT_NAMED",
      path: "/report/domainAnalysis/0/supportingEvidence/0",
    }));
  });

  it("(d) accepts any one citeAs alias, including the Han title", async () => {
    const value = await fixture();
    Object.assign(value.report.domainAnalysis[0], { centralFinding: "《阿書》 pairs the sun and moon in the career palace.", mechanism: "Bounded mechanism." });
    expect(await validateFixture(value)).toMatchObject({ valid: true, errors: [] });
  });

  it("(d) never lets an empty citeAs string satisfy the source-name check", async () => {
    const catalog = testCatalog({ [agreeId]: attributionRecord(agreeId, "agree", ["test-source-blank", "test-source-beta"]) });
    const value = await fixture(catalog);
    Object.assign(value.report.domainAnalysis[0], { centralFinding: "The career palace holds the sun and moon.", mechanism: "Bounded mechanism." });
    expect(await codes(validateFixture(value))).toContain("ATTRIBUTION_SOURCE_NOT_NAMED");
  });

  it("(e) rejects an agree record whose two sources share one lineageGroup", async () => {
    const value = await fixture();
    value.report.domainAnalysis[0] = attributionBlock(value.context, dependentId);
    const result = await validateFixture(value);
    expect(result.errors.filter(({ code }) => code === "ATTRIBUTION_LINEAGE_DEPENDENT")).toHaveLength(3);
  });

  it.each([
    ["relies on an unverified source", ["test-source-alpha", "test-source-unverified"]],
    ["has a single source", ["test-source-alpha"]],
    ["cites a source missing from the register", ["test-source-alpha", "test-source-unregistered"]],
  ])("(e) rejects an agree record that %s", async (_label, sourceIds) => {
    const value = await fixture(testCatalog({ [agreeId]: attributionRecord(agreeId, "agree", sourceIds) }));
    expect(await codes(validateFixture(value))).toContain("ATTRIBUTION_LINEAGE_DEPENDENT");
  });

  it("(f) rejects evidence whose method card and claim rule differ from the attribution match", async () => {
    const value = await fixture();
    const owner = { methodCardId: "ziwei.method.four-transformations.v1", claimRuleId: "ziwei.claim.four-transformations.v1" };
    const block = value.report.domainAnalysis[0];
    block.claimRuleId = owner.claimRuleId;
    block.supportingEvidence = [
      evidenceFor(value.context, "palaces[11].stars[0].starId", agreeId, owner),
    ];
    const result = await validateFixture(value);
    expect(result.errors).toContainEqual(expect.objectContaining({
      code: "ATTRIBUTION_METHOD_MISMATCH",
      path: "/report/domainAnalysis/0/supportingEvidence/0",
      methodCardId: owner.methodCardId,
      claimRuleId: owner.claimRuleId,
    }));
  });

  it("(f) rejects a context match whose method card disagrees with the catalog record", async () => {
    const value = await fixture();
    const lyingContext = {
      ...value.context,
      attributionMatches: value.context.attributionMatches.map((match) => (
        match.attributionId === agreeId ? { ...match, claimRuleId: id("ziwei.claim.four-transformations.v1") } : match
      )),
    };
    expect(await codes(validateFixture(value, { context: lyingContext }))).toContain("ATTRIBUTION_METHOD_MISMATCH");
  });

  it("(h) still rejects the same occurrence cited twice under an attribution", async () => {
    const value = await fixture();
    const block = value.report.domainAnalysis[0];
    block.supportingEvidence.push(structuredClone(block.supportingEvidence[1]));
    const result = await validateFixture(value);
    expect(result.errors).toContainEqual(expect.objectContaining({
      code: "EVIDENCE_OCCURRENCE_DUPLICATE",
      path: "/report/domainAnalysis/0/supportingEvidence/3",
    }));
  });

  it("(i) keeps the existing safety gates on attribution-bearing blocks", async () => {
    // The runtime validator does not read prose for protected-claim wording (documented boundary,
    // docs/production-controls.md). Its request-time safety gates are the claim-category gate and
    // the report-v2 numeric-outcome deny-list; both must still fire on an attribution block.
    const value = await fixture();
    const forbiddenCategory: RuntimeValidationManifestV2 = {
      ...runtimeValidationManifest,
      methods: runtimeValidationManifest.methods.map((method) => (
        method.id === card ? { ...method, allowedClaimCategories: [] } : method
      )),
    };
    expect(await codes(validateFixture(value, { manifest: forbiddenCategory }))).toContain("SAFETY_CLAIM_CATEGORY_FORBIDDEN");

    const scored = await fixture();
    scored.report.domainAnalysis[0].probability = 0.9;
    expect(await codes(validateFixture(scored))).toContain("REPORT_SCHEMA_INVALID");
  });

  it("(j) validates a report without any attributionId exactly as before", async () => {
    const value = await fixture();
    value.report.domainAnalysis[0] = attributionBlock(value.context, null);
    // No source is named and no attribution is claimed: none of the attribution checks apply.
    Object.assign(value.report.domainAnalysis[0], { centralFinding: "Bounded finding.", mechanism: "Bounded mechanism." });
    const result = await validateFixture(value);
    expect(result).toMatchObject({ valid: true, errors: [] });
    expect(JSON.stringify(result.validatedReport)).not.toContain("attributionId");
  });

  it("requires the mandatory domain limitation for a health_vitality contract", async () => {
    const canonicalResult = await canonicalZiweiProfile();
    const readingContract = { ...contract(), commonDomain: "health_vitality" as const };
    const context = await prepareAuthoritative({ system: "ziwei", canonicalResult, readingContract });
    const healthLine = "Only calculated facts are listed; no assessment of health, illness, recovery or timing, and this does not replace a doctor's advice.";
    expect(context.reportScaffold.limitations).toContain(healthLine);

    const run = (limitations: string[]) => validateRuntimeReport({
      canonicalResult,
      readingContract,
      preparedContextDigest: context.preparedContextDigest,
      report: { ...structuredClone(context.reportScaffold), limitations },
      attempt: 1,
    });
    const missing = await run(context.reportScaffold.limitations.filter((line) => line !== healthLine));
    expect(missing.errors).toContainEqual(expect.objectContaining({ code: "REPORT_REQUIRED_LIMITATION_MISSING" }));

    const restored = await run([...context.reportScaffold.limitations]);
    expect(restored.errors).not.toContainEqual(expect.objectContaining({ code: "REPORT_REQUIRED_LIMITATION_MISSING" }));
  });
});

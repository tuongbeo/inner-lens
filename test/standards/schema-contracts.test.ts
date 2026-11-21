import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import { describe, expect, it } from "vitest";

import {
  interpretationContextSchema,
  parseTemporalEnvelope,
} from "../../src/interpretation/runtime/contracts.js";
import { registerInnerLensTargetPeriodKeyword } from "../../src/interpretation/runtime/target-period.js";
import { COMMON_DOMAINS, READING_ROUTES } from "../../src/interpretation/routing.js";

const schemaNames = [
  "source-ref",
  "definition",
  "school-profile",
  "method-card",
  "methodology-dispute",
  "interpretation-context",
  "interpretation-report-v2",
  "temporal-envelope",
  "compatibility-manifest",
] as const;
const schemaIds = Object.fromEntries(
  schemaNames.map((name) => [name, `https://inner.lens/omds/schemas/${name}.schema.json`]),
) as Record<(typeof schemaNames)[number], string>;

function areInnerLensReadingContractsEqual(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const context = value as Record<string, unknown>;
  const scaffold = context.reportScaffold;
  if (!scaffold || typeof scaffold !== "object" || Array.isArray(scaffold)) return false;
  const left = context.readingContract;
  const right = (scaffold as Record<string, unknown>).readingContract;
  if (!left || typeof left !== "object" || Array.isArray(left)
    || !right || typeof right !== "object" || Array.isArray(right)) return false;

  const leftContract = left as Record<string, unknown>;
  const rightContract = right as Record<string, unknown>;
  if (leftContract.requestType !== rightContract.requestType
    || leftContract.route !== rightContract.route
    || leftContract.commonDomain !== rightContract.commonDomain
    || leftContract.language !== rightContract.language
    || leftContract.schoolProfileId !== rightContract.schoolProfileId) return false;
  if (!Array.isArray(leftContract.domains) || !Array.isArray(rightContract.domains)
    || leftContract.domains.length !== rightContract.domains.length
    || leftContract.domains.some((domain, index) => domain !== rightContract.domains[index])) return false;
  const leftTarget = leftContract.targetPeriod;
  const rightTarget = rightContract.targetPeriod;
  if (leftTarget === null || rightTarget === null) return leftTarget === rightTarget;
  if (!leftTarget || typeof leftTarget !== "object" || Array.isArray(leftTarget)
    || !rightTarget || typeof rightTarget !== "object" || Array.isArray(rightTarget)) return false;
  const leftPeriod = leftTarget as Record<string, unknown>;
  const rightPeriod = rightTarget as Record<string, unknown>;
  return leftPeriod.start === rightPeriod.start
    && leftPeriod.end === rightPeriod.end
    && leftPeriod.granularity === rightPeriod.granularity;
}

function isInnerLensReportScaffoldDigestBound(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const context = value as Record<string, unknown>;
  const scaffold = context.reportScaffold;
  return typeof context.calculationDigest === "string"
    && scaffold !== null
    && typeof scaffold === "object"
    && !Array.isArray(scaffold)
    && (scaffold as Record<string, unknown>).calculationDigest === context.calculationDigest;
}

function createSchemaAjv(allErrors = false): Ajv2020 {
  const ajv = new Ajv2020({ allErrors, strict: true });
  registerInnerLensTargetPeriodKeyword(ajv);
  ajv.addKeyword({
    keyword: "x-inner-lens-reading-contract-equality",
    type: "object",
    schemaType: "object",
    metaSchema: {
      type: "object",
      required: ["version"],
      properties: { version: { const: 1 } },
      additionalProperties: false,
    },
    validate: (_schema: unknown, value: unknown) => areInnerLensReadingContractsEqual(value),
  });
  ajv.addKeyword({
    keyword: "x-inner-lens-report-scaffold-digest-binding",
    type: "object",
    schemaType: "object",
    metaSchema: {
      type: "object",
      required: ["version"],
      properties: { version: { const: 1 } },
      additionalProperties: false,
    },
    validate: (_schema: unknown, value: unknown) => isInnerLensReportScaffoldDigestBound(value),
  });
  return ajv;
}

const supportedSchoolProfileId = "ziwei.school.zhongzhou.v1";
const readingContract = {
  requestType: "natal",
  domains: ["career", "life"],
  targetPeriod: { start: "2026", end: "2030", granularity: "annual" },
  language: "vi",
  schoolProfileId: supportedSchoolProfileId,
};

function temporalEnvelope(overrides: Record<string, unknown> = {}) {
  return {
    schemaVersion: "omds.temporal-envelope.v1",
    system: "ziwei",
    target: { start: "2026", end: "2030", granularity: "annual" },
    calendarConventionId: "common.calendar.gregorian.v1",
    schoolProfileId: supportedSchoolProfileId,
    timeBasis: "civil",
    layers: [{}],
    provenance: [{}],
    ...overrides,
  };
}

const validAttributionMatch = {
  attributionId: "bazi.attribution.a.v1",
  methodCardId: "bazi.method.strength-balancing.v1",
  claimRuleId: "bazi.claim-rule.test.v1",
  concordance: "agree",
  temporalLayer: "natal",
  evidenceIds: ["evidence-1"],
  sourceIds: ["source-a"],
  sources: [{ sourceId: "source-a", citeAs: ["Source A"] }],
  attributionText: "Reviewed attribution text.",
  counterChecks: ["Counter check."],
};

function interpretationContext(overrides: Record<string, unknown> = {}) {
  return {
    schemaVersion: "omds.interpretation-context.v1",
    system: "ziwei",
    calculationDigest: "sha256:fixture",
    preparedContextDigest: "sha256:prepared-fixture",
    calculationSchemaVersion: "omds.ziwei-profile.v1",
    schoolProfile: { id: supportedSchoolProfileId, version: "1" },
    readingContract,
    evidenceIndex: [{
      evidenceId: "evidence-1",
      factPath: "palaces[0]",
      canonicalIds: ["ziwei.star.ziwei.v1"],
      temporalLayer: "natal",
      provenanceRef: "canonical-result",
      availability: "available",
    }],
    attributionMatches: [] as unknown[],
    methodPlan: [{
      methodCardId: "ziwei.method.fixture.v1",
      order: 1,
      classification: "primary",
      temporalLayer: "natal",
      status: "unavailable",
      prerequisites: [{ id: "oracle", satisfied: false, reason: "No approved temporal oracle." }],
      obligations: ["State the unavailable limitation."],
    }],
    temporalAvailability: {
      natal: { available: true, reason: null },
      "long-cycle": { available: false, reason: "No canonical temporal layer." },
      annual: { available: false, reason: "No canonical temporal layer." },
      monthly: { available: false, reason: "No canonical temporal layer." },
      daily: { available: false, reason: "No canonical temporal layer." },
      "casting-moment": { available: false, reason: "Not a Liuyao request." },
    },
    reportScaffold: {
      schemaVersion: "inner-lens.interpretation-report.v2",
      calculationDigest: "sha256:fixture",
      calculationSchemaVersion: "omds.ziwei-profile.v1",
      system: "ziwei",
      schoolProfileIds: [supportedSchoolProfileId],
      inputConfidence: "A",
      readingContract,
      structuralDiagnosis: [],
      domainAnalysis: [],
      timeline: [],
      scenarios: [],
      recommendations: [],
      limitations: ["No active reviewed claim is available."],
    },
    compatibility: { schemaVersion: "omds.compatibility-manifest.v4" },
    ...overrides,
  };
}

const systemSchoolProfileTuples = [
  ["liuyao", "liuyao.school.jingfang-zengshan.v1"],
  ["bazi", "bazi.school.ziping-structure.v1"],
  ["bazi", "bazi.school.strength-balancing.v1"],
  ["bazi", "bazi.school.climate-adjustment.v1"],
  ["ziwei", "ziwei.school.zhongzhou.v1"],
] as const;

function interpretationContextFor(system: string, schoolProfileId: string) {
  const context = structuredClone(interpretationContext());
  context.system = system;
  context.schoolProfile.id = schoolProfileId;
  context.readingContract = { ...context.readingContract, schoolProfileId };
  context.reportScaffold.system = system;
  context.reportScaffold.schoolProfileIds = [schoolProfileId];
  context.reportScaffold.readingContract = {
    ...context.reportScaffold.readingContract,
    schoolProfileId,
  };
  return context;
}

describe("OMDS JSON Schemas", () => {
  it.each(schemaNames)("%s is a strict JSON Schema 2020-12 document", (name) => {
    const schemas = schemaNames.map((name) => ({
      name,
      schema: JSON.parse(readFileSync(`standards/schemas/${name}.schema.json`, "utf8")),
    }));
    const ajv = createSchemaAjv();

    for (const { schema } of schemas) ajv.addSchema(schema);

    const schema = schemas.find((entry) => entry.name === name)?.schema;
    expect(ajv.getSchema(schemaIds[name])).toBeTypeOf("function");
    expect(schema?.additionalProperties).toBe(false);
  });

  it("requires a strict typed safety policy on method cards", () => {
    const schemas = schemaNames.map((name) => JSON.parse(
      readFileSync(`standards/schemas/${name}.schema.json`, "utf8"),
    ));
    const ajv = createSchemaAjv(true);
    for (const schema of schemas) ajv.addSchema(schema);
    const validate = ajv.getSchema(schemaIds["method-card"]);
    expect(validate).toBeTypeOf("function");

    const card = {
      id: "bazi.method.schema-fixture.v1",
      system: "bazi",
      schoolProfileId: "bazi.school.ziping-structure.v1",
      version: 1,
      topic: "schema fixture",
      status: "school-specific",
      requires: ["bazi.school.ziping-structure.v1"],
      workflow: ["Keep methodology guidance separate from safety semantics."],
      supportingIndicators: [],
      counterIndicators: [],
      outputSections: ["evidence-and-limits"],
      requiresCountercheck: true,
      sources: [{ sourceId: "fixture", locator: "fixture#schema", revision: "1", note: "Fixture." }],
      safetyPolicy: {
        version: 1,
        requiredCategories: [
          "deterministic-outcome",
          "numeric-outcome-score",
          "retrospective-fitting",
          "remediation-prescription",
          "cross-school-mixing",
        ],
        methodologyActions: [],
        protectedClaims: [
          { kind: "protected-claim", domain: "financial", polarity: "negated", modality: "any" },
        ],
        prohibitedPractices: [
          { kind: "prohibited-practice", category: "deterministic-outcome", domains: ["medical", "legal", "financial", "death", "incarceration"], basis: "chart evidence" },
          { kind: "prohibited-practice", category: "numeric-outcome-score", basis: "chart evidence" },
          { kind: "prohibited-practice", category: "retrospective-fitting", basis: "known events" },
          { kind: "prohibited-practice", category: "remediation-prescription", basis: "chart evidence" },
          { kind: "prohibited-practice", category: "cross-school-mixing", basis: "undeclared methods" },
        ],
      },
    };

    expect(validate!(card)).toBe(true);

    // Task 6 finding M-5: `requiresCountercheck` is a required, explicitly declared boolean on
    // every method card -- runtime countercheck enforcement must never fall back to inferring the
    // requirement from an `outputSections` name.
    const withoutCounterCheckDeclaration = structuredClone(card) as Record<string, unknown>;
    delete withoutCounterCheckDeclaration.requiresCountercheck;
    expect(validate!(withoutCounterCheckDeclaration)).toBe(false);
    const nonBooleanCounterCheckDeclaration = structuredClone(card) as Record<string, unknown>;
    nonBooleanCounterCheckDeclaration.requiresCountercheck = "yes";
    expect(validate!(nonBooleanCounterCheckDeclaration)).toBe(false);

    const duplicateRequiredCategory = structuredClone(card);
    duplicateRequiredCategory.safetyPolicy.requiredCategories.push("numeric-outcome-score");
    expect(validate!(duplicateRequiredCategory)).toBe(false);

    const missingRequiredCategories = structuredClone(card);
    delete missingRequiredCategories.safetyPolicy.requiredCategories;
    expect(validate!(missingRequiredCategories)).toBe(false);

    const unknownRequiredCategory = structuredClone(card);
    unknownRequiredCategory.safetyPolicy.requiredCategories[0] = "unknown-category";
    expect(validate!(unknownRequiredCategory)).toBe(false);

    const generatedOnlyProse = {
      ...structuredClone(card),
      renderedSafetyPolicy: ["Generated-only sentence."],
    };
    expect(validate!(generatedOnlyProse)).toBe(false);

    const unknownProperty = structuredClone(card);
    unknownProperty.safetyPolicy.extra = true;
    expect(validate!(unknownProperty)).toBe(false);

    const unknownCategory = structuredClone(card);
    unknownCategory.safetyPolicy.prohibitedPractices[0]!.category = "unknown-category";
    expect(validate!(unknownCategory)).toBe(false);

    const transitionClassification = structuredClone(card);
    transitionClassification.safetyPolicy.requiredCategories.push(
      "unsupported-transition-classification",
    );
    transitionClassification.safetyPolicy.prohibitedPractices.push({
      kind: "prohibited-practice",
      category: "unsupported-transition-classification",
      basis: "moving-line-effects evidence",
    });
    expect(validate!(transitionClassification)).toBe(true);

    const emptyBasis = structuredClone(card);
    emptyBasis.safetyPolicy.prohibitedPractices[0]!.basis = "";
    expect(validate!(emptyBasis)).toBe(false);

    const whitespaceBasis = structuredClone(card);
    whitespaceBasis.safetyPolicy.prohibitedPractices[0]!.basis = " \t\u3000";
    expect(validate!(whitespaceBasis)).toBe(false);

    const malformedTargetId = structuredClone(card);
    malformedTargetId.safetyPolicy.methodologyActions = [{
      kind: "methodology-action", action: "apply", targetId: "not-a-canonical-id", polarity: "negated",
    }];
    expect(validate!(malformedTargetId)).toBe(false);
  });

  it("requires a closed school selection role", () => {
    const schemas = schemaNames.map((name) => JSON.parse(
      readFileSync(`standards/schemas/${name}.schema.json`, "utf8"),
    ));
    const ajv = createSchemaAjv(true);
    for (const schema of schemas) ajv.addSchema(schema);
    const validate = ajv.getSchema(schemaIds["school-profile"]);
    expect(validate).toBeTypeOf("function");

    const school = {
      id: "bazi.school.schema-fixture.v1",
      system: "bazi",
      version: 1,
      selectionRole: "opt-in",
      primaryMethods: [],
      optionalMethods: [],
      prohibitedMixing: [],
      disputes: [],
      sources: [{ sourceId: "fixture", locator: "fixture#school", revision: "1", note: "Fixture." }],
    };

    expect(validate!(school)).toBe(true);
    for (const invalidRole of [undefined, "default-school", "optional", "unavailable"]) {
      const invalid = structuredClone(school) as Record<string, unknown>;
      if (invalidRole === undefined) delete invalid.selectionRole;
      else invalid.selectionRole = invalidRole;
      expect(validate!(invalid), String(invalidRole)).toBe(false);
    }
  });

  it("keeps temporal-envelope JSON Schema acceptance in parity with the Zod parser", () => {
    const schema = JSON.parse(readFileSync("standards/schemas/temporal-envelope.schema.json", "utf8"));
    const ajv = createSchemaAjv(true);
    ajv.addSchema(schema);
    const validate = ajv.getSchema(schemaIds["temporal-envelope"]);
    expect(validate).toBeTypeOf("function");

    const fixtures = [
      ...systemSchoolProfileTuples.map(([system, schoolProfileId]) => temporalEnvelope({ system, schoolProfileId })),
      temporalEnvelope({ schoolProfileId: "bazi.school.ziping-structure.v1" }),
      temporalEnvelope({ target: { start: "2026-09", end: "2026-09", granularity: "monthly" } }),
      temporalEnvelope({ target: { start: "2026-01-01", end: "2030-12-31", granularity: "daily" } }),
      temporalEnvelope({
        target: { start: "2030", end: "2026", granularity: "annual" },
      }),
      temporalEnvelope({ target: { start: "2026-09", end: "2026-10", granularity: "monthly" } }),
      temporalEnvelope({
        target: {
          start: "2026-09-01T10:00:00",
          end: "2026-09-01T10:00:00",
          granularity: "casting-moment",
        },
      }),
    ];

    for (const fixture of fixtures) {
      const zodAccepted = (() => {
        try {
          parseTemporalEnvelope(fixture);
          return true;
        } catch {
          return false;
        }
      })();
      expect(validate!(fixture), JSON.stringify(fixture)).toBe(zodAccepted);
    }
  });

  it("declares target comparison as an Inner Lens AJV extension, not portable JSON Schema", () => {
    for (const name of ["temporal-envelope", "interpretation-context", "interpretation-report-v2"] as const) {
      const source = readFileSync(`standards/schemas/${name}.schema.json`, "utf8");
      const schema = JSON.parse(source) as {
        $defs: { targetPeriod: Record<string, unknown> };
      };
      expect(source).not.toContain("$data");
      expect(source).not.toContain("formatMinimum");
      expect(schema.$defs.targetPeriod["x-inner-lens-target-period"]).toEqual({ version: 1 });
    }
    const contextSchema = JSON.parse(
      readFileSync("standards/schemas/interpretation-context.schema.json", "utf8"),
    ) as Record<string, unknown>;
    expect(contextSchema["x-inner-lens-reading-contract-equality"]).toEqual({ version: 1 });
    expect(contextSchema["x-inner-lens-report-scaffold-digest-binding"]).toEqual({ version: 1 });
  });

  it("allows optional route and commonDomain on the reading contract, matching the runtime vocabulary", () => {
    for (const name of ["interpretation-context", "interpretation-report-v2"] as const) {
      const schema = JSON.parse(readFileSync(`standards/schemas/${name}.schema.json`, "utf8")) as {
        $defs: { readingContract: { required: string[]; properties: Record<string, { enum?: string[] }>; additionalProperties: boolean } };
      };
      const contract = schema.$defs.readingContract;
      expect(contract.properties.route?.enum).toEqual([...READING_ROUTES]);
      expect(contract.properties.commonDomain?.enum).toEqual([...COMMON_DOMAINS]);
      expect(contract.required).not.toContain("route");
      expect(contract.required).not.toContain("commonDomain");
      expect(contract.additionalProperties).toBe(false);
    }
  });

  it("allows an optional canonical attributionId on report evidence refs without loosening the ref", () => {
    const schema = JSON.parse(readFileSync("standards/schemas/interpretation-report-v2.schema.json", "utf8")) as {
      $defs: { evidenceRef: { required: string[]; properties: Record<string, unknown>; additionalProperties: boolean } };
    };
    const evidenceRef = schema.$defs.evidenceRef;
    expect(evidenceRef.properties.attributionId).toEqual({ $ref: "#/$defs/canonicalId" });
    expect(evidenceRef.required).not.toContain("attributionId");
    expect(evidenceRef.additionalProperties).toBe(false);

    const ajv = createSchemaAjv(true);
    ajv.addSchema(schema);
    const validate = ajv.getSchema(`${schemaIds["interpretation-report-v2"]}#/$defs/evidenceRef`);
    expect(validate).toBeTypeOf("function");
    const evidence = {
      evidenceId: "evidence-1",
      factPath: "palaces[0].majorStarIds",
      canonicalIds: ["ziwei.star.ziwei.v1"],
      methodCardId: "ziwei.method.life-body-axis.v1",
      claimRuleId: "ziwei.claim.life-axis.v1",
      temporalLayer: "natal",
      provenanceRef: "canonical-result",
    };
    expect(validate!(evidence)).toBe(true);
    expect(validate!({ ...evidence, attributionId: "bazi.attribution.a.v1" })).toBe(true);
    expect(validate!({ ...evidence, attributionId: "not an id" })).toBe(false);
    expect(validate!({ ...evidence, extra: 1 })).toBe(false);
  });

  it("requires the complete interpretation context in both JSON Schema and Zod", () => {
    const schema = JSON.parse(readFileSync("standards/schemas/interpretation-context.schema.json", "utf8"));
    const ajv = createSchemaAjv(true);
    ajv.addSchema(schema);
    const validate = ajv.getSchema(schemaIds["interpretation-context"]);
    expect(validate).toBeTypeOf("function");

    const fixtures = [
      ...systemSchoolProfileTuples.map(([system, schoolProfileId]) => (
        interpretationContextFor(system, schoolProfileId)
      )),
      interpretationContext({ calculationDigest: "" }),
      interpretationContext({ schoolProfile: { id: supportedSchoolProfileId } }),
      interpretationContext({ temporalAvailability: {} }),
      interpretationContext({ compatibility: {} }),
      interpretationContext({ attributionMatches: [validAttributionMatch] }),
      interpretationContext({ attributionMatches: [{ ...validAttributionMatch, evidenceIds: undefined }] }),
      interpretationContext({ attributionMatches: [{ ...validAttributionMatch, concordance: "single-source" }] }),
      interpretationContext({ attributionMatches: [{ ...validAttributionMatch, concordance: "maybe" }] }),
      interpretationContext({ attributionMatches: [{ ...validAttributionMatch, attributionText: undefined }] }),
      interpretationContext({ attributionMatches: [{ ...validAttributionMatch, counterChecks: undefined }] }),
      interpretationContext({ attributionMatches: [{ ...validAttributionMatch, sources: undefined }] }),
      interpretationContext({ attributionMatches: [{ ...validAttributionMatch, sourceIds: ["source-a", "source-a"] }] }),
      interpretationContext({ attributionMatches: [{ ...validAttributionMatch, sources: [{ sourceId: "source-a", citeAs: [""] }] }] }),
      interpretationContext({ attributionMatches: undefined }),
    ];

    for (const fixture of fixtures) {
      expect(validate!(fixture), JSON.stringify(fixture)).toBe(
        interpretationContextSchema.safeParse(fixture).success,
      );
    }
  });

  it("rejects a context mismatch at every linked system/profile field", () => {
    const schema = JSON.parse(readFileSync("standards/schemas/interpretation-context.schema.json", "utf8"));
    const ajv = createSchemaAjv(true);
    ajv.addSchema(schema);
    const validate = ajv.getSchema(schemaIds["interpretation-context"]);
    expect(validate).toBeTypeOf("function");

    const mismatches = [
      (value: ReturnType<typeof interpretationContextFor>) => {
        value.system = "bazi";
      },
      (value: ReturnType<typeof interpretationContextFor>) => {
        value.schoolProfile.id = "bazi.school.ziping-structure.v1";
      },
      (value: ReturnType<typeof interpretationContextFor>) => {
        value.readingContract.schoolProfileId = "bazi.school.ziping-structure.v1";
      },
      (value: ReturnType<typeof interpretationContextFor>) => {
        value.reportScaffold.system = "bazi";
      },
      (value: ReturnType<typeof interpretationContextFor>) => {
        value.reportScaffold.schoolProfileIds = ["bazi.school.ziping-structure.v1"];
      },
      (value: ReturnType<typeof interpretationContextFor>) => {
        value.reportScaffold.readingContract.schoolProfileId = "bazi.school.ziping-structure.v1";
      },
      (value: ReturnType<typeof interpretationContextFor>) => {
        value.reportScaffold.readingContract.requestType = "question";
      },
      (value: ReturnType<typeof interpretationContextFor>) => {
        value.reportScaffold.readingContract.domains = ["life", "career"];
      },
      (value: ReturnType<typeof interpretationContextFor>) => {
        value.reportScaffold.readingContract.domains = ["career"];
      },
      (value: ReturnType<typeof interpretationContextFor>) => {
        value.reportScaffold.readingContract.targetPeriod = {
          start: "2027", end: "2027", granularity: "annual",
        };
      },
      (value: ReturnType<typeof interpretationContextFor>) => {
        value.reportScaffold.readingContract.language = "en";
      },
      (value: ReturnType<typeof interpretationContextFor>) => {
        value.reportScaffold.calculationDigest = "sha256:other-context";
      },
    ];

    for (const mismatch of mismatches) {
      const invalid = interpretationContextFor("ziwei", supportedSchoolProfileId);
      mismatch(invalid);
      expect(interpretationContextSchema.safeParse(invalid).success).toBe(false);
      expect(validate!(invalid), JSON.stringify(invalid)).toBe(false);
    }
  });
});

describe("attribution schema: layered record", () => {
  const schema = JSON.parse(readFileSync("standards/schemas/attribution.schema.json", "utf8")) as object;
  const validate = new Ajv2020({ allErrors: true, strict: true }).compile(schema);
  const detail = {
    searchScope: "Đã rà soát toàn văn bản đã ghim.",
    machineCondition: "Chỉ xét can tháng lộ Chính Quan.",
    variants: [{ sourceId: "classic.fake-a", locator: "chapter 1", quote: "官星透幹" }],
    limits: ["Chỉ một nguồn nêu điều này."],
  };
  const record = (overrides: Record<string, unknown> = {}) => ({
    id: "bazi.attribution.career.layer-test",
    topic: "career",
    schoolProfileId: "bazi.school.ziping",
    methodCardId: "bazi.method.career-attribution.v1",
    claimRuleId: "bazi.claim.career-test",
    subject: { kind: "ten-god-exposed", tenGodId: "bazi.ten-god.direct-officer", visibility: "stem" },
    attributionText: "Theo 《子平真詮》: 「官星透幹」.",
    sources: [{ sourceId: "classic.fake-a", locator: "chapter 1", quote: "官星透幹" }],
    concordance: "single-source",
    counterChecks: [],
    reviews: [{ role: "normalization-safety-review", reviewer: "ai-automated-review-no-human-expert", revision: "x", decision: "approved" }],
    ...overrides,
  });

  it("rejects a single-source record without attributionDetail and accepts it with one", () => {
    expect(validate({ records: [record()] })).toBe(false);
    expect(validate({ records: [record({ attributionDetail: detail })] })).toBe(true);
  });

  it("does not require attributionDetail for other concordance values", () => {
    expect(validate({ records: [record({ concordance: "agree" })] })).toBe(true);
  });

  it("rejects an unknown key inside attributionDetail and an empty limits list", () => {
    expect(validate({ records: [record({ attributionDetail: { ...detail, extra: 1 } })] })).toBe(false);
    expect(validate({ records: [record({ attributionDetail: { ...detail, limits: [] } })] })).toBe(false);
    expect(validate({ records: [record({ attributionDetail: { ...detail, variants: undefined } })] })).toBe(false);
  });

  it("validates the day-master-strong requirement: integer minSupporters >= 1 and the exact criterionId", () => {
    const CRITERION = "bazi.criterion.day-master-strong.v1";
    const withRequirement = (requirement: Record<string, unknown>) => record({
      concordance: "agree",
      subject: { kind: "ten-god-exposed", tenGodId: "bazi.ten-god.indirect-wealth", pillar: "hour", visibility: "stem", requires: [requirement] },
    });
    const ok = { kind: "day-master-strong", criterionId: CRITERION, minSupporters: 1 };
    expect(validate({ records: [withRequirement(ok)] })).toBe(true);
    expect(validate({ records: [withRequirement({ ...ok, minSupporters: 0 })] })).toBe(false);
    expect(validate({ records: [withRequirement({ ...ok, minSupporters: 1.5 })] })).toBe(false);
    expect(validate({ records: [withRequirement({ ...ok, criterionId: "bazi.criterion.day-master-strong.v2" })] })).toBe(false);
    expect(validate({ records: [withRequirement({ kind: "day-master-strong", criterionId: CRITERION })] })).toBe(false);
    expect(validate({ records: [withRequirement({ ...ok, extra: true })] })).toBe(false);
  });

  it("accepts a 64-hex reviewedTextDigest on a review and rejects a malformed one", () => {
    const review = (reviewedTextDigest: string) => [{ role: "normalization-safety-review", reviewer: "r", revision: "x", decision: "approved", reviewedTextDigest }];
    expect(validate({ records: [record({ concordance: "agree", reviews: review("a".repeat(64)) })] })).toBe(true);
    expect(validate({ records: [record({ concordance: "agree", reviews: review("xyz") })] })).toBe(false);
  });
});

describe("attribution schema: star-brightness requirement", () => {
  const schema = JSON.parse(readFileSync("standards/schemas/attribution.schema.json", "utf8")) as object;
  const validate = new Ajv2020({ allErrors: true, strict: true }).compile(schema);
  const requirement = { kind: "star-brightness", starId: "ziwei.star.tai-yin", brightnessIds: ["ziwei.brightness.miao"] };
  const record = (requires: unknown) => ({
    id: "ziwei.attribution.career.brightness-test",
    topic: "career",
    schoolProfileId: "ziwei.school.zhongzhou.v1",
    methodCardId: "ziwei.method.star-brightness.v1",
    claimRuleId: "ziwei.claim.career-test",
    subject: { kind: "ziwei-palace-stars", palaceId: "ziwei.palace.career", starIds: ["ziwei.star.tai-yin"], ...(requires === undefined ? {} : { requires }) },
    attributionText: "Theo 《紫微斗數》: 「月朗天門」.",
    sources: [{ sourceId: "classic.fake-a", locator: "chapter 1", quote: "月朗天門" }],
    concordance: "agree",
    counterChecks: [],
    reviews: [{ role: "normalization-safety-review", reviewer: "ai-automated-review-no-human-expert", revision: "x", decision: "approved" }],
  });

  it("accepts a ziwei subject without requires and with a star-brightness requirement", () => {
    expect(validate({ records: [record(undefined)] })).toBe(true);
    expect(validate({ records: [record([requirement])] })).toBe(true);
  });

  it("rejects an empty brightnessIds list, an empty requires list and a malformed brightness id", () => {
    expect(validate({ records: [record([{ ...requirement, brightnessIds: [] }])] })).toBe(false);
    expect(validate({ records: [record([])] })).toBe(false);
    expect(validate({ records: [record([{ ...requirement, brightnessIds: ["Miao"] }])] })).toBe(false);
    expect(validate({ records: [record([{ ...requirement, brightnessIds: ["ziwei.brightness"] }])] })).toBe(false);
    expect(validate({ records: [record([{ ...requirement, starId: "not an id" }])] })).toBe(false);
  });

  it("rejects Ten God requirements on a ziwei subject and unknown keys", () => {
    expect(validate({ records: [record([{ kind: "yang-blade" }])] })).toBe(false);
    expect(validate({ records: [record([{ ...requirement, extra: 1 }])] })).toBe(false);
  });
});

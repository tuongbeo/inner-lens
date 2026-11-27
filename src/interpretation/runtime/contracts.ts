import { z } from "zod";

import type { InsightSystem } from "../../core/contracts.js";
import {
  type InterpretationReportV2,
  type InterpretationReportScaffoldV2,
  type ReadingContractV2,
  type TargetPeriodV2,
  type TemporalLayerV2,
} from "../../reports/v2-types.js";
import { parseCanonicalId, type CanonicalId } from "../../standards/canonical-id.js";
import type { AttributionConcordance, AttributionDetail } from "../../standards/types.js";
import { COMMON_DOMAINS, READING_ROUTES, routeContractIssue } from "../routing.js";
import { TARGET_GRANULARITIES, targetPeriodSemanticIssues } from "./target-period.js";
import {
  activeSchoolProfileIds,
  isActiveSchoolProfileForSystem,
} from "./school-profile-policy.js";

const temporalLayers = [
  "natal", "long-cycle", "annual", "monthly", "daily", "casting-moment",
] as const satisfies readonly TemporalLayerV2[];
const systems = ["liuyao", "bazi", "ziwei"] as const;
const timeBases = ["civil", "local-mean-solar", "apparent-solar"] as const;
export interface EvidenceIndexEntry {
  evidenceId: string;
  factPath: string;
  canonicalIds: CanonicalId[];
  temporalLayer: TemporalLayerV2;
  provenanceRef: string;
  availability: "available" | "unavailable";
}

export interface MethodPlanEntry {
  methodCardId: CanonicalId;
  order: number;
  classification: "primary" | "optional";
  temporalLayer: TemporalLayerV2;
  status: "active" | "unavailable" | "disputed";
  prerequisites: Array<{ id: string; satisfied: boolean; reason: string | null }>;
  obligations: string[];
}

export interface TemporalEnvelopeV1 {
  schemaVersion: "omds.temporal-envelope.v1";
  system: "liuyao" | "bazi" | "ziwei";
  target: TargetPeriodV2;
  calendarConventionId: CanonicalId;
  schoolProfileId: CanonicalId;
  timeBasis: "civil" | "local-mean-solar" | "apparent-solar";
  layers: Array<Record<string, unknown>>;
  provenance: Array<Record<string, unknown>>;
}

export type TemporalAvailability = Record<TemporalLayerV2, {
  available: boolean;
  reason: string | null;
}>;

/** The immutable manifest is consumed at runtime; contexts expose its version pin. */
export interface CompatibilityManifestReferenceV1 {
  schemaVersion: string;
}

/** One registered source of a matched record, with the names a report may cite it by. */
export interface AttributionMatchSource {
  sourceId: string;
  /** The source register's `citeAs` names; empty when the source is not registered. */
  citeAs: string[];
}

/**
 * One natal attribution record whose chart subject matched the prepared canonical evidence. It
 * carries the reviewed record text the Skill must stay within (`attributionText`), the record's
 * `counterChecks`, and each distinct source once with its `citeAs` names, so nothing is recalled
 * from memory. The validator never trusts these copies: it recomputes from the generated catalog.
 */
export interface AttributionMatch {
  attributionId: CanonicalId;
  methodCardId: CanonicalId;
  claimRuleId: CanonicalId;
  concordance: AttributionConcordance;
  temporalLayer: TemporalLayerV2;
  evidenceIds: string[];
  /** Distinct source ids in record order (a book quoted twice is one source). */
  sourceIds: string[];
  sources: AttributionMatchSource[];
  attributionText: string;
  /** The record's second reader-facing layer, copied from the catalog; key absent when the record has none. */
  attributionDetail?: AttributionDetail;
  counterChecks: string[];
}

/**
 * Reader-facing display of one attribution cited by a validated report, built by the server from the
 * generated catalog and the cited attributionIds only (never from the report's prose). Only `agree`
 * and `single-source` records produce a display.
 */
export interface AttributionDisplay {
  attributionId: CanonicalId;
  concordance: Extract<AttributionConcordance, "agree" | "single-source">;
  /** The record's reviewed `attributionText` (the short layer). */
  short: string;
  /** The record's `attributionDetail`; key absent when the record has none. */
  detail?: AttributionDetail;
  badges: string[];
}

export interface InterpretationContextV1 {
  schemaVersion: "omds.interpretation-context.v1";
  system: "liuyao" | "bazi" | "ziwei";
  calculationDigest: string;
  preparedContextDigest: string;
  calculationSchemaVersion: string;
  schoolProfile: { id: CanonicalId; version: string };
  readingContract: ReadingContractV2;
  evidenceIndex: EvidenceIndexEntry[];
  attributionMatches: AttributionMatch[];
  methodPlan: MethodPlanEntry[];
  temporalAvailability: TemporalAvailability;
  reportScaffold: InterpretationReportScaffoldV2;
  compatibility: CompatibilityManifestReferenceV1;
}

export interface FactsOnlyCanonicalFactV1 {
  evidenceId: string;
  factPath: string;
  canonicalIds: CanonicalId[];
  provenanceRef: string;
}

export interface FactsOnlyCanonicalFactGroupV1 {
  temporalLayer: TemporalLayerV2;
  facts: FactsOnlyCanonicalFactV1[];
}

export interface FactsOnlyReportV1 {
  schemaVersion: "inner-lens.facts-only-report.v1";
  subjectLabel: string;
  system: "liuyao" | "bazi" | "ziwei";
  language: "vi" | "en";
  calculationSchemaVersion: string;
  calculationDigest: string;
  schoolProfileId: CanonicalId;
  timeBasis: "civil" | "local-mean-solar" | "apparent-solar" | null;
  inputConfidence: "A" | "B" | "C" | "D";
  canonicalFactGroups: FactsOnlyCanonicalFactGroupV1[];
  validationLimitations: Array<"INTERPRETATION_REPORT_INVALID" | "TIME_BASIS_NOT_CANONICAL">;
}

export interface InterpretationValidationErrorV1 {
  code: string;
  path: string;
  methodCardId?: CanonicalId;
  claimRuleId?: CanonicalId;
  message: string;
}

interface InterpretationValidationResultBaseV1 extends Record<string, unknown> {
  schemaVersion: "omds.interpretation-validation.v1";
  calculationDigest: string;
}

export interface ValidInterpretationValidationResultV1 extends InterpretationValidationResultBaseV1 {
  valid: true;
  attempt: 1 | 2;
  errors: [];
  validatedReport: InterpretationReportV2;
  /** Displays for the cited attributions, built from the catalog; key absent when the list is empty. */
  attributionDisplays?: AttributionDisplay[];
  nextAction: "render-validated";
}

export interface RepairInterpretationValidationResultV1 extends InterpretationValidationResultBaseV1 {
  valid: false;
  attempt: 1;
  errors: InterpretationValidationErrorV1[];
  nextAction: "repair-once";
}

export interface FactsOnlyInterpretationValidationResultV1 extends InterpretationValidationResultBaseV1 {
  valid: false;
  attempt: 2;
  errors: InterpretationValidationErrorV1[];
  fallback: FactsOnlyReportV1;
  nextAction: "render-facts-only";
}

/** Exactly one renderable payload is present: validated report or facts-only fallback. */
export type InterpretationValidationResultV1 =
  | ValidInterpretationValidationResultV1
  | RepairInterpretationValidationResultV1
  | FactsOnlyInterpretationValidationResultV1;

const canonicalIdSchema = z.string().superRefine((value, context) => {
  try {
    parseCanonicalId(value);
  } catch {
    context.addIssue({ code: z.ZodIssueCode.custom, message: "must be a canonical ID" });
  }
}).transform((value) => value as CanonicalId);

const supportedSchoolProfileIdSchema = z.enum(activeSchoolProfileIds)
  .transform((value) => value as CanonicalId);

function isSupportedSystemSchoolProfile(system: string, schoolProfileId: string): boolean {
  return (system === "liuyao" || system === "bazi" || system === "ziwei")
    && isActiveSchoolProfileForSystem(system, schoolProfileId);
}

function addSchoolProfileOwnershipIssue(context: z.RefinementCtx, path: (string | number)[]): void {
  context.addIssue({
    code: z.ZodIssueCode.custom,
    path,
    message: "school profile does not belong to system",
  });
}

function readingContractsMatch(left: ReadingContractV2, right: ReadingContractV2): boolean {
  if (left.requestType !== right.requestType
    || left.route !== right.route
    || left.commonDomain !== right.commonDomain
    || left.language !== right.language
    || left.schoolProfileId !== right.schoolProfileId
    || left.domains.length !== right.domains.length
    || left.domains.some((domain, index) => domain !== right.domains[index])) {
    return false;
  }
  if (left.targetPeriod === null || right.targetPeriod === null) {
    return left.targetPeriod === right.targetPeriod;
  }
  return left.targetPeriod.start === right.targetPeriod.start
    && left.targetPeriod.end === right.targetPeriod.end
    && left.targetPeriod.granularity === right.targetPeriod.granularity;
}

export const targetPeriodSchema = z.object({
  start: z.string(),
  end: z.string(),
  granularity: z.enum(TARGET_GRANULARITIES),
}).strict().superRefine((target, context) => {
  for (const issue of targetPeriodSemanticIssues(target)) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: issue,
    });
  }
});

export const readingContractSchema: z.ZodType<ReadingContractV2, z.ZodTypeDef, unknown> = z.object({
  requestType: z.enum(["natal", "question", "cross-method"]),
  domains: z.array(z.string().min(1)).min(1).superRefine((domains, context) => {
    if (new Set(domains).size !== domains.length) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: "domains must be unique" });
    }
  }),
  targetPeriod: targetPeriodSchema.nullable(),
  language: z.enum(["vi", "en"]),
  schoolProfileId: supportedSchoolProfileIdSchema,
  route: z.enum(READING_ROUTES).optional().describe(
    "How this reading is routed: structure (natal or domain question), timing (a target period), situation (a Liuyao casting question), cross-method (comparison of validated reports). Optional; the generated Skills require it.",
  ),
  commonDomain: z.enum(COMMON_DOMAINS).optional().describe(
    "Common life domain of the question. health_vitality, wealth_resources, family_social, property_mobility and inner_life_leisure add mandatory limitations.",
  ),
}).strict().superRefine((contract, context) => {
  const issue = routeContractIssue(contract);
  if (issue !== null) context.addIssue({ code: z.ZodIssueCode.custom, path: ["route"], message: issue });
}) as z.ZodType<ReadingContractV2, z.ZodTypeDef, unknown>;

/**
 * The reading contract is system-neutral so it can remain reusable at report
 * boundaries. Preparation applies this single system-specific target rule.
 */
export function systemTargetPeriodCompatibilityIssue(
  system: InsightSystem,
  targetPeriod: ReadingContractV2["targetPeriod"],
): string | null {
  if (targetPeriod === null) return null;
  if (system === "liuyao") {
    return targetPeriod.granularity === "casting-moment"
      ? null
      : "Liuyao target periods must use casting-moment.";
  }
  return targetPeriod.granularity === "casting-moment"
    ? "casting-moment is Liuyao-only."
    : null;
}

const temporalEnvelopePolicySchema = z.object({
  system: z.enum(systems),
  schoolProfileId: z.enum(activeSchoolProfileIds).optional(),
  target: targetPeriodSchema,
}).passthrough().superRefine((value, context) => {
  if (value.target.granularity === "casting-moment" && value.system !== "liuyao") {
    context.addIssue({ code: z.ZodIssueCode.custom, message: "casting-moment is Liuyao-only" });
  }
  if (value.schoolProfileId && !isSupportedSystemSchoolProfile(value.system, value.schoolProfileId)) {
    addSchoolProfileOwnershipIssue(context, ["schoolProfileId"]);
  }
});

export const temporalEnvelopeSchema: z.ZodType<TemporalEnvelopeV1, z.ZodTypeDef, unknown> = z.object({
  schemaVersion: z.literal("omds.temporal-envelope.v1"),
  system: z.enum(systems),
  target: targetPeriodSchema,
  calendarConventionId: canonicalIdSchema,
  schoolProfileId: supportedSchoolProfileIdSchema,
  timeBasis: z.enum(timeBases),
  layers: z.array(z.record(z.unknown())),
  provenance: z.array(z.record(z.unknown())),
}).strict().superRefine((value, context) => {
  if (value.target.granularity === "casting-moment" && value.system !== "liuyao") {
    context.addIssue({ code: z.ZodIssueCode.custom, message: "casting-moment is Liuyao-only" });
  }
  if (!isSupportedSystemSchoolProfile(value.system, value.schoolProfileId)) {
    addSchoolProfileOwnershipIssue(context, ["schoolProfileId"]);
  }
}) as z.ZodType<TemporalEnvelopeV1, z.ZodTypeDef, unknown>;

export const evidenceIndexEntrySchema = z.object({
  evidenceId: z.string().min(1),
  factPath: z.string().min(1),
  canonicalIds: z.array(canonicalIdSchema),
  temporalLayer: z.enum(temporalLayers),
  provenanceRef: z.string().min(1),
  availability: z.enum(["available", "unavailable"]),
}).strict();

const attributionSourceRefSchema = z.object({
  sourceId: z.string().min(1),
  locator: z.string().min(1),
  quote: z.string().min(1),
}).strict();

/** Mirrors `attributionDetail` in `standards/schemas/attribution.schema.json`. */
export const attributionDetailSchema: z.ZodType<AttributionDetail, z.ZodTypeDef, unknown> = z.object({
  searchScope: z.string().min(1),
  machineCondition: z.string().min(1),
  variants: z.array(attributionSourceRefSchema),
  limits: z.array(z.string().min(1)).min(1),
}).strict() as unknown as z.ZodType<AttributionDetail, z.ZodTypeDef, unknown>;

export const attributionMatchSchema: z.ZodType<AttributionMatch, z.ZodTypeDef, unknown> = z.object({
  attributionId: canonicalIdSchema,
  methodCardId: canonicalIdSchema,
  claimRuleId: canonicalIdSchema,
  concordance: z.enum(["agree", "partial", "conflict", "single-source"]),
  temporalLayer: z.enum(temporalLayers),
  evidenceIds: z.array(z.string().min(1)).min(1),
  sourceIds: z.array(z.string().min(1)).refine((ids) => new Set(ids).size === ids.length, "sourceIds must be distinct"),
  sources: z.array(z.object({
    sourceId: z.string().min(1),
    citeAs: z.array(z.string().min(1)),
  }).strict()),
  attributionText: z.string().min(1),
  attributionDetail: attributionDetailSchema.optional(),
  counterChecks: z.array(z.string().min(1)),
}).strict() as z.ZodType<AttributionMatch, z.ZodTypeDef, unknown>;

export const attributionDisplaySchema: z.ZodType<AttributionDisplay, z.ZodTypeDef, unknown> = z.object({
  attributionId: canonicalIdSchema,
  concordance: z.enum(["agree", "single-source"]),
  short: z.string().min(1),
  detail: attributionDetailSchema.optional(),
  badges: z.array(z.string().min(1)).min(1),
}).strict() as z.ZodType<AttributionDisplay, z.ZodTypeDef, unknown>;

export const methodPlanEntrySchema: z.ZodType<MethodPlanEntry, z.ZodTypeDef, unknown> = z.object({
  methodCardId: canonicalIdSchema,
  order: z.number().int().min(1),
  classification: z.enum(["primary", "optional"]),
  temporalLayer: z.enum(temporalLayers),
  status: z.enum(["active", "unavailable", "disputed"]),
  prerequisites: z.array(z.object({
    id: z.string().min(1),
    satisfied: z.boolean(),
    reason: z.string().min(1).nullable(),
  }).strict()),
  obligations: z.array(z.string().min(1)),
}).strict() as z.ZodType<MethodPlanEntry, z.ZodTypeDef, unknown>;

const availabilityEntrySchema = z.object({
  available: z.boolean(),
  reason: z.string().min(1).nullable(),
}).strict().superRefine((entry, context) => {
  if (entry.available && entry.reason !== null) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: "available layers must not have a reason" });
  }
  if (!entry.available && entry.reason === null) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: "unavailable layers must include a reason" });
  }
});

export const temporalAvailabilitySchema = z.object({
  natal: availabilityEntrySchema,
  "long-cycle": availabilityEntrySchema,
  annual: availabilityEntrySchema,
  monthly: availabilityEntrySchema,
  daily: availabilityEntrySchema,
  "casting-moment": availabilityEntrySchema,
}).strict();

const reportScaffoldSchema = z.object({
  schemaVersion: z.literal("inner-lens.interpretation-report.v2"),
  calculationDigest: z.string().min(1),
  calculationSchemaVersion: z.string().min(1),
  system: z.enum(systems),
  schoolProfileIds: z.array(supportedSchoolProfileIdSchema).length(1),
  inputConfidence: z.enum(["A", "B", "C", "D"]),
  readingContract: readingContractSchema,
  structuralDiagnosis: z.tuple([]),
  domainAnalysis: z.tuple([]),
  timeline: z.tuple([]),
  scenarios: z.tuple([]),
  recommendations: z.tuple([]),
  limitations: z.tuple([z.string().min(1)]).rest(z.string().min(1)),
}).strict();

/** Strict structural output contract, suitable for MCP's object-schema publication. */
const interpretationContextOutputSchemaDefinition = z.object({
  schemaVersion: z.literal("omds.interpretation-context.v1"),
  system: z.enum(systems),
  calculationDigest: z.string().min(1),
  preparedContextDigest: z.string().min(1),
  calculationSchemaVersion: z.string().min(1),
  schoolProfile: z.object({
    id: supportedSchoolProfileIdSchema,
    version: z.string().min(1),
  }).strict(),
  readingContract: readingContractSchema,
  evidenceIndex: z.array(evidenceIndexEntrySchema),
  attributionMatches: z.array(attributionMatchSchema),
  methodPlan: z.array(methodPlanEntrySchema),
  temporalAvailability: temporalAvailabilitySchema,
  reportScaffold: reportScaffoldSchema,
  compatibility: z.object({ schemaVersion: z.string().min(1) }).strict(),
}).strict();

export const interpretationContextOutputSchema: z.AnyZodObject = interpretationContextOutputSchemaDefinition;

/** Full context contract adds the cross-field invariants enforced by preparation. */
export const interpretationContextSchema: z.ZodType<InterpretationContextV1, z.ZodTypeDef, unknown> = interpretationContextOutputSchemaDefinition.superRefine((value, context) => {
  const selectedSchoolProfileId = value.schoolProfile.id;
  if (!isSupportedSystemSchoolProfile(value.system, selectedSchoolProfileId)) {
    addSchoolProfileOwnershipIssue(context, ["schoolProfile", "id"]);
  }

  const linkedSchoolProfileIds: Array<{ path: (string | number)[]; value: CanonicalId }> = [
    { path: ["readingContract", "schoolProfileId"], value: value.readingContract.schoolProfileId },
    { path: ["reportScaffold", "schoolProfileIds", 0], value: value.reportScaffold.schoolProfileIds[0]! },
    { path: ["reportScaffold", "readingContract", "schoolProfileId"], value: value.reportScaffold.readingContract.schoolProfileId },
  ];
  for (const linked of linkedSchoolProfileIds) {
    if (linked.value !== selectedSchoolProfileId) {
      addSchoolProfileOwnershipIssue(context, linked.path);
    }
  }
  if (!readingContractsMatch(value.readingContract, value.reportScaffold.readingContract)) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["reportScaffold", "readingContract"],
      message: "report scaffold reading contract does not match context reading contract",
    });
  }
  if (value.reportScaffold.system !== value.system) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["reportScaffold", "system"],
      message: "report scaffold system does not match context system",
    });
  }
  if (value.reportScaffold.calculationDigest !== value.calculationDigest) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["reportScaffold", "calculationDigest"],
      message: "report scaffold calculation digest does not match context calculation digest",
    });
  }
}) as z.ZodType<InterpretationContextV1, z.ZodTypeDef, unknown>;

export function parseReadingContract(value: unknown): ReadingContractV2 {
  return readingContractSchema.parse(value) as ReadingContractV2;
}

export function parseTemporalEnvelope(value: unknown): TemporalEnvelopeV1 {
  temporalEnvelopePolicySchema.parse(value);
  return temporalEnvelopeSchema.parse(value) as TemporalEnvelopeV1;
}

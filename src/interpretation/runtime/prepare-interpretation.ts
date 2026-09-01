import { validateBaziProfile } from "../../calculators/bazi/runtime-contract.js";
import { validateLiuyaoReading } from "../../calculators/liuyao/runtime-contract.js";
import type { LiuyaoReading } from "../../calculators/liuyao/types.js";
import { validateZiweiProfile } from "../../calculators/ziwei/runtime-contract.js";
import type { CanonicalCalculationResult, InsightSystem } from "../../core/contracts.js";
import type { ReadingContractV2, TemporalLayerV2 } from "../../reports/v2-types.js";
import type { CanonicalId } from "../../standards/canonical-id.js";
import { compatibilityManifest } from "../../standards/generated/compatibility-manifest.js";
import {
  runtimeValidationManifest,
  type RuntimeMethodRecord,
} from "../../standards/generated/runtime-validation-manifest.js";

import { calculationDigest } from "./calculation-digest.js";
import {
  interpretationContextSchema,
  parseReadingContract,
  systemTargetPeriodCompatibilityIssue,
  type InterpretationContextV1,
  type MethodPlanEntry,
  type TemporalAvailability,
} from "./contracts.js";
import { buildEvidenceIndex } from "./evidence-index.js";
import { assertJsonSafe } from "./json-path.js";
import { buildReportScaffold } from "./report-scaffold.js";
import { isActiveSchoolProfileForSystem } from "./school-profile-policy.js";
import { preparedContextDigest } from "./prepared-context-digest.js";

export interface PrepareInterpretationInputV1 {
  system: InsightSystem;
  canonicalResult: unknown;
  temporalResult?: unknown;
  readingContract: ReadingContractV2;
}

type CanonicalResultForSystem = Extract<CanonicalCalculationResult, { system: InsightSystem }>;

const ALL_TEMPORAL_LAYERS = [
  "natal", "long-cycle", "annual", "monthly", "daily", "casting-moment",
] as const satisfies readonly TemporalLayerV2[];

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("Canonical result must be a JSON object.");
  }
  return value as Record<string, unknown>;
}

function assertSystemEnvelope(system: InsightSystem, canonicalResult: unknown): Record<string, unknown> {
  const canonical = asRecord(canonicalResult);
  if (canonical.system !== system) throw new Error(`Canonical result system mismatch: expected ${system}.`);
  return canonical;
}

function assertCalculationVersion(system: InsightSystem, canonical: Record<string, unknown>): void {
  const expected = compatibilityManifest.calculators[system].version;
  if (canonical.schemaVersion !== expected) {
    throw new Error(`Canonical calculation schema mismatch: expected ${expected}.`);
  }
}

function parseCanonicalResultForSystem(system: InsightSystem, canonicalResult: unknown): CanonicalResultForSystem {
  assertJsonSafe(canonicalResult);
  const canonical = assertSystemEnvelope(system, canonicalResult);
  assertCalculationVersion(system, canonical);
  if (system === "liuyao") {
    buildEvidenceIndex(system, canonicalResult);
    return validateLiuyaoReading(canonicalResult);
  }
  const parsed = system === "bazi"
    ? validateBaziProfile(canonicalResult)
    : validateZiweiProfile(canonicalResult);
  buildEvidenceIndex(system, parsed);
  return parsed;
}

function assertSchoolMatchesSystemAndCalculationConvention(
  contract: ReadingContractV2,
  system: InsightSystem,
  canonical: CanonicalResultForSystem,
): void {
  const selectedSchool = contract.schoolProfileId;
  if (!isActiveSchoolProfileForSystem(system, selectedSchool)) {
    throw new Error(`School profile ${selectedSchool} does not belong to ${system}.`);
  }
  if (system !== "bazi" && canonical.schoolProfileId !== selectedSchool) {
    throw new Error(`School profile ${selectedSchool} does not match the canonical calculation profile.`);
  }
}

function prerequisiteStatus(
  method: RuntimeMethodRecord,
  schoolProfileId: CanonicalId,
  evidenceIndex: readonly { canonicalIds: CanonicalId[] }[],
): MethodPlanEntry["prerequisites"] {
  return method.requires.map((id) => {
    const satisfied = id === schoolProfileId || evidenceIndex.some(({ canonicalIds }) => canonicalIds.includes(id));
    return { id, satisfied, reason: satisfied ? null : "Canonical prerequisite is unavailable." };
  });
}

function methodTemporalLayer(method: RuntimeMethodRecord): TemporalLayerV2 {
  return method.temporalLayers.includes("natal") || method.temporalLayers.length === 0
    ? "natal"
    : method.temporalLayers[0]!;
}

function resolveRuntimeMethodPlan(
  system: InsightSystem,
  schoolProfileId: CanonicalId,
  evidenceIndex: readonly { canonicalIds: CanonicalId[] }[],
): MethodPlanEntry[] {
  return runtimeValidationManifest.methods
    .filter((method) => method.system === system && method.schoolProfileId === schoolProfileId)
    .sort((left, right) => left.order - right.order)
    .map((method) => ({
      methodCardId: method.id,
      order: method.order,
      classification: method.classification,
      temporalLayer: methodTemporalLayer(method),
      status: method.state,
      prerequisites: prerequisiteStatus(method, schoolProfileId, evidenceIndex),
      obligations: [...method.obligationIds],
    }));
}

function resolveTemporalAvailability(contract: ReadingContractV2): TemporalAvailability {
  const requestedLayer = contract.targetPeriod?.granularity;
  return Object.fromEntries(ALL_TEMPORAL_LAYERS.map((layer) => [
    layer,
    layer === "natal"
      ? { available: true, reason: null }
      : {
        available: false,
        reason: requestedLayer === undefined
          ? `No target period was requested for ${layer}.`
          : `No compatible canonical temporal layer is active for ${layer}.`,
      },
  ])) as TemporalAvailability;
}

/**
 * Prepares a closed-world, prose-free interpretation context from an exact
 * canonical calculator result. Temporal input is safety-checked only: no
 * current temporal compatibility artifact is active, so shape never activates it.
 */
export async function prepareInterpretation(input: PrepareInterpretationInputV1): Promise<InterpretationContextV1> {
  assertJsonSafe(input);
  const canonical = parseCanonicalResultForSystem(input.system, input.canonicalResult);
  const contract = parseReadingContract(input.readingContract);
  const targetCompatibilityIssue = systemTargetPeriodCompatibilityIssue(input.system, contract.targetPeriod);
  if (targetCompatibilityIssue !== null) throw new Error(targetCompatibilityIssue);
  assertSchoolMatchesSystemAndCalculationConvention(contract, input.system, canonical);
  const evidenceIndex = buildEvidenceIndex(input.system, canonical);
  const methodPlan = resolveRuntimeMethodPlan(input.system, contract.schoolProfileId, evidenceIndex);
  const temporalAvailability = resolveTemporalAvailability(contract);
  const digest = await calculationDigest(canonical);
  const schoolProfile = {
    id: contract.schoolProfileId,
    version: String(compatibilityManifest.schools[contract.schoolProfileId]!.version),
  };
  const contextDigest = await preparedContextDigest({
    calculation: {
      digest,
      schemaVersion: canonical.schemaVersion,
    },
    readingContract: contract,
    schoolProfile,
    evidenceIndex,
    methodPlan,
    temporalAvailability,
    compatibility: compatibilityManifest,
  });
  const context: InterpretationContextV1 = {
    schemaVersion: "omds.interpretation-context.v1",
    system: input.system,
    calculationDigest: digest,
    preparedContextDigest: contextDigest,
    calculationSchemaVersion: canonical.schemaVersion,
    schoolProfile,
    readingContract: contract,
    evidenceIndex,
    methodPlan,
    temporalAvailability,
    reportScaffold: buildReportScaffold({
      calculationDigest: digest,
      calculationSchemaVersion: canonical.schemaVersion,
      system: input.system,
      schoolProfileId: contract.schoolProfileId,
      inputConfidence: "D",
      readingContract: contract,
      temporalAvailability,
    }, methodPlan),
    compatibility: { schemaVersion: compatibilityManifest.schemaVersion },
  };
  return interpretationContextSchema.parse(context);
}

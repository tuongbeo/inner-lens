import type { BaziProfile } from "../calculators/bazi/types.js";
import type { ZiweiProfile } from "../calculators/ziwei/types.js";
import { isCanonicalId } from "../standards/canonical-id.js";
import type { CalculationRequest, CalculationResult, CalculatorPort } from "./contracts.js";

type NatalRequest = Extract<CalculationRequest, { system: "bazi" | "ziwei" }>;
export type CanonicalNatalProfile = BaziProfile | ZiweiProfile;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isCanonicalIdArray(value: unknown): boolean {
  return Array.isArray(value) && value.every(isCanonicalId);
}

function isSourceRef(value: unknown): boolean {
  return isRecord(value)
    && typeof value.sourceId === "string"
    && typeof value.locator === "string"
    && typeof value.revision === "string"
    && typeof value.note === "string";
}

function hasCanonicalNatalEnvelope(result: CalculationResult): boolean {
  return isCanonicalId(result.schoolProfileId)
    && isStringArray(result.assumptions)
    && Array.isArray(result.provenance)
    && result.provenance.length > 0
    && result.provenance.every(isSourceRef)
    && isRecord(result.display)
    && result.display.nonCanonical === true
    && !("rawProfile" in result);
}

function isBaziPillar(value: unknown, position: string): boolean {
  return isRecord(value)
    && value.position === position
    && isCanonicalId(value.stemId)
    && isCanonicalId(value.branchId)
    && isCanonicalIdArray(value.hiddenStemIds)
    && isCanonicalIdArray(value.tenGodIds)
    && isCanonicalId(value.nayinId);
}

function isBaziRelation(value: unknown): boolean {
  return isRecord(value)
    && isCanonicalId(value.relationId)
    && isCanonicalIdArray(value.participantIds)
    && Array.isArray(value.pillarPositions)
    && value.pillarPositions.every((position) =>
      position === "year" || position === "month" || position === "day" || position === "hour")
    && (value.transformedElementId === null || isCanonicalId(value.transformedElementId));
}

function isBaziLuckPillar(value: unknown): boolean {
  return isRecord(value)
    && typeof value.step === "number"
    && isCanonicalId(value.stemId)
    && isCanonicalId(value.branchId)
    && typeof value.startYear === "number"
    && typeof value.endYear === "number";
}

function isBaziProfile(result: CalculationResult): result is BaziProfile {
  const positions = ["year", "month", "day", "hour"];
  return result.system === "bazi"
    && result.schemaVersion === "omds.bazi-profile.v1"
    && result.schoolProfileId === "bazi.school.ziping-structure.v1"
    && hasCanonicalNatalEnvelope(result)
    && Array.isArray(result.pillars)
    && result.pillars.length === positions.length
    && result.pillars.every((pillar, index) => isBaziPillar(pillar, positions[index]!))
    && isCanonicalId(result.dayMasterId)
    && Array.isArray(result.relationFacts)
    && result.relationFacts.every(isBaziRelation)
    && Array.isArray(result.luckPillars)
    && result.luckPillars.every(isBaziLuckPillar);
}

function isZiweiStar(value: unknown): boolean {
  return isRecord(value)
    && isCanonicalId(value.starId)
    && isCanonicalId(value.typeId)
    && isCanonicalId(value.scopeId)
    && (value.brightnessId === null || isCanonicalId(value.brightnessId))
    && (value.transformationId === null || isCanonicalId(value.transformationId));
}

function isZiweiPalace(value: unknown): boolean {
  return isRecord(value)
    && isCanonicalId(value.palaceId)
    && isCanonicalId(value.branchId)
    && isCanonicalId(value.stemId)
    && typeof value.isBodyPalace === "boolean"
    && typeof value.isLifePalace === "boolean"
    && Array.isArray(value.stars)
    && value.stars.every(isZiweiStar)
    && isCanonicalId(value.oppositePalaceId)
    && Array.isArray(value.trinePalaceIds)
    && value.trinePalaceIds.length === 2
    && value.trinePalaceIds.every(isCanonicalId);
}

function isZiweiProfile(result: CalculationResult): result is ZiweiProfile {
  return result.system === "ziwei"
    && result.schemaVersion === "omds.ziwei-profile.v1"
    && result.schoolProfileId === "ziwei.school.zhongzhou.v1"
    && hasCanonicalNatalEnvelope(result)
    && isCanonicalId(result.lifePalaceId)
    && isCanonicalId(result.bodyPalaceId)
    && Array.isArray(result.palaces)
    && result.palaces.length === 12
    && result.palaces.every(isZiweiPalace);
}

export class InsightService {
  constructor(private readonly calculator: CalculatorPort) {}

  async getProfile(request: NatalRequest): Promise<CanonicalNatalProfile> {
    const result = await this.calculator.calculate(request);
    if (result.system !== request.system || (!isBaziProfile(result) && !isZiweiProfile(result))) {
      throw new Error("Calculator returned a non-canonical natal profile.");
    }
    return result;
  }
}

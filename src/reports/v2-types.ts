import type { InsightSystem } from "../core/contracts.js";
import type { CanonicalId } from "../standards/canonical-id.js";
import type { InputConfidence, SupportLevel } from "./types.js";

export type TemporalLayerV2 =
  | "natal" | "long-cycle" | "annual" | "monthly" | "daily" | "casting-moment";
export type TargetGranularity = Exclude<TemporalLayerV2, "natal">;

export const SUPPORTED_SCHOOL_PROFILE_IDS = [
  "liuyao.school.jingfang-zengshan.v1",
  "bazi.school.ziping-structure.v1",
  "bazi.school.strength-balancing.v1",
  "bazi.school.climate-adjustment.v1",
  "ziwei.school.zhongzhou.v1",
] as const;

export interface TargetPeriodV2 {
  start: string;
  end: string;
  granularity: TargetGranularity;
}

export interface ReadingContractV2 {
  requestType: "natal" | "question" | "cross-method";
  domains: string[];
  targetPeriod: TargetPeriodV2 | null;
  language: "vi" | "en";
  schoolProfileId: CanonicalId;
}

export interface EvidenceRefV2 {
  evidenceId: string;
  factPath: string;
  canonicalIds: CanonicalId[];
  methodCardId: CanonicalId;
  claimRuleId: CanonicalId;
  temporalLayer: TemporalLayerV2;
  provenanceRef: string;
}

export interface RecommendationV2 {
  kind: "leverage" | "protect" | "prepare" | "avoid" | "verify";
  text: string;
  evidenceClaimIds: string[];
}

export interface MaterialBlockV2 {
  claimId: string;
  claimRuleId: CanonicalId;
  domain: string;
  centralFinding: string;
  supportingEvidence: EvidenceRefV2[];
  counterEvidence: EvidenceRefV2[];
  mechanism: string;
  favorableExpression: string;
  adverseExpression: string;
  activationConditions: string[];
  observableSignals: string[];
  supportLevel: SupportLevel;
  limitations: string[];
}

export interface TimelineEntryV2 {
  window: string;
  layer: TemporalLayerV2;
  themes: string[];
  conditions: string[];
  clarity: "clear" | "bounded" | "broad";
  evidenceClaimIds: string[];
}

export interface ScenarioBranchV2 {
  branch: "favorable" | "base" | "adverse";
  triggers: string[];
  signals: string[];
  consequence: string;
  mitigation: string;
  evidenceClaimIds: string[];
}

export interface InterpretationReportHeaderV2 {
  schemaVersion: "inner-lens.interpretation-report.v2";
  calculationDigest: string;
  calculationSchemaVersion: string;
  system: InsightSystem | "cross-method";
  schoolProfileIds: CanonicalId[];
  inputConfidence: InputConfidence;
  readingContract: ReadingContractV2;
}

export interface InterpretationReportV2 extends InterpretationReportHeaderV2 {
  structuralDiagnosis: MaterialBlockV2[];
  domainAnalysis: MaterialBlockV2[];
  timeline: TimelineEntryV2[];
  scenarios: ScenarioBranchV2[];
  recommendations: RecommendationV2[];
  limitations: string[];
}

export interface InterpretationReportScaffoldV2 extends InterpretationReportHeaderV2 {
  readonly structuralDiagnosis: readonly [];
  readonly domainAnalysis: readonly [];
  readonly timeline: readonly [];
  readonly scenarios: readonly [];
  readonly recommendations: readonly [];
  readonly limitations: readonly [string, ...string[]];
}

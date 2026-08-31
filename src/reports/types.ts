import type { InsightSystem } from "../core/contracts.js";
import type { CanonicalId } from "../standards/canonical-id.js";

export type SupportLevel = "strong-support" | "moderate-support" | "exploratory";
export type InputConfidence = "A" | "B" | "C" | "D";
export type TemporalLayer = "natal" | "decade" | "year" | "month" | "casting-moment";

export interface EvidenceRef {
  factPath: string;
  canonicalIds: CanonicalId[];
  methodCardId: CanonicalId;
  temporalLayer: TemporalLayer;
}

export interface Recommendation {
  kind: "leverage" | "protect" | "prepare" | "avoid" | "verify";
  text: string;
}

export interface InterpretationBlock {
  blockId: string;
  domain: string;
  centralFinding: string;
  supportingEvidence: EvidenceRef[];
  counterEvidence: EvidenceRef[];
  mechanism: string;
  favorableExpression: string;
  adverseExpression: string;
  activationConditions: string[];
  observableSignals: string[];
  recommendations: Recommendation[];
  supportLevel: SupportLevel;
  limitations: string[];
}

export interface ReadingContract {
  requestType: "natal" | "question" | "cross-method";
  domains: string[];
  timeHorizon: string | null;
}

export interface TimelineEntry {
  window: string;
  layer: TemporalLayer;
  themes: string[];
  conditions: string[];
  clarity: "clear" | "bounded" | "broad";
}

export interface ScenarioBranch {
  branch: "favorable" | "base" | "adverse";
  triggers: string[];
  signals: string[];
  consequence: string;
  mitigation: string;
}

export interface InterpretationReportV1 {
  schemaVersion: "inner-lens.interpretation-report.v1";
  calculationSchemaVersion: string;
  system: InsightSystem | "cross-method";
  schoolProfileIds: CanonicalId[];
  inputConfidence: InputConfidence;
  readingContract: ReadingContract;
  structuralDiagnosis: InterpretationBlock[];
  domainAnalysis: InterpretationBlock[];
  timeline: TimelineEntry[];
  scenarios: ScenarioBranch[];
  limitations: string[];
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

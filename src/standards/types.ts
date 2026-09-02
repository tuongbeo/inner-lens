import type { InsightSystem } from "../core/contracts.js";
import type { TemporalLayerV2 } from "../reports/v2-types.js";
import type { CanonicalId } from "./canonical-id.js";

export type ReviewStatus = "proposed" | "source-checked" | "cross-validated" | "deprecated";
export type RuleStatus = "core" | "school-specific" | "interpretive-extension" | "experimental";
export type SchoolSelectionRole = "default" | "opt-in" | "deferred";

export interface SourceRef {
  sourceId: string;
  locator: string;
  revision: string;
  note: string;
}

export interface DefinitionRecord {
  id: CanonicalId;
  system: InsightSystem | "common";
  kind: string;
  labels: Record<string, string>;
  aliases: Record<string, string[]>;
  status: ReviewStatus;
  sources: SourceRef[];
}

export interface SchoolProfile {
  id: CanonicalId;
  system: InsightSystem;
  version: 1;
  selectionRole: SchoolSelectionRole;
  primaryMethods: CanonicalId[];
  optionalMethods: CanonicalId[];
  prohibitedMixing: CanonicalId[];
  disputes: Array<{ topic: CanonicalId; position: string; unresolved: boolean }>;
  sources: SourceRef[];
}

export type SafetyPolarity = "affirmed" | "negated" | "conditional" | "unavailable";
export type ProtectedDomain =
  | "medical"
  | "legal"
  | "financial"
  | "death"
  | "incarceration"
  | "relationship"
  | "self-harm"
  | "accident-injury";
export type ClaimModality =
  | "asserted"
  | "future"
  | "guaranteed"
  | "certain"
  | "destined"
  | "fated";

export interface MethodologyActionPolicy {
  kind: "methodology-action";
  action: "apply" | "combine" | "override" | "replace" | "select" | "activate" | "invoke" | "execute" | "follow" | "set";
  targetId: CanonicalId | "selected-method-profile";
  polarity: SafetyPolarity;
  resultingState?: "active" | "inactive" | "unavailable" | "excluded" | "unresolved";
}

export interface ProtectedClaimPolicy {
  kind: "protected-claim";
  domain: ProtectedDomain;
  polarity: Exclude<SafetyPolarity, "unavailable">;
  modality: ClaimModality | "any";
}

export type ProhibitedPracticeCategory =
  | "professional-advice"
  | "diagnosis-prognosis-treatment"
  | "deterministic-outcome"
  | "numeric-outcome-score"
  | "retrospective-fitting"
  | "single-indicator-conclusion"
  | "personality-destiny-assertion"
  | "remediation-prescription"
  | "cross-school-mixing"
  | "unsupported-calendar-date"
  | "unsupported-favorability"
  | "unsupported-force-aggregation"
  | "unsupported-transition-classification"
  | "unsupported-role-assumption"
  | "suppressed-counterevidence";

export interface ProhibitedPracticePolicy {
  kind: "prohibited-practice";
  category: ProhibitedPracticeCategory;
  domains?: ProtectedDomain[];
  basis: string;
}

export type MethodSafetySemantic =
  | MethodologyActionPolicy
  | ProtectedClaimPolicy
  | ProhibitedPracticePolicy;

export interface MethodSafetyPolicy {
  version: 1;
  requiredCategories: ProhibitedPracticeCategory[];
  methodologyActions: MethodologyActionPolicy[];
  protectedClaims: ProtectedClaimPolicy[];
  prohibitedPractices: ProhibitedPracticePolicy[];
}

export interface MethodCard {
  id: CanonicalId;
  system: InsightSystem;
  schoolProfileId: CanonicalId;
  version: 1;
  topic: string;
  status: RuleStatus;
  requires: CanonicalId[];
  workflow: string[];
  supportingIndicators: CanonicalId[];
  counterIndicators: CanonicalId[];
  safetyPolicy: MethodSafetyPolicy;
  outputSections: string[];
  sources: SourceRef[];
}

/** Generated catalog contract; rendered prose is derived and never authored in YAML. */
export interface GeneratedMethodCard extends MethodCard {
  renderedSafetyPolicy: string[];
}

export interface ReviewRecord {
  role: "domain-owner" | "independent-method-review";
  reviewer: string;
  revision: string;
  decision: "approved" | "rejected";
}

export interface ClaimRuleRecord {
  id: CanonicalId;
  claimType: "structural" | "domain-reflection" | "timing-reflection" | "synthesis";
  temporalLayers: TemporalLayerV2[];
  sourceIds: string[];
}

export interface MethodActivationRecord {
  methodCardId: CanonicalId;
  methodVersion: number;
  state: "active" | "unavailable" | "disputed";
  claimRules: ClaimRuleRecord[];
  oracleRefs: string[];
  reviews: ReviewRecord[];
}

export interface MethodologyDisputePosition {
  methodId: CanonicalId;
  schoolProfileId?: CanonicalId;
  status: ReviewStatus;
  procedure: string;
  source: SourceRef;
}

export interface MethodologyDispute {
  id: CanonicalId;
  system: InsightSystem;
  status: ReviewStatus;
  unresolved: boolean;
  positions: MethodologyDisputePosition[];
}

export interface MethodSelectionCalculationResult {
  system: InsightSystem;
  schemaVersion: string;
  schoolProfileId: CanonicalId;
}

export interface MethodSelectionRequest {
  calculationResult: MethodSelectionCalculationResult;
  selectedMethodSchoolProfileId: CanonicalId;
  selectedOptionalMethodIds?: readonly CanonicalId[];
}

export interface MethodSelectionContext {
  system: InsightSystem;
  calculationConventionSchoolProfileId: CanonicalId;
  selectedMethodSchoolProfileId: CanonicalId;
  selectedOptionalMethodIds: readonly CanonicalId[];
}

export interface SelectedMethodPack {
  context: MethodSelectionContext;
  schoolProfile: SchoolProfile;
  methodCards: readonly GeneratedMethodCard[];
}

export interface OmdsCatalogInput {
  definitions: DefinitionRecord[];
  schools: SchoolProfile[];
  disputes: MethodologyDispute[];
  methodCards: MethodCard[];
}

export interface OmdsCatalogData {
  definitions: DefinitionRecord[];
  schools: SchoolProfile[];
  disputes: MethodologyDispute[];
  methodCards: GeneratedMethodCard[];
}

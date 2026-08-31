import type { InsightSystem } from "../core/contracts.js";
import type { CanonicalId } from "./canonical-id.js";

export type ReviewStatus = "proposed" | "source-checked" | "cross-validated" | "deprecated";
export type RuleStatus = "core" | "school-specific" | "interpretive-extension" | "experimental";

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
  primaryMethods: CanonicalId[];
  optionalMethods: CanonicalId[];
  prohibitedMixing: CanonicalId[];
  disputes: Array<{ topic: CanonicalId; position: string; unresolved: boolean }>;
  sources: SourceRef[];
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
  prohibitedInferences: string[];
  outputSections: string[];
  sources: SourceRef[];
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
  methodCards: readonly MethodCard[];
}

export interface OmdsCatalogData {
  definitions: DefinitionRecord[];
  schools: SchoolProfile[];
  disputes: MethodologyDispute[];
  methodCards: MethodCard[];
}

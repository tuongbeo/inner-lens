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
  /**
   * Task 6 finding M-5. Declared, per card, whether a rendered material block citing this card
   * must carry counter evidence (or an explicitly bounded countercheck limitation) --
   * `METHOD_COUNTERCHECK_MISSING` in `src/interpretation/runtime/validate-runtime-report.ts`.
   *
   * Runtime enforcement previously *inferred* this with `/counter/i` over `obligationIds`, which
   * are copied verbatim from the human-authored `outputSections`. Four active Liuyao cards name
   * their counter-evidence section with a different word (`void-cross-check`,
   * `palace-level-cross-check`, `unresolved-conflicts`, `competing-effects`,
   * `evidence-boundary`, `alternatives-and-missing-inputs`), so the regex silently missed them --
   * including `liuyao.method.timing.v1`, the release's only timing-reflection card. Making it an
   * explicit boolean removes the naming coincidence: a card that needs a countercheck says so.
   */
  requiresCountercheck: boolean;
  /**
   * Career attribution plan, decision D3. When `true`, this card's claim rule may be backed by
   * `classical-text` sources (pinned classical texts cited by name) instead of an owner-attested
   * method authority, because its runtime content comes only from the concordance-gated
   * attribution catalog. Absent or `false` on every other card, which keeps the method-authority
   * requirement unchanged (`assertMethodActivation`, `assertClaimRuleReviews`).
   */
  attributionCatalog?: boolean;
  /**
   * Decisions D8/D12: when the mandatory AI-review limitation is added for this flagged card.
   * `"always"` (the default, used by the career cards) adds it whenever the card is active;
   * `"when-matched"` adds it only when an attribution is actually matched. Only meaningful with
   * `attributionCatalog: true`; the runtime manifest carries the key only for `"when-matched"`.
   */
  attributionLimitation?: "always" | "when-matched";
  sources: SourceRef[];
}

/** Generated catalog contract; rendered prose is derived and never authored in YAML. */
export interface GeneratedMethodCard extends MethodCard {
  renderedSafetyPolicy: string[];
}

export interface ReviewRecord {
  role: "normalization-safety-review";
  reviewer: string;
  revision: string;
  decision: "approved" | "rejected";
  /** sha256 hex of `{ attributionText, attributionDetail }`; required on the approving review of a record with a detail layer. */
  reviewedTextDigest?: string;
}

export interface ClaimRuleRecord {
  id: CanonicalId;
  claimType: "structural" | "domain-reflection" | "timing-reflection" | "synthesis";
  temporalLayers: TemporalLayerV2[];
  sourceIds: string[];
}

/**
 * Task 6 finding M-4. An explicit, recorded waiver permitting one method card to activate even
 * though its school profile is a declared position in a still-unresolved methodology dispute.
 * `assertMethodActivation` refuses to activate a card party to an unresolved dispute unless a
 * waiver naming that exact dispute is recorded here — so "three mutually-contradicting schools
 * are simultaneously active" becomes a decision someone had to write down, with its compensating
 * controls named, rather than a gate that silently could not fire.
 */
export interface DisputeWaiverRecord {
  disputeId: CanonicalId;
  reviewer: string;
  revision: string;
  compensatingControls: string[];
  rationale: string;
}

export interface MethodActivationRecord {
  methodCardId: CanonicalId;
  methodVersion: number;
  state: "active" | "unavailable" | "disputed";
  claimRules: ClaimRuleRecord[];
  oracleRefs: string[];
  reviews: ReviewRecord[];
  disputeWaivers: DisputeWaiverRecord[];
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

/** Extra chart condition a Ten God subject needs besides the exposure itself; every listed condition must hold. */
export type AttributionRequirement =
  | { kind: "yang-blade" }
  /** Any of these Ten Gods is present, as a stem Ten God (`stem`) or a stem or hidden-stem Ten God (`any`) of any pillar. */
  | { kind: "ten-god-present"; tenGodIds: CanonicalId[]; visibility: "stem" | "any" }
  /** None of these Ten Gods is present, with the same `visibility` meaning; absence cites no evidence. */
  | { kind: "ten-god-absent"; tenGodIds: CanonicalId[]; visibility: "stem" | "any" }
  /** Project-defined criterion (not a classical quote): the Day Master is strong with at least `minSupporters` supporters. */
  | { kind: "day-master-strong"; criterionId: "bazi.criterion.day-master-strong.v1"; minSupporters: number }
  | GenderAttributionRequirement;

/** The Ten God(s) of an exposure: exactly one of `tenGodId` or `tenGodIds` (two or more, any of which matches). */
export type AttributionTenGodSelector =
  | { tenGodId: CanonicalId; tenGodIds?: never }
  | { tenGodIds: CanonicalId[]; tenGodId?: never };

/** The chart's subject gender (read from the calculator's `display.input.gender`) must equal `gender`; cites no evidence. */
export type GenderAttributionRequirement = { kind: "subject-gender"; gender: "M" | "F" };

/** Extra chart condition a Ziwei palace subject needs; every listed condition must hold. */
export type ZiweiAttributionRequirement =
  /** The star `starId` (one of the subject's `starIds`) sits in the subject's palace at one of `brightnessIds`. */
  | { kind: "star-brightness"; starId: CanonicalId; brightnessIds: CanonicalId[] }
  | GenderAttributionRequirement;

export type AttributionSubject =
  | ({ kind: "ten-god-exposed"; pillar?: "year" | "month" | "day" | "hour"; visibility: "stem" | "hidden" | "any"; requires?: AttributionRequirement[] } & AttributionTenGodSelector)
  | { kind: "ziwei-palace-stars"; palaceId: CanonicalId; starIds: CanonicalId[]; requires?: ZiweiAttributionRequirement[] }
  | { kind: "ziwei-annual-transformation"; transformationId: CanonicalId; palaceId: CanonicalId };

export interface AttributionSourceRef {
  sourceId: string;
  locator: string;
  quote: string;
}

/**
 * How the sources of an attribution record relate: `agree` (two verified lineages say the same),
 * `partial` / `conflict` (two or more distinct sources differ at one point), `single-source`
 * (exactly one source states it, so nothing confirms or contradicts it).
 */
export type AttributionConcordance = "agree" | "partial" | "conflict" | "single-source";

/** Second reader-facing layer: what was searched, what the machine matched, other textual variants, and limits. */
export interface AttributionDetail {
  searchScope: string;
  machineCondition: string;
  variants: AttributionSourceRef[];
  limits: [string, ...string[]];
}

export type AttributionTopic = "career" | "relationship";

/** A classical-text attribution sentence for one topic-relevant (career or relationship) chart feature, with verbatim pinned quotes. */
export interface AttributionRecord {
  id: CanonicalId;
  topic: AttributionTopic;
  schoolProfileId: CanonicalId;
  methodCardId: CanonicalId;
  claimRuleId: CanonicalId;
  subject: AttributionSubject;
  attributionText: string;
  attributionDetail?: AttributionDetail;
  sources: AttributionSourceRef[];
  concordance: AttributionConcordance;
  counterChecks: string[];
  reviews: ReviewRecord[];
}

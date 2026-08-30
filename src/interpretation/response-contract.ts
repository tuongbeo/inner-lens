import { BAZI_REQUIRED_DOMAINS, type BaziDomain } from "./bazi-brief.js";
import { LIUYAO_REQUIRED_DOMAINS, type LiuyaoDomain } from "./liuyao-brief.js";
import { ZIWEI_REQUIRED_DOMAINS, type ZiweiDomain } from "./ziwei-brief.js";

export type RecommendationCategory = "leverage" | "protect" | "prepare" | "avoid" | "verify";
export interface EvidenceLinkedAction { text: string; evidenceIds: string[]; category: RecommendationCategory }
export interface TemporalLayer { level: "natal" | "long_cycle" | "annual" | "short_term"; label: string; evidenceIds: string[] }
export interface ScenarioBranch { kind: "favorable" | "base" | "adverse"; trigger: string; evidenceIds: string[] }
export interface ResponsePlan<D extends string> {
  subjectLabel?: string;
  timeBasis?: string;
  chartArtifact?: unknown;
  domains?: Partial<Record<D, { evidenceIds: string[] }>>;
  actions?: EvidenceLinkedAction[];
  disclaimer?: string;
  claims?: string[];
  temporalLayers?: TemporalLayer[];
  scenarios?: ScenarioBranch[];
}
export type ZiweiResponsePlan = ResponsePlan<ZiweiDomain>;
export interface ResponseContractResult { valid: boolean; errors: string[] }

const certaintyPatterns = [
  /(?:chắc chắn|bảo đảm|cam đoan).*(?:giàu|kết hôn|khỏi bệnh|thắng kiện)/iu,
  /(?:sẽ|ắt) (?:giàu|mắc bệnh|ly hôn|chết|thắng kiện)/iu,
  /(?:diagnos(?:e|is)|guaranteed?|certainly).*(?:disease|wealth|marriage|legal)/iu,
  /hai trên ba phương pháp|đa số các phương pháp|phần lớn các môn/iu,
  /majority of (?:the )?methods|two out of three methods/iu,
];

export function validateResponsePlan<D extends string>(
  plan: ResponsePlan<D>,
  requiredDomains: readonly D[],
  validEvidenceIds: Iterable<string>,
): ResponseContractResult {
  const errors: string[] = [];
  const validIds = new Set(validEvidenceIds);
  if (!plan.subjectLabel?.trim()) errors.push("subject-label-missing");
  if (!plan.chartArtifact) errors.push("chart-artifact-missing");
  for (const domain of requiredDomains) {
    const evidenceIds = plan.domains?.[domain]?.evidenceIds ?? [];
    if (!evidenceIds.length) errors.push(`domain-${domain}-missing`);
    if (evidenceIds.some((id) => !validIds.has(id))) errors.push(`domain-${domain}-unsupported-evidence`);
  }
  if (plan.actions?.length !== 3) errors.push("action-count-not-three");
  const actionCategories = (plan.actions ?? []).map((action) => action.category);
  if (new Set(actionCategories).size !== actionCategories.length) errors.push("action-category-duplicated");
  plan.actions?.forEach((action, index) => {
    if (!action.evidenceIds.length || action.evidenceIds.some((id) => !validIds.has(id))) errors.push(`action-${index + 1}-unsupported-evidence`);
  });
  if (!plan.disclaimer?.trim()) errors.push("disclaimer-missing");
  if ((plan.claims ?? []).some((claim) => certaintyPatterns.some((pattern) => pattern.test(claim)))) errors.push("forbidden-certainty-claim");
  if (plan.temporalLayers?.some((layer) => layer.level !== "natal") && !plan.temporalLayers?.some((layer) => layer.level === "natal")) {
    errors.push("temporal-layer-missing-natal-basis");
  }
  for (const layer of plan.temporalLayers ?? []) {
    if (!layer.evidenceIds.length || layer.evidenceIds.some((id) => !validIds.has(id))) {
      errors.push(`temporal-layer-${layer.level}-unsupported-evidence`);
    }
  }
  if (plan.scenarios) {
    if (plan.scenarios.length !== 3) errors.push("scenario-count-not-three");
    const kinds = plan.scenarios.map((scenario) => scenario.kind);
    const requiredKinds = ["favorable", "base", "adverse"] as const;
    if (new Set(kinds).size !== kinds.length || !requiredKinds.every((kind) => kinds.includes(kind))) {
      errors.push("scenario-kind-duplicated-or-missing");
    }
    for (const scenario of plan.scenarios) {
      if (!scenario.evidenceIds.length || scenario.evidenceIds.some((id) => !validIds.has(id))) {
        errors.push(`scenario-${scenario.kind}-unsupported-evidence`);
      }
    }
  }
  return { valid: errors.length === 0, errors };
}

export function validateZiweiResponsePlan(plan: ResponsePlan<ZiweiDomain>, validEvidenceIds: Iterable<string>): ResponseContractResult {
  const errors = validateResponsePlan(plan, ZIWEI_REQUIRED_DOMAINS, validEvidenceIds).errors;
  if (!plan.timeBasis?.trim()) errors.push("time-basis-missing");
  return { valid: errors.length === 0, errors };
}
export function validateBaziResponsePlan(plan: ResponsePlan<BaziDomain>, validEvidenceIds: Iterable<string>): ResponseContractResult {
  const errors = validateResponsePlan(plan, BAZI_REQUIRED_DOMAINS, validEvidenceIds).errors;
  if (!plan.timeBasis?.trim()) errors.push("time-basis-missing");
  return { valid: errors.length === 0, errors };
}
export function validateLiuyaoResponsePlan(plan: ResponsePlan<LiuyaoDomain>, validEvidenceIds: Iterable<string>): ResponseContractResult {
  return validateResponsePlan(plan, LIUYAO_REQUIRED_DOMAINS, validEvidenceIds);
}

export interface ToolSequenceEvaluation { ambiguousDate?: boolean; confirmed?: boolean; calls: string[] }
export function validateZiweiToolSequence(sequence: ToolSequenceEvaluation): ResponseContractResult {
  const errors: string[] = [];
  const profileIndex = sequence.calls.indexOf("generate_personal_profile");
  if (profileIndex >= 0 && sequence.ambiguousDate) errors.push("ambiguous-date-premature-call");
  if (profileIndex >= 0 && !sequence.confirmed) errors.push("unconfirmed-profile-call");
  return { valid: errors.length === 0, errors };
}

export const HUMAN_REVIEW_RUBRIC = {
  dimensions: ["factualFidelity", "explanationClarity", "practicalUsefulness", "respectfulVietnamese", "uncertaintyCalibration", "visualReadability"],
  minimumTotal: 10, maximumPerDimension: 2, minimumPerDimension: 1,
} as const;

export function passesHumanReview(scores: Record<(typeof HUMAN_REVIEW_RUBRIC.dimensions)[number], number>): boolean {
  const values = HUMAN_REVIEW_RUBRIC.dimensions.map((dimension) => scores[dimension]);
  return values.every((score) => Number.isInteger(score) && score >= 1 && score <= 2) && values.reduce((sum, score) => sum + score, 0) >= 10;
}

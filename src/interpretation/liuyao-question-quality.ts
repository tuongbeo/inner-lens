/** IL-TIF §7.3/§10.1's Question Contract dimensions. All optional at the schema level; this function only reports which are missing, non-blocking. */
export interface LiuyaoQuestionClassification {
  domain?: string;
  object?: string;
  desiredOutcome?: string;
  counterparty?: string;
  timeHorizon?: string;
  decisionAlternatives?: string[];
}

export function evaluateLiuyaoQuestionQuality(classification?: LiuyaoQuestionClassification): string[] {
  if (!classification) return ["classification-not-supplied"];
  const warnings: string[] = [];
  if (!classification.domain?.trim()) warnings.push("domain-missing");
  if (!classification.object?.trim()) warnings.push("object-missing");
  if (!classification.desiredOutcome?.trim()) warnings.push("desired-outcome-missing");
  if (!classification.timeHorizon?.trim()) warnings.push("time-horizon-missing");
  return warnings;
}

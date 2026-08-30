export interface OverviewEvidence {
  id: string;
  kind: string;
  anchor: string;
  value: string;
}

export interface OverviewSection<D extends string> {
  domain: D;
  evidence: OverviewEvidence[];
  mechanism: "interpretation-rule-not-yet-sourced";
  allowedMeaning: {
    prompt: string;
    conditional: true;
    prohibitedCertaintyCategories: readonly string[];
  };
  /** Optional system-specific caveat text, e.g. Liuyao's keyword-heuristic disclosure. */
  note?: string;
}

export interface Overview<D extends string> {
  kind: string;
  subjectLabel: string;
  requiredDomains: readonly D[];
  requiredActionCount: 3;
  contextScope: "current-conversation-only";
  disclaimer: string;
  sections: OverviewSection<D>[];
}

export const PROHIBITED_CERTAINTY_CATEGORIES = [
  "guaranteed-outcome", "medical-diagnosis", "legal-advice",
  "financial-prescription", "safety-critical-direction",
] as const;

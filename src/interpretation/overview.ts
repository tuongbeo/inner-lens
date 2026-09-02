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

/**
 * `sections` may be a superset of `requiredDomains`: a system can define extra optional
 * domains beyond its required set (e.g. Ziwei's `social`/`mobility`), while Bazi and Liuyao
 * are 1:1 between `sections` and `requiredDomains`. Within a section, `evidence` may
 * legitimately be an empty array when the chart has no matching data for that domain —
 * this is expected, not a bug.
 */
export interface Overview<D extends string> {
  kind: string;
  subjectLabel: string;
  requiredDomains: readonly D[];
  requiredActionCount: 3;
  contextScope: "current-conversation-only";
  disclaimer: string;
  /** States which calculation convention/library/school is actually in effect for this reading (IL-TIF Layer 0 Reading Contract). Not a selectable registry — one static declaration per system. */
  schoolDeclaration: string;
  sections: OverviewSection<D>[];
}

export const PROHIBITED_CERTAINTY_CATEGORIES = [
  "guaranteed-outcome", "medical-diagnosis", "legal-advice",
  "financial-prescription", "safety-critical-direction",
] as const;

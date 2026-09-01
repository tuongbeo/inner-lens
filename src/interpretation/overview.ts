export interface OverviewEvidence {
  id: string;
  kind: string;
  anchor: string;
  value: string;
}

export interface OverviewSection<D extends string> {
  domain: D;
  evidence: OverviewEvidence[];
  mechanism: "reviewed-method-card" | "unavailable-no-reviewed-canonical-mapping";
  mappingStatus: "available" | "unavailable";
  methodCardIds: string[];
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
  /** Canonical, non-selectable school-profile ID used for this calculation. */
  schoolDeclaration: string;
  sections: OverviewSection<D>[];
}

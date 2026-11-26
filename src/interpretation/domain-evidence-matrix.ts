import type { BaziDomain } from "./bazi-brief.js";
import type { LiuyaoDomain } from "./liuyao-brief.js";
import type { ZiweiDomain } from "./ziwei-brief.js";

/** Legal `OverviewEvidence.kind` values per Bazi domain, from what bazi-brief.ts actually emits. */
export const BAZI_DOMAIN_EVIDENCE_MATRIX: Record<BaziDomain, readonly string[]> = {
  character: ["day-master", "ten-god"],
  career: ["ten-god"],
  wealth: ["ten-god"],
  relationship: ["pillar", "ten-god"],
  wellbeing: ["five-element-count"],
  family: ["pillar", "ten-god"],
};

/** ziwei-brief.ts's evidenceFor() emits the same kind set for every domain uniformly. */
const ZIWEI_EVIDENCE_KINDS: readonly string[] = ["palace", "star", "mutagen", "body-palace"];
export const ZIWEI_DOMAIN_EVIDENCE_MATRIX: Record<ZiweiDomain, readonly string[]> = {
  life: ZIWEI_EVIDENCE_KINDS, career: ZIWEI_EVIDENCE_KINDS, wealth: ZIWEI_EVIDENCE_KINDS,
  relationship: ZIWEI_EVIDENCE_KINDS, health: ZIWEI_EVIDENCE_KINDS,
  social: ZIWEI_EVIDENCE_KINDS, mobility: ZIWEI_EVIDENCE_KINDS,
  siblings: ZIWEI_EVIDENCE_KINDS, children: ZIWEI_EVIDENCE_KINDS,
  parents: ZIWEI_EVIDENCE_KINDS, property: ZIWEI_EVIDENCE_KINDS,
};

export const LIUYAO_DOMAIN_EVIDENCE_MATRIX: Record<LiuyaoDomain, readonly string[]> = {
  "world-response": ["line"],
  "changing-lines": ["line"],
  "hexagram-transformation": ["hexagram"],
  "application-line": ["line"],
};

/** Returns "domain:kind" for every evidence item whose kind is not declared legal for its section's domain. */
export function assertEvidenceKindsAreValid<D extends string>(
  matrix: Record<D, readonly string[]>,
  sections: ReadonlyArray<{ domain: D; evidence: ReadonlyArray<{ kind: string }> }>,
): string[] {
  const violations: string[] = [];
  for (const section of sections) {
    const allowedKinds = matrix[section.domain];
    for (const item of section.evidence) {
      if (!allowedKinds.includes(item.kind)) violations.push(`${section.domain}:${item.kind}`);
    }
  }
  return violations;
}

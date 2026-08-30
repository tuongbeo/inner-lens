import { DOMAIN_TAXONOMY, type CommonDomain, type MethodId } from "./domain-taxonomy.js";

export interface CrossMethodOverlapInput {
  method: MethodId;
  overview: { sections: Array<{ domain: string; evidence: Array<{ id: string }> }> };
}

export interface CrossMethodOverlapEntry {
  commonDomain: CommonDomain;
  contributingMethods: MethodId[];
  evidenceRefs: Array<{ method: MethodId; evidenceIds: string[] }>;
}

/** Structural overlap only: which common domains have evidence from more than one method. Never classifies convergent/complementary/conflicting — that needs an interpreted direction only ChatGPT can supply. */
export function computeCrossMethodOverlap(inputs: CrossMethodOverlapInput[]): CrossMethodOverlapEntry[] {
  const entries: CrossMethodOverlapEntry[] = [];
  for (const taxonomyEntry of DOMAIN_TAXONOMY) {
    const evidenceIdsByMethod = new Map<MethodId, string[]>();
    for (const input of inputs) {
      const allowedDomains = taxonomyEntry.methodDomains[input.method];
      if (!allowedDomains) continue;
      const evidenceIds = input.overview.sections
        .filter((section) => allowedDomains.includes(section.domain))
        .flatMap((section) => section.evidence.map((item) => item.id));
      if (evidenceIds.length === 0) continue;
      const existing = evidenceIdsByMethod.get(input.method) ?? [];
      evidenceIdsByMethod.set(input.method, [...existing, ...evidenceIds]);
    }
    if (evidenceIdsByMethod.size >= 2) {
      const evidenceRefs = [...evidenceIdsByMethod.entries()].map(([method, evidenceIds]) => ({ method, evidenceIds }));
      entries.push({ commonDomain: taxonomyEntry.commonDomain, contributingMethods: [...evidenceIdsByMethod.keys()], evidenceRefs });
    }
  }
  return entries;
}

export interface CrossMethodClaim {
  commonDomain: CommonDomain;
  resultType: "convergent" | "complementary" | "conflicting";
  sources: Array<{ method: MethodId; evidenceIds: string[] }>;
}

export interface CrossMethodValidationResult { valid: boolean; errors: string[] }

/** Offline check (used in tests, mirroring response-contract.ts): every domain the tool flagged as overlapping must receive an explicit classification, and no claim may cite an evidence id the overlap tool never reported. */
export function validateCrossMethodClaims(overlap: CrossMethodOverlapEntry[], claims: CrossMethodClaim[]): CrossMethodValidationResult {
  const errors: string[] = [];
  for (const entry of overlap) {
    const claim = claims.find((candidate) => candidate.commonDomain === entry.commonDomain);
    if (!claim) {
      errors.push(`cross-method-domain-not-classified:${entry.commonDomain}`);
      continue;
    }
    for (const source of claim.sources) {
      const overlapRef = entry.evidenceRefs.find((ref) => ref.method === source.method);
      const allowedIds = new Set(overlapRef?.evidenceIds ?? []);
      if (source.evidenceIds.some((id) => !allowedIds.has(id))) {
        errors.push(`cross-method-claim-unsupported-evidence:${entry.commonDomain}:${source.method}`);
      }
    }
  }
  return { valid: errors.length === 0, errors };
}

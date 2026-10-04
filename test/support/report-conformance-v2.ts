import { buildEvidenceIndex } from "../../src/interpretation/runtime/evidence-index.js";
import { canonicalOccurrenceGroup } from "../../src/interpretation/runtime/report-evidence.js";
import { omdsCatalogData } from "../../src/standards/generated/omds-catalog.js";
import { runtimeValidationManifest } from "../../src/standards/generated/runtime-validation-manifest.js";

type JsonRecord = Record<string, unknown>;

/**
 * A lighter, non-activation-gated structural/claim-rule-ownership conformance gate for
 * `inner-lens.interpretation-report.v2` structural-demonstration fixtures (the fixtures under
 * `conformance/reports/*-v2.json` / `*-full-capability.valid.json`, none of which go through the
 * real activation-gated `prepare_interpretation`/`validate_interpretation_report` MCP round trip
 * exercised separately by `test/e2e-liuyao-bazi-interpretation.test.ts`).
 *
 * Extracted from `test/plugin/report-conformance.test.ts`'s original per-system
 * `assertCanonicalConformanceV2` so every fixture-checking test (Bazi, Liuyao, Ziwei, and any
 * future system) shares one hardened implementation instead of drifting copies -- the exact gap a
 * Plan 4 Task 7 review found: a lighter, locally-duplicated Ziwei-only checker missed a real
 * `EVIDENCE_OCCURRENCE_DUPLICATE`-class bug (two evidence references citing two fields of the same
 * canonical occurrence) that this shared, real-fact-resolving implementation now catches for every
 * caller, including the exact occurrence-duplicate rule
 * `validate-runtime-report.ts#validateMethodObligations` enforces in the real, activation-gated
 * pipeline (same `canonicalOccurrenceGroup` grouping, same `methodCardId`+`temporalLayer` scope).
 */
export function resolveFactPath(root: unknown, path: string): unknown {
  let current = root;
  const segments = path.match(/(?:^[a-zA-Z][a-zA-Z0-9]*|\.[a-zA-Z][a-zA-Z0-9]*|\[(?:0|[1-9][0-9]*)\])/g);
  if (!segments || segments.join("").replace(/^\./, "") !== path) return undefined;
  for (const raw of segments) {
    const key = raw.startsWith("[") ? Number(raw.slice(1, -1)) : raw.replace(/^\./, "");
    if (typeof current !== "object" || current === null || !Object.hasOwn(current, key)) return undefined;
    current = (current as JsonRecord)[key];
  }
  return current;
}

export function materialBlocksV2(report: JsonRecord): JsonRecord[] {
  return ["structuralDiagnosis", "domainAnalysis"].flatMap((section) => report[section] as JsonRecord[]);
}

export function evidenceRefsV2(report: JsonRecord): JsonRecord[] {
  return ["structuralDiagnosis", "domainAnalysis"].flatMap((section) => (
    (report[section] as JsonRecord[]).flatMap((block) => [
      ...(block.supportingEvidence as JsonRecord[]),
      ...(block.counterEvidence as JsonRecord[]),
    ])
  ));
}

/**
 * Throws on the first conformance defect found (schema-shape mismatches are expected to have
 * already been rejected by `validateInterpretationReportV2` before this runs). Checks, in order:
 * known school profile IDs; per evidence reference -- known/owned method card (system + school),
 * known canonical IDs, real fact-path resolution against the actually-computed calculator output
 * for that system, the real evidence index's `provenanceRef` (the exact class of bug this check's
 * own history caught before), claim-rule ownership by the cited method card, and the claim rule's
 * declared `temporalLayers` covering the cited evidence's `temporalLayer`; and finally, across the
 * *entire* report (not just within one block -- mirroring the real validator's global scope), that
 * no two evidence references cite the same canonical occurrence (methodCardId + temporalLayer +
 * `canonicalOccurrenceGroup(factPath)`) as if they were two independent facts.
 */
export function assertCanonicalConformanceV2(report: JsonRecord, factsBySystem: Record<string, unknown>): void {
  const knownIds = new Set<string>([
    ...omdsCatalogData.definitions.map(({ id }) => id as string),
    ...omdsCatalogData.schools.map(({ id }) => id as string),
    ...omdsCatalogData.methodCards.map(({ id }) => id as string),
  ]);
  for (const schoolId of report.schoolProfileIds as string[]) {
    if (!omdsCatalogData.schools.some(({ id }) => id === schoolId)) throw new Error(`Unknown school ${schoolId}`);
  }

  // Real, production-computed evidence index (the same one prepare_interpretation binds
  // reports against) is the authority for provenanceRef, not a hand-rolled lookup -- this
  // is what caught a wrong provenanceRef slipping through an otherwise-passing fixture.
  const evidenceIndexBySystem = new Map<string, ReturnType<typeof buildEvidenceIndex>>();
  function evidenceIndexFor(system: string): ReturnType<typeof buildEvidenceIndex> {
    const cached = evidenceIndexBySystem.get(system);
    if (cached) return cached;
    const built = buildEvidenceIndex(system as "bazi" | "liuyao" | "ziwei", factsBySystem[system]);
    evidenceIndexBySystem.set(system, built);
    return built;
  }

  const occurrenceGroups = new Set<string>();

  for (const block of materialBlocksV2(report)) {
    const blockClaimRuleId = block.claimRuleId as string;
    for (const evidence of evidenceRefsV2({ structuralDiagnosis: [block], domainAnalysis: [] } as unknown as JsonRecord)) {
      const methodCardId = evidence.methodCardId as string;
      const card = omdsCatalogData.methodCards.find(({ id }) => id === methodCardId);
      if (!card) throw new Error(`Unknown method ${methodCardId}`);
      if (card.system !== report.system) throw new Error(`Method/system mismatch ${methodCardId}`);
      if (!(report.schoolProfileIds as string[]).includes(card.schoolProfileId)) {
        throw new Error(`Method/school mismatch ${methodCardId}`);
      }
      for (const id of evidence.canonicalIds as string[]) {
        if (!knownIds.has(id)) throw new Error(`Unknown canonical ID ${id}`);
      }
      const system = methodCardId.split(".")[0]!;
      const resolved = resolveFactPath(factsBySystem[system], evidence.factPath as string);
      if (resolved === undefined) throw new Error(`Unresolved fact path ${evidence.factPath}`);
      for (const id of evidence.canonicalIds as string[]) {
        const values = Array.isArray(resolved) ? resolved : [resolved];
        if (!values.includes(id)) throw new Error(`Fact path ${evidence.factPath} does not contain ${id}`);
      }

      const indexedEntry = evidenceIndexFor(system).find(({ factPath }) => factPath === evidence.factPath);
      if (!indexedEntry) {
        throw new Error(`Fact path ${evidence.factPath} does not resolve in the real evidence index`);
      }
      if (indexedEntry.provenanceRef !== evidence.provenanceRef) {
        throw new Error(
          `Evidence provenanceRef ${evidence.provenanceRef} for ${evidence.factPath} does not match the real `
            + `provenance record ${indexedEntry.provenanceRef}`,
        );
      }

      const claimRuleId = evidence.claimRuleId as string;
      const owner = runtimeValidationManifest.claimRuleOwner[claimRuleId as never];
      const claim = runtimeValidationManifest.claimRules[claimRuleId as never];
      if (owner === undefined || claim === undefined || owner !== methodCardId) {
        throw new Error(`Claim rule ${claimRuleId} is not owned by ${methodCardId}`);
      }
      if (blockClaimRuleId !== claimRuleId) {
        throw new Error(`Evidence claim rule ${claimRuleId} does not match block claim rule ${blockClaimRuleId}`);
      }
      if (!claim.temporalLayers.includes(evidence.temporalLayer as never)) {
        throw new Error(`Claim rule ${claimRuleId} does not cover temporal layer ${evidence.temporalLayer}`);
      }

      const occurrenceGroup = `${methodCardId}\u0000${String(evidence.temporalLayer)}\u0000${canonicalOccurrenceGroup(evidence.factPath as string)}`;
      if (occurrenceGroups.has(occurrenceGroup)) {
        throw new Error(
          `Evidence occurrence ${canonicalOccurrenceGroup(evidence.factPath as string)} for ${methodCardId} at `
            + `temporal layer ${String(evidence.temporalLayer)} is cited more than once (EVIDENCE_OCCURRENCE_DUPLICATE)`,
        );
      }
      occurrenceGroups.add(occurrenceGroup);
    }
  }
}

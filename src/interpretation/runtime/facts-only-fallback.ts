import type {
  FactsOnlyCanonicalFactGroupV1,
  FactsOnlyReportV1,
  InterpretationContextV1,
} from "./contracts.js";

const temporalLayerOrder = [
  "natal", "long-cycle", "annual", "monthly", "daily", "casting-moment",
] as const;

/**
 * Builds only from the freshly prepared authoritative context. Candidate report
 * content and display-enriched calculator fields are deliberately unavailable.
 */
export function buildFactsOnlyFallback(context: InterpretationContextV1): FactsOnlyReportV1 {
  const available = context.evidenceIndex.filter(({ availability }) => availability === "available");
  const canonicalFactGroups: FactsOnlyCanonicalFactGroupV1[] = temporalLayerOrder.flatMap((temporalLayer) => {
    const facts = available
      .filter((entry) => entry.temporalLayer === temporalLayer)
      .map(({ evidenceId, factPath, canonicalIds, provenanceRef }) => ({
        evidenceId,
        factPath,
        canonicalIds: [...canonicalIds],
        provenanceRef,
      }))
      .sort((left, right) => left.factPath.localeCompare(right.factPath)
        || left.evidenceId.localeCompare(right.evidenceId));
    return facts.length === 0 ? [] : [{ temporalLayer, facts }];
  });

  return {
    schemaVersion: "inner-lens.facts-only-report.v1",
    subjectLabel: context.readingContract.language === "vi" ? "Đương số" : "Subject",
    system: context.system,
    language: context.readingContract.language,
    calculationSchemaVersion: context.calculationSchemaVersion,
    calculationDigest: context.calculationDigest,
    schoolProfileId: context.schoolProfile.id,
    timeBasis: null,
    inputConfidence: context.reportScaffold.inputConfidence,
    canonicalFactGroups,
    validationLimitations: ["INTERPRETATION_REPORT_INVALID", "TIME_BASIS_NOT_CANONICAL"],
  };
}

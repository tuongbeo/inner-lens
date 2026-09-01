import type {
  FactsOnlyCanonicalFactGroupV1,
  InterpretationValidationResultV1,
} from "../interpretation/runtime/contracts.js";
import type {
  InterpretationReportV2,
  MaterialBlockV2,
  RecommendationV2,
  ScenarioBranchV2,
  TimelineEntryV2,
} from "../reports/v2-types.js";

type ReportLanguage = "vi" | "en";

export interface ValidatedReportViewModel {
  state: "validated";
  language: ReportLanguage;
  calculationDigest: string;
  header: Pick<InterpretationReportV2,
    "schemaVersion" | "calculationDigest" | "calculationSchemaVersion" | "system" | "schoolProfileIds" | "inputConfidence" | "readingContract">;
  structuralDiagnosis: MaterialBlockV2[];
  domainAnalysis: MaterialBlockV2[];
  timeline: TimelineEntryV2[];
  scenarios: ScenarioBranchV2[];
  recommendations: RecommendationV2[];
  limitations: string[];
}

export interface FactsOnlyReportViewModel {
  state: "facts-only";
  language: ReportLanguage;
  calculationDigest: string;
  header: {
    subjectLabel: string;
    system: "liuyao" | "bazi" | "ziwei";
    calculationSchemaVersion: string;
    schoolProfileId: string;
    timeBasis: "civil" | "local-mean-solar" | "apparent-solar" | null;
    inputConfidence: "A" | "B" | "C" | "D";
  };
  canonicalFactGroups: FactsOnlyCanonicalFactGroupV1[];
  validationLimitations: string[];
}

export type ReportViewModel =
  | ValidatedReportViewModel
  | FactsOnlyReportViewModel
  | { state: "repair" };

function hasOwn(value: object, key: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(value, key);
}

/**
 * Structurally copies only the payload selected by the strong validator-result
 * union. It never receives or inspects the rejected candidate report.
 */
export function createReportViewModel(result: InterpretationValidationResultV1): ReportViewModel {
  if (!result || typeof result !== "object") throw new Error("Invalid validation result.");
  const hasValidatedReport = hasOwn(result, "validatedReport");
  const hasFallback = hasOwn(result, "fallback");
  if (hasValidatedReport && hasFallback) throw new Error("Ambiguous validation result.");

  if (result.nextAction === "repair-once") {
    if (result.valid || result.attempt !== 1 || hasValidatedReport || hasFallback) {
      throw new Error("Invalid repair result.");
    }
    return { state: "repair" };
  }

  if (result.nextAction === "render-validated") {
    if (!result.valid || !hasValidatedReport || hasFallback) throw new Error("Invalid validated result.");
    const report = result.validatedReport;
    if (report.calculationDigest !== result.calculationDigest) throw new Error("Invalid validated digest binding.");
    const language = report.readingContract.language;
    return {
      state: "validated",
      language,
      calculationDigest: result.calculationDigest,
      header: structuredClone({
        schemaVersion: report.schemaVersion,
        calculationDigest: report.calculationDigest,
        calculationSchemaVersion: report.calculationSchemaVersion,
        system: report.system,
        schoolProfileIds: report.schoolProfileIds,
        inputConfidence: report.inputConfidence,
        readingContract: report.readingContract,
      }),
      structuralDiagnosis: structuredClone(report.structuralDiagnosis),
      domainAnalysis: structuredClone(report.domainAnalysis),
      timeline: structuredClone(report.timeline),
      scenarios: structuredClone(report.scenarios),
      recommendations: structuredClone(report.recommendations),
      limitations: [...report.limitations],
    };
  }

  if (result.nextAction === "render-facts-only") {
    if (result.valid || result.attempt !== 2 || hasValidatedReport || !hasFallback) {
      throw new Error("Invalid facts-only result.");
    }
    const fallback = result.fallback;
    return {
      state: "facts-only",
      language: fallback.language,
      calculationDigest: result.calculationDigest,
      header: {
        subjectLabel: fallback.subjectLabel,
        system: fallback.system,
        calculationSchemaVersion: fallback.calculationSchemaVersion,
        schoolProfileId: fallback.schoolProfileId,
        timeBasis: fallback.timeBasis,
        inputConfidence: fallback.inputConfidence,
      },
      canonicalFactGroups: structuredClone(fallback.canonicalFactGroups),
      validationLimitations: [...fallback.validationLimitations],
    };
  }

  throw new Error("Unsupported validation result.");
}

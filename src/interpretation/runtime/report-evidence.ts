import type {
  EvidenceRefV2,
  InterpretationReportV2,
  MaterialBlockV2,
} from "../../reports/v2-types.js";

export type EvidenceRole = "supporting" | "counter";

export interface ReportMaterialBlock {
  block: MaterialBlockV2;
  path: string;
}

export interface ReportEvidenceReference {
  block: ReportMaterialBlock;
  evidence: EvidenceRefV2;
  path: string;
  role: EvidenceRole;
}

/** Enumerates report evidence without interpreting its text or fact meanings. */
export function reportMaterialBlocks(report: InterpretationReportV2): ReportMaterialBlock[] {
  const sectionBlocks = (section: "structuralDiagnosis" | "domainAnalysis") => (
    report[section].map((block, index) => ({
      block,
      path: `/report/${section}/${index}`,
    }))
  );
  return [...sectionBlocks("structuralDiagnosis"), ...sectionBlocks("domainAnalysis")];
}

/** Enumerates the exact candidate evidence occurrence locations for runtime binding. */
export function reportEvidenceReferences(report: InterpretationReportV2): ReportEvidenceReference[] {
  return reportMaterialBlocks(report).flatMap((block) => [
    ...block.block.supportingEvidence.map((evidence, index) => ({
      block,
      evidence,
      path: `${block.path}/supportingEvidence/${index}`,
      role: "supporting" as const,
    })),
    ...block.block.counterEvidence.map((evidence, index) => ({
      block,
      evidence,
      path: `${block.path}/counterEvidence/${index}`,
      role: "counter" as const,
    })),
  ]);
}

export function isForbiddenEvidencePath(path: string): boolean {
  return path === "display" || path.startsWith("display.") || path.startsWith("display[");
}

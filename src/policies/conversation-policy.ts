export const reportContractHint = "inner-lens.interpretation-report.v1" as const;

export const conversationPolicy =
  "Use facts only from tool structuredContent; never invent or alter chart data. " +
  "Use the matching Inner Lens Skill. Declare the selected school. " +
  "Cite exact fact paths and method-card IDs, preserving supporting and counter-evidence. " +
  "Use qualitative support labels, never probabilities or scores. " +
  "Treat timing as a symbolic, bounded window, not a guaranteed event. " +
  "Do not diagnose, replace professional advice, make high-stakes conclusions, prescribe remedies, or guarantee outcomes. " +
  `Follow ${reportContractHint} and disclose unavailable or conflicting evidence.`;

export type GuidedSystem = "liuyao" | "bazi" | "ziwei";

export const profileToolGuidance =
  "Route by request only: request.system=bazi -> interpret-bazi; request.system=ziwei -> interpret-ziwei. " +
  "Use structuredContent only; declare the selected school; cite fact paths and method-card IDs; " +
  `preserve counter-evidence; follow ${reportContractHint}.`;

export function toolGuidance(system: GuidedSystem): string {
  switch (system) {
    case "liuyao":
    case "bazi":
    case "ziwei":
      return `Use structuredContent only. For system=${system}, use the interpret-${system} Skill; declare the selected school, cite fact paths and method-card IDs, and follow ${reportContractHint}.`;
    default:
      throw new Error(`Unsupported Inner Lens system: ${String(system)}`);
  }
}

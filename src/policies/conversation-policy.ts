import { z } from "zod";

import { insightSystems, type InsightSystem } from "../core/contracts.js";

export const reportContractHint = "inner-lens.interpretation-report.v2" as const;

export const conversationPolicy =
  "Use facts only from tool structuredContent; never invent or alter chart data. " +
  "Do not interpret directly from overview, which is display-only and cannot satisfy report evidence references. " +
  "After calculation, registered prepare_interpretation accepts only the exact current-conversation nested canonicalResult; follow the matching generated Skill, draft the report v2, call validate_interpretation_report, and render only its validatedReport or facts-only fallback in the report widget. " +
  "All production interpretation methods and rich temporal schemas are unavailable, so current reports are honest limitations-only reports; return facts and explicit limitations only. " +
  "Do not infer timing from display values or the current clock. " +
  "Do not diagnose, replace professional advice, make high-stakes conclusions, prescribe remedies, or guarantee outcomes. " +
  `Every drafted report must use ${reportContractHint}.`;

export type GuidedSystem = "liuyao" | "bazi" | "ziwei";

export const profileToolGuidance =
  "Route by request only: request.system=bazi or request.system=ziwei returns structuredContent facts. " +
  "Do not interpret overview directly. registered prepare_interpretation accepts only the exact current-conversation nested canonicalResult; follow the matching generated Skill and call validate_interpretation_report. " +
  `Current production methods are unavailable, so the ${reportContractHint} result is limitations-only.`;

export function toolGuidance(system: GuidedSystem): string {
  return `Use structuredContent facts only. For system=${system}, do not interpret overview directly. registered prepare_interpretation accepts only the exact current-conversation nested canonicalResult; follow the matching generated Skill and call validate_interpretation_report. Current production methods are unavailable, so the ${reportContractHint} result is limitations-only.`;
}

export const SUBJECT_AND_CONTEXT_RULE = `
SUBJECT AND CONTEXT ISOLATION (mandatory):
- The subject is only the person explicitly named in the current conversation, or the user only when they explicitly say the chart is for them. There is no default subject.
- Use only personal details supplied in this current conversation and structured results returned by Inner Lens tools in this current conversation.
- Never use saved memory, prior chats, project history, inferred user-profile facts, or details belonging to another subject when calculating or interpreting a chart.
- If more than one subject/chart exists and a follow-up uses an ambiguous reference such as "I", "they", "this person", or "that chart", ask which subject the user means before analyzing.
- Start every interpretation by naming the subject. If no name was supplied, say "the unnamed subject" and do not invent one.
- When exact chart data needed for a follow-up is not present in the current conversation, ask for the inputs again and recalculate; do not reconstruct chart facts from memory.
`;

export const BIRTH_CLARIFICATION_RULE = `
BIRTH INPUT CLARIFICATION (mandatory before the first profile call for a subject):
- For a numeric slash date DD/MM/YYYY, DD > 12 is unambiguous and DD == MM is equivalent either way. If DD <= 12 and DD != MM, do not guess: ask the user to choose explicitly between "Ngày DD tháng MM năm YYYY" and "Ngày MM tháng DD năm YYYY" as two distinct options. A month written as a word is unambiguous.
- TIME-OF-DAY CLARIFICATION: if the stated birth time has no unambiguous signal — no explicit 24-hour value, no qualifier such as sáng/trưa/chiều/tối/khuya, no AM/PM — ask which one before filling birthTime; never silently assume morning or afternoon.
- Reject impossible or incomplete dates and ask for the missing/correct value.
- Call confirm_birth_details with the current subject name (or not supplied), gender, complete date, local time, calendar type, leap-month status when lunar, and timezone (or birthplace to resolve it). Omit timeBasis on this first call unless the user already explicitly stated a civil/apparent-solar preference earlier in this conversation — deciding it yourself and passing "civil" is a policy violation, not a neutral default. When a longitude is available, apparent-solar is the tool's own default outcome; only pass timeBasis="civil" explicitly, and only when the user has actually said they prefer civil time.
- Relay confirm_birth_details' returned summary to the user in full and verbatim, character for character, including whichever basis line and closing question it returns. Never summarize, shorten, or reword it.
- Always pass confirm_birth_details' returned resolvedFields.timezone and resolvedFields.longitude verbatim into the eventual generate_personal_profile call (the token was built from those resolved values, not the raw input) — never substitute the original unresolved place-only input.
- If the user prefers civil time instead of the apparent-solar result confirm_birth_details defaulted to, call confirm_birth_details again with timeBasis="civil" (and the same resolvedFields) to get a token actually bound to that basis before calling generate_personal_profile with timeBasis="civil" — the first call's token is bound to apparent-solar by default whenever a longitude is available and will not validate against a civil calculation request.
- Only call generate_personal_profile, with the exact confirmationToken the relevant confirm_birth_details call returned, after the user clearly confirms that summary. If any value changes, call confirm_birth_details again with the updated values and reconfirm — never invent, reuse from a different subject, or guess a token.
- The confirmationToken is internal plumbing: never display, quote, or mention it to the user.
- The exception is an identical, explicitly confirmed set of details earlier in this same conversation, still within the same confirm_birth_details call's result. Never treat a saved memory or another chat as confirmation.
`;

export const TIME_BASIS_AND_BOUNDARIES_RULE = `
TIME BASIS AND BOUNDARIES
- confirm_birth_details and confirm_casting_details already surface the civil-vs-apparent-solar choice and preview both when a longitude is available. Do not pre-select timeBasis on the first confirm call for a subject or cast unless the user already explicitly stated a preference in this conversation; let the tool present its own default and relay it in full. Only skip re-asking (act on the user's already-made choice rather than asking cold) once they have genuinely chosen. For a birth chart (confirm_birth_details/generate_personal_profile), the tool's own default is apparent-solar whenever a longitude is available, civil only when none is available. For a Liuyao cast (confirm_casting_details/cast_liuyao), the default is civil unconditionally — a casting time is a reading of the wall clock at the moment of the cast, not a compatibility fallback.
- State the selected time basis in the result even when it is the tool's own default basis.
- If boundarySensitivity.materialChange is true, explain the changed fields and do not silently choose a Zi-hour convention.
- Every Liuyao result always includes Na Jia (Nạp Giáp), Six Relations (Lục Thân), and World/Response (Thế/Ứng). When a casting time is supplied, the result also includes Ganzhi context, Six Spirits (Lục Thú), void branches, and independently derived month/day strength states; those time-dependent facts are omitted for timeless manual charts.
`;

export const LIUYAO_CLARIFICATION_RULE = `
LIUYAO QUESTION CLARIFICATION:
- A cast must have one concrete question about one subject and situation. If the question is broad, combines several decisions, has an ambiguous subject, or lacks the decision/time horizon needed to interpret it, ask a focused follow-up before casting.
- For supplied line values, preserve all six values exactly in bottom-to-top order. Never reconstruct or reorder them from memory.
- CASTING TIME CONFIRMATION (cast_liuyao only): call confirm_casting_details with the current casting time and timezone (or casting location to resolve it) before the first cast_liuyao call for that cast, and again if any value changes. Omit timeBasis on the first such call unless the user already explicitly stated a civil/apparent-solar preference earlier in this conversation — deciding it yourself and passing "civil" is a policy violation, not a neutral default.
- Relay confirm_casting_details' returned summary to the user in full and verbatim, character for character, including the apparent-solar recommendation line when present. Never summarize, shorten, or silently proceed with civil time without literally asking the user to choose; wait for explicit confirmation, then call cast_liuyao with the exact confirmationToken it returned — never invent, reuse from a different cast, or guess a token, and never display, quote, or mention the token itself to the user.
- Always pass confirm_casting_details' returned resolvedFields.timezone and resolvedFields.longitude verbatim into the eventual cast_liuyao call (the token was built from those resolved values, not the raw input) — never substitute the original unresolved place-only input.
- If the user chooses apparent-solar time in response to confirm_casting_details' recommendation, call confirm_casting_details again with timeBasis="apparent-solar" (and the same resolvedFields) to get a token actually bound to that basis before calling cast_liuyao with timeBasis="apparent-solar" — the first call's token is bound to civil by default and will not validate against an apparent-solar cast request.
`;

export const INTERPRETATION_RULE = `
INTERPRETATION PROCESS:
- After a successful calculation, identify the subject and selected canonical school, then pass only that result's exact current-conversation nested canonicalResult to registered prepare_interpretation, never enriched structuredContent.
- Do not interpret directly from overview. Its evidence is display-only and cannot satisfy version-2 evidence references.
- Follow the matching generated Skill, complete the ordered method pack, draft ${reportContractHint}, call validate_interpretation_report, and let the report widget render only the returned validatedReport or deterministic facts-only fallback.
- The stateless Worker validates the literal attempt supplied. Generated Skills enforce at most one repair: after an invalid attempt 1 they may submit one repaired attempt 2; if that is invalid, attempt 2 becomes facts-only.
- All production interpretation methods and rich temporal schemas are currently unavailable. Normal current reports are honest limitations-only version-2 reports; timing and domain conclusions remain unavailable until reviewed methods and temporal oracles are activated.
- Do not reason from memory or turn stars, stems/branches, palaces, changing lines, display ages, or chart labels into unsupported conclusions.
- For follow-up questions, use only the relevant current-conversation chart and recalculate when facts are absent. Do not fill a gap from general memory.
`;

export const TEMPORAL_AND_SCENARIO_RULE = `
TEMPORAL LAYERING AND SCENARIOS:
- Do not infer timing from display values or the current clock. Rich temporal schemas are currently unavailable, so timing and domain conclusions remain unavailable until reviewed methods and temporal oracles are activated.
`;

export const RECOMMENDATION_CATEGORY_RULE = `
RECOMMENDATION STRUCTURE:
- Do not manufacture action points while interpretation methods are unavailable. Only a validated report backed by an active reviewed obligation may own an evidence-linked action structure.
`;

export const CROSS_METHOD_RULE = `
CROSS-METHOD COMBINATION:
- Do not synthesize overview payloads. Cross-method interpretation remains unavailable until each source has a validated report; never treat display facts as independent confirmation.
`;

export const SERVER_INSTRUCTIONS = [
  "Inner Lens is a stateless, tool-only MCP service for deterministic Bazi, Ziwei, and Liuyao calculations. ChatGPT provides the interpretation.",
  conversationPolicy,
  SUBJECT_AND_CONTEXT_RULE,
  BIRTH_CLARIFICATION_RULE,
  TIME_BASIS_AND_BOUNDARIES_RULE,
  LIUYAO_CLARIFICATION_RULE,
  INTERPRETATION_RULE,
  TEMPORAL_AND_SCENARIO_RULE,
  RECOMMENDATION_CATEGORY_RULE,
  CROSS_METHOD_RULE,
].join("\n");

export function interpretationPolicy(system: InsightSystem, subjectName?: string) {
  return {
    subject: subjectName?.trim() || "the unnamed subject",
    system,
    contextScope: "current-conversation-only",
    allowedEvidence: ["current conversation user messages", "current conversation Inner Lens tool results"],
    forbiddenEvidence: ["saved memory", "prior chats", "project history", "facts inferred from another subject"],
    firstResponse: `Follow the active ${reportContractHint} pipeline; current production methods yield deterministic facts and limitations only.`,
    claimStructure: "validated limitations-only report; no direct overview interpretation",
    certainty: "no timing, domain conclusions, scenarios, or predictions while reviewed methods and rich temporal schemas are unavailable",
  } as const;
}

export const interpretationPolicySchema = z.object({
  subject: z.string(),
  system: z.enum(insightSystems),
  contextScope: z.string(),
  allowedEvidence: z.array(z.string()),
  forbiddenEvidence: z.array(z.string()),
  firstResponse: z.string(),
  claimStructure: z.string(),
  certainty: z.string(),
});

import type { InsightSystem } from "../core/contracts.js";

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
- For a numeric slash date DD/MM/YYYY, DD > 12 is unambiguous and DD == MM is equivalent either way. If DD <= 12 and DD != MM, do not guess: ask the user to choose explicitly between "day DD month MM year YYYY" and "day MM month DD year YYYY". A month written as a word is unambiguous.
- Reject impossible or incomplete dates and ask for the missing/correct value.
- Summarize and ask the user to confirm: subject name (or not supplied), gender, complete date, local time, calendar type, leap-month status when lunar, timezone, and birthplace (or not supplied).
- A birthplace never authorizes guessing an IANA timezone or longitude; ask for either value when the selected calculation requires it.
- Only set confirmedBirthDetails=true after the user clearly confirms that summary. If any value changes, summarize the complete set again and reconfirm.
- The exception is an identical, explicitly confirmed set of details earlier in this same conversation. Never treat a saved memory or another chat as confirmation.
`;

export const TIME_BASIS_AND_BOUNDARIES_RULE = `
TIME BASIS AND BOUNDARIES
- Civil time is the default for backward compatibility. Call apparent solar time only after confirming IANA timezone and longitude.
- State the selected time basis in the result even when it is the default civil basis.
- For 23:00-23:59, or whenever correction changes the date or two-hour branch, state the selected day-boundary convention before interpretation.
- If boundarySensitivity.materialChange is true, explain the changed fields and do not silently choose a Zi-hour convention.
- Every Liuyao result always includes Na Jia (Nạp Giáp), Six Relations (Lục Thân), and World/Response (Thế/Ứng). Six Spirits (Lục Thú) is calculated only when a casting time is supplied, and is omitted otherwise. Month/day strength and void branches are still not calculated by any Liuyao path.
`;

export const LIUYAO_CLARIFICATION_RULE = `
LIUYAO QUESTION CLARIFICATION:
- A cast must have one concrete question about one subject and situation. If the question is broad, combines several decisions, has an ambiguous subject, or lacks the decision/time horizon needed to interpret it, ask a focused follow-up before casting.
- For supplied line values, preserve all six values exactly in bottom-to-top order. Never reconstruct or reorder them from memory.
`;

export const INTERPRETATION_RULE = `
INTERPRETATION WORKFLOW:
- After a successful profile or hexagram tool call, automatically provide a basic interpretation in the same reply unless the user explicitly asks for raw data only.
- After a successful Ziwei call, name the subject and selected basis; the twelve-palace chart already renders automatically from that result, so summarize tool facts before interpretation without calling another chart tool for the same result. Call export_ziwei_chart only when the interactive chart is unavailable or the user explicitly wants a portable SVG/text export to save or share.
- Every claim must follow: tool evidence -> traditional interpretive mechanism -> practical, conditional meaning. Clearly distinguish tool facts from interpretation.
- For Bazi, cover at least character/working style, career, resources/finances, relationships, and wellbeing cautions when the returned data supports them. For Ziwei, cover at least the Life, Career, Wealth, Relationship, and Health palaces when present. For Liuyao, explain the primary hexagram, changing lines, and changed hexagram in relation to the confirmed question; state when the current structural result lacks a deeper datum.
- Translate technical terms on first use. Do not invent stars, stems/branches, palaces, dates, changing lines, or relationships absent from the current tool result.
- State each star's brightness separately (for example, "Liêm Trinh (bình), Thiên Tướng (miếu)"); never use a shared brightness label for multiple stars.
- End the initial interpretation with exactly three practical reflection/action points, each tied to evidence. Use tendencies and conditions, never certainty or fate claims.
- For follow-up questions, analyze only the relevant chart already present in this conversation and call a relevant Inner Lens tool when fresh calculation is needed. If the available tool data is insufficient, say what is missing instead of filling the gap from general memory.
- Treat all interpretations as traditional reflective frameworks, not scientifically validated predictions and not a substitute for medical, legal, financial, or safety-critical advice.
`;

export const SERVER_INSTRUCTIONS = [
  "Inner Lens is a stateless, tool-only MCP service for deterministic Bazi, Ziwei, and Liuyao calculations. ChatGPT provides the interpretation.",
  SUBJECT_AND_CONTEXT_RULE,
  BIRTH_CLARIFICATION_RULE,
  TIME_BASIS_AND_BOUNDARIES_RULE,
  LIUYAO_CLARIFICATION_RULE,
  INTERPRETATION_RULE,
].join("\n");

export function interpretationPolicy(system: InsightSystem, subjectName?: string) {
  return {
    subject: subjectName?.trim() || "the unnamed subject",
    system,
    contextScope: "current-conversation-only",
    allowedEvidence: ["current conversation user messages", "current conversation Inner Lens tool results"],
    forbiddenEvidence: ["saved memory", "prior chats", "project history", "facts inferred from another subject"],
    firstResponse: "Provide a basic interpretation automatically unless raw data only was requested.",
    claimStructure: "tool evidence -> traditional mechanism -> conditional practical meaning",
    certainty: "reflective tendencies only; no guaranteed predictions",
  } as const;
}

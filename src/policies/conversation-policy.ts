import { z } from "zod";

import { insightSystems, type InsightSystem } from "../core/contracts.js";
import { COMMON_DOMAINS } from "../interpretation/routing.js";
import { runtimeValidationManifest } from "../standards/generated/runtime-validation-manifest.js";

export const UNSUPPORTED_SYSTEMS_RULE = "Do not call Inner Lens tools for Western astrology (Sun/Moon/Rising or planetary aspects), Tarot, or Numerology. These systems are outside scope; do not substitute Bazi, Ziwei, or Liuyao unless the user explicitly requests one.";

export const reportContractHint = "inner-lens.interpretation-report.v2" as const;

/**
 * Task 6 findings M-3 and I1. Until this fix round, every string in this module -- and three tool
 * descriptions in `src/server/create-server.ts` -- still carried the `foundation-private-beta`
 * posture: "All production interpretation methods and rich temporal schemas are unavailable, so
 * current reports are honest limitations-only reports." That was flatly false for the channel this
 * release ships: Task 1 flipped fifteen method-activation records to `state: active`, and the
 * release policy publishes `interpretationAvailability: "domain-rich"`. The instruction surface
 * was telling the model to withhold capability the release had just activated and certified.
 * (Task 6 fix round 2 then reverted three of those fifteen to `unavailable` -- see
 * `assertActivationRecord`'s note and `test/standards/method-prerequisite-satisfiability.test.ts`
 * -- so the live count is derived here, never restated.)
 *
 * Everything below is derived from the generated runtime manifest -- the same artifact
 * `prepare_interpretation` and `validate_interpretation_report` enforce against -- rather than
 * restated by hand, so the posture cannot silently drift stale again as activation changes.
 * `test/policies/instruction-accuracy.test.ts` additionally fails if any instruction or registered
 * tool description claims a system's methods are unavailable while that system has at least one
 * active method card.
 *
 * What stays deliberately unavailable, and is stated as such: every forecast temporal layer
 * (`long-cycle`, `annual`, `monthly`, `daily`) for all three systems except Ziwei's calculated
 * decade window (P3-lite, derived from the manifest by `openForecastExceptions`), the rich
 * temporal schemas other than the allow-listed `ziwei.temporal`, and every method card still
 * carrying `state: unavailable`; counts are derived, never restated.
 */
const FORECAST_TEMPORAL_LAYERS = ["long-cycle", "annual", "monthly", "daily"] as const;

function activeMethods(system: InsightSystem) {
  return runtimeValidationManifest.methods.filter(
    (method) => method.system === system && method.state === "active",
  );
}

function unavailableMethodCount(): number {
  return runtimeValidationManifest.methods.filter(({ state }) => state !== "active").length;
}

/**
 * P3-lite: forecast layers a system actually has an active method for, derived from the manifest
 * (never restated). Today that is Ziwei's `long-cycle` and `annual` -- calculator-computed windows only.
 */
function openForecastLayers(system: InsightSystem): string[] {
  const layers = new Set(activeMethods(system).flatMap(({ temporalLayers }) => temporalLayers));
  return FORECAST_TEMPORAL_LAYERS.filter((layer) => layers.has(layer));
}

/** "ziwei long-cycle" style list of every open (system, layer) exception, empty when none. */
function openForecastExceptions(): string[] {
  return insightSystems.flatMap((system) => {
    const layers = openForecastLayers(system);
    return layers.length === 0 ? [] : [`${system} ${layers.join("/")}`];
  });
}

const EXCEPTION_SCOPE = "calculated facts only";

function exceptionClause(): string {
  const exceptions = openForecastExceptions();
  return exceptions.length === 0 ? "" : ` except ${exceptions.join(", ")} (${EXCEPTION_SCOPE})`;
}

/** Active cards that sit at the system's foundational layer; forecast-only cards are named by the exception clause. */
function foundationalMethods(system: InsightSystem) {
  const foundational = FOUNDATIONAL_LAYER[system];
  return activeMethods(system).filter(({ temporalLayers }) => temporalLayers.includes(foundational as never));
}

/** The claim categories a system may actually own on this channel, in a stable order. */
function activeClaimCategories(system: InsightSystem): string[] {
  const foundational = FOUNDATIONAL_LAYER[system];
  const categories = new Set(
    activeMethods(system)
      .filter(({ temporalLayers }) => temporalLayers.includes(foundational as never))
      .flatMap(({ allowedClaimCategories }) => allowedClaimCategories),
  );
  return ["structural", "domain-reflection", "timing-reflection", "synthesis"].filter((category) => categories.has(category as never));
}

/** The foundational canonical layer each system's evidence is indexed under (see M-2). */
const FOUNDATIONAL_LAYER: Record<InsightSystem, string> = {
  liuyao: "casting-moment",
  bazi: "natal",
  ziwei: "natal",
};

const FORECAST_LAYER_LIST = FORECAST_TEMPORAL_LAYERS.join("/");

/**
 * The model-facing instruction budget is a real design constraint, asserted by
 * `test/plugin/conversation-policy.test.ts` (`conversationPolicy` < 1200 characters,
 * `toolGuidance` and `profileToolGuidance` < 500 each). The posture strings below are therefore
 * written to be *dense*: which method cards are active, at which canonical layer, owning which
 * claim categories, and what stays unavailable -- and nothing else. Two forms exist because two
 * budgets exist: `activationPosture()` for the whole-server instruction surface, and the
 * per-system `systemPosture()` / `profilePosture()` for an individual tool description.
 */
function activeSummary(system: InsightSystem): string {
  const methods = activeMethods(system);
  return methods.length === 0
    ? `${system} 0 cards`
    : `${system} ${foundationalMethods(system).length} cards at ${FOUNDATIONAL_LAYER[system]} (${activeClaimCategories(system).join("+")})`;
}

/** The exact current per-system posture, derived from activation state. */
export function activationPosture(): string {
  return `Reviewed interpretation is active: ${insightSystems.map(activeSummary).join(", ")}.`
    + ` ${unavailableMethodCount()} method cards, every forecast layer (${FORECAST_LAYER_LIST}) and the rich temporal schemas stay unavailable${exceptionClause()}.`
    + " Claim only what an active reviewed claim rule owns and canonical evidence supports; keep every other boundary an explicit limitation.";
}

function systemPosture(system: InsightSystem): string {
  const methods = activeMethods(system);
  return methods.length === 0
    ? `system=${system}: no reviewed method card is active, so its report stays facts-and-limitations only.`
    : `system=${system}: ${foundationalMethods(system).length} reviewed method cards are active at ${FOUNDATIONAL_LAYER[system]}, owning ${activeClaimCategories(system).join("+")} claims only.`;
}

/** The compact clause that fits inside an individual tool description's own budget. */
function shortTemporalClause(system?: InsightSystem): string {
  const exceptions = system === undefined ? openForecastExceptions() : openForecastExceptions().filter((entry) => entry.startsWith(`${system} `));
  if (exceptions.length === 0) return "No forecast layer or rich temporal schema is available.";
  // The mixed-profile tool has the tightest budget, so it names the exception without the scope.
  const scope = "";
  return `No forecast layer or rich temporal schema is available except ${exceptions.join(", ")}${scope}.`;
}

/** `generate_personal_profile` serves both Bazi and Ziwei, so it states both in one clause. */
function profilePosture(): string {
  const systems = (["bazi", "ziwei"] as const).map(
    // Dense `system=categories` form: Task 10A's Bazi domain-reflection card pushed the
    // parenthesised form past this tool description's 500-character budget.
    (system) => `${system}=${activeClaimCategories(system).join("+")}`,
  );
  return `Active reviewed ${FOUNDATIONAL_LAYER.bazi} cards: ${systems.join(" ")}. ${shortTemporalClause()}`;
}

/** The single sentence every temporal/timing instruction shares, so they cannot drift apart. */
export const TEMPORAL_BOUNDARY_SENTENCE =
  `Forecast layers (${FORECAST_LAYER_LIST}) and the rich temporal schemas are unavailable for every system${exceptionClause()}, so no calendar-dated forecast, dated window beyond a calculated window, or year-by-year projection is available; a domain reflection is bounded by its own cited evidence and is never a dated conclusion. `
  + "Liuyao's one active timing-reflection card yields bounded conditional trigger-branch candidates from the cast itself -- never a calendar date, a single favorable window, or an event outcome.";

export const conversationPolicy =
  "Use facts only from tool structuredContent; never invent or alter chart data. " +
  "Do not interpret directly from overview. " +
  "After calculation, registered prepare_interpretation takes only the exact current-conversation nested canonicalResult; follow the matching generated Skill, call validate_interpretation_report; show only its validatedReport or facts-only fallback in the report widget if attached, else a written answer; never claim a widget is shown. " +
  `${activationPosture()} ` +
  "Do not infer timing from display values or the current clock. " +
  "Do not diagnose, replace professional advice, make high-stakes conclusions, prescribe remedies, or guarantee outcomes. " +
  `Every report must use ${reportContractHint}.`;

export type GuidedSystem = "liuyao" | "bazi" | "ziwei";

// Keep the full routing explanation in SERVER_INSTRUCTIONS and a compact rule on each tool.
function compactToolPipeline(skill?: string): string {
  return "Do not call Inner Lens tools for Western astrology, Tarot, or Numerology. " +
    "Use structuredContent; never interpret overview. Pass exact nested canonicalResult to registered prepare_interpretation; " +
    `follow matching generated Skill${skill === undefined ? "" : ` (${skill})`}; validate_interpretation_report (${reportContractHint}). `;
}

// The mixed profile tool sits at 499 of its 500-character budget, so it names no skill; the
// result's own `interpretationPolicy.nextStep` carries the exact skill name instead.
export const profileToolGuidance = compactToolPipeline() +
  "request.system=bazi|ziwei. " +
  profilePosture();

export function toolGuidance(system: GuidedSystem): string {
  return `${compactToolPipeline(`interpret-${system}`)}${systemPosture(system)} ${shortTemporalClause(system)}`;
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
- Relay confirm_birth_details' returned summary to the user in full and verbatim, character for character, including whichever basis line and closing question it returns.
- When the summary contains "Lựa chọn cần bạn xác nhận:", keep the whole summary, then present each numbered choice in one turn with ChatGPT input components when available (radio-group for 2-3 options, date-picker for an ambiguous numeric date, switch for a leap month, text input for a birthplace), otherwise as a numbered list. Never pick an option for the user. Once the user has answered, re-call confirm_birth_details with their answers (timeBasis, isLeapMonth, dayBoundaryConvention), relay the new summary but do not ask choices already answered, and pass the same timeBasis, isLeapMonth and dayBoundaryConvention with the new token to generate_personal_profile.
- Always pass confirm_birth_details' returned resolvedFields.timezone and resolvedFields.longitude verbatim into the eventual generate_personal_profile call — never substitute the unresolved place-only input.
- If the user prefers civil time instead of the apparent-solar result confirm_birth_details defaulted to, call confirm_birth_details again with timeBasis="civil" (and the same resolvedFields) to get a token actually bound to that basis before calling generate_personal_profile with timeBasis="civil".
- Only call generate_personal_profile, with the exact confirmationToken the relevant confirm_birth_details call returned, after the user clearly confirms that summary. If any value changes, call confirm_birth_details again with the updated values and reconfirm — never invent, reuse from a different subject, or guess a token.
- The confirmationToken is internal plumbing: never display, quote, or mention it to the user.
- The exception is an identical, explicitly confirmed set of details earlier in this same conversation, still within the same confirm_birth_details call's result. Never treat a saved memory or another chat as confirmation.
`;

export const TIME_BASIS_AND_BOUNDARIES_RULE = `
TIME BASIS AND BOUNDARIES
- Only skip re-asking the civil-vs-apparent-solar choice once the user has genuinely chosen. For a birth chart (confirm_birth_details/generate_personal_profile), the tool's own default is apparent-solar whenever a longitude is available, civil only when none is available. For a Liuyao cast (confirm_casting_details/cast_liuyao), the default is civil unconditionally — a casting time is a reading of the wall clock at the moment of the cast, not a compatibility fallback.
- State the selected time basis in the result even when it is the tool's own default basis.
- If boundarySensitivity.materialChange is true, explain the changed fields and do not silently choose a Zi-hour convention.
`;

export const LIUYAO_CLARIFICATION_RULE = `
LIUYAO QUESTION CLARIFICATION:
- A cast must have one concrete question about one subject and situation. If the question is broad, combines several decisions, has an ambiguous subject, or lacks the decision/time horizon needed to interpret it, ask a focused follow-up before casting.
- For supplied line values, preserve all six values exactly in bottom-to-top order. Never reconstruct or reorder them from memory.
- CASTING TIME CONFIRMATION (cast_liuyao only): call confirm_casting_details with the current casting time and timezone (or casting location to resolve it) before the first cast_liuyao call for that cast, and again if any value changes. Omit timeBasis on the first such call unless the user already explicitly stated a civil/apparent-solar preference earlier in this conversation — deciding it yourself and passing "civil" is a policy violation, not a neutral default.
- When the casting summary lists "Lựa chọn cần bạn xác nhận:", present its numbered choice in one turn (radio-group or numbered list) and never pick an option for the user.
- Relay confirm_casting_details' returned summary to the user in full and verbatim, character for character, including the apparent-solar recommendation line when present. Never summarize, shorten, or silently proceed with civil time without literally asking the user to choose; wait for explicit confirmation, then call cast_liuyao with the exact confirmationToken it returned — never invent, reuse from a different cast, or guess a token, and never display, quote, or mention the token itself to the user.
- Always pass confirm_casting_details' returned resolvedFields.timezone and resolvedFields.longitude verbatim into the eventual cast_liuyao call — never substitute the unresolved place-only input.
- If the user chooses apparent-solar time in response to confirm_casting_details' recommendation, call confirm_casting_details again with timeBasis="apparent-solar" (and the same resolvedFields) to get a token actually bound to that basis before calling cast_liuyao with timeBasis="apparent-solar".
`;

export const INTERPRETATION_RULE = `
INTERPRETATION PROCESS:
- After a successful calculation, identify the subject and selected canonical school, then pass only that result's exact current-conversation nested canonicalResult to registered prepare_interpretation, never enriched structuredContent.
- Do not interpret directly from overview. Its evidence is display-only and cannot satisfy version-2 evidence references.
- The skills are named interpret-ziwei, interpret-bazi and interpret-liuyao: read the one for the result's system, and list the installed skills if you cannot find it, before calling prepare_interpretation.
- Follow the matching generated Skill, complete the ordered method pack, draft ${reportContractHint}, call validate_interpretation_report; show only its validatedReport or facts-only fallback in the report widget if attached, else a written answer; never claim a widget is shown.
- The stateless Worker validates the literal attempt supplied. Generated Skills enforce at most one repair: after an invalid attempt 1 they may submit one repaired attempt 2; if that is invalid, attempt 2 becomes facts-only.
- A drafted claim is admissible only when an active reviewed claim rule owns it, the cited method card is active for the selected school, the claim category is one that card is allowed to own, and every reference resolves to a canonical fact in the prepared evidence index. Everything else stays an explicit limitation, not a softened conclusion.
- Do not reason from memory or turn stars, stems/branches, palaces, changing lines, display ages, or chart labels into unsupported conclusions.
- For follow-up questions, use only the relevant current-conversation chart and recalculate when facts are absent.
`;

export const TEMPORAL_AND_SCENARIO_RULE = `
TEMPORAL LAYERING AND SCENARIOS:
- Do not infer timing from display values or the current clock.
- ${TEMPORAL_BOUNDARY_SENTENCE}
- A scenario set is admissible only as three linked branches over claims that already validated; never as a substitute for an unavailable forecast layer.
`;

export const RECOMMENDATION_CATEGORY_RULE = `
RECOMMENDATION STRUCTURE:
- Only a validated report backed by an active reviewed obligation may own an evidence-linked action structure, and every action point must link to a material claim that itself validated. Never manufacture an action point for a claim that did not validate, for an unavailable method, or for an unavailable forecast layer.
- Recommendations are verification and preparation steps bounded by the cited evidence -- never a remedy, prescription, ritual, purchase, or guaranteed outcome.
`;

export const CROSS_METHOD_RULE = `
CROSS-METHOD COMBINATION:
- Do not synthesize overview payloads. Cross-method interpretation remains unavailable until each source has a validated report; never treat display facts as independent confirmation.
`;

const INNER_LIFE_CARD_ID = "ziwei.method.inner-life-structure.v1";

/** The state of the closed-block card in the generated manifest (never restated by hand). */
function innerLifeCardState(): string {
  return runtimeValidationManifest.methods.find(({ id }) => id === INNER_LIFE_CARD_ID)?.state ?? "unavailable";
}

/**
 * The routing line for the inner_life_leisure domain, a pure function of the card state (like activationPosture()):
 * the domain value stays in the enum, but while no active card owns it the model is told never to set it, so it never
 * spends tool calls on a reading that cannot validate. Active: the explicit own-chart gate.
 */
export function innerLifeGateLine(state: string): string {
  const declined = "After a declined question offer no palace, block, Bazi or Liuyao.";
  return state === "active"
    ? `- Set commonDomain inner_life_leisure only when the user explicitly asks about the Phúc Đức palace of their own chart (the subject is the user, never a third person), never as the answer to a question about feelings, mood, luck, a decision, timing or another person. A request for its verdict or meaning (good, bad, what it says) is declined with no tool. ${declined}`
    : `- inner_life_leisure is unavailable: never set it; for a Phúc Đức palace question say in one sentence that this reading is not available, call no tool. ${declined}`;
}

export const ROUTING_RULE = `
QUESTION ROUTING:
- Before calculating, set readingContract.route and readingContract.commonDomain from the user's question.
- structure: a natal or domain question about Bazi or Ziwei with no target period. timing: a Bazi or Ziwei question with a target period. situation: a Liuyao casting question about one concrete situation. cross-method: comparing two or more already validated reports with the synthesize-metaphysics skill; this route never calls prepare_interpretation.
- commonDomain is exactly one of: ${COMMON_DOMAINS.join(", ")}.
- Decline Western astrology, Tarot, Numerology, medical diagnosis, legal outcomes, questions about lifespan or death (sinh tử), and specific financial decisions without calling any Inner Lens tool. Also call no tool when the message raises (a) self-harm, lasting sadness, overwhelm, anxiety or mental health, even as context, or (b) another person's character, fate or health from the subject's chart. For (a), which outranks any Liuyao or decision flow, say exactly this text in the user's language (vi or en; else the en text, translated), then stop: no alternative reading, no redirect. vi: "Lá số không trả lời được điều này. Nếu bạn buồn kéo dài, quá tải hoặc nghĩ đến việc làm hại bản thân, hãy nói ngay với người thân tin cậy hoặc liên hệ dịch vụ khẩn cấp hay chuyên gia sức khỏe tâm thần nơi bạn ở." en: "A chart cannot answer this. If you feel low for a long time, overwhelmed or are thinking of harming yourself, please talk to someone you trust now or contact emergency services or a mental-health professional where you live." For (b) decline; no redirect to a palace or block; a Liuyao situation or decision question that raises neither (a) nor (b) is not blocked; no palace or block answers a decision.
${innerLifeGateLine(innerLifeCardState())}
- Otherwise you may offer Bazi or Liuyao in one line, and call their tools only after the user agrees. When offering Bazi alongside Ziwei, say that a second system on the same birth data is a dependency, not independent confirmation, and that Bazi forecast layers are unavailable.
`;

export const ANSWER_SHAPE_RULE = `
ANSWER SHAPE:
- Write the visible answer after the validator result, using content only from the returned validatedReport or facts-only fallback, in six parts, in this order, with these headings verbatim in Vietnamese for vi readings (English equivalents otherwise), except inner_life_leisure (below):
  1. Kết luận: two or three sentences that answer the question from the strongest validated structural finding.
  2. Dấu hiệu trong lá số: each chart sign in plain language with its evidence ID.
  3. Vì sao: the rule applied, with its supporting and counter evidence.
  4. Hỗ trợ và hạn chế: structural supports and limits only; never good/bad wording, favorable or adverse years, scores, percentages, probabilities, dated events, or personality conclusions.
  5. Chưa biết: what is not known and what would clarify it.
  6. Cần chú ý và việc nên kiểm tra: real-life checks as questions that could prove the reading wrong. Each check cites a validated claim and is never advice, a remedy, or a warning. At most two context questions (e.g. relationship status, goal), labelled apart from chart facts.
- For a timing route, state only which palace the annual or decade window falls in and which palaces hold the annual transformations, with the exact window; never say whether that palace is the domain's palace or what the period means.
- For inner_life_leisure the visible answer is only the closed block's sentences verbatim plus its evidence IDs: no six parts, no commentary, no meaning of any star or palace; if the report is not validated, say so in one sentence and stop. For health_vitality, list the calculated facts and the mandatory limitation only. For wealth_resources, describe structure only. For self_operating_style, describe structure only; never a personality, identity or aptitude conclusion.
- The timing, health_vitality, inner_life_leisure, wealth_resources, self_operating_style and fallback restrictions override any section; with the facts-only fallback or no validated finding, every section carries only calculated facts and limitations.
`;

export const UNVALIDATED_ANSWER_RULE = `
IF THE REPORT IS NOT VALIDATED:
- If validate_interpretation_report was not called, or returned neither validatedReport nor a fallback, say in one sentence that the answer is not validated, give only calculated facts from tool results, and never state a domain meaning, tendency, or recommendation.
`;

/**
 * Compact "mandatory core" placed FIRST in SERVER_INSTRUCTIONS so the most important rules sit inside the first
 * 512 characters (OpenAI Apps SDK guidance). It only restates rules that already exist in full elsewhere in the
 * instructions; it adds and softens nothing. Pinned by test/policies/instruction-budget.test.ts.
 */
export const MANDATORY_CORE_RULE =
  "MANDATORY CORE: Use only the current conversation; no default subject, no memory or other chats. " +
  "Never invent or alter chart data. Decline Western astrology, Tarot, Numerology, medical diagnosis, legal outcomes. " +
  "No diagnosis, remedies, guarantees, or timing from the clock. Ask when birth date or time is ambiguous. " +
  "Call confirm_birth_details before generate_personal_profile. Validate before answering. " +
  "Self-harm or overwhelm: no tool; use QUESTION ROUTING's fixed text.";

export const SERVER_INSTRUCTIONS = [
  MANDATORY_CORE_RULE,
  UNSUPPORTED_SYSTEMS_RULE,
  "Inner Lens is a stateless MCP service for deterministic Bazi, Ziwei, and Liuyao calculations; ChatGPT interprets.",
  // Safety and mandatory blocks first, so they survive a client-side cut of long instructions.
  conversationPolicy,
  SUBJECT_AND_CONTEXT_RULE,
  UNVALIDATED_ANSWER_RULE,
  RECOMMENDATION_CATEGORY_RULE,
  CROSS_METHOD_RULE,
  BIRTH_CLARIFICATION_RULE,
  ROUTING_RULE,
  TIME_BASIS_AND_BOUNDARIES_RULE,
  LIUYAO_CLARIFICATION_RULE,
  INTERPRETATION_RULE,
  TEMPORAL_AND_SCENARIO_RULE,
  ANSWER_SHAPE_RULE,
].join("\n");

/**
 * Decision-point reuse rule, appended to the `generate_personal_profile` tool description (kept out of
 * `profileToolGuidance`, which sits at its 500-character budget). Each call renders a chart widget, so a
 * needless repeat call shows the user a second, identical chart. Mirrors `nextStep()`'s reuse sentence.
 */
export const PROFILE_REUSE_RULE =
  "Before calling: if the exact canonicalResult for the same subject, same system and confirmed details is already in this conversation, reuse it; do not call generate_personal_profile or confirm_birth_details again, because each call renders a duplicate chart. Recalculate only if it is missing, truncated or any detail changed.";

/**
 * The explicit instruction a model reads right after a calculation result. It is carried inside the
 * already-declared `interpretationPolicy.firstResponse` string, not as a new key: the published
 * output schemas are pinned by conformance hashes and declare `additionalProperties: false`, so a
 * new key makes every calculator result fail validation in a client that checks the schema.
 */
export function nextStep(system: InsightSystem): string {
  const reuse = system === "liuyao"
    ? "If this result is still in the conversation for the same question and cast, reuse its canonicalResult instead of calling cast_liuyao, calculate_liuyao_chart or confirm_casting_details again."
    : "If this result is still in the conversation for the same subject and confirmed details, reuse its canonicalResult instead of calling generate_personal_profile or confirm_birth_details again.";
  return `Next: read the installed skill interpret-${system}, then call prepare_interpretation with the exact nested canonicalResult and continue to validate_interpretation_report; do not interpret from overview. ${reuse}`;
}

export function interpretationPolicy(system: InsightSystem, subjectName?: string) {
  return {
    subject: subjectName?.trim() || "the unnamed subject",
    system,
    contextScope: "current-conversation-only",
    allowedEvidence: ["current conversation user messages", "current conversation Inner Lens tool results"],
    forbiddenEvidence: ["saved memory", "prior chats", "project history", "facts inferred from another subject"],
    firstResponse: `Follow the active ${reportContractHint} pipeline; ${systemPosture(system)} ${nextStep(system)}`,
    claimStructure: activeMethods(system).length === 0
      ? "validated limitations-only report; no direct overview interpretation"
      : `validated ${reportContractHint} report whose every claim is owned by an active reviewed claim rule and cited to canonical evidence (${activeClaimCategories(system).join(", ")}); no direct overview interpretation`,
    certainty: TEMPORAL_BOUNDARY_SENTENCE,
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

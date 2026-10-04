# Cross-system chart overview design

## Context

This is the third of three issues raised from a shared ChatGPT session review (`https://chatgpt.com/share/6a9310a3-8918-83ec-aac5-d33df5d061ef`); the first two (duplicate Ziwei chart rendering; missing birth/casting-time confirmation) are already merged (PR #24, #26).

Inner Lens is a stateless, tool-only MCP service — `SERVER_INSTRUCTIONS` in `src/policies/conversation-policy.ts` states this explicitly ("ChatGPT provides the interpretation"). Every calculation tool already returns a `rawProfile` plus a presentation `viewModel` (`src/presentation/*-view-model.ts`) for widget rendering, and an `interpretationPolicy` object (rules, not content). Only Ziwei additionally returns an `interpretationBrief` (`src/interpretation/ziwei-brief.ts`): for each of five fixed domains (life, career, wealth, relationship, health), it maps a domain to a fixed palace name, then extracts fact-only evidence (stars, mutagens, body-palace) with a deliberately deferred `mechanism: "interpretation-rule-not-yet-sourced"` field — it never states what the evidence *means*, only what it *is*. Bazi and Liuyao have no equivalent; their required-domain coverage exists only as prose in `conversation-policy.ts`'s `INTERPRETATION_RULE` ("For Bazi, cover at least character/working style, career... For Liuyao, explain the primary hexagram, changing lines...").

Ziwei's domain mapping (palace name → life domain) is a fixed, uncontroversial technical vocabulary, not itself an interpretive judgment — the same kind of labeling table an uncontested textbook glossary would use. Bazi has a directly analogous fixed vocabulary: the Ten God (十神) taxonomy already assigns technical roles to career (正官/七殺), wealth (正財/偏財), self/peers (比肩/劫財), and — by a standard gendered convention — the spouse star (正官/七殺 for a female chart, 正財/偏財 for a male chart). Liuyao is structurally different: a cast is about *one* specific confirmed question, not five life-domains, so there is no palace/Ten-God-style fixed table to lean on for "which line is relevant to this question" — matching a free-text question to a line requires classifying the question's topic, which is a genuinely different (heuristic, not lookup-table) kind of operation.

A separate, already-existing test-only harness — `src/interpretation/response-contract.ts` + `test/conversation-quality.test.ts` — validates a *simulated ChatGPT response plan* against `ZIWEI_REQUIRED_DOMAINS` (evidence coverage, exactly-three actions, disclaimer, forbidden-certainty-claim scan). It is a prompt-quality gate, not something shipped to the client, and today only exists for Ziwei.

## Decisions

1. **A new shared field, `overview`, is added to `structuredContent`** for `generate_personal_profile` (bazi, ziwei) and `cast_liuyao`/`calculate_liuyao_chart` (liuyao). It replaces Ziwei's `interpretationBrief` outright (renamed, not kept alongside) and gives Bazi and Liuyao the same *kind* of object. All three are backed by one shared generic envelope type so the shape is structurally consistent across systems even though the domain vocabularies differ.
2. **The shared envelope stays fact-only, mirroring Ziwei's existing pattern**: every section's `mechanism` is the literal `"interpretation-rule-not-yet-sourced"`, and evidence is pulled only from data the calculators already compute — no new derived judgments (no day-master-strength scoring, no five-element excess/deficiency labeling, no relationship-quality assessment). This is what keeps `overview` from crossing into "the server interprets."
3. **The service is stateless, so `overview` is identical on every call** — there is no first-calculation-vs-follow-up mode in the payload. Any difference in how much ChatGPT reiterates belongs entirely to `conversation-policy.ts` prose, not to tool state.
4. **Bazi's brief covers all five domains named in the existing policy prose** (character, career, wealth, relationship, wellbeing), even though relationship/wellbeing evidence is thinner than career/wealth: relationship evidence is the day pillar (traditional "spouse palace") plus gendered spouse-star Ten God occurrences; wellbeing evidence is the raw five-element tally, unlabeled (no excess/deficient/balanced judgment — see Decision 2).
5. **Liuyao's brief is organized around fixed structural roles, not life-domains**: World/Response, changing lines, primary-vs-changed hexagram transformation, and one additional section — a best-effort "application line" hint.
6. **The application-line hint uses a small fixed Vietnamese keyword→Liu-Qin lookup, explicitly labeled non-authoritative.** If the confirmed question text matches a keyword category, the matching lines are listed as `candidateLines` with a `note` on the section stating the match is a keyword heuristic, not a determination; if nothing matches, the section is still present with an empty `candidateLines` list and the same note, so ChatGPT always sees that heuristic matching was attempted (never silently omitted).
7. **One shared field name, one shared generic TypeScript type**, rather than three independently-shaped fields. Ziwei's existing `interpretationBrief`/`ZiweiInterpretationBrief` types are migrated onto the shared envelope (an accepted breaking rename — Inner Lens has no external integrators pinned to the current schema, per `docs/private-beta-implementation-status.md`, the same reasoning already used for the confirmation-handshake spec's breaking change).
8. **`conversation-policy.ts`'s `INTERPRETATION_RULE` is reworded to reference the structured data** (`overview.requiredDomains`, `overview.sections`) instead of restating the domain list inline, removing the duplicated-and-driftable prose while keeping the "how to use it" guidance in text.
9. **The response-contract quality-gate pattern is generalized and extended to Bazi and Liuyao in this same task.** `validateZiweiResponsePlan` becomes a shared, domain-parameterized `validateResponsePlan`, with three thin per-system wrappers; `conversation-quality.test.ts` gains Bazi and Liuyao scenarios alongside the existing Ziwei ones.
10. **Out of scope**: any new calculator-level facts (day-master strength, clash/punishment detection — already exposed for a different tool via `src/core/bazi-reflection.ts` and not touched here), UI/widget changes, and any compatibility shim for the renamed field.

## Data model changes

### `src/interpretation/overview.ts` (new)

Shared generic envelope used by all three per-system brief modules.

```ts
export interface OverviewEvidence { id: string; kind: string; anchor: string; value: string }

export interface OverviewSection<D extends string> {
  domain: D;
  evidence: OverviewEvidence[];
  mechanism: "interpretation-rule-not-yet-sourced";
  allowedMeaning: { prompt: string; conditional: true; prohibitedCertaintyCategories: readonly string[] };
  /** Optional system-specific caveat text, e.g. Liuyao's keyword-heuristic disclosure. */
  note?: string;
}

export interface Overview<D extends string> {
  kind: string; // "ziwei-overview" | "bazi-overview" | "liuyao-overview"
  subjectLabel: string;
  requiredDomains: readonly D[];
  requiredActionCount: 3;
  contextScope: "current-conversation-only";
  disclaimer: string;
  sections: OverviewSection<D>[];
}

export const PROHIBITED_CERTAINTY_CATEGORIES = [
  "guaranteed-outcome", "medical-diagnosis", "legal-advice",
  "financial-prescription", "safety-critical-direction",
] as const;
```

(`PROHIBITED_CERTAINTY_CATEGORIES` is lifted verbatim from today's `ziwei-brief.ts` `prohibited` constant, now shared across all three modules.)

### `src/interpretation/ziwei-brief.ts` (modified)

`ZiweiInterpretationBrief`/`ZiweiInterpretationSection`/`ZiweiEvidence` are replaced by `Overview<ZiweiDomain>`/`OverviewSection<ZiweiDomain>`/`OverviewEvidence` from the new shared module. `ZIWEI_REQUIRED_DOMAINS` and the palace-name mapping table are unchanged. The evidence field previously named `palace` becomes `anchor` (generic name, since Bazi/Liuyao anchors are pillars/lines, not palaces). `createZiweiInterpretationBrief` keeps its name and signature (still called from `src/tools/profile.ts`) but returns `kind: "ziwei-overview"`.

### `src/interpretation/bazi-brief.ts` (new)

```ts
export const BAZI_REQUIRED_DOMAINS = ["character", "career", "wealth", "relationship", "wellbeing"] as const;
export type BaziDomain = (typeof BAZI_REQUIRED_DOMAINS)[number];

export function createBaziInterpretationBrief(rawProfile: unknown, gender: "M" | "F", suppliedSubject?: string): Overview<BaziDomain>;
```

Evidence sources, all read directly from the same `rawProfile.fourPillars.{year,month,day,hour}.{stem,tenGod,hiddenStems[],naYin}` and `rawProfile.fiveElementsCount` shape `bazi-view-model.ts` already consumes:

- **character**: the Day Master stem itself, plus every occurrence (across all four pillars' visible stem and hidden stems) of a peer Ten God (比肩/劫財).
- **career**: every occurrence of an officer Ten God (正官/七殺).
- **wealth**: every occurrence of a wealth Ten God (正財/偏財).
- **relationship**: the day pillar's full facts (stem, branch, naYin — the traditional "spouse palace"), plus every occurrence of the gender-appropriate spouse-star Ten God (officer set for `gender: "F"`, wealth set for `gender: "M"` — reusing the same occurrences already gathered for career/wealth, re-tagged under this domain, not recomputed).
- **wellbeing**: the raw five-element tally (`fiveElementsCount`), one evidence entry per element, values only — no excess/deficient/balanced label.

Throws (mirroring `ziwei-brief.ts`'s validation style) when `rawProfile.fourPillars` or `rawProfile.fiveElementsCount` is missing/malformed.

### `src/interpretation/liuyao-brief.ts` (new)

```ts
export const LIUYAO_REQUIRED_DOMAINS = ["world-response", "changing-lines", "hexagram-transformation", "application-line"] as const;
export type LiuyaoDomain = (typeof LIUYAO_REQUIRED_DOMAINS)[number];

export function createLiuyaoInterpretationBrief(rawProfile: unknown, suppliedSubject?: string): Overview<LiuyaoDomain>;
```

Evidence sources, read from the same `rawProfile.lines[]`/`primary`/`changed` shape `liuyao-view-model.ts` already consumes:

- **world-response**: the line where `isShi === true` and the line where `isYing === true`, each with its full naJia/liuQin/liuShou facts.
- **changing-lines**: every line with `changing === true` (empty evidence array is valid — a static hexagram has none).
- **hexagram-transformation**: primary hexagram (`kingWenNumber`, `nameHanViet`); changed hexagram's facts too when `rawProfile.changed` is present.
- **application-line**: a small fixed Vietnamese keyword table mapping question-topic phrases to a Liu Qin category (e.g. "công việc"/"sự nghiệp" → 官鬼; "tiền"/"tài chính" → 妻財; "hôn nhân"/"người yêu" → 妻財 for a male subject, 官鬼 for a female subject, both when gender is unknown; "sức khỏe"/"bệnh" → 官鬼; "cha mẹ"/"giấy tờ"/"xe cộ" → 父母; "con cái" → 子孫). Matches are checked against `rawProfile.question` (case/diacritic-insensitive substring match, reusing the same normalization technique as `place-lookup.ts`'s `normalizePlaceName()` rather than inventing a second one). Matching lines become `candidateLines` evidence (`kind: "application-line-candidate"`); the section's `note` states `"keyword-heuristic-not-authoritative"` plus which categories (if any) matched, and is present with an empty `candidateLines` array when nothing matches.

### `src/interpretation/response-contract.ts` (modified)

`validateZiweiResponsePlan` is generalized:

```ts
export interface ResponsePlan<D extends string> {
  subjectLabel?: string;
  timeBasis?: string; // Ziwei/Bazi only; Liuyao plans omit this
  chartArtifact?: unknown;
  domains?: Partial<Record<D, { evidenceIds: string[] }>>;
  actions?: EvidenceLinkedAction[];
  disclaimer?: string;
  claims?: string[];
}

export function validateResponsePlan<D extends string>(
  plan: ResponsePlan<D>,
  requiredDomains: readonly D[],
  validEvidenceIds: Iterable<string>,
): ResponseContractResult;

export function validateZiweiResponsePlan(plan: ResponsePlan<ZiweiDomain>, validEvidenceIds: Iterable<string>) {
  return validateResponsePlan(plan, ZIWEI_REQUIRED_DOMAINS, validEvidenceIds);
}
export function validateBaziResponsePlan(plan: ResponsePlan<BaziDomain>, validEvidenceIds: Iterable<string>) {
  return validateResponsePlan(plan, BAZI_REQUIRED_DOMAINS, validEvidenceIds);
}
export function validateLiuyaoResponsePlan(plan: ResponsePlan<LiuyaoDomain>, validEvidenceIds: Iterable<string>) {
  return validateResponsePlan(plan, LIUYAO_REQUIRED_DOMAINS, validEvidenceIds);
}
```

`validateZiweiResponsePlan`'s exported name and observable behavior are unchanged for existing callers; `validateZiweiToolSequence` and `HUMAN_REVIEW_RUBRIC`/`passesHumanReview` are untouched (out of scope — they don't reference per-system domains).

### `src/tools/profile.ts`

`interpretationBrief` field renamed to `overview` in the Ziwei branch (`safeZiweiExtra(() => createZiweiInterpretationBrief(...))`, function call unchanged, just the response key). A new Bazi branch is added alongside the existing `viewModel` one:

```ts
...(input.system === "bazi" ? {
  viewModel: safeZiweiExtra(() => createBaziViewModel(result.rawProfile)),
  overview: safeZiweiExtra(() => createBaziInterpretationBrief(result.rawProfile, input.gender, input.subjectName)),
} : {}),
```

(reusing the existing `safeZiweiExtra` helper — its name stays as-is per the file's existing convention of a generically-named "don't fail the primary result on a malformed extra" wrapper, even though it's no longer Ziwei-only; renaming it is a tiny, unrelated cleanup left out of this diff unless the implementer judges it free to fold in.)

### `src/tools/liuyao.ts`

`calculateLiuyao()`'s `enrichedResult` gains `overview: createLiuyaoInterpretationBrief(result.rawProfile, input.subjectName)` alongside the existing `viewModel`. `castLiuyaoWithRandom()` needs no change — it already spreads `calculateLiuyao()`'s full response.

### `src/policies/conversation-policy.ts`

`INTERPRETATION_RULE`'s per-system domain sentence is reworded from restating the list inline to pointing at the data:

> "For Bazi and Ziwei, cover every domain listed in the result's `overview.requiredDomains`, using its `sections[].evidence` as your factual basis for each. For Liuyao, address every section in `overview.sections` — World/Response, changing lines, hexagram transformation, and (when its `candidateLines` list is non-empty) the candidate application line — tied to the confirmed question."

The rest of `INTERPRETATION_RULE` (evidence-before-interpretation structure, brightness-label rule, three-action closing, follow-up handling, disclaimer framing) is unchanged.

## Testing approach

- `test/bazi-brief.test.ts` (new), `test/liuyao-brief.test.ts` (new): mirror `test/ziwei-brief.test.ts`'s structure — valid rawProfile → expected sections/evidence/domain coverage; missing/malformed required data → throws with a clear message.
- `test/liuyao-brief.test.ts` additionally covers the application-line keyword matcher: a question matching a keyword category → non-empty `candidateLines` and a `note` naming the matched category; a question matching nothing → empty `candidateLines` with the same disclaiming `note`, section still present.
- `test/ziwei-brief.test.ts`: update for the renamed `anchor` evidence field and `kind: "ziwei-overview"`; behavior otherwise unchanged.
- `test/profile.test.ts`: replace `interpretationBrief` assertions with `overview`; add a Bazi `overview` case asserting all five `BAZI_REQUIRED_DOMAINS` are present.
- `test/e2e-three-systems.test.ts`: update the existing `profile.interpretationBrief.requiredDomains` assertion to `profile.overview.requiredDomains`; add equivalent assertions for Bazi and Liuyao.
- The Liuyao tool test file covering `cast_liuyao`/`calculate_liuyao_chart` gains `overview` assertions equivalent to the above.
- `test/conversation-quality.test.ts`: add Bazi and Liuyao response-plan scenarios (one passing, one failing each of missing-domain-evidence / wrong-action-count / forbidden-certainty-claim) alongside the existing Ziwei ones, using the new `validateBaziResponsePlan`/`validateLiuyaoResponsePlan`.
- Docs: `docs/architecture.md` (if it documents `interpretationBrief` as a Ziwei-only field, update to describe `overview` for all three systems).

## Self-review

- **Placeholder scan**: no TBD/TODO. The application-line keyword table's exact phrase list is illustrative in this spec, not exhaustive — the implementation plan should treat "finalize the Vietnamese keyword table" as a concrete task, not leave it implicit.
- **Internal consistency**: all three systems share one field name (`overview`) and one generic envelope type (`Overview<D>`); the per-system domain vocabularies differ by design (Decision 5 explicitly breaks Liuyao from the life-domain pattern) and that's stated up front rather than papered over.
- **Scope check**: this spec covers the `overview` tool-response data, the policy-prose update, and the response-contract generalization (per the user's explicit decision to include it here) — one cohesive change to review and implement together, not multiple independent features bundled by accident.
- **Ambiguity check**: the Liuyao application-line keyword table is the one place with a genuine judgment call (what counts as a "match"); the design resolves the ambiguity about *authority* (never authoritative, always disclosed, never silently omitted) but leaves the exact keyword list as an implementation detail to be filled in against real question examples, not a hidden assumption.

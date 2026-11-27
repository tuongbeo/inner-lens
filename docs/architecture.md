# Inner Lens architecture

## MVP boundary

Inner Lens is one stateless Cloudflare Worker serving an MCP endpoint for self-discovery conversations in ChatGPT. It calculates structured source data; ChatGPT turns that data into careful, reflective language. The MVP has no calculator microservices or secondary methodology service.

The server does not call an LLM, retain user profiles, create accounts, or persist conversation history.

## Request flow

```text
ChatGPT → MCP transport → tool input validation → InsightService → CalculatorPort → structured fact result → ChatGPT
                                                                                                      ↓
validated report widget ← validate_interpretation_report ← Skill reasoning ← prepare_interpretation ← canonicalResult
```

`CalculatorPort` is the migration seam. Extracted calculation modules must depend only on their explicit input and return data; they must not import MCP, Express, storage, or user-session code.

For the two Liuyao tools, the Streamable HTTP transport wraps parsed request-message dispatch with a narrow preflight that reuses the same exported strict request schemas as the tool callbacks. Invalid Liuyao arguments are answered through the transport as a JSON-RPC success response containing the production-validated `LIUYAO_INVALID_INPUT` tool result, before the MCP SDK can serialize its own validation details. Valid calls, other tools, initialization, tool listing, notifications, headers, sessions, and batch dispatch remain on their existing SDK paths.

## Modules

| Module | Responsibility | Stateful? |
| --- | --- | --- |
| `src/server` | MCP registration and transport | No |
| `src/tools` | Tool input schemas and user-safe errors | No |
| `src/core` | Product contracts and use cases | No |
| `src/calculators` | Deterministic metaphysics calculations | No |
| `src/time` | Confirmation-bound civil/solar normalization and boundary audits | No |
| `src/presentation` | Non-canonical chart view models plus authoritative validated-report/facts-only rendering | No |

## Embedded chart UI (Phase 1)

The chart widget (`ui://widget/inner-lens-chart.html`, MIME `text/html+skybridge`, CSP `connect_domains: []`, `resource_domains: []`) is built from `src/ui` (TypeScript plus `styles.css`, bundled by esbuild as a self-contained `iife`) into `src/presentation/generated/chart-app-html.ts`. Rules:

- After any change in `src/ui`, run `npm run generate:chart-app` (writes the generated file). `npm run check:chart-app` fails when the generated file is stale; it and `typecheck:ui` (`tsconfig.ui.json`) are part of `check:conformance`.
- Display-only data goes in tool-result `_meta.chartPresentation` (built by `src/presentation/chart-presentation.ts`), at most 256 KB UTF-8 of `JSON.stringify` per channel. When `_meta.chartPresentation` exceeds that cap, `chartPresentationMeta` returns `undefined`, so the result carries no `_meta` and the widget falls back to the legacy rendering (no element tags, no Không Vong marks). Phase 1 adds nothing to `structuredContent` or `content` beyond translated names for `yearlyMutagens`.
- The widget makes no network requests, uses no `eval`, `innerHTML`, external fonts or `url(`; all user text goes through `textContent`. Layout never depends on `maxHeight`, `innerHeight` or `100vh`.
- Liuyao changed hexagram: only moving lines carry Najia/Six Relations; static lines show a dash. The full changed column (derived server-side via `assignNajia`) is Phase 1b. Relations (`palace.relations`) are Phase 2.
- Phase 1 e2e (`npm run test:chart-app:e2e`) loads the widget via `page.setContent`, not through the Worker, and is not yet wired into CI. Real Worker serving is verified by the owner on a preview build per `docs/research/chart-ui-phase1-acceptance.md`.
- Merging to `main` auto-deploys to the production Worker (Workers Builds). Do not merge before the owner completes that acceptance on a preview build.

## MVP tools

- `confirm_birth_details` and `generate_personal_profile`: confirm normalized inputs, then calculate canonical Bazi or Ziwei profiles.
- `confirm_casting_details`, `cast_liuyao`, and `calculate_liuyao_chart`: confirm a randomized cast or calculate supplied lines against one confirmed question.
- `get_bazi_life_cycle_context` and `get_bazi_compatibility_context`: derive bounded follow-up facts from exact canonical Bazi results already present in the conversation.
- `export_chart_widget` and `export_ziwei_chart`: render portable, script-free chart output from exact current-conversation results.
- `get_cross_method_overlap`: reports shared evidence domains without classifying, voting, or synthesizing conclusions.
- `prepare_interpretation`: accepts only an exact current-conversation `canonicalResult` projection plus an explicit compatible reading contract, then returns canonical evidence, unavailable capability states, and a report-v2 scaffold.
- `validate_interpretation_report`: re-derives the authoritative context, accepts literal attempt 1 or 2, and returns either a validated report, one-repair instructions, or a deterministic calculated-facts-only fallback. It alone owns the report widget template.
- `get_service_capabilities`: exposes active scope and calculation limitations safely.

Future tools may add richer, explicitly sourced context. They should never expose a deterministic compatibility or fate score.

## Product language

Tools return information for self-reflection. They must never frame output as certain prediction, diagnosis, professional advice, or a guarantee about relationships, health, finances, or outcomes.

## OMDS boundary

OMDS standardizes calculated fact identities, provenance, school declarations, and reasoning procedure.
It does not contain prewritten interpretations, embeddings, user cases, outcome labels, or probability scores.

The complete reasoning chain is:

```text
explicit input → deterministic fact → canonical ID → Skill-selected method card → ChatGPT reasoning
```

The executable calculator boundary ends at the canonical fact result. Liuyao calculators and MCP tools do not select, embed, or return method cards or source methodology. The canonical core contains explicit request context, calculated facts, calculation conventions, display data, and provenance; the tool layer may add non-authoritative view models, evidence-addressable overview guidance, input-confidence metadata, and conversation policy for ChatGPT. Calculator display labels come from a calculator-safe immutable table generated by the pinned YiGram importer. Before enrichment, every calculator reading passes the strict calculator-safe Zod contract. Errors use only two allowlisted code/message pairs, with `content` bound exactly to the validated error payload; raw exceptions and invalid input are never echoed, including when malformed arguments would otherwise fail MCP SDK pre-callback validation. A descriptor preflight rejects cycles, accessors, symbols, non-enumerable properties, custom prototypes, and non-dense arrays before Zod traverses the value; the core success contract then enforces exact keys, scalar domains, nullability, fixed lengths, canonical ID domains, pinned hexagram/display bindings, and provenance. Timed readings reuse the Ganzhi calculator's authoritative casting-instant/IANA validator and recompute Ganzhi, Six Spirits, void branches, and independent strength states; timeless readings require those time-dependent facts to remain absent. The combined OMDS method-card catalog is unreachable from the Liuyao calculator and actual Worker runtime import graphs, and every JavaScript chunk emitted by the dry-run Worker build is checked for method-card IDs and methodology-source paths.

The reviewed OMDS method-card material is packaged for ChatGPT-side reasoning through three generated interpretation Skills: Liuyao, Bazi, and Ziwei. Their v2 flow preserves confirmation semantics, passes only the exact nested current-conversation `canonicalResult` into preparation, drafts report v2 from the complete ordered method pack (a card the release does not activate appears there header-only, with no workflow), and permits at most one validator-directed repair before accepting the authoritative report or facts-only widget. A fourth, separately reviewed synthesis Skill compares two or three already validated, distinct-system reports from the same conversation without voting, scoring, or fabricating a cross-method report v2. These Skills are release-package content, not Worker runtime modules.

## Runtime interpretation pipeline and capability status

The active shared pipeline uses `inner-lens.interpretation-report.v2`, an explicit reading contract, canonical evidence indexing, method activation records, a prose-free runtime validation manifest, and compatibility manifest v4. Version 1 reports remain historical fixtures only; the generated Skill entrypoints now use the v2 runtime boundary. Preparation returns both a canonical `calculationDigest` for the report header and a distinct `preparedContextDigest` binding the reading contract, selected school, evidence, method plan, temporal availability, and compatibility bundle; the validator accepts only the latter as its prepared-context identity.

The intended release flow is:

```text
confirmed request → canonical calculation → prepare_interpretation → ChatGPT reasoning in the selected Skill → validate_interpretation_report → authoritative report widget → claim-ID-only ChatGPT summary

The calculation digest identifies only the canonical calculation facts. Bazi keeps those facts and the digest pinned to the Zi Ping calculation convention while an active same-system reading-contract school independently selects the method plan and report header. Validation recomputes preparation and binds that school and contract separately, so equal calculation digests cannot authorize cross-school report replay.
```

`prepare_interpretation` selects one declared school profile, derives canonical evidence and obligations, preserves method and temporal availability, and returns an exact report scaffold. `validate_interpretation_report` re-derives that context, verifies v2 evidence, claim-rule ownership, typed safety, and obligations, and implements literal attempt 1/2 responses. The Worker remains stateless: generated Skills, not server memory, enforce one repair maximum. The authoritative `ui://widget/inner-lens-report.html` resource renders only a validated report or deterministic facts-only fallback and does not derive meanings from display fields or canonical labels. Calculation tools retain the separate chart widget template.

The pipeline is registered and locally testable, but rich interpretation is still capability-gated. Every production method card and every system-specific temporal schema remains unavailable pending Plans 3 and 4, so current successful validation can produce only an honest limitations-only report; invalid candidates fall back to calculated facts. Local repository tests do not prove deployment, plugin/App installation, selected-App invocation, or ChatGPT acceptance. Those remain release gates owned by later work.

## Responsibility boundaries

| Layer | Owns | Must not own |
| --- | --- | --- |
| Calculator | Deterministic, versioned facts derived from explicit inputs behind `CalculatorPort`; calculator-library provenance; non-canonical display labels | Method-card selection, school mixing, interpretations, user-session state, or generated combined method catalogs |
| OMDS registry | Canonical identity, aliases, artifact type, review status, source provenance, and explicit school declarations | Calculating a chart, selecting a conclusion, narrative interpretations, or user data |
| Method card | One school's executable reasoning procedure, prerequisites, counterchecks, unavailable states, output sections, and prohibited inferences | New calculated facts, hidden school overrides, cross-school synthesis, outcome scores, or user-text moderation |
| Skill | ChatGPT-side method-pack selection, ordered application of cards, evidence labeling, conflict disclosure, and response constraints | Recalculating canonical facts, silently activating another school, persistence, or server-side model calls |
| ChatGPT | Synthesis of supplied facts and selected method procedures into natural-language reflection, including clarification and uncertainty | Claiming calculator authority, inventing missing facts or mappings, deterministic prediction, diagnosis, or professional-advice substitution |

Method safety and canonical completeness are build-time conformance gates. Strict, author-declared typed policy is the sole semantic authority for each method card's required safety categories, protected claims, and methodology actions. Workflow, source, user, and report prose is never classified to infer safety meaning; deterministic safety wording in generated OMDS and Skills is rendered from the typed policy and checked for fidelity. The earlier free-text English clause parser was deleted from the active build path and is superseded by the typed-policy design; historical parser plans and designs describe only that abandoned approach.

Typed ownership resolves schools, method cards, disputes, method concepts, and calculated facts through explicit same-system relationships. Each method card must occur exactly once in its exact school's primary or optional declarations, and any school prerequisite must equal that card's own school. Validation accepts only safe typed structures and fails closed on malformed policy data. These gates do not inspect user messages, moderate runtime conversations, or become a second interpretation engine. The Worker and every calculator import graph remain independent of method-card catalogs and typed safety-policy rendering.

The deployed architecture remains one stateless Worker with internal modules. It has no server-side LLM or OpenAI API client, vector database or embeddings, database, interpretation or case corpus, storage, session state, or calculator/methodology microservices.

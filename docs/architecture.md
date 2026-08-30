# Inner Lens architecture

## MVP boundary

Inner Lens is a stateless MCP server for self-discovery conversations in ChatGPT. It calculates structured source data; ChatGPT turns that data into careful, reflective language.

The server does not call an LLM, retain user profiles, create accounts, or persist conversation history.

## Request flow

```text
ChatGPT → clarification/confirmation → MCP tool → input validation → InsightService → CalculatorPort implementation → src/time + deterministic chart calculation → structured result + interpretation policy → ChatGPT reflection
```

`CalculatorPort` is the migration seam. Extracted calculation modules must depend only on their explicit input and return data; they must not import MCP, Express, storage, or user-session code.

`src/time` is a request-independent time-normalization subsystem consumed inside each `CalculatorPort` implementation after tool validation and `InsightService` dispatch. It resolves IANA timezone/DST semantics, applies the selected civil, local-mean-solar, or apparent-solar basis, and records boundary sensitivity. It has no HTTP, storage, live/network geocoding, or interpretation responsibility; it does include an offline, bundled Vietnam place-name lookup and the confirmation-token codec that gates birth/casting confirmation, both disclosed to and confirmable by the user rather than applied silently.

## Modules

| Module | Responsibility | Stateful? |
| --- | --- | --- |
| `src/server` | MCP registration and transport | No |
| `src/tools` | Tool input schemas and user-safe errors | No |
| `src/time` | IANA/DST resolution, solar-time normalization, and traditional day-boundary audit | No |
| `src/core` | Product contracts and use cases | No |
| `src/calculators` | Deterministic metaphysics calculations | No |
| `src/policies` | Subject isolation, clarification, evidence, and interpretation contract | No |

## MVP tools

- `confirm_birth_details`: previews the resolved time basis (civil vs. apparent-solar) and, when a birthplace resolves against the bundled Vietnam province/city table, its coordinates; defaults to apparent-solar whenever a longitude is available (civil otherwise), and returns a confirmation summary plus a short-lived token bound to whichever basis is actually in effect.
- `confirm_casting_details`: the same preview and token flow for a Liuyao casting time.
- `generate_personal_profile`: Bazi and Ziwei are active; requires the exact `confirmationToken` from a matching `confirm_birth_details` call.
- `cast_liuyao`: creates a new three-coin cast for one confirmed question; requires the exact `confirmationToken` from a matching `confirm_casting_details` call.
- `calculate_liuyao_chart`: converts six supplied line values into primary and changed hexagrams.
- `export_chart_widget`: renders supplied structured chart data as a script-free SVG.
- `get_bazi_life_cycle_context`: returns active-decade and annual-pillar data from a Bazi raw profile.
- `get_bazi_compatibility_context`: returns day/month branch structure from two Bazi raw profiles.
- `get_service_capabilities`: exposes active and planned scope safely.
- `get_cross_method_overlap`: takes the exact `overview` payloads already returned for two or more methods (Bazi, Ziwei, Liuyao) in this conversation and returns which common domains have structural evidence from more than one method. It never classifies a domain as convergent, complementary, or conflicting — ChatGPT must state that judgment itself.

Future tools may add richer, explicitly sourced context. They should never expose a deterministic compatibility or fate score.

## Context boundary

The MCP server is stateless, but stateless transport alone does not control context already available to the host model. `src/policies/conversation-policy.ts` therefore tells ChatGPT to use only current-conversation user messages and current-conversation Inner Lens results, labels the subject in each calculation result, and forbids saved memories, prior chats, project history, and cross-subject assumptions.

This is an app-level behavior contract. Host-level guarantees require a Temporary Chat or disabled ChatGPT Memory because an MCP server cannot change account-level host settings.

## Product language

Tools return information for self-reflection. They must never frame output as certain prediction, diagnosis, professional advice, or a guarantee about relationships, health, finances, or outcomes.

## Ziwei presentation and interpretation pipeline

```text
confirmed input → deterministic Ziwei raw profile → validated 12-palace view model
                                                ↘ evidence-addressable brief
view model → typed, script-free SVG + complete text alternative → host display
brief + raw facts → conditional host prose → exactly three evidence-linked actions
```

The raw profile is the only source of chart facts. The view model and normalized brief are deterministic presentation data; they do not add traditional claims. The host creates prose, clearly distinguishes facts from interpretation, and treats any mechanism without a cited corpus rule as not yet sourced. The server remains stateless and uses only the exact result supplied in the current conversation.

The supported UI fallback is a portable SVG with accessible title/description and a complete text alternative. Native ChatGPT component registration remains subject to the compatibility gate in [the UI ADR](architecture/adr-ziwei-chatgpt-ui.md); inability to render a component must never cause silent chart omission. No remote assets, persistence, or external interpretation service are part of this path.

# Inner Lens architecture

## MVP boundary

Inner Lens is one stateless Cloudflare Worker serving an MCP endpoint for self-discovery conversations in ChatGPT. It calculates structured source data; ChatGPT turns that data into careful, reflective language. The MVP has no calculator microservices or secondary methodology service.

The server does not call an LLM, retain user profiles, create accounts, or persist conversation history.

## Request flow

```text
ChatGPT → MCP tool → input validation → InsightService → CalculatorPort → structured fact result → ChatGPT
```

`CalculatorPort` is the migration seam. Extracted calculation modules must depend only on their explicit input and return data; they must not import MCP, Express, storage, or user-session code.

## Modules

| Module | Responsibility | Stateful? |
| --- | --- | --- |
| `src/server` | MCP registration and transport | No |
| `src/tools` | Tool input schemas and user-safe errors | No |
| `src/core` | Product contracts and use cases | No |
| `src/calculators` | Deterministic metaphysics calculations | No |

## MVP tools

- `generate_personal_profile`: Bazi and Ziwei are active.
- `get_bazi_life_cycle_context`: returns active-decade and annual-pillar data from a Bazi raw profile.
- `get_bazi_compatibility_context`: returns day/month branch structure from two Bazi raw profiles.
- `get_service_capabilities`: exposes active and planned scope safely.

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

The executable calculator boundary ends at the canonical fact result. Liuyao calculators and MCP tools do not select, embed, or return method cards, their workflows, or source methodology; `structuredContent` contains only explicit request context, calculated facts, calculation conventions, display data, and provenance. The reviewed OMDS method cards are development artifacts at this stage. Plan 4 packages them into Skills for ChatGPT-side selection and reasoning; that Skill and plugin work is not yet implemented by the Liuyao pilot.

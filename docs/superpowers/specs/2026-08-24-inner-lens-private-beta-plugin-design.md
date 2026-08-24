# Inner Lens Private Beta ChatGPT Plugin Design

**Date:** 2026-08-24  
**Status:** Approved for implementation  
**Target:** Private beta on `https://inner.lens.io.vn/mcp`

## 1. Summary

Inner Lens will be packaged as a ChatGPT Plugin with three supported systems:

- Bazi personal profile and reflective context
- Ziwei personal profile
- Liuyao event/decision hexagram casting

The product uses the **A3 extended hybrid** presentation: a concise profile card, a deterministic full chart, and deterministic PNG export. Calculation results remain structured MCP data so ChatGPT can explain them conversationally, while a shared React widget renders the exact chart without asking the model to reproduce chart geometry.

The private beta is stateless. It has no account database, does not persist birth or question data, and does not make predictive, medical, financial, legal, or professional guarantees.

## 2. Goals and non-goals

### Goals

1. Package the existing Cloudflare MCP server as an installable ChatGPT Plugin.
2. Preserve the existing Bazi and Ziwei calculators behind stable structured contracts.
3. Selectively port and harden Liuyao from `tuongbeo/mcp-tianji` commit `96a427993bdc369a2e54a25832d497181c92450a`.
4. Cast Liuyao automatically in the server using the traditional three-coin distribution.
5. Render Bazi, Ziwei, and Liuyao charts deterministically in a shared UI shell.
6. Export the exact rendered chart as PNG without an image-generation model.
7. Verify calculator correctness, MCP behavior, Plugin packaging, and Developer Mode installation before beta release.

### Non-goals for this phase

- A manual six-line input in the public MCP schema
- A coin-toss animation or interactive casting UI
- User accounts, saved readings, analytics profiles, billing, or a database
- Public Plugin directory submission
- Decorative GPT-generated artwork
- Replacing calculator output with LLM-generated chart content

## 3. Product and architecture decision

The Plugin uses the **react-widget** archetype with decoupled calculation and rendering boundaries:

1. MCP tools calculate and return authoritative structured data.
2. The calculating profile/Liuyao tool attaches one MCP Apps UI resource that renders the exact returned data in a sandboxed React widget; there is no separate model-mediated render round trip.
3. The model interprets the structured result and uses reflective, non-deterministic language only for narrative guidance.

```mermaid
flowchart TD
    U["User in ChatGPT"] --> S["Plugin skill"]
    S --> M["Inner Lens MCP Worker"]
    M --> C["Bazi / Ziwei / Liuyao calculators"]
    C --> R["Structured result"]
    R --> W["Shared chart widget"]
    R --> N["Reflective narrative"]
    W --> P["PNG export"]
```

The Cloudflare Worker continues to expose `/mcp`. The implementation adds a bundled Plugin skill and an MCP Apps resource while preserving calculator code as framework-independent TypeScript.

Planned repository boundaries:

| Area | Responsibility |
|---|---|
| `src/calculators/` | Pure or dependency-injected calculation logic |
| `src/core/` | Contracts, calendar context, services, wording policy |
| `src/server/` and `src/tools/` | MCP registration, schemas, annotations, error mapping |
| `src/data/` | Reviewed static Liuyao hexagram data |
| `web/` | React chart widget and deterministic PNG exporter |
| `skills/inner-lens/` | Plugin instructions and one-cast-per-request policy |
| `.codex-plugin/` | Plugin manifest and packaged metadata |
| `test/` | Unit, exhaustive, contract, UI, and export verification |

## 4. MCP tool contract

Existing Bazi tools remain available. Ziwei continues through the personal-profile tool. Liuyao is deliberately separate because it describes a cast event, not a birth profile.

| Tool | UI | Determinism | Key annotations | Purpose |
|---|---|---|---|---|
| `get_service_capabilities` | None | Deterministic | read-only, idempotent | Discover supported systems and conventions |
| `generate_personal_profile` | Shared chart widget | Deterministic | read-only, idempotent | Calculate Bazi or Ziwei profile data |
| `get_bazi_life_cycle_context` | None | Deterministic | read-only, idempotent | Calculate Bazi time-context data |
| `get_bazi_compatibility_context` | None | Deterministic | read-only, idempotent | Compare two Bazi profiles |
| `cast_liuyao_hexagram` | Shared chart widget | Stochastic | read-only, non-destructive, closed-world, non-idempotent | Cast and calculate one Liuyao hexagram |

Every tool defines JSON Schema input and output. Data rendered by the widget is returned in `structuredContent`; concise human-readable content remains available for clients that do not render the UI.

`cast_liuyao_hexagram` has this public input:

- `question`: required, a focused question or decision context
- `timezone`: required IANA timezone for the casting location
- `castAt`: optional ISO 8601 instant; defaults to the server invocation instant and is always returned explicitly

The public tool does not accept precomputed lines, coins, or random seeds. The calculation core accepts six line values internally so it can be tested exhaustively and reused by a future manual-entry feature.

The Liuyao result includes:

- original and changed hexagram identifiers, names, trigrams, and line patterns
- six lines ordered bottom-to-top
- moving-line flags, Najia, six relatives, six spirits, Shi/Ying positions, palace, void branches, strength context, and calendar context
- a casting audit with method, coin convention, six rounds of three coin values, line sums, ordering convention, timezone, and cast time
- versioned calculator and convention identifiers

The Plugin skill instructs ChatGPT to invoke `cast_liuyao_hexagram` once per user request. A second cast is allowed only when the user explicitly asks to cast again. Transport retries must not be presented as a new reading; the UI and response display the returned audit identifier.

## 5. Liuyao casting and correctness

### Casting convention

For each of six rounds, the server tosses three independent virtual coins simultaneously. Each coin contributes yin `2` or yang `3`:

| Sum | Line | State | Probability |
|---:|---|---|---:|
| 6 | broken | old yin, moving | 1/8 |
| 7 | solid | young yang, stable | 3/8 |
| 8 | broken | young yin, stable | 3/8 |
| 9 | solid | old yang, moving | 1/8 |

Rounds are appended bottom-to-top. Moving 6 changes to yang; moving 9 changes to yin.

Production entropy uses `crypto.getRandomValues`. `Math.random` is prohibited. The caster fails closed if cryptographic randomness is unavailable. Randomness is injected behind a small interface so tests can supply deterministic bytes.

### Selective port from `mcp-tianji`

The following concepts are ported and reviewed rather than copied blindly:

- the 64-entry `HEXAGRAM_DATA` table
- Eight-Palace (Bát cung) classification and its cross-checking algorithm
- Shi/Ying, Najia, six relatives, six spirits, void branches, strength, and changed-hexagram calculations

The old handler's uniform selection from `[6, 7, 8, 9]` is removed because it gives the wrong line probabilities. The approximate fixed-date month-branch calculation is also removed.

### Shared calendar context

Liuyao reuses only a new shared `ChineseCalendarContextService` backed by `lunar-typescript`. It derives the local casting date, day Ganzhi, month branch, solar-term context, and void branches from the cast instant and IANA timezone. Because the pinned library expresses JieQi instants in Beijing time, the service compares month boundaries in `Asia/Shanghai` and converts the same astronomical instant back to the casting-location timezone; it does not reinterpret a local wall clock as Beijing time.

It does not call `BaziCalculator`, does not apply birth-time true-solar correction, and does not reuse Ziwei's `iztro` chart calculation. Bazi, Ziwei, and Liuyao share contracts, calendar primitives where semantically valid, UI shell, and export infrastructure—not domain formulas.

## 6. Hybrid profile card and deterministic chart UI

One UI resource receives a versioned discriminated result and selects a renderer:

- `BaziChart`: profile summary plus four pillars, an explicitly unweighted visible-element distribution, useful structured context, and timing sections. It does not present that count as elemental strength or a favorable-element judgment.
- `ZiweiChart`: profile summary plus the deterministic 12-palace layout and star data
- `LiuyaoChart`: question and cast time, original/changed hexagrams, six aligned lines, moving indicators, and calculated annotations

The widget is read-only for the private beta. It does not cast coins. The chart contains an `Export PNG` action that serializes the deterministic SVG chart, draws it to a correctly scaled canvas, and emits a PNG. The exporter uses embedded styles, pinned Noto Sans SC regional files, and a generated GNU Unifont fallback subset covering all calculator/UI/library Han glyphs; it makes no external asset request. System fonts remain only a last display fallback for arbitrary user text outside the supported glyph set. The bundled fonts are used for export so supported structured input and the pinned renderer produce stable geometry and pixels.

If `window.openai.uploadFile(..., { library: true })` is available, an explicit user action may save the PNG to ChatGPT File Library. Otherwise, the widget provides a local download. The export path is feature-detected so chart rendering still works in generic MCP Apps hosts.

The UI uses the MCP Apps bridge as the primary integration. `window.openai` is used only for documented optional host capabilities. UI state is local and does not duplicate authoritative calculator state.

## 7. Safety, privacy, and wording

- The Worker is stateless and stores no readings.
- Request bodies, questions, birth data, coordinates, and complete tool results are excluded from application logs and analytics.
- Existing optional birth-place/longitude inputs remain beta-compatible for Bazi calculation but are never geocoded, persisted, or echoed unnecessarily. They will be removed or further minimized before public submission unless accuracy evidence requires them.
- Errors contain safe validation detail, not stack traces or private input values.
- Explanations use possibilities, patterns, and prompts for reflection. They do not claim certainty or replace professional advice.
- Medical, financial, legal, employment, and relationship outcomes are never guaranteed or prescribed.
- Every rendered chart labels the system, convention version, and calculation time/source context needed to reproduce deterministic portions.

## 8. Error handling

Input validation rejects malformed dates, impossible birth values, unsupported systems, invalid IANA timezones, and overlong questions before calculation. Calendar-conversion errors, missing entropy, and invalid static data return structured MCP errors with a stable error code and user-safe recovery guidance.

The server never silently substitutes a timezone or generates a second Liuyao cast after a calculation error. Renderer failure does not invalidate `structuredContent`; ChatGPT can still explain the result and the UI can offer a retry of rendering without recasting.

## 9. Verification strategy

### Calculator tests

- Preserve existing Bazi and Ziwei regression tests.
- Verify all eight three-coin combinations produce the `1:3:3:1` mapping to 6/7/8/9.
- Exhaust all `4^6 = 4096` Liuyao line combinations for valid original and changed patterns.
- Verify all 64 hexagrams, palace classification cross-checks, Shi/Ying positions, Najia, relatives, spirits, void branches, and moving-line transformations.
- Add golden cases imported from `mcp-tianji` and independently hand-checked fixtures.
- Test timezone, local-midnight, DST, JieQi, month-branch, and year-boundary behavior.
- Assert production code has no `Math.random` casting path.

### Contract and Plugin tests

- Validate every MCP input/output against its JSON Schema.
- Assert tool annotations, UI resource URI, CSP, and `structuredContent` shape.
- Assert one tool result can render without narrative text.
- Verify malformed input and RNG failure return stable structured errors.
- Verify Plugin manifest, bundled skill discovery, and connection metadata.

### UI and export tests

- Component tests for all three result discriminators.
- Golden SVG snapshots for Bazi, Ziwei, and Liuyao.
- PNG export checks for MIME type, non-empty bytes, dimensions, scale, CJK text placement, and identical output for identical structured data in the pinned runtime.
- Responsive checks at narrow and wide ChatGPT widget sizes.
- Accessibility checks for labels, focus order, contrast, and text alternatives.

### End-to-end release checks

1. Run unit, contract, UI, and export suites.
2. Exercise the deployed Worker with MCP Inspector.
3. Install the private Plugin package in ChatGPT Developer Mode.
4. Test Bazi, Ziwei, and one Liuyao cast end-to-end.
5. Confirm a reconnect/re-render does not recast Liuyao.
6. Export and open each PNG.
7. Confirm no private input appears in Cloudflare logs.

## 10. Packaging and deployment

The repository remains the source of truth and deploys through the existing Cloudflare Worker workflow.

- `.codex-plugin/plugin.json` identifies the Inner Lens Plugin.
- `skills/inner-lens/SKILL.md` defines trigger phrases, data requirements, safety language, UI use, and the one-cast rule.
- `.mcp.json` describes the MCP endpoint used by the package.
- The developer-specific `.app.json` connection snapshot is created after registering the deployed endpoint and is not treated as shared secret material.
- The built widget assets are served from the Worker with a restrictive CSP and no third-party runtime dependency.

Private beta release is accepted when:

1. All tests and end-to-end checks above pass.
2. Bazi and Ziwei regression behavior remains compatible.
3. Liuyao uses cryptographic three-coin casting and returns a complete audit.
4. Charts render deterministically and export valid PNG files.
5. The Plugin installs and invokes correctly in ChatGPT Developer Mode.
6. No raw private input is persisted or logged.

Public Plugin submission, public metadata, a privacy-policy page, domain verification, and formal review are a later release gate.

## 11. Main risks and mitigations

| Risk | Mitigation |
|---|---|
| Accidental Liuyao recast on retry | Mark tool non-idempotent, call once in skill, preserve result/audit in host state, retry rendering only |
| Calendar boundary disagreement | Pin dependency/convention versions and test timezone, JieQi, DST, midnight, and year boundaries |
| Ported formula or data defect | Selective port, independent fixtures, 64/4096 exhaustive tests, dual palace-algorithm cross-check |
| CJK text differs in PNG | Embed the pinned Noto/Unifont subset inside the exported SVG, use explicit dimensions, and run visual/golden export checks |
| Bundled widget exceeds Worker limits | Generate a source-derived rare-glyph subset, inline only required regional fonts, and gate the after-gzip Worker dry-run below 3 MB |
| UI failure hides data | Keep complete authoritative result in `structuredContent`; UI is a deterministic view only |
| Sensitive beta input in observability | Disable body/result logging and verify deployed logs before release |
| Reflective copy becomes predictive | Central wording policy, skill instructions, output review cases, and visible scope disclaimer |

## 12. Implementation sequence after approval

1. Write the detailed implementation plan and test matrix.
2. Add Liuyao contracts and failing casting/calculator tests.
3. Port and harden Liuyao data/calculation plus shared calendar context.
4. Register and contract-test `cast_liuyao_hexagram`.
5. Add the React MCP Apps widget and three deterministic renderers.
6. Add deterministic PNG export and host capability fallback.
7. Add Plugin skill/manifest packaging and privacy hardening.
8. Run full verification, deploy to the beta endpoint, and test in ChatGPT Developer Mode.

## References

- OpenAI Plugin concepts: <https://developers.openai.com/plugins/concepts/plugins>
- Building Plugins: <https://developers.openai.com/plugins/build/plugins>
- ChatGPT UI and MCP Apps bridge: <https://developers.openai.com/plugins/build/chatgpt-ui>
- Tool and UI metadata reference: <https://developers.openai.com/plugins/reference>
- Connect and test in ChatGPT: <https://developers.openai.com/plugins/deploy/connect-chatgpt>
- Plugin guidelines: <https://developers.openai.com/plugins/app-guidelines>

# Embedded ChatGPT chart UI implementation plan

## Decision summary

Inner Lens should add one read-only embedded chart application with three system-specific views: **Ziwei**, **Bazi**, and **Liuyao**. The MCP calculation tools remain the source of truth. The component only presents the exact structured result returned by the current tool call; it must not calculate a chart, infer missing fields, persist birth/casting details, or replace the existing SVG and plain-text fallbacks.

The first self-contained component is now implemented and covered by MCP descriptor/resource tests. Before production acceptance, recheck every OpenAI-specific field and MIME requirement against the live [MCP server guide](https://developers.openai.com/apps-sdk/build/mcp-server/), [custom UX guide](https://developers.openai.com/apps-sdk/build/custom-ux/), and [Apps SDK reference](https://developers.openai.com/apps-sdk/reference/). Those pages were not reachable from the 2026-08-29 development environment (HTTP 403), so actual rendering in the target ChatGPT private-beta client remains a release gate.

## User experience

### Shared shell

The component opens as an inline card and can expand when the host supports a larger display mode. It contains:

- an accessible title naming the chart system and subject label;
- a compact audit strip for local date/time, timezone, time basis, day-boundary convention, and material boundary changes;
- tabs or segmented navigation for `Tổng quan`, `Lá số`, `Dữ liệu`, and `Giải thích`;
- an always-available plain-text view and an export action for the existing self-contained SVG.

The visible statement that traditional interpretation is conditional, non-scientific, and not professional advice ships in the model's chat response (see `docs/architecture.md` and `docs/connect-chatgpt.md`), not as static copy inside the widget shell — the widget is read-only chart data, and duplicating the disclosure there only added visual clutter without adding a safety guarantee the response-contract check doesn't already enforce.

The first render must be useful without interaction. Buttons enhance exploration but cannot hide the complete chart from keyboard, narrow-width, reduced-motion, or non-component clients.

### Ziwei view

- Render the complete twelve-palace grid from the existing Ziwei view model.
- Preserve palace names, earthly branches, major/minor stars, mutagens, body/life markers, and central metadata exactly as returned.
- Selecting a palace opens a details panel without changing the underlying chart.
- At narrow widths, switch from the grid to an ordered palace list; do not shrink text until it becomes unreadable.
- Reuse the current SVG renderer for download/fallback, but render semantic HTML for interactive inspection.

### Bazi view

- Present four pillars in the traditional right-to-left visual order while retaining a logical DOM and explicit labels for year, month, day, and hour.
- Show heavenly stems, earthly branches, hidden stems, five-element data, and other facts only when present in `rawProfile`; missing advanced fields are labelled unavailable rather than inferred.
- Provide a distribution summary and evidence-linked reflection sections. Every interpretive statement must identify the chart facts used.
- Life-cycle and compatibility results are separate follow-up panels populated only by their dedicated tools; they are never reconstructed from the initial profile.

### Liuyao view

- Draw exactly six lines bottom-to-top and distinguish yin/yang and changing/static state without relying on color alone.
- Show the primary and changed hexagrams, question, time horizon, and casting-time audit when supplied.
- Clearly mark Na Jia, Six Relations, Six Spirits, strength, and void-branch analysis as unavailable until the calculator actually returns those fields.
- For a new cast, coin animation is optional presentation only. The server performs the unbiased cast first; the UI must never generate or reroll random values locally.

## Data and trust boundaries

### Canonical flow

1. ChatGPT gathers and confirms the required personal or casting details.
2. An existing MCP tool calculates the chart on the server.
3. The tool returns concise model-visible `content`, a versioned `structuredContent` view model for the component, and the existing portable fallback.
4. The host supplies the structured result to the embedded component.
5. The component renders locally and discards the result when its host lifecycle ends.

The component receives display-ready data, not undocumented calculator internals. Add a versioned discriminated union at the MCP/UI boundary:

```ts
type EmbeddedChart =
  | { schemaVersion: 1; system: "ziwei"; chart: ZiweiViewModel; audit: TimeAudit }
  | { schemaVersion: 1; system: "bazi"; chart: BaziChartViewModel; audit: TimeAudit }
  | { schemaVersion: 1; system: "liuyao"; chart: LiuyaoChartViewModel; audit?: TimeAudit };
```

Validate this payload both before returning it from the MCP server and when the component boots. Unknown versions or invalid data render the plain-text fallback and an error message; they must not partially render a potentially misleading chart.

### Model-visible versus component-only data

- Put facts needed for the model's response in structured content and concise text.
- Keep purely presentational state—selected tab, selected palace, expansion state—in component state only.
- Do not place secrets in tool results, component metadata, HTML, or browser bundles.
- Do not send birth data, questions, charts, or interaction telemetry to third-party services.
- Do not call a tool merely to switch tabs, select a palace, animate lines, or export already-returned data.

## Apps SDK integration seam

Keep OpenAI host-specific code in a small adapter so chart renderers remain testable in an ordinary browser. The intended integration requires:

1. a component resource containing bundled HTML, CSS, and JavaScript;
2. tool metadata linking each chart-producing tool to that resource;
3. resource metadata describing the component and declaring the narrowest content-security policy;
4. a bridge adapter that reads the current tool result and optionally stores non-sensitive presentation state;
5. plain HTML props for local Storybook/Vitest-style fixtures, independent of the ChatGPT bridge.

The implementation uses `ui://widget/inner-lens-chart.html`, `text/html+skybridge`, `openai/outputTemplate`, resource CSP metadata, and the `window.openai.toolOutput` bridge. These are still **production verification items**: record the official source URL, access date, SDK version, and an actual private-beta test before declaring the compatibility gate complete.

The initial component should require no external network access, fonts, images, analytics, or CDN assets. Bundle everything into the resource response. This makes the desired CSP effectively self-only and avoids disclosing chart data through subresource requests.

## Repository design

The current first release keeps its small self-contained component in `src/presentation/chart-app.ts`. If interactions or contracts grow, split it along the following boundaries:

```text
src/ui/contracts.ts                 # versioned, validated display contracts
src/ui/presenters/bazi.ts           # raw profile -> display model
src/ui/presenters/liuyao.ts         # tool result -> display model
src/ui/presenters/ziwei.ts          # reuse current Ziwei view model
src/ui/component/                   # framework-light HTML/CSS/TS application
src/ui/openai-adapter.ts            # only host-specific bridge access
src/ui/resource.ts                  # bundled component resource response
```

Prefer a small TypeScript component without a runtime framework for the first release. The charts are deterministic, the interaction model is modest, and avoiding a framework reduces bundle size and CSP complexity. Reassess only if focus management, virtualization, or component reuse becomes difficult.

Do not make the generic `export_chart_widget` the native UI contract. Attach a system-specific display payload to `generate_personal_profile`, `cast_liuyao`/`calculate_liuyao_chart`, and later follow-up tools. Keep `export_ziwei_chart` and the generic SVG exporter available for clients that do not support components.

## Accessibility and responsive requirements

- Meet WCAG 2.2 AA contrast and visible-focus requirements.
- Use headings, lists, tables, and buttons with native semantics; never encode meaning only in canvas pixels or color.
- Give each line, pillar, star, palace, and changing state a textual equivalent.
- Use roving focus only when the selected chart visualization truly behaves as a composite widget; otherwise prefer ordinary buttons and document flow.
- Respect `prefers-reduced-motion`; all animations are optional and skippable.
- Test at 320 CSS pixels, 200% zoom, keyboard-only, and with a screen reader.
- Keep Vietnamese terminology primary, with short translations/explanations on first use.

## Security and privacy review

- Escape all user-controlled labels and render them through text nodes, never raw HTML.
- Disallow inline event-handler strings, dynamic code evaluation, arbitrary URLs, and remote SVG references.
- Treat structured tool output as untrusted at the component boundary despite being server-produced.
- Keep the experience read-only. Any future action that changes external state needs separate tool annotations and explicit confirmation.
- Preserve the stateless service guarantee: no local-storage profile cache, cookies, IndexedDB chart archive, or server-side sessions.
- Log schema/version failures without logging the rejected payload.

## Delivery phases

### Phase 0 — official compatibility spike

- Re-read the three official pages linked above and record the exact integration contract.
- Build a minimal “hello chart” resource and read-only tool on a disposable branch.
- Verify inline rendering, tool-result delivery, CSP enforcement, reload behavior, mobile width, and non-component fallback in the actual ChatGPT client.
- Pin a compatible `@modelcontextprotocol/sdk` version rather than relying on the current broad range.

Exit gate: a checked-in compatibility note and automated descriptor/resource tests using verified field names.

### Phase 1 — contracts and static component

- Add versioned Zod schemas and display presenters for all three systems.
- Build fixture-driven static views, responsive layouts, error states, and accessibility tests.
- Include only chart facts; retain all interpretation policy in the existing conversation layer.

Exit gate: fixtures for Ziwei, Bazi, and Liuyao render completely without ChatGPT or network access.

### Phase 1 status (2026-10-04)

Implemented on branch `claude/zen-gauss-7hpy2e` per `docs/superpowers/specs/2026-10-04-chart-ui-fidelity-design.md` (the spec supersedes the generic phase list above for the chart UI): widget source in `src/ui`, generated bundle via `npm run generate:chart-app`, display data in `_meta.chartPresentation` (256 KB cap per channel). Phase 0 passed with owner waivers (spec section 8). **Pending, blocking merge:** real-ChatGPT acceptance on a preview build, `docs/research/chart-ui-phase1-acceptance.md`. Merging to `main` deploys to production, so do not merge first. Deferred: Liuyao full changed-hexagram column (Phase 1b), per-pillar Void for year/month/hour (Phase 1b, calculator), relations (Phase 2), Ziwei center-panel Han-character lunar date (follow-up), CI wiring of `test:chart-app:e2e` (follow-up, runners unavailable).

### Phase 2 — MCP integration

- Register the verified component resource.
- Link chart-producing tools to the component and return their validated display payloads.
- Preserve current textual/SVG output for unsupported clients.
- Add contract tests that reject mismatched system/version payloads.

Exit gate: MCP Inspector and HTTP tests prove correct descriptors, resource MIME/CSP metadata, payload shape, and fallback behavior.

### Phase 3 — private-beta acceptance

- Test fresh conversations for all three systems, ambiguous dates, both day-boundary conventions, solar-time rollover, invalid payloads, narrow layouts, keyboard use, and screen readers.
- Verify that one conversation or subject cannot leak into another.
- Capture reviewer screenshots using fictional fixtures only.

Exit gate: every scenario is recorded against a deployed version and the actual ChatGPT client.

## Test matrix

| Layer | Required checks |
| --- | --- |
| Presenter | deterministic mapping, no invented fields, locale labels, unknown-version rejection |
| Component unit | all fields visible, selection behavior, errors, reduced motion, safe escaping |
| Accessibility | automated axe-style checks plus keyboard and screen-reader manual checks |
| Responsive | 320/768/1280 widths, 200% zoom, long Vietnamese labels |
| MCP contract | tool metadata, resource response, structured payload, SVG/text fallback |
| Security | CSP, no remote requests, hostile labels, no persisted personal data |
| End to end | confirmed calculation through rendered component for all three systems |
| Isolation | new chat, temporary chat, two subjects, stale result, malformed result |

## Non-goals for the first native release

- editing birth/casting inputs inside the component;
- local chart calculation or random casting;
- predictive scores, compatibility ratings, or guaranteed outcomes;
- accounts, saved profiles, cross-chat history, analytics, sharing, or public chart URLs;
- replacing the text response, accessible fallback, or existing calculation tools.

## Open questions to close during Phase 0

1. Which bridge features and display modes are available to the target ChatGPT client and review channel?
2. Does the host preserve component presentation state across tool-result rerenders, and what data is appropriate to store there?
3. What maximum resource and structured-result sizes should the twelve-palace view target?
4. Can one shared component resource safely serve all three output templates, or does review/debugging favor one resource per system?
5. Which automated Apps SDK test helpers are officially supported with the pinned SDK version?

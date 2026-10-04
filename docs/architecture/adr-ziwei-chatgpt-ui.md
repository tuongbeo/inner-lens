# ADR: Embedded chart UI contract and portable fallback

- **Status:** Embedded component implemented; private-beta rendering verification pending
- **Date:** 2026-08-29
- **Decision owners:** Inner Lens maintainers

## Context

A Ziwei result needs a readable twelve-palace presentation tied to the exact result from the current conversation. The generic `export_chart_widget` is not sufficient: it prints at most 24 lines of JSON, reports truncation, uses a fixed 720-pixel canvas, and neither lays out twelve palaces nor follows profile generation automatically.

The normative references for a future native component are the official [OpenAI Apps SDK MCP server guide](https://developers.openai.com/apps-sdk/build/mcp-server/), [Apps SDK reference](https://developers.openai.com/apps-sdk/reference/), and current [Model Context Protocol resources](https://modelcontextprotocol.io/specification/2025-06-18/server/resources) and [tools](https://modelcontextprotocol.io/specification/2025-06-18/server/tools) specifications. During this review the execution environment returned HTTP 403 for all four official pages. Consequently, this ADR does **not** claim that unstable OpenAI-specific output template keys, resource MIME types, CSP fields, or domain metadata have been verified. Copying remembered or placeholder API names would violate the release plan.

The installed `@modelcontextprotocol/sdk` is 1.30.0. Its types support `registerResource(name, uriOrTemplate, metadata, callback)`, arbitrary resource/tool `_meta`, resource MIME metadata, and tool-result `structuredContent`. Those generic capabilities do not by themselves prove that a particular ChatGPT client accepts an OpenAI output template, renders a component MIME type, applies a CSP, or exposes an accessible fallback.

## Decision

Use a dedicated typed Ziwei export tool and a portable, self-contained, script-free SVG as the shipping integration. After a successful Ziwei calculation, the host passes the exact current-call `rawProfile` to that renderer; it must never reconstruct a chart from memory. The tool returns both the SVG and a complete plain-text alternative. A surface that cannot render the SVG presents the text alternative rather than silently omitting the chart.

Register one self-contained Apps SDK resource at `ui://widget/inner-lens-chart.html` and link all chart-producing tools through `openai/outputTemplate`. The component reads only the current tool's `structuredContent`, renders dedicated Tử Vi, Bát Tự, and Lục Hào layouts, and performs no network request or persistence. The SVG and plain-text paths remain supported fallbacks; registration and MCP tests are not evidence that a particular ChatGPT client rendered the component correctly.

The planned cross-system component architecture, trust boundaries, phased rollout, and acceptance matrix are documented in the [embedded ChatGPT chart UI research plan](../research/embedded-chart-ui-plan.md). That plan does not relax this compatibility gate.

No chart, birth detail, SVG, or interpretation is persisted. Rendering uses no remote asset, external service, script, event handler, or inferred data. All untrusted labels are escaped. Accessibility requires an SVG accessible name and description plus equivalent plain text; meaning cannot rely on color alone.

## Native component acceptance checklist

Before replacing or supplementing the fallback, record verbatim field names and behavior from the official sources for:

1. the tool descriptor's output-template link and resource URI rules;
2. resource registration and the required component MIME type;
3. which of `structuredContent`, textual `content`, and result `_meta` are visible to the model versus component;
4. CSP connect/resource domain allowlists and optional component domain metadata;
5. accessible naming, keyboard, narrow-width, and non-component fallback requirements;
6. compatibility with the repository's pinned MCP SDK and Cloudflare transport.

Any SDK/documentation mismatch must be resolved by upgrading and pinning the SDK or retaining the portable fallback; arbitrary `_meta` typing is not proof of support.

## Compatibility gate

A transport-only MCP test is necessary but insufficient. Native UI cannot merge or be advertised as complete until the deployed private-beta ChatGPT client:

- lists and invokes the tool in a fresh/temporary conversation;
- renders all twelve palaces from the exact current result at desktop and narrow widths;
- exposes a meaningful accessible name and full text alternative to assistive technology;
- falls back to portable SVG/text without data loss when component rendering is unavailable;
- makes no remote requests outside a reviewed CSP and demonstrates no persistence or cross-chat reuse.

Until that evidence is attached to the pull request, the typed portable SVG is the supported contract and native embedded UI remains pending.

## Consequences

The fallback is portable and independently testable, and it keeps deterministic chart facts separate from host prose. It adds one explicit tool call on surfaces without a verified direct template link. A future native resource can be added behind the same validated view model without changing calculator output or weakening the current-conversation and no-persistence boundaries.

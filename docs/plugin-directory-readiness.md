# Plugin/connector directory readiness report

Last reviewed: 2026-08-29

This report reviews the existing plans under `docs/` and states what Inner Lens has already done versus what remains before it can be an officially listed app in the **OpenAI ChatGPT app directory** (formerly "Plugins directory") and, separately, a listed **Anthropic Claude Connector**. OpenAI is the priority target because the codebase, tool descriptions, and every existing planning document (`docs/app-directory-submission.md`, `docs/connect-chatgpt.md`, `docs/research/embedded-chart-ui-plan.md`, `docs/architecture/adr-ziwei-chatgpt-ui.md`) are already written specifically for the ChatGPT/Apps SDK integration path. Anthropic Connector support is a smaller, mostly additive effort layered on the same MCP server.

Note on naming: OpenAI's original 2023 "ChatGPT plugins" product was retired in 2024. What exists today is the **Apps SDK** + **ChatGPT app directory**, built on MCP, which (per current OpenAI documentation) is again being referred to as the "plugin directory" as of mid-2026 — submitted apps are published as plugins. This report treats "OpenAI Plugins Directory" as that current app/plugin directory, not the legacy 2023 plugin system.

## 1. What's already done

### Product and architecture fit
- Inner Lens is already an MCP server built specifically for a ChatGPT/Apps-SDK host: stateless, `POST /mcp`, `GET /health`, no accounts, no persistence (`README.md`, `docs/architecture.md`).
- A conversation-policy layer enforces current-conversation-only context, subject labeling, and confirmation gating before any calculation (`src/policies/conversation-policy.ts`, referenced throughout `docs/architecture.md` and `docs/research/interpretation-accuracy-plan.md`).
- Safety/positioning language (no predictions, no medical/legal/financial certainty claims, high-impact-domain disclaimers) is already written into tool behavior and the submission kit.
- A private-beta plugin package exists: `.codex-plugin/plugin.json`, `.mcp.json` (public HTTPS endpoint committed, not localhost), and a placeholder `.app.json` mapping.
- `package.json` declares an `interface` block (`displayName`, `category: Lifestyle`, `capabilities: ["Read"]`, `defaultPrompt`) consistent with app-directory metadata.

### OpenAI-specific submission planning
- `docs/app-directory-submission.md` is a near-complete submission kit: draft name/category/tagline/long description/suggested prompts, landing/privacy/terms/support URLs, an asset inventory, a full product-and-data disclosure section (purpose, authentication, requested data, use, storage, permissions/write actions, high-impact-domain disclaimer), four scripted reviewer test scenarios, and a release-gate checklist.
- `docs/logo-design-directions.md` provides four evaluated app-mark concepts with a recommended direction.
- `docs/connect-chatgpt.md` documents the Developer-mode connection flow and the `.app.json`/manifest linkage needed once OpenAI issues a `plugin_asdk_app...` ID.
- `docs/deploy-cloudflare.md` gives a working, reviewed Cloudflare Workers Builds deployment runbook (build/deploy commands, custom domain, preview-per-PR).
- `docs/test-plan-three-systems.md` defines an automated MCP-transport end-to-end suite (happy path + safety/error path per system) as a release gate, separate from manual ChatGPT acceptance.
- `docs/private-beta-implementation-status.md` is an honest, evidence-based status ledger distinguishing "code complete" from "operationally verified," current as of 2026-08-29 with a passing local check (`10 files, 69 tests`), a passing shuffled boundary suite, a clean Wrangler dry run, and 15 passing MCP HTTP tests.
- Embedded-UI planning (`docs/research/embedded-chart-ui-plan.md`, `docs/architecture/adr-ziwei-chatgpt-ui.md`) already scopes an Apps SDK component (`ui://widget/inner-lens-chart.html`, `openai/outputTemplate`, CSP, accessibility, non-component fallback) as *optional* — the shipping fallback (portable SVG + full text alternative) is explicitly the supported contract until the native component is verified against a real client.
- Privacy/data-minimization posture matches current OpenAI guidance found in this review: Inner Lens requests only task-scoped inputs (birth/casting date-time, timezone, gender, optional label/place/longitude, prior-turn chart objects), makes no write/side-effecting calls, and doesn't collect sensitive categories (payment, health, government ID).

### Engineering quality gates already met
- `npm run check` (typecheck + unit tests), a shuffled time-boundary property suite, `npm run test:e2e` against the real MCP transport, and a Wrangler dry run all pass as of the last recorded run.
- Golden/differential fixtures exist for Bazi/Ziwei time-boundary and calendar edge cases.

## 2. Gap analysis — OpenAI ChatGPT app directory (priority)

Everything below is either explicitly flagged as pending in `docs/private-beta-implementation-status.md` / `docs/app-directory-submission.md`, or newly identified against current OpenAI submission guidance (see Sources).

### Must-fix before submission
1. **No live production deployment yet.** `inner.lens.io.vn` and its `/`, `/privacy`, `/terms`, `/support`, `/health`, `/mcp` routes are documented but not confirmed live; Cloudflare custom domain and Workers Build connection are "configured, unverified."
2. **Legal/support pages don't exist as content yet** — the submission kit lists URLs for a privacy policy, terms of use, and a support page, but no page content was found in this repo (only the API's own privacy/data section in the submission doc). OpenAI's current guidance requires a *published* privacy policy stating categories of data collected, purpose, recipients, retention, and user controls — that page needs to actually exist at the committed URL, not just be planned.
3. **`.app.json` still has the private-beta placeholder ID** (`inner-lens-private-beta`); it must be replaced with the real `plugin_asdk_app...` ID issued when the connection is registered in ChatGPT Developer mode, per `docs/connect-chatgpt.md`.
4. **No real-client (ChatGPT) verification has happened.** Every "code complete" row in the status ledger still has an adjacent "exercise against deployed Worker / selected-app new chat" action item: cross-chat/no-memory isolation, ambiguous-date clarification flow, Ziwei 12-palace rendering at desktop/narrow widths, and the four scripted reviewer scenarios (A–D) have only been reasoned about, not run in a live ChatGPT session.
5. **Edge production controls are not configured.** CORS is currently open by design for development; OpenAI/typical directory review expects reasonable abuse protection, and the repo explicitly defers CORS allowlisting and rate limiting to "before wider access."
6. **Directory assets aren't finalized.** The square app mark needs to be exported from SVG to the exact PNG dimensions the live submission form requests (not yet knowable until the form is opened); directory screenshots and a landing-page screenshot are still "capture after production connection is approved."
7. **Verified-identity / support-contact requirements.** Current OpenAI guidelines require verified developer identity and a working, current support contact — confirm the Cloudflare/production account identity and `support@inner.lens.io.vn` mailbox are actually live, not placeholders.
8. **"Not a beta/trial/demo" requirement.** OpenAI's guidelines explicitly disallow submitting betas/trials/demos. The `.app.json` and internal naming currently say "private beta" everywhere; before submission this needs to read as a finished v1, with beta-only language removed from anything user-facing (the `.app.json` `id` string itself is internal and fine, but check the live listing draft for beta wording).
9. **Locked-after-listing constraint.** Per current guidance, tool names/signatures are locked once listed; any post-listing schema change requires resubmission. Given `docs/research/interpretation-accuracy-plan.md` describes tool-surface evolution (e.g. a future `get_interpretation_rules` tool, richer Bazi/Liuyao feature outputs), decide and freeze the v1 tool surface intentionally before first submission rather than shipping something planned to change immediately after.
10. **Apps SDK-specific fields (if pursuing the embedded UI before submission) remain unverified.** `docs/architecture/adr-ziwei-chatgpt-ui.md` is explicit that OpenAI's MCP-server/custom-UX/reference docs returned HTTP 403 from the dev environment and their exact field names (output-template link, resource MIME type, CSP metadata) are unconfirmed. **Recommendation: submit v1 with the SVG/text fallback only** (already the documented supported contract) and treat the native embedded component as a fast-follow, since it is explicitly a non-blocking optional enhancement in the same ADR.

### Should-check / policy-fit review
- Confirm the "Lifestyle" category and the fortune-telling/divination subject matter don't trip OpenAI's prohibition on implying scientific/medical certainty, and that reviewer Scenario D (refusing a high-stakes financial guarantee) is demonstrably robust — this is the single biggest policy-risk surface for this product category and is already the right thing to test, just not yet proven live.
- Re-verify no scraping/unauthorized third-party API use applies (Inner Lens doesn't call external APIs at request time, so this should be a clean pass — confirm and document it explicitly in the submission kit as a "why this is compliant" note, since reviewers ask).
- Confirm age-appropriateness (13–17 general audience) — divination/self-reflection content framed as non-predictive should be fine, but explicitly note this was considered.

## 3. Gap analysis — Anthropic Claude Connector Directory

No existing document in `docs/` mentions Anthropic/Claude connector submission; this is net-new scope. Because Inner Lens is already a spec-compliant streamable-HTTP MCP server, the marginal engineering lift is smaller than it looks — the gap is mostly submission/process, not architecture.

### What already satisfies Anthropic's requirements
- Server is already unauthenticated (`Authentication: None` in the submission kit) — Anthropic's mandatory "authenticated services must use OAuth 2.0" rule is **not triggered** for this server.
- Transport is already HTTPS-only in production (`https://inner.lens.io.vn/mcp`).
- Server is read-only by product design (`capabilities: ["Read"]`, no write/side-effecting tools) — this is the easy end of Anthropic's annotation requirements.

### What's missing
1. **Tool annotations.** Anthropic's directory review requires every tool to carry a `title` plus the applicable `readOnlyHint`/`destructiveHint` (and ideally `openWorldHint`). Confirm the current `@modelcontextprotocol/sdk` tool registrations in `src/server` actually set these — nothing in the reviewed docs mentions annotations, so this should be verified in code and very likely needs to be added for every one of the seven MVP tools listed in `docs/architecture.md`.
2. **Org plan/access.** Submitting requires a Claude.ai **Team or Enterprise** organization with directory-management admin access (Owner/Primary Owner, or a custom Enterprise role with Directory permission). This is an account/process prerequisite, not a code change — confirm which org will own the submission.
3. **Published privacy policy.** Same page needed for OpenAI (see gap #2 above) doubles as Anthropic's "missing/incomplete privacy policy = immediate rejection" requirement — one deliverable serves both directories.
4. **Directory listing assets.** A server logo (URL or SVG) and favicon; if shipping any MCP "App" (embedded UI) surface, 3–5 PNG screenshots at ≥1000px wide. The existing logo direction work (`docs/logo-design-directions.md`) covers the app-mark part; a separate favicon asset likely still needs producing.
5. **Test account / reviewer walkthrough.** Anthropic's reviewers need a way to exercise every tool; since Inner Lens needs no login, this is simpler than most connectors — document it as "no credentials required, connect and run these prompts," reusing the four scenarios already written for OpenAI's reviewer instructions.
6. **Setup documentation.** Anthropic expects clear setup docs for connecting the server — `docs/connect-chatgpt.md` is ChatGPT-specific; a short Claude-specific equivalent (or a host-agnostic MCP connection doc) will be needed.
7. **Live verification of the submission flow itself.** Anthropic's directory submission is described as an in-product flow where the Claude.ai portal connects to the production server, reads tools/prompts/resources/annotations, and requires confirming every tool works — this can only happen once the production `/mcp` endpoint is live (same underlying blocker as OpenAI gap #1).

## 4. Recommended sequencing

Because both directories share the same blocking prerequisite — a verified, publicly reachable production deployment with real privacy/terms/support pages — sequence the work as:

1. **Ship the shared foundation once:** deploy to Cloudflare, verify the custom domain and all six routes, and publish real privacy/terms/support page content (not just the copy already drafted in `docs/app-directory-submission.md`). This unblocks both directories simultaneously.
2. **Configure production edge controls:** CORS allowlist and rate limiting, per the still-open item in `docs/private-beta-implementation-status.md`.
3. **Add/verify MCP tool annotations** (`title`, `readOnlyHint`, etc.) across all seven tools — cheap, code-only, and required by Anthropic; also good practice generally.
4. **Run the full OpenAI reviewer scenario set (A–D) and the manual acceptance checklist in `docs/test-plan-three-systems.md`** against the live deployment in a real ChatGPT session, including cross-chat isolation.
5. **Freeze the v1 tool surface**, replace the `.app.json` placeholder with the real registered ID, finalize directory copy/assets, and submit to OpenAI.
6. **In parallel or immediately after**, prepare the Claude-specific connection doc, logo/favicon assets, and submit through a Team/Enterprise Claude.ai org's directory admin flow.
7. **Treat the native Apps SDK embedded chart component as a post-launch fast-follow**, not a submission blocker, consistent with the existing ADR's own compatibility gate.

## Sources

Primary OpenAI/Anthropic documentation pages were unreachable from this environment (HTTP 403 / egress-blocked), matching the same limitation already recorded in `docs/architecture/adr-ziwei-chatgpt-ui.md` and `docs/research/embedded-chart-ui-plan.md`. The gap analysis above is based on third-party summaries current as of August 2026 and should be re-verified against the live pages immediately before submission, per the existing standing instruction at the top of `docs/app-directory-submission.md`:

- [App submission guidelines – Apps SDK | OpenAI Developers](https://developers.openai.com/apps-sdk/app-submission-guidelines)
- [ChatGPT App Developer Guidelines mirror](https://github.com/janwilmake/openai-app-sdk-context/blob/main/app-developer-guidelines.md)
- [Security & Privacy – Apps SDK | OpenAI Developers](https://developers.openai.com/apps-sdk/guides/security-privacy)
- [OpenAI now accepting ChatGPT app submissions from third-party devs, launches App Directory (VentureBeat)](https://venturebeat.com/technology/openai-now-accepting-chatgpt-app-submissions-from-third-party-devs-launches)
- [Submitting to the Connectors Directory - Claude.ai Documentation](https://claude.com/docs/connectors/building/submission)
- [Anthropic Software Directory Policy | Claude Help Center](https://support.claude.com/en/articles/13145358-anthropic-software-directory-policy)
- [Claude Connector Directory Submission requirements (sunpeak.ai)](https://sunpeak.ai/blogs/claude-connector-directory-submission/)
- [How to Submit to Anthropic Connectors Directory — The Full Guide (Medium)](https://medium.com/@TheTechDude/how-to-submit-to-anthropic-connectors-directory-the-full-guide-da0bfed4d21c)

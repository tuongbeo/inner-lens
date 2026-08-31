# Private beta implementation status

Last reviewed: 2026-08-31
Reviewed scope: deterministic Liuyao pilot through the interpretation-free calculator boundary

This document records the repository evidence for the [private beta plugin design](https://github.com/tuongbeo/inner-lens/blob/codex/inner-lens-private-beta-spec/docs/superpowers/specs/2026-08-24-inner-lens-private-beta-plugin-design.md). It separates code-complete work from operational steps that cannot be proven by repository contents alone.

## Summary

The repository contains a **single stateless Worker and a code-complete deterministic Liuyao pilot**, alongside the existing Bazi and Ziwei profile generation and two Bazi reflection contexts. It is **not yet a complete Plugin or Skills release and is not proven launch ready**: plans 3 and 4, live Cloudflare deployment, remote ChatGPT invocation, edge controls, and end-to-end checks remain outstanding.

Method-card safety is author-declared through strict typed OMDS policy and rendered deterministically into Skills. Inner Lens does not parse user text or method-card English with an LLM or statistical classifier. Workflow guidance is reviewed content but is not the semantic authority for safety ownership.

| Area | Status | Repository evidence | Remaining acceptance work |
| --- | --- | --- | --- |
| Stateless MCP transport | Complete in code | One Cloudflare Worker serves the tools; `POST /mcp` uses a new server and sessionless transport per request, and `GET /health` reports no persistence. Parsed malformed Liuyao calls reuse the exported tool request schemas and return the strict validated error result through normal transport response handling; valid/other requests, notifications, headers, and mixed batches retain SDK semantics. There are no calculator or methodology microservices. | Exercise both endpoints against a deployed Worker. |
| Personal profile tool | Complete in code | `generate_personal_profile` validates explicit birth input and dispatches through `InsightService`. | Add transport-level success and invalid-input tests. |
| Bazi calculator | Complete in code | Deterministic calculator, true-solar-time inputs, and an upstream regression fixture are present. | Expand golden coverage for timezone, solar-term, lunar-calendar, and leap-month boundaries. |
| Ziwei calculator | Complete in code | Deterministic default-school calculator and an upstream regression fixture are present. | Expand golden coverage for lunar/leap-month and hour boundaries. |
| Reflection tools | Complete in code | Life-cycle and compatibility-context tools are registered; compatibility output intentionally has no score. | Add MCP-level schema/output tests. |
| Safety and privacy boundary | Complete in code | Server instructions reject certainty framing; no database, accounts, geocoder, session, or LLM dependency is configured. | Perform a dependency/data-flow review before launch. |
| Liuyao calculation | Pilot complete in code | `cast_liuyao` performs a three-coin Web Crypto cast; the deterministic core emits canonical static, moving-line, time, line-role, and provenance facts. Differential checks cover all 64 static charts plus 26 pinned landmarks. Calculator readings and every successful or error tool return are production-validated by strict calculator-safe Zod contracts after a no-getter descriptor/cycle/prototype preflight. Successes enforce exact shapes, scalar/null/length constraints, canonical domains, pinned display facts, assumptions, provenance, and the fact-only text envelope; errors expose only paired allowlisted codes/messages and never raw exceptions or invalid input. Real `/mcp` tests cover schema-rejected manual/randomized arguments, directive and method-ID strings, exact safe envelopes, successful calls, restrictive advertised schemas, mixed batches, notifications, transport headers, malformed JSON, and unknown tools. Timed results reuse the Ganzhi casting-instant/IANA validator and bind emitted Ganzhi, Six Spirits, and strength states to the explicit context. All 90 readings and complete manual/randomized success and failure branches pass the runtime contract before a semantic no-interpretation scan. Recursive runtime-import and every-emitted-JavaScript-chunk checks exclude the combined method-card catalog, workflows, method IDs, and methodology-source paths from Worker runtime. | Repeat the full local gate after any source, calendar, generated display table, or calculator change; complete Plan 4 before claiming ChatGPT reasoning conformance. |
| Chart export | Complete in code | `export_chart_widget` produces a portable, escaped, script-free SVG without retaining input. | Validate rendering in supported clients. |
| Plugin package | Scaffold present; Plan 4 pending | `.codex-plugin/plugin.json`, `.mcp.json`, and `.app.json` files exist from the baseline, but the Plan 4 manifest, conformance, and release work has not been completed here. | Complete Plan 4, validate the final manifests, invoke a real tool from a newly connected ChatGPT conversation, and record release evidence. |
| Methodology Skills | Pending; Plan 4 | Reviewed OMDS method cards exist as source artifacts. Calculators do not send those cards, workflows, or source methodology; the combined card catalog is not reachable through the runtime import graph, and every JavaScript chunk in a dry-run Worker build is checked for prohibited methodology content. | Generate and test the Plan 4 Skills that package the reviewed cards for ChatGPT-side selection; do not claim Skill completion before those gates pass. |
| Cloudflare delivery | Configured, unverified | Worker and build/deploy instructions are committed. | Connect the repository, deploy, verify `/health` and `/mcp`, and attach the production custom domain. |
| Production controls | Pending | CORS is currently open and documentation explicitly delegates CORS/rate limiting to the edge. | Restrict the allowed origin policy as appropriate and configure rate limiting before wider access. |
| Automated verification | Passing baseline | OMDS freshness, TypeScript compilation, and 368 unit/conformance tests pass via `npm run check`; request-level coverage includes health, preflight, routing, MCP initialization, restrictive Liuyao schemas, valid and malformed Liuyao calls, transport error scope, notifications, and mixed batches. | Add a deployed smoke test. |

## Implemented scope

- A single Cloudflare Worker exposes a Streamable HTTP MCP endpoint and a health endpoint; no microservice tier is part of the MVP.
- The MCP server registers callable Liuyao casting and manual-chart tools, personal-profile, SVG chart export, Bazi life-cycle, Bazi compatibility, and capability-discovery tools.
- Calculator code is isolated behind `CalculatorPort`; transport, tool, core, and deterministic calculation concerns remain separate.
- Liuyao follows `explicit input → deterministic fact → canonical ID → Skill-selected method card → ChatGPT reasoning`. This pilot implements and tests the chain only through canonical calculator output. Pinned calculator display labels are generated separately from methodology; method cards are neither reachable from Worker runtime nor serialized by calculators. Plan 4 will package them into Skills for the remaining ChatGPT-side steps.
- Bazi and Ziwei calculation provenance and deliberate exclusions are documented.
- The current repository has no persistence binding or credential requirement.
- Local connection and Cloudflare deployment runbooks are present.

## Outstanding launch checklist

### Repository work

- [ ] Extend request-level invalid-input coverage from the completed Liuyao transport cases to the remaining tools.
- [ ] Add golden fixtures at timezone/DST, solar-term, day/hour, lunar-calendar, and leap-month boundaries.
- [ ] Decide whether the unused `PendingCalculator` migration scaffold should be removed now that both advertised calculators are active.
- [ ] Complete the Bazi/Ziwei method-pack work in Plan 3 and the Plugin/Skills/conformance work in Plan 4; current OMDS method cards are not evidence that runtime Skills are packaged.
- [ ] Document the intended production CORS allowlist, rate-limit policy, monitoring signals, and rollback procedure.

### Environment work

- [ ] Connect the production branch to Cloudflare Workers Builds and capture a successful build/deploy result.
- [ ] Verify the public `GET /health` and MCP initialize/tool-call flow over HTTPS.
- [ ] Configure and verify the `inner.lens.io.vn` custom domain.
- [ ] Register the production MCP URL in ChatGPT Developer mode, create the generated `.app.json` mapping, and validate the plugin end to end.
- [ ] Configure edge CORS and rate limits before granting beta access.

## Exit criteria for private beta

Private beta can be marked ready when the repository checks remain green, the HTTP integration suite covers the public contract, the production Worker passes an MCP smoke test, ChatGPT can invoke every advertised tool, and edge safeguards are confirmed. Deployment-only evidence should be linked from this document rather than inferred from configuration files.

# Private beta implementation status

Last reviewed: 2026-08-25  
Reviewed revision: `8ac04ad` (`feat: add stateless Inner Lens MCP worker`)

This document records the repository evidence for the [private beta plugin design](https://github.com/tuongbeo/inner-lens/blob/codex/inner-lens-private-beta-spec/docs/superpowers/specs/2026-08-24-inner-lens-private-beta-plugin-design.md). It separates code-complete work from operational steps that cannot be proven by repository contents alone.

## Summary

The implementation baseline is **code complete for a stateless MCP private-beta candidate**, with both Bazi and Ziwei profile generation plus two Bazi reflection contexts. It is **not yet proven launch ready**: a live Cloudflare deployment, remote ChatGPT connection, edge controls, and end-to-end checks remain unverified.

| Area | Status | Repository evidence | Remaining acceptance work |
| --- | --- | --- | --- |
| Stateless MCP transport | Complete in code | `POST /mcp` uses a new server and sessionless transport per request; `GET /health` reports no persistence. | Exercise both endpoints against a deployed Worker. |
| Personal profile tool | Complete in code | `generate_personal_profile` validates explicit birth input and dispatches through `InsightService`. | Add transport-level success and invalid-input tests. |
| Bazi calculator | Complete in code | Deterministic calculator, true-solar-time inputs, and an upstream regression fixture are present. | Expand golden coverage for timezone, solar-term, lunar-calendar, and leap-month boundaries. |
| Ziwei calculator | Complete in code | Deterministic default-school calculator and an upstream regression fixture are present. | Expand golden coverage for lunar/leap-month and hour boundaries. |
| Reflection tools | Complete in code | Life-cycle and compatibility-context tools are registered; compatibility output intentionally has no score. | Add MCP-level schema/output tests. |
| Safety and privacy boundary | Complete in code | Server instructions reject certainty framing; no database, accounts, geocoder, session, or LLM dependency is configured. | Perform a dependency/data-flow review before launch. |
| Liuyao calculation | Complete in code | `cast_liuyao` performs a three-coin Web Crypto cast; the deterministic core returns King Wen numbers, trigrams, changing lines, and the changed hexagram without interpretation. `calculate_liuyao_chart` accepts an existing cast. | Validate additional published reference casts before wider release. |
| Chart export | Complete in code | `export_chart_widget` produces a portable, escaped, script-free SVG without retaining input. | Validate rendering in supported clients. |
| Plugin package | Complete in code | `.codex-plugin/plugin.json`, `.mcp.json`, and a private-beta `.app.json` mapping exist. | Replace the beta app ID with the environment-generated ID and validate installation in ChatGPT Developer mode. |
| Cloudflare delivery | Configured, unverified | Worker and build/deploy instructions are committed. | Connect the repository, deploy, verify `/health` and `/mcp`, and attach the production custom domain. |
| Production controls | Pending | CORS is currently open and documentation explicitly delegates CORS/rate limiting to the edge. | Restrict the allowed origin policy as appropriate and configure rate limiting before wider access. |
| Automated verification | Passing baseline | TypeScript compilation and unit tests pass via `npm run check`; request-level coverage includes health, preflight, routing, MCP initialization, and a Liuyao tool call. | Add a deployed smoke test. |

## Implemented scope

- A Cloudflare Worker exposes a Streamable HTTP MCP endpoint and a health endpoint.
- The MCP server registers callable Liuyao casting and manual-chart tools, personal-profile, SVG chart export, Bazi life-cycle, Bazi compatibility, and capability-discovery tools.
- Calculator code is isolated behind `CalculatorPort`; transport, tool, core, and deterministic calculation concerns remain separate.
- Bazi and Ziwei calculation provenance and deliberate exclusions are documented.
- The current repository has no persistence binding or credential requirement.
- Local connection and Cloudflare deployment runbooks are present.

## Outstanding launch checklist

### Repository work

- [ ] Extend request-level tests beyond the covered `OPTIONS`, `/health`, unknown-route, MCP-initialization, and Liuyao-tool paths to malformed input and the remaining tools.
- [ ] Add golden fixtures at timezone/DST, solar-term, day/hour, lunar-calendar, and leap-month boundaries.
- [ ] Decide whether the unused `PendingCalculator` migration scaffold should be removed now that both advertised calculators are active.
- [ ] Document the intended production CORS allowlist, rate-limit policy, monitoring signals, and rollback procedure.

### Environment work

- [ ] Connect the production branch to Cloudflare Workers Builds and capture a successful build/deploy result.
- [ ] Verify the public `GET /health` and MCP initialize/tool-call flow over HTTPS.
- [ ] Configure and verify the `inner.lens.io.vn` custom domain.
- [ ] Register the production MCP URL in ChatGPT Developer mode, create the generated `.app.json` mapping, and validate the plugin end to end.
- [ ] Configure edge CORS and rate limits before granting beta access.

## Exit criteria for private beta

Private beta can be marked ready when the repository checks remain green, the HTTP integration suite covers the public contract, the production Worker passes an MCP smoke test, ChatGPT can invoke every advertised tool, and edge safeguards are confirmed. Deployment-only evidence should be linked from this document rather than inferred from configuration files.

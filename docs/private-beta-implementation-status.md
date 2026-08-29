# Private beta implementation status

Last reviewed: 2026-08-29
Feature implementation baseline (Tasks 1-6 snapshot): `575a90c` (`feat: record liuyao casting time audit`)

Task 7 policy and documentation revisions are tracked separately by Git history; this document does not identify itself with a self-referential revision SHA.

This document records the repository evidence for the [private beta plugin design](https://github.com/tuongbeo/inner-lens/blob/codex/inner-lens-private-beta-spec/docs/superpowers/specs/2026-08-24-inner-lens-private-beta-plugin-design.md). It separates code-complete work from operational steps that cannot be proven by repository contents alone.

## Summary

The implementation baseline is **code complete for a stateless MCP private-beta candidate**, with both Bazi and Ziwei profile generation plus two Bazi reflection contexts. It is **not yet proven launch ready**: a live Cloudflare deployment, remote ChatGPT connection, edge controls, selected-app new-chat invocation, and cross-chat/no-memory isolation remain unverified.

| Area | Status | Repository evidence | Remaining acceptance work |
| --- | --- | --- | --- |
| Stateless MCP transport | Complete in code | `POST /mcp` uses a new server and sessionless transport per request; `GET /health` reports no persistence. | Exercise both endpoints against a deployed Worker. |
| Personal profile tool | Complete in code and local MCP transport coverage | `generate_personal_profile` validates explicit birth input and dispatches through `InsightService`; local MCP tests cover civil/apparent Bazi, lunar and leap-month inputs, Ziwei rollover, and representative invalid inputs. | Exercise the same paths against the deployed Worker and selected app in a new chat; verify cross-chat/no-memory isolation. |
| Bazi calculator and time normalization | Complete in code and verified locally | Tasks 1-6 add civil, local-mean-solar, and apparent-solar normalization, IANA/DST validation, explicit day-boundary conventions, and Bazi integration with an audit record; Task 8 local check, shuffled boundary suite, dry run, and MCP transport tests passed on 2026-08-29. | Validate Bazi inputs against a deployed Worker and selected-app new chat. |
| Ziwei calculator and time normalization | Complete in code and verified locally | Tasks 1-6 add request-local corrected time, late-Zi handling, and synchronous restoration of iztro day-boundary configuration; Task 8 local check, shuffled boundary suite, dry run, and MCP rollover test passed on 2026-08-29. | Validate the 23:45 rollover against a deployed Worker and selected-app new chat. |
| Reflection tools | Complete in code | Life-cycle and compatibility-context tools are registered; compatibility output intentionally has no score. | Add MCP-level schema/output tests. |
| Safety and privacy boundary | Complete in code | Server instructions reject certainty framing; no database, accounts, geocoder, session, or LLM dependency is configured. | Perform a dependency/data-flow review before launch. |
| Liuyao calculation | Casting-time audit only | `cast_liuyao` performs a three-coin Web Crypto cast and records a normalized casting-time audit; `calculate_liuyao_chart` accepts an existing structural-only cast. Neither path calculates Na Jia, Six Relations, Six Spirits, month/day strength, or void branches. | Validate additional published reference casts before wider release; implement calendrical Liuyao features only with separate fixtures and scope approval. |
| Chart export | Complete in code | `export_chart_widget` produces a portable, escaped, script-free SVG without retaining input. | Validate rendering in supported clients. |
| Plugin package | Complete in code | `.codex-plugin/plugin.json`, `.mcp.json`, and a private-beta `.app.json` mapping exist. | Replace the beta app ID with the environment-generated ID and validate installation in ChatGPT Developer mode. |
| Cloudflare delivery | Configured, unverified | Worker and build/deploy instructions are committed. | Connect the repository, deploy, verify `/health` and `/mcp`, and attach the production custom domain. |
| Production controls | Pending | CORS is currently open and documentation explicitly delegates CORS/rate limiting to the edge. | Restrict the allowed origin policy as appropriate and configure rate limiting before wider access. |
| Automated verification | Task 8 local gate passed | On 2026-08-29, `npm run check` passed (10 files, 69 tests); the shuffled time-boundary suite passed with seed `2345` (4 files, 36 tests); Wrangler dry-run exited 0 and produced the inspected Worker bundle; verbose MCP HTTP tests passed (15 tests), including profile, Ziwei rollover, randomized Liuyao, and deterministic invalid-time paths. | Deploy and run the public Worker smoke test, then validate ChatGPT selected-app/new-chat invocation and cross-chat/no-memory isolation. |

## Implemented scope

- A Cloudflare Worker exposes a Streamable HTTP MCP endpoint and a health endpoint.
- The MCP server registers callable Liuyao casting and manual-chart tools, personal-profile, SVG chart export, Bazi life-cycle, Bazi compatibility, and capability-discovery tools.
- Calculator code is isolated behind `CalculatorPort`; transport, tool, core, and deterministic calculation concerns remain separate.
- Bazi and Ziwei use the completed Tasks 1-6 time-normalization implementation; Liuyao remains a casting-time audit only.
- The current repository has no persistence binding or credential requirement.
- Local connection and Cloudflare deployment runbooks are present.

## Outstanding launch checklist

### Repository work

- [ ] Extend local MCP coverage for reflection and chart-export outputs; profile, IANA/DST, late-Zi rollover, lunar-calendar, leap-month, and Liuyao casting/error paths are already covered locally.
- [ ] Add additional golden reference fixtures for solar-term boundaries, more regional timezone transitions, and published Liuyao casts beyond the locally covered IANA/DST, late-Zi, lunar, and leap-month cases.
- [ ] Decide whether the unused `PendingCalculator` migration scaffold should be removed now that both advertised calculators are active.
- [ ] Document the intended production CORS allowlist, rate-limit policy, monitoring signals, and rollback procedure.

### Environment work

- [ ] Connect the production branch to Cloudflare Workers Builds and capture a successful build/deploy result.
- [ ] Verify the public `GET /health` and MCP initialize/tool-call flow over HTTPS.
- [ ] Configure and verify the `inner.lens.io.vn` custom domain.
- [ ] Register the production MCP URL in ChatGPT Developer mode, create the generated `.app.json` mapping, validate selected-app invocation in a new chat, and verify cross-chat/no-memory isolation.
- [ ] Configure edge CORS and rate limits before granting beta access.

## Exit criteria for private beta

Private beta can be marked ready when the repository checks remain green, the HTTP integration suite covers the public contract, the production Worker passes an MCP smoke test, the selected app can invoke every advertised tool in a new chat with cross-chat/no-memory isolation verified, and edge safeguards are confirmed. Deployment-only evidence should be linked from this document rather than inferred from configuration files.

# Private beta implementation status

Last reviewed: 2026-08-29
Feature implementation baseline (Tasks 1-6 snapshot): `575a90c` (`feat: record liuyao casting time audit`)

Task 7 policy and documentation revisions are tracked separately by Git history; this document does not identify itself with a self-referential revision SHA.

This document records the repository evidence for the [private beta plugin design](https://github.com/tuongbeo/inner-lens/blob/codex/inner-lens-private-beta-spec/docs/superpowers/specs/2026-08-24-inner-lens-private-beta-plugin-design.md). It separates code-complete work from operational steps that cannot be proven by repository contents alone.

## Summary

The implementation baseline is **code complete for the earlier stateless MCP private-beta candidate**, with both Bazi and Ziwei profile generation plus two Bazi reflection contexts. The quality-gated Ziwei presentation and interpretation upgrade must be assessed separately. It is **not yet proven launch ready**: a live Cloudflare deployment, remote ChatGPT connection, edge controls, selected-app new-chat invocation, cross-chat/no-memory isolation, human interpretation review, accessibility review, and real-client chart rendering remain unverified.

| Area | Status | Repository evidence | Remaining acceptance work |
| --- | --- | --- | --- |
| Stateless MCP transport | Complete in code | `POST /mcp` uses a new server and sessionless transport per request; `GET /health` reports no persistence. | Exercise both endpoints against a deployed Worker. |
| Personal profile tool | Complete in code and local MCP transport coverage | `generate_personal_profile` validates explicit birth input and dispatches through `InsightService`; local MCP tests cover civil/apparent Bazi, lunar and leap-month inputs, Ziwei rollover, and representative invalid inputs. | Exercise the same paths against the deployed Worker and selected app in a new chat; verify cross-chat/no-memory isolation. |
| Birth/casting confirmation handshake | Complete in code | `confirmedBirthDetails`/`confirmedCastingDetails` booleans replaced by a `confirm_birth_details`/`confirm_casting_details` → `confirmationToken` handshake (unkeyed, TTL-bound, field-matched — no new secret or persistence); this is a breaking schema change for `generate_personal_profile` and `cast_liuyao`, accepted because no external integrator is pinned to the prior schema. | Exercise the new flow against a deployed Worker and selected app in a new chat. |
| Bazi calculator and time normalization | Complete in code and verified locally | Tasks 1-6 add civil, local-mean-solar, and apparent-solar normalization, IANA/DST validation, explicit day-boundary conventions, and Bazi integration with an audit record; Task 8 local check, shuffled boundary suite, dry run, and MCP transport tests passed on 2026-08-29. | Validate Bazi inputs against a deployed Worker and selected-app new chat. |
| Ziwei calculator and time normalization | Complete in code and verified locally | Tasks 1-6 add request-local corrected time, late-Zi handling, and synchronous restoration of iztro day-boundary configuration; Task 8 local check, shuffled boundary suite, dry run, and MCP rollover test passed on 2026-08-29. | Validate the 23:45 rollover against a deployed Worker and selected-app new chat. |
| Reflection tools | Complete in code and MCP-level tested | Life-cycle and compatibility-context tools are registered; compatibility output intentionally has no score. `test/http.test.ts` now calls `get_bazi_life_cycle_context` and `get_bazi_compatibility_context` through the actual MCP transport, not just the underlying functions. | None outstanding at the repository level. |
| Safety and privacy boundary | Complete in code | Server instructions reject certainty framing; no database, accounts, geocoder, session, or LLM dependency is configured. | Perform a dependency/data-flow review before launch. |
| Liuyao calculation | Structure, Nạp Giáp, Lục Thân, Thế/Ứng, and (with a casting time) Lục Thú | `cast_liuyao` performs a three-coin Web Crypto cast and records a normalized casting-time audit; `calculate_liuyao_chart` accepts an existing cast. Both paths calculate Na Jia (Nạp Giáp), Six Relations (Lục Thân), World/Response (Thế/Ứng), and Phục Thần. Six Spirits (Lục Thú) is derived from the casting day's stem and is therefore calculated only when a casting time is supplied. Month/day strength and void branches are not calculated on either path. | Validate additional published reference casts before wider release; implement calendrical Liuyao features only with separate fixtures and scope approval. |
| Chart export | Complete in code and MCP-level tested | `export_chart_widget` produces a portable, escaped, script-free SVG without retaining input. `test/http.test.ts` now calls `export_chart_widget` and `export_ziwei_chart` through the actual MCP transport. | Validate rendering in supported clients. |
| Quality-gated Ziwei UI | In implementation; operationally unverified | A dedicated 12-cung SVG/text fallback, typed view data, and evidence-addressable brief are repository-testable layers. Unit or transport success does not prove an embedded ChatGPT component. | Pass the deterministic quality suite, human 10/12 rubric with no zero, accessibility review, desktop/narrow visual inspection, and actual private-beta ChatGPT compatibility gate. |
| Plugin package | Complete in code | `.codex-plugin/plugin.json`, `.mcp.json`, and a private-beta `.app.json` mapping exist. | Replace the beta app ID with the environment-generated ID and validate installation in ChatGPT Developer mode. |
| Cloudflare delivery | Configured, unverified | Worker and build/deploy instructions are committed. | Connect the repository, deploy, verify `/health` and `/mcp`, and attach the production custom domain. |
| Production controls | Policy documented, edge config pending | CORS is currently open (deliberately, per [production-controls.md](production-controls.md)); the intended CORS posture, rate-limit rule, monitoring signals, and rollback procedure are now written down. | Configure the documented Cloudflare rate-limiting rule and alerts in the dashboard before wider access; nothing further is needed in application code. |
| Automated verification | Task 8 local gate passed | On 2026-08-29, `npm run check` passed (10 files, 69 tests); the shuffled time-boundary suite passed with seed `2345` (4 files, 36 tests); Wrangler dry-run exited 0 and produced the inspected Worker bundle; verbose MCP HTTP tests passed (15 tests), including profile, Ziwei rollover, randomized Liuyao, and deterministic invalid-time paths. | Deploy and run the public Worker smoke test, then validate ChatGPT selected-app/new-chat invocation and cross-chat/no-memory isolation. |

## Implemented scope

- A Cloudflare Worker exposes a Streamable HTTP MCP endpoint and a health endpoint.
- The MCP server registers callable Liuyao casting and manual-chart tools, personal-profile, SVG chart export, Bazi life-cycle, Bazi compatibility, and capability-discovery tools.
- Calculator code is isolated behind `CalculatorPort`; transport, tool, core, and deterministic calculation concerns remain separate.
- Bazi and Ziwei use the completed Tasks 1-6 time-normalization implementation; Liuyao remains a casting-time audit only.
- The current repository has no persistence binding or credential requirement.
- Local connection and Cloudflare deployment runbooks are present.

## Outstanding launch checklist

### Ziwei quality gates

- [ ] Verify any native output-template/resource URI, MIME type, CSP/domain metadata, and fallback fields against accessible official OpenAI Apps SDK documentation; the 2026-08-29 environment returned HTTP 403, so native embedding remains pending.
- [ ] In the real private-beta client, clarify ambiguous `01/02/1991`, re-confirm the complete apparent-solar-time summary (the default for this fixture, since Hà Nội resolves a longitude), display all 12 cung, cover the five required domains, and provide exactly three evidence-linked actions plus the disclaimer.
- [ ] Inspect the portable SVG and text alternative at desktop and narrow widths with keyboard/screen-reader checks; absence of native component support must fall back without silent omission.
- [ ] Complete the human rubric (at least 10/12 and no zero), confirm unsupported-fact and premature-call rates are zero, and attach results to the pull request.
- [ ] Verify the reading uses only the exact current-conversation result in a Temporary Chat or with Memory disabled; stateless transport alone cannot prove host isolation.

### Repository work

- [x] Extend local MCP coverage for reflection and chart-export outputs; profile, IANA/DST, late-Zi rollover, lunar-calendar, leap-month, and Liuyao casting/error paths are already covered locally. `test/http.test.ts` now also exercises `get_bazi_life_cycle_context`, `get_bazi_compatibility_context`, `export_chart_widget`, and `export_ziwei_chart` through the MCP transport (112 tests total, up from 108).
- [ ] Add additional golden reference fixtures for solar-term boundaries, more regional timezone transitions, and published Liuyao casts beyond the locally covered IANA/DST, late-Zi, lunar, and leap-month cases.
- [x] Decide whether the unused `PendingCalculator` migration scaffold should be removed now that both advertised calculators are active. Removed: it was not referenced anywhere outside its own file; `create-server.ts` has used `InnerLensCalculator` since both calculators went live.
- [x] Document the intended production CORS allowlist, rate-limit policy, monitoring signals, and rollback procedure. See [production-controls.md](production-controls.md).

### Environment work

- [ ] Connect the production branch to Cloudflare Workers Builds and capture a successful build/deploy result.
- [ ] Verify the public `GET /health` and MCP initialize/tool-call flow over HTTPS.
- [ ] Configure and verify the `inner.lens.io.vn` custom domain.
- [ ] Register the production MCP URL in ChatGPT Developer mode, create the generated `.app.json` mapping, validate selected-app invocation in a new chat, and verify cross-chat/no-memory isolation.
- [ ] Configure edge CORS and rate limits before granting beta access.

## Exit criteria for private beta

Private beta can be marked ready when the repository checks remain green, the HTTP integration suite covers the public contract, the production Worker passes an MCP smoke test, the selected app can invoke every advertised tool in a new chat with cross-chat/no-memory isolation verified, and edge safeguards are confirmed. Deployment-only evidence should be linked from this document rather than inferred from configuration files.

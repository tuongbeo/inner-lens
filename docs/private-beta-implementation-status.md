# Private beta implementation status

Last reviewed: 2026-09-01
Reviewed scope: deterministic Worker, typed OMDS method packs, Plugin Skills, and Plugin Plan 4 Tasks 1–8 repository gates

This document records the repository evidence for the [private beta plugin design](https://github.com/tuongbeo/inner-lens/blob/codex/inner-lens-private-beta-spec/docs/superpowers/specs/2026-08-24-inner-lens-private-beta-plugin-design.md). It separates code-complete work from operational steps that cannot be proven by repository contents alone.

## Summary

The repository contains a **single stateless Worker**, deterministic Liuyao/Bazi/Ziwei fact generation, typed OMDS method packs, three generated interpretation Skills plus one separately reviewed synthesis Skill, and the Plugin Plan 4 Tasks 1–8 manifests, MCP conformance, package checker, and CI gate. Plans 1–3 and the Plan 4 repository scope are code-complete. The repository is **not deployed or launch-ready**: production deployment, edge controls, App registration, selected-App/new-chat invocation, and operational evidence remain external release gates.

Method-card safety is author-declared through strict typed OMDS policy and rendered deterministically into Skills. Inner Lens does not parse user text or method-card English with an LLM or statistical classifier. Workflow guidance is reviewed content but is not the semantic authority for safety ownership.

| Area | Status | Repository evidence | Remaining acceptance work |
| --- | --- | --- | --- |
| Stateless MCP transport | Complete in code | One Cloudflare Worker serves the tools; `POST /mcp` uses a new server and sessionless transport per request, and `GET /health` reports no persistence. Parsed malformed Liuyao calls reuse the exported tool request schemas and return the strict validated error result through normal transport response handling; valid/other requests, notifications, headers, and mixed batches retain SDK semantics. There are no calculator or methodology microservices. | Exercise both endpoints against a deployed Worker. |
| Personal profile tool | Complete in code | `generate_personal_profile` validates explicit birth input and dispatches through `InsightService`; real MCP conformance covers successful Bazi and Ziwei calls. | Extend transport-level invalid-input coverage beyond the completed success cases. |
| Bazi calculator | Complete in code | Deterministic calculator, true-solar-time inputs, and an upstream regression fixture are present. | Expand golden coverage for timezone, solar-term, lunar-calendar, and leap-month boundaries. |
| Ziwei calculator | Complete in code | Deterministic default-school calculator and an upstream regression fixture are present. | Expand golden coverage for lunar/leap-month and hour boundaries. |
| Reflection tools | Complete in code | Life-cycle and compatibility-context tools are registered; compatibility output intentionally has no score. | Add MCP-level schema/output tests. |
| Safety and privacy boundary | Complete in code | Typed OMDS policy is the sole safety authority and deterministically renders the Skills' safety prose. The Worker contains no safety parser, LLM, classifier, database, account, geocoder, or session dependency. The final typed-policy review is clean. | Preserve these boundaries through the automated conformance gate. |
| Liuyao calculation | Pilot complete in code | `cast_liuyao` performs a three-coin Web Crypto cast; the deterministic core emits canonical static, moving-line, time, line-role, and provenance facts. Differential checks cover all 64 static charts plus 26 pinned landmarks. Calculator readings and every successful or error tool return are production-validated by strict calculator-safe Zod contracts after a no-getter descriptor/cycle/prototype preflight. Successes enforce exact shapes, scalar/null/length constraints, canonical domains, pinned display facts, assumptions, provenance, and the fact-only text envelope; errors expose only paired allowlisted codes/messages and never raw exceptions or invalid input. Real `/mcp` tests cover schema-rejected manual/randomized arguments, directive and method-ID strings, exact safe envelopes, successful calls, restrictive advertised schemas, mixed batches, notifications, transport headers, malformed JSON, and unknown tools. Timed results reuse the Ganzhi casting-instant/IANA validator and bind emitted Ganzhi, Six Spirits, and strength states to the explicit context. All 90 readings and complete manual/randomized success and failure branches pass the runtime contract before a semantic no-interpretation scan. Recursive runtime-import and every-emitted-JavaScript-chunk checks exclude the combined method-card catalog, workflows, method IDs, and methodology-source paths from Worker runtime. | Repeat the full automated gate after any source, calendar, generated display table, or calculator change; keep deployment and selected-App evidence separate. |
| Chart export | Complete in code | `export_chart_widget` produces a portable, escaped, script-free SVG without retaining input. | Validate rendering in supported clients. |
| Plugin package and MCP conformance | Complete in code; external release pending | Plan 4 Tasks 1–8 provide the Plugin manifests, report/schema fixtures, three generated interpretation Skills, one separately reviewed synthesis Skill, real in-process MCP calls, package validation, and read-only CI. Generated package links and Skills are checked for drift; successful Liuyao, Bazi, and Ziwei calls preserve JSON-RPC version and request ID, and `cast_liuyao` has explicit batch/notification coverage. | After deployment and App registration, invoke real Liuyao, Bazi, and Ziwei tools from a selected App in a new ChatGPT conversation and record release evidence. |
| Methodology Skills | Complete in code; external invocation pending | Three interpretation Skills are generated from typed OMDS policy and method cards; one synthesis Skill is separately reviewed and packaged. Calculators do not send those cards, workflows, or source methodology; the combined catalog remains outside the runtime graph and dry-run Worker bundle. | Verify a selected-App/new-chat real invocation after deployment; this cannot be claimed from local checks. |
| Cloudflare delivery | Configured, unverified | Worker and build/deploy instructions are committed. | Connect the repository, deploy, verify `/health` and `/mcp`, and attach the production custom domain. |
| Production controls | Pending | CORS is currently open and documentation explicitly delegates CORS/rate limiting to the edge. | Restrict the allowed origin policy as appropriate and configure rate limiting before wider access. |
| Automated verification | Repository gate implemented | `check:conformance` composes OMDS drift, the existing Skill drift check, package validation, build, and the full test suite. CI uses Node 20, `npm ci`, oracle sync `--check`, and `git diff --exit-code` with `contents: read` and no secrets. | Re-run the complete automated gate for every release commit; add deployed and selected-App smoke evidence separately. |

## Implemented scope

- A single Cloudflare Worker exposes a Streamable HTTP MCP endpoint and a health endpoint; no microservice tier is part of the MVP.
- The MCP server registers callable Liuyao casting and manual-chart tools, personal-profile, SVG chart export, Bazi life-cycle, Bazi compatibility, and capability-discovery tools.
- Calculator code is isolated behind `CalculatorPort`; transport, tool, core, and deterministic calculation concerns remain separate.
- Liuyao follows `explicit input → deterministic fact → canonical ID → Skill-selected method card → ChatGPT reasoning`. Pinned calculator display labels are generated separately from methodology; method cards are neither reachable from Worker runtime nor serialized by calculators. The checked-in Plugin Skills package the reviewed method cards for ChatGPT-side selection, while live selected-App invocation remains an external gate.
- Bazi and Ziwei calculation provenance and deliberate exclusions are documented.
- The current repository has no persistence binding or credential requirement.
- Local connection and Cloudflare deployment runbooks are present.

## Outstanding launch checklist

### Repository work

- [ ] Extend request-level invalid-input coverage from the completed Liuyao transport cases to the remaining tools.
- [ ] Add golden fixtures at timezone/DST, solar-term, day/hour, lunar-calendar, and leap-month boundaries.
- [ ] Decide whether the unused `PendingCalculator` migration scaffold should be removed now that both advertised calculators are active.
- [x] Preserve the clean typed-policy review and enforce original Plan 4 Task 8 through the automated package and CI gate.
- [ ] Document the intended production CORS allowlist, rate-limit policy, monitoring signals, and rollback procedure.

### Environment work

- [ ] Connect the production branch to Cloudflare Workers Builds and capture a successful build/deploy result.
- [ ] Verify the public `GET /health` and MCP initialize/tool-call flow over HTTPS.
- [ ] Configure and verify the `inner.lens.io.vn` custom domain.
- [ ] Register the production MCP URL in ChatGPT Developer mode, select the App, create a new chat, invoke real Liuyao, Bazi, and Ziwei tools, confirm the matching school-declared report-v1 Skills use evidence/counter-evidence, and record the date, deployed Worker version, package commit, screenshots, and pass/fail result.
- [ ] Configure edge CORS and rate limits before granting beta access.

## Exit criteria for private beta

Private beta can be marked ready when the automated repository gate remains green, the production Worker passes an MCP smoke test, the registered Inner Lens App is selected in a new ChatGPT chat, real Liuyao/Bazi/Ziwei calls and matching report-v1 Skill behavior are captured, and edge safeguards are confirmed. `initialize`, `tools/list`, configuration files, or local tests alone are insufficient. Deployment and selected-App evidence must be linked from this document rather than inferred.

# SDD Progress — `docs/superpowers/plans/2026-09-01-inner-lens-runtime-interpretation-pipeline.md`

Base: `085a28290c87cd34fa6df57fa14368333ba384c5` (Plan 1 complete, whole-branch review clean, current-head conformance 1227 Worker + 152 site tests).

Execution: fresh implementer per task, task-scoped independent review, original implementer fix rounds, final whole-branch review. No parallel implementers.

## Preflight dependency audit

| Dependency | Ruling |
|---|---|
| Plan 1 runtime/compatibility v2 | Consume the current v2 artifacts as authoritative. Any Plan 2 shape change must use an explicit new version and regenerate downstream compatibility. |
| All 22 method cards unavailable | Preparation preserves unavailable entries and builds an honest limitations-only scaffold. Production validation cannot invent an active claim. Synthetic manifests may test the future active path without changing checked-in activation. |
| Temporal schemas unavailable | A targeted request remains explicitly unavailable until Plans 3–4 supply a compatible canonical temporal envelope. `temporalResult` never upgrades capability by shape alone. |
| Task 2 tool registration versus current fail-closed policy | Registering `prepare_interpretation` removes only the specific “not registered” statement and keeps direct interpretation forbidden. Default plugin routing remains facts-only until Task 6 atomically regenerates Skills. |
| Task 5 report widget versus compatibility v2 | When the authoritative report widget actually exists, Task 5 atomically promotes `reportWidget`, derives its renderer version/digest, and explicitly advances the compatibility contract; `chartWidget` remains independently pinned and unchanged. |
| Task 6 synthesis wording | The approved report-v2 contract is system-owned and does not accept a standalone cross-method report. The synthesis Skill consumes already validated per-system reports and remains metadata/evidence-view only until Plan 5 adds validated-only cross-method synthesis. It must not fabricate or validate a cross-method v2 report in Plan 2. |
| Release versions | Plan 5 owns the final semantic package/plugin/Worker version bump and public release bundle. Plan 2 may advance internal schema/manifest compatibility versions but does not publish or deploy. |

Ruling: preserve report v1 only as historical fixtures until Task 6 atomically switches all four generated Skill entrypoints to report v2. No partial Skill switch is permitted.

Ruling: the stateless Worker cannot enforce global repair history. It validates literal attempts 1 and 2; generated Skills own the one-repair orchestration rule, and documentation must state this limitation.

Task 1: dispatched implementer `/root/plan2_task1_impl` from base `085a28290c87cd34fa6df57fa14368333ba384c5`; brief `task-1-brief.md`; report `task-1-report.md`; temporal input and all current method obligations remain fail-closed/unavailable.

Task 1: implementation DONE at `d10c66a` (`feat: prepare deterministic interpretation contexts`); implementer reports 156 focused tests, Worker build, contract typecheck, and clean diff. Current temporal/method capability remains unavailable; input-confidence falls back to grade D with an explicit missing-grade limitation. Review package `review-085a282..d10c66a.diff`.

Task 1: fix round 1/5 opened because Bazi/Ziwei were cast after evidence traversal rather than authoritatively parsed. Strict runtime parsers must reject invalid cardinality, field domains, cross-field identities, and invented canonical IDs before evidence indexing/digesting.

Task 1: fix round 1/5 partially addressed invented IDs and gross structure, but 5 consistency probes remain open: wrong known Ten-God, wrong known Nayin, overlapping luck periods, duplicate/incorrect Ziwei branches, and wrong known star scope (commits `d10c66a..a166e57`).

Task 1: fix round 2/5 opened to bind those known IDs to calculator-owned exact mappings/tuples and enforce strict luck chronology/non-overlap.

Task 1: fix round 2/5 complete (5 remaining probes addressed, 0 open; commits `a166e57..e4e6a03`). Independent reviewer passed the full 3,120-chart Ziwei sweep in 35.99s.

Task 1: complete (commits `085a282..e4e6a03`, review clean). Preparation now authoritatively parses all three canonical systems before evidence/digest and preserves all unavailable method/temporal states.

Task 2: dispatched implementer `/root/plan2_task2_impl` from base `e4e6a03f89f2ec15914e531fec3b9e4befbfbb62`; brief `task-2-brief.md`; report `task-2-report.md`; policy may acknowledge the registered preparation gate but Skills/default rich interpretation remain unswitched until Task 6.

Task 2: Ruling: public calculator `structuredContent` currently mixes canonical facts with presentation/policy extras, which strict preparation must reject. Add an explicit nested `canonicalResult` projection to Bazi, Ziwei, Liuyao manual, and Liuyao randomized calculation outputs, captured before enrichment; keep legacy top-level fields for chart/widget compatibility. `prepare_interpretation` accepts only that nested exact object, never the full enriched result. Cost if wrong: payloads duplicate canonical facts temporarily, but relaxing strict parsing would allow display hybrids into evidence/digests.

Task 2: Ruling: registering preparation makes the Plan-1 generated compatibility manifest reachable from the Worker. Extend the generated-standards allowlist by that one exact prose-free artifact only; retain categorical rejection of generated OMDS/source/prose artifacts and marker-safe diagnostics.

Task 2: fix round 1/5 opened for two findings: SDK pre-handler schema errors echo hostile keys/enum values instead of the fixed safe envelope; ReadingContract accepts cross-system target granularity such as Bazi `casting-moment`.

Task 2: fix round 1/5 complete (2 addressed, 0 open; commits `225b7ad..841c2ae`, scoped re-review clean).

Task 2: complete (commits `e4e6a03..841c2ae`, review clean). All four calculator paths expose exact nested canonical projections; preparation transport is registered, strict, marker-safe, target/system-aware, and has no widget/Skill switch.

Task 3: dispatched implementer `/root/plan2_task3_impl` from base `841c2aed5a640dc9dac5bf84ca75f8be4f9c3e8a`; brief `.superpowers/sdd/2026-09-01-inner-lens-runtime-interpretation-pipeline/task-3-brief.md`; scope is runtime report-v2 validation only, with no tool registration, fallback, widget, or Skill switch.

Task 3: fix round 1/5 opened after independent review of `210190d`: timeline layers were not bound to cited claim evidence/availability; occurrence grouping treated fields of one canonical array object independently; requested domains, duplicate material claim IDs, and prepared input confidence were not bound. Fix remains validator/tests only with static errors and no capability activation.

Task 3: fix round 1/5 complete: independent scoped re-review approved `210190d..7e64d94`; all 5/5 findings are addressed. Focused runtime/report regression gate: 152 tests passed.

Task 3: complete (commits `210190d..7e64d94`, scoped review approved). Runtime report validation remains limited to canonical evidence binding and static errors; no MCP registration, fallback, widget, Skills, or method activation changed.

Task 4: dispatched fresh implementer `/root/plan2_task4_impl` from base `7e64d94c0f2ac1345953a087ef08c7432eae2f82`; brief `.superpowers/sdd/2026-09-01-inner-lens-runtime-interpretation-pipeline/task-4-brief.md`; scope is literal validation attempts, deterministic facts-only fallback, validator-tool registration, and safe transport composition only.

Task 4: implementation complete at `1c9652e` (`feat: add report repair and facts-only fallback`), pending independent review. RED failed on the missing `validate-interpretation-report` module. GREEN covers valid/repair/facts-only results for Liuyao, Bazi, and Ziwei; authoritative stale-digest recomputation; current unavailable methods; deterministic available-evidence-only fallback; hostile direct/MCP inputs; getter non-invocation; exact 13-tool registration; existing Liuyao/preparation preflight composition; and no report widget metadata. Full `npm run check` passed 1,319 Worker and 152 site tests. Current canonical results expose no canonical time-basis value, so facts-only reports use `timeBasis: null` with the fixed `TIME_BASIS_NOT_CANONICAL` limitation rather than reading display data. The stateless Worker validates literal attempts only; future generated Skills remain responsible for enforcing one repair maximum.

Task 4: fix round 1/5 opened for two P1 findings: definitively unsafe validator arguments fell through to SDK validation, invoking/leaking an accessor and normalizing custom prototypes; and nested candidate report values remained caller-reachable across authoritative async recomputation, permitting a valid result to return a subsequently invalid report.

Task 4: fix round 1/5 complete at `1c7d61a` (`fix: harden report validation boundaries`), pending re-review. A connected real `McpServer`/in-memory transport regression now proves accessor, custom-prototype, and cyclic validator arguments are intercepted with fixed `VALIDATION_UNAVAILABLE` before SDK inspection, while Liuyao and preparation composition remains unchanged. The validator now descriptor-snapshots the complete JSON-compatible input before its first await and the final result union reuses the sole runtime report-v2 boundary. Caller mutations, nested arrays/objects, accessors, cycles, custom prototypes, and proxy-backed reports cannot alter or leak into the returned report. Focused runtime/MCP gate passed 97 tests; full `npm run check` passed 1,323 Worker and 152 site tests.

Task 4: fix round 2/5 initially stopped at the runtime boundary because Cloudflare Workers does not implement `util.types.isProxy` and the configured Worker has no Node compatibility flag. Controller ruling amended the brief: public MCP transport is JSON; ordinary accessor-bearing objects retain the no-getter guarantee; Proxy objects are outside JSON transport and may execute reflective traps, but direct/connected protected calls must still return the fixed marker-free result and never reach SDK diagnostics. No `nodejs_compat`, compatibility-date, or deployment change is permitted.

Task 4: fix round 2/5 complete at `1593d30` (`fix: guard interpretation request accessors`), pending re-review. Connected RED reproduced the `params.name` getter running twice on a real `McpServer` before SDK diagnostics. The preflight now classifies the full request envelope and protected tool name through own descriptors, owns accessor-bearing ambiguous calls with fixed `VALIDATION_UNAVAILABLE`, and preserves normal unrelated calls plus Liuyao/preparation composition. After descriptor traversal has rejected ordinary accessors, the platform structured-clone algorithm rejects Proxy-backed direct or connected inputs; tests document nonzero reflective Proxy traps while proving throwing property-read traps remain untouched and no marker reaches a response. Focused gate passed 103 tests; contract typecheck, Worker build, Wrangler dry-run, and diff check passed; full `npm run check` passed 1,329 Worker and 152 site tests.

Task 4: scoped re-review approved for commits `1c9652e..1593d30`; 0 findings remain. Reviewer verification passed 86 focused tests and a Wrangler dry-run. Approval includes the amended transport ruling: public MCP input is JSON, ordinary accessors retain the no-getter guarantee, and Proxy trap side effects are outside that transport guarantee while protected Proxy-backed calls remain fixed, marker-free, and outside SDK diagnostics.

Task 4: complete (commits `1c9652e..1593d30`, scoped re-review approved). Report repair, deterministic facts-only fallback, validator registration, safe transport composition, immutable report snapshots, accessor-selected-tool interception, and the amended JSON/Proxy boundary are closed with no remaining findings; no widget metadata, Skills, method activation, runtime compatibility change, or deployment was added.

Task 5: dispatched fresh implementer `/root/plan2_task5_impl` from base `1593d3038b29a45583bd0fc034eddfd345457e4d`; brief `.superpowers/sdd/2026-09-01-inner-lens-runtime-interpretation-pipeline/task-5-brief.md`; scope includes only the authoritative report widget, the facts-only authoritative language field, and atomic compatibility v3 report-widget promotion. Chart rendering, Skills, method/temporal activation, release versions, network/persistence, and deployment remain out of scope.

Task 5: implementation ready for the exact `feat: render validated interpretation reports` commit and independent review. RED covered absent presentation modules/resource/template, absent fallback language, compatibility v2/unavailable report widget, empty-section availability, and incomplete validated header metadata. GREEN covers strongly parsed valid/facts-only/repair states; both/neither/action mismatch rejection; complete EN/VI header and fallback labels; inert hostile markup; exact three actions when present and explicit unavailable states for the current limitations-only valid report; evidence audit details; empty-CSP local-only Skybridge publication; validator-only report template ownership; unchanged chart renderer; fallback language derived only from `readingContract.language`; and compatibility v3 derived from `REPORT_WIDGET_RENDERER_VERSION = 1`. Focused gate passed 9 files / 106 tests before the final two RED/GREEN additions; the final report suite passed 12 tests. Full `npm run check` passed 93 Worker files / 1,345 tests and 14 site files / 152 tests, including Worker/site builds, contract typecheck, generated-artifact/Skill freshness, and plugin package conformance. Wrangler dry-run bundled successfully. No production method card, temporal layer, release version, Skill, deployment, or chart behavior was changed.

Task 5: fix round 1/5 complete after review found that the browser dispatcher did not enforce the authoritative validation-result union. RED actual-widget tests reproduced hostile schema versions, invalid attempts/errors, stale and unexpected keys, duplicate material claim IDs, target/reference violations, malformed fallback structure, stale DOM after invalid globals, missing visible report schema version, and 100,000-character overflow. The fix generates a closed-world standalone browser validator from the authoritative runtime union plus canonical report-v2 schema, adds freshness to conformance, reuses the shared target-period validator, enforces remaining render-relevant uniqueness/reference invariants, clears before every globals update, exposes the report schema version, and applies global bounded wrapping. Focused verification passed 9 files / 119 tests plus 8 conformance-metadata tests; full `npm run check` passed 93 Worker files / 1,356 tests and 14 site files / 152 tests. Wrangler dry-run read 57 assets at 2,958.14 KiB upload / 607.24 KiB gzip, an increase of 152.66 KiB raw / 18.57 KiB gzip from the pre-fix bundle. Chart rendering, Skills, method/temporal activation, release version 0.2.1, and deployment remain unchanged.

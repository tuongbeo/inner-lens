# Plan 2 whole-review fix wave 4 report — active thin Guidance

Base: `954e6b2`

## Scope and result

Addressed only whole-review finding 5.

- Public MCP Guidance now describes the active sequence: calculate; pass the exact current-conversation nested `canonicalResult` to `prepare_interpretation`; follow the matching generated Skill; complete the ordered method pack; draft report v2; call `validate_interpretation_report`; and render only its returned `validatedReport` or deterministic facts-only fallback in the authoritative report widget.
- The retry boundary is explicit: the stateless Worker validates the literal `attempt`; generated Skills own the one-repair maximum; an invalid attempt 2 becomes deterministic facts-only output.
- Current capability truth is explicit: every production interpretation method and rich temporal schema remains unavailable, so normal current outputs are honest limitations-only version-2 reports and timing/domain conclusions remain unavailable.
- `prepare_interpretation` and `validate_interpretation_report` tool descriptions now refer to the active generated Skills and report pipeline instead of future or unreleased work.
- Guidance remains routing- and safety-only. It contains no method workflow prose, interpretation corpus, source excerpts, or embedded canonical method data.
- Subject isolation, no-memory, confirmation, time-basis, no-clock-inference, safety, no-overview, and cross-method boundaries remain intact.

No method card, claim rule, source, school, parser, calculator, temporal contract, report schema, widget, Skill generation, compatibility/version artifact, App mapping, endpoint, deployment, persistence, server LLM, vector database, evaluation corpus, or microservice changed.

## TDD evidence

### RED — stale public Guidance

```text
npx vitest run test/plugin/conversation-policy.test.ts test/conversation-policy.test.ts test/mcp-tool-schema.test.ts test/http.test.ts
```

Before implementation, 10 assertions failed because Guidance still said the validator and Skills were later/future work. The failures covered:

- missing active prepare/Skill/validator/report-widget sequence;
- missing limitations-only current-capability truth;
- missing literal-attempt and one-repair ownership;
- stale `matching future Inner Lens Skill sequence` tool metadata.

### GREEN — active pipeline Guidance

The same focused policy and tool-metadata command passed 4 files / 53 tests after the minimal production change.

Expanded policy, MCP, Skills-forward, and E2E coverage passed:

```text
npx vitest run test/plugin/conversation-policy.test.ts test/conversation-policy.test.ts test/mcp-tool-schema.test.ts test/http.test.ts test/plugin/skills-forward.test.ts test/e2e-interpretation-pipeline.test.ts
npm run check:skills
npm run test:e2e
npm run test:interpretation-pipeline
```

Outputs:

- focused matrix: 6 files / 88 tests passed;
- generated Skills freshness passed;
- legacy three-system E2E: 1 file / 5 tests passed;
- interpretation-pipeline E2E: 1 file / 6 tests passed.

## Environmental failure investigation

The first full `npm run check` attempt failed while an adversarial composed-gate fixture ran `git commit`, with `No space left on device`. Systematic isolation reproduced ENOSPC in the same test with only about 265–274 MiB free. The Guidance diff did not touch that fixture or any conformance generator.

After only old Plan 2 Wrangler temporary outputs were removed, free space increased to about 339 MiB. Without any code workaround, the isolated test then passed 1 file / 2 tests in 56.78 seconds. This confirms the failure was environmental; no retry, fixture, or conformance behavior was changed.

## Full verification

```text
npm run check
npm run typecheck:contracts
npm run build:worker
npx wrangler deploy --dry-run --outdir <temporary-directory>
git diff --check
```

Outputs:

- interpretation-pipeline E2E: 1 file / 6 tests passed;
- Worker: 95 files / 1,505 tests passed;
- site: 14 files / 152 tests passed;
- OMDS, runtime-manifest, compatibility, browser-contract, generated-Skill, and plugin-package freshness passed;
- Worker/site builds and contract typecheck passed;
- Wrangler 4.86.0 read 57 assets and bundled 2,966.27 KiB raw / 609.16 KiB gzip with no bindings; dry-run exited without deployment;
- `git diff --check` passed.

## Commit

Conventional commit prepared as `fix: align guidance with active report pipeline`. No push or deployment performed.

# Plan 2 whole-review fix wave 4 — fix round 1 report

Base: `a8a0122`

## Finding and scope

The scoped reviewer found that the Worker Guidance had been corrected while `.codex-plugin/plugin.json` still advertised interpretation as unavailable until a future pipeline release. Its three default prompts also preserved the historical facts-and-limitations-only route and explicitly avoided the generated Skills.

This round changes only plugin presentation metadata and its narrow contract assertions:

- package description and interface descriptions now advertise the active generated-Skill, report-v2 validator, and authoritative-widget route;
- all three default prompts name their system and request the same active route;
- presentation remains honest that every production interpretation method and rich temporal schema is unavailable, so current outputs are limitations-only;
- stale future, unreleased, pipeline-unavailable, and `interpretation unavailable` release wording is rejected.

The plugin/package version remains `0.2.1`. Runtime, tool schemas, generated Skills, method/temporal activation, compatibility artifacts, App mapping, MCP endpoint, deployment, persistence, corpus, server LLM, vector database, evaluation corpus, and microservice architecture are unchanged.

## TDD evidence

### RED

```text
npx vitest run test/plugin/manifest.test.ts test/plugin/package-check.test.ts
```

Output before the manifest change: 1 intended failure in the manifest presentation contract; the first default prompt did not advertise its generated Skill. Package conformance remained green.

### GREEN

The same command passed 2 files / 79 tests after the minimal manifest change.

Expanded seam verification:

```text
npx vitest run test/plugin/manifest.test.ts test/plugin/package-check.test.ts test/plugin/conversation-policy.test.ts test/conversation-policy.test.ts test/plugin/skills-forward.test.ts test/e2e-interpretation-pipeline.test.ts
npm run check:plugin
npm run check:skills
npm run test:e2e
npm run test:interpretation-pipeline
```

Outputs:

- focused manifest/package/Guidance/Skills/E2E matrix: 6 files / 125 tests passed;
- plugin package and generated Skills freshness passed;
- legacy three-system E2E: 1 file / 5 tests passed;
- interpretation-pipeline E2E: 1 file / 6 tests passed.

## Full verification

```text
npm run check
npm run typecheck:contracts
npm run build:worker
npx wrangler deploy --dry-run --outdir <temporary-directory>
git diff --check
```

Outputs:

- Worker: 95 files / 1,505 tests passed;
- site: 14 files / 152 tests passed;
- all generated-artifact and package freshness checks passed;
- Worker/site builds and contract typecheck passed;
- Wrangler 4.86.0 read 57 assets and bundled 2,966.27 KiB raw / 609.16 KiB gzip with no bindings; dry-run exited without deployment;
- `git diff --check` passed.

## Commit

Conventional commit prepared as `fix: advertise active interpretation pipeline`. No push or deployment performed.

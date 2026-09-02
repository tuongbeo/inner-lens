# Connect Inner Lens to ChatGPT

## Foundation Private Beta package

The committed `0.3.0` package exposes one read-only MCP server at
`https://inner.lens.io.vn/mcp`. It is the **foundation-private-beta** channel:
it provides deterministic facts only and a limitations-only report boundary, not a
full interpretation service. The stateless Worker contains no credentials, request
headers, user identity, storage permission, or server-side interpretation
corpus.

The package maps the existing Inner Lens App as
`plugin_asdk_app_6a8cf17622b081919d6a8b27deed4004` and includes four packaged Skills.
ChatGPT may route a packaged Skill by system and school, but the
committed mapping makes the package connectable only; it is not proof that an
App was selected or that ChatGPT returned a real tool invocation result in a
new chat. `.app.json` is added only after a real registered App or connector ID
is available; never substitute the plugin slug for that ID.

`prepare_interpretation` and `validate_interpretation_report` enforce the
Prepare → Reason → Validate → Render boundary. Calculation tools provide
canonical facts; the validator permits only a limitations-only report or a
calculated-facts-only fallback. The report resource is authoritative only after
that validation succeeds.

All Plan 3–4 production methods and all system-specific temporal schemas remain
unavailable in this release. Do not infer rich claims, predictions, targeted
timing, or unreviewed mappings from facts, labels, or a packaged Skill. A future
activation requires its own reviewed method and temporal schema work; it is not
enabled by this package or by passing local checks.

## Automated repository gate

Run the exact candidate gate from a clean checkout:

```bash
npm ci
npm run check:conformance
npx tsx scripts/sync-liuyao-oracles.ts --check
git diff --exit-code
```

`check:conformance` validates the generated policy and compatibility artifacts,
the foundation release record, package mapping and links, report boundary,
builds, contract checks, the interpretation pipeline, and the full test suite.
The checks establish repository conformance only. They do not establish preview
deployment, production deployment, or selected-App behavior.

For the Task 4 exact-candidate handoff, also run `git diff --check` after the
read-only sequence above; it adds whitespace validation without replacing the
canonical clean-diff check.

## Generated-artifact maintenance

Generated artifacts may be deliberately refreshed with:

```bash
npm run generate:omds
npm run generate:runtime-manifest
npm run generate:compatibility
npm run generate:skills
```

Their write-mode output does not prove conformance. Review and commit it, then
run the read-only gate above against the resulting exact commit.

## Selected-App proof: three separate systems

Only after the production App is available, select Inner Lens and use a separate
new ChatGPT conversation for each system:

1. Complete the Liuyao confirmation flow and verify one real Liuyao tool
   result.
2. Complete the Bazi birth-detail confirmation flow and verify one real Bazi
   tool result.
3. Complete the Ziwei birth-detail confirmation flow and verify one real Ziwei
   tool result.

For each result, verify the foundation behavior remains limitations-only or
falls back to calculated facts only. `initialize`, `tools/list`, a connection
configuration, or prose without a real tool result does not pass this gate.
Record only the required metadata—system, tool name, result kind, timestamp,
and bounded evidence reference—in the release record; do not record prompts,
responses, birth details, or casting questions.

## Deployment authorization

Repository conformance does not authorize a deployment. Uploading a preview
requires explicit authorization immediately before `npm run preview`. Promoting
the accepted preview requires separate explicit authorization immediately before
`npm run promote:foundation -- --version-id <accepted-preview-version-id> --percentage 100 --yes`. Automatic and rebuild-based production deployment are
disabled for this release path. The preview must be accepted and recorded before
production promotion; neither action is implied by the other.

## Local-development override

For local development, start the Worker with `npm run dev` and configure the
consuming development client to use `http://localhost:8787/mcp`. Do not commit a
local override to `.mcp.json`; the release manifest continues to use the
production HTTPS endpoint. A local health response is not a substitute for the
three selected-App/new-chat checks.

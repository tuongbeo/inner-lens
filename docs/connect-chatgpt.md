# Connect Inner Lens to ChatGPT

## Full-interpretation package

The committed `1.3.0` package exposes one read-only MCP server at
`https://inner.lens.io.vn/mcp`. It is the **full-interpretation** channel
(`releasePolicy.interpretationAvailability: domain-rich` in
`compatibility/inner-lens-compatibility.yaml`). The Worker itself returns
deterministic facts only: every interpretive claim is drafted outside it and is
admitted only by `validate_interpretation_report`. The stateless Worker contains
no credentials, request headers, user identity, storage permission, or
server-side interpretation corpus.

`standards/activation/method-activation.yaml` is the authoritative activation
record. It currently activates 19 reviewed method cards — all 7 Liuyao cards at
the casting moment, 4 Bazi cards (`bazi.method.strength-balancing.v1`,
`bazi.method.ziping-structure.v1`, `bazi.method.career-attribution.v1` and
`bazi.method.relationship-attribution.v1`; the two attribution cards return
only reviewed, source-cited attributions, and none are shipped yet), 6 Ziwei
cards at the natal layer (including `ziwei.method.career-attribution.v1` and
`ziwei.method.relationship-attribution.v1`, which return only reviewed,
source-cited attributions; none are shipped yet), 1 Ziwei card (`ziwei.method.long-cycle.v1`) that reports only the
calculator-computed decade palace and time window, and 1 Ziwei card
(`ziwei.method.annual-cycle.v1`) that reports only the calculator-computed
annual palace and year window together with the calculated annual
four-transformation set, without interpretation. A validated report can therefore carry real claims, each owned by a
reviewed claim rule and cited to canonical evidence from the prepared context.
Every remaining method card, every forecast layer (long-cycle, annual, monthly,
daily) other than those calculated Ziwei decade and annual windows, and the rich temporal
schemas other than `ziwei.temporal` stay unavailable and must appear as
explicit limitations rather than being filled in. Do not infer a prediction,
targeted timing, or an unreviewed mapping from facts, labels, or a packaged
Skill. Activating anything further requires its own reviewed method and temporal
schema work; it is not enabled by this package or by passing local checks.

The package maps the existing Inner Lens App as
`plugin_asdk_app_6a8cf17622b081919d6a8b27deed4004` and includes four packaged Skills.
ChatGPT may route a packaged Skill by system and school, but the
committed mapping makes the package connectable only; it is not proof that an
App was selected or that ChatGPT returned a real tool invocation result in a
new chat. `.app.json` is added only after a real registered App or connector ID
is available; never substitute the plugin slug for that ID.

`prepare_interpretation` and `validate_interpretation_report` enforce the
Prepare → Reason → Validate → Render boundary. Calculation tools provide
canonical facts; the validator admits a candidate report only when every
material claim is owned by an active reviewed claim rule and cited to the
prepared canonical evidence at an available temporal layer, and otherwise
returns exactly one repair opportunity and then a calculated-facts-only
fallback. The report resource is authoritative only after that validation
succeeds.

## Install the personal plugin from a marketplace

The repository root is the installable package. Point a personal plugin
marketplace loader (or a Codex-compatible personal-plugin installer) at this
checkout; it reads `.codex-plugin/plugin.json`, which in turn resolves three
companion files relative to the repository root:

- `skills` → `./skills/`, the four packaged Skills
  (`interpret-liuyao`, `interpret-bazi`, `interpret-ziwei`,
  `synthesize-metaphysics`).
- `mcpServers` → `./.mcp.json`, pinning the production endpoint
  `https://inner.lens.io.vn/mcp`.
- `apps` → `./.app.json`, mapping `inner-lens` to the registered App ID
  `plugin_asdk_app_6a8cf17622b081919d6a8b27deed4004`.

After installation, confirm the loader displays the `Inner Lens` plugin, its
four Skills, and the mapped App connection. That display is a packaging fact
only: it shows the loader parsed and accepted the manifests, not that ChatGPT
selected the App or executed a real tool call. Proceed to "Selected-App
proof" below before treating anything as verified.

## Automated repository gate

Run the exact candidate gate from a clean checkout:

```bash
npm ci
npx tsx scripts/check-private-owner-attestations.ts
npm run check:full-release
```

`check:conformance` validates the generated policy and compatibility artifacts,
the foundation release record, package mapping and links, report boundary,
builds, contract checks, the interpretation pipeline, and the full test suite.
`check:full-release` layers on every oracle sync check (Liuyao, Bazi temporal,
Ziwei temporal), the deterministic full-release conformance matrix and
adversarial cases, the production smoke script's own unit tests (never a real
network call), the report/chart widget tests, and a final
`git diff --exit-code`. The checks establish repository conformance only. They
do not establish preview deployment, production deployment, or selected-App
behavior; promoting to production separately requires
`npm run smoke:production` (or `npx tsx scripts/smoke-production-mcp.ts <endpoint>`)
to pass against the real endpoint, run by a human, never by this gate.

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

For each result, verify what this channel actually promises, not the retired
foundation behavior: a validated report whose every material claim is owned by
one of the activated method cards' reviewed claim rules and cited to canonical
evidence, with explicit limitations — never invented content — for every method
card, obligation, or temporal layer the manifest leaves unavailable. For Liuyao
and Ziwei that means real interpretive content is expected; for Bazi it means
content from the packaged default school `bazi.school.ziping-structure.v1`
(its active `bazi.method.ziping-structure.v1` card; its active
`bazi.method.career-attribution.v1` card can surface nothing yet because the
shipped attribution catalog is empty, so the report carries only the required
AI-review attribution limitation for it; Zhongzhou Ziwei reports now also
carry `ATTRIBUTION_REVIEW_LIMITATION` because the Ziwei career-attribution card
is active with an empty catalog), or from
`bazi.method.strength-balancing.v1` on an explicit
`bazi.school.strength-balancing.v1` override. An explicit
`bazi.school.climate-adjustment.v1` override activates no card and is expected
to yield limitations for all of its obligations. A calculated-facts-only result passes only when the validator
itself returned that fallback for a candidate it rejected twice; a report that
carries no claim at all for a system whose cards are active is a failure of
this gate, not a pass. `initialize`, `tools/list`, a connection
configuration, or prose without a real tool result does not pass this gate.
Record only the required metadata—system, tool name, result kind, timestamp,
and bounded evidence reference—in the release record; do not record prompts,
responses, birth details, or casting questions.

## Deployment workflow

Cloudflare Workers Builds automatically uploads preview versions for
non-production branches and runs `npm run deploy` after the `main` build passes.
Merging a reviewed pull request to `main` therefore authorizes a production
deployment. Repository conformance and transport health still do not establish
selected-App behavior; complete the three separate new-chat checks after the
production deployment.

## Local-development override

For local development, start the Worker with `npm run dev` and configure the
consuming development client to use `http://localhost:8787/mcp`. Do not commit a
local override to `.mcp.json`; the release manifest continues to use the
production HTTPS endpoint. A local health response is not a substitute for the
three selected-App/new-chat checks.

## Uploading to the plugin dashboard

The dashboard ZIP differs from this repository package. See [Packaging Inner Lens for the ChatGPT plugin dashboard](plugin-packaging.md).

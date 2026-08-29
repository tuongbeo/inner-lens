# End-to-end test plan: Ziwei, Bazi, and Liuyao

## Purpose

Verify that a client can complete each supported divination journey through the public, stateless MCP endpoint before release. The automated suite calls the Worker entry point with real JSON-RPC `tools/call` requests; it does not bypass the MCP transport by invoking calculators directly.

## Scope and release gate

| Journey | Happy path | Safety/error path | Release criterion |
| --- | --- | --- | --- |
| Bazi | Confirmed birth details produce four pillars and interpretation policy | Unconfirmed birth details are rejected | All assertions pass |
| Ziwei | Confirmed birth details produce twelve palaces and five interpretation domains; the exact returned `rawProfile` exports to accessible SVG and text | Shared birth-confirmation rejection covers the profile entry point | All assertions pass |
| Liuyao | Six manual lines retain bottom-to-top order and produce primary/changed charts | Unconfirmed question is rejected | All assertions pass |

The pull request is ready only when `npm run check`, `npm run test:e2e`, and `git diff --check` pass. A real ChatGPT refresh remains a separate deployment acceptance check because it requires a reachable deployment and ChatGPT client.

## Automated scenarios

1. **Bazi profile:** submit a named subject, unambiguous Gregorian date, local time, IANA timezone, place, gender, and explicit confirmation. Assert the Bazi system identifier, four pillars, audited input, current-conversation-only policy, and agreement between text and structured MCP content.
2. **Ziwei calculation and export:** submit confirmed birth details, assert twelve palaces and five interpretation domains, then pass the exact `rawProfile` into `export_ziwei_chart`. Assert twelve rendered palaces, an accessible script-free SVG, a twelve-palace plain-text alternative, and agreement between text and structured content.
3. **Liuyao manual chart:** submit six line values in bottom-to-top order with a confirmed question. Assert input order is preserved, six primary lines exist, changing lines produce a changed hexagram, and isolation/persistence policy is returned.
4. **Fail-closed confirmation:** send false birth confirmation and false Liuyao question confirmation. Assert both calls return MCP tool errors with actionable clarification messages.

## Commands

```sh
npm run check
npm run test:e2e
git diff --check
```

## Manual deployment acceptance

After deploying the candidate commit to a non-production endpoint:

1. Refresh the plugin/actions in ChatGPT and confirm `tools/list` imports without an invalid-schema error.
2. Run one new chat per system and verify ChatGPT asks for missing confirmation rather than inventing details.
3. For Ziwei, verify all twelve palaces are legible in both wide and narrow layouts and the text alternative is available.
4. Start a separate chat and verify no name, birth data, question, chart, or interpretation from the prior chat appears.
5. Record deployment URL, commit SHA, client/browser version, screenshots, and pass/fail evidence in the PR.

These manual checks must not be reported as passed from the local automated suite.

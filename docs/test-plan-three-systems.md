# End-to-end test plan: Ziwei, Bazi, and Liuyao

> **Superseded as of 2026-09-04 (Plan 5, branch
> `claude/superpowers-subagent-development-e7p29g`).** This plan was written
> for the `0.3.0` **foundation-private-beta** candidate, where every method
> card was deliberately `unavailable` and a "successful limitations-only
> result from `validate_interpretation_report`" (step 2 of "Manual deployment
> acceptance", below) was the expected release-gate outcome. That is no longer
> the current state. This branch moved the release to version `1.0.0` on the
> **full-interpretation** channel
> (`releasePolicy.interpretationAvailability: domain-rich`) with **12 active
> reviewed method cards**: all 7 Liuyao cards at the casting moment, 1 Bazi
> card (`bazi.method.strength-balancing.v1`) and 4 Ziwei cards at the natal
> layer. For those systems, a limitations-only or claim-free result is no
> longer an acceptable baseline outcome — it is a gate failure, matching the
> corrected acceptance criterion in
> [connect-chatgpt.md](connect-chatgpt.md#selected-app-proof-three-separate-systems).
>
> For the authoritative current state, read
> `standards/activation/method-activation.yaml` (the activation record itself),
> `compatibility/inner-lens-compatibility.yaml` (the release policy), and the
> two approved reviews of that release,
> [methodology](reviews/full-release-methodology-review.md) and
> [security](reviews/full-release-security-review.md). Do not treat any
> availability, channel, version, or method-state statement below as current.
> This file is retained as the historical record of the `0.3.0` release
> boundary and is scheduled for a full rewrite when the real deployment work
> runs.

## Purpose

Verify that a client can complete each supported divination journey through the public, stateless MCP endpoint before release. The automated suite calls the Worker entry point with real JSON-RPC `tools/call` requests; it does not bypass the MCP transport by invoking calculators directly.

## Scope and release gate

| Journey | Happy path | Safety/error path | Release criterion |
| --- | --- | --- | --- |
| Bazi | Confirmed birth details produce four pillars and interpretation policy | Unconfirmed birth details are rejected | All assertions pass |
| Ziwei | Confirmed birth details produce twelve palaces and five interpretation domains; the exact returned `rawProfile` exports to accessible SVG and text | Shared birth-confirmation rejection covers the profile entry point | All assertions pass |
| Liuyao | Six manual lines retain bottom-to-top order and produce primary/changed charts | Unconfirmed question is rejected | All assertions pass |

The pull request is ready only when the complete local gate below and
`git diff --check` pass. The unpromoted preview proves transport only: health,
MCP negotiation, calculation, limitations-only preparation, and validation.
Because the packaged App mapping targets production, real ChatGPT selected-App
invocations are a separate post-promotion gate. A preview `tools/list` response
or calculator response alone passes neither boundary.

## Automated scenarios

1. **Bazi profile:** submit a named subject, unambiguous Gregorian date, local time, IANA timezone, place, gender, and explicit confirmation. Assert the Bazi system identifier, four pillars, audited input, current-conversation-only policy, and agreement between text and structured MCP content.
2. **Ziwei calculation and export:** submit confirmed birth details, assert twelve palaces and five interpretation domains, then pass the exact `rawProfile` into `export_ziwei_chart`. Assert twelve rendered palaces, an accessible script-free SVG, a twelve-palace plain-text alternative, and agreement between text and structured content.
3. **Liuyao manual chart:** submit six line values in bottom-to-top order with a confirmed question. Assert input order is preserved, six primary lines exist, changing lines produce a changed hexagram, and isolation/persistence policy is returned.
4. **Fail-closed confirmation:** send false birth confirmation and false Liuyao question confirmation. Assert both calls return MCP tool errors with actionable clarification messages.

## Commands

```sh
npm ci
npm run check
npm run test:e2e
npm run test:site:e2e
npm run test:site:visual
npm run test:lighthouse
git diff --check
```

`npm run test:e2e` is the real MCP transport suite for the Ziwei, Bazi, and
Liuyao journeys listed above. The site browser, visual-regression, and
Lighthouse commands are independent public-site gates. Lighthouse writes only
ignored filesystem reports under `.lighthouseci/`; it does not upload them.

## Manual deployment acceptance

After uploading the exact candidate as an unpromoted preview:

1. On the exact unpromoted preview version, verify `/health`, then send MCP
   `initialize` and `tools/list` requests without schema errors.
2. Run the metadata-only release smoke for Liuyao, Bazi, and Ziwei. For each
   system it must calculate, pass the exact nested `canonicalResult` to
   `prepare_interpretation`, confirm every production method and non-natal
   temporal capability remains unavailable, and obtain a successful
   limitations-only result from `validate_interpretation_report`.
3. After separate authorization promotes that exact accepted version, run one
   new production ChatGPT conversation per system with Inner Lens selected.
   Confirm each response contains an actual tool result; prose without a tool
   result, preview transport, or `tools/list` by itself is a failure.
4. In each new chat, verify ChatGPT asks for missing confirmation
   rather than inventing details.
5. For Ziwei, verify all twelve palaces are legible in both wide and narrow
   layouts and the text alternative is available.
6. Start a separate chat and verify no name, birth data, question, chart, or
   interpretation from the prior chat appears.
7. Record the preview transport metadata and the separate production
   selected-App metadata, client/browser version, screenshots, and pass/fail in
   [site-release-checklist.md](site-release-checklist.md).

These manual checks must not be reported as passed from the local automated suite.

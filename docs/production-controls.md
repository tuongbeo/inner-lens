# Production controls: CORS, rate limits, monitoring, rollback

This document is the intended production policy referenced by the
[private beta implementation status](private-beta-implementation-status.md) checklist item
"Document the intended production CORS allowlist, rate-limit policy, monitoring signals, and
rollback procedure." None of this is enforced by application code today except where noted;
the rest must be configured in the Cloudflare dashboard for the `inner.lens.io.vn` zone before
granting wider access.

## CORS

`src/index.ts` currently sets `Access-Control-Allow-Origin: *` on every route (`/health`,
`/mcp`, and 404s), with no `Access-Control-Allow-Credentials` header.

**Keep it wildcard for `/mcp` and `/health` at launch.** This is a deliberate choice, not an
oversight:

- ChatGPT does not publish a fixed browser `Origin` for Apps SDK MCP calls, and the connection
  is registered per-user in ChatGPT Developer mode rather than pinned to one known domain, so a
  narrow allowlist would need to include undocumented and potentially changing origins.
- The endpoint requires no authentication, sets no cookies, and returns no user-specific or
  persisted data (see the stateless design in `docs/architecture.md`). A wildcard `Origin` does
  not leak privileged information because there is no session or credential to leak — the
  security boundary here is "stateless, no persistence, no secrets," not CORS.
- `Access-Control-Allow-Credentials` must never be set to `true` on this Worker; if that ever
  changes (e.g. a future authenticated tier), CORS must be revisited before wildcarding again.

If a future requirement narrows this (e.g. a browser-based admin surface), restrict that new
route specifically rather than tightening `/mcp`, which needs the open policy to keep working
with ChatGPT.

## Rate limiting

Not implemented in `wrangler.jsonc` — Cloudflare Workers routes on a custom domain are rate
limited at the zone/WAF layer, not in the Worker config. Before granting access beyond the
private beta reviewer:

1. In the Cloudflare dashboard for the `inner.lens.io.vn` zone, go to **Security → WAF → Rate
   limiting rules**.
2. Add a rule scoped to `POST /mcp` (and `GET /health` separately, with a higher ceiling):
   - Suggested starting point: 60 requests/minute per IP for `/mcp`, block for 10 minutes on
     breach. Adjust after observing real ChatGPT traffic patterns in beta — a single
     conversation can legitimately fire several tool calls in quick succession.
   - Exclude `OPTIONS` preflight requests from the count if the rule engine supports it, since
     browsers/proxies may send one per call.
3. Keep `GET /health` on a separate, more permissive rule since it's used for uptime checks.

## Monitoring signals

`wrangler.jsonc` already enables Workers Observability at a 10% head sampling rate. In addition:

- **Cloudflare Workers Analytics** (dashboard → Workers & Pages → inner-lens → Metrics): watch
  request volume, error rate (non-2xx from `/mcp`), and CPU time per invocation.
- **Alert on**: a sustained 5xx rate above baseline, a CPU-time or invocation-count spike
  (possible abuse or a runaway client retry loop), and `/health` returning non-200 (deployment
  or DNS regression — see `docs/connect-chatgpt.md`'s troubleshooting note).
- **Do not** log request bodies (birth data, questions) in any observability sink; confirm this
  before wider access, since head sampling captures request metadata by default.

## Rollback procedure

The Foundation Private Beta deploys the production `main` branch automatically
through Cloudflare Workers Builds (see `docs/deploy-cloudflare.md`). To roll back
a bad production deployment:

1. Dashboard → **Workers & Pages → inner-lens → Deployments**, find the last known-good
   deployment, and use **Rollback to this deployment**. This is immediate and does not require a
   new build.
2. If the deployed version corresponds to a code regression, revert the
   offending commit through a reviewed pull request. Merging the revert causes
   Workers Builds to deploy the restored code.
3. Re-verify `GET /health` and a `tools/list` MCP call against production before considering the
   incident closed.

## Accepted architectural boundary: claim wording is not machine-checked against its claim rule

**Recorded 2026-09-04, for release channel `full-interpretation` at version `1.0.0`. Raised as
finding M-7 of `docs/reviews/full-release-methodology-review.md`; accepted as a known boundary,
not carried forward silently.**

Every interpretive claim this service returns is machine-enforced along four axes, at request
time, in `src/interpretation/runtime/validate-runtime-report.ts`:

- **Evidence**: each material block must cite at least one evidence reference, and every
  reference must resolve to the freshly rebuilt canonical evidence index with a matching
  `factPath`, `canonicalIds` and `provenanceRef`. `display*` paths are forbidden, and one
  canonical occurrence cannot be double-counted for a method and layer.
- **Ownership**: the cited claim rule must exist in the generated runtime manifest, be owned by
  the cited method card, be listed by that card, and that card must be `state: active` for the
  single school profile in the report header.
- **Category**: the claim's category must be one the cited card is allowed to own.
- **Countercheck**: a card that declares `requiresCountercheck: true` must be answered with
  counter evidence, or with a limitation that explicitly bounds the missing countercheck.

What is **not** machine-checked at request time is the *wording*. Nothing compares the rendered
prose of `centralFinding`, `mechanism`, `favorableExpression`, `adverseExpression`,
`activationConditions`, `observableSignals`, or `recommendations[].text` against the owning claim
rule's `allowedObservation` or `prohibitedConclusions` (`src/standards/claim-rule-review.ts`).
Those fields are loaded, schema-checked, and review-gated as *standards content*, but they are
never consulted by the runtime validator.

The safety machinery that does read them runs at **generation** time on the method cards, not at
request time on report prose: `assertSafeMethodCard` (`src/policies/method-safety.ts`) is called
only from `scripts/generate-omds.ts`, and it validates declared safety *structure* — its own test
(`test/standards/method-safety.test.ts`) documents the scope explicitly by asserting that a card
whose workflow text says "The person will die next year." does **not** throw.

So the precise guarantee is: **claim wording is model-authored under Skill instruction; the runtime
machine-checks evidence, ownership, category, countercheck, and claim-rule safety *structure*, but
does not machine-check rendered prose content against `allowedObservation` /
`prohibitedConclusions` at request time.** This release is the first in which material blocks are
actually populated and rendered, so it is also the first in which that boundary has a user-facing
surface.

This is accepted for this channel, on these grounds: the closed report-v2 schema
(`additionalProperties: false` throughout, plus a numeric-outcome deny-list) makes a numeric score
or likelihood field unrepresentable; a rejected candidate's prose is structurally unreachable from
rendered markup (`src/presentation/report-renderer.ts` reads only `nextAction`,
`calculationDigest`, `validatedReport` and `fallback`); every claim headline is displayed above the
canonical evidence that justifies it; and the generated Skills carry the per-claim-rule
`allowedObservation`/`prohibitedConclusions` text as their own drafting instruction. It is a
boundary in what the *server* enforces, not an absence of controls.

Do not describe this release as "every interpretive claim traces to an approved claim rule"
without that qualification. A future tier wanting request-time wording enforcement would need a
bounded, declarative constraint per claim rule (required phrase shapes, a mood/modality bound, or
a length bound) — deliberately not a model call, which the release's own no-LLM-evaluation
constraint forbids.

## Accepted risk: the birth-data confirmation token is advisory, not a cryptographic consent proof

**Recorded 2026-09-04, for release channel `full-interpretation` at version `1.0.0`. Raised as
finding I2 of `docs/reviews/full-release-security-review.md`; accepted as non-blocking with this
written decision, which the finding requires before it can be closed.**

`src/time/confirmation-token.ts` encodes the confirmation payload as plain base64url JSON with no
MAC, no signature, and no server-side secret. `decodeConfirmationToken` and
`validateConfirmationToken` check only that the token decodes, that it is within
`CONFIRMATION_TTL_MINUTES = 10`, and that every field equals the payload recomputed from the
current call's own arguments. Any caller can therefore mint
`base64url(JSON.stringify({payload, issuedAt: Date.now()}))` and satisfy
`generate_personal_profile` or `cast_liuyao` without the user ever having seen the confirmation
summary that `confirm_birth_details` / `confirm_casting_details` exists to produce.

**The token is therefore an advisory integrity-and-TTL check on the confirmed details, NOT a
cryptographic proof of user consent.** What it genuinely provides: the calculation cannot silently
run against details that differ from the ones a confirmation summary was built for, and a stale
confirmation expires after ten minutes.

Why this is accepted rather than fixed now:

- **No privilege boundary is crossed.** The party able to forge a token is the same model that
  already holds the birth data, and forging yields no data it could not otherwise submit directly.
- **No additional data exposure.** The token is decodable PII rather than an opaque handle, but it
  carries only the birth details already present in the same conversation that produced it. The
  tool descriptions' instruction never to display, quote, or mention the token to the user is
  still the right hygiene, and it adds no exposure beyond that conversation.
- **No secret exists to sign with.** `wrangler.jsonc` declares only non-secret `vars`
  (`RELEASE_VERSION`, `RELEASE_CHANNEL`), and the Worker reads no `env` at all — `src/index.ts`
  declares `async fetch(request)` with no `env` parameter. Making the gate cryptographic is an
  infrastructure decision, not a code tweak.
- What the token defeats today is the *informed-consent workflow* (relay the summary, obtain
  explicit user agreement, then calculate), which remains enforced cooperatively by the generated
  Skills and `SERVER_INSTRUCTIONS` rather than by the token itself.

**Upgrade path, if a future tier needs an enforceable gate:** add an HMAC over a Wrangler secret
(`wrangler secret put CONFIRMATION_TOKEN_KEY`), sign `{payload, issuedAt}` with it in
`encodeConfirmationToken`, verify in `validateConfirmationToken` with a constant-time comparison,
and reject any token that carries no valid MAC. That change makes the Worker read `env`, so the
handler signature and the `wrangler.jsonc` binding surface both change with it — revisit this
document and the CORS section's no-credentials rule at the same time.

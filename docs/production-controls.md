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

The Foundation Private Beta disables automatic production deployment and promotes only an
explicitly authorized, already accepted Worker version (see `docs/deploy-cloudflare.md`). To roll
back a bad production promotion:

1. Dashboard → **Workers & Pages → inner-lens → Deployments**, find the last known-good
   deployment, and use **Rollback to this deployment**. This is immediate and does not require a
   new build.
2. If the promoted version corresponds to a code regression, revert the offending commit on
   `main`; do not upload or promote the replacement until it completes the preview acceptance path.
3. Re-verify `GET /health` and a `tools/list` MCP call against production before considering the
   incident closed.

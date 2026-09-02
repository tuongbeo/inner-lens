# Deploy Inner Lens with Cloudflare Workers Builds

## Foundation Private Beta scope

The `0.3.0` deployment candidate is the **foundation-private-beta** channel.
It exposes deterministic Liuyao, Bazi, and Ziwei facts and a
limitations-only validation boundary. Plan 3–4 production methods and all
system-specific temporal schemas remain unavailable. A deployed Worker must not
be described as enabling rich interpretation, targeted timing, prediction, or
other material claims.

The Worker is configured in `wrangler.jsonc`: its name is `inner-lens`, entry
point is `src/index.ts`, and the public MCP endpoint is
`https://inner.lens.io.vn/mcp`. No bindings or secrets are required for this
release candidate.

## Workers Builds configuration

In the Cloudflare Worker dashboard, open **Settings → Build** and set:

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Root directory | `/` |
| Build command | `npm run check` |
| Deploy command | `npm run deploy` |
| Preview command | `npm run preview` |
| Static assets directory | `./dist-site` (controlled by `wrangler.jsonc`) |
| Custom domain | `inner.lens.io.vn` |

Cloudflare installs dependencies from `package-lock.json`; never add an API
token to GitHub for this connected-Worker workflow.

## Authorized preview workflow

1. Confirm the reviewed candidate has passed the exact local repository gate
   and record its commit SHA.
2. Obtain explicit user authorization immediately before running
   `npm run preview`. A PR, successful build, or prior production authorization
   is not approval to upload a preview.
3. Upload the unpromoted preview and record its version ID, endpoint, UTC
   verification time, and metadata-only transport smoke evidence in
   `standards/releases/foundation-private-beta-0.3.0.yaml`.
4. Verify the exact preview: `/health`, MCP `initialize`, `tools/list`, and
   deterministic Liuyao, Bazi, and Ziwei calls. Transport success does not
   prove selected-App behavior.

Only `main` promotes a release to production. A Cloudflare preview is an
unpromoted Worker version and must be accepted before it can be promoted.

## Separate production authorization

After the exact preview is accepted, present its version ID, candidate SHA,
transport-smoke result, and rollback version. Obtain separate explicit user
authorization immediately before running `npm run deploy`. Do not substitute a
different build or version during promotion.

After production promotion, smoke-test the exact production endpoint and record
the production version, promotion time, rollback version, and metadata-only
transport evidence. Production transport success still does not replace the
three selected-App/new-chat checks—one real result each for Liuyao, Bazi, and
Ziwei.

## Local commands

Run these from the repository root:

```bash
npm ci
npm run check:conformance
npx tsx scripts/sync-liuyao-oracles.ts --check
git diff --check
npm run preview
npm run deploy
```

The first four commands are the local candidate gate. The final two are external
mutations and require the separate authorizations described above. The static
site is served from `./dist-site` through the `assets` configuration in
`wrangler.jsonc`; `/health` and `/mcp` continue to run through the Worker first.

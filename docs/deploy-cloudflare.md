# Deploy Inner Lens by explicit Cloudflare version promotion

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

## Workers Builds safety configuration

Automatic production deployment is disabled for the Foundation Private Beta.
Merging or pushing `main` must not run `wrangler deploy`, rebuild the accepted
preview, or change production traffic. If Workers Builds remains connected for
repository checks, leave automatic production and preview deployment disabled:

| Setting | Value |
| --- | --- |
| Root directory | `/` |
| Build command | `npm run check` |
| Automatic production deployment | Disabled; no branch deploy command |
| Automatic preview deployment | Disabled; preview upload is separately authorized and manual |
| Package deploy guard | `npm run deploy` intentionally fails |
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
4. Verify the exact preview: `/health`, MCP `initialize`, `tools/list`, and the
   Liuyao, Bazi, and Ziwei calculation → limitations-only preparation → report
   validation sequence. Transport success does not prove selected-App behavior.

No branch promotes this release to production. A Cloudflare preview is an
unpromoted immutable Worker version and must be accepted before its exact
version ID can be promoted explicitly.

## Separate production authorization

After the exact preview is accepted, present its version ID, candidate SHA,
transport-smoke result, and rollback version. Obtain separate explicit user
authorization immediately before running this exact Wrangler `4.86.0` form,
verified with the local `wrangler versions deploy --help` output:

```bash
npm run promote:foundation -- --version-id <accepted-preview-version-id> --percentage 100 --yes
```

The supplied ID must be the recorded accepted preview version. This command
changes traffic without rebuilding or uploading; do not substitute a different
build or version during promotion.

After production promotion, smoke-test the exact production endpoint and record
the production version, promotion time, rollback version, and metadata-only
transport evidence. `production.versionId` must equal `preview.versionId`, and
`production.rollbackVersionId` must be a different, previously known-good
version. Production transport success still does not replace the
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
npm run promote:foundation -- --version-id <accepted-preview-version-id> --percentage 100 --yes
```

The first four commands are the local candidate gate. The final two are external
mutations and require the separate authorizations described above. The static
site is served from `./dist-site` through the `assets` configuration in
`wrangler.jsonc`; `/health` and `/mcp` continue to run through the Worker first.

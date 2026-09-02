# Deploy Inner Lens automatically from GitHub with Cloudflare Workers Builds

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

Cloudflare Workers Builds is the deployment owner for the Git-connected
repository. A successful build of `main` runs `npm run deploy`, which invokes
`wrangler deploy` and updates production. Non-production branches upload
preview versions without changing production traffic.

| Setting | Value |
| --- | --- |
| Root directory | `/` |
| Build command | `npm run check` |
| Production branch | `main` |
| Deploy command | `npm run deploy` |
| Non-production branch deploy command | `npx wrangler versions upload` |
| Package deploy command | `wrangler deploy` |
| Static assets directory | `./dist-site` (controlled by `wrangler.jsonc`) |
| Custom domain | `inner.lens.io.vn` |

Cloudflare installs dependencies from `package-lock.json`; never add an API
token to GitHub for this connected-Worker workflow.

Merging to `main` authorizes the connected Cloudflare build to update
production. Branch protection and required GitHub checks should remain enabled
so an unreviewed commit cannot reach the production branch.

## Automatic deployment workflow

1. Open a pull request and wait for the repository checks to pass.
2. Cloudflare uploads an unpromoted preview version for the branch.
3. Merge the reviewed pull request to `main`.
4. Cloudflare runs `npm run check` and then `npm run deploy` from the merged
   commit. A failed check prevents the deploy command from running.
5. Verify `/health`, MCP `initialize`, `tools/list`, and the Liuyao, Bazi, and
   Ziwei calculation → limitations-only preparation → report-validation paths
   against production.

The automated deployment proves transport delivery only. It does not prove
selected-App behavior or activate Plan 3–4 interpretation methods.

## Manual version commands

The version-oriented commands remain available for diagnostics, an explicitly
managed preview, or restoring a known version outside the normal Git workflow:

```bash
npm run preview
npm run promote:foundation -- --version-id <accepted-preview-version-id> --percentage 100 --yes
```

`promote:foundation` changes traffic to an existing version and must name the
intended version ID explicitly. Normal production delivery uses the connected
GitHub `main` branch and `npm run deploy`.

## Local commands

Run these from the repository root:

```bash
npm ci
npm run check:conformance
npx tsx scripts/sync-liuyao-oracles.ts --check
git diff --check
npm run deploy
npm run preview
npm run promote:foundation -- --version-id <accepted-preview-version-id> --percentage 100 --yes
```

The first four commands are the local candidate gate. The deployment commands
change Cloudflare state; Workers Builds runs `npm run deploy` automatically only
after the production-branch build succeeds. The static site is served from
`./dist-site` through the `assets` configuration in `wrangler.jsonc`; `/health`
and `/mcp` continue to run through the Worker first.

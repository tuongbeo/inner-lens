# Deploy Inner Lens with Cloudflare Workers Builds

## Repository configuration

The Worker is configured in `wrangler.jsonc`. The name is `inner-lens`, the entry point is `src/index.ts`, and no bindings or secrets are required for this MVP.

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

Cloudflare installs the dependencies from `package-lock.json`; never add an API token to GitHub for this connected-Worker workflow.

## First production deployment

1. Push this configuration to `main`.
2. Watch the build in **Workers & Pages → inner-lens → Builds**.
3. When successful, verify `https://inner-lens.<your-workers-subdomain>.workers.dev/health`.
4. Add `inner.lens.io.vn` as a Custom Domain under **Settings → Domains & Routes**, then verify `https://inner.lens.io.vn/health`.
5. Use `https://inner.lens.io.vn/mcp` when registering the MCP connection in ChatGPT Developer mode.

Before granting access beyond the private beta reviewer, configure the CORS, rate-limit,
monitoring, and rollback controls in [production-controls.md](production-controls.md).

## Preview workflow

Push a branch or open a pull request. Cloudflare runs `npm run preview`, creates an unpromoted Worker version, and reports its preview URL in the build/PR status. Only `main` promotes a release to production.

Do not run either deployment command until the exact candidate commit has passed
the release checklist. `npm run preview` builds and uploads an unpromoted
Cloudflare Worker version; `npm run deploy` builds and deploys to production.

## Stable local and release commands

Run these commands from the repository root:

```bash
npm ci
npm run dev
npm run check
npm run test:e2e
npm run test:site:e2e
npm run test:site:visual
npm run test:lighthouse
npm run deploy
```

The final command is an external production action and requires release
authorization. The local Lighthouse command uses the `filesystem` target in
`lighthouserc.json`, writes only to the ignored `.lighthouseci/` directory, and
never publishes reports to public storage.

For a candidate release, upload an unpromoted version with `npm run preview`,
record the returned Cloudflare version and preview URL in
[site-release-checklist.md](site-release-checklist.md), and verify that exact
preview before promotion. The static site is served from `./dist-site` through
the `assets` configuration in `wrangler.jsonc`; `/health` and `/mcp` continue to
run through the Worker first.

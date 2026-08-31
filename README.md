# Inner Lens

Inner Lens is a stateless MCP server for self-discovery conversations. It helps ChatGPT ground reflective discussion in structured data from traditional wisdom systems, without framing results as predictions or guarantees.

## Current baseline

- Streamable HTTP MCP endpoint: `POST /mcp`
- Health endpoint: `GET /health`
- Bazi and Ziwei calculations migrated from deterministic Tianji cores
- Interpretation-free Liuyao line conversion with primary and changed hexagrams
- Portable, script-free SVG chart widget export
- Bazi life-cycle and compatibility context tools for reflective conversations
- Plugin manifest with a production MCP endpoint and packaged interpretation Skills
- No database, accounts, history, analytics, admin console, or OpenAI API dependency
- Calculator migration seam ready for deterministic code from `mcp-tianji`

The Bazi engine is active. To apply true-solar-time correction, provide both `longitude` and `standardLongitude`; Inner Lens will never geocode a birthplace or retain the supplied details.

For a new Liuyao cast, call `cast_liuyao` with a reflection question. It uses Web Crypto to toss three unbiased virtual coins for each of six lines. To calculate a chart from an existing cast instead, call `calculate_liuyao_chart` with exactly six values in bottom-to-top order. Values follow the three-coin convention (`6` old yin, `7` young yang, `8` young yin, `9` old yang). Both tools return chart structure only and do not claim certainty. Any structured chart returned by the service can be passed to `export_chart_widget` for a self-contained SVG.

## Local development

```bash
npm install
npm run dev
```

Run verification with `npm run check`.

## Private-beta package

The repository root is the distributable plugin package. `.codex-plugin/plugin.json` points to the packaged Skills and the production endpoint in `.mcp.json`. It intentionally omits an App dependency until registration supplies a reviewed App or connector ID. Local development overrides the endpoint only in the consuming client. The service is stateless; production CORS allowlisting and rate limiting remain edge deployment responsibilities.

### Release verification

From a clean checkout, use the same read-only sequence as CI:

```bash
npm ci
npm run check:conformance
npx tsx scripts/sync-liuyao-oracles.ts --check
git diff --exit-code
```

An optional `git diff --check` can additionally lint whitespace, but it does not replace `git diff --exit-code`. After repository conformance passes, deploy the Worker, smoke-test `/health` and every advertised tool, register and map the App, then complete a real invocation from a new ChatGPT chat with the App selected.

### Generated-artifact maintenance

When reviewed OMDS or Skill inputs intentionally change, regenerate their checked-in outputs separately:

```bash
npm run generate:omds
npm run generate:skills
```

Write-mode generation can change repository contents and therefore does not prove conformance. Review and commit the intended output, then run the read-only release sequence from a clean checkout.

## Documents

- [Architecture](docs/architecture.md)
- [Private beta implementation status](docs/private-beta-implementation-status.md)
- [Migration analysis](docs/migration/mcp-tianji-analysis.md)
- [Connect to ChatGPT](docs/connect-chatgpt.md)
- [Deploy with Cloudflare](docs/deploy-cloudflare.md)

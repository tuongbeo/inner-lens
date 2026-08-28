# Inner Lens

Inner Lens is a stateless MCP server for self-discovery conversations. It helps ChatGPT ground reflective discussion in structured data from traditional wisdom systems, without framing results as predictions or guarantees.

## Current baseline

- Streamable HTTP MCP endpoint: `POST /mcp`
- Health endpoint: `GET /health`
- Bazi and Ziwei calculations migrated from deterministic Tianji cores
- Interpretation-free Liuyao line conversion with primary and changed hexagrams
- Portable, script-free SVG chart widget export
- Bazi life-cycle and compatibility context tools for reflective conversations
- Plugin manifest and local MCP configuration for ChatGPT/Codex development
- No database, accounts, history, analytics, admin console, or OpenAI API dependency
- Calculator migration seam ready for deterministic code from `mcp-tianji`

The Bazi and Ziwei engines support three explicit time bases: `civil` (the confirmed wall-clock time under its IANA timezone), `local-mean-solar` (civil time plus longitude correction), and `apparent-solar` (local mean solar time plus the Equation of Time). `civil` remains the default for backward compatibility. The solar bases require a confirmed IANA timezone and longitude; Inner Lens never geocodes a birthplace or retains the supplied details. At `23:00-23:59`, or when a correction changes the date or two-hour branch, choose and disclose either `civil-midnight` or `zi-hour-start` before interpretation.

For a new Liuyao cast, call `cast_liuyao` with a reflection question, `castAtLocal`, an IANA `timezone`, and `confirmedCastingDetails: true` after confirming those casting details. A solar time basis additionally requires `longitude`. It uses Web Crypto to toss three unbiased virtual coins for each of six lines. To calculate a chart from an existing cast instead, call `calculate_liuyao_chart` with exactly six values in bottom-to-top order. Values follow the three-coin convention (`6` old yin, `7` young yang, `8` young yin, `9` old yang). Both tools return chart structure only and do not claim certainty. Any structured chart returned by the service can be passed to `export_chart_widget` for a self-contained SVG.

## Conversation and interpretation contract

- ChatGPT clarifies ambiguous numeric dates and confirms the complete birth-detail summary before setting `confirmedBirthDetails=true` and calling `generate_personal_profile`.
- A Liuyao call uses one concrete, confirmed question and preserves supplied lines exactly in bottom-to-top order.
- After a successful calculation, ChatGPT provides a basic interpretation automatically unless the user asks for raw data only. Claims must distinguish tool evidence from traditional interpretation and remain conditional.
- A reading uses only personal details and Inner Lens results in the current conversation. Saved memory, prior chats, project history, and facts belonging to another subject are forbidden by the server policy.
- If more than one chart is present and a follow-up has an ambiguous subject, ChatGPT asks which subject the user means.
- A Liuyao casting-time audit records time normalization only. It does not calculate Na Jia, Six Relations, Six Spirits, month/day strength, or void branches.

The MCP policy can guide the host but cannot change account-level ChatGPT Memory settings. Use a Temporary Chat or disable Memory in the host when host-level isolation must be guaranteed.

## Local development

```bash
npm install
npm run dev
```

Run verification with `npm run check`.

## Private-beta package

The repository root is the distributable plugin package. `.codex-plugin/plugin.json` points to the local `.mcp.json` development connection and `.app.json` private-beta app mapping. Replace the beta app ID with the environment-generated ID when promoting the package. Before release, set the production MCP URL in the consuming environment, run `npm ci && npm run check`, deploy the Worker, and smoke-test `/health` and every advertised tool. The service is stateless; production CORS allowlisting and rate limiting remain edge deployment responsibilities.

## Documents

- [Architecture](docs/architecture.md)
- [Private beta implementation status](docs/private-beta-implementation-status.md)
- [Migration analysis](docs/migration/mcp-tianji-analysis.md)
- [Interpretation accuracy and evidence plan](docs/research/interpretation-accuracy-plan.md)
- [IANA Time Zone Database](https://www.iana.org/time-zones), [NOAA General Solar Position Calculations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF), and [NREL SPA](https://midcdmz.nrel.gov/spa/) sources for time normalization
- [Connect to ChatGPT](docs/connect-chatgpt.md)
- [Deploy with Cloudflare](docs/deploy-cloudflare.md)

# Inner Lens

Inner Lens is a stateless MCP server for self-discovery conversations. It helps ChatGPT ground reflective discussion in structured data from traditional wisdom systems, without framing results as predictions or guarantees.

## Current baseline

- Streamable HTTP MCP endpoint: `POST /mcp`
- Health endpoint: `GET /health`
- Bazi and Ziwei calculations migrated from deterministic Tianji cores
- Bazi life-cycle and compatibility context tools for reflective conversations
- Plugin manifest and local MCP configuration for ChatGPT/Codex development
- No database, accounts, history, analytics, admin console, or OpenAI API dependency
- Calculator migration seam ready for deterministic code from `mcp-tianji`

The Bazi engine is active. To apply true-solar-time correction, provide both `longitude` and `standardLongitude`; Inner Lens will never geocode a birthplace or retain the supplied details.

## Local development

```bash
npm install
npm run dev
```

Run verification with `npm run check`.

## Documents

- [Architecture](docs/architecture.md)
- [Private beta implementation status](docs/private-beta-implementation-status.md)
- [Migration analysis](docs/migration/mcp-tianji-analysis.md)
- [Connect to ChatGPT](docs/connect-chatgpt.md)
- [Deploy with Cloudflare](docs/deploy-cloudflare.md)

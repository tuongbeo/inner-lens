# Connect Inner Lens to ChatGPT

## Development connection

1. Start the server with `npm run dev`.
2. Confirm `http://localhost:8787/health` returns a healthy response.
3. In ChatGPT Developer mode, register an MCP connection pointing to the public HTTPS URL of the deployed `/mcp` endpoint.

`localhost` is included in `.mcp.json` for local plugin development only. ChatGPT cannot reach a local-only URL remotely; production requires a public HTTPS deployment.

## Plugin package

The repository now contains the required plugin manifest at `.codex-plugin/plugin.json` and a local MCP configuration at `.mcp.json`.

After registering the server in ChatGPT Developer mode, create an `.app.json` mapping that uses the generated `plugin_asdk_app...` connection ID, then reference it in the manifest's `apps` field. That ID is intentionally not committed because it is created per ChatGPT connection.

## Production constraints

- Keep `/mcp` public over HTTPS; do not use a database or user-specific state for this MVP.
- Set CORS and rate limits at the deployment edge before opening access beyond development.
- Do not add credentials unless a later product requirement needs user-specific protected data.

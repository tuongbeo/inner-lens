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

## Verify the Ziwei experience

Use only the fixed regression data during beta acceptance: male, `1991-02-01 19:45`, `Asia/Ho_Chi_Minh`, Hà Nội, civil time. First enter the ambiguous form `01/02/1991` and verify ChatGPT asks which date is intended before a tool call. After choosing 1 February, verify it summarizes every field and waits for explicit confirmation.

After confirmation, verify the client discloses the civil-time basis, displays all 12 cung before interpretation, covers Mệnh, Quan Lộc, Tài Bạch, Phu Thê, and Tật Ách, and ends with exactly ba điểm evidence-linked actions plus the reflective/non-scientific and high-stakes disclaimer. Repeat with “raw data only” to confirm prose is omitted when requested.

The supported fallback is the typed portable SVG plus its complete text alternative. If the client cannot render an embedded component or SVG, the text alternative must remain available; silent omission is a failure. Native component rendering is not established by `tools/list` or HTTP tests: test the actual private-beta ChatGPT client at desktop and narrow widths, with keyboard and screen-reader inspection. Use a Temporary Chat or disable Memory when host-level isolation is required; the MCP server itself is stateless and accepts evidence only from the current conversation.

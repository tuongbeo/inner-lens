# Connect Inner Lens to ChatGPT

## Development connection

1. Start the server with `npm run dev`.
2. Confirm `http://localhost:8787/health` returns a healthy response.
3. In ChatGPT Developer mode, register an MCP connection pointing to the public HTTPS URL of the deployed `/mcp` endpoint.

The committed `.mcp.json` uses `https://inner.lens.io.vn/mcp`, because a remotely hosted ChatGPT session cannot reach a developer machine's `localhost`. For local development, add `http://localhost:8787/mcp` directly to a local MCP client configuration; do not replace the distributable default with a loopback URL.

If ChatGPT says that Inner Lens is unavailable after a refresh, first open `https://inner.lens.io.vn/health` in a browser. A non-200 response is a deployment or DNS problem, not a birth-data validation problem. If health succeeds, remove and re-add the Developer mode connection using `https://inner.lens.io.vn/mcp`, refresh its tools, and start a new chat with Inner Lens selected. Do not continue with a simulated chart when the tool is unavailable.

## Plugin package

The repository now contains the required plugin manifest at `.codex-plugin/plugin.json` and a local MCP configuration at `.mcp.json`.

After registering the server in ChatGPT Developer mode, create an `.app.json` mapping that uses the generated `plugin_asdk_app...` connection ID, then reference it in the manifest's `apps` field. That ID is intentionally not committed because it is created per ChatGPT connection.

## Production constraints

- Keep `/mcp` public over HTTPS; do not use a database or user-specific state for this MVP.
- Set CORS and rate limits at the deployment edge before opening access beyond development.
- Do not add credentials unless a later product requirement needs user-specific protected data.

## Verify the Ziwei experience

Use only the fixed regression data during beta acceptance: male, `1991-02-01 19:45`, `Asia/Ho_Chi_Minh`, Hà Nội, apparent-solar time (the default for this fixture, since Hà Nội resolves a longitude and no basis is specified). First enter the ambiguous form `01/02/1991` and verify ChatGPT asks which date is intended before a tool call. After choosing 1 February, verify it summarizes every field and waits for explicit confirmation.

After confirmation, verify the client discloses the apparent-solar time basis, displays all 12 cung before interpretation, covers Mệnh, Quan Lộc, Tài Bạch, Phu Thê, and Tật Ách, and ends with exactly ba điểm evidence-linked actions plus the reflective/non-scientific and high-stakes disclaimer. Repeat with “raw data only” to confirm prose is omitted when requested.

The supported fallback is the typed portable SVG plus its complete text alternative. If the client cannot render an embedded component or SVG, the text alternative must remain available; silent omission is a failure. Native component rendering is not established by `tools/list` or HTTP tests: test the actual private-beta ChatGPT client at desktop and narrow widths, with keyboard and screen-reader inspection. Use a Temporary Chat or disable Memory when host-level isolation is required; the MCP server itself is stateless and accepts evidence only from the current conversation.

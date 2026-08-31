# Connect Inner Lens to ChatGPT

## Release package

The committed release manifest exposes one read-only MCP server at `https://inner.lens.io.vn/mcp`. It contains no credentials, request headers, user identity, storage permission, or App dependency.

The package includes four packaged Skills. ChatGPT selects an interpretation Skill by system and school. The MCP server provides deterministic facts only; the selected Skill supplies the substantive method workflow, and ChatGPT performs the traceable reflective reasoning. Inner Lens does not guarantee outcomes or replace professional advice.

No registered App or connector ID exists in this package scope, so `.app.json` and the manifest `apps` field are intentionally absent. Add `.app.json` only after registration supplies an actual reviewed `asdk_app_*`, `connector_*`, or `templated_apps_*` ID; never substitute the plugin slug. Until then the package is MCP-plus-Skills only.

The repository package is portable, but repository validation does not prove a deployment, App registration, or ChatGPT acceptance. After deployment, connection, and App registration, release acceptance still requires a real tool invocation from a new chat with the registered Inner Lens App selected. Record that selected-app/new-chat result separately from local conformance evidence; it is not locally complete.

## Local-development override

For local development, start the Worker with `npm run dev` and configure the consuming development client to override the MCP URL with `http://localhost:8787/mcp`. Do not edit or commit this override to `.mcp.json`; the committed release manifest must continue to use the production HTTPS endpoint.

ChatGPT cannot reach a local-only URL remotely. A local client may also verify `http://localhost:8787/health`, but that health response is not a substitute for the real selected-app/new-chat invocation.

## Operating boundaries

- The Worker is stateless and stores no chart, report, account, or conversation history.
- The public read-only endpoint requires no credentials.
- The MCP server calculates facts; it does not run a server-side LLM or an interpretation corpus.
- Production edge configuration, deployment, registered App mapping, connection registration, and ChatGPT review remain external release gates.

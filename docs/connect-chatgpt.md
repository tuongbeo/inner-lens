# Connect Inner Lens to ChatGPT

## Release package

The committed release manifest exposes one read-only MCP server at `https://inner.lens.io.vn/mcp`. It contains no credentials, request headers, user identity, storage permission, or App dependency.

The package includes four packaged Skills: three interpretation Skills generated from reviewed OMDS material plus one separately reviewed cross-method synthesis Skill. ChatGPT selects the matching packaged Skill by system and school. The MCP server provides deterministic facts only; the selected Skill supplies the substantive method workflow, and ChatGPT performs the traceable reflective reasoning. Inner Lens does not guarantee outcomes or replace professional advice.

The shared interpretation foundation is in migration. It defines `inner-lens.interpretation-report.v2` and the future Prepare → Reason → Validate → Render boundary, but it does not yet register `prepare_interpretation` or `validate_interpretation_report`, ship an authoritative report widget, or switch packaged Skills to v2. Until Plans 2–5 and their final selected-App gate are complete, full interpretation remains explicitly unavailable; unreviewed mappings and temporal layers must stay unavailable rather than being inferred from facts or display labels.

No registered App or connector ID exists in this package scope, so `.app.json` and the manifest `apps` field are intentionally absent. Add `.app.json` only after registration supplies an actual reviewed `asdk_app_*`, `connector_*`, or `templated_apps_*` ID; never substitute the plugin slug. Until then the package is MCP-plus-Skills only.

The repository package is portable, but repository validation does not prove a deployment, App registration, or ChatGPT acceptance.

## Automated repository gate

Run the complete local gate from a clean checkout:

```bash
npm ci
npm run check:conformance
npx tsx scripts/sync-liuyao-oracles.ts --check
git diff --exit-code
```

`check:conformance` checks OMDS, runtime-validation-manifest, compatibility-manifest, and generated-Skill drift before package checks, the TypeScript build, contract typechecking, and the full test suite. The checks cover package manifests and links, the production MCP URL, the exact four-Skill inventory, forbidden dependencies and credentials, and the shared report/evidence boundaries. CI repeats the read-only conformance and oracle checks and requires `git diff --exit-code`. Passing this automated gate proves repository conformance only.

An optional `git diff --check` can additionally lint whitespace, but it does not replace the clean-diff gate above.

## Generated-artifact maintenance

When reviewed OMDS or Skill inputs intentionally change, update the checked-in generated files separately:

```bash
npm run generate:omds
npm run generate:runtime-manifest
npm run generate:compatibility
npm run generate:skills
```

These write-mode commands can self-heal generated drift, so running them does not prove repository conformance. Review and commit the intended output, then run the read-only automated repository gate from a clean checkout.

## External selected-App release gate

Only after deployment and registration provides a real Inner Lens App or connector ID:

1. Add or select the Inner Lens App in ChatGPT.
2. Start a new chat after selecting the App.
3. Ask for one Liuyao cast or calculation and confirm a real tool invocation result, not only `initialize` or `tools/list`.
4. Ask for one Bazi profile and confirm facts from `omds.bazi-profile.v1` are used.
5. Ask for one Ziwei profile and confirm facts from `omds.ziwei-profile.v1` are used.
6. At the current foundation stage, confirm no full interpretation tool or v2 report-widget capability is advertised. In the final runtime release, confirm the matching selected Skill works only through preparation and validation and produces `inner-lens.interpretation-report.v2` with canonical evidence, counter-evidence, and validated claim IDs.
7. Record the date, deployed Worker version, plugin package commit, compatibility manifest, screenshots, and pass/fail result in the release issue.

The release is complete only when both the automated repository gate and this external selected-App/new-chat gate pass. No deployment or real ChatGPT invocation is claimed by this repository documentation.

## Local-development override

For local development, start the Worker with `npm run dev` and configure the consuming development client to override the MCP URL with `http://localhost:8787/mcp`. Do not edit or commit this override to `.mcp.json`; the committed release manifest must continue to use the production HTTPS endpoint.

ChatGPT cannot reach a local-only URL remotely. A local client may also verify `http://localhost:8787/health`, but that health response is not a substitute for the real selected-app/new-chat invocation.

## Operating boundaries

- The Worker is stateless and stores no chart, report, account, or conversation history.
- The public read-only endpoint requires no credentials.
- The MCP server calculates facts; it does not run a server-side LLM or an interpretation corpus.
- Production edge configuration, deployment, registered App mapping, connection registration, and ChatGPT review remain external release gates.

# Connect Inner Lens to ChatGPT

## Release package

The committed release manifest exposes one read-only MCP server at `https://inner.lens.io.vn/mcp`. It contains no credentials, request headers, user identity, storage permission, or App dependency.

The package includes four packaged Skills: three interpretation Skills generated from reviewed OMDS material plus one separately reviewed cross-method synthesis Skill. ChatGPT selects the matching packaged Skill by system and school. The MCP server provides deterministic facts only; the selected Skill supplies the substantive method workflow, and ChatGPT performs the traceable reflective reasoning. Inner Lens does not guarantee outcomes or replace professional advice.

The repository now implements the compatibility-v4 Prepare → Reason → Validate → Render boundary. `prepare_interpretation` and `validate_interpretation_report` are registered; `validate_interpretation_report` alone publishes `ui://widget/inner-lens-report.html`; calculation tools retain their existing chart template; and all four generated Skills use the v2 flow. The three system Skills pass only the exact nested `structuredContent.canonicalResult` from the current calculation, preserve the separate `calculationDigest` and `preparedContextDigest`, forward the optional exact `temporalResult`, permit at most one repair, and stop at the authoritative validated-report or facts-only widget. The synthesis Skill accepts only already validated distinct-system reports from the same current conversation and does not fabricate a cross-method report v2.

This makes the pipeline locally testable, not richly capable. All production method cards and system-specific temporal schemas remain unavailable pending Plans 3 and 4. Current valid reports are therefore honest limitations-only scaffolds, while invalid candidates produce calculated facts only; rich claims, targeted timing, and unreviewed mappings must not be inferred from facts or display labels.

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

`check:conformance` checks OMDS, runtime-validation-manifest, compatibility-manifest v4 (including exact interpretation-context and public interpretation-tool schema hashes), the generated report-browser contract, and generated-Skill drift before package checks, the TypeScript/site builds, contract typechecking, the dedicated interpretation-pipeline test, and the full test suite. The checks cover package manifests and links, the production MCP URL, the exact four-Skill inventory, forbidden dependencies and credentials, and the shared report/evidence boundaries. CI repeats the read-only conformance and oracle checks and requires `git diff --exit-code`. Passing this automated gate proves repository conformance only.

For the focused local proof, run `npm run test:interpretation-pipeline`. It exercises all three systems through MCP calculation, exact `canonicalResult` preparation, limitations-only validation, repair/facts-only transitions, the published resource read, and the actual bundled report widget. It does not prove the production Worker was deployed or that ChatGPT invoked the selected App.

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
6. Confirm the matching selected Skill uses preparation and validation, the validator owns the report widget, and current unavailable method/temporal capabilities yield a limitations-only report or calculated-facts-only fallback without material claims. After Plans 3–4 activate reviewed capabilities, separately confirm any richer `inner-lens.interpretation-report.v2` result contains canonical evidence, counter-evidence, and validated claim IDs.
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

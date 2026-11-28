# Inner Lens

Inner Lens is a stateless MCP server for self-discovery conversations. It helps ChatGPT ground reflective discussion in structured data from traditional wisdom systems, without framing results as predictions or guarantees.

## Current baseline

- Streamable HTTP MCP endpoint: `POST /mcp`
- Health endpoint: `GET /health`
- Canonical, deterministic Bazi and Ziwei profiles with pinned school and source provenance
- Interpretation-free Liuyao facts with primary/changed hexagrams, Nạp Giáp, Lục Thân, Thế/Ứng, and timed Ganzhi facts
- Birth and randomized-casting confirmation handshakes bound to the exact normalized inputs
- Civil, local-mean-solar, and apparent-solar time normalization with boundary audits
- Portable, script-free SVG chart widget export
- Bazi life-cycle and compatibility context tools for reflective conversations
- Plugin manifest with a production MCP endpoint and packaged interpretation Skills
- No database, accounts, history, analytics, admin console, or OpenAI API dependency
- Calculator migration seam ready for deterministic code from `mcp-tianji`

Birth charts require a confirmed local date, time, IANA timezone, calendar, and gender. When a reviewed longitude is available, birth-chart confirmation defaults to apparent-solar time; without longitude it uses civil time. The response records the selected basis and any material boundary change. The bundled place table may resolve a supported birthplace locally, and the stateless Worker does not retain the supplied details.

For a new Liuyao cast, first call `confirm_casting_details`, relay its summary, and pass the resulting token to `cast_liuyao` after confirmation. It uses Web Crypto to toss three unbiased virtual coins for each of six lines. To calculate a chart from an existing cast instead, call `calculate_liuyao_chart` with one confirmed reflection question and exactly six values in bottom-to-top order. Values follow the three-coin convention (`6` old yin, `7` young yang, `8` young yin, `9` old yang). The deterministic result contains facts and provenance; thin guidance and view data help ChatGPT render and reason, while all narrative interpretation remains ChatGPT-side.

## Local development

```bash
npm install
npm run dev
```

Run verification with `npm run check`.

## Release package

The repository root is the distributable plugin package. `.codex-plugin/plugin.json` points to the four packaged Skills, `.mcp.json` pins the production endpoint, and `.app.json` maps `inner-lens` to the reviewed App ID `plugin_asdk_app_6a8cf17622b081919d6a8b27deed4004`. Install it into a personal plugin marketplace by pointing the loader at this checkout — see [Connect to ChatGPT](docs/connect-chatgpt.md#install-the-personal-plugin-from-a-marketplace) for the exact manifest references and the required post-install check. That packaged mapping proves only the repository contract: release proof still requires real Liuyao, Bazi, and Ziwei tool results from separate new ChatGPT conversations with the production App selected. Local development overrides the endpoint only in the consuming client. The service is stateless; production CORS allowlisting and rate limiting remain edge deployment responsibilities.

The committed package is version `1.5.0` on the **full-interpretation** channel. `standards/activation/method-activation.yaml` is the authoritative activation record: it activates 19 reviewed method cards — all 7 Liuyao cards at the casting moment, 4 Bazi cards (`bazi.method.strength-balancing.v1`, `bazi.method.ziping-structure.v1`, `bazi.method.career-attribution.v1` and `bazi.method.relationship-attribution.v1`; the two attribution cards return only reviewed, source-cited attributions, and none are shipped yet), 6 Ziwei cards at the natal layer (including `ziwei.method.career-attribution.v1` and `ziwei.method.relationship-attribution.v1`, which return only reviewed, source-cited attributions; none are shipped yet), 1 Ziwei card (`ziwei.method.long-cycle.v1`) that reports only the calculator-computed decade (long-cycle) palace and time window, and 1 Ziwei card (`ziwei.method.annual-cycle.v1`) that reports only the calculator-computed annual palace and year window together with the calculated annual four-transformation set (palace, star, transformation), with no interpretation. A validated report can therefore carry real claims, each owned by a reviewed claim rule and cited to canonical evidence. Every remaining method card, every forecast layer (long-cycle, annual, monthly, daily) other than those calculated Ziwei decade and annual windows, and the rich temporal schemas other than `ziwei.temporal` stay unavailable and are reported as explicit limitations rather than filled in. `ziwei.method.family-property-domain.v1` (wave 2a, `family_social` and `property_mobility`) was active briefly and is unavailable again: a blind review of the live card text found that it must be redesigned before any re-activation (see `docs/research/domain-phase2-acceptance.md`).

**Release note (1.1.0): packaged Bazi default school changed — owner sign-off pending.** The packaged Bazi Skill now defaults to `bazi.school.ziping-structure.v1` for **every** domain, not only career. `ziping-structure` is the OMDS-declared default school; earlier packages fell back to `bazi.school.strength-balancing.v1` only because `ziping-structure` had no active card. A Bazi reading that names no school therefore uses the ziping structure-candidates lens instead of strength-balancing evidence; `bazi.school.strength-balancing.v1` remains available as an explicit override. This changes non-career Bazi readings and needs the project owner's explicit confirmation before release. The career attribution catalog ships **empty**: no classical-text attribution can appear in any report yet, and every `ziping-structure` reading carries the required AI-review attribution limitation, except relationship readings without a matched attribution (decision D12) (see [the acceptance notes](docs/research/career-attribution-acceptance.md)).

### Release verification

From a clean checkout, use the same read-only sequence as CI:

```bash
npm ci
npx tsx scripts/check-private-owner-attestations.ts
npm run check:full-release
```

`check:full-release` composes `check:conformance` (the OMDS/Skill/plugin-package generation checks, the build, `typecheck:contracts`, and the interpretation-pipeline and unit/integration tests) with every oracle sync check (Liuyao, Bazi temporal, Ziwei temporal), the deterministic full-release conformance matrix and adversarial cases (`conformance/release/full-release-matrix.json`, `conformance/release/adversarial-cases.json`), the production smoke script's own unit tests, the report/chart widget tests, and a final `git diff --exit-code`. `npx tsx scripts/check-private-owner-attestations.ts` runs as its own step because `check:plugin`'s distributed-package scan rejects `package.json` if it names that script's own path.

An optional `git diff --check` can additionally lint whitespace, but it does not replace `git diff --exit-code`. Repository conformance is not release proof. Releasing additionally requires an authorized unpromoted preview, body-free transport smoke through calculation, preparation, and report validation for all three systems, separate authorization to promote that exact accepted version, and three real production selected-App/new-chat results — each of which must show a validated report whose claims are owned by an active reviewed claim rule and cited to canonical evidence, with explicit limitations for whatever the manifest leaves unavailable (see [Connect to ChatGPT](docs/connect-chatgpt.md#selected-app-proof-three-separate-systems)). Promoting to production separately requires `npm run smoke:production` (or `npx tsx scripts/smoke-production-mcp.ts <endpoint>`) to pass against the accepted preview version before promotion, and again against the live production endpoint after promotion — never run automatically by CI or by any generated-artifact check, since it dials a real endpoint.

### Generated-artifact maintenance

When reviewed OMDS or Skill inputs intentionally change, regenerate their checked-in outputs separately:

```bash
npm run generate:omds
npm run generate:skills
```

Write-mode generation can change repository contents and therefore does not prove conformance. Review and commit the intended output, then run the read-only release sequence from a clean checkout.

## License

Inner Lens' own code and documentation are released under the MIT License (see `LICENSE`). Third-party material under `standards/vendor/` keeps its own terms, is not covered by that license, and is not part of the Claude plugin folder.

## Documents

- [Architecture](docs/architecture.md)
- [Private beta implementation status](docs/private-beta-implementation-status.md) — historical record of the `0.3.0` Foundation Private Beta; superseded for current state by `standards/activation/method-activation.yaml` and the reviews under `docs/reviews/`
- [Migration analysis](docs/migration/mcp-tianji-analysis.md)
- [Connect to ChatGPT](docs/connect-chatgpt.md)
- [Deploy with Cloudflare](docs/deploy-cloudflare.md)

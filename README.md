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
- Embedded, responsive ChatGPT chart component for Tử Vi, Bát Tự, and Lục Hào, with SVG/text fallback
- No database, accounts, history, analytics, admin console, or OpenAI API dependency
- Calculator migration seam ready for deterministic code from `mcp-tianji`

The Bazi and Ziwei engines support three explicit time bases: `civil` (the confirmed wall-clock time under its IANA timezone), `local-mean-solar` (civil time plus longitude correction), and `apparent-solar` (local mean solar time plus the Equation of Time). A birth chart defaults to `apparent-solar` whenever a longitude is resolved or supplied and no basis is explicitly chosen — the classical two-hour shichen system was defined by local solar position, not the civil clock — falling back to `civil` only when no longitude is available; the caller can always opt into `civil` explicitly. A Liuyao cast defaults to `civil` unconditionally, since a casting time is a reading of the wall clock at the moment of the cast. The solar bases require a confirmed IANA timezone and longitude — a longitude can also be resolved from a recognized Vietnamese province/city name via a bundled offline table (never a live/network geocoding service), always disclosed and confirmable rather than applied silently; Inner Lens retains none of the supplied details. At `23:00-23:59`, or when a correction changes the date or two-hour branch, choose and disclose either `civil-midnight` or `zi-hour-start` before interpretation.

For a new Liuyao cast, call `confirm_casting_details` with the casting time and location to get a confirmation summary and a `confirmationToken`, relay that summary to the user, then call `cast_liuyao` with a reflection question, `castAtLocal`, an IANA `timezone`, and that `confirmationToken`. A solar time basis additionally requires `longitude`. It uses Web Crypto to toss three unbiased virtual coins for each of six lines. To calculate a chart from an existing cast instead, call `calculate_liuyao_chart` with exactly six values in bottom-to-top order. Values follow the three-coin convention (`6` old yin, `7` young yang, `8` young yin, `9` old yang). Both tools return chart structure only and do not claim certainty. Any structured chart returned by the service can be passed to `export_chart_widget` for a self-contained SVG.

## Conversation and interpretation contract

- ChatGPT clarifies ambiguous numeric dates, calls `confirm_birth_details` to get a confirmation summary and a `confirmationToken`, relays that summary to the user, and only then calls `generate_personal_profile` with the exact token returned.
- A Liuyao call uses one concrete, confirmed question and preserves supplied lines exactly in bottom-to-top order.
- After a successful calculation, ChatGPT provides a basic interpretation automatically unless the user asks for raw data only. Claims must distinguish tool evidence from traditional interpretation and remain conditional.
- A reading uses only personal details and Inner Lens results in the current conversation. Saved memory, prior chats, project history, and facts belonging to another subject are forbidden by the server policy.
- If more than one chart is present and a follow-up has an ambiguous subject, ChatGPT asks which subject the user means.
- Every Liuyao result calculates Na Jia (Nạp Giáp), Six Relations (Lục Thân), and World/Response (Thế/Ứng). Six Spirits (Lục Thú) is derived from the casting day's stem, so it is calculated only when a casting time is supplied. Month/day strength and void branches are not calculated.

The MCP policy can guide the host but cannot change account-level ChatGPT Memory settings. Use a Temporary Chat or disable Memory in the host when host-level isolation must be guaranteed.

## Local development

```bash
npm ci
npm run dev
npm run check
npm run test:e2e
npm run test:site:e2e
npm run test:site:visual
npm run test:lighthouse
npm run deploy
```

`npm run test:lighthouse` writes reports only to the ignored local
`.lighthouseci/` directory. It does not upload reports to public storage. Use
`npm run deploy` only for an authorized production release.

## Private-beta package

The repository root is the distributable plugin package. `.codex-plugin/plugin.json` points to `.mcp.json`, whose committed URL is the public HTTPS MCP endpoint so a remotely hosted ChatGPT session never tries to connect to the developer machine's `localhost`. `.app.json` remains a private-beta app mapping; replace its beta app ID with the environment-generated ID when promoting the package. For local development, register `http://localhost:8787/mcp` as a separate local connection rather than committing it as the distributable default. Before release, run `npm ci && npm run check`, deploy the Worker, and smoke-test `/health` and every advertised tool. The service is stateless; production CORS allowlisting and rate limiting remain edge deployment responsibilities.

## Documents

- [ChatGPT app directory submission kit](docs/app-directory-submission.md)
- [Logo design directions](docs/logo-design-directions.md)
- [Embedded ChatGPT chart UI research plan](docs/research/embedded-chart-ui-plan.md)
- [Architecture](docs/architecture.md)
- [Private beta implementation status](docs/private-beta-implementation-status.md)
- [Migration analysis](docs/migration/mcp-tianji-analysis.md)
- [Interpretation accuracy and evidence plan](docs/research/interpretation-accuracy-plan.md)
- [IANA Time Zone Database](https://www.iana.org/time-zones), [NOAA General Solar Position Calculations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF), and [NREL SPA](https://midcdmz.nrel.gov/spa/) sources for time normalization
- [Connect to ChatGPT](docs/connect-chatgpt.md)
- [Deploy with Cloudflare](docs/deploy-cloudflare.md)
- [Site design system](docs/site-design-system.md)
- [Site release checklist](docs/site-release-checklist.md)
- [Three-system end-to-end test plan](docs/test-plan-three-systems.md)

## Ziwei quality flow

For the fixed regression example only, a Vietnamese conversation follows this sequence:

1. Người dùng: “Lập lá số cho nam, sinh `01/02/1991` lúc `19:45` tại Hà Nội.”
2. ChatGPT asks whether `01/02/1991` means **1 February** or **2 January**; it does not call a profile tool yet.
3. After the user chooses 1 February, ChatGPT summarizes the subject label (for example “Người được xem”), male gender, Gregorian `1991-02-01`, `19:45`, `Asia/Ho_Chi_Minh`, Hà Nội, `civil` time, and the selected day-boundary convention. It calls only after explicit confirmation.
4. The result discloses civil time and its boundary audit. ChatGPT displays the complete 12-cung chart first, then separates deterministic tool facts from a conditional traditional reading of Mệnh, Quan Lộc, Tài Bạch, Phu Thê, and Tật Ách.
5. The first reading ends with exactly **ba điểm** reflection/action linked to evidence IDs, followed by: “Đây là khung diễn giải truyền thống để tự suy ngẫm, không phải dự đoán đã được khoa học xác nhận hay lời khuyên y tế, pháp lý hoặc tài chính.”

The dedicated Ziwei renderer returns a portable SVG and complete text alternative. If a ChatGPT surface cannot render an embedded component or SVG, it must show the text alternative—never silently omit the chart. Facts are calculated deterministically; the normalized brief identifies evidence and the maturity of a traditional mechanism; ChatGPT supplies conditional prose. Unsourced traditional rules are explicitly pending, not “validated.” All inputs and evidence come only from the current conversation, and the service remains stateless.

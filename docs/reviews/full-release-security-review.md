---
reviewType: security
commitSha: f174135441fb4cd9d38deba5994ace5deab7525e
decision: approved
reviewer: independent-security-reviewer-session
date: 2026-09-04
scope: "Full release candidate for Plan 5 (Inner Lens integration and production release), the complete diff against origin/main covering Tasks 1-5: release bundle/channel switch, cross-method synthesis, the bilingual report widget, plugin/App packaging, and the full-release conformance matrix."
---

# Full release security and privacy review

**Status: APPROVED at `f174135441fb4cd9d38deba5994ace5deab7525e`.** An
independent reviewer who did not implement Plan 5 Tasks 1-5 audited the
release candidate against every section below, recorded findings with
file/line evidence, and — after two implementer fix rounds — independently
re-verified them on the fixed state. Both Important findings are closed.

The audit was performed in two passes:

- **Initial audit at `34a6e09`** — the sections below (*Raw-input/error
  leakage* through *Birth-data persistence*) and the *Findings log*, which
  are preserved verbatim as written before any fix landed.
- **Re-review at `f174135`** — see *Re-review at `f174135`* at the end of
  this document for what was independently re-verified and how.

`f174135` is the release candidate: the branch tip at re-review time
(`3d7f2c2`) adds only eight lines to an SDD progress ledger and touches no
file under `src/`, `scripts/`, `test/`, `standards/`, `conformance/`,
`web/`, `e2e/`, `wrangler.jsonc`, or `package.json` (verified with
`git diff --name-only f174135..3d7f2c2`).

**Initial verdict: 0 Critical, 2 Important, 12 Minor.**
**Final verdict: 0 Critical, 0 Important open, 12 Minor parked.** Neither
Important finding was an exploitable vulnerability; both were
accuracy/control-design issues, and both are now closed (I1 fixed with
regression cover, I2 closed by the written accepted-risk decision the
finding required).

## Method

Audited current file content directly (current state is what ships), using
`git log --oneline origin/main..HEAD` for orientation only. Read-only
verification commands used: `npm audit --omit=dev`, `npm ls`, targeted
greps, a scripted walk of the Worker's own import graph, a scripted decode
of the checked-in browser bundle, and (at re-review) a scripted
`initialize` + `tools/list` round-trip through the Worker's own `fetch`
handler invoked in-process. No command was run that could reach a
production endpoint.

## Raw-input/error leakage

**No issue found on the paths that matter.** No error path reaches a log
sink (there is no log sink — see *Logging*), no error path echoes raw
candidate interpretation prose, and no error path echoes birth data to
anyone but the caller that supplied it in the same request.

Evidence for the strongest paths:

- `src/tools/prepare-interpretation.ts:57-59` — a bare `catch {}` returns
  the fixed string `PREPARATION_UNAVAILABLE: …`. No input, no exception
  message, no stack.
- `src/tools/validate-interpretation-report.ts:264-266` — same pattern;
  every failure collapses to the fixed `VALIDATION_UNAVAILABLE: …`.
- `src/interpretation/runtime/validate-runtime-report.ts:57-66` — every
  `error(state, code, path, message)` call site uses a **static** message
  string. The only template literals in that file
  (lines 210, 401, 427) interpolate numeric array indices into the JSON
  pointer `path`, never candidate content. Candidate report prose is never
  quoted back in a `repair-once` result.
- `src/calculators/{bazi,ziwei}/temporal-types.ts` and
  `src/calculators/liuyao/temporal-context.ts` (`schemaErrorDetails`, e.g.
  `bazi/temporal-types.ts:107-111`) emit only AJV `instancePath` +
  AJV's generic `message`; they never include `error.data` or
  `error.params` values.
- `src/tools/liuyao.ts` uses allowlisted machine codes
  (`buildLiuyaoToolErrorResult("LIUYAO_INVALID_INPUT")`, lines 150, 170,
  190-194) rather than exception text, so the free-text `question`
  (bounded `max(500)` at `src/tools/liuyao.ts:43`) is never echoed on a
  rejection path.
- `src/server/liuyao-call-preflight.ts:96-103` — the transport-level
  preflight also returns only the allowlisted error envelope.

Deliberate, in-scope echoes (not leakage): `confirm_birth_details` and
`confirm_casting_details` exist to render the supplied details back for
user confirmation — `src/tools/confirm-birth-details.ts:64`, `:72`,
`:129-136` echo `subjectName`, `place`, `birthDate`, `birthTime`. Both
fields are bounded (`max(120)`, `src/tools/confirm-birth-details.ts:19,23`),
the echo returns to the same conversation that supplied them, and it is
never logged or persisted. Disposition: **no issue found — by design.**

Findings raised from this section: **M5** (below).

## HTML injection

**No injection found.** Every dynamic value inserted into rendered HTML
goes through `escapeHtml`, which escapes all five significant characters
(`src/presentation/report-i18n.ts:151-168`), making it correct for both
text and quoted-attribute contexts.

`escapeHtml` is a genuine chokepoint, not a convention: the renderer has
exactly one text-insertion primitive, and `escapeHtml(value: unknown)`
handles `null`/`undefined`/non-strings via `String(value)` rather than
throwing (`report-i18n.ts:165-168`).

Four traced field paths from raw report data to final HTML:

1. **Model prose → heading.** `validatedReport.structuralDiagnosis[].centralFinding`
   → `renderValidatedBodyHtml` (`report-renderer.ts:182`) →
   `materialSectionHtml` (`:100`) → `materialBlockHtml` →
   `` `<h3>${escapeHtml(block.centralFinding)}</h3>` `` (`:82`). Same for
   `mechanism` (`:83`), `favorableExpression`/`adverseExpression` (`:85-86`),
   and the `activationConditions`/`observableSignals`/`limitations` lists
   through `textListHtml` (`:46-50`).
2. **Model-controlled value → HTML attribute.** `supportingEvidence[].evidenceId`
   → `evidenceRefHtml` → `` `data-evidence-ref="${escapeHtml(evidenceId)}"` ``
   (`:64`) and `aria-controls="${escapeHtml(panelId)}"` (`:65`), where
   `panelId` is additionally slugified to `[A-Za-z0-9_-]` by `idAttr`
   (`:33-37`). Attribute break-out requires `"` or `'`, both escaped.
3. **Reading contract → meta row.** `readingContract.targetPeriod.{start,end,granularity}`
   is concatenated raw into `targetText` (`:162-164`) but reaches HTML only
   through `metaRow` → `` `<div>${escapeHtml(value)}</div>` `` (`:42`).
   Same chokepoint for `schemaVersion`, `system`, `schoolProfileIds`,
   `inputConfidence`, `requestType`, `language`.
4. **Facts-only fallback → subject label.** `fallback.subjectLabel` →
   `renderFactsOnlyBodyHtml` → `metaRow(L.subject, fallback.subjectLabel, …)`
   (`:216`) → `escapeHtml`. Notably, the server-built fallback never carries
   a real name at all: `buildFactsOnlyFallback` hard-codes
   `subjectLabel: … "Đương số" : "Subject"`
   (`src/interpretation/runtime/facts-only-fallback.ts:33`).

**`createContextualFragment` cannot receive unescaped user-controlled
content**, for three independent reasons:

- The fragment's HTML comes only from `renderReportBodyHtml(result, language)`
  (`src/presentation/report-app.ts:51`), and that function reads only
  `nextAction`, `calculationDigest`, `validatedReport` and `fallback`
  (`report-renderer.ts:236-246`) — every leaf of which passes through
  `escapeHtml`. A rejected candidate report is not in that key set, so
  rejected prose is structurally unreachable from the markup.
- The `repair-once` and unrecognized-payload states never touch the
  fragment sink at all: they build DOM nodes and assign `.textContent`
  (`report-app.ts:51`, the `card`/`heading`/`note` branch), and
  `renderReportBodyHtml` returns `""` for them (`report-renderer.ts:245`).
- The browser renderer is not a hand-maintained copy that could drift from
  the escaped Node-side one. `scripts/generate-report-browser-contract.ts:88-105`
  esbuild-bundles `src/presentation/report-renderer.ts` itself into
  `REPORT_BROWSER_RENDERER_SOURCE`, and `npm run check:report-browser-contract`
  (in `check:conformance`) fails if the checked-in bundle is stale. I
  decoded the checked-in bundle and confirmed the escape map and
  `.replace(/[&<>"']/g, …)` are present in it.

Also verified on the embedding side: the four generated constants are
interpolated into a `<script>` block (`report-app.ts:43-44`), and none of
them contains the literal `</script>` (esbuild emitted `<\/script` for the
`renderInterpretationReport` document template it bundles), so there is no
script-element break-out. `</style>` appears in the renderer bundle but is
inert inside a `script` element.

Regression cover exists and is real, not aspirational:
`test/presentation/report-app.test.ts:136-147` and
`test/report-app.test.ts:688-695` inject `<script>window.pwned=true</script>`
through the live JSDOM widget path and assert the text is present as text
and `querySelector('script')` is null; `:174-180` / `:731` assert the widget
contains no remote script, `fetch`, `localStorage`, `document.cookie`,
`eval(`, or `<link`.

SVG output was checked on the same basis: `escapeXml`
(`src/presentation/ziwei-svg.ts:3-5`, `src/tools/chart-widget.ts:5-7`)
escapes the same five characters and is applied to every interpolated
value; the emitted SVG contains no `script` element and no event-handler
attribute.

Findings raised from this section: **M1**, **M6**, **M11**, **M12**.

## Schema denial-of-service limits

**No unbounded loop or unbounded recursion reachable from a request was
found.** The bound chain is real and layered:

- `MAX_ANNUAL_TARGET_SPAN_YEARS = 20`
  (`src/interpretation/runtime/target-period.ts:44`) is enforced by
  `targetPeriodSemanticIssues` (`:80-87`), which is wired into
  `targetPeriodSchema` (`src/interpretation/runtime/contracts.ts:186-197`),
  which is the actual input schema for `calculate_bazi_temporal_profile`
  (`src/tools/bazi-temporal.ts:11`), for `readingContract.targetPeriod`
  (`contracts.ts:206`), and for `temporalEnvelopeSchema` (`:246`). `annual`
  is the only granularity permitted to span more than one instant
  (`target-period.ts:75`).
- `calculate_ziwei_temporal_profile` is stricter still: it rejects
  `long-cycle`/`casting-moment` outright and requires `start === end`
  (`src/tools/ziwei-temporal-profile.ts:24-38`), so it has no span surface.
- `collectWindows` carries a hard iteration cap of 4000
  (`src/calculators/bazi/temporal-calculator.ts:95-96`), independent of the
  span cap.
- The canonical runtime contracts pin exact cardinalities on the
  model-supplied profile before any calculation runs: exactly 4 pillars
  (`src/calculators/bazi/runtime-contract.ts:85`), exactly 12 palaces
  (`src/calculators/ziwei/runtime-contract.ts:88`), 2 trine palace IDs
  (`:58`), 6 Liuyao lines. Relation facts must equal a freshly recomputed
  derivation (`bazi/runtime-contract.ts:109-113`), so they cannot be padded.
- Direct user free-text is bounded: `subjectName`/`place` `max(120)`
  (`src/tools/confirm-birth-details.ts:19,23`; `src/tools/profile.ts:24,28`),
  `question` `max(500)` (`src/tools/liuyao.ts:43,56`), widget `title`
  `max(80)` (`src/tools/chart-widget.ts:10`), `longitude` `min(-180).max(180)`
  (`src/tools/time-input.ts:15`), `year` `min(1900).max(2200)`
  (`src/tools/reflection.ts:7`), cross-method `sources` `min(2).max(3)`
  (`src/tools/cross-method-overlap.ts:85`).
- The `validate_interpretation_report` boundary additionally rejects
  non-finite numbers, cycles, custom prototypes, accessors, sparse and
  non-enumerable properties, symbol keys, and Proxy-backed input before
  parsing (`src/tools/validate-interpretation-report.ts:121-199`) — a
  prototype-pollution and reflective-trap guard, not just a DoS guard.
- Server-side, `readingContract.domains` is only ever consumed through
  `new Set(...)` (`validate-runtime-report.ts:207`,
  `cross-method-report.ts:196`) or index-wise equality
  (`contracts.ts:174-175`), i.e. linear, never quadratic.

Findings raised from this section: **M2**, **M3**, **M4**.

## Package path traversal

**No issue found. The confinement logic is sound and I verified it by
reading it, not by trusting Task 4's report.**

`readConfinedRegularFile` (`scripts/check-plugin-package.ts:220-241`)
closes all three escape routes:

- **Absolute path** — `resolve(rootDir, relativePath)` returns the absolute
  path unchanged, and `staysInside` (`:206-210`) then computes
  `relative(rootDir, candidate)`, which yields a `..`-prefixed (or, on
  Windows, absolute) result and fails. Checked at `:230`.
- **`..` traversal** — `resolve` normalizes first, so `staysInside` sees the
  real target; a `..`-prefixed relative path or the exact string `..` both fail
  (`:208-209`).
- **Symlinks** — the leaf is rejected via `lstatSync(...).isSymbolicLink()`
  (`:231`), and *intermediate directory* symlinks are caught by the second
  check: `realpathSync(absolutePath)` is re-tested with `staysInside`
  (`:236-239`), and the file is then read from `realPath` (`:240`), so the
  path that was validated is the path that is read (no TOCTOU gap between
  check and read target).

The comparison base is canonical: `rootDir = realpathSync(rootDirectory)`
(`:736`), so a symlinked package root does not defeat the `relative()`
comparison.

`validatePackageSurface` (`:330-398`) is equally tight:

- each allowlisted root must be a non-symlink directory whose `realpathSync`
  stays inside (`:334-344`);
- during traversal, `entry.isSymbolicLink()` produces an error **and
  `continue`s without descending** (`:364-367`);
- special entries (FIFO/socket/device) are rejected explicitly (`:384`);
- directories and files must appear in `APPROVED_PACKAGE_DIRECTORIES` /
  `APPROVED_PACKAGE_FILES` (`:371-379`), and file bytes are still read only
  through `readConfinedRegularFile` (`:380`);
- `readdirSync` never yields `.` or `..`, so `join(current, entry.name)`
  cannot walk upward.

The one place that resolves a path *without* its own confinement check is
`workerModulePath` (`:244-251`), which resolves relative import specifiers
from worker source. That is not exploitable: `validateWorkerChunks`
converts the result back with `relative(rootDir, chunk)` and reads it only
via `readConfinedRegularFile` (`:302-304`), so an import escaping the root
produces an error and is skipped rather than read.

## Secret inclusion

**No secret, token, or credential is committed.** A repo-wide scan over
`git ls-files` for PEM private keys, `sk-`/`sk-proj-` keys,
`github_pat_`/`ghp_`-family tokens, Slack `xox*` tokens, AWS `AKIA…`,
Google `AIza…`, JWT `eyJ….….`, and long `Bearer` values matched only three
obviously synthetic test fixtures:
`test/plugin/package-check.test.ts:23`, `test/plugin/skills.test.ts:352`,
`test/release/foundation-private-beta.test.ts:202`. A second scan for
`(api_key|secret|password|token|credential|private_key) = "<12+ chars>"`
outside `test/`, `e2e/`, `docs/`, `standards/`, `references/` returned
nothing. `.gitignore` excludes `.env`, `.env.*`, `.dev.vars`, `.wrangler/`,
and no such file is tracked.

`wrangler.jsonc` `vars` (`:23-26`) — `RELEASE_VERSION: "1.0.0"`,
`RELEASE_CHANNEL: "full-interpretation"` — are **confirmed non-secret**:
both are plain release identifiers already published in
`src/version.ts:15` and `standards/activation/method-activation.yaml`.
Stronger: the Worker never reads them. `src/index.ts:31` declares
`async fetch(request)` with no `env` parameter, and a scripted walk of the
Worker's 108-module import graph found no `env.` or `process.env` access.
So the vars are inert as well as non-sensitive. (Informational: they are
therefore currently unused; the runtime version comes from
`src/version.ts`.)

`src/index.ts:34-38` serves the literal
`8QeiMVV_w3-pdDJgSCFSVJYwdBPCtv33gFrXEMRB0sQ` at
`/.well-known/openai-apps-challenge`. This is a domain-verification string
whose entire purpose is to be publicly served — not a credential.
Disposition: **no issue found — by design.** (It is hard-coded, so rotation
requires a deploy; that is acceptable for a verification token.)

`validateNoSecrets` (`scripts/check-plugin-package.ts:599-636`) is a real
gate, not a stub: it walks parsed JSON, Markdown frontmatter, per-line
key declarations (including inline-map keys, `:583-591`), and a
high-signal value regex (`SECRET_VALUE`, `:134`), across the full
allowlisted package surface — and anything *outside* that allowlist is
already rejected as an unapproved file, so coverage has no hole.

Findings raised from this section: **M9**.

## CORS assumptions

**No issue found — the wildcard is documented and intentional, and the one
dangerous combination is explicitly forbidden.**

`src/index.ts:7-11` sets `Access-Control-Allow-Origin: *` with
`Allow-Methods: GET, POST, DELETE, OPTIONS` and a narrow `Allow-Headers`
list, applied to `/health` (`:42`), `/mcp` via `withCors` (`:44`), the
`OPTIONS` preflight (`:40`), and the 404 (`:45`).
`Access-Control-Allow-Credentials` is **not** set anywhere — I grepped for
it and it does not appear in `src/`.

That is not an accident: `docs/production-controls.md` has a dedicated
CORS section that (a) states the current behaviour exactly, (b) gives the
reason (ChatGPT publishes no fixed browser `Origin` for Apps SDK MCP
calls, and the endpoint has no auth, no cookies, and no persisted or
user-specific data, so there is no session or credential for a permissive
`Origin` to expose), and (c) records the hard rule that
`Access-Control-Allow-Credentials` must never become `true` on this Worker
without revisiting CORS first. `README.md:34` carries the matching
disclaimer that production CORS allowlisting is an edge responsibility.

The claim that there is nothing to leak is independently true given the
*Birth-data persistence* section below, so the documented rationale holds
rather than merely being asserted.

Separately, the widget resources declare
`"openai/widgetCSP": { connect_domains: [], resource_domains: [] }`
(`src/server/create-server.ts:122`, `:138`), i.e. the widgets request zero
outbound-connection and zero external-resource permission from the host.

Findings raised from this section: **M7**.

## Rate-limit documentation

**No issue found — the gap is documented, not silently assumed.**

There is no rate limiting in application code (confirmed: `src/index.ts`
has no counter, and there is no KV/Durable Object to hold one) and none in
`wrangler.jsonc`. `docs/production-controls.md` documents this explicitly
under "Rate limiting": it states the absence, explains why (custom-domain
Workers routes are rate limited at the zone/WAF layer, not in Worker
config), and gives concrete configuration steps — Cloudflare
**Security → WAF → Rate limiting rules**, a suggested `POST /mcp` ceiling
of 60 req/min per IP with a 10-minute block, `OPTIONS` excluded from the
count, and a separate, more permissive rule for `GET /health`.
`README.md:34` repeats the disclaimer.

Findings raised from this section: **M8**.

## MCP annotations

**No issue found on correctness.** All fourteen registered tools in
`src/server/create-server.ts` carry
`annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false }`
— `cast_liuyao` (`:146`), `export_ziwei_chart` (`:152`),
`calculate_liuyao_chart` (`:158`), `export_chart_widget` (`:168`),
`confirm_birth_details` (`:175`), `confirm_casting_details` (`:181`),
`generate_personal_profile` (`:187`), `get_bazi_life_cycle_context`
(`:197`), `calculate_bazi_temporal_profile` (`:208`),
`calculate_ziwei_temporal_profile` (`:219`),
`get_bazi_compatibility_context` (`:230`), `get_cross_method_overlap`
(`:241`), `get_cross_method_evidence` (`:252`), `prepare_interpretation`
(`:263`), `validate_interpretation_report` (`:274`),
`get_service_capabilities` (`:285`).

Those hints match actual behaviour, verified against the code rather than
the descriptions: every handler is pure computation over its arguments
plus checked-in static tables; there is no write path of any kind (no
storage binding, no filesystem in the Worker graph, no outbound network),
so `readOnlyHint: true` / `destructiveHint: false` / `openWorldHint: false`
are all accurate. `cast_liuyao` is non-deterministic (CSPRNG coins,
`src/tools/liuyao.ts:111-114`) but non-mutating, and `idempotentHint` is
correctly left unset (it defaults false).

Two positives worth recording while in this file: the coin toss uses
`crypto.getRandomValues` rather than `Math.random`
(`src/tools/liuyao.ts:112`, `:184`), and the head/tail mapping is
`coin & 1` on a uniform byte (`:113`), i.e. genuinely unbiased as the tool
description claims.

Findings raised from this section: **I1** — the *descriptions* attached to
three of those correctly-annotated tools are now factually stale.

## External network calls

**Highest-priority item. Confirmed clean, verified independently against
current full-repository state.**

**(a) No outbound network call exists anywhere in `src/` at
request-handling time.** I walked the Worker's own import graph
programmatically from `src/index.ts` (108 modules) and then grepped the
non-generated `src/` tree: the only `fetch` in `src/` is the Worker's own
*inbound* handler, `src/index.ts:31`. There is no `XMLHttpRequest`, no
`new WebSocket`, no telemetry ping, no external API call. The `https://…`
strings that do appear in `src/` are inert: AJV `$id` schema identifiers
(`src/calculators/bazi/temporal-types.ts:81-82`,
`src/calculators/ziwei/temporal-types.ts:91`,
`src/calculators/liuyao/temporal-context.ts:128`,
`src/standards/method-activation.ts:63`,
`src/standards/claim-rule-review.ts:57`,
`src/standards/private-owner-attestation.ts:60`), one npm tarball URL kept
as vendor provenance (`src/calculators/ziwei/static-tables.ts:246`), and
two SVG/XHTML namespace URIs. No AJV instance is configured with
`loadSchema`, so no `$ref` triggers a fetch — schemas are registered
locally from checked-in JSON.

**(b) Nothing in `check:conformance`, `check:full-release`, the test suite,
or CI invokes the production smoke with a real fetch.**

- `scripts/smoke-production-mcp.ts:341-349` takes `fetchImpl = fetch` as a
  *default* parameter; the real platform `fetch` is used only when a caller
  omits `fetchImpl`. The only caller that omits it is the CLI entry
  (`:537-543`), reached solely through the `isMainModule` guard
  (`:546-552`).
- Every call in `test/release/production-smoke-script.test.ts` supplies an
  explicit in-process `fetchImpl` (lines 122, 138-141, 146, 171, 189), the
  Worker's own handler invoked as a plain function against the
  non-resolvable host `https://inner-lens.test/mcp`. Line 183 is a dedicated
  test that replaces `globalThis.fetch` with a throwing stub and proves
  `runProductionSmoke` never reaches it.
- `package.json` — `check:conformance` (`:44`) and `check:full-release`
  (`:52`) do **not** contain `smoke:production`. `check:full-release`
  includes `test:production-smoke-script`, which is the in-process test
  file above, not the CLI. `smoke:production` (`:46`) is a standalone
  human-invoked script only.
- CI: only two workflows exist. `.github/workflows/conformance.yml` runs
  `npm ci`, `npx tsx scripts/check-private-owner-attestations.ts`, and
  `npm run check:full-release` — plus an in-file comment at `:30`
  documenting that it never runs `smoke:production` and uploads no
  artifact. `.github/workflows/site-quality.yml` runs `npm run check`,
  `test:e2e`, `test:site:e2e`, `test:site:visual`, `test:bundle`,
  `test:lighthouse`, and a whitespace check. Neither references
  `smoke:production`.
- The e2e/browser layer is local-only: `playwright.config.ts` pins
  `baseURL: "http://127.0.0.1:8787"` with a local `wrangler dev` webServer;
  `lighthouserc.json` collects only `http://127.0.0.1:8787/` and `/en`;
  `e2e/report-widget-fixtures.ts:24` drives the Worker in-process against
  `https://inner-lens.test/mcp`. No test file anywhere references
  `inner.lens.io.vn` except the assertion
  `expect(DEFAULT_PRODUCTION_ENDPOINT).toBe("https://inner.lens.io.vn/mcp")`
  (`test/release/production-smoke-script.test.ts:50`), which is a string
  comparison.
- `README.md:48` and `docs/connect-chatgpt.md:73` both state the script is
  "never run automatically by CI or by any generated-artifact check, since
  it dials a real endpoint" — documentation and behaviour agree.

Disposition: **no issue found.**

## Logging

**No issue found — there is no request-time logging at all, which is the
strongest possible answer to this question.**

`grep -rn "console\.(log|error|warn|info|debug)" src/` returns **zero
matches**. Every `console.*` in the repository is in `scripts/` (build,
generation, oracle-check, and the human-invoked smoke CLI) — e.g.
`scripts/generate-omds.ts:494`, `scripts/check-foundation-release.ts:438`,
`scripts/smoke-production-mcp.ts:542`. None of those runs in the Worker.
There is no `waitUntil`, no analytics binding, no third-party SDK
initialisation.

Consequently nothing logs request or response bodies, birth data,
question text, or candidate interpretation prose.

`wrangler.jsonc:19-22` enables Workers Observability at
`head_sampling_rate: 0.1`. Because the application emits no log lines, the
only thing that sink can capture is Cloudflare's own invocation metadata
(URL, method, headers, outcome) — and birth data travels exclusively in
the `POST /mcp` JSON-RPC body, which that metadata does not include. The
one residual channel is an *uncaught* exception message: every tool
handler catches (see *Raw-input/error leakage*), so the only realistic
source is a transport/JSON-RPC parse failure inside the SDK, whose message
carries shape information rather than birth values.
`docs/production-controls.md` already carries the matching operational
rule ("**Do not** log request bodies (birth data, questions) in any
observability sink"). Disposition: **no issue found**; keep that rule.

Also verified as part of the same question: the production smoke script,
the only thing that ever prints a real production interaction, redacts
before printing — `redactedEndpointOrigin(endpoint)` and
`redactErrorCodes(...)` (`scripts/smoke-production-mcp.ts:583-586`), and
its emitted `detail` carries error *codes* only.

## Dependency advisories

Ran `npm audit --omit=dev` (read-only) on the current lockfile.

**Production: 1 moderate, 0 high, 0 critical.**

- `qs` `2.2.5 - 6.15.3` — GHSA-4mjr-xmp4-gh2g (DoS via attacker-controlled
  `isBuffer`, CVSS 5.3) and GHSA-x5fp-wj9c-mxmx (array-limit bypass).
  Dependency path: `@modelcontextprotocol/sdk@1.30.0` →
  `express@5.2.1` / `express-rate-limit@8.7.0 → express@4.22.2` →
  `body-parser` → `qs@6.15.3`. `fixAvailable: true`.

**This advisory is not reachable in the deployed Worker.** I traced the
SDK's own ESM graph from the two modules `src/index.ts` actually imports
(`server/webStandardStreamableHttp.js` and `server/mcp.js`): 17 SDK modules
are reachable, and their complete set of external imports is
`ajv`, `ajv-formats`, `content-type`, `zod`, `zod-to-json-schema`,
`@modelcontextprotocol/sdk/validation/ajv`. `express`, `body-parser` and
`qs` are **not** among them — express lives only in the SDK's unused
`server/express.js` / `server/sse.js` Node transports. None of the five
packages the Worker does bundle carries an advisory.

Disposition: **Minor (M10)** — not blocking. Running `npm audit fix` to
move `qs` past 6.15.3 is safe and removes the report.

**Full tree (dev included): 19 total — 11 high, 5 moderate, 3 low**, all in
build/test tooling that is never shipped: `@lhci/cli`, `@lhci/utils`,
`lighthouse`, `puppeteer-core`, `@puppeteer/browsers`, `extract-zip`,
`miniflare`, `sharp`, `tmp`, `undici`, `ws` (high); `wrangler`,
`body-parser`, `express`, `uuid`, `qs` (moderate); `esbuild`,
`external-editor`, `inquirer` (low). These are a local-machine/CI
supply-chain surface for the operator, not a production exposure. Recorded
under M10.

## Birth-data persistence

**Confirmed genuinely stateless. The `/health` endpoint's
`persistence: "none"` claim (`src/index.ts:42`) is accurate, verified
against code rather than assumed.**

Five independent confirmations:

1. **No storage bindings.** `wrangler.jsonc` contains no
   `d1_databases`, `kv_namespaces`, `r2_buckets`, `durable_objects`,
   `queues`, `hyperdrive`, `vectorize`, `analytics_engine_datasets`,
   `services`, `secrets_store_secrets`, or any other stateful binding — I
   grepped for the full set. The only binding is `assets` (`:13-18`),
   which serves the read-only prerendered marketing site from
   `./dist-site`.
2. **A fresh server and transport per request.** `handleMcp`
   (`src/index.ts:19-28`) constructs `createServer()` and a new
   `WebStandardStreamableHTTPServerTransport` with
   `sessionIdGenerator: undefined` on every invocation, so no MCP session
   state exists to carry a profile between requests. The comment at
   `:20-21` states this intent and the code matches it.
3. **No cross-request cache.** `grep` for `caches.`, `waitUntil`,
   `localStorage` and `globalThis[...]` in `src/` returns nothing. Every
   module-level `Map`/`Set` is a static lookup table built from checked-in
   data (e.g. `src/calculators/ziwei/canonical-adapter.ts:127-129`,
   `src/calculators/bazi/runtime-contract.ts:16-19`); nothing is keyed by
   or written from request input. The only lazily-initialised globals are
   compiled AJV validator functions (`cachedValidate`,
   `src/calculators/bazi/temporal-types.ts:93`,
   `src/calculators/ziwei/temporal-types.ts:117`,
   `src/calculators/liuyao/temporal-context.ts:136`), which are derived
   from schemas, never from user data.
4. **No filesystem in the Worker.** A scripted walk of the Worker's
   108-module import graph found **no** module importing `node:fs`. The
   `readFileSync` users (`src/release/release-bundle.ts:4`,
   `src/release/release-reviews.ts:1`,
   `src/standards/method-activation.ts:3`,
   `src/standards/claim-rule-review.ts:3`,
   `src/standards/private-owner-attestation.ts:3`) are build/check-time
   only and are not reachable from `src/index.ts`.
5. **No outbound egress** to carry data elsewhere — see *External network
   calls*.

Birth data therefore exists only for the lifetime of one in-memory
invocation. `get_service_capabilities` reports
`persistence: "none"`, `interpretationContext: "current-conversation-only"`,
`externalMemoryUse: "forbidden-by-server-policy"`
(`src/server/create-server.ts:293-295`), all consistent with the code.

One nuance worth stating precisely: the **confirmation token** is the only
mechanism that carries birth data across requests, and it does so by
value, not by storage — `encodeConfirmationToken` base64url-encodes
`{payload, issuedAt}` (`src/time/confirmation-token.ts:112-114`) where the
payload holds `subjectName`, `birthDate`, `birthTime`, `place`, `timezone`
(`:3-18`). The server keeps nothing; the token lives in the client's
conversation, alongside the same birth data the user already typed there,
and expires after `CONFIRMATION_TTL_MINUTES = 10` (`:90`). That is not a
persistence violation. It does, however, mean the token is decodable PII
rather than an opaque handle, and it is unsigned — see **I2**.

Findings raised from this section: **I2**, **M6**.

## Findings log

Severity key: **Critical** = must fix, exploitable. **Important** = must
fix or explicitly accept with a stated reason. **Minor** = parked,
non-blocking.

### Critical

None.

### Important

**I1 — Three MCP tool descriptions state that no production interpretation
method is active; that is now false.**
`src/server/create-server.ts:205` (`calculate_bazi_temporal_profile`:
"no production Bazi interpretation method is active on this release
channel"), `:216` (`calculate_ziwei_temporal_profile`: same for Ziwei), and
`:260` (`prepare_interpretation`: "Current production methods are
unavailable, so normal prepared reports are limitations-only").
Task 1 flipped 15 method-activation records to `state: active` —
`standards/activation/method-activation.yaml` lines 5, 37, 63 (Bazi
climate-adjustment / strength-balancing / ziping-structure), 77, 91, 105,
119, 133, 147, 161 (all 7 Liuyao), 175, 189, 203, 217, 231 (5 Ziwei) — as
documented in `src/standards/method-activation.ts:481-491`. Only
`bazi.method.timing`, `ziwei.method.timing`, `ziwei.method.verify-chart`,
`bazi.method.{domain-analysis,relations,seasonal-strength,verify-chart}`
remain `unavailable`. So the *temporal* caveat is defensible for the timing
layer, but "no production Bazi interpretation method is active" and
"current production methods are unavailable" are flatly wrong for the
channel this release ships.
*Why this is a security-review finding:* tool descriptions are the
server's primary model-facing contract about what it authorizes, and item
8 of this review's scope is annotation/description accuracy against actual
behaviour. The annotations themselves are correct (see *MCP annotations*);
the prose is not.
*Impact:* no vulnerability. It misdescribes capability to the calling
model, which can cause under-serving or a spurious limitations-only
framing on a release whose entire purpose is real interpretive content.
*Disposition:* **Important — must fix (text-only change) before pinning.**
Suggested regression cover: assert in `test/standards/method-activation.test.ts`
or a new server test that no registered tool description asserts a method
is unavailable for a system that has at least one `state: active` method
card. The methodology review
(`docs/reviews/full-release-methodology-review.md`) is authoritative on the
substantive wording.

**I2 — The birth-data confirmation gate is enforced by an unsigned,
trivially forgeable token.**
`src/time/confirmation-token.ts:112-114` encodes the confirmation payload
as plain base64url JSON with no MAC, signature, or server-side secret;
`decodeConfirmationToken` (`:116-130`) and `validateConfirmationToken`
(`:136-159`) check only decodability, a 10-minute TTL, and field-by-field
equality with the payload recomputed from the current call's arguments.
Any caller can therefore mint
`base64url(JSON.stringify({payload, issuedAt: Date.now()}))` and satisfy
`generate_personal_profile` (`src/tools/profile.ts:114-119`) or
`cast_liuyao` (`src/tools/liuyao.ts:160-165`) without the user ever having
seen or approved the confirmation summary that
`confirm_birth_details`/`confirm_casting_details` exists to produce.
*Analysis:* this crosses **no privilege boundary** — the forging party is
the same model that already holds the birth data, and forging yields no
data it could not otherwise submit. What it defeats is the *informed-consent
workflow* (relay the summary, obtain explicit user agreement, then
calculate), which is currently a cooperative convention enforced only by
the generated Skills and `SERVER_INSTRUCTIONS`, not by the token. The
Worker has no secret binding available to sign with today
(`wrangler.jsonc` declares only non-secret `vars`), so making the gate
cryptographic requires a deliberate infrastructure decision.
Secondary note: the token is decodable PII rather than an opaque handle,
so the tool descriptions' "never display, quote, or mention the token
itself to the user" (`src/server/create-server.ts:175`, `:181`) is a
sensible instruction, though it adds no exposure beyond the birth data
already present in the same conversation.
*Disposition:* **Important — accepted as non-blocking for this release,
with a stated reason:** no privilege escalation, no additional data
exposure, and no server-side secret exists to sign with. **Required before
close:** record the decision in `docs/production-controls.md` (or
`docs/architecture.md`) stating explicitly that the confirmation token is
an advisory integrity/TTL check and *not* a cryptographic consent proof,
and that adding an HMAC over a Wrangler secret is the upgrade path if a
future tier needs an enforceable gate. Do not close this by silently
deleting the finding.

### Minor (parked, non-blocking)

**M1 — No document-level CSP on the report widget, at a script-executing
sink.** `src/presentation/report-app.ts:35-41` emits no
`<meta http-equiv="Content-Security-Policy">`, and the markup is inserted
with `document.createRange().createContextualFragment(html)` (`:51`) which,
unlike `innerHTML`, *does* execute `<script>` elements on insertion. Escaping
is therefore the sole barrier. It is a correct barrier (see *HTML
injection*) and `openai/widgetCSP` (`src/server/create-server.ts:138`)
blocks host-level egress, but a hash- or nonce-based CSP `meta` covering
the single inline script would make the widget defence-in-depth rather
than single-barrier. Recommended, not required.

**M2 — `MAX_ANNUAL_TARGET_SPAN_YEARS` is not enforced on the AJV
target-period path.** `isInnerLensTargetPeriod`
(`src/interpretation/runtime/target-period.ts:92-116`), which backs the
`x-inner-lens-target-period` keyword (`:119-132`) used by report v2 and by
the generated browser validator, checks precision and ordering but **not**
the 20-year annual span cap that `targetPeriodSemanticIssues` (`:80-87`)
applies. Safe today: every path that actually computes over a span goes
through `targetPeriodSchema` (`contracts.ts:186-197`, wired at
`bazi-temporal.ts:11` and `contracts.ts:206`), and a report's own
`targetPeriod` is only compared for equality. Parked as a latent
asymmetry — a future consumer validating only via the keyword would be
unbounded. Fix would be to share the span check.

**M3 — Several model-supplied structured inputs have no explicit upper
bound.** `natal.luckPillars` — only `length === 0` is rejected
(`src/calculators/bazi/runtime-contract.ts:93`), and
`exactLuckCycleWindows` maps one window per supplied pillar
(`src/calculators/bazi/temporal-calculator.ts:142-149`);
`readingContract.domains` is `z.array(z.string().min(1)).min(1)` with no
`.max()` (`src/interpretation/runtime/contracts.ts:201`);
`structuralDiagnosis`, `domainAnalysis`, `timeline`, `recommendations`,
`limitations`, `canonicalIds`, `supportingEvidence`/`counterEvidence` and
every string field in `standards/schemas/interpretation-report-v2.schema.json`
have no `maxItems`/`maxLength` (the file has only three: `schoolProfileIds`
max 1, `errors` max 0, `scenarios` exactly 3); `timezoneField` is
`z.string().min(1)` (`src/tools/time-input.ts:14`); `confirmationToken`
has no max length. **No amplification was found** — the effective bounds
are real (Temporal rejects years beyond ±275760, so a large `step` throws
around ~27.5k pillars rather than looping; `collectWindows` caps at 4000;
canonical contracts pin 4 pillars / 12 palaces; `domains` is only ever
`Set`-ified server-side), and worst case is proportional to request size
with no multiplier. Parked: adding explicit `.max()` caps would make the
bound intentional instead of incidental.

**M4 — Unbounded recursion depth in two JSON walkers.** `snapshotJsonData`
(`src/tools/validate-interpretation-report.ts:121-184`) and
`stableStringify` (used by `assertSameReleaseBundle`,
`src/interpretation/runtime/cross-method-report.ts:181-190`) recurse with
no depth limit. This **fails closed**: a `RangeError` from stack exhaustion
is caught by the enclosing catch-all (`validate-interpretation-report.ts:264`,
`cross-method-overlap.ts:139`) and collapses to a static error, and V8's
`JSON.parse` already rejects extreme nesting upstream. Parked; an explicit
depth cap would be clearer than relying on the catch-all.

**M5 — Raw model-supplied values echoed into two error messages.**
`src/interpretation/runtime/cross-method-report.ts:146` emits
`` `… received system "${report.system}".` `` where `report` is
`z.record(z.unknown())` (`src/tools/cross-method-overlap.ts:76`), so
`report.system` is an arbitrary unbounded string; `:177` and `:186` echo
the same field. `src/time/solar-time-normalizer.ts:58`, `:123`, `:163`,
`:170` echo the user-supplied `timezone`. Assessed as **not a leak**: the
value returns only to the caller that supplied it, it is never logged or
persisted (see *Logging*), and no birth-data field reaches either message.
Parked; echoing a bounded code instead (the pattern
`src/tools/liuyao.ts` and `src/tools/ziwei-temporal-profile.ts:91` already
use) would be tidier.

**M6 — `export_chart_widget`'s generic fallback bakes raw chart JSON into a
shareable artifact using a positional, not field-aware, cap.**
`src/tools/chart-widget.ts:30-34` renders
`JSON.stringify(input.chart, null, 2).split("\n").slice(0, 24)` verbatim
into `<text>` elements of an SVG whose stated purpose
(`src/server/create-server.ts:165`) is portable saving and sharing. For a
real canonical Bazi/Ziwei payload the birth fields under `display.input`
fall well past line 24 (the four pillar objects alone exceed it) and the
result correctly reports `truncated: true`, so this is not a live leak.
Parked as a privacy-shape concern: the cap is positional, so a
differently-shaped `chart` record could place `subjectName`/`birthDate`/
`place` into the exported image. Field-aware redaction (or reusing the
Ziwei view-model path, which is field-explicit) would remove the class.

**M7 — `/mcp`, `/health` and the 404 carry CORS headers but no other
security headers.** `src/index.ts:7-11` sets only the three
`Access-Control-*` headers; responses lack
`X-Content-Type-Options: nosniff` and `Referrer-Policy`. The strong policy
in `web/public/_headers` (`default-src 'none'; script-src 'self'; …
frame-ancestors 'none'; object-src 'none'`, plus `nosniff`,
`Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`,
`Permissions-Policy`) applies to the static-asset routes only, not to the
Worker-first paths. Low risk (JSON responses with explicit
`content-type`), but adding `nosniff` and `Referrer-Policy: no-referrer`
to `corsHeaders` is a one-line hardening.

**M8 — `docs/production-controls.md` is scoped to the superseded release
channel.** It repeatedly gates its WAF/rate-limit steps on "before
granting wider access" / "beyond the private beta reviewer" and references
`docs/private-beta-implementation-status.md`, while this release ships
`RELEASE_CHANNEL: "full-interpretation"` at version `1.0.0`
(`wrangler.jsonc:24-25`, `src/version.ts:15`). The content is correct; the
framing no longer says which controls are required *at this channel*.
Parked as a documentation fix (same family as I1).

**M9 — `validateNoSecrets`'s value regex misses several common credential
shapes.** `SECRET_VALUE` (`scripts/check-plugin-package.ts:134`) covers PEM
private keys, `sk-`/`sk-proj-`, `github_pat_`, `gh[pousr]_`, `xox[baprs]-`,
`AKIA…`, and long `Bearer` values, but not Cloudflare 40-hex API tokens,
Google `AIza…` keys, JWTs (`eyJ….….`), or generic 32/64-hex secrets. No
such value exists in the package today (verified by an independent
repo-wide scan, see *Secret inclusion*), and the key-name check
(`CREDENTIAL_KEYS`, `:121-133`) plus the allowlist-only package surface
provide overlapping cover. Parked as a detection-breadth improvement.

**M10 — Dependency advisories.** Production: one moderate, `qs`
(GHSA-4mjr-xmp4-gh2g, GHSA-x5fp-wj9c-mxmx), transitive via
`@modelcontextprotocol/sdk` → `express`/`express-rate-limit` →
`body-parser`. **Not reachable in the deployed Worker** — traced: the SDK
graph from `server/webStandardStreamableHttp.js` + `server/mcp.js` (17
modules) imports only `ajv`, `ajv-formats`, `content-type`, `zod`,
`zod-to-json-schema`; express/qs live in the unused `server/express.js` /
`server/sse.js` transports. `npm audit fix` is available and safe. Dev
tree carries 11 high / 5 moderate / 3 low in build-and-test tooling
(lighthouse, puppeteer, miniflare, wrangler, sharp, ws, undici, tmp,
extract-zip, esbuild, …) which never ships; that is an operator/CI
supply-chain surface, worth a scheduled bump but not a release blocker.

**M11 — `escapeXml` is duplicated.** Identical implementations at
`src/presentation/ziwei-svg.ts:3-5` and `src/tools/chart-widget.ts:5-7`.
Both are currently correct (all five characters). Parked: two copies of a
security primitive can drift; `escapeHtml` in
`src/presentation/report-i18n.ts:165` already demonstrates the
single-source pattern.

**M12 — Escaping regression tests cover text context but not attribute
context.** `test/presentation/report-app.test.ts:136-147` and
`test/report-app.test.ts:688-695` inject markup into `limitations` (a text
node). No test injects `"` or `'` into a field that lands in an attribute
— `evidenceId` → `data-evidence-ref` / `aria-controls`
(`src/presentation/report-renderer.ts:64-67`), or `claimId` →
`data-claim-id` (`:80`). `escapeHtml` does escape both quote characters, so
this is safe today; parked as a coverage gap that would let a future
`escapeHtml` regression through in the attribute case.

### Positives worth recording

Not findings — controls I verified as genuinely load-bearing rather than
nominal, because a later change could quietly remove them:

- Zero `console.*` in `src/`: nothing can log birth data.
- Zero outbound `fetch` in the Worker's 108-module graph; zero `node:fs`.
- One rendering implementation, esbuild-bundled from the escaped source and
  staleness-checked by `check:report-browser-contract`, so the widget
  cannot drift from the audited escaping.
- Rejected candidate prose is structurally unreachable from rendered
  markup (`report-renderer.ts:236-246` reads only four keys).
- Prototype-pollution / accessor / Proxy / cycle guards at the
  `validate_interpretation_report` boundary
  (`validate-interpretation-report.ts:121-199`).
- CSPRNG with an unbiased `coin & 1` mapping for casting
  (`src/tools/liuyao.ts:112-113`).
- `Access-Control-Allow-Credentials` is absent, and
  `docs/production-controls.md` records the rule that it must never be set.
- `"openai/widgetCSP": { connect_domains: [], resource_domains: [] }` on
  both widget resources (`src/server/create-server.ts:122`, `:138`).
- A test that actively proves the production smoke script cannot reach the
  platform `fetch` (`test/release/production-smoke-script.test.ts:183-194`).

## Verdict (initial audit at `34a6e09`)

**Needs fixes — 0 Critical, 2 Important, 12 Minor.** No exploitable
vulnerability was found: the Worker is genuinely stateless with no
persistence, no outbound network, and no logging; HTML output is
correctly escaped at a single audited chokepoint; package path
confinement and secret exclusion hold; and nothing in
`check:conformance`, `check:full-release`, the test suite, or CI reaches a
real production endpoint. Release approval is gated on closing **I1** (a
text-only correction to three stale tool descriptions, with regression
cover) and on recording the accepted-risk decision for **I2** (the
confirmation token is an advisory, not cryptographic, consent gate); the
twelve Minor findings are parked as non-blocking with the reasons stated
above.

---

# Re-review at `f174135`

Two implementer fix rounds landed after the initial audit
(`a5a204a` round 1, `f174135` round 2, with `183ba0a` and `3d7f2c2` as
ledger commits). The implementer's self-report
(`.superpowers/sdd/.../task-6-fix-report.md`) was read but **not** trusted;
every claim below was re-derived from the code, the live server, and the
git diff.

First, a chain-of-custody check: `git diff 9a9dc75..HEAD -- docs/reviews/full-release-security-review.md`
is empty, so the findings above are exactly as this reviewer wrote them —
the implementer did not edit the review it was fixing, and the frontmatter
was left at `draft`/`PENDING-INDEPENDENT-REVIEW` for the reviewer to
decide.

## I1 — CLOSED (fixed, with a real anti-drift gate)

Verified six ways, none of which relies on the fix report:

1. **Live descriptions, not source strings.** Scripted `initialize` +
   `tools/list` through `worker.fetch(...)` in-process, then scanned all
   **16** returned descriptions with this reviewer's own stale-phrase
   regex set — deliberately broader than the implementer's, including a
   bare `/limitations-only/i`. **Zero hits.** The three descriptions named
   in I1 now state the real posture: `calculate_bazi_temporal_profile` and
   `calculate_ziwei_temporal_profile` say reviewed methods are active at
   the natal layer only and that the forecast layers *they themselves
   compute* have no active reviewed claim rule (a more precise statement
   than I1 asked for), and `prepare_interpretation` carries
   `activationPosture()` plus a note that the returned
   `methodPlan`/`temporalAvailability` are authoritative.
2. **The numbers are true.** Hand-tallied
   `standards/activation/method-activation.yaml`: **12 active** (bazi 1 —
   `strength-balancing`; liuyao 7; ziwei 4) and **10 unavailable**. The
   live posture string says "bazi 1 cards at natal (structural), ziwei 4
   cards at natal (domain-reflection), liuyao 7 cards at casting-moment
   (structural+timing-reflection). 10 method cards … stay unavailable."
   Exact match.
3. **Derived, not restated.** `activationPosture()`
   (`src/policies/conversation-policy.ts`) computes from
   `runtimeValidationManifest` — the same generated artifact
   `prepare_interpretation` and `validate_interpretation_report` enforce
   against — so the class of defect I1 reported (hand-written prose
   drifting from activation state) is structurally removed, not just
   corrected once.
4. **The regression gate is real and non-vacuous.**
   `test/policies/instruction-accuracy.test.ts` reads descriptions back
   through the **live** `tools/list` handler (`:56-69`, `:102-108`) rather
   than asserting on constants; asserts every system has at least one
   `state: active` card first (`:72-74`) so the gate cannot silently go
   vacuous as activation changes; asserts the real per-system counts,
   layers and claim categories positively (`:110-129`); asserts the
   unavailable count (`:137-138`); and asserts `timing-reflection` is not
   attributed to Bazi or Ziwei (`:128`). Runs green, 7/7.
5. **No prohibition was dropped while correcting the availability claim** —
   the concern this reviewer raised when asking for regression cover.
   `:152-160` pins the standing prohibitions (no diagnosis, no remedies or
   guaranteed outcomes, no timing inferred from display values or the
   clock, no display facts as independent confirmation, no default
   subject), and the live `SERVER_INSTRUCTIONS` still contains all of them.
6. **Annotation accuracy is unbroken** (the general check this reviewer
   owns). All 16 live tools still carry
   `{"readOnlyHint":true,"openWorldHint":false,"destructiveHint":false}`,
   and every handler is still pure computation with no write path, so the
   hints remain accurate. The pinned per-tool contract hashes cover
   `name`/`inputSchema`/`annotations`/`outputSchema` and none changed.

Ran green: `test/http.test.ts`, `test/report-app.test.ts`,
`test/presentation/**`, `test/release/production-smoke-script.test.ts`,
`test/tools/cross-method-evidence-validation.test.ts`,
`test/standards/method-prerequisite-satisfiability.test.ts`,
`test/interpretation/runtime-report-validation.test.ts`,
`test/policies/instruction-accuracy.test.ts`,
`test/plugin/package-check.test.ts` — 10 files, 318 tests.
`npm run check:report-browser-contract` and `npm run check:plugin` both
pass, so the widget bundle is not stale and the package gate still holds.

## I2 — CLOSED (written accepted-risk decision recorded)

`docs/production-controls.md` gained the section *"Accepted risk: the
birth-data confirmation token is advisory, not a cryptographic consent
proof"*, and it contains exactly what this finding required, accurately:

- It states the mechanism truthfully (plain base64url JSON, no MAC, no
  signature, no server-side secret; `decodeConfirmationToken` /
  `validateConfirmationToken` check only decodability, the 10-minute
  `CONFIRMATION_TTL_MINUTES`, and field equality with the payload
  recomputed from the current call).
- It states the forgeability concretely, including the exact
  `base64url(JSON.stringify({payload, issuedAt: Date.now()}))` bypass and
  which two tools it bypasses.
- **It states the required conclusion in terms:** "The token is therefore
  an advisory integrity-and-TTL check on the confirmed details, NOT a
  cryptographic proof of user consent," and says what it *does* provide.
- It gives the three grounds for acceptance (no privilege boundary
  crossed; no additional data exposure; no secret exists to sign with —
  correctly citing that `src/index.ts` declares `async fetch(request)`
  with no `env` parameter), and names what is actually being given up (the
  informed-consent workflow stays cooperatively enforced by the Skills and
  `SERVER_INSTRUCTIONS`).
- **It gives the HMAC upgrade path** with the operational details that
  matter: `wrangler secret put CONFIRMATION_TOKEN_KEY`, sign
  `{payload, issuedAt}`, verify with a **constant-time comparison**, reject
  any token with no valid MAC — plus the correct observation that this
  makes the Worker read `env`, so the handler signature and the
  `wrangler.jsonc` binding surface change with it and the CORS
  no-credentials rule must be revisited at the same time.

Dated and scoped to this channel and version. Nothing overstates the
control. I2 is closed as accepted-non-blocking, on the record rather than
silently.

## Item 9 (external network calls) — re-verified, no regression

This was the highest-priority item of the initial audit, so it was
re-verified from scratch rather than spot-checked, on the post-fix state:

- `git diff --stat 34a6e09..f174135 -- scripts/smoke-production-mcp.ts test/release/production-smoke-script.test.ts package.json .github/`
  is **empty**: the smoke script, its test, every npm script, and both CI
  workflows are byte-identical to what was audited. No fix round touched
  them.
- Current chains re-read directly: `check:conformance` and
  `check:full-release` contain no `smoke:production`;
  `check:full-release` includes only `test:production-smoke-script`
  (the in-process test file). `.github/` references `smoke:production`
  exactly once, in the comment stating CI never runs it.
- Whole-test-tree sweep for real network use
  (`fetch(`, `globalThis.fetch`, `global.fetch`, `undici`, `node-fetch`,
  `got(`, `axios`): the **only** real `globalThis.fetch` touch anywhere is
  `test/release/production-smoke-script.test.ts:184-193`, which replaces
  it with a **throwing stub to prove it is never reached**. Every other
  `fetch(` occurrence is a string literal inside an assertion that the
  widget must *not* contain `fetch(`.
- Every `inner.lens.io.vn` occurrence in `test/` and `e2e/` is a string
  assertion — manifest URL equality, a sitemap `<loc>` string, a
  `new URL(...).hostname` parse, `DEFAULT_PRODUCTION_ENDPOINT` equality, a
  redaction test, and a release-record fixture field. None is a fetch
  target.
- Worker import graph re-walked on the new state: still **108 modules**,
  and the only match for `fetch(`, `node:fs`, `process.env`,
  `new WebSocket`, `XMLHttpRequest`, `caches.` or `waitUntil` in the whole
  graph is the Worker's own inbound handler at `src/index.ts:31`.

Disposition: **no regression; item 9 remains clean.**

## Fix-round diff reviewed for new Critical/Important — none found

Every security-critical file named in the sections above is **byte-identical**
at `f174135`: `src/index.ts`, `src/time/confirmation-token.ts`,
`src/presentation/report-renderer.ts`, `report-app.ts`, `report-i18n.ts`,
`generated/report-browser-contract.ts`, `scripts/check-plugin-package.ts`,
`src/tools/validate-interpretation-report.ts`, `bazi-temporal.ts`,
`ziwei-temporal-profile.ts`, `profile.ts`, `liuyao.ts`,
`confirm-birth-details.ts`, `chart-widget.ts`,
`src/presentation/ziwei-svg.ts`, `src/interpretation/runtime/target-period.ts`,
`contracts.ts`, `facts-only-fallback.ts`, `wrangler.jsonc`,
`package.json`, `package-lock.json`, `web/public/_headers` (verified by an
empty `git diff --stat` over that exact file set). So CORS, logging,
persistence, path traversal, secret exclusion, HTML escaping, the widget
bundle and the DoS bounds are all unchanged from the audited state.

The changed code was read for new surface:

- `src/tools/cross-method-overlap.ts` — new `assertReportIsValidatedShape`
  pre-validates each source against the shared report-v2 boundary and
  against claim ownership in the generated runtime manifest before
  anything reaches the builder. Security-relevant and strictly tighter.
  Reviewed for new surface: the loop is linear in total references (the
  method `Map` is built once per source, outside the loop, and sources are
  capped at 3); error messages interpolate **only the source ordinal**, so
  the rejection path echoes no caller-supplied value — the code does what
  its docstring claims.
- **This also effectively closes the cross-method half of M5.** With
  `isRuntimeReportV2` now running before `assertSourceGate`,
  `report.system` at
  `src/interpretation/runtime/cross-method-report.ts:147` can only hold an
  enum value, so the unbounded raw-string echo M5 reported there is no
  longer reachable through the MCP tool. The
  `src/time/solar-time-normalizer.ts:58` timezone echo remains, still
  Minor, still not a leak.
- `src/interpretation/runtime/validate-runtime-report.ts` — `requiresCountercheck`
  now reads a declared boolean instead of regex-matching an obligation
  name, and the limitations escape hatch is content-anchored. Checked the
  new `BOUNDED_COUNTERCHECK_LIMITATION` regex for ReDoS: alternation of
  literals with a single optional `[\s-]?`, no nested quantifiers, linear —
  no backtracking amplification, even against the unbounded limitation
  strings noted in M3. Both changes are strictly tighter.
- `src/interpretation/runtime/evidence-index.ts` — `ENVELOPE_TEMPORAL_LAYER`
  is a static table keyed by the validated `InsightSystem` enum, same
  shape as the existing `OWNERS` table. No injection or
  prototype-pollution surface.
- `src/policies/conversation-policy.ts` — derivation helpers over the
  generated manifest only; no request input reaches them, and the file
  contains no markup and no HTML sink.
  `interpretationPolicy(system, subjectName)` still places the trimmed
  (`max(120)`-bounded) name in `structuredContent`, unchanged, with no new
  sink.
- `src/standards/method-activation.ts`, `src/standards/types.ts`,
  `scripts/generate-runtime-validation-manifest.ts`, the method-card and
  activation schemas — the round-2 prerequisite-satisfiability and
  dispute-waiver work. **Confirmed no new security impact** (the specific
  question asked of this reviewer): it is build/check-time standards
  governance, not in the Worker's import graph (re-verified: no `node:fs`
  in the 108-module graph), builds no filesystem path from external input,
  and adds no parsing of untrusted data.
- New test files (`test/standards/method-prerequisite-satisfiability.test.ts`,
  `test/tools/cross-method-evidence-validation.test.ts`,
  `test/interpretation/runtime-report-validation.test.ts`,
  `test/policies/instruction-accuracy.test.ts`) contain no `fetch(`, no
  filesystem write, no `child_process`, and no `process.env` — so no new
  path-traversal, injection, or egress surface enters the suite.
- `test/http.test.ts` — the four assertions that *required* the stale
  phrases were inverted with in-place annotations rather than deleted, and
  the CORS/`persistence: "none"`/404/OPTIONS assertions are untouched.

## Dependency advisories — re-checked, unchanged

`npm audit --omit=dev` re-run at `f174135`: **1 moderate, 0 high, 0
critical** — the same `qs` advisories (GHSA-4mjr-xmp4-gh2g,
GHSA-x5fp-wj9c-mxmx). `package.json` and `package-lock.json` are
byte-identical to the audited state and the production dependency set is
unchanged, so the earlier reachability analysis still holds verbatim: the
Worker's SDK entry graph imports only `ajv`, `ajv-formats`,
`content-type`, `zod` and `zod-to-json-schema`, and never `express`,
`body-parser` or `qs`. Stays **M10**, parked; `npm audit fix` remains
available and safe.

## Minor findings — status after the fix rounds

All twelve remain **parked as non-blocking**, as originally dispositioned.
M5 is partially closed as a side effect of the cross-method hardening
(above). M1, M2, M3, M4, M6, M7, M8, M9, M11 and M12 are unchanged; M10 is
re-confirmed unchanged. None was reopened or worsened by the fix rounds,
and none blocks this release.

## Final verdict

**APPROVED at `f174135441fb4cd9d38deba5994ace5deab7525e` — 0 Critical, 0
Important open, 12 Minor parked.**

Both Important findings are closed on independently re-verified evidence:
**I1** is fixed at the root (the instruction surface is now derived from
the generated runtime manifest, the live `tools/list` output carries no
stale availability claim, the stated counts match
`standards/activation/method-activation.yaml` exactly, and
`test/policies/instruction-accuracy.test.ts` is a live, non-vacuous
anti-drift gate that also pins the standing prohibitions); **I2** is
closed by a dated, accurate, correctly-scoped accepted-risk decision in
`docs/production-controls.md` that states the token is advisory rather
than a cryptographic consent proof and records the HMAC upgrade path.

The properties this review exists to protect are all intact and unchanged
by the fix rounds: the Worker is stateless with no storage binding, no
filesystem, no outbound network and no logging; rendered HTML is escaped
at a single audited chokepoint whose browser copy is generated from that
same source and staleness-gated; rejected candidate prose is structurally
unreachable from rendered markup; package path confinement and secret
exclusion hold; user-controllable inputs are bounded with no reachable
unbounded loop or recursion; and nothing in `check:conformance`,
`check:full-release`, the test suite, or CI reaches a real production
endpoint.

Recommended (not blocking) as ordinary follow-up whenever convenient:
`npm audit fix` for M10, the two one-line hardenings in M7 (`nosniff`,
`Referrer-Policy`) and M1 (a hash-based CSP `meta` on the widget), and the
documentation refresh in M8.

This approval is the independent reviewer's own decision, recorded by the
reviewer and not by the implementer. It certifies
`f174135441fb4cd9d38deba5994ace5deab7525e` only; a later code-bearing
commit is not certified by this record and would require re-review.

## Operational note for the controller (not a security finding)

Flagging a release-gate **mechanism** defect noticed while re-running the
gate after recording this approval. It is not a vulnerability and not in
this review's scope; it is raised because it blocks
`npm run check:full-release` from ever going green, and the gate mechanism
is the Task 6 implementer's to fix, not the reviewer's.

`test/release/review-gate.test.ts:79-86` — *"documents why the gate is
currently red: both records are still drafts sharing the placeholder
commitSha"* — hard-asserts, for **every** record, that
`decision === "draft"`, `commitSha === DRAFT_COMMIT_SHA_PLACEHOLDER`,
`reviewer === null` and `date === null`. That test pins the *pre-approval
scaffold state*, so it is mutually exclusive with the Step 1 gate at
`:66-70` (which requires `every(decision === "approved")` on one shared
real SHA). It fails the moment either reviewer approves, and it still
fails once both do — the two tests can never be green together.

Observed after this approval was recorded (methodology still `draft`):
`review-gate.test.ts` reports 2 failed / 16 passed — the Step 1 gate
(correctly still red, pending the methodology approval at this same SHA)
and this scaffold-state test.

Suggested resolution, for the controller/implementer: replace that
scaffold-state test with one that asserts the *invariant* rather than the
transitional state — e.g. every record is either a full draft
(`decision: "draft"` with the placeholder SHA, null reviewer and null
date) **or** a full approval (`decision: "approved"` with a
`/^[0-9a-f]{40}$/` SHA, a non-empty reviewer and an ISO-8601 date), and
never a half-filled mixture. That keeps the real protection the test was
written for — no approval without a pinned real SHA and a named reviewer,
no real SHA smuggled onto a draft — while letting the gate reach green
once both reviews are genuinely approved at the same commit.

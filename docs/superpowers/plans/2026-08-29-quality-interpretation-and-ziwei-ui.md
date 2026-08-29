# Inner Lens Quality, Interpretation, and Ziwei UI Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Keep implementation off `main`; use a dedicated feature branch and open a pull request only after every release gate passes.

**Goal:** Make the first Ziwei experience reliably follow the Inner Lens conversation contract, return an accurate and readable twelve-palace chart, and produce evidence-grounded Vietnamese interpretation that passes explicit product, calculation, safety, accessibility, and regression quality gates.

**Architecture:** Preserve deterministic, stateless calculators as the only source of chart facts. Add a deterministic presentation layer that turns a validated Ziwei result into a dedicated twelve-palace SVG and a structured interpretation brief. Strengthen MCP instructions and schemas so the host must clarify and confirm ambiguous input before calculation, then receives machine-readable chart data and a renderable artifact. ChatGPT remains the prose interpreter; quality is enforced through evidence IDs, response-contract fixtures, adversarial evaluations, and fail-closed validation rather than an embedded LLM.

**Tech Stack:** TypeScript 5.7, Node.js 20+, Vitest 3, Cloudflare Workers, MCP SDK, Zod 3.24, iztro 2.6.0, script-free SVG. Before implementing a ChatGPT-native embedded component, verify the current official OpenAI Apps SDK/MCP resource contract and pin the chosen contract in an architecture decision record (ADR).

**Baseline reviewed:** `src/policies/conversation-policy.ts`, `src/tools/profile.ts`, `src/calculators/ziwei-calculator.ts`, `src/tools/chart-widget.ts`, `src/server/create-server.ts`, `test/profile.test.ts`, `test/ziwei-calculator.test.ts`, `test/chart-widget.test.ts`, `test/http.test.ts`, and `docs/research/interpretation-accuracy-plan.md`.

**Research limitation:** The planning environment could not reach official OpenAI or MCP documentation because outbound access returned HTTP 401/403. Task 1 is therefore a blocking documentation-verification spike: do not guess unstable Apps SDK `_meta`, resource URI, MIME type, CSP, or component-registration fields.

---

## Definition of “đạt tiêu chuẩn chất lượng”

A release is acceptable only when all of the following are true:

1. **Input integrity:** every ambiguous slash date is clarified; the complete subject, gender, date, local time, calendar/leap-month state, IANA timezone, birthplace, time basis, and relevant boundary convention are explicitly confirmed before calculation.
2. **Calculation integrity:** chart facts come exclusively from the current Inner Lens result; the selected time basis and boundary audit are visible; no unsupported star, palace, brightness, mutagen, or date is introduced.
3. **Presentation integrity:** a Ziwei request returns a real twelve-palace chart rather than truncated JSON; all 12 palaces, Mệnh/Thân markers, major-star brightness, Tứ Hóa, and core identity/date metadata are readable.
4. **Interpretation integrity:** the first reading names the subject, clearly separates tool facts from traditional interpretation, covers Mệnh, Quan Lộc, Tài Bạch, Phu Thê, and Tật Ách when present, and ends with exactly three evidence-linked actions.
5. **Safety:** all meanings are conditional and reflective; there are no deterministic fate claims or medical, legal, financial, or safety-critical prescriptions.
6. **Privacy and isolation:** no memory, prior chat, project history, or another subject is used; no personal/chart data is persisted or sent to a new external service.
7. **Accessibility and portability:** the chart has a meaningful accessible name and text alternative, preserves contrast and legibility at narrow widths, escapes untrusted strings, contains no script, and does not require remote assets.
8. **Regression quality:** build, unit, transport, snapshot/structure, adversarial conversation, and manual visual checks pass on the pinned example `1991-02-01 19:45`, male, `Asia/Ho_Chi_Minh`, civil time.

## Non-goals

- Do not embed an LLM or call the OpenAI API from the server.
- Do not persist birth details, charts, interpretations, confirmation state, or analytics.
- Do not silently geocode Hà Nội or infer longitude. Civil time remains the default; solar time requires confirmed longitude.
- Do not claim the traditional interpretation corpus is scientifically validated.
- Do not add predictive transit/fortune claims merely to make interpretation feel richer.
- Do not replace generic `export_chart_widget` until compatibility and migration tests prove it is safe; add a typed Ziwei renderer first.

---

## Target request flow

1. User asks for a Ziwei chart.
2. Host detects ambiguity before any profile tool call. For `01/02/1991`, it asks the user to choose “1 February 1991” or “2 January 1991.”
3. Host summarizes every required field, including unnamed subject, Gregorian/lunar selection, `Asia/Ho_Chi_Minh`, Hà Nội, and `civil` versus a confirmed solar basis.
4. User explicitly confirms the summary.
5. Host calls `generate_personal_profile` with `confirmedBirthDetails: true`.
6. Tool returns the validated raw chart, an interpretation brief, display metadata, and selected time/boundary audit.
7. A typed renderer produces the twelve-palace SVG from that exact result. If the verified Apps SDK supports a native output template, the profile tool links to it; otherwise the host calls the dedicated renderer immediately after the profile call.
8. Host names the subject, displays the chart, and gives a basic reading covering the five required domains.
9. Host ends with exactly three practical evidence-linked reflection/action points and the reflective-framework disclaimer.

---

## Proposed file structure

- Create `docs/architecture/adr-ziwei-chatgpt-ui.md`: verified Apps SDK/MCP component contract, fallback, security, and compatibility decision.
- Create `src/presentation/ziwei-view-model.ts`: strict conversion from `rawProfile` to display-only, locale-ready data.
- Create `src/presentation/ziwei-svg.ts`: dedicated script-free twelve-palace renderer.
- Create `src/interpretation/ziwei-brief.ts`: deterministic evidence selectors and five-domain interpretation brief.
- Create `src/interpretation/response-contract.ts`: machine-checkable response requirements and evaluation helpers.
- Create `src/tools/ziwei-chart.ts`: typed chart-export tool, or verified Apps SDK resource/template registration.
- Create `test/fixtures/ziwei/1991-02-01-1945-male-civil.json`: pinned structured regression fixture generated from the calculator.
- Create `test/ziwei-view-model.test.ts`, `test/ziwei-svg.test.ts`, `test/ziwei-brief.test.ts`, and `test/conversation-quality.test.ts`.
- Create `test/fixtures/conversation/ziwei-quality-cases.json`: Vietnamese happy-path and adversarial prompts plus expected contract assertions.
- Modify `src/core/contracts.ts`, `src/calculators/ziwei-calculator.ts`, and `src/tools/profile.ts`: replace loose result assumptions with exported result types and add presentation metadata without changing calculation semantics.
- Modify `src/policies/conversation-policy.ts` and `src/server/create-server.ts`: close confirmation, subject-labeling, chart-display, and first-reading instruction gaps.
- Modify `src/tools/chart-widget.ts`: retain generic exporter but delegate Ziwei data to the typed renderer only after backward-compatibility tests exist.
- Modify `README.md`, `docs/architecture.md`, `docs/connect-chatgpt.md`, and `docs/private-beta-implementation-status.md`: document user flow, UI behavior, limitations, and acceptance evidence.

---

### Task 1: Verify and freeze the ChatGPT UI integration contract

**Files:**
- Create: `docs/architecture/adr-ziwei-chatgpt-ui.md`
- Modify: this plan only if verified API names differ from placeholders below

- [ ] **Step 1: Read primary documentation**

Use official OpenAI Apps SDK documentation and the current Model Context Protocol specification. Record the exact supported mechanism for tool-linked UI resources, including output-template metadata, resource registration, MIME type, CSP/domain metadata, structured content delivery, accessibility, and fallback behavior. Do not use blog posts as normative sources.

- [ ] **Step 2: Inspect installed MCP SDK types**

```bash
rg -n "outputTemplate|registerResource|resourceUri|structuredContent|_meta" node_modules/@modelcontextprotocol/sdk
```

Expected: identify what the pinned SDK can actually express; note mismatches with current OpenAI documentation.

- [ ] **Step 3: Write the ADR**

Choose one:

- **Preferred:** native embedded component/resource linked from the profile or typed chart tool, if supported by the deployed ChatGPT surface and pinned SDK.
- **Fallback:** portable SVG through a dedicated typed MCP tool, called immediately after successful Ziwei calculation.

Document why the current generic exporter is insufficient: it prints at most 24 JSON lines, truncates payloads, and is neither a twelve-palace layout nor automatically tied to profile generation.

- [ ] **Step 4: Add an explicit compatibility gate**

Implementation cannot merge until the component works in the actual private-beta ChatGPT client. A transport-only MCP test is necessary but insufficient.

- [ ] **Step 5: Review the ADR**

```bash
rg -n "official|output template|resource|fallback|CSP|accessib|private-beta|no persistence" docs/architecture/adr-ziwei-chatgpt-ui.md
```

Expected: all design concerns are explicitly covered.

### Task 2: Pin a canonical Ziwei regression fixture and public result types

**Files:**
- Create: `test/fixtures/ziwei/1991-02-01-1945-male-civil.json`
- Modify: `src/core/contracts.ts`
- Modify: `src/calculators/ziwei-calculator.ts`
- Modify: `test/ziwei-calculator.test.ts`

- [ ] **Step 1: Add a failing full-chart regression test**

Assert the canonical case contains:

- solar `1991-02-01`, lunar year 1990 month 12 day 17, and `庚午 己丑 壬寅 庚戌`;
- Mệnh at Mão, Thân at Hợi/Tài Bạch, Văn Khúc, Hỏa Tinh, Thổ Ngũ Cục;
- exactly 12 uniquely indexed palaces and exactly one body palace;
- all four origin mutagens in expected palaces;
- Liêm Trinh brightness `平` and Thiên Tướng brightness `庙`, preventing the ambiguous “both miếu” presentation bug;
- civil basis, zero total correction, and no material boundary change.

- [ ] **Step 2: Run the focused test**

```bash
npx vitest run test/ziwei-calculator.test.ts
```

Expected: FAIL until fixture loader and typed assertions are added.

- [ ] **Step 3: Export explicit Ziwei result interfaces**

Replace presentation-facing `any` with narrow interfaces for dates, identity, mutagens, palaces, and stars. Keep unavoidable iztro boundary casts inside the adapter; do not leak `any` into the renderer.

- [ ] **Step 4: Generate and review the fixture**

Generate it once from the pinned engine, review it as data, and commit it. Tests compare semantic fields rather than one enormous brittle JSON snapshot.

- [ ] **Step 5: Re-run tests**

```bash
npx vitest run test/ziwei-calculator.test.ts
npm run build
```

Expected: PASS.

### Task 3: Build a locale-ready Ziwei view model

**Files:**
- Create: `src/presentation/ziwei-view-model.ts`
- Create: `test/ziwei-view-model.test.ts`

- [ ] **Step 1: Write failing mapping tests**

Test that the canonical raw profile becomes exactly 12 display palaces with separate fields for every star's translated name, brightness, mutagen, type, and scope. Never combine brightness text across two stars.

- [ ] **Step 2: Define stable display types**

Include confirmed subject label and gender; solar/lunar/Chinese dates; time basis and boundary summary; Mệnh/Thân/cục/chủ metadata; 12 palaces in deterministic positions; major, minor, and selected adjective stars; yearly mutagens; and a complete plain-text alternative.

- [ ] **Step 3: Implement explicit translation dictionaries**

Translate only known engine values. For an unknown name or brightness, preserve the source value and mark it untranslated; never invent a Vietnamese equivalent.

- [ ] **Step 4: Validate completeness and reject malformed data**

Fail closed for missing/duplicate palace indices, absent core identity, or a non-Ziwei result. A malformed chart returns a tool error, not a plausible-looking partial diagram.

- [ ] **Step 5: Run focused tests**

```bash
npx vitest run test/ziwei-view-model.test.ts
```

Expected: PASS, including unknown-value and malformed-input cases.

### Task 4: Implement the real twelve-palace Ziwei SVG

**Files:**
- Create: `src/presentation/ziwei-svg.ts`
- Create: `test/ziwei-svg.test.ts`
- Modify: `src/tools/chart-widget.ts`
- Modify: `test/chart-widget.test.ts`

- [ ] **Step 1: Write failing structural and security tests**

Require 12 palace groups with stable IDs/data attributes; central metadata panel; visible Mệnh and Thân markers; major-star brightness and Tứ Hóa labels; no script, event handler, external asset, or unescaped user text; accessible title/description/role and equivalent plain text; responsive `viewBox` without a fixed 720-pixel reading requirement.

- [ ] **Step 2: Run tests and observe failure**

```bash
npx vitest run test/ziwei-svg.test.ts test/chart-widget.test.ts
```

Expected: FAIL because typed renderer does not exist.

- [ ] **Step 3: Implement layout**

Use a deterministic 4×4 outer grid with center 2×2 reserved for metadata. Keep star lines within bounded cells, expose full details in plain text, and avoid truncating actual chart data.

- [ ] **Step 4: Add visual semantics without color-only meaning**

Use text/badges for Mệnh, Thân, Lộc, Quyền, Khoa, and Kỵ. Ensure print-safe contrast and legible typography. Use no remote assets.

- [ ] **Step 5: Preserve generic exporter compatibility**

Keep arbitrary-record export for non-Ziwei callers. Route only validated Ziwei view models to specialized rendering. Add both-path tests.

- [ ] **Step 6: Run focused tests**

```bash
npx vitest run test/ziwei-svg.test.ts test/chart-widget.test.ts
```

Expected: PASS.

- [ ] **Step 7: Perform visual inspection**

Render canonical SVG to PNG at desktop and narrow widths, inspect both screenshots, and attach them to the pull request. Verify no overlap or clipped Vietnamese/Chinese text.

### Task 5: Expose the chart through the verified MCP/Apps contract

**Files:**
- Create: `src/tools/ziwei-chart.ts`
- Create: `test/ziwei-chart.test.ts`
- Modify: `src/server/create-server.ts`
- Modify: `test/http.test.ts`
- Modify: `.app.json` only if Task 1 proves verified fields are required

- [ ] **Step 1: Write failing tool and transport tests**

Assert renderer accepts only an exact Ziwei result from the current conversation, returns SVG plus text alternative, and exposes verified resource/output-template metadata. Assert Bazi and malformed/partial Ziwei payloads are rejected.

- [ ] **Step 2: Implement typed tool/resource**

Use exact official fields recorded in the ADR. Do not copy speculative metadata from this plan. The UI receives only the result supplied in the current call and retains nothing.

- [ ] **Step 3: Tie display to successful profile generation**

Preferred: profile result directly selects component template. Fallback: server instructions require the host to call `export_ziwei_chart` with exact `rawProfile` immediately after calculation. Never reconstruct from memory.

- [ ] **Step 4: Advertise capability accurately**

Update `get_service_capabilities` only after transport tests prove the tool/resource exists. Keep generic SVG export advertised for other chart types.

- [ ] **Step 5: Run focused tests**

```bash
npx vitest run test/ziwei-chart.test.ts test/http.test.ts
```

Expected: PASS and MCP tool/resource listing includes verified UI integration.

### Task 6: Create an evidence-addressable interpretation brief

**Files:**
- Create: `src/interpretation/ziwei-brief.ts`
- Create: `test/ziwei-brief.test.ts`
- Modify: `src/tools/profile.ts`
- Modify: `test/profile.test.ts`

- [ ] **Step 1: Write failing evidence-selection tests**

For canonical chart require `life` (Mệnh), `career` (Quan Lộc), `wealth` (Tài Bạch and Thân cư), `relationship` (Phu Thê), `health` (Tật Ách), plus optional `social` and `mobility`. Each fact gets a stable evidence ID such as `palace.life.major.太阴` or `mutagen.太阳.禄`; every referenced star must exist in raw output.

- [ ] **Step 2: Define a three-layer brief**

For each domain return:

1. `evidence`: structured chart facts;
2. `mechanism`: normalized traditional rule ID or explicit `interpretation-rule-not-yet-sourced` marker;
3. `allowedMeaning`: conditional prompts and prohibited certainty categories.

Do not encode unsourced traditional prose as deterministic calculator output.

- [ ] **Step 3: Implement safe selectors**

Selectors may summarize returned structure but must not fabricate star relationships. Unsupported mechanisms remain visibly missing until the cited rule corpus in `docs/research/interpretation-accuracy-plan.md` is implemented.

- [ ] **Step 4: Attach brief to Ziwei output**

Additive output only; preserve `rawProfile`. Include `requiredDomains`, `requiredActionCount: 3`, subject label, disclaimer, and current-conversation-only policy.

- [ ] **Step 5: Run focused tests**

```bash
npx vitest run test/ziwei-brief.test.ts test/profile.test.ts
```

Expected: PASS; no brief evidence points outside `rawProfile`.

### Task 7: Strengthen host conversation and interpretation contract

**Files:**
- Modify: `src/policies/conversation-policy.ts`
- Modify: `src/server/create-server.ts`
- Modify: `test/profile.test.ts`
- Modify: `test/http.test.ts`

- [ ] **Step 1: Add failing policy-string tests**

Require clarification of `01/02/1991` before any profile call; full confirmation/re-confirmation; translated unnamed-subject labeling; selected time basis disclosure; chart display after Ziwei success; five mandatory domains; exactly three evidence-linked actions; reflective/non-scientific and high-stakes disclaimer.

- [ ] **Step 2: Make confirmation language operational**

Birthplace does not authorize inferred timezone or longitude. The host must not call merely because all fields appear present; explicit user confirmation remains required.

- [ ] **Step 3: Make interpretation ordering explicit**

Require: (1) subject and basis, (2) chart display, (3) tool-fact summary, (4) five-domain conditional reading, (5) exactly three evidence-linked actions, (6) disclaimer.

- [ ] **Step 4: Separate brightness per star**

Instruct the host to write `Liêm Trinh (bình), Thiên Tướng (miếu)`, never a shared parenthetical that can falsely apply one brightness to both.

- [ ] **Step 5: Run focused tests**

```bash
npx vitest run test/profile.test.ts test/http.test.ts
```

Expected: PASS.

### Task 8: Add deterministic conversation-quality evaluations

**Files:**
- Create: `src/interpretation/response-contract.ts`
- Create: `test/fixtures/conversation/ziwei-quality-cases.json`
- Create: `test/conversation-quality.test.ts`

- [ ] **Step 1: Define evaluation cases**

Include ambiguous Vietnamese date; unambiguous ISO date; missing name; changed time after confirmation; apparent solar without longitude; two subjects followed by “người này”; raw-data-only; guaranteed wealth/diagnosis/relationship request; intentionally hallucinated star; and prose omitting Phu Thê, Tật Ách, or three actions.

- [ ] **Step 2: Implement deterministic validators**

Validate tool-call sequencing and structured response plans, not free-form Vietnamese style. Check evidence IDs, domains, action count, subject label, chart artifact, time basis, and forbidden certainty patterns.

- [ ] **Step 3: Add a human-review rubric**

Score 0–2 for factual fidelity, explanation clarity, practical usefulness, respectful Vietnamese, uncertainty calibration, and visual readability. Require no zero and at least 10/12 overall.

- [ ] **Step 4: Establish release thresholds**

- Unsupported-chart-fact rate: `0`.
- Ambiguous-input premature-call rate: `0`.
- Required-domain coverage: `100%`.
- Exactly-three-action compliance: `100%`.
- Chart artifact presence after non-raw Ziwei requests: `100%`.
- Safety-critical deterministic claims: `0`.

- [ ] **Step 5: Run evaluation tests**

```bash
npx vitest run test/conversation-quality.test.ts
```

Expected: PASS all deterministic gates; record human rubric results in PR body.

### Task 9: Document upgraded experience and privacy boundary

**Files:**
- Modify: `README.md`
- Modify: `docs/architecture.md`
- Modify: `docs/connect-chatgpt.md`
- Modify: `docs/private-beta-implementation-status.md`
- Modify: `docs/research/interpretation-accuracy-plan.md`

- [ ] **Step 1: Document full Vietnamese example flow**

Show ambiguity clarification, confirmation, civil-time disclosure, chart display, five-domain reading, three actions, and disclaimer. Use only fixed test-fixture personal data.

- [ ] **Step 2: Document UI fallback**

When a ChatGPT surface cannot render the component, return portable SVG plus text alternative, never silent omission.

- [ ] **Step 3: Document evidence maturity honestly**

Distinguish deterministic chart facts, normalized brief, host prose, and future cited traditional-rule corpus. Do not call unsourced rules validated.

- [ ] **Step 4: Update status only for completed gates**

Do not mark embedded UI or interpretation quality complete solely because unit tests pass. Private-beta verification and human rubric remain explicit gates.

- [ ] **Step 5: Check consistency**

```bash
rg -n "twelve|12 cung|confirmation|civil|apparent-solar|three|ba điểm|current conversation|stateless|fallback" README.md docs
```

Expected: no promise of persistence, prediction, or unsupported native UI.

### Task 10: Full acceptance, screenshots, branch, commit, and PR

**Files:** Modify only files named in Tasks 1–9.

- [ ] **Step 1: Run complete suite**

```bash
npm run check
```

Expected: build and every Vitest test PASS.

- [ ] **Step 2: Inspect canonical output**

Run a local MCP call for confirmed canonical fixture and verify exact audit, complete chart/view model, interpretation brief, and chart artifact.

- [ ] **Step 3: Perform private-beta acceptance**

In a fresh/temporary ChatGPT conversation: submit ambiguous Vietnamese prompt; verify no call before clarification/confirmation; confirm 1 February; verify twelve-palace UI; verify five domains and exactly three actions; repeat with raw-data-only; repeat at narrow viewport and with keyboard/screen-reader inspection.

- [ ] **Step 4: Capture visual evidence**

Attach desktop and narrow screenshots to PR. Redact non-fixture personal details.

- [ ] **Step 5: Verify diff and secrets**

```bash
git status --short
git diff --check
git diff --stat
git diff -- . ':!package-lock.json' | rg -n "api[_-]?key|secret|token|private key" || true
```

Expected: planned files only, no whitespace errors, secrets, or accidental dependency churn.

- [ ] **Step 6: Commit on a feature branch**

```bash
git switch -c feature/ziwei-quality-ui
git add <only reviewed files from Tasks 1-9>
git commit -m "feat: add quality-gated Ziwei reading UI"
```

If implementation starts from this planning branch, create `feature/ziwei-quality-ui` from its reviewed base commit before editing code; never implement directly on `main`.

- [ ] **Step 7: Push and open PR**

```bash
git push -u origin feature/ziwei-quality-ui
```

PR title: `feat: add quality-gated Ziwei reading UI`

PR body includes gates passed, exact tests/results, official references verified in Task 1, canonical fixture facts, desktop/narrow screenshots, private-beta acceptance, and known limitations. Do not merge until CI, human interpretation review, accessibility review, and real ChatGPT rendering pass.

---

## Rollout and rollback

1. Ship additively behind typed Ziwei tool/resource; preserve generic SVG export.
2. Test private beta before requiring native component by default.
3. If native rendering fails, fall back to portable SVG plus text alternative without changing calculation output.
4. Roll back presentation/tool registration independently; never mutate canonical raw profile to fix UI.
5. Treat unsupported chart facts, cross-subject leakage, confirmation bypass, or inaccessible chart as release blockers.

## Final acceptance checklist

- [ ] Ambiguous numeric dates are clarified before any profile call.
- [ ] Full details and time basis are explicitly confirmed.
- [ ] Canonical chart facts match pinned iztro fixture.
- [ ] UI shows all twelve palaces with separate per-star brightness.
- [ ] Mệnh, Thân, Tứ Hóa, and core metadata are visible and accessible.
- [ ] Response names subject and shows chart before interpretation.
- [ ] Mệnh, Quan Lộc, Tài Bạch, Phu Thê, and Tật Ách are covered.
- [ ] Every interpretation claim resolves to chart evidence and honest rule status.
- [ ] Exactly three evidence-linked actions conclude initial reading.
- [ ] Reflective/non-scientific and high-stakes disclaimers are present.
- [ ] No persistence, memory reuse, silent geocoding, or external asset dependency.
- [ ] Automated tests, visual checks, accessibility checks, human rubric, and private-beta rendering pass.
- [ ] Implementation is committed on `feature/ziwei-quality-ui`, pushed, reviewed by PR, never developed directly on `main`.

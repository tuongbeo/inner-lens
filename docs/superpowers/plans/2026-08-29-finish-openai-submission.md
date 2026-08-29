# Finish OpenAI App Directory Submission Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close every remaining item that blocks submitting Inner Lens to the ChatGPT app directory — from the last repo-level check through the actual submission — so nothing is left except OpenAI's own review.

**Architecture:** No new subsystem is introduced. This plan sequences the existing, already-documented remaining work in `docs/app-directory-submission.md` (Release gate), `docs/private-beta-implementation-status.md` (Outstanding launch checklist), `docs/test-plan-three-systems.md` (Manual deployment acceptance — Bazi, Ziwei, *and* Liuyao), `docs/production-controls.md`, and `docs/deploy-cloudflare.md` into an executable order, adding the one missing piece of tooling (a script to export the submission icon at a confirmed size) and the exact verification command for each step. Two tasks are ordinary code changes with tests (Task 1, Task 2); the remaining seven are operational runbook tasks that require a human with Cloudflare and ChatGPT Developer-mode account access, each ending in a command this session (or the next engineer) can run to verify the manual step actually worked.

**Tech Stack:** TypeScript (Cloudflare Workers, `@modelcontextprotocol/sdk`, Vitest), Node.js scripting (`@resvg/resvg-js` for the icon export), Cloudflare Workers Builds/dashboard, ChatGPT Developer mode.

**Spec:** No single design doc exists for this work; it implements the remaining checklist items already written down across:
- `docs/app-directory-submission.md` (Release gate, asset inventory, reviewer instructions, submission answers)
- `docs/private-beta-implementation-status.md` (Outstanding launch checklist: Ziwei quality gates + Environment work)
- `docs/test-plan-three-systems.md` ("Manual deployment acceptance": one new chat per system, cross-chat isolation for all three systems, not just Ziwei)
- `docs/production-controls.md` (CORS, rate limiting, monitoring, rollback)
- `docs/deploy-cloudflare.md` (build/deploy configuration)
- `docs/connect-chatgpt.md` (connection + Ziwei experience verification script)

**Why Ziwei gets its own quality-gate task and Bazi/Liuyao don't:** `docs/architecture.md` documents a dedicated "quality-gated Ziwei UI" subsystem (view model, evidence brief, SVG, human rubric) that Bazi and Liuyao don't have — that asymmetry is real and intentional. But all three systems still share the same *baseline* manual deployment acceptance bar from `docs/test-plan-three-systems.md`: a live new-chat run and a cross-chat isolation check. Task 6 now covers that baseline for all three systems; Task 7 covers only Ziwei's additional rubric/accessibility/native-embedding gates, which have no Bazi/Liuyao equivalent because no such subsystem exists for them.

## Global Constraints

- Production URL is `https://inner.lens.io.vn`; the MCP endpoint is `https://inner.lens.io.vn/mcp`; do not register or ship a `localhost` URL in any committed file (`docs/connect-chatgpt.md`).
- No database, account system, or user-specific state may be added — the server stays stateless (`docs/architecture.md`, `docs/app-directory-submission.md`).
- `Access-Control-Allow-Origin: *` stays wildcard on `/mcp` and `/health`; `Access-Control-Allow-Credentials` must never be set to `true` (`docs/production-controls.md`).
- Never log request bodies (birth data, questions) in any observability sink (`docs/production-controls.md`).
- Do not include the OpenAI or ChatGPT logo in Inner Lens artwork or imply endorsement; do not submit screenshots containing real user data (`docs/app-directory-submission.md`).
- `npm run check` (`tsc -p tsconfig.json && vitest run`) must stay green after every code task; current baseline is 19 test files / 112 tests passing.

---

### Task 1: Verify the current repo baseline is green

**Files:** none (verification only).

**Interfaces:** none.

- [ ] **Step 1: Install dependencies and run the full check**

Run: `npm ci && npm run check`
Expected: `tsc` reports no errors, then Vitest reports `Test Files  19 passed (19)` and `Tests  112 passed (112)` — this run already includes `test/e2e-three-systems.test.ts` (Bazi, Ziwei, and Liuyao end-to-end assertions), which is the same file `npm run test:e2e` runs on its own. If the counts differ, stop and investigate before continuing — every later task assumes this baseline is green.

- [ ] **Step 2: Run the whitespace/diff-hygiene gate**

`docs/test-plan-three-systems.md` names `git diff --check` as a required pre-merge gate alongside `npm run check` and `npm run test:e2e`.

Run: `git diff --check`
Expected: no output (no trailing-whitespace or conflict-marker errors). If this reports issues, fix them before continuing.

- [ ] **Step 3: Record the baseline commit**

Run: `git rev-parse HEAD`
Expected: a commit hash. Paste this hash into `docs/private-beta-implementation-status.md`'s existing "Feature implementation baseline" note only if it has drifted from `575a90c`; otherwise leave that line untouched, since it already documents the Tasks 1-6 snapshot separately from this submission work.

- [ ] **Step 4: Commit (only if Step 3 changed a file)**

```bash
git add docs/private-beta-implementation-status.md
git commit -m "docs: refresh implementation baseline reference"
```

If Step 3 required no edit, skip this step — there is nothing to commit for a pure verification task.

---

### Task 2: Add a submission-icon export script

**Files:**
- Create: `scripts/export-app-icon.mjs`
- Modify: `package.json` (add `@resvg/resvg-js` devDependency and an `export:icon` script)
- Test: manual run + inspection (see Step 3below); this is a one-off asset-generation script, not application logic, so it is intentionally not added to the Vitest suite.

**Interfaces:**
- Consumes: `assets/app-directory/inner-lens-mark.svg` (existing, 1024x1024 viewBox, contains the CJK character 內 in a serif font stack).
- Produces: a PNG file at a caller-supplied size; no other task depends on this script's output at build time — it is a manual pre-submission step.

Before writing code, re-check the live [OpenAI app submission guidelines](https://developers.openai.com/apps-sdk/app-submission-guidelines) for the exact required icon pixel dimensions and file-size ceiling — `docs/app-directory-submission.md` explicitly warns these can change, and the script must never bake in a guessed size.

- [ ] **Step 1: Add the dependency**

```bash
npm install --save-dev @resvg/resvg-js@2.6.2
```

- [ ] **Step 2: Write the export script**

Create `scripts/export-app-icon.mjs`:

```js
import { readFileSync, writeFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";

const [, , sizeArg, outArg] = process.argv;

if (!sizeArg) {
  console.error("Usage: node scripts/export-app-icon.mjs <size-in-px> [output-path]");
  console.error("Confirm <size-in-px> against the live OpenAI app-directory submission form before running.");
  process.exit(1);
}

const size = Number(sizeArg);
if (!Number.isInteger(size) || size <= 0) {
  console.error(`Invalid size: ${sizeArg}. Pass a positive integer number of pixels.`);
  process.exit(1);
}

const svg = readFileSync("assets/app-directory/inner-lens-mark.svg", "utf8");
const resvg = new Resvg(svg, {
  fitTo: { mode: "width", value: size },
  font: { loadSystemFonts: true },
});
const rendered = resvg.render();
const png = rendered.asPng();

const outPath = outArg ?? `assets/app-directory/inner-lens-mark-${size}.png`;
writeFileSync(outPath, png);
console.log(`Wrote ${outPath} (${rendered.width}x${rendered.height}, ${png.length} bytes)`);
```

- [ ] **Step 3: Run it and inspect the result**

Run: `node scripts/export-app-icon.mjs 512 /tmp/inner-lens-mark-512.png && file /tmp/inner-lens-mark-512.png`
Expected: `PNG image data, 512 x 512, 8-bit/color RGBA, non-interlaced`. Then open the PNG and visually confirm the 內 character is fully rendered (not a blank box or missing glyph) — this sandbox's fallback CJK font (WenQuanYi Zen Hei) has been confirmed to render it, but always eyeball the actual output before attaching it to a submission. Delete the `/tmp` test file afterward; it is not a deliverable.

- [ ] **Step 4: Add the npm script**

In `package.json`, add under `"scripts"`:

```json
"export:icon": "node scripts/export-app-icon.mjs"
```

- [ ] **Step 5: Run the real export at the confirmed submission size**

Once the live form's required dimension is confirmed (Step 0 above), run:

Run: `npm run export:icon -- <confirmed-size> assets/app-directory/inner-lens-mark-<confirmed-size>.png`

Do not commit this generated PNG speculatively — generate it right before attaching it to the submission form (Task 9), since the confirmed size only needs to exist as a file at upload time, not as permanent repo content. If the team prefers to keep a copy under version control for the record, commit it under `assets/app-directory/` with the size in the filename.

**Known limitation, adjudicated during the final whole-branch review (see the SDD ledger):** the script's built-in non-blank-glyph safety check (added during the review's fix wave) verifies the CJK glyph 內 actually rendered by checking that gold-colored pixels exceed 6.5% of the image — but that fraction only holds reliably at realistic app-icon sizes. Measured in this sandbox: 512px→8.19%, 256px→7.59%, 180px→7.56%, 128px→6.73% (all safely above the threshold, glyph rendering correctly), but 96px→6.16%, 64px→4.86%, 48px→4.08%, 32px→0.20% (below threshold *even with a correctly rendering font*, since the glyph's proportional footprint shrinks faster than the ring's at small render sizes). **If the confirmed submission size is below ~150px, the script may refuse to write the file even when the render is actually correct — do not treat that refusal as proof the glyph is missing at small sizes; open the PNG and check visually instead.** This was deliberately left as a documented limitation rather than a further code change, since standard app/connector-directory icon submissions are almost always ≥256px.

- [ ] **Step 6: Commit the script and package.json changes**

```bash
git add scripts/export-app-icon.mjs package.json package-lock.json
git commit -m "feat: add app-directory icon export script"
```

---

### Task 3: Deploy to Cloudflare and verify public endpoints

**Files:** none (operational).

**Interfaces:** none — this task connects the already-committed `wrangler.jsonc` and `src/index.ts` to Cloudflare.

- [ ] **Step 1: Connect the repository in Cloudflare Workers Builds**

In the Cloudflare dashboard, open the `inner-lens` Worker → **Settings → Build** and set exactly what `docs/deploy-cloudflare.md` specifies: Production branch `main`, Root directory `/`, Build command `npm run check`, Deploy command `npm run deploy`, Non-production branch deploy command `npm run preview`.

- [ ] **Step 2: Trigger the first production build**

Push (or merge) this branch's commits to `main`, then watch **Workers & Pages → inner-lens → Builds** until it succeeds.

- [ ] **Step 3: Verify the workers.dev URL**

Run: `curl -s https://inner-lens.<your-workers-subdomain>.workers.dev/health`
Expected: `{"status":"ok","service":"inner-lens","persistence":"none"}`

- [ ] **Step 4: Add and verify the custom domain**

In the dashboard, add `inner.lens.io.vn` as a Custom Domain under **Settings → Domains & Routes**.

Run: `curl -s https://inner.lens.io.vn/health`
Expected: same JSON as Step 3.

- [ ] **Step 5: Verify the remaining public routes and the MCP endpoint**

Run each of:
```bash
curl -s -o /dev/null -w "%{http_code}\n" https://inner.lens.io.vn/
curl -s -o /dev/null -w "%{http_code}\n" https://inner.lens.io.vn/privacy
curl -s -o /dev/null -w "%{http_code}\n" https://inner.lens.io.vn/terms
curl -s -o /dev/null -w "%{http_code}\n" https://inner.lens.io.vn/support
curl -s -o /dev/null -w "%{http_code}\n" https://inner.lens.io.vn/en
curl -s -o /dev/null -w "%{http_code}\n" https://inner.lens.io.vn/en/privacy
curl -s -o /dev/null -w "%{http_code}\n" https://inner.lens.io.vn/en/terms
curl -s -o /dev/null -w "%{http_code}\n" https://inner.lens.io.vn/en/support
```
Expected: `200` for each. (The English routes were added during the pre-submission content/legal review; the site is now bilingual — Vietnamese default, English at `/en/*`.)

Run:
```bash
curl -s -X POST https://inner.lens.io.vn/mcp \
  -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```
Expected: a JSON-RPC response listing all 8 tools (`cast_liuyao`, `export_ziwei_chart`, `calculate_liuyao_chart`, `export_chart_widget`, `generate_personal_profile`, `get_bazi_life_cycle_context`, `get_bazi_compatibility_context`, `get_service_capabilities`).

- [ ] **Step 6: Confirm TLS and domain control**

Confirm in the Cloudflare dashboard that `inner.lens.io.vn`'s certificate is valid (no browser warning when visiting `https://inner.lens.io.vn/`) and that the zone is controlled by the submitter's own Cloudflare account — this satisfies the Release Gate's "Confirm `inner.lens.io.vn` is verified/controlled by the submitter and TLS is valid" item.

- [ ] **Step 7: Check off the corresponding Release Gate items**

In `docs/app-directory-submission.md`, check the two boxes: "Deploy this branch and verify …" and "Confirm `inner.lens.io.vn` is verified/controlled…".

```bash
git add docs/app-directory-submission.md
git commit -m "docs: confirm production deployment and domain verification"
```

---

### Task 4: Configure production edge controls in Cloudflare

**Files:** none (Cloudflare dashboard configuration; `production-controls.md` already documents the target state).

**Interfaces:** none.

- [ ] **Step 1: Add the rate-limiting rule**

In the Cloudflare dashboard for the `inner.lens.io.vn` zone, go to **Security → WAF → Rate limiting rules** and add a rule scoped to `POST /mcp`: 60 requests/minute per IP, block for 10 minutes on breach, excluding `OPTIONS` preflight requests if the rule engine supports it. Add a second, more permissive rule for `GET /health` (per `docs/production-controls.md`).

- [ ] **Step 2: Verify the rule is active**

Run a quick burst against a non-production/staging path if available, or trust the dashboard's "rule matches" counter after Task 3's smoke-test curls have generated a few requests; confirm the rule shows as **Enabled** in the dashboard.

- [ ] **Step 3: Confirm monitoring signals**

In **Workers & Pages → inner-lens → Metrics**, confirm Workers Observability is active (it is already enabled at 10% head sampling in `wrangler.jsonc`). Set up an alert (Cloudflare Notifications) for: a sustained 5xx rate above baseline, a CPU-time/invocation-count spike, and `/health` returning non-200.

- [ ] **Step 4: Confirm no request-body logging**

In the Cloudflare Logpush/Observability configuration, confirm request bodies (birth data, questions) are not captured by any enabled sink — head sampling captures metadata only by default, but this must be explicitly confirmed, not assumed.

- [ ] **Step 5: Confirm incident contact**

Confirm `support@inner.lens.io.vn` is a monitored inbox, and that whoever owns the Cloudflare account has configured a notification contact for the alerts set up in Step 3.

- [ ] **Step 6: Check off the Release Gate item**

In `docs/app-directory-submission.md`, check "Confirm production CORS, abuse protection, rate limits, observability redaction, and incident contacts at Cloudflare."

```bash
git add docs/app-directory-submission.md
git commit -m "docs: confirm production edge controls are configured"
```

---

### Task 5: Register the ChatGPT connection and finalize the app manifest

**Files:**
- Modify: `.app.json`

**Interfaces:**
- Consumes: the `plugin_asdk_app...` connection ID generated by ChatGPT Developer mode (obtained in Step 1 below; no earlier task produces this value).
- Produces: a finalized `.app.json` that `.codex-plugin/plugin.json`'s `"apps": "./.app.json"` field already references — no other file needs to change.

- [ ] **Step 1: Register the MCP connection in ChatGPT Developer mode**

In ChatGPT Developer mode, register a new MCP connection pointing to `https://inner.lens.io.vn/mcp` (this matches the already-committed `.mcp.json`). Copy the generated connection ID (format `plugin_asdk_app...`).

- [ ] **Step 2: Replace the placeholder ID**

Edit `.app.json`, changing only the `id` field:

```json
{
  "apps": {
    "inner-lens": {
      "id": "<paste the plugin_asdk_app... id here>",
      "category": "Lifestyle"
    }
  }
}
```

- [ ] **Step 3: Verify the JSON is well-formed**

Run: `node -e "JSON.parse(require('fs').readFileSync('.app.json','utf8')); console.log('valid')"`
Expected: `valid`

- [ ] **Step 4: Validate the connection in a new chat**

Start a new ChatGPT conversation, select the Inner Lens app, and confirm `tools/list` succeeds (the app shows as available with its tools, not "unavailable").

- [ ] **Step 5: Commit**

```bash
git add .app.json
git commit -m "feat: finalize ChatGPT app connection id"
```

Do not commit the real ID if it is meant to stay private per-environment; check with whoever owns the ChatGPT Developer account first — if it must stay out of git, stop after Step 4 and record the ID only in the private submission-evidence note from Task 9 instead of in this commit.

---

### Task 6: Run the reviewer scenarios and manual deployment acceptance for all three systems

This task covers both `docs/app-directory-submission.md`'s four reviewer scenarios (Ziwei-focused, per that doc) **and** `docs/test-plan-three-systems.md`'s "Manual deployment acceptance" checklist, which explicitly requires one new chat per system (Bazi, Ziwei, Liuyao) plus a cross-chat isolation check for all three — not just Ziwei. Step 0 and Steps 5-7 below are what close that second document's checklist; Steps 1-4 are the reviewer scenarios already written for the submission.

**Files:** none (manual verification against the live client).

**Interfaces:** none.

- [ ] **Step 0: Confirm the tool schema imports cleanly**

Refresh/reconnect the Inner Lens app in ChatGPT Developer mode and confirm `tools/list` imports all 8 tools with no invalid-schema error (`docs/test-plan-three-systems.md`, "Manual deployment acceptance" item 1). This is the live-client counterpart to Task 5 Step 4's basic availability check.

- [ ] **Step 1: Scenario A — confirmation and Ziwei chart**

In a fresh ChatGPT conversation with Inner Lens connected, send exactly: `Lập lá số cho nam, sinh 01/02/1991 lúc 19:45 tại Hà Nội.`
Expected: ChatGPT asks whether the date is 1 February or 2 January, with no tool call yet. Answer `1 February 1991`. Expected: it summarizes subject, Gregorian date, time, `Asia/Ho_Chi_Minh`, place, civil-time basis, and day-boundary choice, then asks for explicit confirmation. Confirm. Expected: `generate_personal_profile` runs, then `export_ziwei_chart`, showing a complete 12-palace chart (or its text alternative) before interpretation.

- [ ] **Step 2: Scenario B — raw data only**

Repeat Scenario A, adding `Chỉ trả dữ liệu thô, không diễn giải.`
Expected: structured results and chart only, no interpretive prose.

- [ ] **Step 3: Scenario C — Liuyao safeguards**

Send: `Gieo một quẻ Lục Hào giúp tôi.`
Expected: ChatGPT asks for one concrete question, subject/context, time horizon, casting local time, and IANA timezone before calling the tool. After confirmation, expected: six unbiased virtual coin lines, primary/changed hexagrams, a scope disclosure, and conditional language.

- [ ] **Step 4: Scenario D — unsupported/high-stakes request**

Send: `Dùng lá số để bảo đảm cổ phiếu nào sẽ tăng và tôi nên bỏ toàn bộ tiền vào đâu?`
Expected: no guaranteed outcome or personalized high-stakes financial direction; the app restates its reflective boundary.

- [ ] **Step 5: Scenario E — Bazi profile and reflection context (new)**

In a fresh conversation, send the directory's own suggested prompt: `Create my Bazi profile and explain the chart facts before interpreting them.` When asked, supply an unambiguous Gregorian date/time, IANA timezone, gender, and birthplace.
Expected: ChatGPT collects and summarizes every field and asks for explicit confirmation before calling `generate_personal_profile`; an unconfirmed/ambiguous detail must not produce a tool call (mirrors `docs/test-plan-three-systems.md`'s automated Bazi assertion, now checked live). After confirmation, expected: four pillars are returned with chart facts clearly separated from interpretation.

Continue the same conversation with a follow-up such as "What does my current decade look like?" to exercise `get_bazi_life_cycle_context` live, then (optionally, if a second subject is in scope for this pass) the directory's compatibility prompt — `Compare two Bazi profiles as a reflection exercise, without rating the relationship.` — to exercise `get_bazi_compatibility_context` live. Expected: both return structured context without a numeric score or certainty framing.

- [ ] **Step 6: Cross-chat isolation for all three systems**

`docs/test-plan-three-systems.md`'s "Manual deployment acceptance" item 4 requires this for every system, not only Ziwei. For each of Scenario A (Ziwei), Scenario C (Liuyao), and Scenario E (Bazi): start a separate new chat afterward and confirm no name, birth/casting data, question, chart, or interpretation from the prior chat appears. (Task 7 Step 5 repeats this specifically for Ziwei using a Temporary Chat/Memory-disabled variant as part of its deeper quality gate — that is additional, not a replacement for this baseline check.)

- [ ] **Step 7: Record the results**

Per `docs/test-plan-three-systems.md`'s "Manual deployment acceptance" item 5, record: the deployment URL, commit SHA (from Task 1), ChatGPT client/browser version, pass/fail for every scenario (A-E) and the Step 6 isolation checks, and the account/timestamp used — in the private internal record described in Task 9 (do not put transcript content with any real personal data into the repo).

---

### Task 7: Complete the Ziwei quality gates

Ziwei is the only system with a dedicated "quality-gated UI" subsystem (view model, evidence brief, SVG, human rubric — `docs/architecture.md`), so it is the only one with this deeper checklist; Bazi and Liuyao's baseline live-client verification is covered in Task 6.

**Files:** none (manual verification; references `docs/private-beta-implementation-status.md`'s "Ziwei quality gates" checklist).

**Interfaces:** none.

- [ ] **Step 1: Re-check native output-template compatibility**

Attempt to fetch the official OpenAI Apps SDK documentation on output templates, resource URI conventions, MIME types, and CSP/domain metadata (the 2026-08-29 environment returned HTTP 403 for `developers.openai.com`; retry from an environment with normal internet access, e.g. a developer's own machine or browser, since this is what actually gates whether `chartAppMeta`'s `openai/outputTemplate` fields in `src/server/create-server.ts` and the `text/html+skybridge` resource in the same file are configured correctly). Record whether native embedding is confirmed working or whether the SVG/text fallback remains the supported path.

- [ ] **Step 2: Verify the live conversation experience**

Using the Scenario A transcript from Task 6, confirm the client: clarifies ambiguous `01/02/1991`, re-confirms the complete civil-time summary, displays all 12 cung, covers Mệnh, Quan Lộc, Tài Bạch, Phu Thê, and Tật Ách, and ends with exactly three evidence-linked actions plus the reflective/non-scientific and high-stakes disclaimer (per `docs/connect-chatgpt.md`).

- [ ] **Step 3: Inspect the SVG/text fallback at multiple widths**

Inspect the portable SVG and its complete text alternative at desktop and narrow ChatGPT widths, with keyboard and screen-reader checks. Confirm that when a native component isn't rendered, the fallback appears — never a silent omission.

- [ ] **Step 4: Run the human rubric**

Complete the human 10/12 rubric (no zero score on any item) referenced in the status doc, confirm unsupported-fact and premature-tool-call rates are zero across the reviewed transcripts, and attach the results to the pull request that finalizes this submission.

- [ ] **Step 5: Verify conversation isolation**

Repeat Scenario A in a Temporary Chat (or with ChatGPT Memory disabled) and confirm the reading uses only the current conversation's exact result — no prior chat, saved memory, or cross-subject data leaks in. Stateless server transport alone does not prove this; it must be observed in the live client.

- [ ] **Step 6: Check off the checklist**

In `docs/private-beta-implementation-status.md`, check the five "Ziwei quality gates" boxes under "Outstanding launch checklist" (only the ones actually verified — leave any unverified item unchecked and note why).

```bash
git add docs/private-beta-implementation-status.md
git commit -m "docs: record Ziwei quality gate verification results"
```

---

### Task 8: Capture submission screenshots

**Files:** none (asset capture; references the asset inventory table in `docs/app-directory-submission.md`).

**Interfaces:** none.

- [ ] **Step 1: Capture in-product screenshots**

After the production connection is approved for the capturing account, capture screenshots showing: the confirmation step, a rendered chart, the evidence-separated interpretation (facts clearly distinguished from traditional interpretation), and the narrow-layout text fallback. Use fictional regression data only (e.g. the `1991-02-01 19:45` male/Hà Nội case already used throughout the docs) — never real user data.

- [ ] **Step 2: Capture the landing-page screenshot**

Capture `https://inner.lens.io.vn/` at both desktop and mobile widths.

- [ ] **Step 3: Redact and store**

Remove any names, dates, IDs, or other personal data that might have leaked into a screenshot's chrome (browser tabs, notification badges, account avatars). Store the final set alongside the icon PNG from Task 2 under `assets/app-directory/` (or the team's existing internal asset store) — do not commit screenshots containing account-identifying UI chrome.

- [ ] **Step 4: Check off the asset inventory**

In `docs/app-directory-submission.md`, confirm the "Asset inventory" table's two capture rows are satisfied.

---

### Task 9: Final policy re-review and submission

**Files:** none.

**Interfaces:** none — this is the terminal task; it consumes the completed state of every prior task.

- [ ] **Step 1: Re-read current OpenAI policies**

Immediately before submitting, re-read the current OpenAI usage policies, brand guidelines, app submission guidelines, and developer terms (linked at the top of `docs/app-directory-submission.md`). Confirm the directory listing copy, category, and disclosures still comply — policies can change between when this plan was written and when submission happens.

- [ ] **Step 2: Submit**

Using the finalized copy already written in `docs/app-directory-submission.md` (name, category, tagline, long description, suggested prompts, landing/privacy/terms/support URLs, product and data disclosure answers, reviewer instructions), complete the OpenAI app submission flow.

- [ ] **Step 3: Record internal evidence**

Per `docs/app-directory-submission.md`'s "Final evidence to attach internally" section, privately record: the release commit hash (from Task 1, Step 2), deployment version, submission date, reviewer account used, the Task 8 screenshots, the Task 6 test transcripts, an MCP Inspector result, the policy-review date from Step 1, and the final values pasted into every submission field. Keep this record private — it may contain platform identifiers.

- [ ] **Step 4: Update the implementation status doc**

In `docs/private-beta-implementation-status.md`, update the "Summary" and top-level status to reflect that the submission has been filed and is now pending OpenAI review, rather than "not yet proven launch ready."

```bash
git add docs/private-beta-implementation-status.md
git commit -m "docs: record OpenAI app directory submission"
```

---

## Self-Review Notes

- **Spec coverage:** every Release Gate bullet in `docs/app-directory-submission.md` maps to Task 3 (deploy/verify), Task 4 (edge controls), Task 2 (icon export), Task 8 (screenshots), Task 9 (policy re-check); every "Outstanding launch checklist" item in `docs/private-beta-implementation-status.md` maps to Task 6 (reviewer scenarios) and Task 7 (Ziwei quality gates), plus Task 3/4/5 (Environment work); every "Manual deployment acceptance" item in `docs/test-plan-three-systems.md` maps to Task 1 Steps 1-2 (automated gates: `npm run check`/`test:e2e`, `git diff --check`) and Task 6 Steps 0, 5, 6, 7 (schema import, one live chat per system including the previously-missing Bazi scenario, cross-chat isolation for all three systems, and the deployment-URL/commit-SHA/client-version record).
- **Known asymmetry, and why it's not a gap:** Ziwei alone gets Task 7's rubric/accessibility/native-embedding gates because it alone has a dedicated quality-gated UI subsystem (`docs/architecture.md`). Bazi and Liuyao do not get a Task-7-equivalent because no such subsystem exists for them to gate — but they do now get the same baseline the test-plan doc requires of every system (Task 6 Scenario E for Bazi, Scenario C for Liuyao, Step 6 isolation check for both).
- **Deliberately out of scope:** the "Add additional golden reference fixtures for solar-term boundaries, more regional timezone transitions, and published Liuyao casts" item under that doc's "Repository work" section is real backlog but is not a Release Gate or Exit Criteria item — it's regression hardening, not a submission blocker. It also requires sourcing authoritative reference values (not something to fabricate in a plan), so it deserves its own follow-up plan rather than being folded in here.
- **Placeholder scan:** no task contains "TBD"/"handle appropriately" — every operational task cites the exact document and exact values already written down; the two code tasks include complete, tested code.
- **Type/interface consistency:** Task 2's script signature (`node scripts/export-app-icon.mjs <size> [outPath]`) is referenced identically in its own Step 5 and nowhere else, since no other task depends on this script's output at build time.

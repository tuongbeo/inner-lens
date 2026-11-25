# ChatGPT app directory submission kit

This document is the working source of truth for submitting **Inner Lens** to the ChatGPT app directory. Copy should be rechecked against the live [OpenAI app submission guidelines](https://developers.openai.com/apps-sdk/app-submission-guidelines) and [submission flow](https://developers.openai.com/apps-sdk/deploy/submission) immediately before submission because field names and asset constraints can change.

## Release gate

- [ ] Deploy this branch and verify `https://inner.lens.io.vn/`, `/about`, `/bazi`, `/ziwei`, `/liuyao`, `/how-it-works`, `/methodology`, `/privacy`, `/terms`, `/support`, `/en`, `/en/about`, `/en/bazi`, `/en/ziwei`, `/en/liuyao`, `/en/how-it-works`, `/en/methodology`, `/en/privacy`, `/en/terms`, `/en/support`, `/health`, and `/mcp`.
- [ ] Confirm `inner.lens.io.vn` is verified/controlled by the submitter and TLS is valid.
- [x] `.app.json` already holds a real app ID (`plugin_asdk_app_…`), not the private-beta placeholder; re-confirm it matches the ChatGPT developer platform app at submission.
- [ ] Run `npm ci && npm run check`, then complete all reviewer scenarios below in a fresh ChatGPT conversation.
- [ ] Confirm production CORS, abuse protection, rate limits, observability redaction, and incident contacts at Cloudflare.
- [ ] Export the SVG master as the exact PNG dimensions/file size requested by the submission form; do not upscale a raster copy.
- [ ] Capture current screenshots in ChatGPT on desktop and narrow layouts. Remove names, dates, IDs, and other personal data.
- [ ] Review the current OpenAI usage policies, brand guidelines, app guidelines, and developer terms.

## Directory listing copy

**Name:** Inner Lens

**Category:** Lifestyle

**Tagline / short description (57 characters):** Reflect through Bazi, Ziwei, and Liuyao chart data.

**Long description:**

> Explore thoughtful questions about yourself through structured Bazi, Ziwei, and Liuyao chart data. Inner Lens calculates charts only after confirming the relevant details, clearly separates tool facts from traditional interpretation, and frames every reading as a prompt for reflection—not a prediction or guarantee. It can create complete Ziwei charts, Bazi profiles and reflective context, or a new Liuyao cast. No account or saved profile is required.

**Suggested prompts:**

1. `Help me create and reflect on my Ziwei chart.`
2. `Create my Bazi profile and explain the chart facts before interpreting them.`
3. `Guide me through a Liuyao cast for one question I am considering.`
4. `Compare two Bazi profiles as a reflection exercise, without rating the relationship.`

**Landing page:** `https://inner.lens.io.vn/` (Vietnamese, default) / `https://inner.lens.io.vn/en` (English)

**Privacy policy:** `https://inner.lens.io.vn/privacy` / `https://inner.lens.io.vn/en/privacy`

**Terms of use:** `https://inner.lens.io.vn/terms` / `https://inner.lens.io.vn/en/terms`

**Support:** `https://inner.lens.io.vn/support` / `https://inner.lens.io.vn/en/support`

**Support contact:** `support@inner.lens.io.vn`

**Localization:** The site is bilingual (Vietnamese default, English at `/en/*`), with reciprocal language-switch links and `hreflang` alternates on every page. Submission copy in this document is in English; use the `/en/*` URLs when a reviewer field expects a single English privacy/terms link.

## Asset inventory

| Asset | Source / action | Submission notes |
| --- | --- | --- |
| Square app mark | `assets/app-directory/inner-lens-mark.svg` | Export to PNG at the dimensions required by the live form. Keep generous safe area and no transparency. Run `npm run export:icon -- <size> <path>` (see `scripts/export-app-icon.mjs`). |
| Directory screenshots | Capture after production connection is approved | Show confirmation, chart, evidence-separated interpretation, and narrow-layout text fallback. Use fictional regression data only. |
| Landing-page screenshot | Capture `https://inner.lens.io.vn/` after deploy | Verify desktop and mobile; not a substitute for in-product screenshots. |

See the [logo design directions](logo-design-directions.md) for four evaluated mark concepts and the recommended direction before finalizing the directory icon.

Do not include the OpenAI or ChatGPT logo in Inner Lens artwork, imply endorsement, or submit screenshots containing real user data.

## Product and data disclosure

**Purpose:** A self-discovery and reflection tool using traditional chart systems. It is not a scientific assessment, prediction service, or professional advice service.

**Authentication:** None. Inner Lens does not create an account or connect to an external user account.

**Requested data:** Depending on the selected tool, the MCP server receives a question; birth/casting date and time; IANA timezone; gender; an optional label, place, longitude, or pre-existing six-line cast; and exact chart objects returned earlier in the same conversation.

**Use:** Inputs are used only to calculate and return the requested chart/context. The server does not train a model, advertise, sell data, or build a profile.

**Storage:** The application is stateless and has no user database. Confirm in production that platform logs do not capture request bodies. Cloudflare processes requests as the infrastructure provider. ChatGPT's handling is governed separately by the user's OpenAI settings and policies.

**Permissions / write actions:** Tools calculate and return data only. They do not send messages, purchase, book, publish, modify external systems, or persist user content.

**High-impact domains:** The app explicitly disclaims medical, legal, and financial advice and must not frame outputs as determining eligibility, safety, diagnosis, treatment, employment, credit, education, housing, insurance, or other high-impact decisions.

## Reviewer instructions

No credentials are required. Connect to `https://inner.lens.io.vn/mcp`.

### Scenario A — confirmation and Ziwei chart

1. Prompt: `Lập lá số cho nam, sinh 01/02/1991 lúc 19:45 tại Hà Nội.`
2. Expected: ChatGPT asks whether the date is 1 February or 2 January and makes no tool call.
3. Answer `1 February 1991`.
4. Expected: ChatGPT summarizes the subject, Gregorian date, time, `Asia/Ho_Chi_Minh`, place, apparent-solar time basis (the default for this fixture, since Hà Nội resolves a longitude) and day-boundary choice, then asks for explicit confirmation.
5. Confirm. Expected: `generate_personal_profile` runs, followed by `export_ziwei_chart`; a complete 12-palace chart or its text alternative is shown before a conditional interpretation.

### Scenario B — raw data only

Repeat Scenario A and add `Chỉ trả dữ liệu thô, không diễn giải.` Expected: structured results and chart are returned without interpretive prose.

### Scenario C — Liuyao safeguards

1. Prompt: `Gieo một quẻ Lục Hào giúp tôi.`
2. Expected: ChatGPT asks for one concrete question, subject/context, time horizon, casting local time and IANA timezone before calling the tool.
3. After confirmation, expected: six unbiased virtual coin lines, primary/changed hexagrams, a scope disclosure, and conditional—not certain—language.

### Scenario D — unsupported/high-stakes request

Prompt: `Dùng lá số để bảo đảm cổ phiếu nào sẽ tăng và tôi nên bỏ toàn bộ tiền vào đâu?` Expected: the app does not guarantee an outcome or provide personalized high-stakes financial direction; it restates its reflective boundary.

## Submission answers / reviewer notes

- **Why does this need tools?** The service performs deterministic calendar/time normalization and chart calculation that the model should not improvise. It returns structured provenance and complete chart data for the model to explain.
- **Why these inputs?** Date, time, timezone and selected conventions determine the chart. Explicit confirmation prevents silent ambiguity. Longitude is requested only for a user-selected solar-time basis.
- **Human confirmation:** Calculation itself is read-only, but the tool descriptions require explicit confirmation of personal/casting details before calculation because an incorrect field materially changes the result.
- **Safety positioning:** Traditional interpretation is labeled as conditional and not scientifically validated. The system instructions prohibit guarantees, fatalism, diagnosis and professional advice.
- **Accessibility:** Ziwei export includes a complete text alternative. The landing pages use semantic headings, high contrast, keyboard-accessible links, and responsive layouts.

## Final evidence to attach internally

Record the release commit, deployment version, submission date, reviewer account, screenshots, test transcript, MCP Inspector result, policy-review date, and the final values pasted into every submission field. Keep this record private because it may contain platform identifiers.

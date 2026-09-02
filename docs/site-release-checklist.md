# Inner Lens Foundation Private Beta release checklist

Release: `0.3.0`
Channel: `foundation-private-beta`
Interpretation availability: `limitations-only`
Candidate commit: pending — record the exact SHA only when an authorized preview
is uploaded.

This checklist governs the foundation candidate, not a full interpretation
release. Plan 3–4 production methods and all system-specific temporal schemas
remain unavailable. No completed item below authorizes a rich interpretation,
prediction, or targeted timing claim.

## Exact repository candidate

- [ ] The documentation and intended candidate changes are committed.
- [ ] `npm ci` passed on the exact committed candidate.
- [ ] `npm run check:conformance` passed on the exact committed candidate.
- [ ] `npx tsx scripts/sync-liuyao-oracles.ts --check` left generated files
  unchanged.
- [ ] `git diff --check` passed on the exact committed candidate.
- [ ] The candidate diff contains only the intended Plan 1–2 foundation release,
  planning/metadata, and release-documentation changes; no activated method or
  temporal schema is present.
- [ ] The release record remains pending for preview, production, and
  selected-App evidence until those phases are actually completed.

Passing this section proves repository conformance only. It is not authorization
to upload a preview or promote production.

## Authorized unpromoted preview

Before `npm run preview`, obtain explicit user authorization for the exact
candidate SHA. A reviewed PR or a previous authorization does not carry forward.

- Preview candidate SHA: ____________________
- Cloudflare preview version ID: ____________________
- Preview URL: ____________________
- Verification date/time (UTC): ____________________
- Reviewer: ____________________
- Metadata-only transport-smoke evidence reference: ____________________

- [ ] The preview upload was explicitly authorized immediately before upload.
- [ ] The preview is the exact recorded candidate SHA.
- [ ] `/health`, MCP `initialize`, and `tools/list` passed on the preview.
- [ ] Liuyao, Bazi, and Ziwei calculation, limitations-only preparation, and
  report-validation transport calls passed on the preview.
- [ ] Preview evidence was recorded without prompts, responses, personal data,
  or casting inputs.

Preview acceptance decision: PASS / FAIL
Blocking concerns: ____________________

## Separate authorized production promotion

Production remains pending until the exact preview above passes. Before
`npm run promote:foundation -- --version-id <accepted-preview-version-id> --percentage 100 --yes`, obtain separate explicit user authorization for that
accepted preview; preview authorization does not authorize promotion. Automatic
production deployment and rebuild-based `wrangler deploy` remain disabled.

- Accepted preview version ID: ____________________
- Production version ID: ____________________
- Production URL: `https://inner.lens.io.vn`
- Promotion date/time (UTC): ____________________
- Rollback version ID: ____________________
- Metadata-only transport-smoke evidence reference: ____________________

- [ ] Production promotion was explicitly authorized immediately before it ran.
- [ ] The exact accepted preview version was promoted; no different version was
  substituted.
- [ ] The production version ID exactly equals the accepted preview version ID.
- [ ] The rollback version ID is different from the production version ID.
- [ ] `/health`, MCP `initialize`, `tools/list`, and Liuyao, Bazi, and Ziwei
  calculation → limitations-only preparation → report-validation calls passed
  on production.
- [ ] Production and rollback metadata were recorded without response bodies or
  user inputs.

## Selected-App proof after production

With Inner Lens selected, use three separate new ChatGPT conversations. Each
must produce a real tool result and retain the foundation limitations-only or
calculated-facts-only behavior. `initialize`, `tools/list`, or an App mapping
alone is insufficient.

- [ ] Liuyao: real selected-App/new-chat tool result recorded.
- [ ] Bazi: real selected-App/new-chat tool result recorded.
- [ ] Ziwei: real selected-App/new-chat tool result recorded.
- [ ] Only bounded metadata (system, tool name, result kind, timestamp, and
  evidence reference) was stored in the release record.

Final release sign-off: ____________________

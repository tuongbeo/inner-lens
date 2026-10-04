# Inner Lens Foundation Private Beta release checklist

> **Superseded as of 2026-09-04 (Plan 5, branch
> `claude/superpowers-subagent-development-e7p29g`).** Everything below
> describes the `0.3.0` **foundation-private-beta** candidate, where every
> method card was deliberately `unavailable` and a limitations-only result was
> the expected pass. That is no longer the current state. This branch moved
> the release to version `1.0.0` on the **full-interpretation** channel
> (`releasePolicy.interpretationAvailability: domain-rich`) with **12 active
> reviewed method cards**: all 7 Liuyao cards at the casting moment, 1 Bazi
> card (`bazi.method.strength-balancing.v1`) and 4 Ziwei cards at the natal
> layer. In particular, the "Selected-App proof after production" section
> below still accepts "the foundation limitations-only or calculated-facts-only
> behavior" as a pass — for a system whose cards are active, a claim-free or
> limitations-only result is now a **gate FAILURE, not a pass**, matching the
> corrected acceptance criterion in
> [connect-chatgpt.md](connect-chatgpt.md#selected-app-proof-three-separate-systems).
>
> For the authoritative current state, read
> `standards/activation/method-activation.yaml` (the activation record itself),
> `compatibility/inner-lens-compatibility.yaml` (the release policy), and the
> two approved reviews of that release,
> [methodology](reviews/full-release-methodology-review.md) and
> [security](reviews/full-release-security-review.md). Do not treat any
> availability, channel, version, or method-state statement below as current.
> This file is retained as the historical record of the `0.3.0` release
> boundary and is scheduled for a full rewrite when the real deployment work
> runs.

Release: `0.3.0`
Channel: `foundation-private-beta`
Interpretation availability: `limitations-only`
Candidate commit: pending — record the exact merged SHA deployed by Workers
Builds.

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

Passing this section proves repository conformance only. Merging the reviewed
pull request to `main` authorizes the connected Workers Build to deploy it.

## Automatic branch preview

Cloudflare automatically uploads an unpromoted preview version for a
non-production branch. When that preview is used for formal release evidence,
record and verify it before merging.

- Preview candidate SHA: ____________________
- Cloudflare preview version ID: ____________________
- Preview URL: ____________________
- Verification date/time (UTC): ____________________
- Reviewer: ____________________
- Metadata-only transport-smoke evidence reference: ____________________

- [ ] The preview was uploaded by the Git-connected branch build.
- [ ] The preview is the exact recorded candidate SHA.
- [ ] `/health`, MCP `initialize`, and `tools/list` passed on the preview.
- [ ] Liuyao, Bazi, and Ziwei calculation, limitations-only preparation, and
  report-validation transport calls passed on the preview.
- [ ] Preview evidence was recorded without prompts, responses, personal data,
  or casting inputs.

Preview acceptance decision: PASS / FAIL
Blocking concerns: ____________________

## Automatic production deployment

After the reviewed pull request is merged, Cloudflare runs `npm run check` and
then `npm run deploy` from `main`. A successful branch preview remains useful
evidence, but production delivery is governed by the protected `main` merge.

- Merged commit SHA: ____________________
- Production version ID: ____________________
- Production URL: `https://inner.lens.io.vn`
- Promotion date/time (UTC): ____________________
- Rollback version ID: ____________________
- Metadata-only transport-smoke evidence reference: ____________________

- [ ] The deployed source is the exact reviewed `main` merge commit.
- [ ] The production build passed before `npm run deploy` ran.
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

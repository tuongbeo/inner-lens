---
reviewType: security
commitSha: PENDING-INDEPENDENT-REVIEW
decision: draft
reviewer: null
date: null
scope: "Full release candidate for Plan 5 (Inner Lens integration and production release), the complete diff against origin/main covering Tasks 1-5: release bundle/channel switch, cross-method synthesis, the bilingual report widget, plugin/App packaging, and the full-release conformance matrix."
---

# Full release security and privacy review

**Status: DRAFT — not yet reviewed.** This document is scaffolding only.
Every section below is a placeholder for an independent reviewer who did
not implement the audited work (Plan 5 Tasks 1-5) to fill in. Nothing in
this file constitutes a finding, a clearance, or an approval. The
`decision: draft` frontmatter field above must stay `draft` until a real
independent reviewer completes every section and the release-gate test
(`test/release/review-gate.test.ts`) is re-run to confirm.

Per Task 6 brief Step 5, this record's `commitSha` must never be a
prospective/guessed SHA and must never be filled in by the same agent who
implemented the reviewed work — it is pinned to the actual final candidate
commit only once every finding below is closed.

## Reviewer instructions

For each section, audit the real diff/code (not this document, not the
implementer's self-report) and record every finding with an exact
file/line reference and a disposition (e.g. "no issue found", "Critical —
must fix", "Important — must fix", "Minor — parked, non-blocking"). Do not
approve this review, and do not set `decision: approved` in the
frontmatter, until every finding recorded here is closed or explicitly
accepted as non-blocking with a stated reason. Fix findings through
regression tests, per the brief.

## Raw-input/error leakage

TODO — audit whether raw candidate JSON, raw birth data, or other raw
user/model input ever appears in an error message, exception, or
non-facts-only fallback surface.

## HTML injection

TODO — audit the bilingual report widget/renderer
(`src/presentation/report-renderer.ts`, `renderReportAppHtml`) for any
unescaped interpolation of candidate-controlled or model-controlled
strings into HTML.

## Schema denial-of-service limits

TODO — audit whether MCP tool input/output schemas (zod schemas across
`src/tools/*.ts`) bound array/string lengths and object depth so a
maliciously large payload cannot cause unbounded memory/CPU use.

## Package path traversal

TODO — audit the plugin/App packaging checks
(`scripts/check-plugin-package.ts`) and any file-path handling for
traversal (`../`), symlink escape, or inclusion of files outside the
intended package root.

## Secret inclusion

TODO — audit the release bundle, plugin package, `wrangler.jsonc` vars,
and generated manifests for any embedded secret, token, or credential.

## CORS assumptions

TODO — audit the worker's CORS handling (`src/index.ts` / server setup)
for overly permissive origins or assumptions that don't hold for the
production deployment target.

## Rate-limit documentation

TODO — audit whether the release's public-facing docs/README accurately
describe (or explicitly disclaim) rate limiting, and whether that matches
actual server behavior.

## MCP annotations

TODO — audit whether every registered MCP tool
(`src/server/create-server.ts`) carries correct/complete annotations
(e.g. read-only vs. destructive hints) consistent with what the tool
actually does.

## External network calls

TODO — audit every place the release code can dial out over the network
(e.g. `scripts/smoke-production-mcp.ts`) for scope creep beyond what's
documented, and confirm no test or conformance-gate path silently reaches
a real external endpoint.

## Logging

TODO — audit server/worker logging for any birth data, question text, or
other personal/candidate content written to logs.

## Dependency advisories

TODO — audit `package.json`/`package-lock.json` dependencies for known
vulnerabilities (e.g. `npm audit`) relevant to this release.

## Birth-data persistence

TODO — audit whether birth data or other personal input is ever persisted
to disk, KV, cache, or any other storage beyond the single request's
in-memory lifecycle (the `/health` endpoint's `persistence: "none"` claim
should be independently verified against the actual code, not assumed).

## Findings log

TODO — list every finding here with file/line and disposition, in the
same style as `standards/reviews/*/*.yaml`'s `reviews` entries but for
this release-level review (not a claim-rule review).

## Verdict

TODO — Approved / Needs fixes, with a one-line summary. Do not fill this
in, and do not flip `decision` to `approved` above, until this line is
written by an independent reviewer.

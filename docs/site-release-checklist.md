# Inner Lens site release checklist

Candidate commit: ____________________ (fill after the documentation commit)

This record separates completed automated/controller-reviewed evidence from
external preview and production acceptance. Do not check an external item until
it has been verified against the exact Cloudflare version recorded below.

## Automated and controller-reviewed evidence

- [x] All 20 canonical routes prerender complete HTML, with canonical and
  `vi`/`en`/`x-default` hreflang metadata, plus the custom 404 page.
- [x] Vietnamese locale-purity suite passes.
- [x] English locale-purity suite passes.
- [x] Favicon, web manifest, Vietnamese Open Graph image, and English-neutral
  Open Graph image are present and covered by tests.
- [x] Desktop and mobile language switching retain the corresponding page.
- [x] Keyboard navigation, focus containment/return, reduced motion, and axe
  checks pass.
- [x] All 12 screenshot baselines were reviewed and approved by the controller
  on 2026-08-30.
- [x] Lighthouse passes three runs each for `/` and `/en`: performance ≥ 0.90,
  accessibility ≥ 0.95, best practices ≥ 0.95, and SEO ≥ 0.95.
- [x] CSP, Referrer-Policy, nosniff, frame denial, Permissions-Policy, and
  immutable fingerprinted-asset caching are covered by static-asset tests.
- [x] Real Ziwei MCP transport E2E passes.
- [x] Real Bazi MCP transport E2E passes.
- [x] Real Liuyao MCP transport E2E passes.
- [x] `robots.txt` references the canonical sitemap and `sitemap.xml` contains
  exactly the 20 registered route URLs.

Local pre-merge command evidence:

- [x] `npm ci`: PASS; 834 locked packages installed (dependency warnings noted
  below).
- [x] `npm run check`: PASS; Worker 34 files / 240 tests, site 14 files / 145
  tests.
- [x] `npm run test:e2e`: PASS; 5/5 real three-system MCP transport tests.
- [x] `npm run test:site:e2e`: PASS; 14/14 browser tests.
- [x] `npm run test:site:visual`: PASS; 12/12 approved baselines matched.
- [x] `npm run test:lighthouse`: PASS; 6/6 local filesystem reports. VI
  performance 0.95 and EN performance 0.97; accessibility, best practices, and
  SEO all 1.00 in every run.
- [x] `git diff --check`: PASS.

Lighthouse evidence is local only: the command writes ignored reports to
`.lighthouseci/` and never uploads them to public storage.

Local dependency note: `npm ci` reported the existing Vite/Vitest peer warning,
an unsupported-engine warning for local Node 25.2.1 with jsdom 30.0.1, and 10
audit findings (2 low, 1 moderate, 7 high). All local build and test gates above
passed; dependency remediation is not included in this documentation-only task.

## Post-PR, pre-production acceptance: exact Cloudflare preview

Every item in this section is intentionally pending at PR creation. Run it only
after the reviewed branch has an authorized unpromoted preview; none of these
blank fields is completed local evidence.

- Cloudflare version ID: ____________________
- Preview URL: ____________________
- Candidate commit SHA: ____________________
- Verification date/time: ____________________
- Reviewer: ____________________
- Browser/client versions: ____________________

- [ ] `/`, `/en`, `/bazi`, and `/en/privacy` inspected at 390 px and 1440 px.
  Evidence/screenshots: ____________________
- [ ] Desktop and mobile language switching retain the corresponding page on
  the exact preview. Evidence: ____________________
- [ ] Preview HTML responses contain the expected CSP and security headers.
  Evidence: ____________________
- [ ] Favicon, manifest, Vietnamese Open Graph image, English-neutral Open Graph
  image, robots, sitemap, and unknown-route 404 verified on preview.
  Evidence: ____________________
- [ ] `GET /health` returns expected JSON on preview. Evidence: _______________
- [ ] `POST /mcp` `initialize` succeeds on preview. Evidence: ________________
- [ ] `POST /mcp` `tools/list` succeeds without schema errors on preview.
  Evidence: ____________________
- [ ] A new ChatGPT conversation with Inner Lens selected returns a real Bazi,
  Ziwei, or Liuyao tool result. `tools/list` alone and prose without a real tool
  result do not pass. Conversation/evidence: ____________________

Preview acceptance decision: PASS / FAIL

Blocking concerns: ____________________

## Production promotion

This section remains pending until the exact preview above passes and production
promotion is separately authorized.

- [ ] The exact accepted preview version above was promoted to production; no
  different build or version was substituted.
- Production version ID: ____________________
- Production URL: `https://inner.lens.io.vn`
- Promotion date/time: ____________________
- Promoted by: ____________________
- [ ] Production `/health`, public routes, assets, and unknown-route 404 were
  smoke-tested after promotion. Evidence: ____________________
- [ ] A new production ChatGPT selected-app conversation returned a real tool
  result after promotion. Conversation/evidence: ____________________
- [ ] Rollback version and owner are recorded: ____________________

Final release sign-off: ____________________

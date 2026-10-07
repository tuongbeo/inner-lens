# Pinned classical texts

This folder holds verbatim wikitext of classical Chinese astrology texts. The career-attribution
pipeline uses them as its quote corpus: `check:attributions` requires every attribution `quote` to be
an exact substring of these files (after simplified/traditional normalisation). Nothing here is
loaded by the Worker at runtime.

## Contents

- 52 pages from `zh.wikisource.org`, pinned on 2026-10-07, in five works: `ziwei-doushu-quanshu`
  (5 pages), `ditiansui` (43), `qiongtong-baojian` (1), `sanming-tonghui` (2: the index page and
  卷05 only), `yuanhai-ziping` (1: 淵海子平, pinned through the MediaWiki API on 2026-10-07).
- Lineage: `sanming-tonghui` and `yuanhai-ziping` share the lineage group `ziping-corpus` (they share
  a verse corpus, see `docs/research/classics-survey-round2-2026-10.md` §4) and never pair for `agree`.
- Layout: `<slug>/<revid>/<page file>.txt` plus a `manifest.json` per page, where `<revid>` is the
  Wikisource revision id of that page.
- Each work is registered in `standards/sources/source-register.yaml` (role `classical-text`) with
  its `lineageGroup`, `citeAs` names and the SHA-256 of every pinned file.
- The texts are Wikisource community transcriptions. Pinning a revision makes them reproducible;
  it does not make them faithful to any original edition.

## How the pages were fetched

- 2 pages (`紫微斗數全書` and `紫微斗數全書/卷一`) were pinned through the MediaWiki API, exactly as
  `npm run pin:classic` (`scripts/pin-classic.ts`) does.
- The API then returned sustained HTTP 429 on the shared proxy, so the other 49 pages went through
  the same `pinClassicPage` code (same layout, SHA-256 and atomic write) with an injected fetch that
  reads the revision id from the page's `wgCurRevisionId` (checking `wgPageName`, so no redirect)
  and the content from `/w/index.php?title=<title>&action=raw&oldid=<revid>`.
- Equivalence check: re-pinning the two API-pinned pages through that path gave the same revision
  ids and byte-identical SHA-256.

Details and per-work findings: `docs/research/classics-survey-2026-10.md`.

## Licensing

Licensing of these transcriptions is explicitly out of scope for this work, per the project owner,
and is still to be settled before any redistribution decision.

## Verify

`verifyPinnedSource("standards/vendor/classics", record)` (`src/standards/classical-source-pin.ts`)
recomputes the SHA-256 of each pinned file of a register record and fails on any missing file or
mismatch. `test/standards/source-register.test.ts` runs it for every `classical-text` source.

# Plan 2 whole-review fix wave 3 report — exact Ziwei star multiplicity

Base: `9d99f3b`

## Scope and result

Addressed only whole-review finding 4.

- The strict Ziwei runtime parser now derives the expected major, minor, and Zhongzhou adjective corpora from the existing calculator-owned static tables.
- Each category must have exactly its expected cardinality, and every expected canonical star ID must occur exactly once across the complete twelve-palace profile.
- Add-only duplicates, preserve-total duplicate/removal substitutions, cross-palace duplication, and an untransformed copy of an already transformed star fail before evidence indexing or digest construction.
- The parser does not deduplicate or repair caller input. The canonical adapter and its static tables are unchanged.
- Direct preparation rejects the mutated profile. The direct tool and real MCP route return only the existing static `PREPARATION_UNAVAILABLE` envelope, with no `structuredContent`, evidence, digest, or context.
- Pure relocation with the original occurrence removed is intentionally outside this multiplicity-only wave; no new palace-placement invariant was added.

No Bazi behavior, school/report binding, method or temporal activation, guidance, widget, Skill, compatibility/version artifact, plugin mapping, endpoint, deployment, canonical adapter, or Ziwei static table changed.

## TDD evidence

### RED — exact occurrence attacks

```text
npx vitest run test/ziwei/runtime-contract.test.ts
```

Before implementation, 9 new cases failed:

- the reviewer Tan Lang 68-to-69 mutation;
- add-only major, minor, and Zhongzhou adjective duplicates;
- preserve-total duplicate/removal substitutions in all three categories;
- an otherwise tuple-valid cross-palace adjective duplicate;
- an untransformed duplicate of a transformed star that preserved the four-transformation tuple.

The add-only, cross-palace, and transformed/untransformed cases were accepted. The preserve-total substitutions reached the older identity-Set error, demonstrating that the parser had no unified exact-occurrence invariant.

### GREEN — adapter-owned multiset/cardinality invariant

The parser counts occurrences after the existing topology and exact tuple checks. For each category it requires:

- observed cardinality equals the adapter-owned expected cardinality;
- every expected star ID has occurrence count exactly one.

The focused runtime-contract suite then passed 21 tests.

## Boundary and sweep verification

Focused parser, preparer, direct-tool, and real-MCP tests:

```text
npx vitest run test/ziwei/runtime-contract.test.ts test/interpretation/prepare-interpretation.test.ts test/prepare-interpretation-tool.test.ts test/http.test.ts
```

Output: 4 files / 73 tests passed.

Full source-locked Ziwei chart sweep:

```text
npx vitest run test/ziwei/canonical-adapter.test.ts
```

Output: 1 file / 24 tests passed in 36.62 seconds. The existing 3,120-chart source matrix remained green, and all 1,560 supported Zhongzhou profiles in that matrix were additionally adapted and accepted by `validateZiweiProfile`.

Full repository gate:

```text
npm run check
```

Output:

- interpretation-pipeline E2E: 1 file / 6 tests passed;
- Worker: 95 files / 1,505 tests passed;
- site: 14 files / 152 tests passed;
- Worker/site builds, contract typecheck, all generated-artifact checks, and plugin package conformance passed.

Additional verification:

```text
npm run typecheck:contracts
npm run build:worker
npx wrangler deploy --dry-run --outdir <temporary-directory>
git diff --check HEAD
```

Wrangler 4.86.0 read 57 assets and bundled successfully at 2,965.59 KiB raw / 609.01 KiB gzip with no bindings. The dry run exited without deployment.

## Commit

Conventional commit prepared as `fix: enforce exact Ziwei star occurrences`. No push or deployment performed.

# Task 3 — Claim-rule and two-review activation records

## Implementation summary

- Added the versioned activation schema, checked-in method activation registry, typed activation contracts, and `loadMethodActivationRegistry(rootDir)` / `assertMethodActivation(catalog, registry)` build-time gate.
- Initialized all 22 current method cards as explicitly `unavailable`; no reviewer identity, approval, method authority, claim rule, or oracle reference was invented.
- Required active records to have approved domain-owner and independent-method-review decisions from distinct reviewers, no rejected review, method-authority-backed claim rules, oracle references for temporal rules, and no unresolved method dispute.
- Rejects duplicate claim-rule IDs, duplicate activation records, ownership collisions, unknown method IDs, stale method versions, unknown source IDs, and non-oracle oracle references.
- Retained `methodology-reference` solely as a migration role. It remains valid for the existing Johnson, Jinchenma, and Linden source records, but cannot satisfy active claim-rule method authority.
- Registered the two existing version-1 interpretation-schema annotations in the strict build-time OMDS compiler. They remain declarations there; Task 2's Zod/runtime parity harness remains authoritative for their semantics.

## TDD evidence

### RED

Command:

```sh
npx vitest run test/standards/method-activation.test.ts
```

Relevant output:

```text
FAIL  test/standards/method-activation.test.ts
Error: Cannot find module '../../src/standards/method-activation.js'
Test Files  1 failed (1)
Tests  no tests
```

The expected failure was the missing activation-contract module before production implementation.

### GREEN

Command:

```sh
npx vitest run test/standards/method-activation.test.ts
```

Relevant output:

```text
Test Files  1 passed (1)
Tests  5 passed (5)
```

## Tests and results

```sh
npx vitest run test/standards/method-activation.test.ts test/standards/source-register.test.ts test/standards/generator.test.ts
npm run check:omds
npm run build:worker
npm run typecheck:contracts
git diff --check
```

Passed: 3 test files, 59 tests; generated OMDS catalog check; Worker TypeScript build; contract typecheck; and whitespace validation.

## Files changed

- `standards/schemas/method-activation.schema.json`
- `standards/activation/method-activation.yaml`
- `src/standards/method-activation.ts`
- `src/standards/types.ts`
- `standards/schemas/source-register.schema.json`
- `scripts/generate-omds.ts`
- `test/standards/method-activation.test.ts`
- `test/standards/source-register.test.ts`
- `test/standards/generator.test.ts`

## Self-review

- The registry has exactly one unavailable record for each of the 22 checked-in method cards, and generation rejects omitted, duplicate, unknown, or version-mismatched records.
- Review enforcement examines all approved reviewers in both roles, preventing a person from satisfying both roles even where a second independent reviewer is also present.
- Methodology-reference is intentionally preserved in the accepted source-role vocabulary but the active claim-rule gate requires an actual `method-authority` source, so legacy references cannot authorize activation.
- The strict schema compiler permits only the two declared version-one annotation extensions and rejects an unknown extension or a malformed version. It does not duplicate Task 2's cross-property data semantics.

## Concerns

The build-time schema compiler now owns a small, explicit annotation-keyword list. If more shared schema annotations are added, centralizing that list will avoid duplication with specialized validation harnesses.

---

## Fix round 1/5 — require claims for active methods

### Finding addressed

- An active activation record could previously have an empty `claimRules` array, allowing dual reviews to publish a method without an authority-backed claim.
- Active records now require at least one claim rule in both the JSON Schema parser and semantic validation. Unavailable and disputed records retain their permitted empty claim arrays for the initial registry.

### TDD evidence

#### RED

Command:

```sh
npx vitest run test/standards/method-activation.test.ts
```

Relevant output:

```text
Test Files  1 failed (1)
Tests  2 failed | 10 passed (12)

rejects active records without claim rules during schema parsing
expected [Function] to throw an error

rejects active records without claim rules through semantic validation
expected [Function] to throw an error
```

#### GREEN

Command:

```sh
npx vitest run test/standards/method-activation.test.ts
```

Relevant output:

```text
Test Files  1 passed (1)
Tests  12 passed (12)
```

### Verification

```sh
npx vitest run test/standards/method-activation.test.ts test/standards/source-register.test.ts test/standards/generator.test.ts
npm run check:omds
npm run build:worker
npm run typecheck:contracts
git diff --check
```

Passed: 3 test files, 63 tests; generated OMDS catalog check; Worker TypeScript build; contract typecheck; and whitespace validation.

### Self-review

- The conditional schema branch explicitly declares `claimRules` as an array as well as setting `minItems`, so strict AJV schema compilation remains valid.
- Semantic validation independently enforces the same active-record condition, preventing typed or programmatic callers from bypassing the file parser.
- Tests cover parser rejection, semantic rejection, unavailable empty-claim acceptance, and valid active method-authority-backed claim acceptance.

### Concerns

Whitespace and canonical reviewer-ID validation remain intentionally deferred by ruling.

---

## Final whole-review wave 2/5 — activation source ownership and lifecycle

### Finding addressed

- Review baseline: `50401dc` (whole-review finding 2).
- Activation previously reduced source-register entries to a role. An active card could therefore borrow any globally matching authority or oracle without validating system, school, review lifecycle, or exact card-owned authority revision.

### Source ownership model

- Source-register entries may declare one explicit `systems` value and one explicit `schoolProfileIds` value. Missing metadata remains valid only for inactive records; an active authority or oracle source fails closed as unscoped.
- An active claim-rule ID must use its method card's `<system>.claim.*` namespace and only that system's approved temporal vocabulary: Bazi/Ziwei allow natal, long-cycle, annual, monthly, and daily; Liuyao allows casting-moment.
- A method-authority source must be cross-validated, exactly pinned, scoped to the active card's system and school, and present in that card's source references at the same revision. An oracle reference is explicitly required by the activation record and must be a cross-validated calculation/differential oracle scoped to that same system and school.

### TDD evidence

#### RED

Command:

```sh
npx vitest run test/standards/method-activation.test.ts
```

Relevant output:

```text
Test Files  1 failed (1)
Tests  2 failed | 13 passed (15)

rejects a cross-system claim, unsupported Bazi temporal layer, unscoped authority, and proposed Liuyao oracle
expected [Function] to throw an error

rejects unscoped, cross-school, and non-independent activation sources
expected [Function] to throw an error
```

#### GREEN

Command:

```sh
npx vitest run test/standards/method-activation.test.ts
```

Relevant output:

```text
Test Files  1 passed (1)
Tests  15 passed (15)
```

### Verification

```sh
npx vitest run test/standards/method-activation.test.ts test/standards/source-register.test.ts test/standards/generator.test.ts test/standards/schema-contracts.test.ts
npm run check:omds
npm run check:runtime-manifest
npm run build:worker
npm run typecheck:contracts
git diff --check
```

Passed: 4 test files, 80 tests; OMDS and runtime-manifest freshness checks; Worker build; contract typecheck; and whitespace validation.

### Self-review

- The adversarial Bazi fixture combines a Ziwei claim namespace, casting-moment layer, unscoped authority, and proposed Liuyao oracle. Namespace validation fails first; isolated mutations cover unscoped, cross-school, proposed/wrong-system oracle, and revision mismatch paths.
- The positive fixture requires a Bazi-owned source reference with the exact authority revision and a same-school cross-validated differential oracle before allowing activation.
- The initial YAML contains no active records and no newly invented source metadata, authority, review, oracle, or claim; all current cards remain unavailable.

### Concerns

The source-register scope fields are intentionally optional to preserve the existing migration inventory. Any future active source must add explicit single-system and single-school metadata atomically with its active card; otherwise generation fails closed.

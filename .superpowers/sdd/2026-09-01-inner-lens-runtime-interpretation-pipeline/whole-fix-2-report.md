# Plan 2 whole-review fix wave 2 report — Bazi calculation convention vs interpretation school

Base: `6994b528d108586937dc652d442b961fee908064`

## Scope and result

Addressed only whole-review finding 3.

- The canonical Bazi calculator result, strict parser, evidence index, and calculation digest remain pinned to `bazi.school.ziping-structure.v1`.
- Preparation independently accepts the three active same-system Bazi interpretation schools: Zi Ping structure, strength balancing, and climate adjustment.
- The selected reading-contract school owns the prepared context profile, method plan, report scaffold/header, reading contract, and exact required limitations.
- Ziwei and Liuyao retain the exact calculation-profile/selected-school equality rule.
- Unknown and cross-system profiles fail closed through direct and MCP boundaries with the existing static safe preparation envelope.
- All current production methods remain unavailable, so every route produces a limitations-only report and validates without material claims.
- A report validated under one Bazi school cannot replay under another even though the canonical calculation digest is intentionally equal; the freshly prepared report header and reading contract reject the replay.

No canonical adapter/parser, method or temporal activation, widget, conversation-policy guidance, release version, plugin mapping, endpoint, or deployment changed.

## Source-of-truth boundary

Removed the runtime contract's hand-maintained system/profile tuple list. The generated prose-free compatibility module now exports the active school-profile tuple used by Zod, preserving the published MCP enum byte-for-byte. Runtime ownership checks use compatibility impact metadata.

The compatibility generator now cross-checks all of the following and fails on drift:

- active compatibility schools vs non-deferred OMDS profiles;
- both report-v2 school enums vs compatibility;
- every runtime method's exact catalog/system/school owner;
- runtime profile coverage vs executable OMDS profiles.

The generated Bazi Skill already advertised the two isolated alternatives and packaged their exact method cards. Real MCP E2E now proves every advertised profile completes `prepare_interpretation` and a limitations-only `validate_interpretation_report` terminal.

## TDD evidence

### RED 1 — alternate Bazi school preparation

```text
npx vitest run test/interpretation/prepare-interpretation.test.ts
```

The new three-profile test failed with:

```text
School profile bazi.school.strength-balancing.v1 does not match the canonical calculation profile.
```

### GREEN 1 — independent method-school selection

The same suite passed 8 tests after allowing active same-system Bazi method selection while retaining strict canonical parsing and computing `calculationDigest` from the canonical calculation only.

### RED 2 — generated school-profile policy

```text
npx vitest run test/interpretation/school-profile-policy.test.ts
```

The suite failed at import because the compatibility-derived runtime policy did not yet exist.

### GREEN 2 — compatibility-derived runtime contract

The policy/runtime/prepare focused gate passed 3 files / 23 tests with contract typecheck.

### RED 3 — drift detection

The compatibility test failed because `assertSchoolProfileCompatibility` did not yet exist. After implementation, report-schema and runtime ownership mutations both failed closed and the compatibility suite passed 20 tests.

The first full gate then exposed two integration-fixture omissions for the new module and a changed public preparation schema hash. The final generated active-profile tuple restored the exact Zod enum/public contract; the affected adversarial/policy suites passed 3 files / 9 tests.

## Verification

Focused preparation, validator, direct tool, MCP, Skill, E2E, compatibility, runtime-manifest, and schema tests:

```text
14 test files passed
297 tests passed
```

Freshness and package gates passed:

```text
npm run check:omds
npm run check:runtime-manifest
npm run check:compatibility
npm run check:skills
npm run check:plugin
```

Full gate:

```text
npm run check
Worker: 95 files / 1,493 tests passed
Site: 14 files / 152 tests passed
```

The full gate also passed Worker and site builds, contract typecheck, report-browser-contract freshness, interpretation-pipeline E2E, all generated-artifact checks, and plugin package conformance.

Wrangler dry-run:

```text
Total Upload: 2965.29 KiB / gzip: 608.91 KiB
No bindings found.
--dry-run: exiting now.
```

`git diff --check HEAD` passed. The final scope inspection found no changes under calculators, activation, policies, presentation/widgets, versioning, plugin mapping, compatibility source YAML, or deployment configuration.

## Commit

Conventional commit prepared as `fix: separate Bazi calculation and method schools`. No push or deployment performed.

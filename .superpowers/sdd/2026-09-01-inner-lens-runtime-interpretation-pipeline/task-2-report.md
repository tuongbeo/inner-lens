# Task 2 report — expose interpretation preparation tool

## Scope

Implemented only Plan 2 Task 2 from `docs/superpowers/plans/2026-09-01-inner-lens-runtime-interpretation-pipeline.md`.

- Registers read-only `prepare_interpretation` on the stateless Worker with strict Zod input and closed-world output schemas.
- The tool accepts an exact current-conversation `canonicalResult`, a strict reading contract, and optional record-shaped temporal input. It delegates to Task 1's authoritative `prepareInterpretation` boundary.
- Every failure has the single fixed envelope `PREPARATION_UNAVAILABLE: Interpretation preparation is unavailable for this result.` The handler never returns validator exceptions, raw inputs, canonical IDs, personal data, or secret-shaped values.
- The tool is not a widget and has no output-template binding. Its description requires the exact current-conversation calculator result, the matching future Inner Lens Skill sequence, and prohibits direct interpretation before preparation.

## Canonical public transport projection

The initial public calculator results were enriched for display and routing, while Task 1 correctly rejects those additions at its strict canonical boundary. The narrow resolution is a nested `canonicalResult` projection on:

- `generate_personal_profile` for both Bazi and Ziwei;
- `calculate_liuyao_chart`;
- `cast_liuyao`.

Each projection is captured immediately after the calculator-owned strict result and before `overview`, `viewModel`, `interpretationPolicy`, `inputConfidence`, question warnings, or `castingMethod` are attached. Existing top-level fields remain unchanged for compatibility. The public output schemas describe that callers must pass the nested object, never the enriched result, to `prepare_interpretation`.

## Policy and package boundaries

- Only the stale statements saying the preparation tool was unregistered were changed. They now say it is registered, takes nested `canonicalResult`, and that rich interpretation remains unavailable until later validator and Skill tasks.
- No Skills, Skill generator, widget binding, or default prompt was regenerated or switched to rich interpretation.
- Task 1 imports the reviewed compatibility manifest. The Worker package boundary now permits exactly `src/standards/generated/runtime-validation-manifest.ts` and `src/standards/generated/compatibility-manifest.ts`; no generated-directory wildcard was added. The adversarial package tests reject the OMDS catalog and any other generated artifact without echoing its marker.
- The runtime-boundary check recognizes those same two reviewed artifacts while retaining its workflow, method-pack, source-path, and prose protections. The compatibility artifact is asserted to contain only the version/state/impact structural contract, with no workflow/source/locator/prose fields.

## RED

Before the implementation, the focused preparation/MCP suites failed because `src/tools/prepare-interpretation.ts` did not exist, the expected inventory had no preparation tool, and policy tests still expected an unregistered gate.

The new projection tests then failed because public Bazi, Ziwei, manual Liuyao, and randomized Liuyao outputs had no nested canonical transport value. The package check also failed when Task 1's compatibility manifest first became reachable, proving the previous one-artifact allowlist was too narrow.

## GREEN

Focused public/MCP/package regression:

```text
npx vitest run test/prepare-interpretation-tool.test.ts test/mcp-tool-schema.test.ts test/http.test.ts test/plugin/mcp-conformance.test.ts test/plugin/conversation-policy.test.ts test/conversation-policy.test.ts test/profile.test.ts test/liuyao/contracts.test.ts test/liuyao/no-interpretation.test.ts test/plugin/package-check.test.ts
```

Output: 10 test files passed, 165 tests passed.

Additional boundary verification:

```text
npx vitest run test/plugin/package-check.test.ts
npx vitest run test/liuyao/runtime-boundary.test.ts
npm run check:plugin
npm run check:skills
npm run check:runtime-manifest
npm run check:compatibility
npm run typecheck:contracts
npm run build:worker
git diff --check
```

Output: all commands exited 0. The package suite passed 73 tests; the runtime boundary suite passed 30 tests.

## Self-review

- `prepare_interpretation` has no direct interpretation, narrative, method activation, external access, persistence, or presentation binding.
- The registered output schema is structurally strict (`additionalProperties: false`). Task 1 retains the stronger cross-field `superRefine` invariants before the handler returns any context.
- Real calculator-to-public-to-preparation tests cover Bazi, Ziwei, manual Liuyao, and deterministic randomized Liuyao. They prove the nested projection succeeds while passing the entire enriched result fails through the fixed safe envelope.
- The Worker remains one stateless endpoint; this change adds only internal modules and registration.

## Remaining boundary

Preparation is now callable transport plumbing only. Rich interpretation remains deliberately unavailable until the later validator and Skills tasks; callers must keep returning deterministic facts and limitations.

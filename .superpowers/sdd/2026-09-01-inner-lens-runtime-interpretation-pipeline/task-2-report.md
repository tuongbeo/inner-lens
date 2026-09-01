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

## Fix round 1/5 — safe transport validation and target compatibility

### Reviewer findings addressed

1. A malformed `prepare_interpretation` request was validated by `McpServer` before the tool handler, allowing the SDK's validation text to include untrusted request-key details.
2. System/target compatibility was incomplete: Bazi and Ziwei could receive a casting-moment target, and Liuyao could receive an annual target.

### RED

The new HTTP transport test reproduced the first finding:

```text
MCP error -32602: Input validation error: Invalid arguments for tool prepare_interpretation: Unrecognized key(s) in object: 'unexpectedPersonName'
```

The marker-bearing request was not reduced to the fixed safe envelope. The direct preparation test also showed a Bazi `casting-moment` reading contract succeeding instead of rejecting.

### GREEN

- Added `prepare-interpretation-call-preflight.ts`, installed after the existing Liuyao preflight. It recognizes only unambiguous, parsed `prepare_interpretation` tool calls and invokes the strict public input parser before `McpServer` validation.
- Unknown keys, invalid system enum values, and array `canonicalResult` values now return only the fixed `PREPARATION_UNAVAILABLE` result. Accessors, proxy-like/custom values, and malformed JSON-RPC shapes are not inspected or normalized; they remain on the SDK path.
- The composed-preflight test proves an invalid Liuyao call retains its existing `LIUYAO_INVALID_INPUT` result and a valid preparation call reaches the SDK unchanged.
- Centralized `systemTargetPeriodCompatibilityIssue`: natal/no target remains valid; Bazi/Ziwei reject `casting-moment`; a Liuyao target must be `casting-moment`. Direct preparation, public tool parsing, and MCP preflight all use this rule.

Focused verification:

```text
npx vitest run test/server/prepare-interpretation-call-preflight.test.ts test/prepare-interpretation-tool.test.ts test/interpretation/prepare-interpretation.test.ts test/http.test.ts test/mcp-tool-schema.test.ts test/plugin/mcp-conformance.test.ts test/plugin/conversation-policy.test.ts test/conversation-policy.test.ts test/profile.test.ts test/liuyao/contracts.test.ts test/liuyao/no-interpretation.test.ts test/plugin/package-check.test.ts test/liuyao/runtime-boundary.test.ts
```

Output: 13 test files passed, 209 tests passed.

```text
npm run check:plugin
npm run check:skills
npm run check:runtime-manifest
npm run check:compatibility
npm run typecheck:contracts
npm run build:worker
git diff --check
```

Output: all commands exited 0 after adding the required `InsightSystem` type import.

### Self-review

- The advertised preparation input schema remains a strict Zod object with `additionalProperties: false`; the semantic target check is deliberately applied immediately after that structural parse so the published object schema remains strict and MCP-compatible.
- No request field, parse path, validator exception, canonical ID, or marker is used in the preflight result. The preflight owns only this tool; all other requests delegate to the existing transport chain.
- No persistence, endpoint, Skill, widget, generated standard, or rich-interpretation behavior changed.

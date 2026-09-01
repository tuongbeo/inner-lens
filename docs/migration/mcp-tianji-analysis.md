# mcp-tianji → Inner Lens migration

## Intent

This is a selective extraction, not a fork. Inner Lens keeps only deterministic calculation logic needed for the MVP and replaces the delivery layer with product-oriented MCP tools.

## Module decision record

| mcp-tianji area | Decision | Inner Lens destination | Acceptance rule |
| --- | --- | --- | --- |
| `src/calculators` | Reuse | `src/calculators` | Same known input produces the same structured result. |
| `src/utils` | Review selectively | `src/calculators` or `src/core` | Keep only deterministic, dependency-free utilities. |
| `src/types` | Refactor | `src/core/contracts.ts` | Types describe product inputs/results, not legacy transport. |
| `src/handlers` | Rewrite | `src/tools` | One recognizable user goal per MCP tool. |
| `src/tools.ts` | Rewrite | `src/server/create-server.ts` | Stable names, precise schemas, safe descriptions. |
| `src/tools.ts` clarification/overview rules | Selectively port | `src/policies/conversation-policy.ts` | Preserve ambiguity, confirmation, subject-isolation, and two-tier interpretation behavior without legacy persistence assumptions. |
| `src/storage` | Remove for MVP | — | No database, profile cache, or conversation persistence. |
| `schema.sql` | Remove for MVP | — | No schema is introduced. |
| `admin` | Remove for MVP | — | No admin surface is introduced. |
| `artifacts` | Defer | — | Add optional UI only after tools work end-to-end. |

## Migration order

1. Obtain the source commit and record it here.
2. Copy a single calculator and its minimal utilities into `src/calculators`.
3. Adapt it to `CalculatorPort`; do not modify transport code to accommodate legacy types.
4. Add golden tests from verified source examples, including timezone and calendar edge cases.
5. Replace `PendingCalculator` in `create-server.ts`.
6. Repeat for the next system only after the previous tool passes golden tests.

## Source provenance

The source repository is checked out locally at commit `96a427993bdc369a2e54a25832d497181c92450a` (2026-07-22).

The first migration is Bazi. Its extracted core preserves `lunar-typescript` and `sect=2`, and is covered by the upstream raw-time regression case: `2000-08-01 16:54` → `庚辰 / 癸未 / 辛卯`.

Ziwei is the second migration. Its extracted default-school core uses `iztro`, covered by the source regression case `1991-09-01 21:00 M` → 命宫酉, 身宫未, 命主文曲, 身主天相, 火六局. The upstream current-horoscope helpers and global school presets are deferred, because they introduce time-dependent behavior that is not required for an initial personal profile.

The upstream geocoder, D1 auto-save, slugs, admin surface, and artifacts were intentionally not copied. The migrated longitude-only formula, `(longitude - standardLongitude) * 4` minutes, is local mean solar time rather than complete apparent solar time because it omits the Equation of Time and depends on a caller-provided meridian reference. It is superseded by the shared IANA-aware normalizer: `local-mean-solar` derives the meridian implied by the resolved timezone offset, including DST, while `apparent-solar` also applies the Equation of Time. Inner Lens never silently geocodes or persists birth data.

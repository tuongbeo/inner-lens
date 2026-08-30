# Apparent-solar default for birth charts (Bát Tự/Tử Vi) design

## Context

PR #26 (birth/casting details confirmation handshake) closed the "trust-based boolean" gap: a model can no longer fabricate consent, and `confirm_birth_details`/`confirm_casting_details` proactively surface the civil-vs-apparent-solar choice with both times previewed. PR #30 tightened the conversation policy further after a real ChatGPT session was traced: the model called `confirm_birth_details` with `timeBasis: "civil"` already set, then paraphrased away the tool's own apparent-solar recommendation and told the user "Sử dụng civil time" as a settled fact. PR #30's fix forbids the model from pre-selecting `timeBasis` on the first confirm call and requires relaying the tool's summary verbatim.

That fix closes the *prompt-compliance* gap but leaves a mechanical one: `timeBasisField` (`src/tools/time-input.ts`) is `z.enum([...]).default("civil")`. Because Zod schema defaults apply before the tool handler runs over real MCP transport, a model that follows PR #30's rule to the letter — omitting `timeBasis` entirely — still causes `input.timeBasis` to arrive as `"civil"` inside `confirmBirthDetails()`/`generateProfile()`. The handler has no way to tell "the model genuinely omitted this" from "the model chose civil," because Zod already collapsed that distinction before either function ever runs. The silent path (no explicit basis) is common — it is whatever an under-specified or momentarily lazy model produces — and today it silently resolves to civil even when a longitude is available and apparent-solar is traditionally the more faithful basis.

The user's explicit direction for this iteration (asked directly, not inferred): make the silent path itself produce the traditionally-preferred result, rather than only policing what the model is told to type. This reopens a constraint recorded in `docs/superpowers/plans/2026-08-28-true-solar-time.md:18` — "`timeBasis` defaults to `civil`; never silently opt a legacy request into solar correction" — and restated in the PR #26 design spec's Decision 6 ("Civil stays the outcome when no longitude is available or the user prefers it — this satisfies the true-solar-time plan's... constraint"). That constraint was written to protect legacy callers pinned to civil-by-default behavior. Per `docs/private-beta-implementation-status.md`, Inner Lens has no external integrators today — the only caller is ChatGPT via the conversation policy — so the legacy-caller rationale no longer applies. The methodological-neutrality rationale (civil-vs-apparent-solar is a live disagreement among practitioners, not a settled question) still applies, and is why this change is scoped narrowly rather than made a blanket reversal.

## Decisions

1. **Scope: birth charts only (Bazi/Ziwei via `confirm_birth_details`/`generate_personal_profile`).** When a longitude is available (resolved or supplied) and the model does not explicitly pass `timeBasis`, the effective basis becomes `apparent-solar` instead of `civil`. This is where accurate hour-branch/shichen determination matters most and where the traditional-faithfulness argument is strongest.
2. **Liuyao casting (`confirm_casting_details`/`cast_liuyao`) is explicitly carved out and unchanged.** A casting time is "now, by the wall clock" — civil is not a compatibility fallback there, it is the traditionally correct reading of when a cast was made. No default change, no forced round-trip. `buildCastingConfirmationPayload`'s existing `timeBasis ?? "civil"` is untouched.
3. **The true-solar-time plan's "never silently opt into solar correction" constraint is superseded, narrowly and explicitly, for birth charts only.** It is not reopened in general: it still fully governs Liuyao casting (Decision 2), and it still governs the *reverse* direction — a model or user who wants civil time must say so; nothing here makes apparent-solar mandatory or unconfirmable. The supersession is recorded as a pointer note in the original plan file (not a rewrite of its history) plus this spec, so a future reader sees the reversal was deliberate, not drift.
4. **Removing `timeBasisField`'s `.default("civil")` is a load-bearing prerequisite, not a cleanup.** Without this, Zod injects `"civil"` into `input.timeBasis` before `confirmBirthDetails()`/`generateProfile()` ever run, making Decision 1 impossible to implement correctly — the handler would never see the "omitted" case it needs to distinguish. `timeBasisField` becomes `z.enum([...]).optional()` (still describing the three values), used identically by both confirm and calculation tools. `calculate_liuyao_chart`'s existing explicit `input.timeBasis ?? "civil"` (in `calculateLiuyao()`, unrelated to this field's Zod default) is unaffected by this change and unaffected by Decision 1's scope, since it takes no confirmation token and is out of scope per the PR #26 spec's Decision 9.
5. **Effective-basis resolution lives in the same single-source-of-truth builders PR #26 already established**, so the token and the calculation can never compute different bases:
   - `buildBirthConfirmationPayload`: `timeBasis ?? (longitude !== undefined ? "apparent-solar" : "civil")`
   - `buildCastingConfirmationPayload`: `timeBasis ?? "civil"` (unchanged, restated for clarity)
6. **`confirm_birth_details`'s summary text is inverted to match the new default**, so the user is told what will actually happen, not what used to happen. When a longitude is available:
   - If the effective basis is `apparent-solar` (the model omitted `timeBasis`, or explicitly chose apparent-solar): the summary states apparent-solar time and marks it as the default in use, names civil as the alternative with its own value shown, and asks whether the user wants civil instead.
   - If the effective basis is `civil` because the model passed `timeBasis: "civil"` explicitly (only legitimate, per PR #30, when the user already stated that preference): the summary states civil time, notes apparent-solar as traditionally more faithful with its own value shown, and does not re-litigate the choice.
   - When no longitude is available, the summary is unchanged from today (civil only, no apparent-solar line).
7. **`confirm_casting_details`'s summary text is unchanged** (Decision 2) — it already presents both times without forcing a choice question, which is the correct shape for the unchanged civil-default behavior.
8. **This is an accepted breaking behavior change**, same posture as PR #26's Decision 10: any caller relying on "omitted `timeBasis` always means civil" for a birth chart with a resolvable longitude will now get apparent-solar instead. No external integrators are pinned to this today.

## Data model changes

### `src/tools/time-input.ts`

```ts
export const timeBasisField = z.enum(["civil", "local-mean-solar", "apparent-solar"])
  .optional()
  .describe("Time basis: civil, local mean solar, or apparent/true solar time. Omit to let the tool choose the traditionally appropriate default.");
```

`validateSolarTimeSelection` is unchanged. Its `const basis = input.timeBasis ?? "civil"` line only ever gates on "is longitude present when some non-civil basis applies" — in every case Decision 5 introduces (omitted `timeBasis` + longitude present), longitude is by definition present, so the check already passes regardless of which basis label this function privately assumes. Changing it would add a parameter (whether the caller is a birth or casting flow) for no behavioral difference; left as-is deliberately, noted here so it reads as a decision and not an oversight.

### `src/time/confirmation-token.ts`

```ts
export function buildBirthConfirmationPayload(input: BuildBirthConfirmationPayloadInput): BirthConfirmationPayload {
  return {
    // ...unchanged fields...
    timeBasis: input.timeBasis ?? (input.longitude !== undefined ? "apparent-solar" : "civil"),
    // ...
  };
}
```

`buildCastingConfirmationPayload` is unchanged (Decision 2).

### `src/tools/confirm-birth-details.ts`

Replace the current unconditional "ask which basis" closing question with basis-aware summary lines. Given `apparentAudit` (non-null when longitude is available) and `effectiveBasis = input.timeBasis ?? "apparent-solar"` (mirroring the builder):

- `effectiveBasis === "apparent-solar"`: state the apparent-solar line first, marked as the default in use with its traditional rationale; state the civil line second, marked as the alternative; close with "Thông tin trên đã đúng chưa? Bạn có muốn đổi sang giờ dân sự thay vì giờ mặt trời thực không?"
- `effectiveBasis === "civil"` (only reachable when the caller explicitly passed it): state the civil line first, noting it was explicitly requested; state the apparent-solar line second as the traditionally more faithful alternative; close with "Thông tin trên đã đúng chưa?" (no forced re-ask, since an explicit choice was already made).
- No longitude available: unchanged from today — civil only, no apparent-solar line, no basis question.

The `resolvedFields`/`confirmationToken` shape in `structuredContent` is unchanged.

### `src/tools/profile.ts`

`generateProfile()` currently computes `const timeBasis = input.timeBasis ?? "civil"` *before* calling `buildBirthConfirmationPayload`, so the payload always receives an already-defaulted-to-civil value and Decision 5's builder logic would never trigger. Reorder so the payload is built directly from `input` (passing `input.timeBasis` through, possibly `undefined`), and the concrete `timeBasis` used for `validateSolarTimeSelection` and the `service.getProfile()` call is read back from the resulting `payload.timeBasis` — guaranteeing the token and the actual calculation always agree, per the same single-source-of-truth principle PR #26 established for every other field.

### `src/tools/liuyao.ts`

No change. `buildCastingConfirmationPayload`'s default and `castLiuyaoWithRandom`'s flow are already correct per Decision 2. `calculateLiuyao()`'s own explicit `?? "civil"` default (line ~151) is independent of `timeBasisField`'s schema default and is out of scope (Decision 4, Decision 9 of the PR #26 spec).

### `src/policies/conversation-policy.ts`

- `BIRTH_CLARIFICATION_RULE` (currently lines 18-21): the two-call escalation instruction — "call `confirm_birth_details` again with `timeBasis="apparent-solar"`... the first call's token is bound to civil by default" — is inverted. The new instruction: apparent-solar is now the default outcome whenever a longitude is available and the model omits `timeBasis`; a model must only pass `timeBasis="civil"` explicitly, and only when the user has actually said they prefer civil time — otherwise let the tool's default stand. If the user later prefers civil instead of the apparent-solar result they were shown, call `confirm_birth_details` again with `timeBasis="civil"` (and the same `resolvedFields`) to get a token bound to that basis.
- `TIME_BASIS_AND_BOUNDARIES_RULE` (currently line 29): "Civil is only the fallback when no longitude is available" is already accurate and stays; the sentence is extended to state that when a longitude is available, apparent-solar is the default outcome for birth charts unless the user has stated otherwise — Liuyao casting keeps civil as its correct default regardless of longitude (Decision 2), stated explicitly so the two rules don't read as contradictory.
- `LIUYAO_CLARIFICATION_RULE` (currently lines 39-42): unchanged in substance; the existing "the first call's token is bound to civil by default" phrasing is already correct for casting and stays as-is.

## Documentation changes

- **`README.md`**: "The Bazi and Ziwei engines support three explicit time bases... `civil` remains the default for backward compatibility" is rewritten to state the actual per-flow default: apparent-solar for a birth chart whenever a longitude is resolved or supplied and no basis is explicitly chosen; civil otherwise, and civil unconditionally for a Liuyao cast.
- **`docs/architecture.md`**: any equivalent "civil is the default" statement is corrected the same way.
- **`docs/research/interpretation-accuracy-plan.md:73`**: "`timeBasis` defaults to `civil` for backward compatibility" is corrected to describe the new per-flow default, with a note that the backward-compatibility rationale no longer applies (no pinned external integrators).
- **`docs/superpowers/plans/2026-08-28-true-solar-time.md:18`**: not rewritten (it is a dated planning record of what was decided at the time) — a short pointer note is added immediately after the line: "Superseded for birth charts only by `docs/superpowers/specs/2026-08-30-apparent-solar-default-for-birth-charts-design.md`; unchanged for Liuyao casting." This mirrors how the PR #26 spec referenced-but-did-not-reopen the mcp-tianji geocoding decision.

## Testing approach

- `test/confirmation-token.test.ts`: `buildBirthConfirmationPayload` — omitted `timeBasis` + longitude present → `"apparent-solar"`; omitted + longitude absent → `"civil"`; **explicit `"civil"` + longitude present → `"civil"` (not overridden)**; explicit `"apparent-solar"` → unchanged. `buildCastingConfirmationPayload` — omitted + longitude present → still `"civil"` (regression guard for Decision 2's carve-out).
- `test/confirm-birth-details.test.ts`: summary text asserts the apparent-solar-as-default wording when `timeBasis` is omitted and a longitude resolves; asserts the civil-as-explicit-choice wording when `timeBasis: "civil"` is passed explicitly; unchanged civil-only summary when no longitude is available. The existing two-call regression test (added in PR #26's final fix wave for the old civil-default direction) is inverted to cover the new civil-opt-out direction: confirm without basis → apparent-solar token; user prefers civil → confirm again with `timeBasis: "civil"` → new token → `generate_personal_profile` succeeds with civil.
- `test/confirm-casting-details.test.ts`: add a regression case confirming omitted `timeBasis` with a resolvable longitude still yields a civil-bound token (Decision 2 guard).
- `test/profile.test.ts`: a case with a resolved/supplied longitude and no `timeBasis` in the `generate_personal_profile` call now expects the calculation to run under `apparent-solar` (checking whichever field the response surfaces the effective basis through), given a token built by `buildBirthConfirmationPayload` with the same omission.
- `test/mcp-tool-schema.test.ts`: `timeBasis` no longer reports a `default` in the published JSON Schema for any tool that uses `timeBasisField`.
- `test/http.test.ts` / `test/e2e-three-systems.test.ts`: any fixture relying on "civil happens whenever `timeBasis` is omitted" for a birth-chart call that also supplies a place/longitude is updated to expect apparent-solar, or to pass `timeBasis: "civil"` explicitly if civil is what the test actually wants to exercise.
- Full regression: `npm run check` green before this ships.

## Self-review

- **Placeholder scan:** no TBD/TODO; the one previously-unresolved question (whether Liuyao should get the same default flip) was resolved in dialogue with the user before this document was written (Decision 2).
- **Internal consistency:** the birth/casting asymmetry is stated once as a decision (Decision 2) and then referenced consistently everywhere it recurs (schema, builders, tool text, policy, docs, tests) rather than re-justified each time.
- **Scope check:** this spec covers only the default-basis-resolution mechanism for birth charts. It builds directly on PR #26 (token/builder infrastructure) and PR #30 (policy wording) without reopening either's other decisions. The cross-system "tổng quan" content-structure work is unrelated and already tracked separately (PR #28).
- **Ambiguity check:** "explicitly passed `timeBasis`" means the MCP call's JSON arguments literally include the field — this is now meaningful and reliable specifically because Decision 4 removes the Zod-level default that used to erase the distinction before handler code could see it.

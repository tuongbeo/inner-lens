# Birth/casting details confirmation handshake design

## Context

A real ChatGPT session against Inner Lens (shared by the user, `chatgpt.com` link not fetchable from this environment — domain blocked by the egress proxy) showed `generate_personal_profile` being called for a Ziwei chart without the model ever asking to confirm the subject's IANA timezone, birthplace, or a time basis — it silently used the default `civil` basis and proceeded straight to calculation.

Investigation of the current code confirmed the root cause: `confirmedBirthDetails` (and `cast_liuyao`'s `confirmedCastingDetails`) is an ordinary `boolean` the calling model sets to `true` at its own discretion (`src/tools/profile.ts`, `src/tools/liuyao.ts`). It was deliberately made a plain boolean rather than a JSON Schema `const true` — a prior commit's comment (`src/tools/profile.ts:32-34`) notes "some MCP hosts omit or cannot synthesize" `const` fields — but this means Inner Lens has no way to distinguish "the model asked the user and got a real yes" from "the model decided true was a reasonable value to send." Because Inner Lens is a stateless MCP server (`docs/architecture.md`), it cannot see the conversation itself, only the final tool-call arguments; a text-only instruction (`BIRTH_CLARIFICATION_RULE` in `src/policies/conversation-policy.ts`) has nothing to enforce it against.

A second, related gap: even a compliant model asking for birth details today has no accurate way to make apparent-solar time (giờ mặt trời thực) practically reachable. `docs/superpowers/plans/2026-08-28-true-solar-time.md` requires an explicit longitude for `apparent-solar`, and the existing rule states "a birthplace never authorizes guessing an IANA timezone or longitude" — correct as a safeguard against silent inaccuracy, but it means a user who only knows their birth city (the overwhelming majority) can never realistically supply a longitude, so apparent-solar stays theoretical for almost everyone even though it is the more traditionally faithful basis when an accurate meridian is available.

A third gap, found while comparing conversational rules against `tuongbeo/mcp-tianji` (Inner Lens's calculator source, `docs/migration/mcp-tianji-analysis.md`) at commit `96a427993bdc369a2e54a25832d497181c92450a`:

- mcp-tianji's `DATE_PARSE_RULE` (`src/tools.ts:14-53`) formalizes the same DD/MM ambiguity logic Inner Lens's `BIRTH_CLARIFICATION_RULE` already has, but with an explicit two-option question template ("Ngày [DD] tháng [MM] năm [YYYY]" vs "Ngày [MM] tháng [DD] năm [YYYY]"). Worth adopting the exact phrasing; the underlying logic is not new.
- mcp-tianji has **no** rule resolving AM/PM ambiguity in a stated birth time (e.g. "9:45" with no qualifier) — its tool schema takes `hour: 0-23` directly and its own confirmation-summary example already assumes the model pre-converted to 24-hour form, with no instruction for how. This is a genuine gap in both projects; it is written fresh here, not ported.
- mcp-tianji's place-name matching (`FALLBACK_LOCATIONS` in `src/utils/geo.ts`/`tables.ts`) handles spelling variance ("Hà Nội"/"Ha Noi"/"Hanoi"/"hà nội") by manually enumerating every variant as a separate table key — workable but brittle against untried variants (e.g. "Hànội" with no space). A proper Unicode-normalizing function already exists elsewhere in that same codebase (`stripDiacritics` in `src/storage/d1.ts`, used for search/slug matching) — the correct technique, just not applied to place lookup there. Inner Lens's new lookup adopts that normalization technique directly, with one table entry per province instead of manual aliasing.

mcp-tianji's own geocoding mechanism (live Nominatim OpenStreetMap network calls, `src/utils/geo.ts`, tier 2) was already deliberately not carried over during the original migration — `docs/migration/mcp-tianji-analysis.md` records "the upstream geocoder... intentionally not copied" and "Inner Lens never silently geocodes or persists birth data." This spec does not reopen that decision: it adds only a static, offline, disclosed-and-confirmable table (no network call, no persistence), which the user confirmed keeps faith with the original principle rather than reversing it.

## Decisions

1. **Replace the trust-based boolean with a two-call handshake token**, applied to both `generate_personal_profile` (birth details) and `cast_liuyao` (casting details). A new tool returns a human-readable confirmation summary the model must relay to the user, plus an opaque `confirmationToken` in `structuredContent` only. The corresponding calculation tool requires that exact token instead of a boolean; the server decodes and validates it against the current call's fields before proceeding. A model cannot fabricate a valid token without having actually received one from the confirmation tool.
2. **The token is unkeyed and self-describing — no HMAC secret, no persisted state.** It is a base64url encoding of the canonicalized confirmable fields plus an issuance timestamp. Validation re-derives the same canonical form from the current call's arguments, compares it to the decoded payload, and checks the issuance timestamp against a fixed TTL. This was chosen over an HMAC-signed variant specifically to avoid introducing this project's first deployment credential (a Worker secret) — the goal is forcing a real two-step interaction with the model, not defending against an adversarial end user working against their own reading's accuracy.
3. **`confirmationToken` never appears in visible text.** Both confirm tools return `content: [{ type: "text", text: <Vietnamese summary only> }]` with no token or expiry mentioned, and put `confirmationToken` (plus internal expiry bookkeeping) only in `structuredContent`, which the model is instructed to pass through unmodified rather than narrate.
4. **A new bundled, offline Vietnam province/city table makes apparent-solar practically reachable.** `lookupVietnamPlace()` resolves a place name to administrative-center latitude/longitude with the correct IANA timezone (`Asia/Ho_Chi_Minh` uniformly — Vietnam is a single zone, no DST), built fresh for this project rather than reusing mcp-tianji's data (whose timezone values are derived from a crude `round(longitude / 15)` estimate, not a confirmed real IANA zone — exactly the kind of guess Inner Lens's existing rules forbid). Coverage is Vietnam's 63 tỉnh/thành only for this iteration (YAGNI; the product's current audience is Vietnamese-language).
5. **A resolved place is always disclosed and confirmable, never silently applied.** The confirmation summary states the resolved coordinates' source ("kinh độ ước tính theo trung tâm hành chính <tỉnh/thành>") and lets the user correct or decline it; declining falls back to civil time with no error.
6. **Apparent-solar is proactively recommended, not silently defaulted, whenever a longitude is available.** When `confirm_birth_details`/`confirm_casting_details` can resolve or receive a longitude, the summary explains briefly why apparent-solar is traditionally more faithful (the classical two-hour shichen system follows local solar position) and asks the user to choose, computing both a civil-basis and an apparent-solar-basis preview (via the existing `normalizeSolarTime`/`buildBoundarySensitivity`) so the difference is concrete rather than abstract. Civil stays the outcome when no longitude is available or the user prefers it — this satisfies both the true-solar-time plan's existing "never silently opt a legacy request into solar correction" constraint and the goal of making the more accurate option genuinely reachable.
7. **Place-name normalization uses Unicode diacritic-folding, not manual alias enumeration.** `normalizePlaceName()` (NFD-normalize, strip combining marks, lowercase, collapse whitespace/punctuation) is applied to both the table's canonical keys and the user's input before matching, so "Hà Nội", "Ha Noi", "hanoi", "HÀ NỘI", and unlisted spacing/punctuation variants all resolve to one entry — adopting the working technique already proven in mcp-tianji's `stripDiacritics`, not its per-city alias-list approach.
8. **A new TIME-OF-DAY CLARIFICATION rule is added to `BIRTH_CLARIFICATION_RULE`.** If the user's stated birth time carries no unambiguous signal (no explicit 24-hour value, no qualifier such as sáng/trưa/chiều/tối/khuya, no AM/PM), the model must ask before filling `birthTime` — never silently assume morning or afternoon. This is new to both Inner Lens and mcp-tianji, not a port.
9. **`calculate_liuyao_chart`'s `confirmedQuestion` flag is out of scope.** It confirms the clarity of the divination question, not birth/casting time — a different concern from this spec.
10. **This is an accepted breaking schema change.** `generate_personal_profile` and `cast_liuyao` drop `confirmedBirthDetails`/`confirmedCastingDetails` entirely in favor of `confirmationToken`. Per `docs/private-beta-implementation-status.md`, Inner Lens has no external integrators pinned to the current schema, so breaking it is acceptable for this private beta; the status doc is updated accordingly.

## Data model changes

### `src/time/confirmation-token.ts` (new)

```ts
export interface ConfirmationPayload extends Record<string, unknown> {
  // canonical subset of the calling tool's confirmable fields, e.g. for
  // profile: system, subjectName, birthDate, birthTime, calendar, isLeapMonth,
  // gender, timezone, longitude, timeBasis, dayBoundaryConvention,
  // repeatedTimeDisambiguation, place; for casting: castAtLocal, timezone,
  // longitude, timeBasis, dayBoundaryConvention, repeatedTimeDisambiguation, place.
}

export function encodeConfirmationToken(payload: ConfirmationPayload, issuedAt: number): string;
export function decodeConfirmationToken(token: string): { payload: ConfirmationPayload; issuedAt: number } | null;

export type ConfirmationValidation =
  | { valid: true }
  | { valid: false; reason: "missing" | "malformed" | "expired" | `mismatched:${string}` };

export function validateConfirmationToken(
  token: string | undefined,
  currentPayload: ConfirmationPayload,
  ttlMinutes: number, // 10
  now: number,
): ConfirmationValidation;
```

Canonicalization is a stable-key-order `JSON.stringify` of the payload; encoding is `base64url(JSON.stringify({ payload, issuedAt }))`. No signing key — validity rests entirely on exact field match plus TTL, per Decision 2.

### `src/time/place-lookup.ts` (new)

```ts
export function normalizePlaceName(input: string): string; // NFD, strip combining marks, lowercase, collapse whitespace/punctuation, trim

export interface VietnamPlace { canonicalName: string; lat: number; lon: number }
export const VIETNAM_PROVINCES: readonly VietnamPlace[]; // 63 entries, administrative-center coordinates

export interface PlaceLookupResult extends VietnamPlace {
  timezone: "Asia/Ho_Chi_Minh";
  matchType: "exact" | "partial";
}
export function lookupVietnamPlace(input: string): PlaceLookupResult | null; // null on no match or true ambiguity (tie)
```

### `src/tools/confirm-birth-details.ts` (new)

Input: `profileInputSchema` minus `confirmedBirthDetails`, with `timezone` now optional (at least one of `timezone` or `place` required at the handler level) and `longitude` still optional.

Behavior: resolve `place` via `lookupVietnamPlace()` when supplied and `timezone`/`longitude` are not already given; build a preview using the existing `normalizeSolarTime()`/`buildBoundarySensitivity()` for civil, and for apparent-solar when a longitude is available (resolved or supplied); compose a Vietnamese-language summary naming every field, the resolved place's coordinate source, and — when apparent-solar is available — a short recommendation plus both previewed times so the difference is concrete.

Output:
```ts
{
  content: [{ type: "text", text: /* Vietnamese summary only — no token, no expiry */ }],
  structuredContent: {
    confirmationToken: string,
    resolvedFields: { timezone: string; longitude?: number; place?: { canonicalName: string; source: "table" | "user-supplied" } },
  },
}
```

Errors (no `content`/`structuredContent`, `isError: true`): place not found in the table and no timezone supplied; place ambiguous (tie) and no timezone supplied — each names what to supply next.

### `src/tools/confirm-casting-details.ts` (new)

Same shape, scoped to `cast_liuyao`'s casting-time fields (`castAtLocal`, `timezone`, `longitude`, `timeBasis`, `dayBoundaryConvention`, `repeatedTimeDisambiguation`, optional `place`) — no gender/calendar/subjectName. Casting-time audit semantics (no Na Jia/calendrical claims) are unchanged; this tool only gates confirmation, it does not compute a cast.

### `src/tools/profile.ts`

`confirmedBirthDetails: z.boolean()` → `confirmationToken: z.string().min(1).describe("Token returned by confirm_birth_details for this exact subject and field set; call confirm_birth_details first if you do not have one.")`. `generateProfile()` calls `validateConfirmationToken()` against the current call's canonicalized fields before dispatching to `InsightService`; a failed validation returns an error naming the specific reason (missing/malformed/expired/mismatched field) instead of proceeding.

### `src/tools/liuyao.ts`

`confirmedCastingDetails` (currently a `z.literal(true)`-shaped boolean per the true-solar-time plan) → `confirmationToken`, validated the same way against the casting-time fields before `castLiuyaoWithRandom()` runs. `calculate_liuyao_chart`'s `confirmedQuestion` is unchanged (Decision 9).

### `src/policies/conversation-policy.ts`

`BIRTH_CLARIFICATION_RULE` gains the exact two-option phrasing template for DD/MM ambiguity (Decision 8's date half is already-present logic, reworded) and the new TIME-OF-DAY CLARIFICATION paragraph (Decision 8's time half, genuinely new). Its confirmation-flow language changes from "set `confirmedBirthDetails=true` after the user confirms" to "call `confirm_birth_details` first, relay its summary to the user verbatim, and only call `generate_personal_profile` with the `confirmationToken` it returned once the user agrees — never invent, reuse from a different subject, or guess a token." `LIUYAO_CLARIFICATION_RULE` gets the equivalent paragraph naming `confirm_casting_details`. A new short rule states the token is internal plumbing and must never be displayed or mentioned to the user. `TIME_BASIS_AND_BOUNDARIES_RULE` is reworded: the civil/apparent-solar choice is now surfaced by the confirm tools themselves, so this rule becomes about acting on `boundarySensitivity`/the confirmed basis rather than asking cold.

## Testing approach

- `test/place-lookup.test.ts` (new): normalization across diacritic/case/spacing variants for a sample of provinces; exact vs. partial match; a constructed ambiguous-tie case returns `null`.
- `test/confirmation-token.test.ts` (new): encode/decode round-trip; TTL expiry (valid at T+9m59s, expired at T+10m1s); every field mismatch is individually detected; malformed/truncated token handling.
- `test/profile.test.ts`: replace `confirmedBirthDetails` fixtures with a confirm → token → generate flow; add cases for missing, expired, and field-mismatched tokens, each asserting the specific rejection reason.
- `test/liuyao-calculator.test.ts` (or the relevant Liuyao tool test file): equivalent token-flow cases for `cast_liuyao`; `calculate_liuyao_chart` fixtures are unchanged.
- `test/http.test.ts` / `test/mcp-tool-schema.test.ts`: `tools/list` advertises `confirm_birth_details` and `confirm_casting_details`; `confirmedBirthDetails`/`confirmedCastingDetails` no longer appear in `generate_personal_profile`/`cast_liuyao` schemas; `confirmationToken` does.
- A full-flow test asserts a `confirm_birth_details` result's `content` text contains no substring resembling the token or an expiry, while `structuredContent.confirmationToken` is present — enforcing Decision 3 mechanically, not just by convention.
- Docs updated: `docs/architecture.md` (new tools under "MVP tools"), `docs/private-beta-implementation-status.md` (breaking-change note per Decision 10).

## Self-review

- **Placeholder scan:** no TBD/TODO. The one open implementation detail — the verified lat/lon source for each of the 63 tỉnh/thành — is named as a first implementation-plan task (find a defensible reference for administrative-center coordinates), not left blank.
- **Internal consistency:** the handshake applies identically to both `generate_personal_profile` and `cast_liuyao` per the user's explicit scope choice; `calculate_liuyao_chart` is explicitly and consistently excluded (Decision 9) everywhere it is mentioned.
- **Scope check:** this spec covers only the confirmation/place/time-basis-disclosure mechanism (the second of three issues raised in this conversation). The Ziwei-widget duplicate-render fix already shipped (merged PR #24) and the cross-system "tổng quan" content-structure proposal is an explicitly separate, not-yet-started spec.
- **Ambiguity check:** the TTL value (10 minutes) and the exact 63-province coordinate source are the only two figures not yet pinned to a specific citation; both are called out above rather than presented as settled facts.

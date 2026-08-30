# Birth/casting details confirmation handshake Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the trust-based `confirmedBirthDetails`/`confirmedCastingDetails` booleans on `generate_personal_profile` and `cast_liuyao` with a two-call confirm-then-calculate token handshake, add a bundled offline Vietnam place lookup so apparent-solar time is practically reachable from just a province/city name, and tighten the date/time/place clarification rules the calling model must follow.

**Architecture:** Two new pure modules (`src/time/confirmation-token.ts`, `src/time/place-lookup.ts`) with no MCP/tool dependencies; two new tools (`confirm_birth_details`, `confirm_casting_details`) that produce a Vietnamese-language confirmation summary plus a machine-only token; `generate_personal_profile` and `cast_liuyao` now require that token instead of a boolean and validate it against the current call's own fields before dispatching to the existing calculators (which are unchanged).

**Tech Stack:** TypeScript 5.7, Vitest 3, Cloudflare Workers runtime (`btoa`/`atob`/`TextEncoder`/`TextDecoder` globals, no Node `Buffer`), Zod 3.24, `@js-temporal/polyfill` 0.5.1 (already a dependency, used indirectly via `src/time`).

**Spec:** `docs/superpowers/specs/2026-08-29-birth-details-confirmation-handshake-design.md`

## Global Constraints

- No HMAC secret and no persisted state: the confirmation token is an unkeyed, self-describing base64url encoding of the canonicalized confirmable fields plus an issuance timestamp; validity rests on exact field match plus a TTL, never a signature.
- `confirmationToken` (and its issuance time) must never appear in a confirm tool's visible `content` text — only in `structuredContent`. The human-readable summary text carries no token or expiry mention.
- Token TTL is exactly 10 minutes (`CONFIRMATION_TTL_MINUTES`), defined once in `src/time/confirmation-token.ts` and imported everywhere it is checked.
- The Vietnam place table covers exactly the 63 tỉnh/thành; timezone is uniformly `Asia/Ho_Chi_Minh` (Vietnam is one zone, no DST) — never derived by estimating from longitude. No live/network geocoding is added anywhere in this plan.
- `calculate_liuyao_chart`'s `confirmedQuestion` and `cast_liuyao`'s own `confirmedQuestion` are unrelated to this change and stay exactly as they are today — only `confirmedBirthDetails` (on `generate_personal_profile`) and `confirmedCastingDetails` (on `cast_liuyao`) are replaced.
- This is an accepted breaking schema change for `generate_personal_profile` and `cast_liuyao` (private beta, no external integrators pinned to the current schema per `docs/private-beta-implementation-status.md`).
- Calculator behavior (`src/calculators/*`) is unchanged by this plan — every task here sits in front of the existing, already-tested calculation path.

---

## File structure

- Create `src/time/confirmation-token.ts`: token payload types, encode/decode, and field-match + TTL validation.
- Create `src/time/place-lookup.ts`: Vietnam place-name normalization and the 63-entry province/city table.
- Create `src/tools/confirm-birth-details.ts`: the `confirm_birth_details` tool handler and schema.
- Create `src/tools/confirm-casting-details.ts`: the `confirm_casting_details` tool handler and schema.
- Modify `src/tools/profile.ts`: swap `confirmedBirthDetails` for `confirmationToken`, validate before calculating.
- Modify `src/tools/liuyao.ts`: swap `confirmedCastingDetails` for `confirmationToken` on `cast_liuyao` only.
- Modify `src/server/create-server.ts`: register the two new tools (no chart-widget `_meta`).
- Modify `src/policies/conversation-policy.ts`: rewrite `BIRTH_CLARIFICATION_RULE`, extend `LIUYAO_CLARIFICATION_RULE`, reword `TIME_BASIS_AND_BOUNDARIES_RULE`.
- Modify `test/profile.test.ts`, `test/liuyao-calculator.test.ts`, `test/mcp-tool-schema.test.ts`, `test/http.test.ts`, `test/e2e-three-systems.test.ts` for the new handshake.
- Modify `docs/architecture.md`, `docs/private-beta-implementation-status.md` to describe the new tools and the breaking change.

### Task 1: Confirmation token module

**Files:**
- Create: `src/time/confirmation-token.ts`
- Create: `test/confirmation-token.test.ts`

**Interfaces:**
- Consumes: `TimeBasis`, `DayBoundaryConvention`, `RepeatedTimeDisambiguation` from `../time/contracts.js`.
- Produces: `BirthConfirmationPayload`, `CastingConfirmationPayload`, `ConfirmationPayload`, `CONFIRMATION_TTL_MINUTES`, `encodeConfirmationToken()`, `decodeConfirmationToken()`, `validateConfirmationToken()`, `ConfirmationValidation`.

- [ ] **Step 1: Write the failing token tests**

```ts
// test/confirmation-token.test.ts
import { describe, expect, it } from "vitest";

import {
  CONFIRMATION_TTL_MINUTES,
  decodeConfirmationToken,
  encodeConfirmationToken,
  validateConfirmationToken,
  type BirthConfirmationPayload,
  type CastingConfirmationPayload,
} from "../src/time/confirmation-token.js";

const birthPayload: BirthConfirmationPayload = {
  kind: "birth",
  system: "ziwei",
  subjectName: "Nguyễn Văn A",
  birthDate: "1991-02-01",
  birthTime: "19:45",
  calendar: "gregorian",
  isLeapMonth: false,
  gender: "M",
  timezone: "Asia/Ho_Chi_Minh",
  longitude: undefined,
  timeBasis: "civil",
  dayBoundaryConvention: "civil-midnight",
  repeatedTimeDisambiguation: undefined,
  place: "Hà Nội",
};

describe("confirmation-token", () => {
  it("round-trips a payload through encode/decode", () => {
    const issuedAt = 1_000_000;
    const token = encodeConfirmationToken(birthPayload, issuedAt);
    const decoded = decodeConfirmationToken(token);
    expect(decoded).toEqual({ payload: birthPayload, issuedAt });
  });

  it("returns null for a malformed token", () => {
    expect(decodeConfirmationToken("not-a-real-token")).toBeNull();
    expect(decodeConfirmationToken("")).toBeNull();
  });

  it("accepts a token within the TTL and rejects one past it", () => {
    const issuedAt = 1_000_000;
    const token = encodeConfirmationToken(birthPayload, issuedAt);
    const withinTtl = validateConfirmationToken(token, birthPayload, CONFIRMATION_TTL_MINUTES, issuedAt + CONFIRMATION_TTL_MINUTES * 60_000 - 1);
    expect(withinTtl).toEqual({ valid: true });
    const pastTtl = validateConfirmationToken(token, birthPayload, CONFIRMATION_TTL_MINUTES, issuedAt + CONFIRMATION_TTL_MINUTES * 60_000 + 1);
    expect(pastTtl).toEqual({ valid: false, reason: "expired" });
  });

  it("rejects a missing token", () => {
    expect(validateConfirmationToken(undefined, birthPayload, CONFIRMATION_TTL_MINUTES, 1_000_000)).toEqual({
      valid: false, reason: "missing",
    });
  });

  it("rejects a malformed token", () => {
    expect(validateConfirmationToken("garbage", birthPayload, CONFIRMATION_TTL_MINUTES, 1_000_000)).toEqual({
      valid: false, reason: "malformed",
    });
  });

  it("detects a field mismatch by name", () => {
    const issuedAt = 1_000_000;
    const token = encodeConfirmationToken(birthPayload, issuedAt);
    const changed: BirthConfirmationPayload = { ...birthPayload, birthTime: "20:00" };
    expect(validateConfirmationToken(token, changed, CONFIRMATION_TTL_MINUTES, issuedAt)).toEqual({
      valid: false, reason: "mismatched:birthTime",
    });
  });

  it("rejects a token whose kind does not match the current payload's kind", () => {
    const issuedAt = 1_000_000;
    const token = encodeConfirmationToken(birthPayload, issuedAt);
    const castingPayload: CastingConfirmationPayload = {
      kind: "casting", castAtLocal: "2026-08-28T22:15:00", timezone: "Asia/Ho_Chi_Minh",
      longitude: undefined, timeBasis: "civil", dayBoundaryConvention: "civil-midnight",
      repeatedTimeDisambiguation: undefined,
    };
    expect(validateConfirmationToken(token, castingPayload, CONFIRMATION_TTL_MINUTES, issuedAt)).toEqual({
      valid: false, reason: "mismatched:kind",
    });
  });
});
```

- [ ] **Step 2: Run the test and verify it fails on the missing module**

Run: `npx vitest run test/confirmation-token.test.ts`
Expected: FAIL — `src/time/confirmation-token.ts` does not exist.

- [ ] **Step 3: Implement the module**

```ts
// src/time/confirmation-token.ts
import type { DayBoundaryConvention, RepeatedTimeDisambiguation, TimeBasis } from "./contracts.js";

export interface BirthConfirmationPayload {
  kind: "birth";
  system: "bazi" | "ziwei";
  subjectName?: string;
  birthDate: string;
  birthTime: string;
  calendar: "gregorian" | "lunar";
  isLeapMonth: boolean;
  gender: "M" | "F";
  timezone: string;
  longitude?: number;
  timeBasis: TimeBasis;
  dayBoundaryConvention: DayBoundaryConvention;
  repeatedTimeDisambiguation?: RepeatedTimeDisambiguation;
  place?: string;
}

export interface CastingConfirmationPayload {
  kind: "casting";
  castAtLocal: string;
  timezone: string;
  longitude?: number;
  timeBasis: TimeBasis;
  dayBoundaryConvention: DayBoundaryConvention;
  repeatedTimeDisambiguation?: RepeatedTimeDisambiguation;
}

export type ConfirmationPayload = BirthConfirmationPayload | CastingConfirmationPayload;

export const CONFIRMATION_TTL_MINUTES = 10;

interface EncodedToken {
  payload: ConfirmationPayload;
  issuedAt: number;
}

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(input: string): string {
  const paddingNeeded = (4 - (input.length % 4)) % 4;
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat(paddingNeeded);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeConfirmationToken(payload: ConfirmationPayload, issuedAt: number): string {
  return toBase64Url(JSON.stringify({ payload, issuedAt }));
}

export function decodeConfirmationToken(token: string): EncodedToken | null {
  try {
    const parsed = JSON.parse(fromBase64Url(token));
    if (
      typeof parsed !== "object" || parsed === null ||
      typeof parsed.issuedAt !== "number" ||
      typeof parsed.payload !== "object" || parsed.payload === null
    ) {
      return null;
    }
    return parsed as EncodedToken;
  } catch {
    return null;
  }
}

export type ConfirmationValidation =
  | { valid: true }
  | { valid: false; reason: "missing" | "malformed" | "expired" | `mismatched:${string}` };

export function validateConfirmationToken(
  token: string | undefined,
  currentPayload: ConfirmationPayload,
  ttlMinutes: number,
  now: number,
): ConfirmationValidation {
  if (!token) return { valid: false, reason: "missing" };
  const decoded = decodeConfirmationToken(token);
  if (!decoded) return { valid: false, reason: "malformed" };
  if (now - decoded.issuedAt > ttlMinutes * 60_000) return { valid: false, reason: "expired" };

  const decodedRecord = decoded.payload as Record<string, unknown>;
  const currentRecord = currentPayload as Record<string, unknown>;
  const allKeys = new Set([...Object.keys(decodedRecord), ...Object.keys(currentRecord)]);
  for (const key of allKeys) {
    if (decodedRecord[key] !== currentRecord[key]) {
      return { valid: false, reason: `mismatched:${key}` };
    }
  }
  return { valid: true };
}
```

- [ ] **Step 4: Run the tests and verify they pass**

Run: `npx vitest run test/confirmation-token.test.ts`
Expected: PASS, all 7 cases.

- [ ] **Step 5: Commit**

```bash
git add src/time/confirmation-token.ts test/confirmation-token.test.ts
git commit -m "feat: add unkeyed confirmation-token codec and validator"
```

### Task 2: Vietnam place lookup module

**Files:**
- Create: `src/time/place-lookup.ts`
- Create: `test/place-lookup.test.ts`

**Interfaces:**
- Consumes: nothing outside this module.
- Produces: `normalizePlaceName()`, `VietnamPlace`, `VIETNAM_PROVINCES`, `PlaceLookupResult`, `lookupVietnamPlace()`.

- [ ] **Step 1: Write the failing lookup tests**

```ts
// test/place-lookup.test.ts
import { describe, expect, it } from "vitest";

import { lookupVietnamPlace, normalizePlaceName, VIETNAM_PROVINCES } from "../src/time/place-lookup.js";

describe("normalizePlaceName", () => {
  it("strips diacritics, case, and extra punctuation the same way for every spelling", () => {
    const variants = ["Hà Nội", "Ha Noi", "hanoi", "HÀ NỘI", "Hà  Nội", "Hà-Nội"];
    const normalized = variants.map(normalizePlaceName);
    expect(new Set(normalized).size).toBe(1);
    expect(normalized[0]).toBe("ha noi");
  });
});

describe("lookupVietnamPlace", () => {
  it("has exactly 63 provinces/cities", () => {
    expect(VIETNAM_PROVINCES).toHaveLength(63);
  });

  it("resolves every listed spelling variant of Hà Nội to the same coordinates", () => {
    for (const variant of ["Hà Nội", "Ha Noi", "hanoi", "HÀ NỘI"]) {
      const result = lookupVietnamPlace(variant);
      expect(result).toMatchObject({ canonicalName: "Hà Nội", timezone: "Asia/Ho_Chi_Minh" });
    }
  });

  it("resolves the Sài Gòn alias to TP. Hồ Chí Minh's coordinates", () => {
    const result = lookupVietnamPlace("Sài Gòn");
    expect(result).toMatchObject({ canonicalName: "TP. Hồ Chí Minh" });
  });

  it("returns null for an unresolvable place", () => {
    expect(lookupVietnamPlace("Atlantis")).toBeNull();
  });

  it("returns null (ambiguous) for a prefix shared by multiple provinces", () => {
    // "Hà" alone is a genuine prefix of Hà Nội, Hà Nam, Hà Tĩnh, and Hà Giang.
    expect(lookupVietnamPlace("Hà")).toBeNull();
  });

  it("marks an exact match differently from a partial match", () => {
    expect(lookupVietnamPlace("Đà Nẵng")).toMatchObject({ matchType: "exact" });
    expect(lookupVietnamPlace("Đà Nẵng, Việt Nam")).toMatchObject({ matchType: "partial", canonicalName: "Đà Nẵng" });
  });
});
```

- [ ] **Step 2: Run the test and verify it fails on the missing module**

Run: `npx vitest run test/place-lookup.test.ts`
Expected: FAIL — `src/time/place-lookup.ts` does not exist.

- [ ] **Step 3: Implement the module**

```ts
// src/time/place-lookup.ts

/** NFD-normalize, strip combining diacritical marks, lowercase, collapse whitespace/punctuation. */
export function normalizePlaceName(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export interface VietnamPlace {
  canonicalName: string;
  lat: number;
  lon: number;
}

/**
 * 63 tỉnh/thành, administrative-center coordinates (city-level precision —
 * disclosed as an approximation to the user in confirm_birth_details /
 * confirm_casting_details, never applied silently). Spot-check a sample
 * against a public source before relying on this table further; these
 * values come from general geographic knowledge, not a single cited survey.
 */
export const VIETNAM_PROVINCES: readonly VietnamPlace[] = [
  { canonicalName: "Hà Nội", lat: 21.0285, lon: 105.8542 },
  { canonicalName: "TP. Hồ Chí Minh", lat: 10.7769, lon: 106.7009 },
  { canonicalName: "Hải Phòng", lat: 20.8449, lon: 106.6881 },
  { canonicalName: "Đà Nẵng", lat: 16.0544, lon: 108.2022 },
  { canonicalName: "Cần Thơ", lat: 10.0452, lon: 105.7469 },
  { canonicalName: "An Giang", lat: 10.3860, lon: 105.4351 },
  { canonicalName: "Bà Rịa - Vũng Tàu", lat: 10.5030, lon: 107.1671 },
  { canonicalName: "Bạc Liêu", lat: 9.2941, lon: 105.7278 },
  { canonicalName: "Bắc Giang", lat: 21.2731, lon: 106.1946 },
  { canonicalName: "Bắc Kạn", lat: 22.1470, lon: 105.8348 },
  { canonicalName: "Bắc Ninh", lat: 21.1861, lon: 106.0763 },
  { canonicalName: "Bến Tre", lat: 10.2433, lon: 106.3756 },
  { canonicalName: "Bình Định", lat: 13.7830, lon: 109.2196 },
  { canonicalName: "Bình Dương", lat: 10.9804, lon: 106.6519 },
  { canonicalName: "Bình Phước", lat: 11.5364, lon: 106.9013 },
  { canonicalName: "Bình Thuận", lat: 10.9289, lon: 108.1022 },
  { canonicalName: "Cà Mau", lat: 9.1769, lon: 105.1524 },
  { canonicalName: "Cao Bằng", lat: 22.6666, lon: 106.2639 },
  { canonicalName: "Đắk Lắk", lat: 12.6667, lon: 108.0500 },
  { canonicalName: "Đắk Nông", lat: 12.0045, lon: 107.6877 },
  { canonicalName: "Điện Biên", lat: 21.3856, lon: 103.0169 },
  { canonicalName: "Đồng Nai", lat: 10.9574, lon: 106.8426 },
  { canonicalName: "Đồng Tháp", lat: 10.4593, lon: 105.6318 },
  { canonicalName: "Gia Lai", lat: 13.9833, lon: 108.0000 },
  { canonicalName: "Hà Giang", lat: 22.8025, lon: 104.9784 },
  { canonicalName: "Hà Nam", lat: 20.5417, lon: 105.9139 },
  { canonicalName: "Hà Tĩnh", lat: 18.3559, lon: 105.8877 },
  { canonicalName: "Hải Dương", lat: 20.9373, lon: 106.3145 },
  { canonicalName: "Hậu Giang", lat: 9.7845, lon: 105.4700 },
  { canonicalName: "Hòa Bình", lat: 20.8171, lon: 105.3376 },
  { canonicalName: "Hưng Yên", lat: 20.6464, lon: 106.0512 },
  { canonicalName: "Khánh Hòa", lat: 12.2388, lon: 109.1967 },
  { canonicalName: "Kiên Giang", lat: 10.0125, lon: 105.0808 },
  { canonicalName: "Kon Tum", lat: 14.3545, lon: 108.0076 },
  { canonicalName: "Lai Châu", lat: 22.3964, lon: 103.4703 },
  { canonicalName: "Lâm Đồng", lat: 11.9404, lon: 108.4583 },
  { canonicalName: "Lạng Sơn", lat: 21.8530, lon: 106.7610 },
  { canonicalName: "Lào Cai", lat: 22.4809, lon: 103.9755 },
  { canonicalName: "Long An", lat: 10.5330, lon: 106.4130 },
  { canonicalName: "Nam Định", lat: 20.4341, lon: 106.1675 },
  { canonicalName: "Nghệ An", lat: 18.6733, lon: 105.6922 },
  { canonicalName: "Ninh Bình", lat: 20.2506, lon: 105.9744 },
  { canonicalName: "Ninh Thuận", lat: 11.5674, lon: 108.9899 },
  { canonicalName: "Phú Thọ", lat: 21.3227, lon: 105.4023 },
  { canonicalName: "Phú Yên", lat: 13.0955, lon: 109.2929 },
  { canonicalName: "Quảng Bình", lat: 17.4696, lon: 106.5905 },
  { canonicalName: "Quảng Nam", lat: 15.5736, lon: 108.4740 },
  { canonicalName: "Quảng Ngãi", lat: 15.1214, lon: 108.8044 },
  { canonicalName: "Quảng Ninh", lat: 20.9600, lon: 107.0736 },
  { canonicalName: "Quảng Trị", lat: 16.8163, lon: 107.1004 },
  { canonicalName: "Sóc Trăng", lat: 9.6003, lon: 105.9800 },
  { canonicalName: "Sơn La", lat: 21.3272, lon: 103.9145 },
  { canonicalName: "Tây Ninh", lat: 11.3352, lon: 106.1099 },
  { canonicalName: "Thái Bình", lat: 20.4463, lon: 106.3365 },
  { canonicalName: "Thái Nguyên", lat: 21.5928, lon: 105.8442 },
  { canonicalName: "Thanh Hóa", lat: 19.8067, lon: 105.7852 },
  { canonicalName: "Thừa Thiên Huế", lat: 16.4637, lon: 107.5909 },
  { canonicalName: "Tiền Giang", lat: 10.3600, lon: 106.3600 },
  { canonicalName: "Trà Vinh", lat: 9.9347, lon: 106.3452 },
  { canonicalName: "Tuyên Quang", lat: 21.8237, lon: 105.2280 },
  { canonicalName: "Vĩnh Long", lat: 10.2537, lon: 105.9722 },
  { canonicalName: "Vĩnh Phúc", lat: 21.3089, lon: 105.6049 },
  { canonicalName: "Yên Bái", lat: 21.7229, lon: 104.9111 },
];

/** Colloquial names that are not spelling variants of their canonical entry (normalization alone cannot bridge them). */
const ALIASES: Readonly<Record<string, string>> = {
  "sai gon": "TP. Hồ Chí Minh",
};

export interface PlaceLookupResult extends VietnamPlace {
  timezone: "Asia/Ho_Chi_Minh";
  matchType: "exact" | "partial";
}

function toResult(place: VietnamPlace, matchType: "exact" | "partial"): PlaceLookupResult {
  return { ...place, timezone: "Asia/Ho_Chi_Minh", matchType };
}

export function lookupVietnamPlace(input: string): PlaceLookupResult | null {
  const normalizedInput = normalizePlaceName(input);
  if (!normalizedInput) return null;

  const aliasTarget = ALIASES[normalizedInput];
  if (aliasTarget) {
    const place = VIETNAM_PROVINCES.find((candidate) => candidate.canonicalName === aliasTarget);
    if (place) return toResult(place, "exact");
  }

  for (const place of VIETNAM_PROVINCES) {
    if (normalizePlaceName(place.canonicalName) === normalizedInput) return toResult(place, "exact");
  }

  const partialMatches = VIETNAM_PROVINCES.filter((place) => {
    const normalizedName = normalizePlaceName(place.canonicalName);
    return normalizedName.includes(normalizedInput) || normalizedInput.includes(normalizedName);
  });
  if (partialMatches.length === 1) return toResult(partialMatches[0]!, "partial");

  return null;
}
```

- [ ] **Step 4: Run the tests and verify they pass**

Run: `npx vitest run test/place-lookup.test.ts`
Expected: PASS, all cases including the 63-entry count.

- [ ] **Step 5: Commit**

```bash
git add src/time/place-lookup.ts test/place-lookup.test.ts
git commit -m "feat: add offline Vietnam province/city place lookup"
```

### Task 3: `confirm_birth_details` tool

**Files:**
- Create: `src/tools/confirm-birth-details.ts`
- Create: `test/confirm-birth-details.test.ts`

**Interfaces:**
- Consumes: `encodeConfirmationToken()`, `BirthConfirmationPayload` (Task 1); `lookupVietnamPlace()` (Task 2); `resolveBirthCivilDateTime()` (`../time/birth-civil-time.js`, existing); `normalizeSolarTime()` (`../time/solar-time-normalizer.js`, existing); `timezoneField`, `longitudeField`, `timeBasisField`, `dayBoundaryConventionField`, `repeatedTimeDisambiguationField` (`./time-input.js`, existing).
- Produces: `confirmBirthDetailsInputSchema`, `ConfirmBirthDetailsInput`, `confirmBirthDetails()`.

- [ ] **Step 1: Write the failing tests**

```ts
// test/confirm-birth-details.test.ts
import { describe, expect, it } from "vitest";

import { confirmBirthDetails } from "../src/tools/confirm-birth-details.js";
import { decodeConfirmationToken } from "../src/time/confirmation-token.js";

describe("confirmBirthDetails", () => {
  it("returns a Vietnamese summary and a token with no token/expiry text leaked into content", () => {
    const result = confirmBirthDetails({
      system: "bazi", birthDate: "1990-01-01", birthTime: "08:00", timezone: "Asia/Ho_Chi_Minh", gender: "M",
    });
    expect(result.isError).toBeUndefined();
    const text = result.content[0]!.text;
    expect(text).toContain("Ngày giờ sinh");
    expect(text).not.toMatch(/token/i);
    const structured = result.structuredContent as { confirmationToken: string };
    expect(typeof structured.confirmationToken).toBe("string");
    expect(decodeConfirmationToken(structured.confirmationToken)).not.toBeNull();
  });

  it("resolves timezone and longitude from a recognized Vietnamese place when timezone is omitted", () => {
    const result = confirmBirthDetails({
      system: "ziwei", birthDate: "1991-02-01", birthTime: "19:45", place: "Hà Nội", gender: "M",
    });
    expect(result.isError).toBeUndefined();
    const structured = result.structuredContent as { resolvedFields: { timezone: string; longitude?: number } };
    expect(structured.resolvedFields).toMatchObject({ timezone: "Asia/Ho_Chi_Minh", longitude: 105.8542 });
    expect(result.content[0]!.text).toContain("Kinh độ ước tính theo trung tâm hành chính Hà Nội");
  });

  it("recommends apparent-solar and previews both bases when a longitude is available", () => {
    const result = confirmBirthDetails({
      system: "bazi", birthDate: "1991-02-01", birthTime: "19:45", place: "Hà Nội", gender: "M",
    });
    const text = result.content[0]!.text;
    expect(text).toContain("Giờ mặt trời thực");
    expect(text).toContain("Giờ dân sự");
  });

  it("errors clearly when neither timezone nor a resolvable place is supplied", () => {
    const result = confirmBirthDetails({
      system: "bazi", birthDate: "1990-01-01", birthTime: "08:00", gender: "M",
    });
    expect(result.isError).toBe(true);
    expect(result.content[0]!.text).toContain("múi giờ IANA");
  });

  it("errors clearly when the place is not in the Vietnam table and no timezone is supplied", () => {
    const result = confirmBirthDetails({
      system: "bazi", birthDate: "1990-01-01", birthTime: "08:00", place: "Atlantis", gender: "M",
    });
    expect(result.isError).toBe(true);
  });
});
```

- [ ] **Step 2: Run the test and verify it fails on the missing module**

Run: `npx vitest run test/confirm-birth-details.test.ts`
Expected: FAIL — `src/tools/confirm-birth-details.ts` does not exist.

- [ ] **Step 3: Implement the tool**

```ts
// src/tools/confirm-birth-details.ts
import { z } from "zod";

import type { DayBoundaryConvention, RepeatedTimeDisambiguation, TimeBasis } from "../time/contracts.js";
import { encodeConfirmationToken, type BirthConfirmationPayload } from "../time/confirmation-token.js";
import { resolveBirthCivilDateTime } from "../time/birth-civil-time.js";
import { lookupVietnamPlace } from "../time/place-lookup.js";
import { normalizeSolarTime } from "../time/solar-time-normalizer.js";
import {
  dayBoundaryConventionField,
  longitudeField,
  repeatedTimeDisambiguationField,
  timeBasisField,
  timezoneField,
} from "./time-input.js";

export const confirmBirthDetailsInputSchema = {
  system: z.enum(["bazi", "ziwei"]).describe("Traditional system this confirmation is for: bazi or ziwei."),
  subjectName: z.string().trim().min(1).max(120).optional().describe("Name of the chart subject as stated in this conversation; omit when the user did not provide one."),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("Confirmed birth date in unambiguous YYYY-MM-DD form; validation uses the selected calendar."),
  birthTime: z.string().time().describe("Confirmed local birth time in 24-hour HH:MM format."),
  timezone: timezoneField.optional().describe("Confirmed IANA timezone. Omit only when place resolves to a known Vietnamese province/city."),
  place: z.string().trim().min(1).max(120).optional().describe("Birthplace exactly as the user stated it; used to resolve timezone/longitude when timezone is omitted."),
  calendar: z.enum(["gregorian", "lunar"]).default("gregorian").describe("Calendar used for the supplied date."),
  isLeapMonth: z.boolean().default(false).describe("Set true only for a leap lunar month."),
  gender: z.enum(["M", "F"]).describe("Gender used by the traditional Bazi life-cycle convention."),
  longitude: longitudeField,
  timeBasis: timeBasisField,
  dayBoundaryConvention: dayBoundaryConventionField,
  repeatedTimeDisambiguation: repeatedTimeDisambiguationField,
};

export type ConfirmBirthDetailsInput = {
  system: "bazi" | "ziwei";
  subjectName?: string;
  birthDate: string;
  birthTime: string;
  timezone?: string;
  place?: string;
  calendar?: "gregorian" | "lunar";
  isLeapMonth?: boolean;
  gender: "M" | "F";
  longitude?: number;
  timeBasis?: TimeBasis;
  dayBoundaryConvention?: DayBoundaryConvention;
  repeatedTimeDisambiguation?: RepeatedTimeDisambiguation;
};

export function confirmBirthDetails(input: ConfirmBirthDetailsInput) {
  let resolvedTimezone = input.timezone;
  let resolvedLongitude = input.longitude;
  let placeNote: string | null = null;

  if (input.place) {
    const looked = lookupVietnamPlace(input.place);
    if (looked) {
      if (!resolvedTimezone) resolvedTimezone = looked.timezone;
      if (resolvedLongitude === undefined) resolvedLongitude = looked.lon;
      placeNote = `Kinh độ ước tính theo trung tâm hành chính ${looked.canonicalName} (${looked.matchType === "exact" ? "khớp chính xác" : "khớp gần đúng"} với "${input.place}").`;
    }
  }

  if (!resolvedTimezone) {
    return {
      content: [{
        type: "text" as const,
        text: `Cần biết múi giờ IANA (ví dụ Asia/Ho_Chi_Minh) hoặc một tỉnh/thành Việt Nam nhận diện được cho nơi sinh "${input.place ?? "(chưa cung cấp)"}" trước khi xác nhận.`,
      }],
      isError: true,
    };
  }

  const calendar = input.calendar ?? "gregorian";
  const isLeapMonth = input.isLeapMonth ?? false;

  let civilAudit;
  try {
    const civil = resolveBirthCivilDateTime({
      birthDate: input.birthDate, birthTime: input.birthTime, calendar, isLeapMonth, timezone: resolvedTimezone,
    });
    civilAudit = normalizeSolarTime({ civilDateTime: civil, timezone: resolvedTimezone, timeBasis: "civil" });

    var apparentAudit = resolvedLongitude === undefined ? null : normalizeSolarTime({
      civilDateTime: civil, timezone: resolvedTimezone, longitude: resolvedLongitude, timeBasis: "apparent-solar",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Không thể chuẩn hoá thời gian sinh.";
    return { content: [{ type: "text" as const, text: message }], isError: true };
  }

  const lines: string[] = [
    "Trước khi lập lá số, xác nhận lại với bạn:",
    `- Họ tên: ${input.subjectName ?? "chưa có tên"}`,
    `- Giới tính: ${input.gender === "M" ? "Nam" : "Nữ"}`,
    `- Ngày giờ sinh: ${input.birthDate} ${input.birthTime} (${calendar === "lunar" ? `âm lịch${isLeapMonth ? ", tháng nhuận" : ""}` : "dương lịch"})`,
    `- Nơi sinh: ${input.place ?? "chưa cung cấp"}`,
    `- Múi giờ: ${resolvedTimezone}${placeNote ? " — " + placeNote : ""}`,
    `- Giờ dân sự (civil): ${civilAudit.correctedLocalDateTime}`,
  ];
  if (apparentAudit) {
    lines.push(
      `- Giờ mặt trời thực (apparent-solar, kinh độ ${resolvedLongitude}°): ${apparentAudit.correctedLocalDateTime} — chính xác hơn theo vị trí mặt trời tại nơi sinh, vì giờ Tý/Sửu... trong Bát Tự/Tử Vi cổ điển vốn dựa trên giờ mặt trời địa phương.`,
      apparentAudit.crossedCivilDate || apparentAudit.changedHourBranch
        ? "⚠️ Hiệu chỉnh này đổi cả ngày hoặc canh giờ so với giờ dân sự — cần xác nhận rõ bạn muốn dùng giờ nào."
        : "Sai lệch nhỏ, không đổi canh giờ, nhưng bạn vẫn có thể chọn giờ dân sự nếu muốn.",
    );
  }
  lines.push("Thông tin trên đã đúng chưa, và bạn muốn dùng giờ dân sự hay giờ mặt trời thực?");

  const payload: BirthConfirmationPayload = {
    kind: "birth",
    system: input.system,
    subjectName: input.subjectName,
    birthDate: input.birthDate,
    birthTime: input.birthTime,
    calendar,
    isLeapMonth,
    gender: input.gender,
    timezone: resolvedTimezone,
    longitude: resolvedLongitude,
    timeBasis: input.timeBasis ?? "civil",
    dayBoundaryConvention: input.dayBoundaryConvention ?? "civil-midnight",
    repeatedTimeDisambiguation: input.repeatedTimeDisambiguation,
    place: input.place,
  };

  return {
    content: [{ type: "text" as const, text: lines.join("\n") }],
    structuredContent: {
      confirmationToken: encodeConfirmationToken(payload, Date.now()),
      resolvedFields: { timezone: resolvedTimezone, longitude: resolvedLongitude },
    },
  };
}
```

- [ ] **Step 4: Run the tests and verify they pass**

Run: `npx vitest run test/confirm-birth-details.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/tools/confirm-birth-details.ts test/confirm-birth-details.test.ts
git commit -m "feat: add confirm_birth_details tool"
```

### Task 4: `confirm_casting_details` tool

**Files:**
- Create: `src/tools/confirm-casting-details.ts`
- Create: `test/confirm-casting-details.test.ts`

**Interfaces:**
- Consumes: `encodeConfirmationToken()`, `CastingConfirmationPayload` (Task 1); `lookupVietnamPlace()` (Task 2); `parseLocalDateTime()`, `normalizeSolarTime()` (`../time/solar-time-normalizer.js`, existing); shared time fields (`./time-input.js`, existing).
- Produces: `confirmCastingDetailsInputSchema`, `ConfirmCastingDetailsInput`, `confirmCastingDetails()`.

- [ ] **Step 1: Write the failing tests**

```ts
// test/confirm-casting-details.test.ts
import { describe, expect, it } from "vitest";

import { confirmCastingDetails } from "../src/tools/confirm-casting-details.js";
import { decodeConfirmationToken } from "../src/time/confirmation-token.js";

describe("confirmCastingDetails", () => {
  it("returns a Vietnamese summary and a token with no token/expiry text leaked into content", () => {
    const result = confirmCastingDetails({ castAtLocal: "2026-08-28T22:15:00", timezone: "Asia/Ho_Chi_Minh" });
    expect(result.isError).toBeUndefined();
    const text = result.content[0]!.text;
    expect(text).toContain("Thời điểm gieo quẻ");
    expect(text).not.toMatch(/token/i);
    const structured = result.structuredContent as { confirmationToken: string };
    expect(decodeConfirmationToken(structured.confirmationToken)).not.toBeNull();
  });

  it("resolves timezone and longitude from a recognized Vietnamese place when timezone is omitted", () => {
    const result = confirmCastingDetails({ castAtLocal: "2026-08-28T22:15:00", place: "Đà Nẵng" });
    expect(result.isError).toBeUndefined();
    const structured = result.structuredContent as { resolvedFields: { timezone: string; longitude?: number } };
    expect(structured.resolvedFields).toMatchObject({ timezone: "Asia/Ho_Chi_Minh", longitude: 108.2022 });
  });

  it("states the casting-time audit does not add Na Jia or calendrical features", () => {
    const result = confirmCastingDetails({ castAtLocal: "2026-08-28T22:15:00", timezone: "Asia/Ho_Chi_Minh" });
    expect(result.content[0]!.text).toContain("không tính Nạp Giáp");
  });

  it("errors clearly when neither timezone nor a resolvable place is supplied", () => {
    const result = confirmCastingDetails({ castAtLocal: "2026-08-28T22:15:00" });
    expect(result.isError).toBe(true);
    expect(result.content[0]!.text).toContain("múi giờ IANA");
  });

  it("errors clearly on an invalid castAtLocal value", () => {
    const result = confirmCastingDetails({ castAtLocal: "not-a-datetime", timezone: "Asia/Ho_Chi_Minh" });
    expect(result.isError).toBe(true);
  });
});
```

- [ ] **Step 2: Run the test and verify it fails on the missing module**

Run: `npx vitest run test/confirm-casting-details.test.ts`
Expected: FAIL — `src/tools/confirm-casting-details.ts` does not exist.

- [ ] **Step 3: Implement the tool**

```ts
// src/tools/confirm-casting-details.ts
import { z } from "zod";

import type { DayBoundaryConvention, RepeatedTimeDisambiguation, TimeBasis } from "../time/contracts.js";
import { encodeConfirmationToken, type CastingConfirmationPayload } from "../time/confirmation-token.js";
import { lookupVietnamPlace } from "../time/place-lookup.js";
import { normalizeSolarTime, parseLocalDateTime } from "../time/solar-time-normalizer.js";
import {
  dayBoundaryConventionField,
  localDateTimeField,
  longitudeField,
  repeatedTimeDisambiguationField,
  timeBasisField,
  timezoneField,
} from "./time-input.js";

export const confirmCastingDetailsInputSchema = {
  castAtLocal: localDateTimeField,
  timezone: timezoneField.optional().describe("Confirmed IANA timezone. Omit only when place resolves to a known Vietnamese province/city."),
  place: z.string().trim().min(1).max(120).optional().describe("Casting location exactly as the user stated it; used to resolve timezone/longitude when timezone is omitted."),
  longitude: longitudeField,
  timeBasis: timeBasisField,
  dayBoundaryConvention: dayBoundaryConventionField,
  repeatedTimeDisambiguation: repeatedTimeDisambiguationField,
};

export type ConfirmCastingDetailsInput = {
  castAtLocal: string;
  timezone?: string;
  place?: string;
  longitude?: number;
  timeBasis?: TimeBasis;
  dayBoundaryConvention?: DayBoundaryConvention;
  repeatedTimeDisambiguation?: RepeatedTimeDisambiguation;
};

export function confirmCastingDetails(input: ConfirmCastingDetailsInput) {
  let resolvedTimezone = input.timezone;
  let resolvedLongitude = input.longitude;
  let placeNote: string | null = null;

  if (input.place) {
    const looked = lookupVietnamPlace(input.place);
    if (looked) {
      if (!resolvedTimezone) resolvedTimezone = looked.timezone;
      if (resolvedLongitude === undefined) resolvedLongitude = looked.lon;
      placeNote = `Kinh độ ước tính theo trung tâm hành chính ${looked.canonicalName} (${looked.matchType === "exact" ? "khớp chính xác" : "khớp gần đúng"} với "${input.place}").`;
    }
  }

  if (!resolvedTimezone) {
    return {
      content: [{
        type: "text" as const,
        text: `Cần biết múi giờ IANA (ví dụ Asia/Ho_Chi_Minh) hoặc một tỉnh/thành Việt Nam nhận diện được cho địa điểm gieo quẻ "${input.place ?? "(chưa cung cấp)"}" trước khi xác nhận.`,
      }],
      isError: true,
    };
  }

  let civilAudit;
  let apparentAudit;
  try {
    const civil = parseLocalDateTime(input.castAtLocal);
    civilAudit = normalizeSolarTime({ civilDateTime: civil, timezone: resolvedTimezone, timeBasis: "civil" });
    apparentAudit = resolvedLongitude === undefined ? null : normalizeSolarTime({
      civilDateTime: civil, timezone: resolvedTimezone, longitude: resolvedLongitude, timeBasis: "apparent-solar",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Không thể chuẩn hoá thời điểm gieo quẻ.";
    return { content: [{ type: "text" as const, text: message }], isError: true };
  }

  const lines: string[] = [
    "Trước khi gieo quẻ, xác nhận lại với bạn:",
    `- Thời điểm gieo quẻ: ${input.castAtLocal}`,
    `- Địa điểm: ${input.place ?? "chưa cung cấp"}`,
    `- Múi giờ: ${resolvedTimezone}${placeNote ? " — " + placeNote : ""}`,
    `- Giờ dân sự (civil): ${civilAudit.correctedLocalDateTime}`,
  ];
  if (apparentAudit) {
    lines.push(`- Giờ mặt trời thực (apparent-solar, kinh độ ${resolvedLongitude}°): ${apparentAudit.correctedLocalDateTime}.`);
  }
  lines.push("Lưu ý: đây chỉ là bản ghi thời gian gieo quẻ, không tính Nạp Giáp, Lục Thân, Lục Thú, hay Không Vong. Thông tin trên đã đúng chưa?");

  const payload: CastingConfirmationPayload = {
    kind: "casting",
    castAtLocal: input.castAtLocal,
    timezone: resolvedTimezone,
    longitude: resolvedLongitude,
    timeBasis: input.timeBasis ?? "civil",
    dayBoundaryConvention: input.dayBoundaryConvention ?? "civil-midnight",
    repeatedTimeDisambiguation: input.repeatedTimeDisambiguation,
  };

  return {
    content: [{ type: "text" as const, text: lines.join("\n") }],
    structuredContent: {
      confirmationToken: encodeConfirmationToken(payload, Date.now()),
      resolvedFields: { timezone: resolvedTimezone, longitude: resolvedLongitude },
    },
  };
}
```

- [ ] **Step 4: Run the tests and verify they pass**

Run: `npx vitest run test/confirm-casting-details.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/tools/confirm-casting-details.ts test/confirm-casting-details.test.ts
git commit -m "feat: add confirm_casting_details tool"
```

### Task 5: Require `confirmationToken` on `generate_personal_profile`

**Files:**
- Modify: `src/tools/profile.ts`
- Modify: `test/profile.test.ts`

**Interfaces:**
- Consumes: `validateConfirmationToken()`, `CONFIRMATION_TTL_MINUTES`, `BirthConfirmationPayload` (Task 1).
- Produces: `ProfileInput` gains `confirmationToken: string`, loses `confirmedBirthDetails`.

- [ ] **Step 1: Rewrite the failing tests**

Replace the first test in `test/profile.test.ts` (currently `"requires current-conversation confirmation before calculation"`) and every other fixture's `confirmedBirthDetails: true` in that file:

```ts
// test/profile.test.ts — replace the whole file with this content
import { describe, expect, it } from "vitest";

import type { CalculatorPort } from "../src/core/contracts.js";
import { InsightService } from "../src/core/insight-service.js";
import { encodeConfirmationToken, type BirthConfirmationPayload } from "../src/time/confirmation-token.js";
import { generateProfile } from "../src/tools/profile.js";
import { ZiweiCalculator } from "../src/calculators/ziwei-calculator.js";

const calculator: CalculatorPort = {
  async calculate(request) {
    return { system: request.system, rawProfile: { marker: "test" }, assumptions: [] };
  },
};

function tokenFor(payload: BirthConfirmationPayload, issuedAt = Date.now()): string {
  return encodeConfirmationToken(payload, issuedAt);
}

const basePayload: BirthConfirmationPayload = {
  kind: "birth", system: "bazi", birthDate: "1990-01-01", birthTime: "08:00", calendar: "gregorian",
  isLeapMonth: false, gender: "M", timezone: "Asia/Ho_Chi_Minh", longitude: undefined,
  timeBasis: "civil", dayBoundaryConvention: "civil-midnight", repeatedTimeDisambiguation: undefined,
  place: undefined, subjectName: undefined,
};

describe("generateProfile", () => {
  it("rejects a missing confirmationToken before calculation", async () => {
    const result = await generateProfile(new InsightService(calculator), {
      system: "bazi", birthDate: "1990-01-01", birthTime: "08:00", timezone: "Asia/Ho_Chi_Minh", gender: "M",
      confirmationToken: "",
    } as unknown as Parameters<typeof generateProfile>[1]);
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("Confirmation invalid");
  });

  it("rejects a confirmationToken whose fields no longer match the current call", async () => {
    const token = tokenFor(basePayload);
    const result = await generateProfile(new InsightService(calculator), {
      system: "bazi", birthDate: "1990-01-01", birthTime: "09:00", timezone: "Asia/Ho_Chi_Minh", gender: "M",
      confirmationToken: token,
    });
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("mismatched:birthTime");
  });

  it("passes explicit birth details to the calculator boundary when the token matches", async () => {
    const payload: BirthConfirmationPayload = {
      ...basePayload, subjectName: "Nguyen Van A",
    };
    const result = await generateProfile(new InsightService(calculator), {
      system: "bazi", birthDate: "1990-01-01", birthTime: "08:00", timezone: "Asia/Ho_Chi_Minh", gender: "M",
      subjectName: "Nguyen Van A", confirmationToken: tokenFor(payload),
    });

    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toMatchObject({
      system: "bazi", rawProfile: { marker: "test" },
      interpretationPolicy: { subject: "Nguyen Van A", contextScope: "current-conversation-only" },
    });
  });

  it("passes explicit apparent-solar choices to CalculatorPort", async () => {
    let captured: unknown;
    const capturing: CalculatorPort = {
      async calculate(request) {
        captured = request;
        return { system: request.system, rawProfile: {}, assumptions: [] };
      },
    };
    const payload: BirthConfirmationPayload = {
      kind: "birth", system: "ziwei", birthDate: "2026-11-03", birthTime: "23:45", calendar: "gregorian",
      isLeapMonth: false, gender: "F", timezone: "Asia/Ho_Chi_Minh", longitude: 105.8342,
      timeBasis: "apparent-solar", dayBoundaryConvention: "zi-hour-start", repeatedTimeDisambiguation: undefined,
      place: undefined, subjectName: undefined,
    };
    await generateProfile(new InsightService(capturing), {
      system: "ziwei", birthDate: "2026-11-03", birthTime: "23:45", timezone: "Asia/Ho_Chi_Minh",
      longitude: 105.8342, timeBasis: "apparent-solar", dayBoundaryConvention: "zi-hour-start", gender: "F",
      confirmationToken: tokenFor(payload),
    });
    expect(captured).toMatchObject({
      birth: { timeBasis: "apparent-solar", dayBoundaryConvention: "zi-hour-start", repeatedTimeDisambiguation: undefined },
    });
  });

  it("rejects apparent solar time without longitude", async () => {
    const payload: BirthConfirmationPayload = {
      ...basePayload, timeBasis: "apparent-solar", longitude: undefined,
    };
    const result = await generateProfile(new InsightService(calculator), {
      system: "bazi", birthDate: "1990-01-01", birthTime: "08:00", timezone: "Asia/Ho_Chi_Minh",
      timeBasis: "apparent-solar", dayBoundaryConvention: "civil-midnight", gender: "M",
      confirmationToken: tokenFor(payload),
    });
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("longitude is required for apparent-solar");
  });

  it("attaches an evidence-addressable brief only to Ziwei output", async () => {
    const payload: BirthConfirmationPayload = {
      kind: "birth", system: "ziwei", birthDate: "1991-02-01", birthTime: "19:45", calendar: "gregorian",
      isLeapMonth: false, gender: "M", timezone: "Asia/Ho_Chi_Minh", longitude: undefined,
      timeBasis: "civil", dayBoundaryConvention: "civil-midnight", repeatedTimeDisambiguation: undefined,
      place: undefined, subjectName: "Nguyễn Văn A",
    };
    const result = await generateProfile(new InsightService(new ZiweiCalculator()), {
      system: "ziwei", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh",
      gender: "M", subjectName: "Nguyễn Văn A", confirmationToken: tokenFor(payload),
    });
    expect(result.structuredContent).toMatchObject({
      interpretationBrief: {
        subjectLabel: "Nguyễn Văn A", contextScope: "current-conversation-only", requiredActionCount: 3,
        requiredDomains: ["life", "career", "wealth", "relationship", "health"],
      },
    });
  });

  it("attaches a translated, grid-positioned view model to Ziwei output for immediate widget rendering", async () => {
    const payload: BirthConfirmationPayload = {
      kind: "birth", system: "ziwei", birthDate: "1991-02-01", birthTime: "19:45", calendar: "gregorian",
      isLeapMonth: false, gender: "M", timezone: "Asia/Ho_Chi_Minh", longitude: undefined,
      timeBasis: "civil", dayBoundaryConvention: "civil-midnight", repeatedTimeDisambiguation: undefined,
      place: undefined, subjectName: "Nguyễn Văn A",
    };
    const result = await generateProfile(new InsightService(new ZiweiCalculator()), {
      system: "ziwei", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh",
      gender: "M", subjectName: "Nguyễn Văn A", confirmationToken: tokenFor(payload),
    });
    expect(result.structuredContent).toMatchObject({ viewModel: { kind: "ziwei-view-model", subject: { label: "Nguyễn Văn A" } } });
    expect((result.structuredContent as { viewModel: { palaces: unknown[] } }).viewModel.palaces).toHaveLength(12);
  });

  it("never fails the profile call if view-model construction cannot handle the calculator output", async () => {
    const brokenCalculator: CalculatorPort = {
      async calculate(request) {
        return { system: request.system, rawProfile: { not: "a valid ziwei profile" }, assumptions: [] };
      },
    };
    const payload: BirthConfirmationPayload = {
      kind: "birth", system: "ziwei", birthDate: "1991-02-01", birthTime: "19:45", calendar: "gregorian",
      isLeapMonth: false, gender: "M", timezone: "Asia/Ho_Chi_Minh", longitude: undefined,
      timeBasis: "civil", dayBoundaryConvention: "civil-midnight", repeatedTimeDisambiguation: undefined,
      place: undefined, subjectName: undefined,
    };
    const result = await generateProfile(new InsightService(brokenCalculator), {
      system: "ziwei", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh",
      gender: "M", confirmationToken: tokenFor(payload),
    });
    expect(result.isError).toBeUndefined();
    expect((result.structuredContent as { viewModel?: unknown }).viewModel).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run the tests and verify they fail**

Run: `npx vitest run test/profile.test.ts`
Expected: FAIL — `generateProfile` still expects `confirmedBirthDetails`, not `confirmationToken`.

- [ ] **Step 3: Update `src/tools/profile.ts`**

```ts
// src/tools/profile.ts
import { z } from "zod";

import type { InsightSystem } from "../core/contracts.js";
import type { InsightService } from "../core/insight-service.js";
import { interpretationPolicy } from "../policies/conversation-policy.js";
import { createZiweiInterpretationBrief } from "../interpretation/ziwei-brief.js";
import { createZiweiViewModel } from "../presentation/ziwei-view-model.js";
import { CONFIRMATION_TTL_MINUTES, validateConfirmationToken, type BirthConfirmationPayload } from "../time/confirmation-token.js";
import type { DayBoundaryConvention, RepeatedTimeDisambiguation, TimeBasis } from "../time/contracts.js";
import {
  dayBoundaryConventionField,
  longitudeField,
  repeatedTimeDisambiguationField,
  timeBasisField,
  timezoneField,
  validateSolarTimeSelection,
} from "./time-input.js";

export const profileInputSchema = {
  system: z.enum(["bazi", "ziwei"]).describe("Traditional system to calculate: bazi or ziwei."),
  subjectName: z.string().trim().min(1).max(120).optional().describe("Name of the chart subject as stated in this conversation; omit when the user did not provide one."),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("Confirmed birth date in unambiguous YYYY-MM-DD form; validation uses the selected calendar."),
  birthTime: z.string().time().describe("Confirmed local birth time in 24-hour HH:MM format."),
  timezone: timezoneField,
  place: z.string().trim().min(1).max(120).optional().describe("Birthplace, only when it materially affects the calculator."),
  calendar: z.enum(["gregorian", "lunar"]).default("gregorian").describe("Calendar used for the supplied date."),
  isLeapMonth: z.boolean().default(false).describe("Set true only for a leap lunar month."),
  gender: z.enum(["M", "F"]).describe("Gender used by the traditional Bazi life-cycle convention."),
  longitude: longitudeField,
  timeBasis: timeBasisField,
  dayBoundaryConvention: dayBoundaryConventionField,
  repeatedTimeDisambiguation: repeatedTimeDisambiguationField,
  confirmationToken: z.string().min(1).describe("Token returned by confirm_birth_details for this exact subject and field set. Call confirm_birth_details first, relay its summary to the user, and only pass the token here once the user agrees; never invent, reuse from a different subject, or guess one."),
};

export type ProfileInput = {
  system: Exclude<InsightSystem, "liuyao">;
  subjectName?: string;
  birthDate: string;
  birthTime: string;
  timezone: string;
  place?: string;
  calendar?: "gregorian" | "lunar";
  isLeapMonth?: boolean;
  gender: "M" | "F";
  longitude?: number;
  timeBasis?: TimeBasis;
  dayBoundaryConvention?: DayBoundaryConvention;
  repeatedTimeDisambiguation?: RepeatedTimeDisambiguation;
  confirmationToken: string;
};

/** A malformed calculator payload must not fail the primary profile result; this is presentation, not the tool contract. */
function safeZiweiExtra<T>(build: () => T): T | undefined {
  try {
    return build();
  } catch {
    return undefined;
  }
}

export async function generateProfile(service: InsightService, input: ProfileInput) {
  const payload: BirthConfirmationPayload = {
    kind: "birth",
    system: input.system,
    subjectName: input.subjectName,
    birthDate: input.birthDate,
    birthTime: input.birthTime,
    calendar: input.calendar ?? "gregorian",
    isLeapMonth: input.isLeapMonth ?? false,
    gender: input.gender,
    timezone: input.timezone,
    longitude: input.longitude,
    timeBasis: input.timeBasis ?? "civil",
    dayBoundaryConvention: input.dayBoundaryConvention ?? "civil-midnight",
    repeatedTimeDisambiguation: input.repeatedTimeDisambiguation,
    place: input.place,
  };
  const validation = validateConfirmationToken(input.confirmationToken, payload, CONFIRMATION_TTL_MINUTES, Date.now());
  if (!validation.valid) {
    return {
      content: [{ type: "text" as const, text: `Confirmation invalid (${validation.reason}). Call confirm_birth_details with the current birth details, relay its summary to the user, and pass the token it returns.` }],
      isError: true,
    };
  }
  if (!input.timezone) {
    return {
      content: [{ type: "text" as const, text: "Please provide an IANA timezone when supplying a birth time." }],
      isError: true,
    };
  }
  const solarTimeError = validateSolarTimeSelection(input);
  if (solarTimeError) {
    return { content: [{ type: "text" as const, text: solarTimeError }], isError: true };
  }

  try {
    const result = await service.getProfile({
      system: input.system,
      birth: {
        subjectName: input.subjectName,
        birthDate: input.birthDate,
        birthTime: input.birthTime,
        timezone: input.timezone,
        place: input.place,
        calendar: input.calendar ?? "gregorian",
        isLeapMonth: input.isLeapMonth ?? false,
        gender: input.gender,
        longitude: input.longitude,
        timeBasis: input.timeBasis ?? "civil",
        dayBoundaryConvention: input.dayBoundaryConvention ?? "civil-midnight",
        repeatedTimeDisambiguation: input.repeatedTimeDisambiguation,
      },
    });
    const enrichedResult = {
      ...result,
      interpretationPolicy: interpretationPolicy(input.system, input.subjectName),
      ...(input.system === "ziwei" ? {
        interpretationBrief: safeZiweiExtra(() => createZiweiInterpretationBrief(result.rawProfile, input.subjectName)),
        viewModel: safeZiweiExtra(() => createZiweiViewModel(result.rawProfile)),
      } : {}),
    };

    return {
      content: [{ type: "text" as const, text: JSON.stringify(enrichedResult) }],
      structuredContent: enrichedResult,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to calculate the requested profile.";
    return { content: [{ type: "text" as const, text: message }], isError: true };
  }
}
```

- [ ] **Step 4: Run the tests and verify they pass**

Run: `npx vitest run test/profile.test.ts`
Expected: PASS.

- [ ] **Step 5: Run the full local build to catch downstream type errors**

Run: `npm run build`
Expected: FAIL, listing every other call site still passing `confirmedBirthDetails` (Tasks 7-8 fix these). This is expected at this point in the plan — do not attempt to fix them yet.

- [ ] **Step 6: Commit**

```bash
git add src/tools/profile.ts test/profile.test.ts
git commit -m "feat: require confirmationToken on generate_personal_profile"
```

### Task 6: Require `confirmationToken` on `cast_liuyao`

**Files:**
- Modify: `src/tools/liuyao.ts`
- Modify: `test/liuyao-calculator.test.ts`

**Interfaces:**
- Consumes: `validateConfirmationToken()`, `CONFIRMATION_TTL_MINUTES`, `CastingConfirmationPayload` (Task 1).
- Produces: `RandomLiuyaoToolInput`'s casting-time member gains `confirmationToken: string`, loses `confirmedCastingDetails`. `calculateLiuyao`/`calculate_liuyao_chart` are unchanged.

- [ ] **Step 1: Update the failing tests**

In `test/liuyao-calculator.test.ts`, replace the `describe("castLiuyao", ...)` block (lines 68-135) with:

```ts
import { encodeConfirmationToken, type CastingConfirmationPayload } from "../src/time/confirmation-token.js";

function castingToken(overrides: Partial<CastingConfirmationPayload> = {}): string {
  const payload: CastingConfirmationPayload = {
    kind: "casting", castAtLocal: "2026-08-28T22:15:00", timezone: "Asia/Ho_Chi_Minh",
    longitude: undefined, timeBasis: "civil", dayBoundaryConvention: "civil-midnight",
    repeatedTimeDisambiguation: undefined, ...overrides,
  };
  return encodeConfirmationToken(payload, Date.now());
}

describe("castLiuyao", () => {
  it("rejects a missing confirmationToken before consuming randomness", async () => {
    let calls = 0;
    const result = await castLiuyaoWithRandom({
      question: "How should I approach this meeting?", castAtLocal: "2026-08-28T22:15:00",
      timezone: "Asia/Ho_Chi_Minh", confirmedQuestion: true, confirmationToken: "",
    } as unknown as Parameters<typeof castLiuyaoWithRandom>[0], {
      getRandomValues(array) { calls += 1; return array; },
    });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("Confirmation invalid");
    expect(calls).toBe(0);
  });

  it("rejects a confirmationToken whose fields no longer match the current call", async () => {
    const token = castingToken();
    const result = await castLiuyaoWithRandom({
      question: "How should I approach this meeting?", castAtLocal: "2026-08-28T23:00:00",
      timezone: "Asia/Ho_Chi_Minh", confirmedQuestion: true, confirmationToken: token,
    }, { getRandomValues(array) { return array; } });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("mismatched:castAtLocal");
  });

  it("casts three virtual coins for each line and records the method", async () => {
    let calls = 0;
    const token = castingToken({
      longitude: 106.6297, timeBasis: "apparent-solar", dayBoundaryConvention: "civil-midnight",
    });
    const result = await castLiuyaoWithRandom({
      question: "How should I approach this meeting?",
      subjectName: "Nguyen Van A",
      castAtLocal: "2026-08-28T22:15:00",
      timezone: "Asia/Ho_Chi_Minh",
      longitude: 106.6297,
      timeBasis: "apparent-solar",
      dayBoundaryConvention: "civil-midnight",
      confirmedQuestion: true,
      confirmationToken: token,
    }, {
      getRandomValues(array) {
        array.set(calls++ % 2 === 0 ? [0, 0, 0] : [1, 1, 1]);
        return array;
      },
    });
    expect(calls).toBe(6);
    expect(result.structuredContent).toMatchObject({
      castingMethod: "three-coins:web-crypto",
      rawProfile: { changingLines: [1, 2, 3, 4, 5, 6], castingTime: { calendricalFeaturesApplied: false } },
      interpretationPolicy: { subject: "Nguyen Van A", contextScope: "current-conversation-only" },
    });
  });

  it("rejects a partial manual casting-time selection", async () => {
    const result = await calculateLiuyao({
      lines: [7, 7, 7, 7, 7, 7], question: "What should I reflect on?",
      castAtLocal: "2026-08-28T22:15:00", confirmedQuestion: true,
    });
    expect(result).toMatchObject({ isError: true });
    expect(result.content[0].text).toContain("castAtLocal and timezone");
  });

  it("rejects a solar manual casting-time selection without longitude", async () => {
    const result = await calculateLiuyao({
      lines: [7, 7, 7, 7, 7, 7], question: "What should I reflect on?",
      castAtLocal: "2026-08-28T22:15:00", timezone: "Asia/Ho_Chi_Minh", timeBasis: "apparent-solar",
      confirmedQuestion: true,
    });
    expect(result).toMatchObject({ isError: true });
    expect(result.content[0].text).toContain("longitude is required for apparent-solar");
  });
});
```

- [ ] **Step 2: Run the tests and verify they fail**

Run: `npx vitest run test/liuyao-calculator.test.ts`
Expected: FAIL — `castLiuyaoWithRandom` still expects `confirmedCastingDetails`.

- [ ] **Step 3: Update `src/tools/liuyao.ts`**

Replace lines 1-47 (imports, schemas) and 62-98 (types, `castLiuyaoWithRandom`) as follows — everything else in the file (`castLiuyao`, `calculateLiuyao`) is unchanged:

```ts
import { z } from "zod";

import { LiuyaoCalculator } from "../calculators/liuyao-calculator.js";
import type { LiuyaoLineValue } from "../core/contracts.js";
import { interpretationPolicy } from "../policies/conversation-policy.js";
import { CONFIRMATION_TTL_MINUTES, validateConfirmationToken, type CastingConfirmationPayload } from "../time/confirmation-token.js";
import type { DayBoundaryConvention, RepeatedTimeDisambiguation, TimeBasis } from "../time/contracts.js";
import {
  dayBoundaryConventionField,
  localDateTimeField,
  longitudeField,
  repeatedTimeDisambiguationField,
  timeBasisField,
  timezoneField,
  validateSolarTimeSelection,
} from "./time-input.js";

const lineValue = z.union([z.literal(6), z.literal(7), z.literal(8), z.literal(9)]);
const sixLines = z.array(lineValue).length(6);

export const liuyaoInputSchema = {
  lines: sixLines.describe("Six coin-method line values, bottom line first: 6, 7, 8, or 9."),
  question: z.string().trim().min(1).max(500).describe("One concrete, confirmed reflection question for this chart."),
  subjectName: z.string().trim().min(1).max(120).optional().describe("Name of the question subject as stated in this conversation; omit when no name was supplied."),
  confirmedQuestion: z.boolean().describe("Required confirmation flag. Send true once the question, subject, situation, and relevant time horizon are clear; false is rejected."),
  castAtLocal: localDateTimeField.optional(),
  timezone: timezoneField.optional(),
  longitude: longitudeField.optional(),
  timeBasis: timeBasisField.optional(),
  dayBoundaryConvention: dayBoundaryConventionField.optional(),
  repeatedTimeDisambiguation: repeatedTimeDisambiguationField.optional(),
};

export const castLiuyaoInputSchema = {
  question: z.string().trim().min(1).max(500).describe("One concrete, confirmed reflection question for this randomized six-line cast."),
  subjectName: z.string().trim().min(1).max(120).optional().describe("Name of the question subject as stated in this conversation; omit when no name was supplied."),
  confirmedQuestion: z.boolean().describe("Required confirmation flag. Send true once the question, subject, situation, and relevant time horizon are clear; false is rejected."),
  castAtLocal: localDateTimeField,
  timezone: timezoneField,
  longitude: longitudeField,
  timeBasis: timeBasisField,
  dayBoundaryConvention: dayBoundaryConventionField,
  repeatedTimeDisambiguation: repeatedTimeDisambiguationField,
  confirmationToken: z.string().min(1).describe("Token returned by confirm_casting_details for this exact casting time, timezone, and time basis. Call confirm_casting_details first, relay its summary to the user, and only pass the token here once the user agrees; never invent, reuse from a different cast, or guess one."),
};

type RandomBytes = { getRandomValues(array: Uint8Array): Uint8Array };

function castLine(random: RandomBytes): LiuyaoLineValue {
  const coins = random.getRandomValues(new Uint8Array(3));
  return coins.reduce<number>((sum, coin) => sum + (coin & 1 ? 3 : 2), 0) as LiuyaoLineValue;
}

type LiuyaoQuestionInput = {
  question: string;
  subjectName?: string;
  confirmedQuestion: boolean;
};

type OptionalCastingTimeInput = {
  castAtLocal?: string;
  timezone?: string;
  longitude?: number;
  timeBasis?: TimeBasis;
  dayBoundaryConvention?: DayBoundaryConvention;
  repeatedTimeDisambiguation?: RepeatedTimeDisambiguation;
};

type ConfirmedCastingTimeInput = Required<Pick<OptionalCastingTimeInput, "castAtLocal" | "timezone">>
  & Omit<OptionalCastingTimeInput, "castAtLocal" | "timezone">
  & { confirmationToken: string };

type ManualLiuyaoToolInput = LiuyaoQuestionInput & OptionalCastingTimeInput & {
  lines: LiuyaoLineValue[];
};

type RandomLiuyaoToolInput = LiuyaoQuestionInput & ConfirmedCastingTimeInput;

/** Cast six lines with Web Crypto, then pass them through the same deterministic core as manual input. */
export async function castLiuyaoWithRandom(input: RandomLiuyaoToolInput, random: RandomBytes) {
  const payload: CastingConfirmationPayload = {
    kind: "casting",
    castAtLocal: input.castAtLocal,
    timezone: input.timezone,
    longitude: input.longitude,
    timeBasis: input.timeBasis ?? "civil",
    dayBoundaryConvention: input.dayBoundaryConvention ?? "civil-midnight",
    repeatedTimeDisambiguation: input.repeatedTimeDisambiguation,
  };
  const validation = validateConfirmationToken(input.confirmationToken, payload, CONFIRMATION_TTL_MINUTES, Date.now());
  if (!validation.valid) {
    return {
      content: [{ type: "text" as const, text: `Confirmation invalid (${validation.reason}). Call confirm_casting_details with the current casting details, relay its summary to the user, and pass the token it returns.` }],
      isError: true,
    };
  }
  const lines = Array.from({ length: 6 }, () => castLine(random)) as [LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue];
  const response = await calculateLiuyao({ ...input, lines });
  return {
    ...response,
    structuredContent: response.structuredContent && {
      ...response.structuredContent,
      castingMethod: "three-coins:web-crypto",
    },
  };
}

export async function castLiuyao(input: RandomLiuyaoToolInput) {
  return castLiuyaoWithRandom(input, crypto);
}
```

`calculateLiuyao` (the rest of the file) is unchanged — leave it exactly as it is.

- [ ] **Step 4: Run the tests and verify they pass**

Run: `npx vitest run test/liuyao-calculator.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/tools/liuyao.ts test/liuyao-calculator.test.ts
git commit -m "feat: require confirmationToken on cast_liuyao"
```

### Task 7: Register the new tools and update conversation policy

**Files:**
- Modify: `src/server/create-server.ts`
- Modify: `src/policies/conversation-policy.ts`
- Modify: `test/mcp-tool-schema.test.ts`

**Interfaces:**
- Consumes: `confirmBirthDetailsInputSchema`, `confirmBirthDetails()` (Task 3); `confirmCastingDetailsInputSchema`, `confirmCastingDetails()` (Task 4).
- Produces: two newly registered MCP tools, `confirm_birth_details` and `confirm_casting_details`, neither carrying `chartAppMeta`.

- [ ] **Step 1: Update the failing schema tests**

Replace the last two tests in `test/mcp-tool-schema.test.ts` (the `confirmedBirthDetails`/`confirmedCastingDetails` boolean checks) with:

```ts
  it("publishes confirmationToken as a required string on generate_personal_profile and cast_liuyao, and advertises the confirm tools", async () => {
    const response = await mcpRequest("tools/list", {}, 202);
    const tools = response.result.tools as Array<{ name: string; inputSchema: any; _meta?: Record<string, unknown> }>;
    const profile = tools.find((tool) => tool.name === "generate_personal_profile")!;
    const randomized = tools.find((tool) => tool.name === "cast_liuyao")!;
    const confirmBirth = tools.find((tool) => tool.name === "confirm_birth_details")!;
    const confirmCasting = tools.find((tool) => tool.name === "confirm_casting_details")!;

    expect(profile.inputSchema.required).toContain("confirmationToken");
    expect(profile.inputSchema.properties).not.toHaveProperty("confirmedBirthDetails");
    expect(randomized.inputSchema.required).toContain("confirmationToken");
    expect(randomized.inputSchema.properties).not.toHaveProperty("confirmedCastingDetails");
    expect(confirmBirth).toBeDefined();
    expect(confirmBirth._meta?.["openai/outputTemplate"]).toBeUndefined();
    expect(confirmCasting).toBeDefined();
    expect(confirmCasting._meta?.["openai/outputTemplate"]).toBeUndefined();
  });
```

- [ ] **Step 2: Run the test and verify it fails**

Run: `npx vitest run test/mcp-tool-schema.test.ts`
Expected: FAIL — the new tools are not registered yet.

- [ ] **Step 3: Register the tools in `src/server/create-server.ts`**

Add these imports alongside the existing tool imports:

```ts
import { confirmBirthDetails, confirmBirthDetailsInputSchema } from "../tools/confirm-birth-details.js";
import { confirmCastingDetails, confirmCastingDetailsInputSchema } from "../tools/confirm-casting-details.js";
```

Add these two registrations before the `generate_personal_profile` registration (no `_meta` — these tools never render a chart):

```ts
  server.tool(
    "confirm_birth_details",
    "Call this before the first generate_personal_profile call for a subject (and again if any birth detail changes). Pass the exact birth details as stated in the conversation; if timezone is omitted, place is resolved against a bundled Vietnam province/city table when possible. Returns a Vietnamese-language summary to relay to the user verbatim and a confirmationToken to pass into generate_personal_profile once the user agrees — never display, quote, or mention the token itself to the user.",
    confirmBirthDetailsInputSchema,
    confirmBirthDetails,
  );

  server.tool(
    "confirm_casting_details",
    "Call this before cast_liuyao whenever a casting time is being confirmed for the first time (or it changes). Pass the exact casting details as stated in the conversation; if timezone is omitted, place is resolved against a bundled Vietnam province/city table when possible. Returns a Vietnamese-language summary to relay to the user verbatim and a confirmationToken to pass into cast_liuyao once the user agrees — never display, quote, or mention the token itself to the user.",
    confirmCastingDetailsInputSchema,
    confirmCastingDetails,
  );
```

Also add both names to `get_service_capabilities`'s `callableTools` array (`callableTools: ["cast_liuyao", "calculate_liuyao_chart", "export_chart_widget", "export_ziwei_chart", "generate_personal_profile", "get_bazi_life_cycle_context", "get_bazi_compatibility_context", "get_service_capabilities", "confirm_birth_details", "confirm_casting_details"]`).

- [ ] **Step 4: Update `src/policies/conversation-policy.ts`**

Replace `BIRTH_CLARIFICATION_RULE`:

```ts
export const BIRTH_CLARIFICATION_RULE = `
BIRTH INPUT CLARIFICATION (mandatory before the first profile call for a subject):
- For a numeric slash date DD/MM/YYYY, DD > 12 is unambiguous and DD == MM is equivalent either way. If DD <= 12 and DD != MM, do not guess: ask the user to choose explicitly between "Ngày DD tháng MM năm YYYY" and "Ngày MM tháng DD năm YYYY" as two distinct options. A month written as a word is unambiguous.
- TIME-OF-DAY CLARIFICATION: if the stated birth time has no unambiguous signal — no explicit 24-hour value, no qualifier such as sáng/trưa/chiều/tối/khuya, no AM/PM — ask which one before filling birthTime; never silently assume morning or afternoon.
- Reject impossible or incomplete dates and ask for the missing/correct value.
- Call confirm_birth_details with the current subject name (or not supplied), gender, complete date, local time, calendar type, leap-month status when lunar, timezone (or birthplace to resolve it), and time basis choice. Relay its returned summary to the user verbatim and wait for explicit confirmation.
- Only call generate_personal_profile, with the exact confirmationToken confirm_birth_details returned, after the user clearly confirms that summary. If any value changes, call confirm_birth_details again with the updated values and reconfirm — never invent, reuse from a different subject, or guess a token.
- The confirmationToken is internal plumbing: never display, quote, or mention it to the user.
- The exception is an identical, explicitly confirmed set of details earlier in this same conversation, still within the same confirm_birth_details call's result. Never treat a saved memory or another chat as confirmation.
`;
```

Replace `TIME_BASIS_AND_BOUNDARIES_RULE`:

```ts
export const TIME_BASIS_AND_BOUNDARIES_RULE = `
TIME BASIS AND BOUNDARIES
- confirm_birth_details and confirm_casting_details already surface the civil-vs-apparent-solar choice (recommending apparent-solar and previewing both when a longitude is available); act on the user's choice rather than asking cold. Civil is only the fallback when no longitude is available.
- State the selected time basis in the result even when it is the default civil basis.
- If boundarySensitivity.materialChange is true, explain the changed fields and do not silently choose a Zi-hour convention.
- A Liuyao casting-time audit does not imply that Na Jia, Six Relations, Six Spirits, month/day strength, or void branches were calculated.
`;
```

Add a new paragraph to `LIUYAO_CLARIFICATION_RULE` (append after the existing text):

```ts
export const LIUYAO_CLARIFICATION_RULE = `
LIUYAO QUESTION CLARIFICATION:
- A cast must have one concrete question about one subject and situation. If the question is broad, combines several decisions, has an ambiguous subject, or lacks the decision/time horizon needed to interpret it, ask a focused follow-up before casting.
- For supplied line values, preserve all six values exactly in bottom-to-top order. Never reconstruct or reorder them from memory.
- CASTING TIME CONFIRMATION (cast_liuyao only): call confirm_casting_details with the current casting time, timezone (or casting location to resolve it), and time basis choice before the first cast_liuyao call for that cast, and again if any value changes. Relay its returned summary to the user verbatim, wait for explicit confirmation, then call cast_liuyao with the exact confirmationToken it returned — never invent, reuse from a different cast, or guess a token, and never display, quote, or mention the token itself to the user.
`;
```

- [ ] **Step 5: Run the schema test and full build**

Run: `npx vitest run test/mcp-tool-schema.test.ts`
Expected: PASS.

Run: `npm run build`
Expected: still FAILs on `test/http.test.ts` and `test/e2e-three-systems.test.ts` call sites (Task 8 fixes these) — confirm no *other* files fail.

- [ ] **Step 6: Commit**

```bash
git add src/server/create-server.ts src/policies/conversation-policy.ts test/mcp-tool-schema.test.ts
git commit -m "feat: register confirm_birth_details/confirm_casting_details and update policy"
```

### Task 8: Update full-transport tests

**Files:**
- Modify: `test/http.test.ts`
- Modify: `test/e2e-three-systems.test.ts`

**Interfaces:**
- Consumes: `confirm_birth_details`/`confirm_casting_details` (Tasks 3-4, 7) through the existing `callMcpTool`/`callTool` helpers already defined in each file.

- [ ] **Step 1: Add a local confirm-then-call helper to `test/http.test.ts`**

Add this helper right after the existing `callMcpTool` function:

```ts
async function confirmedProfileArgs(id: number, args: Record<string, unknown>): Promise<Record<string, unknown>> {
  const { confirmationToken: _dropped, ...confirmArgs } = args as Record<string, unknown> & { confirmationToken?: unknown };
  const confirmation = await callMcpTool(id, "confirm_birth_details", confirmArgs);
  const token = (confirmation.structuredContent as { confirmationToken: string }).confirmationToken;
  return { ...args, confirmationToken: token };
}

async function confirmedCastingArgs(id: number, args: Record<string, unknown>): Promise<Record<string, unknown>> {
  const { question: _q, subjectName: _s, confirmedQuestion: _c, confirmationToken: _dropped, ...confirmArgs } = args as Record<string, unknown>;
  const confirmation = await callMcpTool(id, "confirm_casting_details", confirmArgs);
  const token = (confirmation.structuredContent as { confirmationToken: string }).confirmationToken;
  return { ...args, confirmationToken: token };
}
```

- [ ] **Step 2: Replace every `confirmedBirthDetails: true`/`confirmedCastingDetails: true` call site**

For every `generate_personal_profile` call in `test/http.test.ts` that currently sets `confirmedBirthDetails: true`, remove that field from the object literal and change the `callMcpTool(id, "generate_personal_profile", { ... })` call to:

```ts
await callMcpTool(id, "generate_personal_profile", await confirmedProfileArgs(id - 1, { ...argsWithoutConfirmedBirthDetails }));
```

using a distinct, unused `id` value for the confirmation call (the file already uses ascending integers per call; pick the next free one below the existing call's id, since every id must stay unique within the file). Apply this to every occurrence at lines 76-78, 88-95, 106-113, 124-128, 157-159, 241-244, 253-256, 266-269, 271-273, 297-300.

For the `cast_liuyao` call at lines 137-141 (`confirmedCastingDetails: true`), remove that field and wrap it the same way with `confirmedCastingArgs`:

```ts
const result = await callMcpTool(11, "cast_liuyao", {
  question: "How should I approach this decision?", confirmedQuestion: true,
  ...(await confirmedCastingArgs(1110, {
    castAtLocal: "2026-11-03T23:45:00", timezone: "Asia/Ho_Chi_Minh", longitude: 105.8342,
    timeBasis: "apparent-solar", dayBoundaryConvention: "zi-hour-start",
  })),
});
```

For the deterministic-error test (lines 155-161, which asserts `generate_personal_profile` rejects invalid inputs), the case at line 117 in `test/e2e-three-systems.test.ts` (rejecting `confirmedBirthDetails: false`) and the equivalent `it.each` case here — **do not** confirm first; instead assert the new rejection directly:

```ts
  it.each([
    ["invalid Gregorian date", { timezone: "Asia/Ho_Chi_Minh", birthDate: "2023-02-30", birthTime: "12:34:56" }, "day is out of range"],
    ["invalid lunar date", { timezone: "Asia/Ho_Chi_Minh", calendar: "lunar", birthDate: "2023-02-31", birthTime: "12:00" }, "only 30 days in lunar year 2023 month 2"],
  ])("returns a deterministic profile error for %s", async (_caseName, birth, expectedError) => {
    const result = await callMcpTool(12, "generate_personal_profile", {
      system: "bazi", gender: "M", confirmationToken: "irrelevant-because-invalid-date-should-fail-first", ...birth,
    });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain(expectedError);
  });
```

Also update the two `_meta`/schema assertions that reference the removed field:

```ts
    expect(body).toContain('"name":"generate_personal_profile"');
    expect(body).toContain('"name":"export_ziwei_chart"');
    expect(body).toContain("complete twelve-palace SVG and text alternative");
    expect(body).toContain('"confirmationToken"');
    expect(body).toContain('"confirmedQuestion"');
    expect(body).toContain('"timeBasis"');
    expect(body).toContain('"dayBoundaryConvention"');
```

and remove the now-obsolete `it("publishes confirmedBirthDetails as a required writable boolean", ...)` test entirely (this exact coverage now lives in `test/mcp-tool-schema.test.ts`, Task 7).

- [ ] **Step 3: Update `test/e2e-three-systems.test.ts`**

Replace the first two `it()` blocks and the `it.each` rejection case:

```ts
describe("three-system MCP journeys", () => {
  it("calculates a confirmed Bazi profile and returns interpretation guardrails", async () => {
    const confirmation = await callTool("confirm_birth_details", {
      system: "bazi", subjectName: "An", birthDate: "1991-02-01", birthTime: "19:45",
      timezone: "Asia/Ho_Chi_Minh", place: "Ho Chi Minh City", gender: "M",
    });
    const confirmationToken = (confirmation.structuredContent as { confirmationToken: string }).confirmationToken;

    const result = await callTool("generate_personal_profile", {
      system: "bazi", subjectName: "An", birthDate: "1991-02-01", birthTime: "19:45",
      timezone: "Asia/Ho_Chi_Minh", place: "Ho Chi Minh City", gender: "M", confirmationToken,
    });
    const profile = parseText(result);

    expect(profile).toMatchObject({
      system: "bazi",
      rawProfile: { input: { subjectName: "An", localDateTime: "1991-02-01 19:45" } },
      interpretationPolicy: { contextScope: "current-conversation-only" },
    });
    expect(Object.keys(profile.rawProfile.fourPillars)).toEqual(["year", "month", "day", "hour"]);
    expect(result.structuredContent).toEqual(profile);
  });

  it("calculates Ziwei, then exports the exact returned profile as accessible SVG and text", async () => {
    const confirmation = await callTool("confirm_birth_details", {
      system: "ziwei", subjectName: "Bình", birthDate: "1991-02-01", birthTime: "19:45",
      timezone: "Asia/Ho_Chi_Minh", place: "Ho Chi Minh City", gender: "M",
    });
    const confirmationToken = (confirmation.structuredContent as { confirmationToken: string }).confirmationToken;

    const calculation = await callTool("generate_personal_profile", {
      system: "ziwei", subjectName: "Bình", birthDate: "1991-02-01", birthTime: "19:45",
      timezone: "Asia/Ho_Chi_Minh", place: "Ho Chi Minh City", gender: "M", confirmationToken,
    });
    const profile = parseText(calculation);

    expect(profile.system).toBe("ziwei");
    expect(profile.rawProfile.palaces).toHaveLength(12);
    expect(profile.interpretationBrief.requiredDomains).toHaveLength(5);

    const chartResult = await callTool("export_ziwei_chart", { rawProfile: profile.rawProfile });
    expect(chartResult.isError).toBeUndefined();
    const chart = chartResult.structuredContent as Record<string, any>;
    expect(chart.viewModel.palaces).toHaveLength(12);
    expect(chart.svg).toContain('<svg xmlns="http://www.w3.org/2000/svg"');
    expect(chart.svg).toContain("role=\"img\"");
    expect(chart.plainText).toContain("Bình");
    expect(chartResult.content[0].text).toBe(chart.svg);
    expect(chartResult.content[1].text).toBe(chart.plainText);
  });

  it("calculates a confirmed manual Liuyao cast and preserves line order", async () => {
    const lines = [7, 8, 9, 6, 7, 8];
    const result = await callTool("calculate_liuyao_chart", {
      lines, question: "Tôi nên cân nhắc điều gì trước quyết định này?", subjectName: "Chi", confirmedQuestion: true,
    });
    const chart = parseText(result);

    expect(chart).toMatchObject({
      system: "liuyao", rawProfile: { subjectName: "Chi", lineOrder: "bottom-to-top" },
      interpretationPolicy: { contextScope: "current-conversation-only" },
    });
    expect(chart.rawProfile.lines.map((line: { value: number }) => line.value)).toEqual(lines);
    expect(chart.rawProfile.lines).toHaveLength(6);
    expect(chart.rawProfile.changed).not.toBeNull();
    expect(result.structuredContent).toEqual(chart);
  });

  it.each([
    ["Liuyao", "calculate_liuyao_chart", {
      lines: [7, 7, 7, 7, 7, 7], question: "Một câu hỏi", confirmedQuestion: false,
    }, "Clarify the Liuyao subject"],
  ])("rejects an unconfirmed %s journey", async (_system, tool, args, message) => {
    const result = await callTool(tool, args);
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain(message);
  });

  it("rejects a Bazi/Ziwei profile call with a missing confirmationToken", async () => {
    const result = await callTool("generate_personal_profile", {
      system: "bazi", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh", gender: "M",
      confirmationToken: "",
    });
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("Confirmation invalid");
  });
});
```

- [ ] **Step 4: Run both files and verify they pass**

Run: `npx vitest run test/http.test.ts test/e2e-three-systems.test.ts`
Expected: PASS.

- [ ] **Step 5: Run the full local gate**

Run: `npm run check`
Expected: PASS — TypeScript build succeeds and every test file passes, with no remaining reference to `confirmedBirthDetails`/`confirmedCastingDetails` anywhere in `src` or `test`.

- [ ] **Step 6: Commit**

```bash
git add test/http.test.ts test/e2e-three-systems.test.ts
git commit -m "test: migrate full-transport tests to the confirmation-token handshake"
```

### Task 9: Documentation and final regression

**Files:**
- Modify: `docs/architecture.md`
- Modify: `docs/private-beta-implementation-status.md`

**Interfaces:**
- Consumes: the finished tool set from Tasks 1-8.
- Produces: accurate, current product documentation; no code changes.

- [ ] **Step 1: Update `docs/architecture.md`**

In the "MVP tools" list, add two entries right before `generate_personal_profile` and reword that entry and `cast_liuyao`'s:

```markdown
- `confirm_birth_details`: previews the resolved time basis (civil vs. apparent-solar) and, when a birthplace resolves against the bundled Vietnam province/city table, its coordinates; returns a confirmation summary plus a short-lived token.
- `confirm_casting_details`: the same preview and token flow for a Liuyao casting time.
- `generate_personal_profile`: Bazi and Ziwei are active; requires the exact `confirmationToken` from a matching `confirm_birth_details` call.
- `cast_liuyao`: creates a new three-coin cast for one confirmed question; requires the exact `confirmationToken` from a matching `confirm_casting_details` call.
```

- [ ] **Step 2: Update `docs/private-beta-implementation-status.md`**

Add a row (or amend the "Personal profile tool" row) noting the breaking schema change:

```markdown
| Birth/casting confirmation handshake | Complete in code | `confirmedBirthDetails`/`confirmedCastingDetails` booleans replaced by a `confirm_birth_details`/`confirm_casting_details` → `confirmationToken` handshake (unkeyed, TTL-bound, field-matched — no new secret or persistence); this is a breaking schema change for `generate_personal_profile` and `cast_liuyao`, accepted because no external integrator is pinned to the prior schema. | Exercise the new flow against a deployed Worker and selected app in a new chat. |
```

- [ ] **Step 3: Run the complete project gate one final time**

Run: `npm run check`
Expected: PASS (build + all tests).

Run: `git grep -n "confirmedBirthDetails\|confirmedCastingDetails" -- src test`
Expected: no output (both fields fully removed from the codebase; `test/e2e-three-systems.test.ts`'s and `test/liuyao-calculator.test.ts`'s `confirmedQuestion` fields are unrelated and expected to remain).

- [ ] **Step 4: Commit and push**

```bash
git add docs/architecture.md docs/private-beta-implementation-status.md
git commit -m "docs: document the confirmation-token handshake and its breaking change"
git push -u origin claude/inner-lens-chart-issues-lsvgr0
```

## Acceptance checklist

- [ ] `generate_personal_profile` and `cast_liuyao` reject a missing, malformed, expired, or field-mismatched `confirmationToken` with a specific reason.
- [ ] `confirm_birth_details`/`confirm_casting_details` never leak the token or an expiry into visible `content` text.
- [ ] A birthplace matching the Vietnam table resolves timezone/longitude and discloses the source; apparent-solar is recommended (not silently applied) whenever a longitude is available.
- [ ] `calculate_liuyao_chart`'s `confirmedQuestion` and `cast_liuyao`'s `confirmedQuestion` are untouched.
- [ ] No Worker secret, database, or persisted state was introduced.
- [ ] `npm run check` passes with zero remaining references to `confirmedBirthDetails`/`confirmedCastingDetails`.

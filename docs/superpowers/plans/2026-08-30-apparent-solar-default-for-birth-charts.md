# Apparent-solar default for birth charts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `generate_personal_profile` (Bazi/Ziwei) default to apparent-solar time whenever a longitude is available and the model omits `timeBasis`, while `cast_liuyao`/`confirm_casting_details` keep defaulting to civil unconditionally.

**Architecture:** Remove `timeBasisField`'s Zod-level `.default("civil")` so an omitted value survives as `undefined` through real MCP transport, then move the longitude-aware defaulting decision into `buildBirthConfirmationPayload` (the same single-source-of-truth builder `confirm_birth_details` and `generate_personal_profile` both already call), and make `generateProfile()` read its effective basis back off that payload instead of computing its own independent default. `buildCastingConfirmationPayload` keeps its unconditional `?? "civil"` fallback untouched.

**Tech Stack:** TypeScript, Zod, Vitest, Cloudflare Workers (`@modelcontextprotocol/sdk`).

**Spec:** `docs/superpowers/specs/2026-08-30-apparent-solar-default-for-birth-charts-design.md`

## Global Constraints

- Scope is `generate_personal_profile`/`confirm_birth_details` only (Decision 1). `cast_liuyao`/`confirm_casting_details` and `calculate_liuyao_chart` are explicitly unchanged (Decision 2, Decision 4).
- `timeBasisField` (`src/tools/time-input.ts`) becomes `z.enum([...]).optional()` — no `.default()`. This is a load-bearing prerequisite for every later task, not a cosmetic cleanup (Decision 4).
- The effective-basis rule lives in exactly one place per flow: `buildBirthConfirmationPayload` for birth (`timeBasis ?? (longitude !== undefined ? "apparent-solar" : "civil")`), `buildCastingConfirmationPayload` for casting (`timeBasis ?? "civil"`, unchanged). No other file computes its own independent default for these flows (Decision 5).
- `validateSolarTimeSelection` (`src/tools/time-input.ts`) is intentionally left unchanged — its own `?? "civil"` fallback only gates a longitude-presence check that is unaffected by which label the basis carries when longitude is already present. Do not add a "kind" parameter to it.
- `calculateLiuyao()`'s own explicit `input.timeBasis ?? "civil"` (`src/tools/liuyao.ts`, the manual `calculate_liuyao_chart` path) is out of scope — it takes no confirmation token and was already excluded by Decision 9 of the PR #26 spec.
- This is an accepted breaking behavior change (Decision 8): no compatibility shim, no feature flag.

---

### Task 1: Remove the Zod-level default from `timeBasisField`

**Files:**
- Modify: `src/tools/time-input.ts:5-7`
- Test: `test/mcp-tool-schema.test.ts`

**Interfaces:**
- Consumes: nothing new.
- Produces: `timeBasisField` is now `z.ZodOptional<z.ZodEnum<["civil", "local-mean-solar", "apparent-solar"]>>` instead of `z.ZodDefault<...>`. Every tool that spreads this field (`confirm_birth_details`, `confirm_casting_details`, `generate_personal_profile`, `cast_liuyao`, `calculate_liuyao_chart`) now publishes `timeBasis` with no `default` key in its JSON Schema. `input.timeBasis` is `undefined` (not `"civil"`) whenever a caller omits it over real MCP transport — every downstream function that already does `input.timeBasis ?? "civil"` (unchanged in this task) continues to work exactly as before.

- [ ] **Step 1: Write the failing test**

Add to `test/mcp-tool-schema.test.ts` (new `it` inside the existing `describe("MCP tool publication", ...)` block, after the last test):

```ts
  it("no longer advertises a Zod-level default for timeBasis, so real MCP transport can distinguish an omitted value from an explicit civil choice", async () => {
    const response = await mcpRequest("tools/list", {}, 206);
    const tools = response.result.tools as Array<{ name: string; inputSchema: any }>;
    const profile = tools.find((tool) => tool.name === "generate_personal_profile")!;
    expect(profile.inputSchema.properties.timeBasis).not.toHaveProperty("default");
    expect(profile.inputSchema.properties.timeBasis.enum).toEqual(["civil", "local-mean-solar", "apparent-solar"]);
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/mcp-tool-schema.test.ts`
Expected: FAIL — `profile.inputSchema.properties.timeBasis` has `default: "civil"`, so `not.toHaveProperty("default")` fails.

- [ ] **Step 3: Write minimal implementation**

In `src/tools/time-input.ts`, replace:

```ts
export const timeBasisField = z.enum(["civil", "local-mean-solar", "apparent-solar"])
  .default("civil")
  .describe("Time basis: civil, local mean solar, or apparent/true solar time.");
```

with:

```ts
export const timeBasisField = z.enum(["civil", "local-mean-solar", "apparent-solar"])
  .optional()
  .describe("Time basis: civil, local mean solar, or apparent/true solar time. Omit to let the tool choose the traditionally appropriate default.");
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/mcp-tool-schema.test.ts`
Expected: PASS (all tests in the file, not just the new one).

- [ ] **Step 5: Run the full suite to confirm no other test relied on the old default**

Run: `npm run check`
Expected: PASS — 233+ tests, no failures. (No existing test asserts a `default` key on `timeBasis`, and every current caller of `input.timeBasis` already applies its own `?? "civil"`/`?? "apparent-solar"` fallback, so this task changes no runtime behavior yet — only the published schema shape.)

- [ ] **Step 6: Commit**

```bash
git add src/tools/time-input.ts test/mcp-tool-schema.test.ts
git commit -m "fix: remove Zod-level civil default from timeBasisField

Lets real MCP transport preserve the distinction between an omitted
timeBasis and an explicit civil choice, which the next task needs to
compute a longitude-aware default for birth charts."
```

---

### Task 2: Default to apparent-solar for birth charts when a longitude is available

**Files:**
- Modify: `src/time/confirmation-token.ts:61` (inside `buildBirthConfirmationPayload`)
- Modify: `src/tools/profile.ts:63-84` (inside `generateProfile`)
- Test: `test/confirmation-token.test.ts`
- Test: `test/confirm-birth-details.test.ts:75-112` (invert the existing two-call regression test)
- Test: `test/profile.test.ts`

**Interfaces:**
- Consumes: `timeBasisField` from Task 1 (now genuinely `undefined` when omitted).
- Produces: `buildBirthConfirmationPayload(input).timeBasis` is `"apparent-solar"` whenever `input.timeBasis` is `undefined` and `input.longitude !== undefined`; otherwise unchanged (`input.timeBasis` if given, else `"civil"`). `generateProfile()`'s local `timeBasis`/`dayBoundaryConvention` variables are now read from the built `payload` (`payload.timeBasis`, `payload.dayBoundaryConvention`) instead of being independently computed from `input` — this is what later feeds `validateSolarTimeSelection` and `service.getProfile()`.

This task deliberately does **not** touch `confirm_birth_details`' summary text (Task 3) or `conversation-policy.ts` (Task 4) — after this task, the token and the calculation always agree on the new default, but the human-readable summary still uses the old wording for one task's duration. That is intentional: the mechanism must be correct before the wording can accurately describe it.

- [ ] **Step 1: Write the failing tests**

In `test/confirmation-token.test.ts`, add `buildBirthConfirmationPayload` and `buildCastingConfirmationPayload` to the existing import (line 3-10 currently imports `CONFIRMATION_TTL_MINUTES, decodeConfirmationToken, encodeConfirmationToken, validateConfirmationToken` plus the two payload types):

```ts
import {
  buildBirthConfirmationPayload,
  buildCastingConfirmationPayload,
  CONFIRMATION_TTL_MINUTES,
  decodeConfirmationToken,
  encodeConfirmationToken,
  validateConfirmationToken,
  type BirthConfirmationPayload,
  type CastingConfirmationPayload,
} from "../src/time/confirmation-token.js";
```

Then add, after the existing `birthPayload` constant and before the `describe("confirmation-token", ...)` block:

```ts
describe("buildBirthConfirmationPayload effective time basis", () => {
  const base = {
    system: "ziwei" as const, birthDate: "1991-02-01", birthTime: "19:45", gender: "M" as const,
    timezone: "Asia/Ho_Chi_Minh",
  };

  it("defaults to apparent-solar when timeBasis is omitted and a longitude is available", () => {
    const payload = buildBirthConfirmationPayload({ ...base, longitude: 105.8542 });
    expect(payload.timeBasis).toBe("apparent-solar");
  });

  it("defaults to civil when timeBasis is omitted and no longitude is available", () => {
    const payload = buildBirthConfirmationPayload({ ...base });
    expect(payload.timeBasis).toBe("civil");
  });

  it("keeps an explicit civil choice even when a longitude is available", () => {
    const payload = buildBirthConfirmationPayload({ ...base, longitude: 105.8542, timeBasis: "civil" });
    expect(payload.timeBasis).toBe("civil");
  });

  it("keeps an explicit apparent-solar choice unchanged", () => {
    const payload = buildBirthConfirmationPayload({ ...base, longitude: 105.8542, timeBasis: "apparent-solar" });
    expect(payload.timeBasis).toBe("apparent-solar");
  });
});

describe("buildCastingConfirmationPayload effective time basis (unchanged default)", () => {
  it("stays civil when timeBasis is omitted even when a longitude is available (Liuyao casting carve-out)", () => {
    const payload = buildCastingConfirmationPayload({
      castAtLocal: "2026-08-28T22:15:00", timezone: "Asia/Ho_Chi_Minh", longitude: 105.8542,
    });
    expect(payload.timeBasis).toBe("civil");
  });
});
```

In `test/confirm-birth-details.test.ts`, replace the entire last test (lines 75-112, `"regression: a first call's civil-bound token does not validate an apparent-solar calculation..."`) with:

```ts
  it("regression: a first call's apparent-solar-bound token (the new default when a longitude is available) does not validate a civil calculation, but a second call made with timeBasis=\"civil\" (the user opts out of the default) does", () => {
    const baseArgs = {
      system: "bazi" as const, subjectName: "An", birthDate: "1991-02-01", birthTime: "19:45",
      place: "Hà Nội", gender: "M" as const,
    };

    // First call: no explicit timeBasis, so the new default binds the token to apparent-solar
    // because a longitude resolves from the place table.
    const firstCall = confirmBirthDetails(baseArgs);
    expect(firstCall.isError).toBeUndefined();
    const firstStructured = firstCall.structuredContent as {
      confirmationToken: string;
      resolvedFields: { timezone: string; longitude?: number };
    };
    const { timezone, longitude } = firstStructured.resolvedFields;
    expect(longitude).toBe(105.8542);

    const civilCalculationPayload = buildBirthConfirmationPayload({
      ...baseArgs, timezone, longitude, timeBasis: "civil",
    });

    const firstTokenAgainstCivil = validateConfirmationToken(
      firstStructured.confirmationToken, civilCalculationPayload, CONFIRMATION_TTL_MINUTES, Date.now(),
    );
    expect(firstTokenAgainstCivil).toEqual({ valid: false, reason: "mismatched:timeBasis" });

    // Second call: the user prefers civil time, so the model calls confirm_birth_details again
    // with timeBasis="civil" explicitly, relaying the same resolvedFields from the first call.
    const secondCall = confirmBirthDetails({ ...baseArgs, timezone, longitude, timeBasis: "civil" });
    expect(secondCall.isError).toBeUndefined();
    const secondStructured = secondCall.structuredContent as { confirmationToken: string };

    const secondTokenAgainstCivil = validateConfirmationToken(
      secondStructured.confirmationToken, civilCalculationPayload, CONFIRMATION_TTL_MINUTES, Date.now(),
    );
    expect(secondTokenAgainstCivil).toEqual({ valid: true });
  });
```

In `test/profile.test.ts`, add a new test after `"passes explicit apparent-solar choices to CalculatorPort"` (after line 84):

```ts
  it("defaults to apparent-solar when timeBasis is omitted and a longitude is available", async () => {
    let captured: unknown;
    const capturing: CalculatorPort = {
      async calculate(request) {
        captured = request;
        return { system: request.system, rawProfile: {}, assumptions: [] };
      },
    };
    const payload: BirthConfirmationPayload = {
      kind: "birth", system: "bazi", birthDate: "1991-02-01", birthTime: "19:45", calendar: "gregorian",
      isLeapMonth: false, gender: "M", timezone: "Asia/Ho_Chi_Minh", longitude: 105.8542,
      timeBasis: "apparent-solar", dayBoundaryConvention: "civil-midnight", repeatedTimeDisambiguation: undefined,
      place: "Hà Nội", subjectName: undefined,
    };
    const result = await generateProfile(new InsightService(capturing), {
      system: "bazi", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh",
      longitude: 105.8542, place: "Hà Nội", gender: "M", confirmationToken: tokenFor(payload),
    });
    expect(result.isError).toBeUndefined();
    expect(captured).toMatchObject({ birth: { timeBasis: "apparent-solar", dayBoundaryConvention: "civil-midnight" } });
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run test/confirmation-token.test.ts test/confirm-birth-details.test.ts test/profile.test.ts`
Expected: FAIL — `buildBirthConfirmationPayload`'s new-default tests fail because the function still always uses `?? "civil"`; the inverted two-call test fails because the first call is still civil-bound (so `firstTokenAgainstCivil` is `{ valid: true }` instead of a mismatch, and the second call's token comparison also differs); the new `profile.test.ts` case fails because `generateProfile` still forces civil.

- [ ] **Step 3: Write minimal implementation**

In `src/time/confirmation-token.ts`, inside `buildBirthConfirmationPayload` (around line 61), replace:

```ts
    timeBasis: input.timeBasis ?? "civil",
```

with:

```ts
    timeBasis: input.timeBasis ?? (input.longitude !== undefined ? "apparent-solar" : "civil"),
```

Leave `buildCastingConfirmationPayload` untouched.

In `src/tools/profile.ts`, replace the top of `generateProfile` (lines 63-84):

```ts
export async function generateProfile(service: InsightService, input: ProfileInput) {
  const calendar = input.calendar ?? "gregorian";
  const isLeapMonth = input.isLeapMonth ?? false;
  const timeBasis = input.timeBasis ?? "civil";
  const dayBoundaryConvention = input.dayBoundaryConvention ?? "civil-midnight";

  const payload = buildBirthConfirmationPayload({
    system: input.system,
    subjectName: input.subjectName,
    birthDate: input.birthDate,
    birthTime: input.birthTime,
    gender: input.gender,
    timezone: input.timezone,
    longitude: input.longitude,
    calendar,
    isLeapMonth,
    timeBasis,
    dayBoundaryConvention,
    repeatedTimeDisambiguation: input.repeatedTimeDisambiguation,
    place: input.place,
  });
```

with:

```ts
export async function generateProfile(service: InsightService, input: ProfileInput) {
  const calendar = input.calendar ?? "gregorian";
  const isLeapMonth = input.isLeapMonth ?? false;

  const payload = buildBirthConfirmationPayload({
    system: input.system,
    subjectName: input.subjectName,
    birthDate: input.birthDate,
    birthTime: input.birthTime,
    gender: input.gender,
    timezone: input.timezone,
    longitude: input.longitude,
    calendar,
    isLeapMonth,
    timeBasis: input.timeBasis,
    dayBoundaryConvention: input.dayBoundaryConvention,
    repeatedTimeDisambiguation: input.repeatedTimeDisambiguation,
    place: input.place,
  });
  const timeBasis = payload.timeBasis;
  const dayBoundaryConvention = payload.dayBoundaryConvention;
```

Everything below this point in `generateProfile` (the `validateConfirmationToken` call, the `validateSolarTimeSelection(input)` call, and the `service.getProfile({ ..., timeBasis, dayBoundaryConvention, ... })` call) is unchanged — it already reads the local `timeBasis`/`dayBoundaryConvention` variables by name.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run test/confirmation-token.test.ts test/confirm-birth-details.test.ts test/profile.test.ts`
Expected: PASS — all tests, including the four new `buildBirthConfirmationPayload` cases, the casting carve-out guard, the inverted two-call regression, and the new `profile.test.ts` default case.

- [ ] **Step 5: Run the full suite**

Run: `npm run check`
Expected: PASS. (`test/http.test.ts`'s "accepts the confirmed Tuấn Ziwei request through MCP" test and `test/e2e-three-systems.test.ts`'s two "Ho Chi Minh City" tests now silently exercise the new apparent-solar default — both only assert on raw-echoed `input.localDate`/`input.localDateTime` fields and structural shape, not on time-basis-sensitive computed values, so they keep passing unchanged. This is expected and is exactly the fixture behavior the final task documents with explicit assertions.)

- [ ] **Step 6: Commit**

```bash
git add src/time/confirmation-token.ts src/tools/profile.ts test/confirmation-token.test.ts test/confirm-birth-details.test.ts test/profile.test.ts
git commit -m "feat: default birth charts to apparent-solar when a longitude is available

buildBirthConfirmationPayload now resolves an omitted timeBasis to
apparent-solar whenever a longitude is present, civil otherwise; an
explicit choice is never overridden. generateProfile reads its
effective basis back off the built payload instead of computing its
own independent default, so the issued token and the actual
calculation can never disagree. cast_liuyao/confirm_casting_details
are unaffected — buildCastingConfirmationPayload keeps defaulting to
civil unconditionally."
```

---

### Task 3: Rewrite `confirm_birth_details`' summary to match the new default

**Files:**
- Modify: `src/tools/confirm-birth-details.ts:108-130`
- Test: `test/confirm-birth-details.test.ts`

**Interfaces:**
- Consumes: `apparentAudit`/`civilAudit` (unchanged, already computed earlier in the function), `input.timeBasis` (now genuinely `undefined` when omitted, per Task 1).
- Produces: the `content[0].text` summary now states apparent-solar as the default in use (with civil as the named alternative) whenever a longitude is available and `timeBasis` was omitted; states civil as the caller's explicit choice (with apparent-solar as the named alternative) whenever `timeBasis: "civil"` was passed explicitly; and stays exactly as before when no longitude is available at all. `structuredContent` (`confirmationToken`, `resolvedFields`) is unchanged.

- [ ] **Step 1: Write the failing tests**

Add to `test/confirm-birth-details.test.ts`, after the `"recommends apparent-solar and previews both bases when a longitude is available"` test (after line 42):

```ts
  it("marks apparent-solar as the default and civil as the alternative when timeBasis is omitted and a longitude is available", () => {
    const result = confirmBirthDetails({
      system: "bazi", birthDate: "1991-02-01", birthTime: "19:45", place: "Hà Nội", gender: "M",
    });
    const text = result.content[0]!.text;
    expect(text).toContain("đang dùng làm mặc định");
    expect(text).toContain("Bạn có muốn đổi sang giờ dân sự thay vì giờ mặt trời thực không?");
  });

  it("marks civil as the explicit choice and apparent-solar as the alternative when timeBasis is explicitly civil", () => {
    const result = confirmBirthDetails({
      system: "bazi", birthDate: "1991-02-01", birthTime: "19:45", place: "Hà Nội", gender: "M",
      timeBasis: "civil",
    });
    const text = result.content[0]!.text;
    expect(text).toContain("theo lựa chọn của bạn");
    expect(text).not.toContain("đang dùng làm mặc định");
  });

  it("asks only whether the details are correct when no longitude is available at all", () => {
    const result = confirmBirthDetails({
      system: "bazi", birthDate: "1990-01-01", birthTime: "08:00", timezone: "Asia/Ho_Chi_Minh", gender: "M",
    });
    const text = result.content[0]!.text;
    expect(text).not.toContain("Giờ mặt trời thực");
    expect(text.trim().endsWith("Thông tin trên đã đúng chưa?")).toBe(true);
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run test/confirm-birth-details.test.ts`
Expected: FAIL — the current text still ends with "...và bạn muốn dùng giờ dân sự hay giờ mặt trời thực?" in every case, never contains "đang dùng làm mặc định" or "theo lựa chọn của bạn".

- [ ] **Step 3: Write minimal implementation**

In `src/tools/confirm-birth-details.ts`, replace lines 108-130 (from `const lines: string[] = [` through the closing `);` of the `alreadyChoseApparentSolar` push) with:

```ts
  const lines: string[] = [
    "Trước khi lập lá số, xác nhận lại với bạn:",
    `- Họ tên: ${input.subjectName ?? "chưa có tên"}`,
    `- Giới tính: ${input.gender === "M" ? "Nam" : "Nữ"}`,
    `- Ngày giờ sinh: ${input.birthDate} ${input.birthTime} (${calendar === "lunar" ? `âm lịch${isLeapMonth ? ", tháng nhuận" : ""}` : "dương lịch"})`,
    `- Nơi sinh: ${input.place ?? "chưa cung cấp"}`,
    `- Múi giờ: ${resolvedTimezone}${placeNote ? " — " + placeNote : ""}`,
  ];

  const effectiveBasis = apparentAudit ? (input.timeBasis ?? "apparent-solar") : "civil";

  if (apparentAudit && effectiveBasis === "apparent-solar") {
    lines.push(
      `- Giờ mặt trời thực (apparent-solar, kinh độ ${resolvedLongitude}°): ${apparentAudit.correctedLocalDateTime} — đang dùng làm mặc định vì đây là cách tính truyền thống chính xác hơn (giờ Tý/Sửu... trong Bát Tự/Tử Vi cổ điển vốn dựa trên giờ mặt trời địa phương).`,
      `- Giờ dân sự (civil, nếu muốn dùng thay): ${civilAudit.correctedLocalDateTime}`,
      apparentAudit.crossedCivilDate || apparentAudit.changedHourBranch
        ? "⚠️ Hiệu chỉnh này đổi cả ngày hoặc canh giờ so với giờ dân sự — cho tôi biết nếu bạn muốn dùng giờ dân sự thay vì giờ mặt trời thực."
        : "Sai lệch nhỏ, không đổi canh giờ, nhưng bạn vẫn có thể chọn giờ dân sự nếu muốn.",
      "Thông tin trên đã đúng chưa? Bạn có muốn đổi sang giờ dân sự thay vì giờ mặt trời thực không?",
    );
  } else if (apparentAudit) {
    lines.push(
      `- Giờ dân sự (civil): ${civilAudit.correctedLocalDateTime} — theo lựa chọn của bạn.`,
      `- Giờ mặt trời thực (apparent-solar, kinh độ ${resolvedLongitude}°, chính xác hơn theo truyền thống nếu muốn đổi): ${apparentAudit.correctedLocalDateTime}`,
      "Thông tin trên đã đúng chưa?",
    );
  } else {
    lines.push(
      `- Giờ dân sự (civil): ${civilAudit.correctedLocalDateTime}`,
      "Thông tin trên đã đúng chưa?",
    );
  }
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run test/confirm-birth-details.test.ts`
Expected: PASS — all tests in the file, including the three new ones and the existing `"recommends apparent-solar and previews both bases..."` test (still finds both `"Giờ mặt trời thực"` and `"Giờ dân sự"` substrings in the new apparent-solar-default branch).

- [ ] **Step 5: Run the full suite**

Run: `npm run check`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/tools/confirm-birth-details.ts test/confirm-birth-details.test.ts
git commit -m "fix: state apparent-solar as the default outcome in confirm_birth_details' summary

Inverts the summary wording to match Task 2's new default: when a
longitude is available and timeBasis is omitted, the summary now
states apparent-solar is being used by default and names civil as the
opt-out alternative, instead of asking an open 'which one?' question
that no longer matches what the token is actually bound to."
```

---

### Task 4: Invert the conversation policy wording to match the new default

**Files:**
- Modify: `src/policies/conversation-policy.ts:18-21` (`BIRTH_CLARIFICATION_RULE`)
- Modify: `src/policies/conversation-policy.ts:29` (`TIME_BASIS_AND_BOUNDARIES_RULE`)

**Interfaces:**
- Consumes: nothing (prose only).
- Produces: `BIRTH_CLARIFICATION_RULE` and `TIME_BASIS_AND_BOUNDARIES_RULE` string constants with updated content; `SERVER_INSTRUCTIONS` (which joins them) changes accordingly. No exported symbol's name, type, or shape changes.

There is no automated test asserting on this literal text today (confirmed: no test file references `BIRTH_CLARIFICATION_RULE`, `TIME_BASIS_AND_BOUNDARIES_RULE`, or `SERVER_INSTRUCTIONS` by content — only two comments in `test/e2e-three-systems.test.ts` reference "conversation-policy" informally). This task is verified by `npm run check` staying green (a broken template string would be a TypeScript syntax error) and by manual proofreading in the review step.

- [ ] **Step 1: Update `BIRTH_CLARIFICATION_RULE`**

In `src/policies/conversation-policy.ts`, replace lines 18-21:

```ts
- Call confirm_birth_details with the current subject name (or not supplied), gender, complete date, local time, calendar type, leap-month status when lunar, and timezone (or birthplace to resolve it). Omit timeBasis on this first call unless the user already explicitly stated a civil/apparent-solar preference earlier in this conversation — deciding it yourself and passing "civil" is a policy violation, not a neutral default.
- Relay confirm_birth_details' returned summary to the user in full and verbatim, character for character, including the apparent-solar recommendation line and its exact closing question when present. Never summarize, shorten, reword, or silently proceed with civil time without literally asking that question, and wait for explicit confirmation.
- Always pass confirm_birth_details' returned resolvedFields.timezone and resolvedFields.longitude verbatim into the eventual generate_personal_profile call (the token was built from those resolved values, not the raw input) — never substitute the original unresolved place-only input.
- If the user chooses apparent-solar time in response to confirm_birth_details' recommendation, call confirm_birth_details again with timeBasis="apparent-solar" (and the same resolvedFields) to get a token actually bound to that basis before calling generate_personal_profile with timeBasis="apparent-solar" — the first call's token is bound to civil by default and will not validate against an apparent-solar calculation request.
```

with:

```ts
- Call confirm_birth_details with the current subject name (or not supplied), gender, complete date, local time, calendar type, leap-month status when lunar, and timezone (or birthplace to resolve it). Omit timeBasis on this first call unless the user already explicitly stated a civil/apparent-solar preference earlier in this conversation — deciding it yourself and passing "civil" is a policy violation, not a neutral default. When a longitude is available, apparent-solar is the tool's own default outcome; only pass timeBasis="civil" explicitly, and only when the user has actually said they prefer civil time.
- Relay confirm_birth_details' returned summary to the user in full and verbatim, character for character, including whichever basis line and closing question it returns. Never summarize, shorten, or reword it.
- Always pass confirm_birth_details' returned resolvedFields.timezone and resolvedFields.longitude verbatim into the eventual generate_personal_profile call (the token was built from those resolved values, not the raw input) — never substitute the original unresolved place-only input.
- If the user prefers civil time instead of the apparent-solar result confirm_birth_details defaulted to, call confirm_birth_details again with timeBasis="civil" (and the same resolvedFields) to get a token actually bound to that basis before calling generate_personal_profile with timeBasis="civil" — the first call's token is bound to apparent-solar by default whenever a longitude is available and will not validate against a civil calculation request.
```

- [ ] **Step 2: Update `TIME_BASIS_AND_BOUNDARIES_RULE`**

In `src/policies/conversation-policy.ts`, replace line 29:

```ts
- confirm_birth_details and confirm_casting_details already surface the civil-vs-apparent-solar choice (recommending apparent-solar and previewing both when a longitude is available). Do not pre-select timeBasis on the first confirm call for a subject or cast unless the user already explicitly stated a preference in this conversation; let the tool present its recommendation and relay it in full so the user actually chooses. Only skip re-asking (act on the user's already-made choice rather than asking cold) once they have genuinely chosen. Civil is only the fallback when no longitude is available.
```

with:

```ts
- confirm_birth_details and confirm_casting_details already surface the civil-vs-apparent-solar choice and preview both when a longitude is available. Do not pre-select timeBasis on the first confirm call for a subject or cast unless the user already explicitly stated a preference in this conversation; let the tool present its own default and relay it in full. Only skip re-asking (act on the user's already-made choice rather than asking cold) once they have genuinely chosen. For a birth chart (confirm_birth_details/generate_personal_profile), the tool's own default is apparent-solar whenever a longitude is available, civil only when none is available. For a Liuyao cast (confirm_casting_details/cast_liuyao), the default is civil unconditionally — a casting time is a reading of the wall clock at the moment of the cast, not a compatibility fallback.
```

- [ ] **Step 3: Run the full suite**

Run: `npm run check`
Expected: PASS — no test asserts on this literal text, so this is purely a template-string edit; a syntax error would surface as a TypeScript build failure.

- [ ] **Step 4: Commit**

```bash
git add src/policies/conversation-policy.ts
git commit -m "docs: invert conversation-policy wording to match the new apparent-solar default

BIRTH_CLARIFICATION_RULE and TIME_BASIS_AND_BOUNDARIES_RULE now
describe the actual mechanism from Task 2: apparent-solar is
confirm_birth_details' own default whenever a longitude is available,
and the model must explicitly pass timeBasis=\"civil\" (only when the
user has said so) to opt out. Liuyao casting is called out explicitly
as unchanged and civil-by-default."
```

---

### Task 5: Documentation and final regression

**Files:**
- Modify: `README.md:18`
- Modify: `docs/architecture.md:32`
- Modify: `docs/research/interpretation-accuracy-plan.md:73`
- Modify: `docs/superpowers/plans/2026-08-28-true-solar-time.md:18` (pointer note only, not a rewrite)
- Modify: `test/http.test.ts` (add a documenting assertion to the existing Tuấn Ziwei test)
- Modify: `test/e2e-three-systems.test.ts` (add documenting assertions to both existing "Ho Chi Minh City" tests)

**Interfaces:**
- Consumes: nothing new.
- Produces: no new exported symbols. Locks in, via explicit assertions, the previously-silent behavior change in three already-existing full-transport tests (Task 2 made them pass by coincidence of not checking basis-sensitive fields; this task makes the new behavior an explicit, intentional regression guard instead of an unasserted side effect).

- [ ] **Step 1: Add a documenting assertion to the Tuấn Ziwei test in `test/http.test.ts`**

In `test/http.test.ts`, the `"accepts the confirmed Tuấn Ziwei request through MCP"` test (around line 266-276) currently ends with:

```ts
    expect(result.isError).toBeUndefined();
    expect(JSON.parse(result.content[0].text)).toMatchObject({
      system: "ziwei", rawProfile: { input: { subjectName: "Tuấn", localDate: "1998-08-05" } },
    });
  });
```

Add one more assertion line before the closing `});`, so it reads:

```ts
    expect(result.isError).toBeUndefined();
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toMatchObject({
      system: "ziwei", rawProfile: { input: { subjectName: "Tuấn", localDate: "1998-08-05" } },
    });
    // "Hà Nội" resolves a longitude, and no timeBasis was supplied, so this call now runs under
    // the apparent-solar default (Decision 1 of the 2026-08-30 apparent-solar-default spec).
    expect(parsed.assumptions).toContain("Time basis apparent-solar was applied with civil-midnight.");
  });
```

- [ ] **Step 2: Add documenting assertions to both "Ho Chi Minh City" tests in `test/e2e-three-systems.test.ts`**

In `test/e2e-three-systems.test.ts`, the first test (`"calculates a confirmed Bazi profile and returns interpretation guardrails"`, around line 41-65) currently ends with:

```ts
    expect(Object.keys(profile.rawProfile.fourPillars)).toEqual(["year", "month", "day", "hour"]);
    expect(result.structuredContent).toEqual(profile);
  });
```

Add one assertion before the closing `});`:

```ts
    expect(Object.keys(profile.rawProfile.fourPillars)).toEqual(["year", "month", "day", "hour"]);
    expect(result.structuredContent).toEqual(profile);
    // "Ho Chi Minh City" resolves a longitude, and no timeBasis was supplied, so this call now
    // runs under the apparent-solar default (Decision 1 of the 2026-08-30 apparent-solar-default spec).
    expect(profile.assumptions).toContain("Time basis apparent-solar was applied with civil-midnight.");
  });
```

The second test (`"calculates Ziwei, then exports the exact returned profile as accessible SVG and text"`, around line 67-96) currently has, partway through:

```ts
    expect(profile.system).toBe("ziwei");
    expect(profile.rawProfile.palaces).toHaveLength(12);
    expect(profile.interpretationBrief.requiredDomains).toHaveLength(5);
```

Add one line directly after it:

```ts
    expect(profile.system).toBe("ziwei");
    expect(profile.rawProfile.palaces).toHaveLength(12);
    expect(profile.interpretationBrief.requiredDomains).toHaveLength(5);
    // Same default as above — "Ho Chi Minh City" resolves a longitude and no timeBasis was supplied.
    expect(profile.assumptions).toContain("Time basis apparent-solar was applied with civil-midnight.");
```

- [ ] **Step 3: Update `README.md`**

In `README.md`, replace (line 18):

```
The Bazi and Ziwei engines support three explicit time bases: `civil` (the confirmed wall-clock time under its IANA timezone), `local-mean-solar` (civil time plus longitude correction), and `apparent-solar` (local mean solar time plus the Equation of Time). `civil` remains the default for backward compatibility. The solar bases require a confirmed IANA timezone and longitude — a longitude can also be resolved from a recognized Vietnamese province/city name via a bundled offline table (never a live/network geocoding service), always disclosed and confirmable rather than applied silently; Inner Lens retains none of the supplied details. At `23:00-23:59`, or when a correction changes the date or two-hour branch, choose and disclose either `civil-midnight` or `zi-hour-start` before interpretation.
```

with:

```
The Bazi and Ziwei engines support three explicit time bases: `civil` (the confirmed wall-clock time under its IANA timezone), `local-mean-solar` (civil time plus longitude correction), and `apparent-solar` (local mean solar time plus the Equation of Time). A birth chart defaults to `apparent-solar` whenever a longitude is resolved or supplied and no basis is explicitly chosen — the classical two-hour shichen system was defined by local solar position, not the civil clock — falling back to `civil` only when no longitude is available; the caller can always opt into `civil` explicitly. A Liuyao cast defaults to `civil` unconditionally, since a casting time is a reading of the wall clock at the moment of the cast. The solar bases require a confirmed IANA timezone and longitude — a longitude can also be resolved from a recognized Vietnamese province/city name via a bundled offline table (never a live/network geocoding service), always disclosed and confirmable rather than applied silently; Inner Lens retains none of the supplied details. At `23:00-23:59`, or when a correction changes the date or two-hour branch, choose and disclose either `civil-midnight` or `zi-hour-start` before interpretation.
```

- [ ] **Step 4: Update `docs/architecture.md`**

In `docs/architecture.md`, replace (line 32):

```
- `confirm_birth_details`: previews the resolved time basis (civil vs. apparent-solar) and, when a birthplace resolves against the bundled Vietnam province/city table, its coordinates; returns a confirmation summary plus a short-lived token.
```

with:

```
- `confirm_birth_details`: previews the resolved time basis (civil vs. apparent-solar) and, when a birthplace resolves against the bundled Vietnam province/city table, its coordinates; defaults to apparent-solar whenever a longitude is available (civil otherwise), and returns a confirmation summary plus a short-lived token bound to whichever basis is actually in effect.
```

- [ ] **Step 5: Update `docs/research/interpretation-accuracy-plan.md`**

In `docs/research/interpretation-accuracy-plan.md`, replace (line 73):

```
`timeBasis` defaults to `civil` for backward compatibility. `local-mean-solar` and `apparent-solar` require both timezone and longitude. The existing `standardLongitude` tool field is removed: the meridian is implied by the resolved UTC offset, including DST (`45cd5a8`). New MCP calls do not emit the legacy field.
```

with:

```
`timeBasis` defaults to `apparent-solar` for a birth chart whenever a longitude is resolved or supplied, civil otherwise; it defaults to `civil` unconditionally for a Liuyao cast (`docs/superpowers/specs/2026-08-30-apparent-solar-default-for-birth-charts-design.md`) — the original backward-compatibility rationale for a blanket civil default no longer applies, since Inner Lens has no external integrators pinned to the prior schema. `local-mean-solar` and `apparent-solar` require both timezone and longitude. The existing `standardLongitude` tool field is removed: the meridian is implied by the resolved UTC offset, including DST (`45cd5a8`). New MCP calls do not emit the legacy field.
```

- [ ] **Step 6: Add a pointer note to the superseded true-solar-time plan**

In `docs/superpowers/plans/2026-08-28-true-solar-time.md`, insert a new line immediately after line 18 (do not modify line 18 itself — it is a historical record of what was decided at the time):

```
- `timeBasis` defaults to `civil`; never silently opt a legacy request into solar correction.
  > **Superseded for birth charts only** by `docs/superpowers/specs/2026-08-30-apparent-solar-default-for-birth-charts-design.md`: `generate_personal_profile` now defaults to apparent-solar whenever a longitude is available, because Inner Lens has no external integrators pinned to the prior civil-default schema. Unchanged for Liuyao casting (`cast_liuyao`/`confirm_casting_details` still default to civil unconditionally).
```

- [ ] **Step 7: Run the full suite**

Run: `npm run check`
Expected: PASS — TypeScript build clean, all test files green including the three newly-added assumptions assertions.

- [ ] **Step 8: Commit**

```bash
git add README.md docs/architecture.md docs/research/interpretation-accuracy-plan.md docs/superpowers/plans/2026-08-28-true-solar-time.md test/http.test.ts test/e2e-three-systems.test.ts
git commit -m "docs: document the apparent-solar-by-default behavior and lock it in with regression assertions

Updates README, architecture.md, and interpretation-accuracy-plan.md
to state the actual per-flow default instead of the retired
civil-for-backward-compatibility claim. Adds a pointer note to the
true-solar-time plan recording the scoped, deliberate supersession.
Adds explicit assertions to the three full-transport tests that were
already silently exercising the new default, so a future regression
would be caught instead of passing by coincidence."
```

- [ ] **Step 9: Push and open a pull request**

```bash
git push -u origin claude/inner-lens-chart-issues-lsvgr0
```

Open a pull request from `claude/inner-lens-chart-issues-lsvgr0` to `main` summarizing all five tasks, linking the design spec, and noting the accepted breaking behavior change per Decision 8. Subscribe to PR activity per the standard workflow.

## Self-Review

**Spec coverage:**
- Decision 1 (birth-chart-only default) → Task 2.
- Decision 2 (Liuyao unchanged) → Task 2's casting regression guard test; restated explicitly in Task 4's policy wording.
- Decision 3 (scoped supersession of the true-solar-time constraint, documented not silently reversed) → Task 5, Step 6.
- Decision 4 (schema default removal is load-bearing) → Task 1, called out in Global Constraints.
- Decision 5 (single-source-of-truth builders) → Task 2.
- Decision 6 (confirm_birth_details summary wording) → Task 3.
- Decision 7 (confirm_casting_details unchanged) → no task touches `src/tools/confirm-casting-details.ts`; verified by inspection during spec-writing that it already presents both bases without forcing a choice.
- Decision 8 (accepted breaking change) → stated in Global Constraints; no compatibility shim anywhere in the plan.
- Policy wording (`BIRTH_CLARIFICATION_RULE`, `TIME_BASIS_AND_BOUNDARIES_RULE`) → Task 4.
- Documentation (README, architecture.md, interpretation-accuracy-plan.md, true-solar-time.md pointer) → Task 5.
- Testing approach's every listed item → Tasks 1 (schema), 2 (builders + profile.ts + two-call inversion + casting guard), 3 (summary wording), 5 (full-transport fixtures + final `npm run check`).

**Placeholder scan:** no TBD/TODO; every step has complete, runnable code or exact prose replacements, not descriptions of what to write.

**Type consistency:** `buildBirthConfirmationPayload`/`buildCastingConfirmationPayload` signatures are unchanged (same parameter and return types as PR #26 established) — only their internal defaulting expression changes. `generateProfile`'s local variable names (`timeBasis`, `dayBoundaryConvention`) are preserved across the refactor in Task 2 so every downstream reference in the same function keeps compiling without further edits.

**Scope check:** every task modifies only files already named in the spec's Data model changes section. No task touches `src/tools/liuyao.ts`, `src/tools/confirm-casting-details.ts`, or `src/tools/time-input.ts`'s `validateSolarTimeSelection` — all three are explicitly out of scope per Decisions 2/4 and Global Constraints, and the plan states why for each.

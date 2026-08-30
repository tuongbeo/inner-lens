# True Solar Time Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add one auditable civil/local-mean/apparent-solar time pipeline and integrate it consistently into Bazi, Ziwei, and Liuyao without overstating unsupported Liuyao calendrical features.

**Architecture:** A pure `src/time` subsystem owns Equation of Time, IANA timezone resolution, traditional hour/day-boundary rules, and boundary-sensitivity reporting. Calculator adapters convert their input calendar to a Gregorian civil datetime, call the shared normalizer, then apply only their system-specific convention (`lunar-typescript` sect or iztro `dayDivide`). Tool schemas collect the required choices; calculators remain stateless behind `CalculatorPort`.

**Tech Stack:** TypeScript 5.7, Node.js 20+, Vitest 3, Cloudflare Workers, `@js-temporal/polyfill` 0.5.1, `lunar-typescript` 1.8.6, iztro 2.6.0, Zod 3.24.

**Spec:** `docs/research/interpretation-accuracy-plan.md`, section “True Solar Time architecture”

## Global Constraints

- Keep Inner Lens stateless: no profile, casting-time, conversation, or interpretation persistence.
- Do not add an LLM or OpenAI API dependency; ChatGPT remains the interpretation layer.
- Use algorithm ID `noaa-gmd-fractional-year-v1`; longitude is positive east of Greenwich.
- `timeBasis` defaults to `civil`; never silently opt a legacy request into solar correction.
  > **Superseded for birth charts only** by `docs/superpowers/specs/2026-08-30-apparent-solar-default-for-birth-charts-design.md`: `generate_personal_profile` now defaults to apparent-solar whenever a longitude is available, because Inner Lens has no external integrators pinned to the prior civil-default schema. Unchanged for Liuyao casting (`cast_liuyao`/`confirm_casting_details` still default to civil unconditionally).
- `local-mean-solar` and `apparent-solar` require an IANA timezone and longitude.
- Pin `@js-temporal/polyfill` 0.5.1, `lunar-typescript` 1.8.6, and iztro 2.6.0 exactly so calendar and chart fixtures cannot drift under semver ranges.
- New MCP schemas must not expose `standardLongitude`; derive the meridian implied by the resolved UTC offset, including DST.
- Keep unrounded correction components in the audit record; round only the applied corrected timestamp to the nearest second.
- Reject invalid zones and DST gaps. Reject repeated civil times unless the caller chooses `earlier` or `later`.
- Use only two day-boundary profiles: `civil-midnight` and `zi-hour-start`.
- Preserve iztro late Zi as time index `12`; early Zi remains index `0`.
- Any iztro global configuration change must be synchronous and restored in `finally` before control returns.
- Liuyao time integration records a reproducible time audit only; it must not claim Na Jia, Six Relations, Six Spirits, Shi/Ying, month/day strength, or void branches.
- Interpretation and subject context remain limited to the current conversation.
- Preserve unrelated uncommitted work in the existing dirty worktree; stage only files named by each task.

---

## File structure

- Create `src/time/contracts.ts`: public types for time bases, civil parts, audit records, and boundary sensitivity.
- Create `src/time/equation-of-time.ts`: pure NOAA fractional-year Equation of Time calculation.
- Create `src/time/traditional-boundary.ts`: late-Zi index/date mapping and sensitivity classification.
- Create `src/time/solar-time-normalizer.ts`: IANA timezone resolution and civil/mean/apparent normalization.
- Create `src/time/birth-civil-time.ts`: Gregorian/lunar birth input conversion before normalization.
- Create `src/calculators/iztro-adapter.ts`: synchronous set/call/restore wrapper for request-local `dayDivide`.
- Create `src/tools/time-input.ts`: shared Zod fields and cross-field validation used by profile and Liuyao tools.
- Create `test/equation-of-time.test.ts`, `test/traditional-boundary.test.ts`, and `test/solar-time-normalizer.test.ts`: shared unit and boundary fixtures.
- Modify `src/core/contracts.ts`: attach explicit time selection to birth and optional Liuyao casting time.
- Modify Bazi, Ziwei, and Liuyao calculators plus their existing tests: consume the normalizer and return its audit.
- Modify profile/Liuyao tools, server instructions, HTTP tests, README, and architecture/status docs: expose and explain the contract accurately.

### Task 1: Pure solar-time math and traditional boundary primitives

**Files:**
- Create: `src/time/contracts.ts`
- Create: `src/time/equation-of-time.ts`
- Create: `src/time/traditional-boundary.ts`
- Create: `test/equation-of-time.test.ts`
- Create: `test/traditional-boundary.test.ts`

**Interfaces:**
- Consumes: Gregorian civil date/time components only; no calculator or MCP types.
- Produces: `TimeBasis`, `DayBoundaryConvention`, `CivilDateTimeParts`, `SolarTimeAudit`, `BoundarySensitivity`, `equationOfTimeMinutes()`, `traditionalTimeIndex()`, `traditionalEffectiveDate()`, and `buildBoundarySensitivity()`.

- [ ] **Step 1: Write failing Equation of Time fixtures**

```ts
// test/equation-of-time.test.ts
import { describe, expect, it } from "vitest";

import { equationOfTimeMinutes } from "../src/time/equation-of-time.js";

describe("equationOfTimeMinutes", () => {
  it.each([
    [{ year: 2000, month: 8, day: 1, hour: 16, minute: 54, second: 0 }, -6.4750042679],
    [{ year: 2026, month: 2, day: 11, hour: 12, minute: 0, second: 0 }, -14.1997476828],
    [{ year: 2026, month: 6, day: 13, hour: 12, minute: 0, second: 0 }, 0.3922542347],
    [{ year: 2026, month: 11, day: 3, hour: 23, minute: 45, second: 0 }, 16.3535830025],
  ])("matches NOAA fractional-year output for %o", (parts, expected) => {
    expect(equationOfTimeMinutes(parts)).toBeCloseTo(expected, 9);
  });

  it("stays within the documented approximation tolerance of the NREL SPA example", () => {
    const noaaApproximation = equationOfTimeMinutes({
      year: 2003, month: 10, day: 17, hour: 12, minute: 30, second: 30,
    });
    const nrelSpaEquationOfTime = 14.641510;
    expect(Math.abs(noaaApproximation - nrelSpaEquationOfTime)).toBeLessThan(0.25);
  });
});
```

The `14.641510` reference is the published NREL SPA example from [Solar Position Algorithm for Solar Radiation Applications](https://docs.nrel.gov/docs/fy08osti/34302.pdf). The production algorithm remains the declared NOAA approximation; this assertion detects gross drift while acknowledging that the algorithms are not numerically identical.

- [ ] **Step 2: Run the Equation of Time test and verify the missing-module failure**

Run: `npx vitest run test/equation-of-time.test.ts`

Expected: FAIL because `src/time/equation-of-time.ts` does not exist.

- [ ] **Step 3: Add the public time types and NOAA formula**

```ts
// src/time/contracts.ts
export const timeBases = ["civil", "local-mean-solar", "apparent-solar"] as const;
export type TimeBasis = (typeof timeBases)[number];

export const dayBoundaryConventions = ["civil-midnight", "zi-hour-start"] as const;
export type DayBoundaryConvention = (typeof dayBoundaryConventions)[number];

export type RepeatedTimeDisambiguation = "earlier" | "later";

export interface CivilDateTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

export interface SolarTimeInput {
  civilDateTime: CivilDateTimeParts;
  timezone: string;
  longitude?: number;
  timeBasis: TimeBasis;
  repeatedTimeDisambiguation?: RepeatedTimeDisambiguation;
}

export interface SolarTimeAudit {
  timeBasis: TimeBasis;
  timezone: string;
  longitude: number | null;
  inputLocalDateTime: string;
  utcInstant: string;
  utcOffsetMinutes: number;
  longitudeCorrectionMinutes: number | null;
  equationOfTimeMinutes: number;
  totalCorrectionMinutes: number;
  correctedLocalDateTime: string;
  corrected: CivilDateTimeParts;
  crossedCivilDate: boolean;
  changedHourBranch: boolean;
  algorithm: "noaa-gmd-fractional-year-v1";
  timezoneDataSource: "runtime-intl-iana";
  runtimeCompatibilityDate: "2026-08-24";
}

export interface BoundarySensitivity {
  materialChange: boolean;
  changedFields: Array<"civil-date" | "hour-branch" | "zi-day-convention">;
  dayBoundaryConvention: DayBoundaryConvention;
  effectiveTraditionalDate: string;
}
```

```ts
// src/time/equation-of-time.ts
import type { CivilDateTimeParts } from "./contracts.js";

function isLeapYear(year: number) {
  return year % 4 === 0 && year % 100 !== 0 || year % 400 === 0;
}

function dayOfYear({ year, month, day }: CivilDateTimeParts) {
  const start = Date.UTC(year, 0, 1);
  const current = Date.UTC(year, month - 1, day);
  return Math.floor((current - start) / 86_400_000) + 1;
}

/** NOAA GMD fractional-year approximation; result is minutes. */
export function equationOfTimeMinutes(parts: CivilDateTimeParts): number {
  const days = isLeapYear(parts.year) ? 366 : 365;
  const fractionalHour = parts.hour + parts.minute / 60 + parts.second / 3600;
  const gamma = 2 * Math.PI / days * (dayOfYear(parts) - 1 + (fractionalHour - 12) / 24);
  return 229.18 * (
    0.000075
    + 0.001868 * Math.cos(gamma)
    - 0.032077 * Math.sin(gamma)
    - 0.014615 * Math.cos(2 * gamma)
    - 0.040849 * Math.sin(2 * gamma)
  );
}
```

- [ ] **Step 4: Run the Equation of Time fixtures**

Run: `npx vitest run test/equation-of-time.test.ts`

Expected: PASS all four NOAA fixtures and the independent NREL tolerance check.

- [ ] **Step 5: Write failing traditional-hour and late-Zi tests**

```ts
// test/traditional-boundary.test.ts
import { describe, expect, it } from "vitest";

import { buildBoundarySensitivity, traditionalEffectiveDate, traditionalTimeIndex } from "../src/time/traditional-boundary.js";
import type { SolarTimeAudit } from "../src/time/contracts.js";

describe("traditional boundaries", () => {
  it.each([[0, 0], [1, 1], [21, 11], [23, 12]])("maps hour %i to iztro index %i", (hour, expected) => {
    expect(traditionalTimeIndex({ hour, minute: 0 })).toBe(expected);
  });

  it("models the two late-Zi day conventions without overlap", () => {
    const lateZi = { year: 2026, month: 11, day: 3, hour: 23, minute: 45, second: 0 };
    expect(traditionalEffectiveDate(lateZi, "civil-midnight")).toBe("2026-11-03");
    expect(traditionalEffectiveDate(lateZi, "zi-hour-start")).toBe("2026-11-04");
  });

  it("marks 23:45 as convention-sensitive even without a correction", () => {
    const audit = {
      corrected: { year: 2026, month: 11, day: 3, hour: 23, minute: 45, second: 0 },
      crossedCivilDate: false,
      changedHourBranch: false,
    } as SolarTimeAudit;
    expect(buildBoundarySensitivity(audit, "civil-midnight")).toEqual({
      materialChange: true,
      changedFields: ["zi-day-convention"],
      dayBoundaryConvention: "civil-midnight",
      effectiveTraditionalDate: "2026-11-03",
    });
  });
});
```

- [ ] **Step 6: Run the boundary tests and verify the missing-module failure**

Run: `npx vitest run test/traditional-boundary.test.ts`

Expected: FAIL because `src/time/traditional-boundary.ts` does not exist.

- [ ] **Step 7: Implement traditional index, date, and sensitivity helpers**

```ts
// src/time/traditional-boundary.ts
import type { BoundarySensitivity, CivilDateTimeParts, DayBoundaryConvention, SolarTimeAudit } from "./contracts.js";

export function traditionalTimeIndex(time: Pick<CivilDateTimeParts, "hour" | "minute">): number {
  if (time.hour === 23) return 12;
  if (time.hour === 0) return 0;
  return Math.floor((time.hour + 1) / 2);
}

function isoDate(parts: Pick<CivilDateTimeParts, "year" | "month" | "day">) {
  return `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
}

export function traditionalEffectiveDate(parts: CivilDateTimeParts, convention: DayBoundaryConvention): string {
  if (convention !== "zi-hour-start" || parts.hour !== 23) return isoDate(parts);
  const next = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + 1));
  return isoDate({ year: next.getUTCFullYear(), month: next.getUTCMonth() + 1, day: next.getUTCDate() });
}

export function buildBoundarySensitivity(audit: SolarTimeAudit, convention: DayBoundaryConvention): BoundarySensitivity {
  const changedFields: BoundarySensitivity["changedFields"] = [];
  if (audit.crossedCivilDate) changedFields.push("civil-date");
  if (audit.changedHourBranch) changedFields.push("hour-branch");
  if (audit.corrected.hour === 23) changedFields.push("zi-day-convention");
  return {
    materialChange: changedFields.length > 0,
    changedFields,
    dayBoundaryConvention: convention,
    effectiveTraditionalDate: traditionalEffectiveDate(audit.corrected, convention),
  };
}
```

- [ ] **Step 8: Run both pure test files**

Run: `npx vitest run test/equation-of-time.test.ts test/traditional-boundary.test.ts`

Expected: PASS.

- [ ] **Step 9: Commit the pure primitives**

```bash
git add src/time/contracts.ts src/time/equation-of-time.ts src/time/traditional-boundary.ts test/equation-of-time.test.ts test/traditional-boundary.test.ts
git commit -m "feat: add solar time primitives"
```

### Task 2: IANA-aware solar-time normalizer

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Create: `src/time/solar-time-normalizer.ts`
- Create: `test/solar-time-normalizer.test.ts`

**Interfaces:**
- Consumes: `SolarTimeInput`, `equationOfTimeMinutes()`, and `traditionalTimeIndex()` from Task 1.
- Produces: `normalizeSolarTime(input: SolarTimeInput): SolarTimeAudit` and `parseLocalDateTime(value: string): CivilDateTimeParts`.

- [ ] **Step 1: Pin the Temporal and calculator dependencies used by the fixtures**

Run: `npm install --save-exact @js-temporal/polyfill@0.5.1 lunar-typescript@1.8.6 iztro@2.6.0`

Expected: `package.json` contains exact versions for all three packages and `package-lock.json` records `@js-temporal/polyfill@0.5.1`, `lunar-typescript@1.8.6`, and `iztro@2.6.0`.

- [ ] **Step 2: Write normalizer tests for civil, apparent, rollover, and DST behavior**

```ts
// test/solar-time-normalizer.test.ts
import { describe, expect, it } from "vitest";

import { normalizeSolarTime, parseLocalDateTime } from "../src/time/solar-time-normalizer.js";

describe("normalizeSolarTime", () => {
  it("leaves civil time unchanged and resolves its instant", () => {
    const audit = normalizeSolarTime({
      civilDateTime: parseLocalDateTime("2000-08-01T16:54:00"),
      timezone: "Asia/Shanghai",
      timeBasis: "civil",
    });
    expect(audit).toMatchObject({
      utcInstant: "2000-08-01T08:54:00Z",
      utcOffsetMinutes: 480,
      totalCorrectionMinutes: 0,
      correctedLocalDateTime: "2000-08-01T16:54:00",
    });
  });

  it("combines longitude and Equation of Time for apparent solar time", () => {
    const audit = normalizeSolarTime({
      civilDateTime: parseLocalDateTime("2000-08-01T16:54:00"),
      timezone: "Asia/Shanghai",
      longitude: 104.0668,
      timeBasis: "apparent-solar",
    });
    expect(audit.longitudeCorrectionMinutes).toBeCloseTo(-63.7328, 6);
    expect(audit.equationOfTimeMinutes).toBeCloseTo(-6.4750042679, 9);
    expect(audit.totalCorrectionMinutes).toBeCloseTo(-70.2078042679, 9);
    expect(audit.correctedLocalDateTime).toBe("2000-08-01T15:43:48");
    expect(audit.changedHourBranch).toBe(false);
  });

  // Controller ruling: 16:54 -> 15:43:48 stays in traditional index 8.
  // Use the 23:45 fixture below for material branch/date sensitivity.

  it("reports a 23:45 correction that crosses midnight", () => {
    const audit = normalizeSolarTime({
      civilDateTime: parseLocalDateTime("2026-11-03T23:45:00"),
      timezone: "Asia/Ho_Chi_Minh",
      longitude: 105.8342,
      timeBasis: "apparent-solar",
    });
    expect(audit.totalCorrectionMinutes).toBeCloseTo(19.6903830025, 9);
    expect(audit.correctedLocalDateTime).toBe("2026-11-04T00:04:41");
    expect(audit).toMatchObject({ crossedCivilDate: true, changedHourBranch: true });
  });

  it("requires longitude for both solar time bases", () => {
    expect(() => normalizeSolarTime({
      civilDateTime: parseLocalDateTime("2026-01-01T12:00:00"),
      timezone: "Asia/Ho_Chi_Minh",
      timeBasis: "apparent-solar",
    })).toThrow("longitude is required for apparent-solar");
  });

  it("rejects invalid zones, DST gaps, and unresolved repeated times", () => {
    expect(() => normalizeSolarTime({
      civilDateTime: parseLocalDateTime("2026-01-01T12:00:00"), timezone: "Mars/Olympus", timeBasis: "civil",
    })).toThrow();
    expect(() => normalizeSolarTime({
      civilDateTime: parseLocalDateTime("2024-03-10T02:30:00"), timezone: "America/New_York", timeBasis: "civil",
    })).toThrow();
    expect(() => normalizeSolarTime({
      civilDateTime: parseLocalDateTime("2024-11-03T01:30:00"), timezone: "America/New_York", timeBasis: "civil",
    })).toThrow();
  });

  it("accepts explicit earlier/later disambiguation for a repeated time", () => {
    const base = {
      civilDateTime: parseLocalDateTime("2024-11-03T01:30:00"), timezone: "America/New_York", timeBasis: "civil" as const,
    };
    const earlier = normalizeSolarTime({ ...base, repeatedTimeDisambiguation: "earlier" });
    const later = normalizeSolarTime({ ...base, repeatedTimeDisambiguation: "later" });
    expect(earlier.utcInstant).toBe("2024-11-03T05:30:00Z");
    expect(later.utcInstant).toBe("2024-11-03T06:30:00Z");
  });
});
```

- [ ] **Step 3: Run the normalizer test and verify the missing-module failure**

Run: `npx vitest run test/solar-time-normalizer.test.ts`

Expected: FAIL because `src/time/solar-time-normalizer.ts` does not exist.

- [ ] **Step 4: Implement parsing, timezone resolution, correction components, and audit output**

```ts
// src/time/solar-time-normalizer.ts
import { Temporal } from "@js-temporal/polyfill";

import type { CivilDateTimeParts, SolarTimeAudit, SolarTimeInput } from "./contracts.js";
import { equationOfTimeMinutes } from "./equation-of-time.js";
import { traditionalTimeIndex } from "./traditional-boundary.js";

const LOCAL_DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;

export function parseLocalDateTime(value: string): CivilDateTimeParts {
  const match = LOCAL_DATE_TIME.exec(value);
  if (!match) throw new Error("local datetime must use YYYY-MM-DDTHH:MM[:SS] without a UTC offset");
  const [, year, month, day, hour, minute, second = "0"] = match;
  return { year: Number(year), month: Number(month), day: Number(day), hour: Number(hour), minute: Number(minute), second: Number(second) };
}

function toIso(parts: CivilDateTimeParts) {
  return `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}T${String(parts.hour).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}:${String(parts.second).padStart(2, "0")}`;
}

function fromPlain(value: Temporal.PlainDateTime): CivilDateTimeParts {
  return { year: value.year, month: value.month, day: value.day, hour: value.hour, minute: value.minute, second: value.second };
}

export function normalizeSolarTime(input: SolarTimeInput): SolarTimeAudit {
  if (input.timeBasis !== "civil" && input.longitude === undefined) {
    throw new Error(`longitude is required for ${input.timeBasis}`);
  }
  if (input.longitude !== undefined && (input.longitude < -180 || input.longitude > 180)) {
    throw new Error("longitude must be between -180 and 180 degrees");
  }

  const disambiguation = input.repeatedTimeDisambiguation ?? "reject";
  const zoned = Temporal.ZonedDateTime.from({ timeZone: input.timezone, ...input.civilDateTime }, { disambiguation });
  const plain = zoned.toPlainDateTime();
  const utcOffsetMinutes = zoned.offsetNanoseconds / 60_000_000_000;
  const longitudeCorrectionMinutes = input.longitude === undefined
    ? null
    : 4 * input.longitude - 60 * (utcOffsetMinutes / 60);
  const equationMinutes = equationOfTimeMinutes(input.civilDateTime);
  const totalCorrectionMinutes = input.timeBasis === "civil"
    ? 0
    : (longitudeCorrectionMinutes ?? 0) + (input.timeBasis === "apparent-solar" ? equationMinutes : 0);
  const correctedPlain = plain.add({ seconds: Math.round(totalCorrectionMinutes * 60) });
  const corrected = fromPlain(correctedPlain);

  return {
    timeBasis: input.timeBasis,
    timezone: input.timezone,
    longitude: input.longitude ?? null,
    inputLocalDateTime: toIso(input.civilDateTime),
    utcInstant: zoned.toInstant().toString(),
    utcOffsetMinutes,
    longitudeCorrectionMinutes,
    equationOfTimeMinutes: equationMinutes,
    totalCorrectionMinutes,
    correctedLocalDateTime: toIso(corrected),
    corrected,
    crossedCivilDate: plain.toPlainDate().toString() !== correctedPlain.toPlainDate().toString(),
    changedHourBranch: traditionalTimeIndex(input.civilDateTime) !== traditionalTimeIndex(corrected),
    algorithm: "noaa-gmd-fractional-year-v1",
    timezoneDataSource: "runtime-intl-iana",
    runtimeCompatibilityDate: "2026-08-24",
  };
}
```

- [ ] **Step 5: Run all shared time tests**

Run: `npx vitest run test/equation-of-time.test.ts test/traditional-boundary.test.ts test/solar-time-normalizer.test.ts`

Expected: PASS.

- [ ] **Step 6: Run TypeScript build to verify the polyfill bundles under NodeNext/ES2022**

Run: `npm run build`

Expected: PASS without Temporal or module-resolution errors.

- [ ] **Step 7: Commit the normalizer**

```bash
git add package.json package-lock.json src/time/solar-time-normalizer.ts test/solar-time-normalizer.test.ts
git commit -m "feat: normalize apparent solar time"
```

### Task 3: Public calculator contracts and shared MCP time fields

**Files:**
- Modify: `src/core/contracts.ts`
- Create: `src/tools/time-input.ts`
- Modify: `src/tools/profile.ts`
- Modify: `test/profile.test.ts`
- Modify: `test/http.test.ts`
- Modify: `test/bazi-calculator.test.ts`
- Modify: `test/ziwei-calculator.test.ts`
- Modify: `test/bazi-reflection.test.ts`

**Interfaces:**
- Consumes: `TimeBasis`, `DayBoundaryConvention`, and `RepeatedTimeDisambiguation` from Task 1.
- Produces: `TimeSelection`, `CastingTimeDetails`, shared Zod fields, `validateSolarTimeSelection()`, and a profile request containing exact time choices.

- [ ] **Step 1: Write failing profile contract tests**

Add these cases to `test/profile.test.ts`:

```ts
it("passes explicit apparent-solar choices to CalculatorPort", async () => {
  let captured: unknown;
  const capturing: CalculatorPort = {
    async calculate(request) {
      captured = request;
      return { system: request.system, rawProfile: {}, assumptions: [] };
    },
  };
  await generateProfile(new InsightService(capturing), {
    system: "ziwei",
    birthDate: "2026-11-03",
    birthTime: "23:45",
    timezone: "Asia/Ho_Chi_Minh",
    longitude: 105.8342,
    timeBasis: "apparent-solar",
    dayBoundaryConvention: "zi-hour-start",
    gender: "F",
    confirmedBirthDetails: true,
  });
  expect(captured).toMatchObject({
    birth: {
      timeBasis: "apparent-solar",
      dayBoundaryConvention: "zi-hour-start",
      repeatedTimeDisambiguation: undefined,
    },
  });
});

it("rejects apparent solar time without longitude", async () => {
  const result = await generateProfile(new InsightService(calculator), {
    system: "bazi",
    birthDate: "1990-01-01",
    birthTime: "08:00",
    timezone: "Asia/Ho_Chi_Minh",
    timeBasis: "apparent-solar",
    dayBoundaryConvention: "civil-midnight",
    gender: "M",
    confirmedBirthDetails: true,
  });
  expect(result.isError).toBe(true);
  expect(result.content[0].text).toContain("longitude is required for apparent-solar");
});
```

Update the MCP schema assertion in `test/http.test.ts`:

```ts
expect(body).toContain('"timeBasis"');
expect(body).toContain('"dayBoundaryConvention"');
expect(body).not.toContain('"standardLongitude"');
```

- [ ] **Step 2: Run the focused tests and verify type/schema failures**

Run: `npx vitest run test/profile.test.ts test/http.test.ts`

Expected: FAIL because the new fields do not exist or are not advertised.

- [ ] **Step 3: Extend the core request types**

```ts
// additions/replacements in src/core/contracts.ts
import type { DayBoundaryConvention, RepeatedTimeDisambiguation, TimeBasis } from "../time/contracts.js";

export interface TimeSelection {
  timezone: string;
  longitude?: number;
  timeBasis?: TimeBasis;
  dayBoundaryConvention?: DayBoundaryConvention;
  repeatedTimeDisambiguation?: RepeatedTimeDisambiguation;
}

export interface BirthDetails extends TimeSelection {
  subjectName?: string;
  birthDate: string;
  birthTime: string;
  place?: string;
  calendar?: "gregorian" | "lunar";
  isLeapMonth?: boolean;
  gender?: "M" | "F";
  /** Deprecated core-only compatibility input; new MCP schemas never expose it. */
  standardLongitude?: number;
}

export interface CastingTimeDetails extends TimeSelection {
  localDateTime: string;
}

export interface LiuyaoDetails {
  lines: [LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue];
  question: string;
  subjectName?: string;
  castingTime?: CastingTimeDetails;
}
```

Keep `standardLongitude` only as the deprecated core-only field shown above until Task 4 deletes the old Bazi correction. Make `birthTime` and `timezone` required at the calculator boundary so direct tests cannot bypass the confirmed tool contract.

- [ ] **Step 4: Add reusable Zod fields and cross-field validation**

```ts
// src/tools/time-input.ts
import { z } from "zod";

import type { DayBoundaryConvention, RepeatedTimeDisambiguation, TimeBasis } from "../time/contracts.js";

export const timeBasisField = z.enum(["civil", "local-mean-solar", "apparent-solar"])
  .default("civil")
  .describe("Time basis: civil, local mean solar, or apparent/true solar time.");
export const dayBoundaryConventionField = z.enum(["civil-midnight", "zi-hour-start"])
  .default("civil-midnight")
  .describe("Late-Zi convention: keep 23:00-23:59 on the civil date or assign it to the next traditional day.");
export const repeatedTimeDisambiguationField = z.enum(["earlier", "later"])
  .optional()
  .describe("Required only when a historical DST rollback repeats the supplied local time.");
export const timezoneField = z.string().min(1).describe("Confirmed IANA timezone, for example Asia/Ho_Chi_Minh.");
export const longitudeField = z.number().min(-180).max(180).optional()
  .describe("Longitude in degrees, positive east; required for either solar time basis.");
export const localDateTimeField = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/)
  .describe("Local datetime without UTC offset: YYYY-MM-DDTHH:MM[:SS].");

export interface ToolTimeSelection {
  timezone: string;
  longitude?: number;
  timeBasis?: TimeBasis;
  dayBoundaryConvention?: DayBoundaryConvention;
  repeatedTimeDisambiguation?: RepeatedTimeDisambiguation;
}

export function validateSolarTimeSelection(input: ToolTimeSelection): string | null {
  const basis = input.timeBasis ?? "civil";
  if (basis !== "civil" && input.longitude === undefined) return `longitude is required for ${basis}`;
  return null;
}
```

- [ ] **Step 5: Replace profile time fields and pass normalized choices**

In `src/tools/profile.ts`, import the shared fields and replace the old longitude/standard-longitude definitions:

```ts
timezone: timezoneField,
longitude: longitudeField,
timeBasis: timeBasisField,
dayBoundaryConvention: dayBoundaryConventionField,
repeatedTimeDisambiguation: repeatedTimeDisambiguationField,
```

Extend `ProfileInput` with the matching types, call `validateSolarTimeSelection(input)` before `service.getProfile()`, and pass:

```ts
timezone: input.timezone,
longitude: input.longitude,
timeBasis: input.timeBasis ?? "civil",
dayBoundaryConvention: input.dayBoundaryConvention ?? "civil-midnight",
repeatedTimeDisambiguation: input.repeatedTimeDisambiguation,
```

Remove every profile-tool reference to `standardLongitude`.

- [ ] **Step 6: Run profile and MCP schema tests**

Run: `npx vitest run test/profile.test.ts test/http.test.ts`

Expected: PASS.

- [ ] **Step 7: Run the build to enumerate direct calculator fixtures missing required timezone**

Run: `npm run build`

Expected: Type errors point to direct Bazi/Ziwei fixtures that predate the required timezone contract.

- [ ] **Step 8: Add an explicit timezone to every existing direct profile fixture**

Add `timezone: "Asia/Ho_Chi_Minh"` to the direct `birth` objects in `test/bazi-calculator.test.ts`, `test/ziwei-calculator.test.ts`, and `test/bazi-reflection.test.ts`. These are civil-basis compatibility fixtures, so do not add longitude or change chart expectations in this step.

- [ ] **Step 9: Re-run the build and focused tests**

Run: `npm run build && npx vitest run test/profile.test.ts test/http.test.ts test/bazi-calculator.test.ts test/ziwei-calculator.test.ts test/bazi-reflection.test.ts`

Expected: PASS.

- [ ] **Step 10: Commit the public time contract**

```bash
git add src/core/contracts.ts src/tools/time-input.ts src/tools/profile.ts test/profile.test.ts test/http.test.ts test/bazi-calculator.test.ts test/ziwei-calculator.test.ts test/bazi-reflection.test.ts
git commit -m "feat: expose explicit chart time conventions"
```

### Task 4: Bazi integration and lunar-input rollover fix

**Files:**
- Modify: `src/core/contracts.ts`
- Create: `src/time/birth-civil-time.ts`
- Modify: `src/calculators/bazi-calculator.ts`
- Modify: `test/bazi-calculator.test.ts`

**Interfaces:**
- Consumes: `BirthDetails`, `normalizeSolarTime()`, `buildBoundarySensitivity()`, and `lunar-typescript` calendar conversion.
- Produces: `resolveBirthCivilDateTime(birth: BirthDetails): CivilDateTimeParts` and Bazi `rawProfile.input.timeAudit`/`boundarySensitivity`.

- [ ] **Step 1: Replace the old longitude-only test with civil, apparent, and lunar rollover fixtures**

Use this complete test shape in `test/bazi-calculator.test.ts`:

```ts
it("preserves the upstream chart under the default civil basis", async () => {
  const result = await new BaziCalculator().calculate({
    system: "bazi",
    birth: { birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender: "M" },
  });
  expect(result.rawProfile).toMatchObject({
    input: { timeAudit: { timeBasis: "civil", correctedLocalDateTime: "2000-08-01T16:54:00" } },
    fourPillars: { year: "庚辰", month: "癸未", day: "辛卯" },
  });
});

it("applies longitude plus Equation of Time before calculating pillars", async () => {
  const result = await new BaziCalculator().calculate({
    system: "bazi",
    birth: {
      birthDate: "2000-08-01", birthTime: "16:54", timezone: "Asia/Shanghai", gender: "M",
      longitude: 104.0668, timeBasis: "apparent-solar", dayBoundaryConvention: "civil-midnight",
    },
  });
  expect(result.rawProfile).toMatchObject({
    input: {
      timeAudit: { correctedLocalDateTime: "2000-08-01T15:43:48", changedHourBranch: false },
      boundarySensitivity: { materialChange: false, changedFields: [] },
    },
  });
});

it("converts a lunar input to Gregorian civil time before a date rollover", async () => {
  const result = await new BaziCalculator().calculate({
    system: "bazi",
    birth: {
      calendar: "lunar", birthDate: "2026-09-25", birthTime: "23:45", timezone: "Asia/Ho_Chi_Minh",
      longitude: 105.8342, timeBasis: "apparent-solar", dayBoundaryConvention: "zi-hour-start", gender: "F",
    },
  });
  expect(result.rawProfile).toMatchObject({
    input: {
      sourceCalendarDate: "2026-09-25",
      civilGregorianDateTime: "2026-11-03T23:45:00",
      timeAudit: { correctedLocalDateTime: "2026-11-04T00:04:41", crossedCivilDate: true },
      boundarySensitivity: { materialChange: true, effectiveTraditionalDate: "2026-11-04" },
    },
  });
});
```

- [ ] **Step 2: Run the Bazi test and verify failures against the old audit/rollover behavior**

Run: `npx vitest run test/bazi-calculator.test.ts`

Expected: FAIL because the old calculator has no shared audit and applies correction after choosing the lunar date.

- [ ] **Step 3: Add calendar-to-civil conversion shared by Bazi and Ziwei**

```ts
// src/time/birth-civil-time.ts
import { Lunar } from "lunar-typescript";

import type { BirthDetails } from "../core/contracts.js";
import type { CivilDateTimeParts } from "./contracts.js";
import { parseLocalDateTime } from "./solar-time-normalizer.js";

export function resolveBirthCivilDateTime(birth: BirthDetails): CivilDateTimeParts {
  const civil = parseLocalDateTime(`${birth.birthDate}T${birth.birthTime.length === 5 ? `${birth.birthTime}:00` : birth.birthTime}`);
  if ((birth.calendar ?? "gregorian") === "gregorian") return civil;
  const lunar = Lunar.fromYmdHms(
    civil.year,
    birth.isLeapMonth ? -civil.month : civil.month,
    civil.day,
    civil.hour,
    civil.minute,
    civil.second,
  );
  const solar = lunar.getSolar();
  return {
    year: solar.getYear(), month: solar.getMonth(), day: solar.getDay(),
    hour: solar.getHour(), minute: solar.getMinute(), second: solar.getSecond(),
  };
}
```

- [ ] **Step 4: Replace Bazi's private correction with the shared normalizer**

In `src/calculators/bazi-calculator.ts`, delete `correctSolarTime()` and its `standardLongitude` assumptions. Delete the deprecated `standardLongitude` field from `BirthDetails` in `src/core/contracts.ts` in the same change. Build the calculation input as follows:

```ts
const civil = resolveBirthCivilDateTime(request.birth);
const timeBasis = request.birth.timeBasis ?? "civil";
const dayBoundaryConvention = request.birth.dayBoundaryConvention ?? "civil-midnight";
const timeAudit = normalizeSolarTime({
  civilDateTime: civil,
  timezone: request.birth.timezone,
  longitude: request.birth.longitude,
  timeBasis,
  repeatedTimeDisambiguation: request.birth.repeatedTimeDisambiguation,
});
const corrected = timeAudit.corrected;
const solar = Solar.fromYmdHms(
  corrected.year, corrected.month, corrected.day,
  corrected.hour, corrected.minute, corrected.second,
);
const eightChar = solar.getLunar().getEightChar();
eightChar.setSect(dayBoundaryConvention === "zi-hour-start" ? 1 : 2);
const boundarySensitivity = buildBoundarySensitivity(timeAudit, dayBoundaryConvention);
```

Return the original calendar date, Gregorian civil datetime, `timeAudit`, `dayBoundaryConvention`, and `boundarySensitivity` under `rawProfile.input`. Replace free-text assumptions with:

```ts
`Time basis ${timeBasis} was applied with ${dayBoundaryConvention}.`,
"Equation of Time is applied only when timeBasis is apparent-solar.",
```

- [ ] **Step 5: Run Bazi tests**

Run: `npx vitest run test/bazi-calculator.test.ts`

Expected: PASS all civil, apparent, and lunar-rollover fixtures.

- [ ] **Step 6: Run Bazi reflection tests to catch downstream raw-profile regressions**

Run: `npx vitest run test/bazi-reflection.test.ts`

Expected: PASS; reflection helpers continue reading pillars/life cycles and ignore the additive time audit.

- [ ] **Step 7: Commit Bazi integration**

```bash
git add src/core/contracts.ts src/time/birth-civil-time.ts src/calculators/bazi-calculator.ts test/bazi-calculator.test.ts
git commit -m "feat: apply apparent solar time to bazi"
```

### Task 5: Ziwei integration with request-isolated day conventions

**Files:**
- Create: `src/calculators/iztro-adapter.ts`
- Modify: `src/calculators/ziwei-calculator.ts`
- Modify: `test/ziwei-calculator.test.ts`

**Interfaces:**
- Consumes: `resolveBirthCivilDateTime()`, `normalizeSolarTime()`, `traditionalTimeIndex()`, `buildBoundarySensitivity()`, and iztro configuration.
- Produces: `withIztroDayDivide<T>(dayDivide, calculate): T` and Ziwei charts using corrected Gregorian date/time plus request-local `dayDivide`.

- [ ] **Step 1: Add failing late-Zi, TST rollover, and isolation tests**

Append to `test/ziwei-calculator.test.ts`:

```ts
import { astro } from "iztro";

it("preserves late Zi as iztro index 12", async () => {
  const result = await new ZiweiCalculator().calculate({
    system: "ziwei",
    birth: {
      birthDate: "1991-09-01", birthTime: "23:45", timezone: "Asia/Ho_Chi_Minh",
      timeBasis: "civil", dayBoundaryConvention: "zi-hour-start", gender: "M",
    },
  });
  expect(result.rawProfile).toMatchObject({
    input: {
      timeIndex: 12,
      dayBoundaryConvention: "zi-hour-start",
      boundarySensitivity: { changedFields: ["zi-day-convention"] },
    },
  });
});

it("normalizes a 23:45 apparent-solar rollover before choosing the chart date", async () => {
  const result = await new ZiweiCalculator().calculate({
    system: "ziwei",
    birth: {
      birthDate: "2026-11-03", birthTime: "23:45", timezone: "Asia/Ho_Chi_Minh", longitude: 105.8342,
      timeBasis: "apparent-solar", dayBoundaryConvention: "civil-midnight", gender: "F",
    },
  });
  expect(result.rawProfile).toMatchObject({
    input: {
      chartSolarDate: "2026-11-04",
      timeIndex: 0,
      timeAudit: { correctedLocalDateTime: "2026-11-04T00:04:41" },
    },
  });
});

it("restores iztro global dayDivide after every calculation", async () => {
  const before = astro.getConfig().dayDivide;
  await new ZiweiCalculator().calculate({
    system: "ziwei",
    birth: {
      birthDate: "1991-09-01", birthTime: "23:45", timezone: "Asia/Ho_Chi_Minh",
      timeBasis: "civil", dayBoundaryConvention: "civil-midnight", gender: "M",
    },
  });
  expect(astro.getConfig().dayDivide).toBe(before);
});
```

Update the existing 21:00 regression fixture to include `timezone: "Asia/Ho_Chi_Minh"`; its identity expectations remain unchanged.

- [ ] **Step 2: Run Ziwei tests and verify time-index/audit failures**

Run: `npx vitest run test/ziwei-calculator.test.ts`

Expected: FAIL because 23:45 currently maps to index `0`, no normalizer is called, and no isolation adapter exists.

- [ ] **Step 3: Add a synchronous set/call/restore iztro adapter**

```ts
// src/calculators/iztro-adapter.ts
import { astro } from "iztro";

export function withIztroDayDivide<T>(dayDivide: "current" | "forward", calculate: () => T): T {
  const previous = astro.getConfig().dayDivide;
  astro.config({ dayDivide });
  try {
    return calculate();
  } finally {
    astro.config({ dayDivide: previous });
  }
}
```

Do not put `await` inside this adapter or inside the callback. `astro.bySolar()` is synchronous; keeping the entire mutation/call/restore sequence in one synchronous stack prevents request interleaving.

- [ ] **Step 4: Normalize before choosing date/index and call iztro through the adapter**

Replace Ziwei's date/hour preparation with:

```ts
const civil = resolveBirthCivilDateTime(request.birth);
const timeBasis = request.birth.timeBasis ?? "civil";
const dayBoundaryConvention = request.birth.dayBoundaryConvention ?? "civil-midnight";
const timeAudit = normalizeSolarTime({
  civilDateTime: civil,
  timezone: request.birth.timezone,
  longitude: request.birth.longitude,
  timeBasis,
  repeatedTimeDisambiguation: request.birth.repeatedTimeDisambiguation,
});
const corrected = timeAudit.corrected;
const chartSolarDate = `${corrected.year}-${String(corrected.month).padStart(2, "0")}-${String(corrected.day).padStart(2, "0")}`;
const timeIndex = traditionalTimeIndex(corrected);
const dayDivide = dayBoundaryConvention === "zi-hour-start" ? "forward" : "current";
const chart = withIztroDayDivide(dayDivide, () =>
  astro.bySolar(chartSolarDate, timeIndex, gender === "M" ? "male" : "female", true),
);
const boundarySensitivity = buildBoundarySensitivity(timeAudit, dayBoundaryConvention);
```

Always pass the corrected Gregorian date to `astro.bySolar`; `resolveBirthCivilDateTime()` has already handled lunar input. Return `sourceCalendarDate`, `civilGregorianDateTime`, `chartSolarDate`, `timeIndex`, `timeBasis`, `dayBoundaryConvention`, `timeAudit`, and `boundarySensitivity` under `rawProfile.input`.

- [ ] **Step 5: Run Ziwei tests twice to detect leaked global state**

Run: `npx vitest run test/ziwei-calculator.test.ts && npx vitest run test/ziwei-calculator.test.ts`

Expected: both runs PASS with identical results and restored iztro configuration.

- [ ] **Step 6: Commit Ziwei integration**

```bash
git add src/calculators/iztro-adapter.ts src/calculators/ziwei-calculator.ts test/ziwei-calculator.test.ts
git commit -m "feat: apply request-local solar time to ziwei"
```

### Task 6: Reproducible Liuyao casting-time audit

**Files:**
- Modify: `src/tools/liuyao.ts`
- Modify: `src/calculators/liuyao-calculator.ts`
- Modify: `test/liuyao-calculator.test.ts`
- Modify: `test/http.test.ts`

**Interfaces:**
- Consumes: `CastingTimeDetails`, shared tool time fields, `parseLocalDateTime()`, `normalizeSolarTime()`, and `buildBoundarySensitivity()`.
- Produces: optional `rawProfile.castingTime` audit for manual casts and required casting-time input for randomized casts; hexagram structure remains unchanged.

- [ ] **Step 1: Add failing manual and randomized casting-time tests**

Add to `test/liuyao-calculator.test.ts`:

```ts
it("keeps a manual cast structural-only when no casting time is supplied", async () => {
  const result = await new LiuyaoCalculator().calculate({
    system: "liuyao",
    liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "What should I reflect on?" },
  });
  expect(result.rawProfile.castingTime).toBeNull();
  expect(result.assumptions).toContain("No casting time was supplied; calendrical Liuyao features are not calculated.");
});

it("returns an apparent-solar audit without changing supplied lines", async () => {
  const result = await new LiuyaoCalculator().calculate({
    system: "liuyao",
    liuyao: {
      lines: [6, 7, 8, 9, 8, 7], question: "How should I approach this decision?",
      castingTime: {
        localDateTime: "2026-11-03T23:45:00", timezone: "Asia/Ho_Chi_Minh", longitude: 105.8342,
        timeBasis: "apparent-solar", dayBoundaryConvention: "zi-hour-start",
      },
    },
  });
  expect(result.rawProfile).toMatchObject({
    lines: [{ value: 6 }, { value: 7 }, { value: 8 }, { value: 9 }, { value: 8 }, { value: 7 }],
    castingTime: {
      timeAudit: { correctedLocalDateTime: "2026-11-04T00:04:41" },
      boundarySensitivity: { materialChange: true, effectiveTraditionalDate: "2026-11-04" },
      calendricalFeaturesApplied: false,
    },
  });
});
```

Update the randomized-cast test input:

```ts
const result = await castLiuyaoWithRandom({
  question: "How should I approach this meeting?",
  subjectName: "Nguyen Van A",
  castAtLocal: "2026-08-28T22:15:00",
  timezone: "Asia/Ho_Chi_Minh",
  longitude: 106.6297,
  timeBasis: "apparent-solar",
  dayBoundaryConvention: "civil-midnight",
  confirmedQuestion: true,
  confirmedCastingDetails: true,
}, random);
expect(result.structuredContent).toMatchObject({
  castingMethod: "three-coins:web-crypto",
  rawProfile: { castingTime: { calendricalFeaturesApplied: false } },
});
```

- [ ] **Step 2: Run Liuyao tests and verify missing casting-time behavior**

Run: `npx vitest run test/liuyao-calculator.test.ts`

Expected: FAIL because the tool and calculator ignore casting time.

- [ ] **Step 3: Add time fields to both Liuyao schemas with different requiredness**

In `src/tools/liuyao.ts`, add these fields to `castLiuyaoInputSchema`:

```ts
castAtLocal: localDateTimeField,
timezone: timezoneField,
longitude: longitudeField,
timeBasis: timeBasisField,
dayBoundaryConvention: dayBoundaryConventionField,
repeatedTimeDisambiguation: repeatedTimeDisambiguationField,
confirmedCastingDetails: z.literal(true).describe("Set true after confirming the local casting time, IANA timezone, and casting location in this conversation."),
```

Add the same fields as `.optional()` to `liuyaoInputSchema`, except `timeBasis`, `dayBoundaryConvention`, and disambiguation remain optional without defaults. Before calculation enforce: if any casting-time field is supplied, `castAtLocal` and `timezone` must both exist; if the selected basis is solar, longitude must exist.

Add these exact tool input types and make the randomized cast carry all time fields into the manual calculation path:

```ts
type LiuyaoQuestionInput = {
  question: string;
  subjectName?: string;
  confirmedQuestion: true;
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
  & { confirmedCastingDetails: true };

type ManualLiuyaoToolInput = LiuyaoQuestionInput & OptionalCastingTimeInput & {
  lines: [LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue];
};

type RandomLiuyaoToolInput = LiuyaoQuestionInput & ConfirmedCastingTimeInput;
```

Use `RandomLiuyaoToolInput` for `castLiuyao()` and `castLiuyaoWithRandom()`, and `ManualLiuyaoToolInput` for `calculateLiuyao()`. After casting the lines, call:

```ts
const response = await calculateLiuyao({ ...input, lines });
```

Construct the calculator time object with:

```ts
const castingTime = input.castAtLocal && input.timezone ? {
  localDateTime: input.castAtLocal,
  timezone: input.timezone,
  longitude: input.longitude,
  timeBasis: input.timeBasis ?? "civil",
  dayBoundaryConvention: input.dayBoundaryConvention ?? "civil-midnight",
  repeatedTimeDisambiguation: input.repeatedTimeDisambiguation,
} : undefined;
```

Pass `castingTime` to `LiuyaoCalculator`. `cast_liuyao` must always provide it because its schema fields are required.

- [ ] **Step 4: Normalize and return Liuyao time metadata without deriving missing features**

In `src/calculators/liuyao-calculator.ts`, calculate this before returning:

```ts
const castingTime = request.liuyao.castingTime;
const normalizedCastingTime = castingTime ? (() => {
  const dayBoundaryConvention = castingTime.dayBoundaryConvention ?? "civil-midnight";
  const timeAudit = normalizeSolarTime({
    civilDateTime: parseLocalDateTime(castingTime.localDateTime),
    timezone: castingTime.timezone,
    longitude: castingTime.longitude,
    timeBasis: castingTime.timeBasis ?? "civil",
    repeatedTimeDisambiguation: castingTime.repeatedTimeDisambiguation,
  });
  return {
    timeAudit,
    dayBoundaryConvention,
    boundarySensitivity: buildBoundarySensitivity(timeAudit, dayBoundaryConvention),
    calendricalFeaturesApplied: false,
  };
})() : null;
```

Return it as `rawProfile.castingTime`. Add exactly one of these assumptions:

```ts
normalizedCastingTime
  ? "Casting time is normalized for audit only; Na Jia and calendrical Liuyao features are not calculated."
  : "No casting time was supplied; calendrical Liuyao features are not calculated."
```

- [ ] **Step 5: Assert MCP schemas expose randomized casting time**

In `test/http.test.ts`, after `tools/list`, assert:

```ts
expect(body).toContain('"castAtLocal"');
expect(body).toContain("casting time and casting location");
```

Update the existing HTTP `calculate_liuyao_chart` call only if its manual schema defaults change; structural-only manual calls must remain accepted.

- [ ] **Step 6: Run Liuyao and HTTP tests**

Run: `npx vitest run test/liuyao-calculator.test.ts test/http.test.ts`

Expected: PASS; manual no-time input remains structural-only, randomized input records an audit, and the six line values are unchanged.

- [ ] **Step 7: Commit Liuyao time provenance**

```bash
git add src/tools/liuyao.ts src/calculators/liuyao-calculator.ts test/liuyao-calculator.test.ts test/http.test.ts
git commit -m "feat: record liuyao casting time audit"
```

### Task 7: Tool guidance, product documentation, and migration wording

**Files:**
- Modify: `src/policies/conversation-policy.ts`
- Modify: `src/server/create-server.ts`
- Modify: `README.md`
- Modify: `docs/architecture.md`
- Modify: `docs/migration/mcp-tianji-analysis.md`
- Modify: `docs/private-beta-implementation-status.md`
- Modify: `docs/research/interpretation-accuracy-plan.md`
- Modify: `test/http.test.ts`

**Interfaces:**
- Consumes: the final tool field names and audit semantics from Tasks 3–6.
- Produces: host-visible instructions that clarify time basis, location, `23:45` sensitivity, and Liuyao limitations.

- [ ] **Step 1: Add failing instruction and capability assertions**

In `test/http.test.ts`, extend the initialize/tools-list assertions:

```ts
expect(body).toContain("apparent solar time");
expect(body).toContain("23:00-23:59");
expect(body).toContain("do not silently choose a Zi-hour convention");
expect(body).toContain("casting location");
```

- [ ] **Step 2: Run the HTTP tests and verify the missing-copy failure**

Run: `npx vitest run test/http.test.ts`

Expected: FAIL because current server copy describes only optional longitude correction and lacks the Zi-hour rule.

- [ ] **Step 3: Update cross-tool conversation policy**

Add this exact policy block to `SERVER_INSTRUCTIONS` in `src/policies/conversation-policy.ts`:

```text
TIME BASIS AND BOUNDARIES
- Civil time is the default for backward compatibility. Call apparent solar time only after confirming IANA timezone and longitude.
- For 23:00-23:59, or whenever correction changes the date or two-hour branch, state the selected day-boundary convention before interpretation.
- If boundarySensitivity.materialChange is true, explain the changed fields and do not silently choose a Zi-hour convention.
- A Liuyao casting-time audit does not imply that Na Jia, Six Relations, Six Spirits, month/day strength, or void branches were calculated.
```

- [ ] **Step 4: Update tool descriptions and service capabilities**

Change `generate_personal_profile` description to require confirmation of time basis/day convention when relevant and to mention material boundary sensitivity. Change `cast_liuyao` description to require casting time, IANA timezone, casting location/longitude for apparent solar time, and `confirmedCastingDetails=true`. Keep `calculate_liuyao_chart` permissive for historical structural-only input.

Extend `get_service_capabilities` with:

```ts
timeNormalization: {
  supportedBases: ["civil", "local-mean-solar", "apparent-solar"],
  dayBoundaryConventions: ["civil-midnight", "zi-hour-start"],
  algorithm: "noaa-gmd-fractional-year-v1",
},
liuyaoCalendricalFeatures: "not-yet-calculated",
```

- [ ] **Step 5: Correct product and migration documentation**

Make these concrete documentation changes:

- In `README.md`, replace the current Bazi “true-solar-time correction” claim with the three supported time bases and state that apparent solar time includes Equation of Time.
- In `docs/architecture.md`, add the `src/time` subsystem between tool validation and `CalculatorPort`; state that it has no HTTP, storage, geocoding, or interpretation responsibility.
- In `docs/migration/mcp-tianji-analysis.md`, label the migrated longitude-only formula as local mean solar time and explain why it is superseded.
- In `docs/private-beta-implementation-status.md`, list Bazi and Ziwei TST as complete only after Tasks 1–6 pass; list Liuyao as “casting-time audit only”.
- In `docs/research/interpretation-accuracy-plan.md`, retain the approved architecture and mark its implementation status using commit SHAs only after those commits exist.

Link the technical claims to [IANA Time Zone Database](https://www.iana.org/time-zones), [NOAA General Solar Position Calculations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF), [NREL SPA](https://midcdmz.nrel.gov/spa/), [iztro configuration](https://www.iztro.com/posts/config-n-plugin), and [6tail Ganzhi documentation](https://6tail.cn/calendar/lunar.ganzhi.html).

- [ ] **Step 6: Run HTTP tests and Markdown diff checks**

Run: `npx vitest run test/http.test.ts`

Expected: PASS.

Run: `git diff --check`

Expected: no whitespace errors.

- [ ] **Step 7: Commit policy and documentation**

```bash
git add src/policies/conversation-policy.ts src/server/create-server.ts README.md docs/architecture.md docs/migration/mcp-tianji-analysis.md docs/private-beta-implementation-status.md docs/research/interpretation-accuracy-plan.md test/http.test.ts
git commit -m "docs: define solar time and Zi-hour policy"
```

### Task 8: Full regression, Worker packaging, and real-host acceptance

**Files:**
- Modify only when a failing check identifies a defect in files already owned by Tasks 1–7.
- Verify: all `src/**/*.ts`, `test/**/*.ts`, `package.json`, `package-lock.json`, `wrangler.jsonc`, and MCP host behavior.

**Interfaces:**
- Consumes: the completed feature from Tasks 1–7.
- Produces: a green local suite, a Cloudflare-compatible bundle, and recorded evidence that ChatGPT can invoke the refreshed tools in a new chat.

- [ ] **Step 1: Run the complete project gate**

Run: `npm run check`

Expected: TypeScript build passes and all Vitest tests pass.

- [ ] **Step 2: Run time-boundary tests in isolation to rule out order dependence**

Run: `npx vitest run test/solar-time-normalizer.test.ts test/bazi-calculator.test.ts test/ziwei-calculator.test.ts test/liuyao-calculator.test.ts --sequence.shuffle --sequence.seed=2345`

Expected: PASS with the printed seed and no iztro configuration leakage.

- [ ] **Step 3: Produce a Cloudflare dry-run bundle**

Run:

```bash
task_tmp_dir="$(mktemp -d /tmp/inner-lens-tst.XXXXXX)"
npx wrangler deploy --dry-run --outdir "$task_tmp_dir"
find "$task_tmp_dir" -maxdepth 2 -type f -print
```

Expected: Wrangler exits `0`, reports the Worker bundle, and does not report unsupported Temporal/Node APIs. Remove only the printed temporary directory after inspection.

- [ ] **Step 4: Exercise MCP initialize, tools/list, and calls through the Worker test surface**

Run: `npx vitest run test/http.test.ts --reporter=verbose`

Expected: initialize advertises instructions/version; tools/list includes time fields; a manual Liuyao call still succeeds; profile schema contains no `standardLongitude`.

- [ ] **Step 5: Review the final diff for scope and terminology**

Run:

```bash
git diff --check
git diff --stat
rg -n "standardLongitude|True solar time was adjusted|true-solar-time correction" src test README.md docs
```

Expected: no whitespace errors; diff contains only planned files; the terminology search returns no live schema or product claim that treats longitude-only correction as complete TST. Historical analysis may mention the old term only while explicitly correcting it.

- [ ] **Step 6: Deploy through the existing approved release path**

Run only with the repository owner's deployment authorization: `npm run deploy`

Expected: Wrangler reports the deployed Worker version and `/health` continues returning `status: ok`. Record the deployment version in `docs/private-beta-implementation-status.md`.

- [ ] **Step 7: Validate through the actual ChatGPT selected-app surface**

In ChatGPT, refresh/reconnect Inner Lens, start a new chat, select the app, and run these cases:

1. Bazi civil baseline: `2000-08-01 16:54`, `Asia/Shanghai`, no correction.
2. Bazi apparent solar: same input, longitude `104.0668`; verify corrected `15:43:48` with `changedHourBranch=false` and no material-boundary disclosure. Controller ruling: both times are traditional index 8; case 3 is the material rollover acceptance.
3. Ziwei boundary: `2026-11-03 23:45`, `Asia/Ho_Chi_Minh`, longitude `105.8342`; verify the app asks or states the Zi-hour convention and exposes rollover sensitivity.
4. Random Liuyao: provide casting time/location; verify the result says the audit does not include Na Jia or calendrical strength.
5. Start another new chat and verify no subject/chart facts from cases 1–4 appear.

Expected: each invocation returns real tool output rather than `Unknown tool`; interpretations use only the current chat; material boundary changes are disclosed before deep interpretation.

- [ ] **Step 8: Commit acceptance evidence if Task 6 or 7 updated status documentation**

```bash
git add docs/private-beta-implementation-status.md
git commit -m "docs: record solar time acceptance"
```

If the status document did not change after the last commit, skip this commit rather than creating an empty commit.

## Acceptance checklist

- [ ] Longitude-only correction is never labeled complete true/apparent solar time.
- [ ] Civil, local-mean-solar, and apparent-solar outputs expose all correction components.
- [ ] `23:45` maps to iztro index `12` before any correction and becomes index `0` if correction crosses midnight.
- [ ] Both late-Zi conventions are explicit, tested, and isolated between requests.
- [ ] Lunar birth input is converted to Gregorian civil time before a correction that can roll the date.
- [ ] Invalid timezone, DST gap, and unresolved repeated time are rejected.
- [ ] Bazi and Ziwei use the corrected datetime for chart generation.
- [ ] Liuyao records corrected casting time without claiming unavailable Wen Wang Gua features.
- [ ] Default civil requests preserve existing regression charts.
- [ ] Full tests, Cloudflare dry-run packaging, and real selected-app/new-chat calls pass.

# Liuyao Calculation Core Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a stateless, auditable Liuyao calculation core with correct three-coin probabilities, timezone-aware calendar context, and exhaustive verification.

**Architecture:** Pure calculator functions consume six validated line values and a calendar context. A dependency-injected service owns cryptographic casting, clock/ID generation, timezone conversion, and the audit envelope; MCP and UI concerns remain outside this plan.

**Tech Stack:** TypeScript 5.7+, Vitest 3, Web Crypto, `lunar-typescript` 1.8.6, Cloudflare Workers runtime.

**Spec:** `docs/superpowers/specs/2026-08-24-inner-lens-private-beta-plugin-design.md`

## Global Constraints

- Six rounds are ordered bottom-to-top; each round represents three simultaneous independent coins.
- Coin values are yin `2` and yang `3`; line values `6/7/8/9` have probability `1/8, 3/8, 3/8, 1/8`.
- Production casting uses `crypto.getRandomValues`; `Math.random` is prohibited.
- The public architecture remains stateless: no persistence, accounts, or reading history.
- `lunar-typescript` is the only shared calendar calculator; neither `BaziCalculator` nor `ZiweiCalculator` is called by Liuyao.
- Ported source is reviewed from `tuongbeo/mcp-tianji` commit `96a427993bdc369a2e54a25832d497181c92450a`.
- No manual line entry is exposed through the MCP surface in this phase.

---

## File structure

| File | Responsibility |
|---|---|
| `src/core/liuyao-contracts.ts` | Versioned domain types and injected port interfaces |
| `src/data/hexagram-data.ts` | Reviewed 64-hexagram King Wen data and binary maps |
| `src/core/chinese-calendar-context.ts` | IANA timezone conversion and exact Ganzhi/JieQi context |
| `src/calculators/three-coin-caster.ts` | Cryptographic six-round casting and coin audit |
| `src/calculators/liuyao-calculator.ts` | Bát cung, Shi/Ying, Najia, six relatives/spirits, void, strength, changed hexagram |
| `src/core/liuyao-service.ts` | Orchestrate cast, calendar context, calculation, ID, and audit |
| `test/hexagram-data.test.ts` | 64-entry mapping integrity |
| `test/chinese-calendar-context.test.ts` | timezone, midnight, DST, and JieQi boundaries |
| `test/three-coin-caster.test.ts` | eight coin outcomes and CSPRNG behavior |
| `test/liuyao-calculator.test.ts` | golden and exhaustive domain verification |
| `test/liuyao-service.test.ts` | stable audit envelope and dependency injection |

### Task 1: Versioned contracts and 64-hexagram data

**Files:**
- Create: `src/core/liuyao-contracts.ts`
- Create: `src/data/hexagram-data.ts`
- Create: `test/hexagram-data.test.ts`

**Interfaces:**
- Consumes: no project-local interface.
- Produces: `LiuyaoLineValue`, `CoinValue`, `LiuyaoCalendarContext`, `LiuyaoCalculationResult`, `LiuyaoCastResult`, `EntropySource`, `Clock`, and `IdGenerator`.

- [ ] **Step 1: Write the failing data-integrity test**

```ts
import { describe, expect, it } from "vitest";
import { BINARY_TO_KW, HEXAGRAM_DATA, KW_TO_BINARY } from "../src/data/hexagram-data.js";

describe("hexagram data", () => {
  it("contains a bijection for all 64 six-line binaries", () => {
    expect(Object.keys(HEXAGRAM_DATA)).toHaveLength(64);
    expect(Object.keys(BINARY_TO_KW)).toHaveLength(64);
    expect(Object.keys(KW_TO_BINARY)).toHaveLength(64);
    for (let kw = 1; kw <= 64; kw += 1) {
      const binary = KW_TO_BINARY[kw];
      expect(binary).toMatch(/^[01]{6}$/);
      expect(BINARY_TO_KW[binary!]).toBe(kw);
      expect(HEXAGRAM_DATA[kw]).toMatchObject({ name: expect.any(String) });
      expect(Object.keys(HEXAGRAM_DATA[kw]!.lines)).toHaveLength(6);
    }
  });

  it("pins the four independently reviewed upper/lower mappings", () => {
    expect([BINARY_TO_KW["010110"], HEXAGRAM_DATA[47]?.name]).toEqual([47, "困"]);
    expect([BINARY_TO_KW["110010"], HEXAGRAM_DATA[60]?.name]).toEqual([60, "节"]);
    expect([BINARY_TO_KW["000001"], HEXAGRAM_DATA[23]?.name]).toEqual([23, "剥"]);
    expect([BINARY_TO_KW["001000"], HEXAGRAM_DATA[15]?.name]).toEqual([15, "谦"]);
  });
});
```

- [ ] **Step 2: Run the test and verify the missing modules fail**

Run: `npm test -- test/hexagram-data.test.ts`

Expected: FAIL because `src/data/hexagram-data.ts` does not exist.

- [ ] **Step 3: Add exact domain contracts**

```ts
export type CoinValue = 2 | 3;
export type LiuyaoLineValue = 6 | 7 | 8 | 9;
export type LiuyaoLinePosition = 1 | 2 | 3 | 4 | 5 | 6;
export type LinePolarity = "yin" | "yang";

export interface LiuyaoCalendarContext {
  castAt: string;
  timezone: string;
  localDateTime: string;
  dayGanZhi: string;
  dayStem: string;
  monthBranch: string;
  voidBranches: [string, string];
  previousJie: { name: string; localDateTime: string };
  nextJie: { name: string; localDateTime: string };
}

export interface CoinRound {
  position: LiuyaoLinePosition;
  coins: [CoinValue, CoinValue, CoinValue];
  lineValue: LiuyaoLineValue;
}

export interface LiuyaoLine {
  position: LiuyaoLinePosition;
  value: LiuyaoLineValue;
  polarity: LinePolarity;
  type: "old-yin" | "young-yang" | "young-yin" | "old-yang";
  changing: boolean;
  branch: string;
  element: string;
  relative: string;
  spirit: string;
  isShi: boolean;
  isYing: boolean;
  isVoid: boolean;
  strength: string;
  changedBranch?: string;
  changedElement?: string;
  changedRelative?: string;
}

export interface LiuyaoCalculationResult {
  original: { kingWen: number; name: string; binary: string; upperTrigram: string; lowerTrigram: string };
  changed?: { kingWen: number; name: string; binary: string; upperTrigram: string; lowerTrigram: string };
  palace: { name: string; element: string; position: number; type: string };
  shiLine: LiuyaoLinePosition;
  yingLine: LiuyaoLinePosition;
  lines: LiuyaoLine[];
  judgment: string;
  image: string;
  changingLineTexts: Record<string, string>;
}

export interface LiuyaoCastResult {
  version: "liuyao.v1";
  system: "liuyao";
  question: string;
  calendar: LiuyaoCalendarContext;
  hexagram: LiuyaoCalculationResult;
  audit: {
    castId: string;
    method: "three-coins-six-rounds";
    convention: "yin-2-yang-3";
    lineOrder: "bottom-to-top";
    rounds: CoinRound[];
    lineValues: LiuyaoLineValue[];
  };
}

export interface EntropySource { fill(target: Uint8Array): void }
export interface Clock { now(): Date }
export interface IdGenerator { next(): string }
```

- [ ] **Step 4: Port the static data without changing its semantic values**

Create `src/data/hexagram-data.ts` by retrieving `mcp-tianji/src/data/hexagram_data.ts` at the pinned commit through the authenticated GitHub connection. Preserve the 64 King Wen records and both mapping tables byte-for-byte; only normalize the filename and formatting. Keep this public type before the copied constants:

```ts
export interface HexagramData {
  name: string;
  upper: string;
  lower: string;
  judgment: string;
  image: string;
  lines: Record<number, string>;
}
```

The finished module must export the source names `HEXAGRAM_DATA`, `BINARY_TO_KW`, `KW_TO_BINARY`, and `TRIGRAM_BY_BINARY`. Do not retype or regenerate the classical text with a model; the integrity test above is the acceptance check for the copied data.

- [ ] **Step 5: Run the integrity test**

Run: `npm test -- test/hexagram-data.test.ts`

Expected: PASS with one 64-entry bijection.

- [ ] **Step 6: Commit the reviewed data boundary**

```bash
git add src/core/liuyao-contracts.ts src/data/hexagram-data.ts test/hexagram-data.test.ts
git commit -m "feat: add Liuyao contracts and hexagram data"
```

### Task 2: Exact timezone-aware Chinese calendar context

**Files:**
- Create: `src/core/chinese-calendar-context.ts`
- Create: `test/chinese-calendar-context.test.ts`

**Interfaces:**
- Consumes: `LiuyaoCalendarContext` from Task 1.
- Produces: `ChineseCalendarContextService.forCast(castAt: Date, timezone: string): LiuyaoCalendarContext`.

- [ ] **Step 1: Write failing timezone and calendar tests**

```ts
import { describe, expect, it } from "vitest";
import { ChineseCalendarContextService } from "../src/core/chinese-calendar-context.js";

describe("ChineseCalendarContextService", () => {
  const service = new ChineseCalendarContextService();

  it("converts one instant into the requested local date before lunar calculation", () => {
    const utc = service.forCast(new Date("2026-08-24T17:30:00.000Z"), "UTC");
    const hanoi = service.forCast(new Date("2026-08-24T17:30:00.000Z"), "Asia/Ho_Chi_Minh");
    expect(utc.localDateTime).toBe("2026-08-24 17:30:00");
    expect(hanoi.localDateTime).toBe("2026-08-25 00:30:00");
    expect(utc.dayGanZhi).not.toBe(hanoi.dayGanZhi);
  });

  it("switches the month branch at the same astronomical Jie instant in every timezone", () => {
    const before = service.forCast(new Date("2026-08-07T11:42:42.000Z"), "Asia/Ho_Chi_Minh");
    const after = service.forCast(new Date("2026-08-07T11:42:43.000Z"), "Asia/Ho_Chi_Minh");
    const utcAfter = service.forCast(new Date("2026-08-07T11:42:43.000Z"), "UTC");
    expect(before.monthBranch).toBe("未");
    expect(after.monthBranch).toBe("申");
    expect(utcAfter.monthBranch).toBe("申");
    expect(after.previousJie).toEqual({ name: "立秋", localDateTime: "2026-08-07 18:42:43" });
    expect(utcAfter.previousJie.localDateTime).toBe("2026-08-07 11:42:43");
  });

  it("matches the pinned library's exact day, void, and adjacent Jie fields", () => {
    const context = service.forCast(new Date("2026-08-24T15:00:00.000Z"), "Asia/Ho_Chi_Minh");
    expect(context).toMatchObject({
      localDateTime: "2026-08-24 22:00:00",
      dayGanZhi: "庚午",
      dayStem: "庚",
      monthBranch: "申",
      voidBranches: ["戌", "亥"],
      previousJie: { name: "立秋", localDateTime: "2026-08-07 18:42:43" },
      nextJie: { name: "白露", localDateTime: "2026-09-07 21:41:16" },
    });
  });

  it("rejects invalid IANA timezones", () => {
    expect(() => service.forCast(new Date(), "Vietnam/Hanoi")).toThrow("INVALID_TIMEZONE");
  });
});
```

- [ ] **Step 2: Verify the tests fail**

Run: `npm test -- test/chinese-calendar-context.test.ts`

Expected: FAIL because `ChineseCalendarContextService` is missing.

- [ ] **Step 3: Implement local-parts conversion and exact lunar fields**

```ts
import { Solar } from "lunar-typescript";
import type { LiuyaoCalendarContext } from "./liuyao-contracts.js";

type DateTimeParts = { year: number; month: number; day: number; hour: number; minute: number; second: number };
type SolarParts = { getYear(): number; getMonth(): number; getDay(): number; getHour(): number; getMinute(): number; getSecond(): number };
type Jie = { getName(): string; getSolar(): SolarParts };

const formatterOptions: Intl.DateTimeFormatOptions = {
  year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
};

function localParts(date: Date, timezone: string): DateTimeParts {
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat("en-CA", { ...formatterOptions, timeZone: timezone });
  } catch {
    throw new Error("INVALID_TIMEZONE");
  }
  const parts = Object.fromEntries(formatter.formatToParts(date).map((part) => [part.type, part.value]));
  return {
    year: Number(parts.year), month: Number(parts.month), day: Number(parts.day),
    hour: Number(parts.hour), minute: Number(parts.minute), second: Number(parts.second),
  };
}

function asUtcMilliseconds(parts: DateTimeParts): number {
  const date = new Date(0);
  date.setUTCFullYear(parts.year, parts.month - 1, parts.day);
  date.setUTCHours(parts.hour, parts.minute, parts.second, 0);
  return date.getTime();
}

function instantFromWallTime(parts: DateTimeParts, timezone: string): Date {
  const wanted = asUtcMilliseconds(parts);
  let guess = wanted;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const observed = asUtcMilliseconds(localParts(new Date(guess), timezone));
    const delta = wanted - observed;
    if (delta === 0) return new Date(guess);
    guess += delta;
  }
  throw new Error("INVALID_CALENDAR_CONTEXT");
}

function formatParts(parts: DateTimeParts): string {
  return `${String(parts.year).padStart(4, "0")}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")} ${String(parts.hour).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}:${String(parts.second).padStart(2, "0")}`;
}

function lunarFor(parts: DateTimeParts) {
  return Solar.fromYmdHms(parts.year, parts.month, parts.day, parts.hour, parts.minute, parts.second).getLunar();
}

function jieInTimezone(jie: Jie, timezone: string) {
  const solar = jie.getSolar();
  const beijingParts: DateTimeParts = {
    year: solar.getYear(), month: solar.getMonth(), day: solar.getDay(),
    hour: solar.getHour(), minute: solar.getMinute(), second: solar.getSecond(),
  };
  const instant = instantFromWallTime(beijingParts, "Asia/Shanghai");
  return { name: jie.getName(), localDateTime: formatParts(localParts(instant, timezone)) };
}

export class ChineseCalendarContextService {
  forCast(castAt: Date, timezone: string): LiuyaoCalendarContext {
    if (Number.isNaN(castAt.getTime())) throw new Error("INVALID_CAST_TIME");
    const local = localParts(castAt, timezone);
    const localLunar = lunarFor(local);

    // lunar-typescript v1.8.6 computes JieQi timestamps in Beijing time.
    // Use Shanghai wall time for the instant comparison, then convert the
    // returned Jie timestamps back to the casting-location timezone.
    const beijingLunar = lunarFor(localParts(castAt, "Asia/Shanghai"));
    const previousJie = beijingLunar.getPrevJie(false);
    const nextJie = beijingLunar.getNextJie(false);
    const voidBranches = [...localLunar.getDayXunKongExact2()];
    if (voidBranches.length !== 2) throw new Error("INVALID_CALENDAR_CONTEXT");
    return {
      castAt: castAt.toISOString(),
      timezone,
      localDateTime: formatParts(local),
      dayGanZhi: localLunar.getDayInGanZhiExact2(),
      dayStem: localLunar.getDayGanExact2(),
      monthBranch: beijingLunar.getMonthZhiExact(),
      voidBranches: [voidBranches[0]!, voidBranches[1]!],
      previousJie: jieInTimezone(previousJie, timezone),
      nextJie: jieInTimezone(nextJie, timezone),
    };
  }
}
```

The Beijing-time reference is required by the pinned library itself: `LunarYear.compute()` labels its generated 25 solar-term instants as Beijing time. The test pins 立秋 2026 at `2026-08-07 19:42:43 +08:00`, which is `18:42:43` in Ho Chi Minh City and `11:42:43Z`.

- [ ] **Step 4: Add DST coverage using a timezone that changes offset**

```ts
it("keeps local calendar dates correct across DST", () => {
  const before = service.forCast(new Date("2026-03-08T06:59:59.000Z"), "America/New_York");
  const after = service.forCast(new Date("2026-03-08T07:00:00.000Z"), "America/New_York");
  expect(before.localDateTime).toContain("01:59:59");
  expect(after.localDateTime).toContain("03:00:00");
});
```

- [ ] **Step 5: Run calendar and existing calculator tests**

Run: `npm test -- test/chinese-calendar-context.test.ts test/bazi-calculator.test.ts test/ziwei-calculator.test.ts`

Expected: PASS; Bazi and Ziwei regressions remain unchanged.

- [ ] **Step 6: Commit**

```bash
git add src/core/chinese-calendar-context.ts test/chinese-calendar-context.test.ts
git commit -m "feat: add exact Liuyao calendar context"
```

### Task 3: Cryptographic three-coin caster

**Files:**
- Create: `src/calculators/three-coin-caster.ts`
- Create: `test/three-coin-caster.test.ts`

**Interfaces:**
- Consumes: `CoinRound`, `CoinValue`, `EntropySource`, and `LiuyaoLineValue`.
- Produces: `ThreeCoinCaster.cast(): { rounds: CoinRound[]; lineValues: LiuyaoLineValue[] }` and `WebCryptoEntropySource`.

- [ ] **Step 1: Write the eight-combination failing test**

```ts
import { describe, expect, it, vi } from "vitest";
import { ThreeCoinCaster, WebCryptoEntropySource } from "../src/calculators/three-coin-caster.js";
import type { EntropySource } from "../src/core/liuyao-contracts.js";

class FixedEntropy implements EntropySource {
  constructor(private readonly bits: number[]) {}
  fill(target: Uint8Array) { target.set(this.bits.splice(0, target.length)); }
}

describe("ThreeCoinCaster", () => {
  it.each([
    [[0, 0, 0], 6], [[0, 0, 1], 7], [[0, 1, 0], 7], [[1, 0, 0], 7],
    [[0, 1, 1], 8], [[1, 0, 1], 8], [[1, 1, 0], 8], [[1, 1, 1], 9],
  ] as const)("maps %j to line %i", (bits, expected) => {
    const repeated = Array.from({ length: 6 }, () => [...bits]).flat();
    const result = new ThreeCoinCaster(new FixedEntropy(repeated)).cast();
    expect(result.lineValues).toEqual(Array(6).fill(expected));
  });
});
```

- [ ] **Step 2: Verify the test fails**

Run: `npm test -- test/three-coin-caster.test.ts`

Expected: FAIL because the caster does not exist.

- [ ] **Step 3: Implement an injected unbiased-bit caster**

```ts
import type { CoinRound, CoinValue, EntropySource, LiuyaoLineValue } from "../core/liuyao-contracts.js";

export class WebCryptoEntropySource implements EntropySource {
  fill(target: Uint8Array) {
    if (!globalThis.crypto?.getRandomValues) throw new Error("CRYPTO_RANDOM_UNAVAILABLE");
    globalThis.crypto.getRandomValues(target);
  }
}

export class ThreeCoinCaster {
  constructor(private readonly entropy: EntropySource = new WebCryptoEntropySource()) {}

  cast() {
    const bytes = new Uint8Array(18);
    this.entropy.fill(bytes);
    const rounds: CoinRound[] = Array.from({ length: 6 }, (_, index) => {
      const offset = index * 3;
      const coins = [bytes[offset]! & 1 ? 3 : 2, bytes[offset + 1]! & 1 ? 3 : 2, bytes[offset + 2]! & 1 ? 3 : 2] as [CoinValue, CoinValue, CoinValue];
      return { position: (index + 1) as CoinRound["position"], coins, lineValue: coins.reduce((sum, coin) => sum + coin, 0) as LiuyaoLineValue };
    });
    return { rounds, lineValues: rounds.map((round) => round.lineValue) };
  }
}
```

- [ ] **Step 4: Add CSPRNG and audit-order assertions**

```ts
it("fills exactly 18 bytes and returns bottom-to-top positions", () => {
  let requested = 0;
  const entropy: EntropySource = { fill(target) { requested = target.length; target.fill(0); } };
  const result = new ThreeCoinCaster(entropy).cast();
  expect(requested).toBe(18);
  expect(result.rounds.map((round) => round.position)).toEqual([1, 2, 3, 4, 5, 6]);
});

it("uses Web Crypto and fails closed when it is unavailable", () => {
  const original = globalThis.crypto;
  try {
    const getRandomValues = vi.fn((target: Uint8Array) => { target.fill(1); return target; });
    vi.stubGlobal("crypto", { getRandomValues });
    new WebCryptoEntropySource().fill(new Uint8Array(18));
    expect(getRandomValues).toHaveBeenCalledTimes(1);
    vi.stubGlobal("crypto", undefined);
    expect(() => new WebCryptoEntropySource().fill(new Uint8Array(18))).toThrow("CRYPTO_RANDOM_UNAVAILABLE");
  } finally {
    vi.stubGlobal("crypto", original);
  }
});
```

- [ ] **Step 5: Run tests and scan the source**

Run: `npm test -- test/three-coin-caster.test.ts && ! rg "Math\\.random" src`

Expected: PASS and `rg` returns no match.

- [ ] **Step 6: Commit**

```bash
git add src/calculators/three-coin-caster.ts test/three-coin-caster.test.ts
git commit -m "feat: add cryptographic three-coin casting"
```

### Task 4: Port and harden the Liuyao calculator

**Files:**
- Create: `src/calculators/liuyao-calculator.ts`
- Create: `test/liuyao-calculator.test.ts`

**Interfaces:**
- Consumes: `LiuyaoLineValue[]`, `LiuyaoCalendarContext`, and static hexagram data.
- Produces: `palaceFromBinary(binary)`, `LiuyaoCalculator.calculate(lineValues, calendar): LiuyaoCalculationResult`.

- [ ] **Step 1: Write failing golden and transformation tests**

```ts
import { describe, expect, it } from "vitest";
import { LiuyaoCalculator, palaceFromBinary } from "../src/calculators/liuyao-calculator.js";
import type { LiuyaoCalendarContext } from "../src/core/liuyao-contracts.js";

const calendar: LiuyaoCalendarContext = {
  castAt: "2026-08-24T15:00:00.000Z", timezone: "Asia/Ho_Chi_Minh",
  localDateTime: "2026-08-24 22:00:00", dayGanZhi: "庚午", dayStem: "庚",
  monthBranch: "申", voidBranches: ["戌", "亥"],
  previousJie: { name: "立秋", localDateTime: "2026-08-07 18:42:43" },
  nextJie: { name: "白露", localDateTime: "2026-09-07 21:41:16" },
};

describe("LiuyaoCalculator", () => {
  it("maps six stable yang lines to Qian", () => {
    const result = new LiuyaoCalculator().calculate([7, 7, 7, 7, 7, 7], calendar);
    expect(result.original).toMatchObject({ kingWen: 1, name: "乾", binary: "111111" });
    expect(result.changed).toBeUndefined();
    expect(result.lines.map((line) => line.position)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(result).toMatchObject({
      palace: { name: "乾", element: "金", position: 1, type: "本宫" },
      shiLine: 6,
      yingLine: 3,
    });
    expect(result.lines.map((line) => ({
      branch: line.branch, relative: line.relative, spirit: line.spirit,
      isVoid: line.isVoid, strength: line.strength,
    }))).toEqual([
      { branch: "子", relative: "子孙", spirit: "白虎", isVoid: false, strength: "相" },
      { branch: "寅", relative: "妻财", spirit: "玄武", isVoid: false, strength: "囚" },
      { branch: "辰", relative: "父母", spirit: "青龙", isVoid: false, strength: "休" },
      { branch: "午", relative: "官鬼", spirit: "朱雀", isVoid: false, strength: "死" },
      { branch: "申", relative: "兄弟", spirit: "勾陈", isVoid: false, strength: "旺" },
      { branch: "戌", relative: "父母", spirit: "螣蛇", isVoid: true, strength: "休" },
    ]);
  });

  it("changes old yin to yang and old yang to yin", () => {
    const result = new LiuyaoCalculator().calculate([6, 7, 8, 9, 7, 8], calendar);
    expect(result.original).toMatchObject({ kingWen: 47, name: "困", binary: "010110" });
    expect(result.changed).toMatchObject({ kingWen: 60, name: "节", binary: "110010" });
    expect(result.lines.filter((line) => line.changing).map((line) => line.position)).toEqual([1, 4]);
  });

  it("cross-verifies the two palace algorithms", () => {
    expect(palaceFromBinary("111111")).toEqual({ palace: "乾", position: 1 });
  });
});
```

- [ ] **Step 2: Verify the tests fail**

Run: `npm test -- test/liuyao-calculator.test.ts`

Expected: FAIL because the hardened calculator is missing.

- [ ] **Step 3: Port the verified domain algorithms**

Port the constants and functions from `mcp-tianji/src/calculators/liuyao.ts`, preserving both Eight-Palace algorithms and module-load cross-verification. Replace upstream snake_case output with Task 1 contracts. The calculator entry point is exactly:

```ts
export class LiuyaoCalculator {
  calculate(lineValues: LiuyaoLineValue[], calendar: LiuyaoCalendarContext): LiuyaoCalculationResult {
    if (lineValues.length !== 6 || lineValues.some((value) => ![6, 7, 8, 9].includes(value))) {
      throw new Error("INVALID_LIUYAO_LINES");
    }
    // binary, palace, Najia, relatives, spirits, void, strength, changed hexagram
    // are calculated by the reviewed pure helpers ported above this class.
    return buildResult(lineValues, calendar);
  }
}
```

Delete the upstream `getDayGanZhi`, `getMonthZhi`, and `new Date(dateStr)` helpers. Use only `calendar.dayGanZhi`, `calendar.dayStem`, `calendar.monthBranch`, and `calendar.voidBranches` supplied by Task 2.

- [ ] **Step 4: Add all-64 palace cross-verification**

```ts
it("classifies every hexagram exactly once", () => {
  const seen = new Set<string>();
  for (let value = 0; value < 64; value += 1) {
    const binary = value.toString(2).padStart(6, "0");
    const result = palaceFromBinary(binary);
    seen.add(`${result.palace}:${result.position}`);
  }
  expect(seen.size).toBe(64);
});
```

- [ ] **Step 5: Run the calculator tests**

Run: `npm test -- test/hexagram-data.test.ts test/liuyao-calculator.test.ts`

Expected: PASS for golden mappings, transformations, and 64 palace positions.

- [ ] **Step 6: Commit**

```bash
git add src/calculators/liuyao-calculator.ts test/liuyao-calculator.test.ts
git commit -m "feat: port and harden Liuyao calculation"
```

### Task 5: Orchestration service and exhaustive verification

**Files:**
- Create: `src/core/liuyao-service.ts`
- Create: `test/liuyao-service.test.ts`
- Modify: `test/liuyao-calculator.test.ts`

**Interfaces:**
- Consumes: `ThreeCoinCaster`, `ChineseCalendarContextService`, `LiuyaoCalculator`, `Clock`, and `IdGenerator`.
- Produces: `LiuyaoService.cast({ question, timezone, castAt? }): LiuyaoCastResult` and `LiuyaoServicePort` for MCP injection.

- [ ] **Step 1: Write the failing service audit test**

```ts
import { describe, expect, it } from "vitest";
import { LiuyaoService } from "../src/core/liuyao-service.js";

it("returns a versioned, reproducible audit envelope", () => {
  const service = LiuyaoService.forTesting({
    entropyBytes: Array(18).fill(0),
    now: new Date("2026-08-24T15:00:00.000Z"),
    castId: "cast_test_001",
  });
  const result = service.cast({ question: "Should I choose option A?", timezone: "Asia/Ho_Chi_Minh" });
  expect(result).toMatchObject({
    version: "liuyao.v1", system: "liuyao", question: "Should I choose option A?",
    audit: {
      castId: "cast_test_001", method: "three-coins-six-rounds",
      convention: "yin-2-yang-3", lineOrder: "bottom-to-top",
      lineValues: [6, 6, 6, 6, 6, 6],
    },
  });
  expect(result.audit.rounds).toHaveLength(6);
});
```

- [ ] **Step 2: Verify the service test fails**

Run: `npm test -- test/liuyao-service.test.ts`

Expected: FAIL because `LiuyaoService` is missing.

- [ ] **Step 3: Implement the service and production defaults**

```ts
export interface LiuyaoCastInput { question: string; timezone: string; castAt?: string }
export interface LiuyaoServicePort { cast(input: LiuyaoCastInput): LiuyaoCastResult }

export class SystemClock implements Clock { now() { return new Date(); } }
export class CryptoIdGenerator implements IdGenerator {
  next() {
    if (!globalThis.crypto?.randomUUID) throw new Error("CRYPTO_RANDOM_UNAVAILABLE");
    return `cast_${globalThis.crypto.randomUUID()}`;
  }
}

export class LiuyaoService implements LiuyaoServicePort {
  constructor(
    private readonly caster = new ThreeCoinCaster(),
    private readonly calendar = new ChineseCalendarContextService(),
    private readonly calculator = new LiuyaoCalculator(),
    private readonly clock: Clock = new SystemClock(),
    private readonly ids: IdGenerator = new CryptoIdGenerator(),
  ) {}

  cast(input: LiuyaoCastInput): LiuyaoCastResult {
    const castAt = input.castAt ? new Date(input.castAt) : this.clock.now();
    const calendar = this.calendar.forCast(castAt, input.timezone);
    const cast = this.caster.cast();
    return {
      version: "liuyao.v1", system: "liuyao", question: input.question,
      calendar, hexagram: this.calculator.calculate(cast.lineValues, calendar),
      audit: {
        castId: this.ids.next(), method: "three-coins-six-rounds",
        convention: "yin-2-yang-3", lineOrder: "bottom-to-top",
        rounds: cast.rounds, lineValues: cast.lineValues,
      },
    };
  }
}
```

Implement `forTesting` using the same injected interfaces; it must not add a second calculation path.

- [ ] **Step 4: Exhaust all 4,096 line combinations**

```ts
it("calculates every 4^6 line combination", () => {
  const values = [6, 7, 8, 9] as const;
  const calculator = new LiuyaoCalculator();
  let count = 0;
  for (const a of values) for (const b of values) for (const c of values)
    for (const d of values) for (const e of values) for (const f of values) {
      const result = calculator.calculate([a, b, c, d, e, f], calendar);
      expect(result.original.kingWen).toBeGreaterThanOrEqual(1);
      expect(result.original.kingWen).toBeLessThanOrEqual(64);
      expect(result.lines).toHaveLength(6);
      count += 1;
    }
  expect(count).toBe(4096);
});
```

- [ ] **Step 5: Run the full project verification**

Run: `npm run check`

Expected: TypeScript build passes; all existing Bazi/Ziwei and new Liuyao tests pass.

- [ ] **Step 6: Commit**

```bash
git add src/core/liuyao-service.ts test/liuyao-service.test.ts test/liuyao-calculator.test.ts
git commit -m "feat: add auditable Liuyao service"
```

## Plan completion gate

Run:

```bash
npm run check
! rg "Math\\.random" src
git status --short
```

Expected: all checks pass, the source scan is empty, and only intentionally uncommitted work is listed.

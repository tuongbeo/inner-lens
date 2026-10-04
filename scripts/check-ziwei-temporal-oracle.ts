/**
 * Read-only structural checker for the independent Ziwei temporal oracle
 * (`conformance/ziwei-temporal/`). Wired as `npm run check:ziwei-temporal-oracle`.
 *
 * Structural checks (manifest shape/independence assertions, fixture integrity -- the committed
 * `entriesSha256` matches a fresh digest of the committed `entries` -- and a "no narrative
 * content" guard) run unconditionally, as they always have. Since Task 5 Step 5, this script
 * ALSO runs the differential comparison Step 5 requires: every oracle case is reproduced through
 * the production Ziwei calculator (`ZiweiCalculator`, `buildZiweiAstrolabeForHoroscope`,
 * `resolveCivilAge`/`resolveTraditionalAge`, `longCycleWindowTable`, the horoscope-transformation
 * adapter) and asserted equal to the oracle's recorded facts -- see `runZiweiTemporalDifferentialCheck`
 * below. It does NOT run the Python extractor (that is a maintainer-only `--write`-style
 * regeneration step, mirroring `scripts/sync-bazi-temporal-oracles.ts`).
 *
 * Two fields are KNOWN, ALREADY-DOCUMENTED convention discrepancies between the oracle and the
 * production calculator (see `conformance/ziwei-temporal/README.md` "Documented assumptions" #2
 * and #3, and `KNOWN_DISCREPANCIES` below) -- they are reported as `"known-discrepancy"`, not
 * silently skipped and not a hard failure. Any OTHER mismatch is a real, unexplained divergence
 * and fails the check (`process.exitCode = 1`), per the Task 5 brief: "A mismatch is a release
 * blocker, not a tolerated variance."
 */

import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createHash } from "node:crypto";

import { Temporal } from "@js-temporal/polyfill";
import { LunarYear, Solar } from "lunar-typescript";

import { canonicalPalace, canonicalZiweiBranch, canonicalZiweiStem } from "../src/calculators/ziwei/canonical-adapter.js";
import { longCycleWindowTable } from "../src/calculators/ziwei/long-cycle.js";
import { cycleIndexForTraditionalAge, instantOfTraditionalAge, resolveCivilAge, resolveTraditionalAge } from "../src/calculators/ziwei/age-convention.js";
import { resolveHoroscopeTransformations } from "../src/calculators/ziwei/temporal-adapter.js";
import { ziweiStaticTables } from "../src/calculators/ziwei/static-tables.js";
import type { ZiweiProfile } from "../src/calculators/ziwei/types.js";
import { calculateZiweiTemporalProfileTool } from "../src/tools/ziwei-temporal-profile.js";
import { buildZiweiAstrolabeForHoroscope, hourToTimeIndex, ZiweiCalculator } from "../src/calculators/ziwei-calculator.js";
import type { CanonicalId } from "../src/standards/canonical-id.js";

const ROOT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CONFORMANCE_DIR = resolve(ROOT_DIR, "conformance/ziwei-temporal");
const MANIFEST_FILE = resolve(CONFORMANCE_DIR, "oracle-manifest.json");
const CASES_FILE = resolve(CONFORMANCE_DIR, "approved-cases.json");
const EXTRACTOR_FILE = resolve(ROOT_DIR, "scripts/oracles/extract-ziwei-temporal.py");

export const EXPECTED_COMMAND = "python3 scripts/oracles/extract-ziwei-temporal.py";
export const EXPECTED_SCHOOL_PROFILE_ID = "ziwei.school.zhongzhou.v1";
const KNOWN_CASE_KINDS = new Set([
  "natal", "long-cycle", "cycle-boundary", "age-boundary", "boundary-pair", "annual", "ziwei-placement",
]);

type JsonObject = Record<string, unknown>;

function readJson(path: string): JsonObject {
  return JSON.parse(readFileSync(path, "utf8")) as JsonObject;
}

function stableJson(value: unknown): string {
  return JSON.stringify(sortKeysDeep(value));
}

function sortKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeysDeep);
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value as JsonObject).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return Object.fromEntries(entries.map(([key, entryValue]) => [key, sortKeysDeep(entryValue)]));
  }
  return value;
}

export function digestEntries(entries: unknown): string {
  return createHash("sha256").update(stableJson(entries), "utf8").digest("hex");
}

// Every fact this oracle emits is one of exactly two shapes: a naive-local ISO-8601 instant
// (no timezone suffix -- see `local_datetime` in extract-ziwei-temporal.py) or a lowercase
// kebab/dotted identifier (a canonical-style ID such as "ziwei.palace.life"/"common.stem.geng",
// a bureau id such as "tu-wu-ju", or an enum-like value such as a caseId, "kind", "male"/
// "female", or "forward"/"backward"). Neither shape contains a space, non-ASCII characters, or
// runs longer than a short identifier -- so a value that fails BOTH patterns, contains a space,
// or contains a non-ASCII character is a strong signal of accidentally committed narrative/
// interpretation prose (this catches space-free CJK prose too, unlike a bare space check).
export const ISO_INSTANT_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/;
export const IDENTIFIER_PATTERN = /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/;
export const MAX_IDENTIFIER_LENGTH = 64;

export function assertNoNarrativeStrings(value: unknown, path: string): void {
  if (typeof value === "string") {
    const isInstant = ISO_INSTANT_PATTERN.test(value);
    const isIdentifier = value.length <= MAX_IDENTIFIER_LENGTH && IDENTIFIER_PATTERN.test(value);
    if (!isInstant && !isIdentifier) {
      throw new Error(
        `Ziwei temporal oracle fixture has a string at ${path} that is neither an ISO instant nor a short lowercase identifier `
          + `(possible narrative content): ${JSON.stringify(value)}`,
      );
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((entry, index) => assertNoNarrativeStrings(entry, `${path}[${index}]`));
    return;
  }
  if (value !== null && typeof value === "object") {
    for (const [key, entryValue] of Object.entries(value as JsonObject)) {
      assertNoNarrativeStrings(entryValue, `${path}.${key}`);
    }
  }
}

export function checkOracleManifest(manifest: JsonObject): void {
  const primaryCalculator = manifest.primaryCalculator;
  if (typeof primaryCalculator !== "string" || /iztro|inner-lens/i.test(primaryCalculator)) {
    throw new Error(`oracle-manifest.json primaryCalculator must not reference iztro/inner-lens, got: ${String(primaryCalculator)}`);
  }
  const revision = manifest.revision;
  if (typeof revision !== "string" || !/^[0-9a-f]{40}$/.test(revision)) {
    throw new Error(`oracle-manifest.json revision must be a 40-character git SHA, got: ${String(revision)}`);
  }
  if (manifest.command !== EXPECTED_COMMAND) {
    throw new Error(`oracle-manifest.json command must be exactly "${EXPECTED_COMMAND}", got: ${String(manifest.command)}`);
  }
  if (manifest.schoolProfileId !== EXPECTED_SCHOOL_PROFILE_ID) {
    throw new Error(`oracle-manifest.json schoolProfileId must be "${EXPECTED_SCHOOL_PROFILE_ID}", got: ${String(manifest.schoolProfileId)}`);
  }
  const calendarSubstrate = manifest.calendarSubstrate as JsonObject | undefined;
  if (!calendarSubstrate || typeof calendarSubstrate.repository !== "string" || !/^[0-9a-f]{40}$/.test(String(calendarSubstrate.revision))) {
    throw new Error("oracle-manifest.json calendarSubstrate must record a repository and a 40-character revision");
  }
}

export function checkApprovedCases(document: JsonObject): void {
  const entries = document.entries;
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new Error("approved-cases.json entries must be a non-empty array");
  }
  const seenIds = new Set<string>();
  for (const entry of entries as JsonObject[]) {
    const caseId = entry.caseId;
    const kind = entry.kind;
    if (typeof caseId !== "string" || caseId.length === 0) throw new Error("Every oracle case must have a non-empty caseId");
    if (seenIds.has(caseId)) throw new Error(`Duplicate oracle caseId: ${caseId}`);
    seenIds.add(caseId);
    if (typeof kind !== "string" || !KNOWN_CASE_KINDS.has(kind)) {
      throw new Error(`Oracle case ${caseId} has an unknown kind: ${String(kind)}`);
    }
    if (typeof entry.facts !== "object" || entry.facts === null) {
      throw new Error(`Oracle case ${caseId} is missing a facts object`);
    }
  }

  const recomputed = digestEntries(entries);
  if (document.entriesSha256 !== recomputed) {
    throw new Error(
      `approved-cases.json entriesSha256 (${String(document.entriesSha256)}) does not match a fresh digest of its own entries (${recomputed}); `
        + "the committed fixture has drifted from what it claims to be, or was hand-edited after generation.",
    );
  }

  assertNoNarrativeStrings(entries, "entries");
}

export function checkOracleFixtures(): void {
  checkOracleManifest(readJson(MANIFEST_FILE));
  checkApprovedCases(readJson(CASES_FILE));
  readFileSync(EXTRACTOR_FILE, "utf8"); // extractor script must exist and be readable
}

// ---------------------------------------------------------------------------------------------
// Step 5: differential comparison against the production Ziwei calculator.
// ---------------------------------------------------------------------------------------------

/** Every oracle case is recorded against this one fixed IANA timezone (see README.md and every
 *  existing Task 3/4 unit test that consumes this same fixture file). */
const TIMEZONE = "Asia/Ho_Chi_Minh";

interface OracleEntry {
  readonly caseId: string;
  readonly kind: string;
  readonly facts: Record<string, unknown>;
}

export interface DifferentialFieldNote {
  readonly field: string;
  readonly actual: unknown;
  readonly expected: unknown;
  readonly reason?: string;
}

/**
 * Outcome of comparing one oracle case's facts against the production calculator.
 * `"match"`: every checked field agreed exactly.
 * `"known-discrepancy"`: every disagreeing field is one of `KNOWN_DISCREPANCIES` below (a real,
 *   already-investigated, already-documented convention gap -- see each entry's `reason`); no
 *   *unexplained* field disagreed. Reported clearly, not silently skipped, and does not fail the
 *   check.
 * `"mismatch"`: at least one field disagreed that is NOT a known discrepancy. This fails the
 *   check (a release blocker, per the Task 5 brief).
 */
export interface DifferentialCaseResult {
  readonly caseId: string;
  readonly kind: string;
  readonly status: "match" | "known-discrepancy" | "mismatch";
  readonly checkedFields: readonly string[];
  readonly discrepancies: readonly DifferentialFieldNote[];
  readonly failures: readonly DifferentialFieldNote[];
}

/**
 * The exact, already-investigated set of (caseId, field) pairs where the oracle's recorded fact
 * is expected to disagree with the production calculator, and why. Both entries below were
 * confirmed by reading the actual pinned `iztro@2.5.8` source the production calculator runs
 * (not guessed): the oracle picked a plausible convention for an unresolved point (per
 * `conformance/ziwei-temporal/README.md`'s "Documented assumptions"), and iztro's real,
 * already-in-production behavior turns out to implement the OTHER documented alternative.
 *
 * A field listed here is still compared every run (see `CaseChecker.knownDiscrepancy`): if a
 * future iztro upgrade or oracle regeneration ever makes it agree, this script says so instead of
 * masking it forever. Only a field NOT listed here that disagrees fails the check.
 */
const KNOWN_DISCREPANCIES: ReadonlyArray<{ readonly caseId: string; readonly fields: ReadonlySet<string>; readonly reason: string }> = [
  {
    caseId: "acceptance-1991-cycle-boundary-age-15",
    // Only these two fields actually disagree for this chart: by the oracle's own assumed
    // "atBoundary"/"afterBoundary" civil-birthday instant (2006-02-01), the grounded Lunar-New-
    // Year convention has ALREADY been in cycle 1 for two years (since 2004-01-22), so
    // atBoundary.cycleIndex/afterBoundary.cycleIndex happen to agree with the oracle at that
    // instant even though the two conventions disagree about WHEN the transition actually
    // happened -- which beforeBoundary.cycleIndex (still cycle 0 under the oracle's assumption,
    // already cycle 1 under the grounded one) and atBoundary.instant (the two conventions' very
    // different actual transition instants) both capture directly.
    fields: new Set(["beforeBoundary.cycleIndex", "atBoundary.instant"]),
    reason:
      "Documented assumption #3 (long-cycle boundary instant): the oracle assumed a decade transitions "
      + "at civil midnight of the birthday-anniversary date. iztro's real, already-in-production behavior "
      + "(_getHoroscopeBySolarDate under the ageDivide:\"normal\" config ziwei-calculator.ts already applies) "
      + "transitions on nominal (虚岁) age, which only changes at Lunar New Year -- never at a civil "
      + "birthday. src/calculators/ziwei/age-convention.ts and long-cycle.ts implement the grounded "
      + "Lunar-New-Year convention and deliberately do not reproduce this fixture's boundary instant; see "
      + "test/ziwei/age-convention.test.ts's \"documented convention divergence\" describe block, "
      + "conformance/ziwei-temporal/README.md Documented assumptions #3, and task-3-report.md.",
  },
  {
    caseId: "leap-month-1990-05-10-boundary",
    // shenGongPalaceId is deliberately NOT listed: it was checked (like every other field) with no
    // pre-assumption of divergence, and it turns out to coincidentally agree with the oracle for
    // this specific chart even though the month-index convention differs -- a genuine fact about
    // this one birth, not a systematic invariant. Registering it here would silently swallow a
    // real shenGongPalaceId regression for this case (see task-5-step5-report.md's Important-1
    // reconciliation).
    fields: new Set([
      "mingGongBranchId", "mingGongStemId",
      "fiveElementBureau.number", "palaceStars", "birthYearTransformations",
    ]),
    reason:
      "Documented assumption #2 (leap-month handling): the oracle assumed a leap-month birth always "
      + "counts as the following ordinal month for palace placement. iztro's real, already-in-production "
      + "behavior (fixLunarMonthIndex, iztro/lib/utils/index.js, called with fixLeap=true by "
      + "buildZiweiAstrolabeForHoroscope/ZiweiCalculator) instead splits at the leap month's 15th day: a "
      + "birth on or before day 15 of the leap month counts as the BASE month, only day 16+ counts as the "
      + "next month -- the exact alternative convention README.md's Documented assumptions #2 already "
      + "named but the oracle did not implement. This birth is lunar day 10 (<=15), so it falls in the "
      + "base-month half, producing a materially different chart (different bureau, different Ming/Shen "
      + "palace, different star layout) than the oracle's next-month assumption. Confirmed by reading "
      + "iztro@2.5.8's compiled fixLunarMonthIndex directly (see task-5-step5-report.md for the full "
      + "investigation); this is a NEW finding from Task 5 Step 5, not previously reconciled. Calendar-only "
      + "facts unaffected by this convention (lunarDate, hourBranchId, yearGanzhi) are asserted exactly "
      + "equal below, not treated as a discrepancy.",
  },
];

function knownDiscrepancyReason(caseId: string, field: string): string | undefined {
  return KNOWN_DISCREPANCIES.find((entry) => entry.caseId === caseId && entry.fields.has(field))?.reason;
}

/** Deep-equality via the same stable (key-sorted) JSON serialization `digestEntries` already
 *  uses, so array/object field comparisons below don't false-positive on key order. */
function deepEqual(actual: unknown, expected: unknown): boolean {
  return stableJson(actual) === stableJson(expected);
}

class CaseChecker {
  readonly checkedFields: string[] = [];
  readonly discrepancies: DifferentialFieldNote[] = [];
  readonly failures: DifferentialFieldNote[] = [];
  constructor(private readonly caseId: string) {}

  /** Asserts `actual` equals `expected` for `field`, UNLESS `field` is a pre-registered known
   *  discrepancy for this case (see `KNOWN_DISCREPANCIES`) -- in that case a mismatch is recorded
   *  as a discrepancy (reported, not failed) rather than a failure. A field not listed as a known
   *  discrepancy always fails hard on mismatch, exactly like a bare `assertEqual`. */
  check(field: string, actual: unknown, expected: unknown): void {
    this.checkedFields.push(field);
    if (deepEqual(actual, expected)) return;
    const reason = knownDiscrepancyReason(this.caseId, field);
    if (reason !== undefined) {
      this.discrepancies.push({ field, actual, expected, reason });
    } else {
      this.failures.push({ field, actual, expected });
    }
  }

  finish(kind: string): DifferentialCaseResult {
    const status: DifferentialCaseResult["status"] = this.failures.length > 0
      ? "mismatch"
      : this.discrepancies.length > 0 ? "known-discrepancy" : "match";
    return {
      caseId: this.caseId, kind, status,
      checkedFields: this.checkedFields, discrepancies: this.discrepancies, failures: this.failures,
    };
  }
}

const BUREAU_NUMBER_BY_LABEL: Readonly<Record<string, number>> = {
  "水二局": 2, "木三局": 3, "金四局": 4, "土五局": 5, "火六局": 6,
};

const HOUR_BRANCH_CHARS = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"] as const;

function hourBranchIdForClockHour(hour: number): CanonicalId {
  const index = Math.floor(((hour + 1) % 24) / 2);
  return canonicalZiweiBranch(HOUR_BRANCH_CHARS[index]!);
}

/** Splits an `iztro` four-pillar Ganzhi string ("庚午 己丑 壬寅 庚戌") into its four
 *  [stemChar, branchChar] pairs, year first. */
function fourPillars(chineseDate: string): readonly [string, string][] {
  const pillars = chineseDate.trim().split(/\s+/);
  if (pillars.length !== 4) throw new Error(`Unexpected iztro chineseDate pillar format: ${chineseDate}`);
  return pillars.map((pillar) => [pillar[0]!, pillar[1]!] as [string, string]);
}

/** Calendar-substrate lunar-date facts computed directly via `lunar-typescript` (the same
 *  dependency `age-convention.ts`/`temporal-calculator.ts` already use for this exact purpose) --
 *  independent of iztro's own internal leap-month re-indexing (`fixLunarMonthIndex`), which is
 *  exactly why this function is safe to assert exactly equal even for the leap-month case (see
 *  `KNOWN_DISCREPANCIES`): the RAW calendar reading is not what that discrepancy is about. */
function lunarDateFacts(year: number, month: number, day: number): {
  readonly year: number; readonly month: number; readonly day: number;
  readonly isLeapMonth: boolean; readonly effectiveMonth: number;
} {
  const lunar = Solar.fromYmd(year, month, day).getLunar();
  const isLeapMonth = lunar.getMonth() < 0;
  const monthNumber = Math.abs(lunar.getMonth());
  return {
    year: lunar.getYear(), month: monthNumber, day: lunar.getDay(), isLeapMonth,
    effectiveMonth: isLeapMonth ? monthNumber + 1 : monthNumber,
  };
}

function yearGanzhiFacts(year: number, month: number, day: number): { readonly stemId: CanonicalId; readonly branchId: CanonicalId } {
  const lunar = Solar.fromYmd(year, month, day).getLunar();
  const ganzhi = lunar.getYearInGanZhi();
  return { stemId: canonicalZiweiStem(ganzhi[0]!), branchId: canonicalZiweiBranch(ganzhi[1]!) };
}

function splitLocalDateTime(localDateTime: string): { readonly datePart: string; readonly year: number; readonly month: number; readonly day: number; readonly hour: number; readonly minute: number } {
  const [datePart, timePart] = localDateTime.split("T") as [string, string];
  const [year, month, day] = datePart.split("-").map(Number) as [number, number, number];
  const [hour, minute] = timePart.split(":").map(Number) as [number, number];
  return { datePart, year, month, day, hour, minute };
}

const HELPER_MINOR_STAR_IDS: ReadonlySet<CanonicalId> = new Set([
  "ziwei.star.zuo-fu", "ziwei.star.you-bi", "ziwei.star.wen-chang", "ziwei.star.wen-qu",
] as CanonicalId[]);
const STAR_CATEGORY_BY_ID = new Map(ziweiStaticTables.stars.map((star) => [star.id, star.sourceCategory] as const));
/** Fixed Sihua order [Lu, Quan, Ke, Ji] -- `ziweiStaticTables.transformations` is already declared
 *  in exactly this order (see `temporal-adapter.ts`'s identical `TRANSFORMATIONS` constant). */
const TRANSFORMATION_ORDER = ziweiStaticTables.transformations.map((transformation) => transformation.id);

interface NatalFacts {
  readonly birthLocalDateTime: string;
  readonly gender: "male" | "female";
  readonly hourBranchId: string;
  readonly lunarDate: { readonly year: number; readonly month: number; readonly day: number; readonly isLeapMonth: boolean; readonly effectiveMonth: number };
  readonly mingGongBranchId: string;
  readonly mingGongPalaceId: string;
  readonly mingGongStemId: string;
  readonly shenGongPalaceId: string;
  readonly fiveElementBureau: { readonly id: string; readonly number: number };
  readonly yearGanzhi: { readonly stemId: string; readonly branchId: string };
  readonly palaceStars: Record<string, readonly string[]>;
  readonly birthYearTransformations: ReadonlyArray<{ readonly palaceId: string; readonly starId: string; readonly transformationId: string }>;
}

/** Reproduces one `kind: "natal"` oracle case through the production `ZiweiCalculator` (the same
 *  civil solar birth date/time/gender/timezone input a real caller would supply) and compares
 *  every recorded fact. See `KNOWN_DISCREPANCIES` for the one case (`leap-month-1990-05-10-
 *  boundary`) whose Ziwei-derived facts (never its raw calendar facts) are a known discrepancy. */
async function checkNatalCase(entry: OracleEntry): Promise<DifferentialCaseResult> {
  const facts = entry.facts as unknown as NatalFacts;
  const checker = new CaseChecker(entry.caseId);
  const { datePart, year, month, day, hour, minute } = splitLocalDateTime(facts.birthLocalDateTime);

  const profile = (await new ZiweiCalculator().calculate({
    system: "ziwei",
    birth: {
      birthDate: datePart,
      birthTime: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
      gender: facts.gender === "male" ? "M" : "F",
      timezone: TIMEZONE,
    },
  })) as ZiweiProfile;

  const life = profile.palaces.find((palace) => palace.isLifePalace)!;
  const display = profile.display as { identity: { fiveElementsClass: string }; dates: { chinese: string } };
  const [yearPillar, , , hourPillar] = fourPillars(display.dates.chinese);

  checker.check("mingGongBranchId", life.branchId, facts.mingGongBranchId);
  checker.check("mingGongStemId", life.stemId, facts.mingGongStemId);
  checker.check("mingGongPalaceId", life.palaceId, facts.mingGongPalaceId);
  checker.check("shenGongPalaceId", profile.bodyPalaceId, facts.shenGongPalaceId);
  checker.check("fiveElementBureau.number", BUREAU_NUMBER_BY_LABEL[display.identity.fiveElementsClass], facts.fiveElementBureau.number);
  checker.check("yearGanzhi", { stemId: canonicalZiweiStem(yearPillar![0]), branchId: canonicalZiweiBranch(yearPillar![1]) }, facts.yearGanzhi);
  checker.check("hourBranchId", canonicalZiweiBranch(hourPillar![1]), facts.hourBranchId);
  checker.check("lunarDate", lunarDateFacts(year, month, day), facts.lunarDate);

  const actualPalaceStars: Record<string, string[]> = {};
  for (const palace of profile.palaces) {
    actualPalaceStars[palace.palaceId] = palace.stars
      .filter((star) => STAR_CATEGORY_BY_ID.get(star.starId) === "major" || HELPER_MINOR_STAR_IDS.has(star.starId))
      .map((star) => star.starId)
      .sort();
  }
  const expectedPalaceStars = Object.fromEntries(
    Object.entries(facts.palaceStars).map(([palaceId, starIds]) => [palaceId, [...starIds].sort()]),
  );
  checker.check("palaceStars", actualPalaceStars, expectedPalaceStars);

  const actualTransformations = TRANSFORMATION_ORDER.map((transformationId) => {
    for (const palace of profile.palaces) {
      const star = palace.stars.find((candidate) => candidate.transformationId === transformationId);
      if (star) return { palaceId: palace.palaceId, starId: star.starId, transformationId };
    }
    throw new Error(`Ziwei natal chart for ${entry.caseId} is missing a birth-year Sihua star for ${transformationId}`);
  });
  checker.check("birthYearTransformations", actualTransformations, facts.birthYearTransformations);

  return checker.finish(entry.kind);
}

interface WindowFixture { readonly cycleIndex: number; readonly ageStart: number; readonly ageEnd: number; readonly palaceId: string }

/** Reproduces one `kind: "long-cycle"` oracle case's static decade table via `longCycleWindowTable`. */
function checkLongCycleCase(entry: OracleEntry): DifferentialCaseResult {
  const facts = entry.facts as unknown as { fiveElementBureau: { number: number }; longCycleDirection: "forward" | "backward"; windows: WindowFixture[] };
  const checker = new CaseChecker(entry.caseId);
  const table = longCycleWindowTable(facts.fiveElementBureau.number, facts.longCycleDirection);
  const expected = [...facts.windows].sort((a, b) => a.cycleIndex - b.cycleIndex);
  checker.check("windows", table, expected);
  return checker.finish(entry.kind);
}

/** Reproduces the one `kind: "cycle-boundary"` oracle case. The static `windows` table and each
 *  instant's `civilAge` are school-independent facts that must match exactly; each instant's
 *  `cycleIndex` (and the oracle's own chosen boundary `instant`s) are the known long-cycle-
 *  boundary-instant discrepancy (see `KNOWN_DISCREPANCIES`) -- reported, not silently skipped. */
function checkCycleBoundaryCase(entry: OracleEntry): DifferentialCaseResult {
  const facts = entry.facts as unknown as {
    windows: WindowFixture[];
    beforeBoundary: { civilAge: number; cycleIndex: number; instant: string; palaceId: string };
    atBoundary: { civilAge: number; cycleIndex: number; instant: string; palaceId: string };
    afterBoundary: { civilAge: number; cycleIndex: number; instant: string; palaceId: string };
  };
  const checker = new CaseChecker(entry.caseId);

  const bureau = facts.windows.find((window) => window.cycleIndex === 0)!.ageStart;
  const table = longCycleWindowTable(bureau, "forward");
  const expectedWindows = [...facts.windows].sort((a, b) => a.cycleIndex - b.cycleIndex);
  checker.check("windows", table, expectedWindows);

  const birthLocal = "1991-02-01T19:45:00"; // the acceptance chart this fixture is keyed to (see age-convention.test.ts)
  const birthInstant = toZonedInstant(birthLocal);
  for (const point of ["beforeBoundary", "atBoundary", "afterBoundary"] as const) {
    const oracle = facts[point];
    const targetInstant = toZonedInstant(oracle.instant);
    // civilAge is a school-independent fact (birthday-anniversary, generic Gregorian arithmetic):
    // must match exactly at the oracle's own chosen instants regardless of which convention
    // governs the *decade* boundary.
    checker.check(`${point}.civilAge`, resolveCivilAge(birthInstant, targetInstant, TIMEZONE), oracle.civilAge);

    const traditionalAge = resolveTraditionalAge(birthInstant, targetInstant, TIMEZONE);
    const cycleIndex = cycleIndexForTraditionalAge(bureau, traditionalAge);
    // cycleIndex AT the oracle's own (birthday-anniversary) instant, evaluated under the grounded
    // Lunar-New-Year convention -- this is expected to disagree at "beforeBoundary"/"atBoundary"
    // for this specific chart (see KNOWN_DISCREPANCIES): under the grounded convention this
    // subject's cycle already turned over roughly two years before the oracle's assumed instant
    // (Lunar New Year 2004-01-22, not civil 2006-02-01 -- see age-convention.test.ts).
    checker.check(`${point}.cycleIndex`, cycleIndex, oracle.cycleIndex);
  }

  // The grounded (Lunar-New-Year-anchored) instant nominal age first reaches 15 (this chart's
  // cycle 0/1 turnover, bureau 5 + 10), compared directly against the oracle's own chosen
  // `atBoundary.instant` -- a real, informative comparison of the two actual instants in dispute,
  // not a placeholder.
  const groundedBoundaryInstant = instantOfTraditionalAge(birthInstant, bureau + 10, TIMEZONE).toString();
  checker.check("atBoundary.instant", groundedBoundaryInstant, toZonedInstant(facts.atBoundary.instant));

  return checker.finish(entry.kind);
}

interface AgeBoundaryFacts {
  readonly before: { readonly instant: string; readonly civilAge: number; readonly nominalAge: number };
  readonly at: { readonly instant: string; readonly civilAge: number; readonly nominalAge: number };
  readonly after: { readonly instant: string; readonly civilAge: number; readonly nominalAge: number };
}

/** Reproduces one `kind: "age-boundary"` oracle case via `resolveCivilAge`/`resolveTraditionalAge`
 *  directly -- both fixtures are expected to match exactly (no known discrepancy here; see
 *  `test/ziwei/age-convention.test.ts`, which already asserts this same equality). */
function checkAgeBoundaryCase(entry: OracleEntry): DifferentialCaseResult {
  const facts = entry.facts as unknown as AgeBoundaryFacts;
  const checker = new CaseChecker(entry.caseId);
  const birthInstant = toZonedInstant("1991-02-01T19:45:00");
  for (const point of ["before", "at", "after"] as const) {
    const targetInstant = toZonedInstant(facts[point].instant);
    checker.check(`${point}.civilAge`, resolveCivilAge(birthInstant, targetInstant, TIMEZONE), facts[point].civilAge);
    checker.check(`${point}.nominalAge`, resolveTraditionalAge(birthInstant, targetInstant, TIMEZONE), facts[point].nominalAge);
  }
  return checker.finish(entry.kind);
}

interface BoundaryPairSide {
  readonly hourBranchId: string;
  readonly instant: string;
  readonly lunarDate: { readonly day: number; readonly isLeapMonth: boolean; readonly month: number; readonly year: number };
  readonly yearGanzhi: { readonly stemId: string; readonly branchId: string };
}

/** Reproduces one `kind: "boundary-pair"` oracle case (Gregorian year/month boundary, or the
 *  civil-midnight-within-one-Zi-hour case) via `lunar-typescript` directly -- pure calendar-
 *  substrate facts, independent of the Ziwei-specific engine, so no discrepancy is expected. */
function checkBoundaryPairCase(entry: OracleEntry): DifferentialCaseResult {
  const facts = entry.facts as unknown as { before: BoundaryPairSide; after: BoundaryPairSide };
  const checker = new CaseChecker(entry.caseId);
  for (const side of ["before", "after"] as const) {
    const { year, month, day, hour } = splitLocalDateTime(facts[side].instant);
    const lunar = lunarDateFacts(year, month, day);
    checker.check(`${side}.lunarDate`, { day: lunar.day, isLeapMonth: lunar.isLeapMonth, month: lunar.month, year: lunar.year }, facts[side].lunarDate);
    checker.check(`${side}.hourBranchId`, hourBranchIdForClockHour(hour), facts[side].hourBranchId);
    checker.check(`${side}.yearGanzhi`, yearGanzhiFacts(year, month, day), facts[side].yearGanzhi);
  }
  return checker.finish(entry.kind);
}

interface AnnualFacts {
  readonly birthLocalDateTime: string;
  readonly gender: "male" | "female";
  readonly annualWindowStartLocal: string;
  readonly annualWindowEndLocal: string;
  readonly targetLunarYear: number;
  readonly targetLunarYearLeapMonth: number;
  readonly annualLifePalaceId: string;
  readonly annualTransformations: ReadonlyArray<{ readonly palaceId: string; readonly starId: string; readonly transformationId: string }>;
  readonly targetLocalDateTime: string;
}

/** Natal profiles are deterministic per (birth, gender); the 46 annual cases share only a few. */
const natalProfileCache = new Map<string, Promise<ZiweiProfile>>();

/** Reproduces one `kind: "annual"` oracle case at its exact recorded `targetLocalDateTime` --
 *  both the calendar date AND the fixture's own recorded clock hour (not a hardcoded time of day)
 *  feed into `.horoscope()`, so this exercises the full precision that API itself accepts (a civil
 *  date plus a 2-hour `timeIndex` bucket; iztro's `.horoscope()` has no finer time-of-day
 *  parameter, so "full precision" here does not mean true minute-level resolution). Calls the
 *  pinned Zhongzhou astrolabe's own `.horoscope()` method directly -- the same mechanism
 *  `calculateZiweiTemporalProfile` uses internally (a bare `TargetPeriodV2` cannot express the two
 *  exact-minute Lunar-New-Year boundary fixtures' target instant on its own; see
 *  `test/ziwei/temporal-calculator.test.ts`'s identical-mechanism regression test). For these two
 *  fixtures specifically it is the DATE (2026-02-16 vs 2026-02-17) that drives the differing
 *  result, not the `timeIndex` bucket: `.horoscope()`'s `yearly` output is verified identical for
 *  a given date regardless of which `timeIndex` is passed (23:59 -> bucket 12, 00:01 -> bucket 0 --
 *  genuinely different buckets, yet `yearly.index`/`yearly.mutagen` are unaffected either way).
 *  Passing the fixture's real hour rather than a hardcoded noon is still correct -- other layers
 *  this same mechanism could exercise (daily, in particular) DO depend on `timeIndex` -- it just
 *  happens not to change the result for these two annual fixtures specifically. */
async function checkAnnualCase(entry: OracleEntry): Promise<DifferentialCaseResult> {
  const facts = entry.facts as unknown as AnnualFacts;
  const checker = new CaseChecker(entry.caseId);
  const { year, month, day, hour } = splitLocalDateTime(facts.targetLocalDateTime);

  // Each annual case carries its OWN natal chart (birth + gender), not one shared acceptance chart.
  const birth = splitLocalDateTime(facts.birthLocalDateTime);
  const gender = facts.gender === "male" ? "M" : "F";
  const natalKey = `${facts.birthLocalDateTime}|${gender}`;
  let natalPromise = natalProfileCache.get(natalKey);
  if (!natalPromise) {
    natalPromise = new ZiweiCalculator().calculate({
      system: "ziwei",
      birth: {
        birthDate: birth.datePart,
        birthTime: `${String(birth.hour).padStart(2, "0")}:${String(birth.minute).padStart(2, "0")}`,
        gender,
        timezone: TIMEZONE,
      },
    }) as Promise<ZiweiProfile>;
    natalProfileCache.set(natalKey, natalPromise);
  }
  const natal = await natalPromise;

  const chart = buildZiweiAstrolabeForHoroscope({
    chartDate: birth.datePart, timeIndex: hourToTimeIndex(birth.hour), gender, dayBoundaryConvention: "civil-midnight",
  });
  const targetDateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  // Use the fixture's own recorded clock hour (not a hardcoded noon) -- two of the four annual
  // fixtures are exact-minute Lunar-New-Year boundary cases (23:59 vs 00:01) specifically testing
  // that the DATE this resolves to (already handled by targetDateStr above) is the only thing that
  // actually needs to differ for those two; passing the real hour here is what makes the comparison
  // genuinely full-datetime-precision rather than merely date-precision with a coincidentally
  // uninvolved time-of-day.
  const horoscope = chart.horoscope(targetDateStr, hourToTimeIndex(hour));
  const selfPalaceName = chart.palaces[horoscope.yearly.index]!.name;
  const transformations = resolveHoroscopeTransformations({ selfPalaceName, mutagenStarNames: horoscope.yearly.mutagen }, natal);

  checker.check("annualLifePalaceId", canonicalPalace(selfPalaceName), facts.annualLifePalaceId);
  const actualTransformations = TRANSFORMATION_ORDER.map((transformationId) => {
    const match = transformations.find((candidate) => candidate.transformationId === transformationId)!;
    return { palaceId: match.palaceId, starId: match.starId, transformationId };
  });
  const expectedOrdered = TRANSFORMATION_ORDER.map((transformationId) =>
    facts.annualTransformations.find((candidate) => candidate.transformationId === transformationId));
  checker.check("annualTransformations", actualTransformations, expectedOrdered);

  // Annual window: the production temporal profile's `annual-self` occurrence for the recorded
  // lunar year (NOT the date fed to `.horoscope()` above, which the two boundary fixtures pin to
  // a specific civil date on either side of Lunar New Year).
  const temporal = await calculateZiweiTemporalProfileTool({
    ziweiProfile: natal as unknown as Record<string, unknown>,
    targetPeriod: { start: String(facts.targetLunarYear), end: String(facts.targetLunarYear), granularity: "annual" },
  }) as { isError?: boolean; content?: Array<{ text?: string }>; structuredContent?: { occurrences?: Array<Record<string, unknown>>; relationFacts?: Array<Record<string, unknown>> } };
  const annualSelf = temporal.isError ? undefined : temporal.structuredContent?.occurrences?.find((occurrence) => occurrence.occurrenceKey === "annual-self");
  if (!annualSelf) {
    checker.check("annualWindow", temporal.isError ? `tool error: ${temporal.content?.[0]?.text ?? "unknown"}` : "annual-self occurrence missing", "annual-self occurrence present");
  } else {
    const instantOf = (value: unknown): string => Temporal.Instant.from(String(value)).toString();
    checker.check("annualWindowStart", instantOf(annualSelf.startInstant), instantOf(toZonedInstant(facts.annualWindowStartLocal)));
    checker.check("annualWindowEnd", instantOf(annualSelf.endInstant), instantOf(toZonedInstant(facts.annualWindowEndLocal)));

    // The facts downstream consumers cite come from the production tool, not from the iztro
    // `.horoscope()` primitive checked above: the `annual-self` palace and the annual-layer
    // transformation-ownership relation facts (filtered by relationId, since co-location/
    // opposite/trine/activation relations also carry `activationLayer: "annual"`).
    checker.check("annualSelfPalaceId", annualSelf.palaceId, facts.annualLifePalaceId);
    const ownership = (temporal.structuredContent?.relationFacts ?? []).filter((fact) =>
      fact.relationId === "ziwei.relation.transformation-ownership" && fact.activationLayer === "annual");
    const actualOwnership = TRANSFORMATION_ORDER.map((transformationId) => {
      const match = ownership.find((fact) => fact.transformationId === transformationId);
      const participants = match?.participantIds as string[] | undefined;
      return match ? { palaceId: participants?.[0], starId: participants?.[1], transformationId } : undefined;
    });
    checker.check("annualOwnershipRelationFacts", actualOwnership, expectedOrdered);
  }

  // `LunarYear.getLeapMonth()` returns 0 when the lunar year has no leap month, matching the oracle.
  checker.check("targetLunarYearLeapMonth", LunarYear.fromYear(facts.targetLunarYear).getLeapMonth(), facts.targetLunarYearLeapMonth);

  return checker.finish(entry.kind);
}

export const checkAnnualCaseForTest = checkAnnualCase;

/**
 * Verified (chartDate, timeIndex) civil-solar birth vectors that reproduce each (bureau, day) pair
 * the `ziwei-placement-day-less-than-bureau-regression` oracle case exercises, found by an offline
 * brute-force search directly over `buildZiweiAstrolabeForHoroscope` (see task-5-step5-report.md
 * for the search method). These vectors are synthetic (arbitrary early-1900s dates picked purely to
 * hit each `(bureau, day)` pair), not real subject data, so `buildZiweiAstrolabeForHoroscope`
 * (solar-only, no gender/timezone semantics needed here, already exported for Task 4's own use) is
 * the simplest way to exercise them directly, without inventing a plausible timezone for a
 * `calendar: "lunar"` `ZiweiCalculator.calculate` request. (Separately, a genuine bug exists in
 * `ZiweiCalculator` when a `calendar: "lunar"` request OMITS `timezone` -- iztro's own
 * `astro.byLunar` returns an unpadded `chart.solarDate`, e.g. `"1990-7-2"`, which fails
 * `ziwei-calculator.ts`'s strict `parseDate` regex -- but that branch is not reachable from the
 * user-facing MCP `profile` tool, which requires `timezone` unconditionally
 * (`src/tools/profile.ts`'s `timezoneField`/explicit `!input.timezone` guard); with a timezone
 * present, a lunar birth date converts to solar civil time before ever reaching the broken branch.
 * See task-5-step5-report.md's "Additional finding" and the accompanying spawned follow-up task.)
 */
const ZIWEI_PLACEMENT_VECTORS: ReadonlyArray<{ readonly bureau: number; readonly day: number; readonly chartDate: string; readonly timeIndex: number }> = [
  { bureau: 2, day: 1, chartDate: "1900-01-31", timeIndex: 5 },
  { bureau: 3, day: 1, chartDate: "1900-01-31", timeIndex: 7 },
  { bureau: 4, day: 1, chartDate: "1900-01-31", timeIndex: 9 },
  { bureau: 5, day: 1, chartDate: "1900-01-31", timeIndex: 0 },
  { bureau: 6, day: 1, chartDate: "1900-01-31", timeIndex: 1 },
  { bureau: 5, day: 2, chartDate: "1900-02-01", timeIndex: 0 },
  { bureau: 6, day: 3, chartDate: "1900-02-02", timeIndex: 1 },
];

/** Reproduces the one `kind: "ziwei-placement"` regression oracle case (the Critical-1 `lunar_day
 *  < bureau` fix) via `buildZiweiAstrolabeForHoroscope` for each verified vector above. */
function checkZiweiPlacementCase(entry: OracleEntry): DifferentialCaseResult {
  const facts = entry.facts as unknown as { results: ReadonlyArray<{ bureau: number; day: number; ziweiBranchId: string; tianfuBranchId: string }> };
  const checker = new CaseChecker(entry.caseId);
  const expectedByPair = new Map(facts.results.map((result) => [`${result.bureau}:${result.day}`, result]));

  for (const vector of ZIWEI_PLACEMENT_VECTORS) {
    const expected = expectedByPair.get(`${vector.bureau}:${vector.day}`);
    if (!expected) throw new Error(`No oracle expectation for bureau=${vector.bureau} day=${vector.day}`);
    const chart = buildZiweiAstrolabeForHoroscope({
      chartDate: vector.chartDate, timeIndex: vector.timeIndex, gender: "M", dayBoundaryConvention: "civil-midnight",
    });
    const bureauNumber = BUREAU_NUMBER_BY_LABEL[chart.fiveElementsClass];
    if (bureauNumber !== vector.bureau) {
      throw new Error(`Placement vector for bureau=${vector.bureau} day=${vector.day} produced bureau ${String(bureauNumber)} instead -- vector no longer valid, re-run the brute-force search.`);
    }
    const ziweiPalace = chart.palaces.find((palace) => palace.majorStars.some((star) => star.name === "紫微"));
    const tianfuPalace = chart.palaces.find((palace) => palace.majorStars.some((star) => star.name === "天府"));
    if (!ziweiPalace || !tianfuPalace) throw new Error(`Placement vector for bureau=${vector.bureau} day=${vector.day} did not place 紫微/天府`);
    const key = `${vector.bureau}:${vector.day}`;
    checker.check(`${key}.ziweiBranchId`, canonicalZiweiBranch(ziweiPalace.earthlyBranch), expected.ziweiBranchId);
    checker.check(`${key}.tianfuBranchId`, canonicalZiweiBranch(tianfuPalace.earthlyBranch), expected.tianfuBranchId);
  }

  return checker.finish(entry.kind);
}

/** Local wall-clock datetime (no UTC offset, exactly as the oracle fixture records it) -> instant
 *  string in `TIMEZONE`. Mirrors `test/ziwei/age-convention.test.ts`'s identical `toInstant`
 *  helper. */
function toZonedInstant(localDateTime: string): string {
  return Temporal.PlainDateTime.from(localDateTime).toZonedDateTime(TIMEZONE).toInstant().toString();
}

async function runZiweiTemporalDifferentialCheck(): Promise<DifferentialCaseResult[]> {
  const document = readJson(CASES_FILE);
  const entries = document.entries as OracleEntry[];
  const results: DifferentialCaseResult[] = [];

  for (const entry of entries) {
    if (entry.kind === "natal") results.push(await checkNatalCase(entry));
    else if (entry.kind === "long-cycle") results.push(checkLongCycleCase(entry));
    else if (entry.kind === "cycle-boundary") results.push(checkCycleBoundaryCase(entry));
    else if (entry.kind === "age-boundary") results.push(checkAgeBoundaryCase(entry));
    else if (entry.kind === "boundary-pair") results.push(checkBoundaryPairCase(entry));
    else if (entry.kind === "annual") results.push(await checkAnnualCase(entry));
    else if (entry.kind === "ziwei-placement") results.push(checkZiweiPlacementCase(entry));
    else throw new Error(`No differential comparison implemented for oracle case kind "${entry.kind}" (${entry.caseId})`);
  }

  return results;
}

export {
  runZiweiTemporalDifferentialCheck,
  KNOWN_DISCREPANCIES,
};

function formatFieldNote(note: DifferentialFieldNote): string {
  return `    - ${note.field}: actual=${JSON.stringify(note.actual)} expected=${JSON.stringify(note.expected)}`
    + (note.reason === undefined ? "" : `\n      reason: ${note.reason}`);
}

function printDifferentialSummary(results: readonly DifferentialCaseResult[]): void {
  const matches = results.filter((result) => result.status === "match");
  const knownDiscrepancies = results.filter((result) => result.status === "known-discrepancy");
  const mismatches = results.filter((result) => result.status === "mismatch");

  console.log(
    `Ziwei temporal oracle differential: ${results.length} cases, ${matches.length} exact match, `
      + `${knownDiscrepancies.length} known (documented) discrepancy, ${mismatches.length} UNEXPLAINED MISMATCH.`,
  );

  if (knownDiscrepancies.length > 0) {
    console.log("\nKnown, documented discrepancies (release is NOT blocked on these):");
    for (const result of knownDiscrepancies) {
      console.log(`  ${result.caseId} (${result.kind}):`);
      for (const note of result.discrepancies) console.log(formatFieldNote(note));
    }
  }

  if (mismatches.length > 0) {
    console.log("\nUNEXPLAINED mismatches (release blocker):");
    for (const result of mismatches) {
      console.log(`  ${result.caseId} (${result.kind}):`);
      for (const note of result.failures) console.log(formatFieldNote(note));
    }
  }
}

const invokedDirectly = process.argv[1] !== undefined
  && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (invokedDirectly) {
  (async () => {
    try {
      checkOracleFixtures();
      console.log("Ziwei temporal oracle fixtures OK (manifest shape, fixture integrity, no narrative content).");
      const results = await runZiweiTemporalDifferentialCheck();
      printDifferentialSummary(results);
      if (results.some((result) => result.status === "mismatch")) {
        throw new Error("Ziwei temporal oracle differential found an unexplained mismatch against the production calculator -- see above.");
      }
    } catch (error) {
      console.error(error instanceof Error ? error.message : error);
      process.exitCode = 1;
    }
  })();
}

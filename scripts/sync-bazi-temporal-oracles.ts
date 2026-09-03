/**
 * Independent Bazi temporal oracle: case corpus, committed-fixture validation, and the
 * `approvedBoundary` reader Task 3's differential tests import.
 *
 * Mirrors scripts/sync-liuyao-oracles.ts: `buildExpectedCases()` is the single source of
 * truth for the case corpus (used to both write and check `conformance/bazi-temporal/cases.json`),
 * `checkOracleFixtures` performs the read-only `--check` verification wired into CI, and
 * `writeOracleFixtures` (invoked only by `--write`, run by a human/maintainer, never by
 * `--check` or by any test) spawns the isolated Python extractor in a throwaway venv holding
 * only the pinned `sxtwl` dependency.
 *
 * The independent oracle here is `sxtwl` (PyPI, wrapping the sxtwl_cpp astronomical library) --
 * a completely separate implementation from `lunar-typescript`, which Inner Lens's own Bazi
 * temporal calculator (Task 3, not yet implemented) will use. Because Task 3's calculator does
 * not exist yet, this module cannot perform a real differential comparison against Inner Lens
 * output; `disputes.json` is therefore an empty, schema-validated array until Task 3 lands and
 * someone runs an actual comparison. See the Task 5 report for the full rationale.
 */

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { parse } from "yaml";

import { parseCanonicalId, type CanonicalId } from "../src/standards/canonical-id.js";

export const SXTWL_SOURCE_ID = "sxtwl-astronomical-calendar" as const;
export type OracleSourceId = typeof SXTWL_SOURCE_ID;

/**
 * `revision` is the exact git commit in https://github.com/yuangu/sxtwl_cpp whose
 * `python/setup.py` version bump ("升级到2.0..7") produced the `sxtwl==2.0.7` PyPI release
 * this fixture was extracted with: the commit is timestamped 2024-09-05T07:24:42Z and the
 * PyPI upload for 2.0.7 followed the same day at 2024-09-05T16:04:41Z. sxtwl ships as a
 * compiled SWIG extension (no upstream release tag exists for 2.0.7), so unlike Liuyao's
 * Yaomancy/Bopo sources this revision documents provenance rather than something the writer
 * clones and imports from source; the actual dependency pin is the PyPI version below,
 * matching how ORACLE_DEPENDENCY_PINS already pins the same `sxtwl==2.0.7` for Liuyao's own
 * Yaomancy oracle extraction.
 */
export const ORACLE_PROVENANCE = Object.freeze({
  [SXTWL_SOURCE_ID]: Object.freeze({
    sourceId: SXTWL_SOURCE_ID,
    repository: "https://github.com/yuangu/sxtwl_cpp",
    revision: "9c89b820b6fbf4edde6b5f9134962dd81a4a8a68",
    packageVersion: "2.0.7",
    generatedAt: "2024-09-05T07:24:42.000Z",
  }),
});

export const ORACLE_DEPENDENCY_PINS = Object.freeze(["sxtwl==2.0.7"]);

export const JIE_IDS = [
  "li-chun", "jing-zhe", "qing-ming", "li-xia", "mang-zhong", "xiao-shu",
  "li-qiu", "bai-lu", "han-lu", "li-dong", "da-xue", "xiao-han",
] as const;
export type JieId = (typeof JIE_IDS)[number];

export const TIMEZONES = ["Asia/Shanghai", "Asia/Ho_Chi_Minh", "UTC"] as const;
export type TemporalTimezone = (typeof TIMEZONES)[number];

/** All three covered zones are fixed-offset (no DST) across every year this corpus uses. */
const FIXED_OFFSET_MINUTES: Record<TemporalTimezone, number> = {
  "Asia/Shanghai": 480,
  "Asia/Ho_Chi_Minh": 420,
  UTC: 0,
};

function timezoneSlug(timezone: TemporalTimezone): string {
  return timezone.toLowerCase().replace(/\//g, "-").replace(/_/g, "-");
}

export interface JieBoundaryCase {
  caseId: string;
  kind: "jie-boundary";
  year: number;
  jieId: JieId;
  boundaryRole: "year-pillar" | "month-pillar";
  timezone: TemporalTimezone;
}

export interface DayBoundaryCase {
  caseId: string;
  kind: "day-boundary";
  localDate: string;
  localHour: number;
  localMinute: number;
  timezone: TemporalTimezone;
  label: string;
}

export interface LuckDirectionCase {
  caseId: string;
  kind: "luck-direction";
  year: number;
  gender: "male" | "female";
}

export type TemporalCase = JieBoundaryCase | DayBoundaryCase | LuckDirectionCase;

/** One Gregorian leap year and one non-leap year, covering every monthly Jie ± the required timezones. */
const ALL_JIE_YEARS = [2024, 2025] as const;

/**
 * Extra Li Chun (year-pillar) instants across a wider multi-year range, in a single
 * timezone, satisfying the plan's "multi-year annual range" coverage requirement. This
 * range intentionally includes 2026 in Asia/Ho_Chi_Minh so the corpus contains the exact
 * `li-chun-2026-asia-ho-chi-minh` case Task 3's own RED test names.
 */
const LI_CHUN_EXTRA_YEARS = [2015, 2018, 2020, 2022, 2026, 2028, 2030] as const;
const LI_CHUN_EXTRA_TIMEZONE: TemporalTimezone = "Asia/Ho_Chi_Minh";

const BOUNDARY_ROLE_BY_JIE: Record<JieId, "year-pillar" | "month-pillar"> = {
  "li-chun": "year-pillar",
  "jing-zhe": "month-pillar",
  "qing-ming": "month-pillar",
  "li-xia": "month-pillar",
  "mang-zhong": "month-pillar",
  "xiao-shu": "month-pillar",
  "li-qiu": "month-pillar",
  "bai-lu": "month-pillar",
  "han-lu": "month-pillar",
  "li-dong": "month-pillar",
  "da-xue": "month-pillar",
  "xiao-han": "month-pillar",
};

/** Civil-midnight/Zi-hour-start day-boundary probes: a mid-year date and a leap-day-eve date. */
const DAY_BOUNDARY_PROBES: ReadonlyArray<{
  beforeMidnight: { date: string; label: string };
  afterMidnight: { date: string; label: string };
}> = [
  {
    beforeMidnight: { date: "2025-06-15", label: "mid-year-non-leap" },
    afterMidnight: { date: "2025-06-16", label: "mid-year-non-leap" },
  },
  {
    beforeMidnight: { date: "2024-02-28", label: "leap-day-eve" },
    afterMidnight: { date: "2024-02-29", label: "leap-day-eve" },
  },
];

const LUCK_DIRECTION_YEARS = [2024, 2025] as const;
const GENDERS = ["male", "female"] as const;

function jieBoundaryCase(year: number, jieId: JieId, timezone: TemporalTimezone): JieBoundaryCase {
  return {
    caseId: `${jieId}-${year}-${timezoneSlug(timezone)}`,
    kind: "jie-boundary",
    year,
    jieId,
    boundaryRole: BOUNDARY_ROLE_BY_JIE[jieId],
    timezone,
  };
}

function pad2(value: number): string {
  return value.toString().padStart(2, "0");
}

function dayBoundaryCase(date: string, hour: number, minute: number, timezone: TemporalTimezone, label: string): DayBoundaryCase {
  return {
    caseId: `day-boundary-${date}-${pad2(hour)}${pad2(minute)}-${timezoneSlug(timezone)}`,
    kind: "day-boundary",
    localDate: date,
    localHour: hour,
    localMinute: minute,
    timezone,
    label,
  };
}

function luckDirectionCase(year: number, gender: "male" | "female"): LuckDirectionCase {
  return {
    caseId: `luck-direction-${year}-${gender}`,
    kind: "luck-direction",
    year,
    gender,
  };
}

/** Canonical case corpus. Deterministic and stably ordered; this is the single source of truth. */
export function buildExpectedCases(): TemporalCase[] {
  const cases: TemporalCase[] = [];

  for (const year of ALL_JIE_YEARS) {
    for (const jieId of JIE_IDS) {
      for (const timezone of TIMEZONES) {
        cases.push(jieBoundaryCase(year, jieId, timezone));
      }
    }
  }
  for (const year of LI_CHUN_EXTRA_YEARS) {
    cases.push(jieBoundaryCase(year, "li-chun", LI_CHUN_EXTRA_TIMEZONE));
  }

  for (const probe of DAY_BOUNDARY_PROBES) {
    for (const timezone of TIMEZONES) {
      cases.push(dayBoundaryCase(probe.beforeMidnight.date, 23, 30, timezone, probe.beforeMidnight.label));
      cases.push(dayBoundaryCase(probe.afterMidnight.date, 0, 30, timezone, probe.afterMidnight.label));
    }
  }

  for (const year of LUCK_DIRECTION_YEARS) {
    for (const gender of GENDERS) {
      cases.push(luckDirectionCase(year, gender));
    }
  }

  const seen = new Set<string>();
  for (const testCase of cases) {
    if (seen.has(testCase.caseId)) throw new Error(`Duplicate Bazi temporal caseId: ${testCase.caseId}`);
    seen.add(testCase.caseId);
  }

  return cases.sort((left, right) => left.caseId.localeCompare(right.caseId));
}

/** Deterministic, key-sorted JSON serialization shared by every writer/hasher in this module. */
export function stableJson(value: unknown): string {
  const sortKeys = (input: unknown): unknown => {
    if (Array.isArray(input)) return input.map(sortKeys);
    if (input !== null && typeof input === "object") {
      const entries = Object.entries(input as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b));
      return Object.fromEntries(entries.map(([key, entryValue]) => [key, sortKeys(entryValue)]));
    }
    return input;
  };
  return `${JSON.stringify(sortKeys(value), null, 2)}\n`;
}

function digest(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(JSON.parse(stableJson(value)))).digest("hex");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requireString(record: Record<string, unknown>, field: string, context: string): string {
  const value = record[field];
  if (typeof value !== "string" || value.length === 0) throw new Error(`${context} requires a non-empty "${field}" string`);
  return value;
}

const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

function requireIsoInstant(record: Record<string, unknown>, field: string, context: string): string {
  const value = requireString(record, field, context);
  if (!ISO_INSTANT.test(value)) throw new Error(`${context} field "${field}" must be an exact-second ISO instant (YYYY-MM-DDTHH:MM:SSZ), got: ${value}`);
  return value;
}

function requirePillar(record: Record<string, unknown>, field: string, context: string): { stemId: CanonicalId; branchId: CanonicalId } {
  const pillar = record[field];
  if (!isRecord(pillar)) throw new Error(`${context} requires a "${field}" pillar object`);
  return {
    stemId: parseCanonicalId(requireString(pillar, "stemId", `${context}.${field}`)),
    branchId: parseCanonicalId(requireString(pillar, "branchId", `${context}.${field}`)),
  };
}

/** Validates `cases.json` is a well-formed, deterministically-ordered corpus matching what buildExpectedCases would produce. */
export function validateCaseCorpus(value: unknown): TemporalCase[] {
  if (!Array.isArray(value)) throw new Error("cases.json must be a JSON array");
  const caseIds = new Set<string>();
  for (const entry of value) {
    if (!isRecord(entry)) throw new Error("Every Bazi temporal case must be an object");
    const caseId = requireString(entry, "caseId", "Bazi temporal case");
    if (caseIds.has(caseId)) throw new Error(`Duplicate Bazi temporal caseId in cases.json: ${caseId}`);
    caseIds.add(caseId);
  }
  const sorted = (value as Array<{ caseId: string }>).map((entry) => entry.caseId);
  const expectedOrder = [...sorted].sort((a, b) => a.localeCompare(b));
  if (JSON.stringify(sorted) !== JSON.stringify(expectedOrder)) {
    throw new Error("cases.json must be sorted by caseId for stable ordering");
  }
  return value as TemporalCase[];
}

interface OracleFixtureEntry {
  caseId: string;
  kind: TemporalCase["kind"];
  facts: Record<string, unknown>;
  factsHash: string;
}

function normalizeEntryFacts(kind: TemporalCase["kind"], rawFacts: unknown, caseId: string): Record<string, unknown> {
  const context = `Bazi temporal oracle entry ${caseId}`;
  if (!isRecord(rawFacts)) throw new Error(`${context} requires a facts object`);

  if (kind === "jie-boundary") {
    return {
      atInstant: requireIsoInstant(rawFacts, "atInstant", context),
      beforeInstant: requireIsoInstant(rawFacts, "beforeInstant", context),
      afterInstant: requireIsoInstant(rawFacts, "afterInstant", context),
      pillarAtBoundary: requirePillar(rawFacts, "pillarAtBoundary", context),
      pillarBeforeBoundary: requirePillar(rawFacts, "pillarBeforeBoundary", context),
    };
  }
  if (kind === "day-boundary") {
    return {
      instant: requireIsoInstant(rawFacts, "instant", context),
      civilMidnightDayPillar: requirePillar(rawFacts, "civilMidnightDayPillar", context),
      ziHourStartDayPillar: requirePillar(rawFacts, "ziHourStartDayPillar", context),
      hourPillarEarlyLateZiSplit: requirePillar(rawFacts, "hourPillarEarlyLateZiSplit", context),
      hourPillarSingleZi: requirePillar(rawFacts, "hourPillarSingleZi", context),
    };
  }
  if (kind === "luck-direction") {
    const gender = requireString(rawFacts, "gender", context);
    if (gender !== "male" && gender !== "female") throw new Error(`${context} facts.gender must be "male" or "female"`);
    const polarity = requireString(rawFacts, "yearStemPolarity", context);
    if (polarity !== "yang" && polarity !== "yin") throw new Error(`${context} facts.yearStemPolarity must be "yang" or "yin"`);
    return {
      yearStem: requirePillar(rawFacts, "yearStem", context),
      yearStemPolarity: polarity,
      gender,
    };
  }
  throw new Error(`${context} has an unsupported kind: ${kind satisfies never}`);
}

export function normalizeOracleEntry(raw: unknown, testCase: TemporalCase): OracleFixtureEntry {
  if (!isRecord(raw)) throw new Error("Extractor entry must be an object");
  const caseId = requireString(raw, "caseId", "Extractor entry");
  if (caseId !== testCase.caseId) throw new Error(`Extractor entry caseId ${caseId} does not match expected ${testCase.caseId}`);
  const kind = requireString(raw, "kind", "Extractor entry");
  if (kind !== testCase.kind) throw new Error(`Extractor entry ${caseId} kind ${kind} does not match expected ${testCase.kind}`);
  const facts = normalizeEntryFacts(testCase.kind, raw.facts, caseId);
  return { caseId, kind: testCase.kind, facts, factsHash: digest(facts) };
}

interface OracleFixtureDocument {
  schemaVersion: string;
  sourceId: OracleSourceId;
  revision: string;
  packageVersion: string;
  generatedAt: string;
  casesHash: string;
  fixtureHash: string;
  extractor: {
    mode: string;
    python: string;
    dependencyPins: string[];
    entrypoints: string[];
    limitation: string;
  };
  entries: OracleFixtureEntry[];
}

const FIXTURE_SCHEMA_VERSION = "inner-lens.bazi-temporal-oracle-fixture.v1";

const EXTRACTOR_LIMITATION =
  "sxtwl's Day.getYearGZ/getMonthGZ resolve the active pillar from a China-Standard-Time-referenced "
  + "calendar DATE only (Day carries no time-of-day); pillarAtBoundary uses the Jie's own CST calendar "
  + "date and pillarBeforeBoundary uses the CST calendar date one full day earlier (never the same-day "
  + "atInstant-1s recomputed to a date, which would almost always land on the same CST date as "
  + "atInstant and silently return the post-boundary pillar again). Neither pillar field is a "
  + "per-target-timezone recomputation of which side of the Jie boundary a birth instant falls on. "
  + "Consumers must compare their own instant against atInstant/beforeInstant/afterInstant (which "
  + "are genuine absolute UTC instants, timezone-portable) and independently derive the pillar for "
  + "their target civil date; do not call getYearGZ/getMonthGZ with a non-CST civil date and expect "
  + "sxtwl to have corrected for the boundary crossing a local date line the CST date does not cross. "
  + "Day/hour pillars in day-boundary cases have no such caveat: Day.getDayGZ/getHourGZ are pure "
  + "calendar-date arithmetic and are fed each case's own local civil date directly, which is the "
  + "correct real-world Bazi convention (birth-location local civil time, not force-converted to CST). "
  + "Independent cross-check: sxtwl vs lunar-typescript agree to within 25s (avg ~14s) across 168 "
  + "sampled solar-term instants spanning 2015-2030 -- see the Task 5 report for the full method and "
  + "data; exact +/-1s boundary probes may therefore occasionally straddle the two libraries' slightly "
  + "different computed instants for the same nominal term, which is expected sub-minute ephemeris "
  + "variance between independent implementations, not a defect in either.";

function fixtureDocument(entries: OracleFixtureEntry[], casesHash: string): OracleFixtureDocument {
  const provenance = ORACLE_PROVENANCE[SXTWL_SOURCE_ID];
  return {
    schemaVersion: FIXTURE_SCHEMA_VERSION,
    sourceId: SXTWL_SOURCE_ID,
    revision: provenance.revision,
    packageVersion: provenance.packageVersion,
    generatedAt: provenance.generatedAt,
    casesHash,
    fixtureHash: digest(entries),
    extractor: {
      mode: "isolated-pinned-pypi-python",
      python: "3.11",
      dependencyPins: [...ORACLE_DEPENDENCY_PINS],
      entrypoints: [
        "sxtwl.getJieQiByYear", "sxtwl.JD2DD", "sxtwl.Day.fromSolar", "sxtwl.Day.getYearGZ",
        "sxtwl.Day.getMonthGZ", "sxtwl.Day.getDayGZ", "sxtwl.Day.getHourGZ", "sxtwl.Day.after",
      ],
      limitation: EXTRACTOR_LIMITATION,
    },
    entries,
  };
}

/** Validates a committed oracle fixture document's shape, hashes, and exact case coverage. */
export function validateFixtureDocument(value: unknown, cases: readonly TemporalCase[]): OracleFixtureDocument {
  if (!isRecord(value)) throw new Error("Bazi temporal oracle fixture must be an object");
  if (value.schemaVersion !== FIXTURE_SCHEMA_VERSION) {
    throw new Error(`Bazi temporal oracle fixture has unexpected schemaVersion: ${String(value.schemaVersion)}`);
  }
  if (value.sourceId !== SXTWL_SOURCE_ID) throw new Error(`Bazi temporal oracle fixture has unexpected sourceId: ${String(value.sourceId)}`);
  const provenance = ORACLE_PROVENANCE[SXTWL_SOURCE_ID];
  if (value.revision !== provenance.revision) throw new Error(`Bazi temporal oracle fixture revision changed: ${String(value.revision)}`);
  if (value.packageVersion !== provenance.packageVersion) throw new Error(`Bazi temporal oracle fixture packageVersion changed: ${String(value.packageVersion)}`);
  if (value.generatedAt !== provenance.generatedAt) throw new Error(`Bazi temporal oracle fixture generatedAt changed: ${String(value.generatedAt)}`);

  if (!Array.isArray(value.entries)) throw new Error("Bazi temporal oracle fixture requires an entries array");
  const byCaseId = new Map<string, unknown>();
  for (const rawEntry of value.entries) {
    if (!isRecord(rawEntry)) throw new Error("Every Bazi temporal oracle entry must be an object");
    const caseId = requireString(rawEntry, "caseId", "Bazi temporal oracle entry");
    if (byCaseId.has(caseId)) throw new Error(`Duplicate Bazi temporal oracle entry caseId: ${caseId}`);
    byCaseId.set(caseId, rawEntry);
  }

  const expectedIds = cases.map((testCase) => testCase.caseId);
  const actualIds = [...byCaseId.keys()];
  const missing = expectedIds.filter((id) => !byCaseId.has(id));
  const unexpected = actualIds.filter((id) => !expectedIds.includes(id));
  if (missing.length > 0) throw new Error(`Bazi temporal oracle fixture is missing entries for: ${missing.join(", ")}`);
  if (unexpected.length > 0) throw new Error(`Bazi temporal oracle fixture has entries with no matching case: ${unexpected.join(", ")}`);
  const expectedOrder = JSON.stringify(expectedIds);
  const actualOrder = JSON.stringify(actualIds);
  if (expectedOrder !== actualOrder) throw new Error("Bazi temporal oracle fixture entries must be sorted by caseId for stable ordering");

  const entries = cases.map((testCase) => normalizeOracleEntry(byCaseId.get(testCase.caseId), testCase));
  for (const entry of entries) {
    const rawEntry = byCaseId.get(entry.caseId) as Record<string, unknown>;
    if (rawEntry.factsHash !== entry.factsHash) {
      throw new Error(`Bazi temporal oracle entry ${entry.caseId} factsHash does not match its facts (facts were edited without regenerating the hash)`);
    }
  }
  const recomputedFixtureHash = digest(entries);
  if (value.fixtureHash !== recomputedFixtureHash) throw new Error("Bazi temporal oracle fixture fixtureHash does not match its entries");

  return value as unknown as OracleFixtureDocument;
}

const KNOWN_RESOLUTION_STATUSES = new Set([
  "resolved",
  "unresolved",
  "deferred-pending-task-3-calculator",
]);

export interface DisputeRow {
  caseId: string;
  field: string;
  resolutionStatus: string;
  [key: string]: unknown;
}

/** Structurally validates disputes.json. An empty array is valid: see module docstring. */
export function validateDisputes(value: unknown, cases: readonly TemporalCase[]): DisputeRow[] {
  if (!Array.isArray(value)) throw new Error("disputes.json must be a JSON array");
  const caseIds = new Set(cases.map((testCase) => testCase.caseId));
  for (const entry of value) {
    if (!isRecord(entry)) throw new Error("Every Bazi temporal dispute row must be an object");
    const caseId = requireString(entry, "caseId", "Bazi temporal dispute row");
    if (!caseIds.has(caseId)) throw new Error(`Bazi temporal dispute row references unknown caseId: ${caseId}`);
    requireString(entry, "field", "Bazi temporal dispute row");
    const status = requireString(entry, "resolutionStatus", "Bazi temporal dispute row");
    if (!KNOWN_RESOLUTION_STATUSES.has(status)) throw new Error(`Bazi temporal dispute row has unknown resolutionStatus: ${status}`);
  }
  return value as DisputeRow[];
}

/** Any row not "resolved" keeps its affected granularity unavailable per the plan's completion gate. */
export function assertDisputesResolved(disputes: readonly DisputeRow[]): void {
  const unresolved = disputes.filter((row) => row.resolutionStatus !== "resolved");
  if (unresolved.length > 0) {
    throw new Error(
      `${unresolved.length} unresolved Bazi temporal dispute row(s): ${unresolved.map((row) => `${row.caseId}/${row.field}`).join(", ")}`,
    );
  }
}

function registeredSxtwlSource(rootDir: string): { revision: string } {
  const document = parse(readFileSync(join(rootDir, "standards/sources/source-register.yaml"), "utf8")) as { sources?: unknown };
  if (!Array.isArray(document.sources)) throw new Error("Source register must contain a sources array");
  for (const value of document.sources) {
    if (!isRecord(value)) continue;
    if (value.sourceId === SXTWL_SOURCE_ID) {
      const revision = requireString(value, "revision", "source-register.yaml sxtwl entry");
      return { revision };
    }
  }
  throw new Error(`Missing registered source ${SXTWL_SOURCE_ID} in standards/sources/source-register.yaml`);
}

const ROOT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CONFORMANCE_DIR = join(ROOT_DIR, "conformance/bazi-temporal");
const CASES_FILE = join(CONFORMANCE_DIR, "cases.json");
const DISPUTES_FILE = join(CONFORMANCE_DIR, "disputes.json");
const FIXTURE_FILE = join(CONFORMANCE_DIR, "oracles/sxtwl-approved.json");

interface ApprovedBoundary {
  atInstant: string;
  beforeInstant: string;
  afterInstant: string;
  pillarAtBoundary: { stemId: string; branchId: string };
  pillarBeforeBoundary: { stemId: string; branchId: string };
}

/**
 * Reads the committed, immutable oracle fixture and returns one jie-boundary case's exact
 * instants -- e.g. `approvedBoundary("li-chun-2026-asia-ho-chi-minh")`. This is what Task 3's
 * differential tests should import instead of embedding a timestamp copied from prose or
 * model memory.
 */
export function approvedBoundary(caseId: string): ApprovedBoundary {
  const cases = validateCaseCorpus(JSON.parse(readFileSync(CASES_FILE, "utf8")));
  const fixture = validateFixtureDocument(JSON.parse(readFileSync(FIXTURE_FILE, "utf8")), cases);
  const entry = fixture.entries.find((candidate) => candidate.caseId === caseId);
  if (!entry) throw new Error(`No Bazi temporal oracle case named ${caseId}`);
  if (entry.kind !== "jie-boundary") throw new Error(`Bazi temporal oracle case ${caseId} is not a jie-boundary case`);
  return entry.facts as unknown as ApprovedBoundary;
}

/** Read-only `--check`: verifies cases, fixture, revision pin, and dispute classification. Never writes. */
export function checkOracleFixtures(rootDir: string): void {
  const cases = validateCaseCorpus(JSON.parse(readFileSync(join(rootDir, "conformance/bazi-temporal/cases.json"), "utf8")));
  const expected = buildExpectedCases();
  if (stableJson(cases) !== stableJson(expected)) {
    throw new Error("conformance/bazi-temporal/cases.json does not match buildExpectedCases(); run --write to regenerate.");
  }

  const fixture = validateFixtureDocument(
    JSON.parse(readFileSync(join(rootDir, "conformance/bazi-temporal/oracles/sxtwl-approved.json"), "utf8")),
    cases,
  );
  const expectedCasesHash = digest(cases);
  if (fixture.casesHash !== expectedCasesHash) throw new Error("Bazi temporal oracle fixture casesHash does not match conformance/bazi-temporal/cases.json");

  const registered = registeredSxtwlSource(rootDir);
  if (registered.revision !== ORACLE_PROVENANCE[SXTWL_SOURCE_ID].revision) {
    throw new Error(`standards/sources/source-register.yaml sxtwl revision ${registered.revision} does not match the pinned ${ORACLE_PROVENANCE[SXTWL_SOURCE_ID].revision}`);
  }

  const disputesPath = join(rootDir, "conformance/bazi-temporal/disputes.json");
  const disputes = validateDisputes(
    existsSync(disputesPath) ? JSON.parse(readFileSync(disputesPath, "utf8")) : [],
    cases,
  );
  assertDisputesResolved(disputes);
}

interface ExtractorOutput {
  sourceRevision: string;
  extractorEnvironment: { python: string; sxtwlPackageVersion: string };
  entries: Array<{ caseId: string; kind: string; facts: Record<string, unknown> }>;
}

function parseExtractorOutput(filename: string): ExtractorOutput {
  const value = JSON.parse(readFileSync(filename, "utf8")) as unknown;
  if (!isRecord(value) || !Array.isArray(value.entries)) throw new Error("Extractor output must contain an entries array");
  return value as unknown as ExtractorOutput;
}

function run(command: string, args: readonly string[], options: { cwd?: string; quiet?: boolean } = {}): string {
  const result = spawnSync(command, [...args], {
    cwd: options.cwd,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    stdio: options.quiet ? ["ignore", "pipe", "pipe"] : ["ignore", "pipe", "inherit"],
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || "no command output").trim();
    throw new Error(`${command} ${args.join(" ")} failed (${result.status}): ${detail}`);
  }
  return result.stdout ?? "";
}

/**
 * Runs the isolated Python extractor in a throwaway venv holding only the pinned `sxtwl`
 * dependency, then writes the committed cases.json/disputes.json/oracle fixture. Invoked only
 * by `--write`, run manually by a maintainer -- never by `--check`, and never by any test.
 */
export function writeOracleFixtures(rootDir: string): void {
  const provenance = ORACLE_PROVENANCE[SXTWL_SOURCE_ID];
  const registered = registeredSxtwlSource(rootDir);
  if (registered.revision !== provenance.revision) {
    throw new Error(`standards/sources/source-register.yaml sxtwl revision ${registered.revision} does not match the pinned ${provenance.revision}`);
  }

  const cases = buildExpectedCases();
  const workDir = mkdtempSync(join(tmpdir(), "inner-lens-bazi-temporal-oracle-"));
  try {
    const pythonCommand = process.env.BAZI_TEMPORAL_ORACLE_PYTHON ?? "python3.11";
    const venvDir = join(workDir, "venv");
    run(pythonCommand, ["-m", "venv", venvDir]);
    const python = join(venvDir, "bin", "python");
    run(python, ["-m", "pip", "install", "--disable-pip-version-check", "--quiet", ...ORACLE_DEPENDENCY_PINS]);
    const version = run(python, ["-c", "import sys; print(f'{sys.version_info.major}.{sys.version_info.minor}')"], { quiet: true }).trim();
    if (version !== "3.11") throw new Error(`Bazi temporal oracle extraction requires Python 3.11, received ${version}`);

    const casesFile = join(workDir, "cases.json");
    const rawFile = join(workDir, "raw.json");
    writeFileSync(casesFile, stableJson(cases), "utf8");
    run(python, [
      resolve(rootDir, "scripts/bazi-temporal-oracle-extractor.py"),
      "--cases", casesFile,
      "--output", rawFile,
      "--revision", provenance.revision,
      "--expected-package-version", provenance.packageVersion,
    ]);

    const raw = parseExtractorOutput(rawFile);
    if (raw.sourceRevision !== provenance.revision) throw new Error("Extractor echoed an unexpected sourceRevision");
    if (raw.entries.length !== cases.length) throw new Error(`Extractor returned ${raw.entries.length} entries for ${cases.length} cases`);

    const rawByCaseId = new Map(raw.entries.map((entry) => [entry.caseId, entry]));
    const entries = cases.map((testCase) => {
      const rawEntry = rawByCaseId.get(testCase.caseId);
      if (!rawEntry) throw new Error(`Extractor did not return an entry for ${testCase.caseId}`);
      return normalizeOracleEntry(rawEntry, testCase);
    });
    const casesHash = digest(cases);

    mkdirSync(dirname(FIXTURE_FILE), { recursive: true });
    writeFileSync(CASES_FILE, stableJson(cases), "utf8");
    writeFileSync(FIXTURE_FILE, stableJson(fixtureDocument(entries, casesHash)), "utf8");
    if (!existsSync(DISPUTES_FILE)) writeFileSync(DISPUTES_FILE, "[]\n", "utf8");
  } finally {
    if (dirname(workDir) !== tmpdir() || !workDir.startsWith(`${tmpdir()}/inner-lens-bazi-temporal-oracle-`)) {
      throw new Error(`Refusing to clean unexpected oracle temp directory: ${workDir}`);
    }
    rmSync(workDir, { recursive: true, force: true });
  }
}

function main(): void {
  const mode = process.argv[2];
  if (mode === "--check") {
    checkOracleFixtures(ROOT_DIR);
    console.log("Bazi temporal oracle fixtures OK.");
    return;
  }
  if (mode === "--write") {
    writeOracleFixtures(ROOT_DIR);
    console.log("Bazi temporal oracle fixtures written.");
    return;
  }
  throw new Error("Usage: sync-bazi-temporal-oracles.ts --check | --write");
}

const invokedDirectly = process.argv[1] !== undefined
  && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (invokedDirectly) {
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}

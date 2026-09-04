/**
 * Read-only structural checker for the independent Ziwei temporal oracle
 * (`conformance/ziwei-temporal/`). Wired as `npm run check:ziwei-temporal-oracle`.
 *
 * This is deliberately scoped to what is checkable *before* Tasks 3/4 (the production
 * `calculateZiweiTemporalProfile` calculator) exist: manifest shape/independence assertions,
 * fixture integrity (the committed `entriesSha256` matches a fresh digest of the committed
 * `entries`), and a "no narrative content" guard (no string value in the fixture contains a
 * space -- every canonical-style ID, ISO instant, and enum value this oracle emits is
 * space-free, so a stray space is a strong signal of accidentally-committed prose). It does
 * NOT run the Python extractor (that is a maintainer-only `--write`-style regeneration step,
 * mirroring `scripts/sync-bazi-temporal-oracles.ts`) and does NOT yet compare against the
 * production engine -- see `conformance/ziwei-temporal/README.md` "What Step 5 (deferred) will
 * still need" for why, and what a later dispatch must still wire up once Tasks 3/4 land.
 */

import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createHash } from "node:crypto";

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

function digestEntries(entries: unknown): string {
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

const invokedDirectly = process.argv[1] !== undefined
  && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (invokedDirectly) {
  try {
    checkOracleFixtures();
    console.log("Ziwei temporal oracle fixtures OK (manifest shape, fixture integrity, no narrative content).");
    console.log("Note: this does NOT yet compare against calculateZiweiTemporalProfile -- Tasks 3/4 do not exist. See conformance/ziwei-temporal/README.md.");
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}

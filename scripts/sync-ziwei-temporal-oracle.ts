/**
 * Maintainer-only sync for `conformance/ziwei-temporal/approved-cases.json`.
 *
 *   tsx scripts/sync-ziwei-temporal-oracle.ts --python <python> [--write | --check]
 *
 * Runs `scripts/oracles/extract-ziwei-temporal.py` (needs sxtwl==2.0.7), wraps its `entries`
 * in the approved-cases envelope and either writes the file or compares it with the committed one.
 */

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { digestEntries, EXPECTED_COMMAND } from "./check-ziwei-temporal-oracle.js";

const ROOT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CASES_FILE = resolve(ROOT_DIR, "conformance/ziwei-temporal/approved-cases.json");
const EXTRACTOR_FILE = "scripts/oracles/extract-ziwei-temporal.py";

export interface ExtractorOutput {
  entries: unknown[];
  calendarSubstrate: { package: string; version: string | null };
}

export interface ApprovedCases {
  entries: unknown[];
  entriesSha256: string;
  extractor: { calendarSubstrate: { package: string; version: string }; command: string };
  schemaVersion: "ziwei-temporal-oracle.approved-cases.v1";
}

export function buildApprovedCases(extractorOutput: ExtractorOutput): ApprovedCases {
  const { entries, calendarSubstrate } = extractorOutput;
  if (calendarSubstrate.version === null || calendarSubstrate.version === "") {
    throw new Error("Cannot build approved cases: sxtwl version is unknown (is sxtwl installed in the given Python?)");
  }
  return {
    entries,
    entriesSha256: digestEntries(entries),
    extractor: {
      calendarSubstrate: { package: calendarSubstrate.package, version: calendarSubstrate.version },
      command: EXPECTED_COMMAND,
    },
    schemaVersion: "ziwei-temporal-oracle.approved-cases.v1",
  };
}

function sortKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeysDeep);
  if (value !== null && typeof value === "object") {
    const sorted = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return Object.fromEntries(sorted.map(([key, entry]) => [key, sortKeysDeep(entry)]));
  }
  return value;
}

/** Sorted keys, 2-space indent, trailing newline: matches the committed file's formatting. */
export function serializeApprovedCases(document: ApprovedCases): string {
  return `${JSON.stringify(sortKeysDeep(document), null, 2)}\n`;
}

function parseArgs(argv: string[]): { python: string; mode: "write" | "check" } {
  let python: string | undefined;
  let write = false;
  let check = false;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--python") python = argv[++i];
    else if (arg === "--write") write = true;
    else if (arg === "--check") check = true;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  if (!python) throw new Error("Usage: sync-ziwei-temporal-oracle.ts --python <python> [--write | --check]");
  if (write && check) throw new Error("--write and --check are mutually exclusive");
  return { python, mode: write ? "write" : "check" };
}

function main(): void {
  const { python, mode } = parseArgs(process.argv.slice(2));
  const stdout = execFileSync(python, [EXTRACTOR_FILE], { cwd: ROOT_DIR, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const output = JSON.parse(stdout) as ExtractorOutput;
  const next = serializeApprovedCases(buildApprovedCases(output));
  if (mode === "write") {
    writeFileSync(CASES_FILE, next, "utf8");
    console.log(`Wrote ${CASES_FILE}`);
    return;
  }
  if (readFileSync(CASES_FILE, "utf8") !== next) {
    throw new Error("approved-cases.json is out of date with the extractor output; run with --write.");
  }
  console.log("approved-cases.json matches the extractor output.");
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

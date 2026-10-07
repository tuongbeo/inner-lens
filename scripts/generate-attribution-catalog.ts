import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { assertAttributionCatalog, loadAttributionCatalog } from "../src/standards/attribution-catalog.js";
import { loadMethodActivationRegistry } from "../src/standards/method-activation.js";

type JsonObject = Record<string, unknown>;

const GENERATED_MODULE = join("src", "standards", "generated", "attribution-catalog.ts");
const UNSAFE_OBJECT_LITERAL_KEYS = new Set(["__proto__"]);

function recursivelySortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(recursivelySortKeys);
  if (typeof value !== "object" || value === null) return value;

  const entries = Object.entries(value as JsonObject);
  for (const [key] of entries) {
    if (UNSAFE_OBJECT_LITERAL_KEYS.has(key)) {
      throw new Error(`Unsafe object key "${key}" in attribution catalog`);
    }
  }
  return Object.fromEntries(
    entries
      .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
      .map(([key, child]) => [key, recursivelySortKeys(child)]),
  );
}

/** Builds the generated TS module text; throws if the catalog fails `assertAttributionCatalog`. */
export function generateAttributionCatalogModule(rootDir: string): string {
  const records = [...loadAttributionCatalog(rootDir)].sort((left, right) => (
    left.id < right.id ? -1 : left.id > right.id ? 1 : 0
  ));
  assertAttributionCatalog(records, rootDir);

  const sourceRecords = loadMethodActivationRegistry(rootDir).sourceRecords;
  const sources: Record<string, { title: string; citeAs: string[]; lineageGroup: string }> = {};
  for (const sourceId of new Set(records.flatMap((record) => record.sources.map((ref) => ref.sourceId)))) {
    const source = sourceRecords.get(sourceId);
    const citeAs = source?.citeAs ?? [];
    if (!source || source.role !== "classical-text" || citeAs.length === 0 || source.lineageGroup === undefined) {
      throw new Error(`Attribution source ${sourceId} must be a classical-text source with citeAs and lineageGroup`);
    }
    sources[sourceId] = { title: citeAs[0]!, citeAs: [...citeAs], lineageGroup: source.lineageGroup };
  }

  const data = { version: 1, records, sources };
  const stableJson = JSON.stringify(recursivelySortKeys(data), null, 2);
  return [
    'import type { AttributionRecord } from "../types.js";',
    "",
    "export interface AttributionCatalogSourceInfo {",
    "  title: string;",
    "  citeAs: string[];",
    "  lineageGroup: string;",
    "}",
    "",
    `export const attributionCatalogData = ${stableJson} as unknown as {`,
    "  version: 1;",
    "  records: readonly AttributionRecord[];",
    "  sources: Record<string, AttributionCatalogSourceInfo>;",
    "};",
    "",
    "export type AttributionCatalogData = typeof attributionCatalogData;",
    "",
  ].join("\n");
}

function runCli(args: string[]): void {
  if (args.length !== 1 || (args[0] !== "--write" && args[0] !== "--check")) {
    throw new Error("Usage: tsx scripts/generate-attribution-catalog.ts --write|--check");
  }

  const rootDir = process.cwd();
  const outputFile = join(rootDir, GENERATED_MODULE);
  const rendered = generateAttributionCatalogModule(rootDir);
  if (args[0] === "--write") {
    mkdirSync(dirname(outputFile), { recursive: true });
    writeFileSync(outputFile, rendered, "utf8");
    return;
  }

  const current = existsSync(outputFile) ? readFileSync(outputFile, "utf8") : undefined;
  if (current !== rendered) {
    throw new Error("Attribution catalog module is stale; run npm run generate:attributions");
  }
}

const isMainModule =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isMainModule) {
  try {
    runCli(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

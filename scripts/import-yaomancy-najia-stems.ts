import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { OmdsLiuyaoStaticData } from "./import-yigram-tables.js";
import {
  importYigramTables,
  validateImportedStaticData,
} from "./import-yigram-tables.js";
import { parseCanonicalId, type CanonicalId } from "../src/standards/canonical-id.js";
import type { SourceRef } from "../src/standards/types.js";

const SOURCE_ID = "yaomancy-liuyao-engine" as const;
const REVISION = "53291663a4c733c4cbdfa174a8d3075475c07fd3" as const;
const SOURCE_HASH = "cc14eb94b3d1c5191f214b814e65801ace945bcbe41f54a7aef43fb5602ffb8e" as const;
const SOURCE_FILE = join("standards", "vendor", "liuyao", "yaomancy", "hexagram.py");
const YIGRAM_FILE = join("standards", "vendor", "liuyao", "yigram-tables.json");
const OUTPUT_FILE = join("src", "calculators", "liuyao", "generated", "najia-stems.ts");

const TRIGRAM_SLUG_BY_HAN = {
  乾: "qian",
  坎: "kan",
  艮: "gen",
  震: "zhen",
  巽: "xun",
  离: "li",
  坤: "kun",
  兑: "dui",
} as const;

const STEM_SLUG_BY_HAN = {
  甲: "jia",
  乙: "yi",
  丙: "bing",
  丁: "ding",
  戊: "wu",
  己: "ji",
  庚: "geng",
  辛: "xin",
  壬: "ren",
  癸: "gui",
} as const;

const BRANCH_SLUG_BY_HAN = {
  子: "zi",
  丑: "chou",
  寅: "yin",
  卯: "mao",
  辰: "chen",
  巳: "si",
  午: "wu",
  未: "wei",
  申: "shen",
  酉: "you",
  戌: "xu",
  亥: "hai",
} as const;

interface ParsedNajiaRow {
  trigramId: CanonicalId;
  stemIds: [CanonicalId, CanonicalId, CanonicalId, CanonicalId, CanonicalId, CanonicalId];
  branchIds: [CanonicalId, CanonicalId, CanonicalId, CanonicalId, CanonicalId, CanonicalId];
}

export interface YaomancyNajiaStemData {
  sourceId: typeof SOURCE_ID;
  revision: typeof REVISION;
  sourceHash: typeof SOURCE_HASH;
  provenance: SourceRef[];
  stemIdsByTrigram: Record<string, CanonicalId[]>;
}

function canonical(value: string): CanonicalId {
  return parseCanonicalId(value);
}

function sourceHash(source: string): string {
  return createHash("sha256").update(source).digest("hex");
}

function canonicalStem(character: string): CanonicalId {
  const slug = Object.hasOwn(STEM_SLUG_BY_HAN, character)
    ? STEM_SLUG_BY_HAN[character as keyof typeof STEM_SLUG_BY_HAN]
    : undefined;
  if (!slug) throw new Error(`Unknown Yaomancy Najia stem: ${character}`);
  return canonical(`common.stem.${slug}`);
}

function canonicalBranch(character: string): CanonicalId {
  const slug = Object.hasOwn(BRANCH_SLUG_BY_HAN, character)
    ? BRANCH_SLUG_BY_HAN[character as keyof typeof BRANCH_SLUG_BY_HAN]
    : undefined;
  if (!slug) throw new Error(`Unknown Yaomancy Najia branch: ${character}`);
  return canonical(`common.branch.${slug}`);
}

function parseNajiaRows(source: string): ParsedNajiaRow[] {
  const opening = "NAJIA = {\n";
  const start = source.indexOf(opening);
  const end = source.indexOf("\n}\n", start + opening.length);
  if (start < 0 || end < 0) throw new Error("Pinned Yaomancy source is missing the NAJIA table");

  const tableBody = source.slice(start + opening.length, end);
  const sourceRows = tableBody.split("\n").filter((line) => line.length > 0);
  const rowPattern = /^ {4}"([^"]+)": \("([^"]+)", "([^"]+)", "([^"]+)", "([^"]+)"\),$/u;
  const rows = sourceRows.map((line) => {
    const match = line.match(rowPattern);
    if (!match) throw new Error(`Invalid Yaomancy NAJIA row: ${line}`);
    const [, trigramHan, innerStemHan, innerBranchesHan, outerStemHan, outerBranchesHan] = match;
    const slug = Object.hasOwn(TRIGRAM_SLUG_BY_HAN, trigramHan!)
      ? TRIGRAM_SLUG_BY_HAN[trigramHan! as keyof typeof TRIGRAM_SLUG_BY_HAN]
      : undefined;
    if (!slug) throw new Error(`Unknown Yaomancy Najia trigram: ${trigramHan}`);
    const innerBranches = [...innerBranchesHan!];
    const outerBranches = [...outerBranchesHan!];
    if (innerBranches.length !== 3 || outerBranches.length !== 3) {
      throw new Error(`Yaomancy Najia trigram ${trigramHan} must publish three inner and outer branches`);
    }
    const innerStemId = canonicalStem(innerStemHan!);
    const outerStemId = canonicalStem(outerStemHan!);
    const row: ParsedNajiaRow = {
      trigramId: canonical(`liuyao.trigram.${slug}`),
      stemIds: [innerStemId, innerStemId, innerStemId, outerStemId, outerStemId, outerStemId],
      branchIds: [...innerBranches, ...outerBranches].map(canonicalBranch) as ParsedNajiaRow["branchIds"],
    };
    return row;
  });

  if (rows.length !== 8 || new Set(rows.map((row) => row.trigramId)).size !== 8) {
    throw new Error(`Expected eight unique Yaomancy Najia trigram rows, received ${rows.length}`);
  }
  return rows.sort((left, right) => left.trigramId.localeCompare(right.trigramId));
}

/** Import only the stem facts Yaomancy actually publishes and cross-check all 48 branches. */
export function importYaomancyNajiaStems(
  source: string,
  yigram: OmdsLiuyaoStaticData,
): YaomancyNajiaStemData {
  const validatedYigram = validateImportedStaticData(yigram);

  const actualHash = sourceHash(source);
  if (actualHash !== SOURCE_HASH) {
    throw new Error(`Pinned Yaomancy source hash mismatch for liuyao/hexagram.py: ${actualHash}`);
  }

  const rows = parseNajiaRows(source);
  const stemIdsByTrigram: Record<string, CanonicalId[]> = {};
  for (const row of rows) {
    const yigramAssignments = validatedYigram.najiaByTrigram[row.trigramId];
    if (!yigramAssignments || yigramAssignments.length !== 6) {
      throw new Error(`Missing YiGram Najia comparison row for ${row.trigramId}`);
    }
    for (let offset = 0; offset < 6; offset += 1) {
      if (yigramAssignments[offset]?.branchId !== row.branchIds[offset]) {
        throw new Error(
          `Yaomancy and YiGram Najia branch disagreement for ${row.trigramId} line ${offset + 1}`,
        );
      }
    }
    stemIdsByTrigram[row.trigramId] = [...row.stemIds];
  }

  return {
    sourceId: SOURCE_ID,
    revision: REVISION,
    sourceHash: SOURCE_HASH,
    provenance: [{
      sourceId: SOURCE_ID,
      revision: REVISION,
      locator: "liuyao/hexagram.py:NAJIA",
      note: "Pinned Jingfang Najia inner/outer heavenly-stem table; all 48 paired branches are cross-checked against the separately pinned YiGram tables.",
    }],
    stemIdsByTrigram,
  };
}

function recursivelySortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(recursivelySortKeys);
  if (typeof value !== "object" || value === null) return value;
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, child]) => [key, recursivelySortKeys(child)]),
  );
}

function renderYaomancyNajiaStemModule(data: YaomancyNajiaStemData): string {
  const stableJson = JSON.stringify(recursivelySortKeys(data), null, 2);
  return [
    'import type { CanonicalId } from "../../../standards/canonical-id.js";',
    'import type { SourceRef } from "../../../standards/types.js";',
    "",
    "export interface LiuyaoNajiaStemTables {",
    `  readonly sourceId: "${SOURCE_ID}";`,
    `  readonly revision: "${REVISION}";`,
    `  readonly sourceHash: "${SOURCE_HASH}";`,
    "  readonly provenance: readonly Readonly<SourceRef>[];",
    "  readonly stemIdsByTrigram: Readonly<Record<string, readonly CanonicalId[]>>;",
    "}",
    "",
    "function deepFreeze<T>(value: T, seen: WeakSet<object> = new WeakSet()): T {",
    '  if (typeof value !== "object" || value === null) return value;',
    "  const object = value as object;",
    "  if (seen.has(object)) return value;",
    "  seen.add(object);",
    "  for (const child of Object.values(object)) deepFreeze(child, seen);",
    "  return Object.freeze(value);",
    "}",
    "",
    `const generatedNajiaStemTables = ${stableJson} as unknown as LiuyaoNajiaStemTables;`,
    "",
    "export const liuyaoNajiaStemTables = deepFreeze(generatedNajiaStemTables);",
    "",
  ].join("\n");
}

function runCli(args: string[]): void {
  if (args.length !== 1 || (args[0] !== "--write" && args[0] !== "--check")) {
    throw new Error("Usage: tsx scripts/import-yaomancy-najia-stems.ts --write|--check");
  }
  const rootDir = process.cwd();
  const source = readFileSync(join(rootDir, SOURCE_FILE), "utf8");
  const yigram = importYigramTables(
    JSON.parse(readFileSync(join(rootDir, YIGRAM_FILE), "utf8")) as unknown,
  );
  const rendered = renderYaomancyNajiaStemModule(importYaomancyNajiaStems(source, yigram));
  const output = join(rootDir, OUTPUT_FILE);
  if (args[0] === "--write") {
    mkdirSync(dirname(output), { recursive: true });
    writeFileSync(output, rendered, "utf8");
  } else if (!existsSync(output) || readFileSync(output, "utf8") !== rendered) {
    throw new Error(`Yaomancy generated artifact is stale: ${OUTPUT_FILE}; run importer with --write`);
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

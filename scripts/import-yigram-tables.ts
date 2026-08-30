import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { stringify } from "yaml";
import type { HexagramFact } from "../src/calculators/liuyao/types.js";
import { parseCanonicalId, type CanonicalId } from "../src/standards/canonical-id.js";
import type { DefinitionRecord, SourceRef } from "../src/standards/types.js";

type JsonObject = Record<string, unknown>;
type LineNumber = 1 | 2 | 3 | 4 | 5 | 6;

export interface YigramNajiaAssignment {
  /** YiGram publishes branches and elements at this revision, but not heavenly stems. */
  stemId: CanonicalId | null;
  branchId: CanonicalId;
  elementId: CanonicalId;
}

export interface OmdsLiuyaoStaticData {
  sourceId: "yigram-najia-rules";
  revision: "0bb53f14c1cd379afeeccaa5a3dbb8531686ffe9";
  auditStatus: "upstream-unaudited-draft";
  hexagrams: HexagramFact[];
  definitions: DefinitionRecord[];
  najiaByTrigram: Record<string, YigramNajiaAssignment[]>;
}

export interface RenderedYigramArtifacts {
  hexagramsYaml: string;
  trigramsYaml: string;
  relationsYaml: string;
  rolesStatesYaml: string;
  runtimeModule: string;
}

const SOURCE_ID = "yigram-najia-rules" as const;
const REVISION = "0bb53f14c1cd379afeeccaa5a3dbb8531686ffe9" as const;
const AUDIT_STATUS = "upstream-unaudited-draft" as const;
const VENDOR_FILE = join("standards", "vendor", "liuyao", "yigram-tables.json");
const BRANCHES = ["zi", "chou", "yin", "mao", "chen", "si", "wu", "wei", "shen", "you", "xu", "hai"] as const;
const OUTPUT_FILES = {
  hexagramsYaml: join("standards", "registry", "liuyao", "hexagrams.yaml"),
  trigramsYaml: join("standards", "registry", "liuyao", "trigrams.yaml"),
  relationsYaml: join("standards", "registry", "liuyao", "relations.yaml"),
  rolesStatesYaml: join("standards", "registry", "liuyao", "roles-states.yaml"),
  runtimeModule: join("src", "calculators", "liuyao", "generated", "static-tables.ts"),
} as const;

const TRIGRAMS = {
  qian: { binary: "111", chinese: "乾", english: "Heaven" },
  dui: { binary: "110", chinese: "兌", english: "Lake" },
  li: { binary: "101", chinese: "離", english: "Fire" },
  zhen: { binary: "100", chinese: "震", english: "Thunder" },
  xun: { binary: "011", chinese: "巽", english: "Wind" },
  kan: { binary: "010", chinese: "坎", english: "Abyss" },
  gen: { binary: "001", chinese: "艮", english: "Mountain" },
  kun: { binary: "000", chinese: "坤", english: "Earth" },
} as const;

type TrigramSlug = keyof typeof TRIGRAMS;

const TRIGRAM_BY_BINARY = Object.fromEntries(
  Object.entries(TRIGRAMS).map(([slug, trigram]) => [trigram.binary, slug]),
) as Record<string, TrigramSlug>;

/**
 * The checked-in tables.json omits King Wen identities. This matrix is the
 * table published by the same pinned revision in rules/palace-and-generation.md.
 * Rows are upper trigrams and columns are lower trigrams, both in TRIGRAM_ORDER.
 */
const TRIGRAM_ORDER = ["111", "110", "101", "100", "011", "010", "001", "000"] as const;
const KING_WEN_MATRIX = [
  [1, 10, 13, 25, 44, 6, 33, 12],
  [43, 58, 49, 17, 28, 47, 31, 45],
  [14, 38, 30, 21, 50, 64, 56, 35],
  [34, 54, 55, 51, 32, 40, 62, 16],
  [9, 61, 37, 42, 57, 59, 53, 20],
  [5, 60, 63, 3, 48, 29, 39, 8],
  [26, 41, 22, 27, 18, 4, 52, 23],
  [11, 19, 36, 24, 46, 7, 15, 2],
] as const;

const HEXAGRAM_NAMES = [
  ["乾", "Heaven"], ["坤", "Earth"], ["屯", "Sprouting"], ["蒙", "Youthful Folly"],
  ["需", "Waiting"], ["訟", "Conflict"], ["師", "Army"], ["比", "Holding Together"],
  ["小畜", "Small Accumulation"], ["履", "Treading"], ["泰", "Peace"], ["否", "Standstill"],
  ["同人", "Fellowship"], ["大有", "Great Possession"], ["謙", "Modesty"], ["豫", "Enthusiasm"],
  ["隨", "Following"], ["蠱", "Corruption"], ["臨", "Approach"], ["觀", "Contemplation"],
  ["噬嗑", "Biting Through"], ["賁", "Grace"], ["剝", "Stripping Away"], ["復", "Return"],
  ["無妄", "No Embroiling"], ["大畜", "Great Restraint"], ["頤", "Nourishment"], ["大過", "Great Exceeding"],
  ["坎", "Abyss"], ["離", "Fire"], ["咸", "Mutual Influence"], ["恆", "Duration"],
  ["遯", "Retreat"], ["大壯", "Great Power"], ["晉", "Progress"], ["明夷", "Darkening Light"],
  ["家人", "Family"], ["睽", "Opposition"], ["蹇", "Obstruction"], ["解", "Deliverance"],
  ["損", "Decrease"], ["益", "Increase"], ["夬", "Breakthrough"], ["姤", "Encounter"],
  ["萃", "Gathering"], ["升", "Pushing Upward"], ["困", "Oppression"], ["井", "Well"],
  ["革", "Revolution"], ["鼎", "Cauldron"], ["震", "Thunder"], ["艮", "Mountain"],
  ["漸", "Gradual Progress"], ["歸妹", "Marrying Maiden"], ["豐", "Abundance"], ["旅", "Wanderer"],
  ["巽", "Wind"], ["兌", "Lake"], ["渙", "Dispersion"], ["節", "Limitation"],
  ["中孚", "Inner Truth"], ["小過", "Small Exceeding"], ["既濟", "After Completion"], ["未濟", "Before Completion"],
] as const;

const GENERATION_LABELS: Record<string, string> = {
  native: "Native",
  first_generation: "First generation",
  second_generation: "Second generation",
  third_generation: "Third generation",
  fourth_generation: "Fourth generation",
  fifth_generation: "Fifth generation",
  wandering_soul: "Wandering soul",
  returning_soul: "Returning soul",
};

const RELATION_SLUGS: Record<string, string> = {
  parents: "parents",
  siblings: "siblings",
  offspring: "offspring",
  wealth: "wealth",
  officer_ghost: "official-ghost",
  "official-ghost": "official-ghost",
  neutral: "neutral",
  self: "self",
  neutral_self: "neutral-self",
};

const RELATION_LABELS: Record<string, readonly [string, string]> = {
  parents: ["父母", "Parents"],
  siblings: ["兄弟", "Siblings"],
  offspring: ["子孫", "Offspring"],
  wealth: ["妻財", "Wealth"],
  "official-ghost": ["官鬼", "Official ghost"],
  neutral: ["中性", "Neutral"],
  self: ["自身", "Self"],
  "neutral-self": ["中性自身", "Neutral self"],
};

function asObject(value: unknown, path: string): JsonObject {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`Expected object at ${path}`);
  }
  return value as JsonObject;
}

function asNonEmptyString(value: unknown, path: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(`Expected non-empty string at ${path}`);
  }
  return value;
}

function asLineNumber(value: unknown, path: string): LineNumber {
  if (!Number.isInteger(value) || (value as number) < 1 || (value as number) > 6) {
    throw new Error(`Expected line number 1-6 at ${path}`);
  }
  return value as LineNumber;
}

function canonical(value: string): CanonicalId {
  return parseCanonicalId(value);
}

function sourceRef(locator: string, note: string): SourceRef {
  return { sourceId: SOURCE_ID, locator, revision: REVISION, note };
}

function definition(
  id: string,
  kind: string,
  labels: Record<string, string>,
  locator: string,
): DefinitionRecord {
  return {
    id: canonical(id),
    system: "liuyao",
    kind,
    labels,
    aliases: Object.fromEntries(Object.keys(labels).sort().map((locale) => [locale, []])),
    status: "proposed",
    sources: [sourceRef(locator, "Pinned YiGram upstream status is unaudited_draft; identity is not audit-upgraded.")],
  };
}

function kingWenByBinary(): Map<string, number> {
  const result = new Map<string, number>();
  for (let upperIndex = 0; upperIndex < TRIGRAM_ORDER.length; upperIndex += 1) {
    for (let lowerIndex = 0; lowerIndex < TRIGRAM_ORDER.length; lowerIndex += 1) {
      const binary = `${TRIGRAM_ORDER[lowerIndex]}${TRIGRAM_ORDER[upperIndex]}`;
      result.set(binary, KING_WEN_MATRIX[upperIndex]![lowerIndex]!);
    }
  }
  const numbers = [...result.values()];
  if (result.size !== 64 || new Set(numbers).size !== 64) {
    throw new Error("Duplicate King Wen number in pinned supplemental mapping");
  }
  return result;
}

function validateExactKeys(object: JsonObject, expected: readonly string[], path: string): void {
  const actual = Object.keys(object).sort();
  const wanted = [...expected].sort();
  if (actual.length !== wanted.length || actual.some((key, index) => key !== wanted[index])) {
    throw new Error(`Expected ${path} keys ${wanted.join(", ")}`);
  }
}

export function importYigramTables(input: unknown): OmdsLiuyaoStaticData {
  const root = asObject(input, "$");
  const version = asNonEmptyString(root.version, "$.version");
  if (version !== "0.1.0") throw new Error(`Unsupported YiGram version: ${version}`);
  const auditStatus = asNonEmptyString(root.audit_status, "$.audit_status");
  if (auditStatus !== "unaudited_draft") {
    throw new Error(`Unsupported YiGram audit_status: ${auditStatus}`);
  }

  const branchElements = asObject(root.branch_element, "$.branch_element");
  const palaceElements = asObject(root.palace_element, "$.palace_element");
  const najiaBranches = asObject(root.najia_branch, "$.najia_branch");
  const palaceByHexagram = asObject(root.palace_by_hexagram, "$.palace_by_hexagram");
  const shiYing = asObject(root.shi_ying_by_generation, "$.shi_ying_by_generation");
  const generationNames = asObject(root.generation_names, "$.generation_names");
  const relativeRules = asObject(root.six_relative_rule, "$.six_relative_rule");

  validateExactKeys(palaceElements, Object.keys(TRIGRAMS), "$.palace_element");
  validateExactKeys(najiaBranches, Object.keys(TRIGRAMS), "$.najia_branch");
  validateExactKeys(branchElements, BRANCHES, "$.branch_element");
  validateExactKeys(shiYing, ["0", "1", "2", "3", "4", "5", "6", "7"], "$.shi_ying_by_generation");
  validateExactKeys(generationNames, ["0", "1", "2", "3", "4", "5", "6", "7"], "$.generation_names");

  const validElements = new Set(["wood", "fire", "earth", "metal", "water"]);
  const branchElementIds = new Map<string, CanonicalId>();
  for (const [branch, elementValue] of Object.entries(branchElements)) {
    const element = asNonEmptyString(elementValue, `$.branch_element.${branch}`);
    if (!validElements.has(element)) throw new Error(`Unknown element ${element} for branch ${branch}`);
    branchElementIds.set(branch, canonical(`common.element.${element}`));
  }
  if (branchElementIds.size !== 12) throw new Error("Expected exactly 12 branch-element records");

  const generationByIndex = new Map<number, { id: CanonicalId; world: LineNumber; response: LineNumber }>();
  const generationIds = new Set<CanonicalId>();
  for (let index = 0; index < 8; index += 1) {
    const pair = shiYing[String(index)];
    if (!Array.isArray(pair) || pair.length !== 2) {
      throw new Error(`Expected world/response pair at $.shi_ying_by_generation.${index}`);
    }
    const world = asLineNumber(pair[0], `$.shi_ying_by_generation.${index}[0]`);
    const response = asLineNumber(pair[1], `$.shi_ying_by_generation.${index}[1]`);
    if (Math.abs(world - response) !== 3) {
      throw new Error(`Invalid world/response distance at generation ${index}`);
    }
    const name = asNonEmptyString(generationNames[String(index)], `$.generation_names.${index}`);
    if (!(name in GENERATION_LABELS)) throw new Error(`Unknown generation name: ${name}`);
    const generationId = canonical(`liuyao.generation.${name.replaceAll("_", "-")}`);
    if (generationIds.has(generationId)) throw new Error(`Duplicate generation name: ${name}`);
    generationIds.add(generationId);
    generationByIndex.set(index, {
      id: generationId,
      world,
      response,
    });
  }

  const kingWenLookup = kingWenByBinary();
  const explicitKingWenNumbers = new Map<string, number>();
  const entries = Object.entries(palaceByHexagram);
  for (const [binary] of entries) {
    if (!/^[01]{6}$/.test(binary)) throw new Error(`Invalid six-line binary key: ${binary}`);
  }
  if (entries.length !== 64) throw new Error(`Expected 64 hexagram records, received ${entries.length}`);

  const hexagrams: HexagramFact[] = entries.map(([binary, rawRecord]) => {
    const record = asObject(rawRecord, `$.palace_by_hexagram.${binary}`);
    const palace = asNonEmptyString(record.palace, `$.palace_by_hexagram.${binary}.palace`);
    if (!(palace in TRIGRAMS)) throw new Error(`Unknown palace ${palace} for ${binary}`);
    const generationIndex = record.generation_index;
    if (!Number.isInteger(generationIndex) || (generationIndex as number) < 0 || (generationIndex as number) > 7) {
      throw new Error(`Invalid generation_index for ${binary}`);
    }
    const generation = generationByIndex.get(generationIndex as number)!;
    const palaceElement = asNonEmptyString(palaceElements[palace], `$.palace_element.${palace}`);
    if (!validElements.has(palaceElement)) throw new Error(`Unknown palace element ${palaceElement}`);

    const supplementalKingWen = kingWenLookup.get(binary);
    if (supplementalKingWen === undefined) throw new Error(`Missing King Wen identity for ${binary}`);
    const explicitKingWen = record.king_wen_number;
    if (explicitKingWen !== undefined && (
      typeof explicitKingWen !== "number" ||
      !Number.isInteger(explicitKingWen) ||
      explicitKingWen < 1 ||
      explicitKingWen > 64
    )) {
      throw new Error(`Invalid King Wen number for ${binary}`);
    }
    if (explicitKingWen !== undefined) explicitKingWenNumbers.set(binary, explicitKingWen as number);
    const kingWenNumber = (explicitKingWen as number | undefined) ?? supplementalKingWen;
    const lower = TRIGRAM_BY_BINARY[binary.slice(0, 3)];
    const upper = TRIGRAM_BY_BINARY[binary.slice(3, 6)];
    if (!lower || !upper) throw new Error(`Unknown trigram binary in ${binary}`);

    return {
      id: canonical(`liuyao.hexagram.${String(kingWenNumber).padStart(2, "0")}`),
      kingWenNumber,
      binary,
      lowerTrigramId: canonical(`liuyao.trigram.${lower}`),
      upperTrigramId: canonical(`liuyao.trigram.${upper}`),
      palaceId: canonical(`liuyao.palace.${palace}`),
      palaceElementId: canonical(`common.element.${palaceElement}`),
      generationId: generation.id,
      worldLine: generation.world,
      responseLine: generation.response,
    };
  });

  const kingWenNumbers = hexagrams.map((item) => item.kingWenNumber);
  if (new Set(kingWenNumbers).size !== 64) throw new Error("Duplicate King Wen number in imported hexagrams");
  for (const [binary, explicitKingWen] of explicitKingWenNumbers) {
    if (kingWenLookup.get(binary) !== explicitKingWen) {
      throw new Error(`King Wen number disagrees with pinned revision for ${binary}`);
    }
  }
  hexagrams.sort((left, right) => left.kingWenNumber - right.kingWenNumber);

  const najiaByTrigram: Record<string, YigramNajiaAssignment[]> = {};
  for (const slug of Object.keys(TRIGRAMS).sort() as TrigramSlug[]) {
    const lines = asObject(najiaBranches[slug], `$.najia_branch.${slug}`);
    validateExactKeys(lines, ["1", "2", "3", "4", "5", "6"], `$.najia_branch.${slug}`);
    najiaByTrigram[`liuyao.trigram.${slug}`] = Array.from({ length: 6 }, (_, offset) => {
      const line = offset + 1;
      const branch = asNonEmptyString(lines[String(line)], `$.najia_branch.${slug}.${line}`);
      const elementId = branchElementIds.get(branch);
      if (!elementId) throw new Error(`Unknown branch ${branch} at $.najia_branch.${slug}.${line}`);
      return { stemId: null, branchId: canonical(`common.branch.${branch}`), elementId };
    });
  }

  const relationSlugs = new Set<string>();
  for (const [rule, value] of Object.entries(relativeRules)) {
    const rawSlug = asNonEmptyString(value, `$.six_relative_rule.${rule}`);
    const slug = RELATION_SLUGS[rawSlug];
    if (!slug) throw new Error(`Unknown six-relative marker: ${rawSlug}`);
    relationSlugs.add(slug);
  }
  const requiredRelations = ["parents", "siblings", "offspring", "wealth", "official-ghost"];
  for (const slug of requiredRelations) {
    if (!relationSlugs.has(slug)) throw new Error(`Missing six-relative category: ${slug}`);
  }

  const definitions: DefinitionRecord[] = [];
  for (const hexagram of hexagrams) {
    const [chinese, english] = HEXAGRAM_NAMES[hexagram.kingWenNumber - 1]!;
    definitions.push(definition(
      hexagram.id,
      "hexagram",
      { "zh-Hant": chinese, en: english },
      `rules/palace-and-generation.md:KW ${hexagram.kingWenNumber}`,
    ));
  }
  for (const slug of Object.keys(TRIGRAMS).sort() as TrigramSlug[]) {
    const trigram = TRIGRAMS[slug];
    definitions.push(definition(
      `liuyao.trigram.${slug}`,
      "trigram",
      { "zh-Hant": trigram.chinese, en: trigram.english },
      `tables.json#/najia_branch/${slug}`,
    ));
    definitions.push(definition(
      `liuyao.palace.${slug}`,
      "palace",
      { "zh-Hant": `${trigram.chinese}宮`, en: `${trigram.english} palace` },
      `tables.json#/palace_element/${slug}`,
    ));
  }
  for (const slug of [...relationSlugs].sort()) {
    const [chinese, english] = RELATION_LABELS[slug]!;
    definitions.push(definition(
      `liuyao.relation.${slug}`,
      "line-relation",
      { "zh-Hant": chinese, en: english },
      "tables.json#/six_relative_rule",
    ));
  }
  definitions.push(
    definition("liuyao.role.response", "line-role", { "zh-Hant": "應", en: "Response" }, "tables.json#/shi_ying_by_generation"),
    definition("liuyao.role.world", "line-role", { "zh-Hant": "世", en: "World" }, "tables.json#/shi_ying_by_generation"),
  );
  for (let index = 0; index < 8; index += 1) {
    const rawName = generationNames[String(index)] as string;
    definitions.push(definition(
      `liuyao.generation.${rawName.replaceAll("_", "-")}`,
      "generation-state",
      { en: GENERATION_LABELS[rawName]! },
      `tables.json#/generation_names/${index}`,
    ));
  }
  definitions.sort((left, right) => left.id.localeCompare(right.id));

  return {
    sourceId: SOURCE_ID,
    revision: REVISION,
    auditStatus: AUDIT_STATUS,
    hexagrams,
    definitions,
    najiaByTrigram,
  };
}

function recursivelySortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(recursivelySortKeys);
  if (typeof value !== "object" || value === null) return value;
  return Object.fromEntries(
    Object.entries(value as JsonObject)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, child]) => [key, recursivelySortKeys(child)]),
  );
}

function renderDefinitions(definitions: DefinitionRecord[]): string {
  return stringify({ definitions }, { lineWidth: 0 });
}

export function renderYigramArtifacts(data: OmdsLiuyaoStaticData): RenderedYigramArtifacts {
  const definitionsOfKind = (...kinds: string[]) =>
    data.definitions.filter((record) => kinds.includes(record.kind));
  const runtimeData = {
    sourceId: data.sourceId,
    revision: data.revision,
    auditStatus: data.auditStatus,
    provenance: [sourceRef(
      "tables.json",
      "Pinned unaudited YiGram static tables; heavenly stems are absent and remain null.",
    )],
    hexagrams: data.hexagrams,
    najiaByTrigram: data.najiaByTrigram,
  };
  const stableRuntimeJson = JSON.stringify(recursivelySortKeys(runtimeData), null, 2);
  const runtimeModule = [
    'import type { HexagramFact } from "../types.js";',
    'import type { CanonicalId } from "../../../standards/canonical-id.js";',
    'import type { SourceRef } from "../../../standards/types.js";',
    "",
    "export interface LiuyaoStaticNajiaAssignment {",
    "  stemId: CanonicalId | null;",
    "  branchId: CanonicalId;",
    "  elementId: CanonicalId;",
    "}",
    "",
    "export interface LiuyaoStaticTables {",
    `  sourceId: "${SOURCE_ID}";`,
    `  revision: "${REVISION}";`,
    `  auditStatus: "${AUDIT_STATUS}";`,
    "  provenance: SourceRef[];",
    "  hexagrams: HexagramFact[];",
    "  najiaByTrigram: Record<string, LiuyaoStaticNajiaAssignment[]>;",
    "}",
    "",
    `export const liuyaoStaticTables = ${stableRuntimeJson} as unknown as LiuyaoStaticTables;`,
    "",
  ].join("\n");

  return {
    hexagramsYaml: renderDefinitions(definitionsOfKind("hexagram")),
    trigramsYaml: renderDefinitions(definitionsOfKind("palace", "trigram")),
    relationsYaml: renderDefinitions(definitionsOfKind("line-relation")),
    rolesStatesYaml: renderDefinitions(definitionsOfKind("generation-state", "line-role")),
    runtimeModule,
  };
}

function loadPinnedSource(rootDir: string): unknown {
  return JSON.parse(readFileSync(join(rootDir, VENDOR_FILE), "utf8")) as unknown;
}

function runCli(args: string[]): void {
  if (args.length !== 1 || (args[0] !== "--write" && args[0] !== "--check")) {
    throw new Error("Usage: tsx scripts/import-yigram-tables.ts --write|--check");
  }
  const rootDir = process.cwd();
  const rendered = renderYigramArtifacts(importYigramTables(loadPinnedSource(rootDir)));
  const mode = args[0];
  for (const [key, relativePath] of Object.entries(OUTPUT_FILES) as Array<[
    keyof RenderedYigramArtifacts,
    string,
  ]>) {
    const outputFile = join(rootDir, relativePath);
    if (mode === "--write") {
      mkdirSync(dirname(outputFile), { recursive: true });
      writeFileSync(outputFile, rendered[key], "utf8");
    } else if (!existsSync(outputFile) || readFileSync(outputFile, "utf8") !== rendered[key]) {
      throw new Error(`YiGram generated artifact is stale: ${relativePath}; run importer with --write`);
    }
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

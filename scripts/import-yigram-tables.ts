import { createHash } from "node:crypto";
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

export interface PinnedYigramSources {
  tablesJson: string;
  palaceAndGeneration: string;
  najiaBranches: string;
  sixRelations: string;
}

export interface ValidatedYigramSources {
  hexagramRows: Array<{
    kingWenNumber: number;
    binary: string;
    chinese: string;
    english: string;
    palaceSlug: TrigramSlug;
    generationName: string;
    worldLine: LineNumber;
    responseLine: LineNumber;
  }>;
  najiaRows: Array<{ trigramSlug: TrigramSlug; branches: string[] }>;
  relationRows: Array<{ rule: string; upstreamValue: string }>;
}

const SOURCE_ID = "yigram-najia-rules" as const;
const REVISION = "0bb53f14c1cd379afeeccaa5a3dbb8531686ffe9" as const;
const AUDIT_STATUS = "upstream-unaudited-draft" as const;
const ROOT_KEYS = [
  "version",
  "audit_status",
  "source_policy",
  "casting_probability",
  "najia_branch",
  "branch_element",
  "palace_element",
  "shi_ying_by_generation",
  "generation_names",
  "use_spirit_default",
  "palace_by_hexagram",
  "six_relative_rule",
] as const;
const SOURCE_POLICY = "卜筮正宗 skeleton; cross-checked vs 增删卜易 + 黄金策";
const DANGEROUS_KEYS = new Set(["__proto__", "prototype", "constructor"]);
const VENDOR_FILE = join("standards", "vendor", "liuyao", "yigram-tables.json");
const PINNED_SOURCE_FILES = {
  tablesJson: VENDOR_FILE,
  palaceAndGeneration: join("standards", "vendor", "liuyao", "rules", "palace-and-generation.md"),
  najiaBranches: join("standards", "vendor", "liuyao", "rules", "najia-branches.md"),
  sixRelations: join("standards", "vendor", "liuyao", "rules", "six-relatives.md"),
} as const;
const PINNED_SOURCE_HASHES: Record<keyof PinnedYigramSources, string> = {
  tablesJson: "e297288a4ac092e6630b43ca7f1da7f6a2daa9beecdfb4079e5b7c9f7b27be1e",
  palaceAndGeneration: "40346a741bb09d08f72e05bd07d2610f1f1fbf0f4b1735f838446b561b928f05",
  najiaBranches: "6e1c271011c6b8c858dc6607505575c9ba6e01cdf800040b5fe9d33917ff047e",
  sixRelations: "209466b33ae40dd1f38aabf7d327862a8a3d30ba91e79fa33e30ccdee4ce21cd",
};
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

const PURE_HEXAGRAM_BY_TRIGRAM: Record<keyof typeof TRIGRAMS, number> = {
  qian: 1,
  kun: 2,
  kan: 29,
  li: 30,
  zhen: 51,
  gen: 52,
  xun: 57,
  dui: 58,
};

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

const EXPECTED_GENERATION_NAMES = [
  "native",
  "first_generation",
  "second_generation",
  "third_generation",
  "fourth_generation",
  "fifth_generation",
  "wandering_soul",
  "returning_soul",
] as const;

const EXPECTED_SHI_YING: ReadonlyArray<readonly [LineNumber, LineNumber]> = [
  [6, 3], [1, 4], [2, 5], [3, 6], [4, 1], [5, 2], [4, 1], [3, 6],
];

const REQUIRED_RELATION_RULES = Object.freeze({
  generates_self: "parents",
  self_generates: "offspring",
  self_controls: "wealth",
  controls_self: "officer_ghost",
  same: "siblings",
});

const OPTIONAL_RELATION_RULES = Object.freeze({
  neutral: "neutral",
  self: "self",
  neutral_self: "neutral_self",
});

const CASTING_PROBABILITIES = Object.freeze({
  "6": "1/8",
  "7": "3/8",
  "8": "3/8",
  "9": "1/8",
});

const USE_SPIRIT_DEFAULTS: Readonly<Record<string, string | null>> = Object.freeze({
  career: "officer_ghost",
  business: "wealth",
  finance: "wealth",
  health: "officer_ghost",
  relationship: null,
  life: null,
  other: null,
});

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

const GENERATION_ID_BY_PINNED_LABEL: Record<string, string> = Object.freeze({
  "本卦 (native)": "native",
  "一世 (1st)": "first_generation",
  "二世 (2nd)": "second_generation",
  "三世 (3rd)": "third_generation",
  "四世 (4th)": "fourth_generation",
  "五世 (5th)": "fifth_generation",
  "游魂 (wandering soul)": "wandering_soul",
  "归魂 (returning soul)": "returning_soul",
});

const RELATION_RULE_BY_PINNED_CHINESE: Record<string, string> = Object.freeze({
  生我: "generates_self",
  我生: "self_generates",
  我克: "self_controls",
  克我: "controls_self",
  比和: "same",
});

const ELEMENT_BY_PINNED_CHINESE: Record<string, string> = Object.freeze({
  木: "wood",
  火: "fire",
  土: "earth",
  金: "metal",
  水: "water",
});

function assertNoDangerousKeys(value: object, path: string): void {
  if (Object.getOwnPropertySymbols(value).length > 0) throw new Error(`Unsafe symbol key at ${path}`);
  for (const key of Object.getOwnPropertyNames(value)) {
    if (DANGEROUS_KEYS.has(key)) throw new Error(`Unsafe key ${key} at ${path}`);
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (descriptor && (descriptor.get !== undefined || descriptor.set !== undefined)) {
      throw new Error(`Unsafe accessor key ${key} at ${path}`);
    }
  }
}

function assertEnumerableDataProperty(object: object, key: string, path: string): void {
  const descriptor = Object.getOwnPropertyDescriptor(object, key);
  if (
    descriptor === undefined ||
    descriptor.enumerable !== true ||
    descriptor.get !== undefined ||
    descriptor.set !== undefined
  ) {
    throw new Error(`Expected enumerable data property ${path}`);
  }
}

function asObject(value: unknown, path: string): JsonObject {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`Expected object at ${path}`);
  }
  assertNoDangerousKeys(value, path);
  return value as JsonObject;
}

function ownValue(object: JsonObject, key: string, path: string): unknown {
  if (!Object.hasOwn(object, key)) throw new Error(`Missing own property ${path}.${key}`);
  return object[key];
}

function ownPropertyNames(object: JsonObject, path: string): string[] {
  assertNoDangerousKeys(object, path);
  return Object.getOwnPropertyNames(object);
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
  note = "Pinned YiGram upstream status is unaudited_draft; identity is not audit-upgraded.",
): DefinitionRecord {
  return {
    id: canonical(id),
    system: "liuyao",
    kind,
    labels,
    aliases: Object.fromEntries(Object.keys(labels).sort().map((locale) => [locale, []])),
    status: "proposed",
    sources: [sourceRef(locator, note)],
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
  const actual = ownPropertyNames(object, path).sort();
  const wanted = [...expected].sort();
  if (actual.length !== wanted.length || actual.some((key, index) => key !== wanted[index])) {
    throw new Error(`Expected ${path} keys ${wanted.join(", ")}`);
  }
  for (const key of wanted) assertEnumerableDataProperty(object, key, `${path}.${key}`);
}

function validateExactScalarRecord(
  object: JsonObject,
  expected: Readonly<Record<string, unknown>>,
  path: string,
): void {
  validateExactKeys(object, Object.keys(expected), path);
  for (const [key, expectedValue] of Object.entries(expected)) {
    if (ownValue(object, key, path) !== expectedValue) {
      throw new Error(`Expected ${path}.${key} to be ${String(expectedValue)}`);
    }
  }
}

function validateArrayKeys(value: unknown[], expectedLength: number, path: string): void {
  assertNoDangerousKeys(value, path);
  const expectedKeys = Array.from({ length: expectedLength }, (_, index) => String(index)).sort();
  const actualKeys = Object.getOwnPropertyNames(value).filter((key) => key !== "length").sort();
  if (
    actualKeys.length !== expectedKeys.length ||
    actualKeys.some((key, index) => key !== expectedKeys[index])
  ) {
    throw new Error(`Expected ${path} to contain exactly ${expectedLength} entries`);
  }
  for (const key of expectedKeys) {
    assertEnumerableDataProperty(value, key, `${path}[${key}]`);
  }
}

function markdownCells(line: string): string[] {
  return line.split("|").slice(1, -1).map((cell) => cell.trim());
}

function trigramSlugFromChinese(value: string, path: string): TrigramSlug {
  const entry = Object.entries(TRIGRAMS).find(([, trigram]) => trigram.chinese === value);
  if (!entry) throw new Error(`Unknown pinned trigram identity ${value} at ${path}`);
  return entry[0] as TrigramSlug;
}

function validateDefinitionRecord(record: DefinitionRecord, path: string): void {
  const object = asObject(record, path);
  validateExactKeys(
    object,
    ["id", "system", "kind", "labels", "aliases", "status", "sources"],
    path,
  );
  parseCanonicalId(asNonEmptyString(ownValue(object, "id", path), `${path}.id`));
  if (ownValue(object, "system", path) !== "liuyao") throw new Error(`Expected liuyao system at ${path}`);
  asNonEmptyString(ownValue(object, "kind", path), `${path}.kind`);
  if (ownValue(object, "status", path) !== "proposed") throw new Error(`Expected proposed status at ${path}`);

  const labels = asObject(ownValue(object, "labels", path), `${path}.labels`);
  const labelKeys = Object.getOwnPropertyNames(labels);
  if (labelKeys.length === 0) throw new Error(`Expected labels at ${path}`);
  for (const locale of labelKeys) {
    const label = ownValue(labels, locale, `${path}.labels`);
    asNonEmptyString(label, `${path}.labels.${locale}`);
  }
  const aliases = asObject(ownValue(object, "aliases", path), `${path}.aliases`);
  validateExactKeys(aliases, labelKeys, `${path}.aliases`);
  for (const locale of labelKeys) {
    const values = ownValue(aliases, locale, `${path}.aliases`);
    if (!Array.isArray(values)) throw new Error(`Expected aliases array at ${path}.aliases.${locale}`);
    validateArrayKeys(values, values.length, `${path}.aliases.${locale}`);
    for (const [index, value] of values.entries()) {
      asNonEmptyString(value, `${path}.aliases.${locale}[${index}]`);
    }
  }

  const sources = ownValue(object, "sources", path);
  if (!Array.isArray(sources) || sources.length === 0) throw new Error(`Expected sources at ${path}`);
  validateArrayKeys(sources, sources.length, `${path}.sources`);
  for (const [index, rawSource] of sources.entries()) {
    const source = asObject(rawSource, `${path}.sources[${index}]`);
    validateExactKeys(source, ["sourceId", "locator", "revision", "note"], `${path}.sources[${index}]`);
    if (ownValue(source, "sourceId", `${path}.sources[${index}]`) !== SOURCE_ID) {
      throw new Error(`Unexpected sourceId at ${path}.sources[${index}]`);
    }
    if (ownValue(source, "revision", `${path}.sources[${index}]`) !== REVISION) {
      throw new Error(`Unexpected revision at ${path}.sources[${index}]`);
    }
    asNonEmptyString(ownValue(source, "locator", `${path}.sources[${index}]`), `${path}.sources[${index}].locator`);
    asNonEmptyString(ownValue(source, "note", `${path}.sources[${index}]`), `${path}.sources[${index}].note`);
  }
}

function validateHexagramFact(record: HexagramFact, path: string): void {
  const object = asObject(record, path);
  validateExactKeys(object, [
    "id",
    "kingWenNumber",
    "binary",
    "lowerTrigramId",
    "upperTrigramId",
    "palaceId",
    "palaceElementId",
    "generationId",
    "worldLine",
    "responseLine",
  ], path);
  for (const key of ["id", "lowerTrigramId", "upperTrigramId", "palaceId", "palaceElementId", "generationId"]) {
    parseCanonicalId(asNonEmptyString(ownValue(object, key, path), `${path}.${key}`));
  }
  const kingWenNumber = ownValue(object, "kingWenNumber", path);
  if (!Number.isInteger(kingWenNumber) || (kingWenNumber as number) < 1 || (kingWenNumber as number) > 64) {
    throw new Error(`Invalid King Wen number at ${path}`);
  }
  if (!/^[01]{6}$/.test(asNonEmptyString(ownValue(object, "binary", path), `${path}.binary`))) {
    throw new Error(`Invalid binary at ${path}`);
  }
  asLineNumber(ownValue(object, "worldLine", path), `${path}.worldLine`);
  asLineNumber(ownValue(object, "responseLine", path), `${path}.responseLine`);
}

function normalizedDefinitionKinds(): ReadonlyMap<string, string> {
  const entries: Array<readonly [string, string]> = [];
  for (let kingWenNumber = 1; kingWenNumber <= 64; kingWenNumber += 1) {
    entries.push([
      `liuyao.hexagram.${String(kingWenNumber).padStart(2, "0")}`,
      "hexagram",
    ]);
  }
  for (const slug of Object.keys(TRIGRAMS)) {
    entries.push(
      [`liuyao.trigram.${slug}`, "trigram"],
      [`liuyao.palace.${slug}`, "palace"],
    );
  }
  for (const slug of ["parents", "siblings", "offspring", "wealth", "official-ghost"]) {
    entries.push([`liuyao.relation.${slug}`, "line-relation"]);
  }
  entries.push(
    ["liuyao.role.response", "line-role"],
    ["liuyao.role.world", "line-role"],
  );
  for (const generation of EXPECTED_GENERATION_NAMES) {
    entries.push([
      `liuyao.generation.${generation.replaceAll("_", "-")}`,
      "generation-state",
    ]);
  }
  return new Map(entries);
}

const REQUIRED_NORMALIZED_DEFINITION_KINDS = normalizedDefinitionKinds();
const OPTIONAL_NORMALIZED_DEFINITION_KINDS = new Map<string, string>([
  ["liuyao.relation.neutral", "line-relation"],
  ["liuyao.relation.self", "line-relation"],
  ["liuyao.relation.neutral-self", "line-relation"],
]);

function validateNormalizedDefinitionInventory(definitions: DefinitionRecord[]): void {
  const definitionById = new Map(definitions.map((record) => [record.id, record] as const));
  const allowedIds = new Set([
    ...REQUIRED_NORMALIZED_DEFINITION_KINDS.keys(),
    ...OPTIONAL_NORMALIZED_DEFINITION_KINDS.keys(),
  ]);
  if (
    definitionById.size !== definitions.length ||
    [...REQUIRED_NORMALIZED_DEFINITION_KINDS.keys()].some((id) => !definitionById.has(id)) ||
    [...definitionById.keys()].some((id) => !allowedIds.has(id))
  ) {
    throw new Error(
      `Expected result.definitions to contain exactly the normalized YiGram definition inventory`,
    );
  }
  for (const [id, record] of definitionById) {
    const expectedKind = REQUIRED_NORMALIZED_DEFINITION_KINDS.get(id) ??
      OPTIONAL_NORMALIZED_DEFINITION_KINDS.get(id);
    if (record.kind !== expectedKind) {
      throw new Error(`Unexpected definition kind for ${id}: ${record.kind}`);
    }
  }
}

const BRANCH_ELEMENT_BY_ID = new Map<string, string>([
  ["common.branch.zi", "common.element.water"],
  ["common.branch.chou", "common.element.earth"],
  ["common.branch.yin", "common.element.wood"],
  ["common.branch.mao", "common.element.wood"],
  ["common.branch.chen", "common.element.earth"],
  ["common.branch.si", "common.element.fire"],
  ["common.branch.wu", "common.element.fire"],
  ["common.branch.wei", "common.element.earth"],
  ["common.branch.shen", "common.element.metal"],
  ["common.branch.you", "common.element.metal"],
  ["common.branch.xu", "common.element.earth"],
  ["common.branch.hai", "common.element.water"],
]);

/**
 * Validate the complete normalized YiGram snapshot without reading a value
 * until its exact own enumerable data-property descriptor has been accepted.
 */
export function validateImportedStaticData(
  data: unknown,
): asserts data is OmdsLiuyaoStaticData {
  const root = asObject(data, "result");
  validateExactKeys(
    root,
    ["sourceId", "revision", "auditStatus", "hexagrams", "definitions", "najiaByTrigram"],
    "result",
  );
  if (
    ownValue(root, "sourceId", "result") !== SOURCE_ID ||
    ownValue(root, "revision", "result") !== REVISION ||
    ownValue(root, "auditStatus", "result") !== AUDIT_STATUS
  ) {
    throw new Error("Invalid imported YiGram source identity");
  }

  const hexagrams = ownValue(root, "hexagrams", "result");
  if (!Array.isArray(hexagrams)) throw new Error("Expected array at result.hexagrams");
  validateArrayKeys(hexagrams, 64, "result.hexagrams");
  for (const [index, fact] of hexagrams.entries()) {
    validateHexagramFact(fact, `result.hexagrams[${index}]`);
  }
  const hexagramFacts = hexagrams as HexagramFact[];
  const kingWenNumbers = new Set<number>();
  const binaries = new Set<string>();
  for (const fact of hexagramFacts) {
    if (fact.id !== `liuyao.hexagram.${String(fact.kingWenNumber).padStart(2, "0")}`) {
      throw new Error(`Unexpected hexagram ID for King Wen ${fact.kingWenNumber}`);
    }
    kingWenNumbers.add(fact.kingWenNumber);
    binaries.add(fact.binary);
  }
  if (kingWenNumbers.size !== 64 || binaries.size !== 64) {
    throw new Error("Expected 64 unique normalized YiGram hexagrams");
  }

  const definitions = ownValue(root, "definitions", "result");
  if (!Array.isArray(definitions)) throw new Error("Expected array at result.definitions");
  validateArrayKeys(definitions, definitions.length, "result.definitions");
  for (const [index, record] of definitions.entries()) {
    validateDefinitionRecord(record, `result.definitions[${index}]`);
  }
  validateNormalizedDefinitionInventory(definitions as DefinitionRecord[]);

  const najia = asObject(
    ownValue(root, "najiaByTrigram", "result"),
    "result.najiaByTrigram",
  );
  const trigramIds = Object.keys(TRIGRAMS).map((slug) => `liuyao.trigram.${slug}`);
  validateExactKeys(
    najia,
    trigramIds,
    "result.najiaByTrigram",
  );
  for (const trigramId of trigramIds) {
    parseCanonicalId(trigramId);
    const assignments = ownValue(najia, trigramId, "result.najiaByTrigram");
    if (!Array.isArray(assignments)) {
      throw new Error(`Expected array at result.najiaByTrigram.${trigramId}`);
    }
    validateArrayKeys(assignments, 6, `result.najiaByTrigram.${trigramId}`);
    for (const [index, assignment] of assignments.entries()) {
      const object = asObject(assignment, `result.najiaByTrigram.${trigramId}[${index}]`);
      validateExactKeys(object, ["stemId", "branchId", "elementId"], `result.najiaByTrigram.${trigramId}[${index}]`);
      if (ownValue(object, "stemId", `result.najiaByTrigram.${trigramId}[${index}]`) !== null) {
        throw new Error(`Expected null stem at result.najiaByTrigram.${trigramId}[${index}]`);
      }
      const branchId = asNonEmptyString(
        ownValue(object, "branchId", `result.najiaByTrigram.${trigramId}[${index}]`),
        "branchId",
      );
      const elementId = asNonEmptyString(
        ownValue(object, "elementId", `result.najiaByTrigram.${trigramId}[${index}]`),
        "elementId",
      );
      parseCanonicalId(branchId);
      parseCanonicalId(elementId);
      if (BRANCH_ELEMENT_BY_ID.get(branchId) !== elementId) {
        throw new Error(
          `Unexpected branch-element assignment at result.najiaByTrigram.${trigramId}[${index}]`,
        );
      }
    }
  }
}

export function importYigramTables(input: unknown): OmdsLiuyaoStaticData {
  const root = asObject(input, "$");
  validateExactKeys(root, ROOT_KEYS, "$");
  const version = asNonEmptyString(ownValue(root, "version", "$"), "$.version");
  if (version !== "0.1.0") throw new Error(`Unsupported YiGram version: ${version}`);
  const auditStatus = asNonEmptyString(ownValue(root, "audit_status", "$"), "$.audit_status");
  if (auditStatus !== "unaudited_draft") {
    throw new Error(`Unsupported YiGram audit_status: ${auditStatus}`);
  }
  const sourcePolicy = asNonEmptyString(ownValue(root, "source_policy", "$"), "$.source_policy");
  if (sourcePolicy !== SOURCE_POLICY) throw new Error(`Unexpected YiGram source_policy: ${sourcePolicy}`);

  const castingProbabilities = asObject(ownValue(root, "casting_probability", "$"), "$.casting_probability");
  const useSpiritDefaults = asObject(ownValue(root, "use_spirit_default", "$"), "$.use_spirit_default");
  validateExactScalarRecord(castingProbabilities, CASTING_PROBABILITIES, "$.casting_probability");
  validateExactScalarRecord(useSpiritDefaults, USE_SPIRIT_DEFAULTS, "$.use_spirit_default");

  const branchElements = asObject(ownValue(root, "branch_element", "$"), "$.branch_element");
  const palaceElements = asObject(ownValue(root, "palace_element", "$"), "$.palace_element");
  const najiaBranches = asObject(ownValue(root, "najia_branch", "$"), "$.najia_branch");
  const palaceByHexagram = asObject(ownValue(root, "palace_by_hexagram", "$"), "$.palace_by_hexagram");
  const shiYing = asObject(ownValue(root, "shi_ying_by_generation", "$"), "$.shi_ying_by_generation");
  const generationNames = asObject(ownValue(root, "generation_names", "$"), "$.generation_names");
  const relativeRules = asObject(ownValue(root, "six_relative_rule", "$"), "$.six_relative_rule");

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
    const pair = ownValue(shiYing, String(index), "$.shi_ying_by_generation");
    if (!Array.isArray(pair) || pair.length !== 2) {
      throw new Error(`Expected world/response pair at $.shi_ying_by_generation.${index}`);
    }
    validateArrayKeys(pair, 2, `$.shi_ying_by_generation.${index}`);
    const world = asLineNumber(pair[0], `$.shi_ying_by_generation.${index}[0]`);
    const response = asLineNumber(pair[1], `$.shi_ying_by_generation.${index}[1]`);
    if (Math.abs(world - response) !== 3) {
      throw new Error(`Invalid world/response distance at generation ${index}`);
    }
    const expectedPair = EXPECTED_SHI_YING[index]!;
    if (world !== expectedPair[0] || response !== expectedPair[1]) {
      throw new Error(`Unexpected world/response pair at generation ${index}`);
    }
    const name = asNonEmptyString(
      ownValue(generationNames, String(index), "$.generation_names"),
      `$.generation_names.${index}`,
    );
    if (!Object.hasOwn(GENERATION_LABELS, name)) throw new Error(`Unknown generation name: ${name}`);
    if (name !== EXPECTED_GENERATION_NAMES[index]) {
      throw new Error(`Unexpected generation name at index ${index}: ${name}`);
    }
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
  const palaceHexagramKeys = ownPropertyNames(palaceByHexagram, "$.palace_by_hexagram");
  for (const binary of palaceHexagramKeys) {
    if (!/^[01]{6}$/.test(binary)) throw new Error(`Invalid six-line binary key: ${binary}`);
  }
  if (palaceHexagramKeys.length !== 64) {
    throw new Error(`Expected 64 hexagram records, received ${palaceHexagramKeys.length}`);
  }

  const hexagrams: HexagramFact[] = palaceHexagramKeys.map((binary) => {
    const rawRecord = ownValue(palaceByHexagram, binary, "$.palace_by_hexagram");
    const record = asObject(rawRecord, `$.palace_by_hexagram.${binary}`);
    validateExactKeys(record, ["palace", "generation_index"], `$.palace_by_hexagram.${binary}`);
    const palace = asNonEmptyString(
      ownValue(record, "palace", `$.palace_by_hexagram.${binary}`),
      `$.palace_by_hexagram.${binary}.palace`,
    );
    if (!Object.hasOwn(TRIGRAMS, palace)) throw new Error(`Unknown palace ${palace} for ${binary}`);
    const generationIndex = ownValue(record, "generation_index", `$.palace_by_hexagram.${binary}`);
    if (!Number.isInteger(generationIndex) || (generationIndex as number) < 0 || (generationIndex as number) > 7) {
      throw new Error(`Invalid generation_index for ${binary}`);
    }
    const generation = generationByIndex.get(generationIndex as number)!;
    const palaceElement = asNonEmptyString(
      ownValue(palaceElements, palace, "$.palace_element"),
      `$.palace_element.${palace}`,
    );
    if (!validElements.has(palaceElement)) throw new Error(`Unknown palace element ${palaceElement}`);

    const supplementalKingWen = kingWenLookup.get(binary);
    if (supplementalKingWen === undefined) throw new Error(`Missing King Wen identity for ${binary}`);
    const kingWenNumber = supplementalKingWen;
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
  hexagrams.sort((left, right) => left.kingWenNumber - right.kingWenNumber);

  const najiaByTrigram: Record<string, YigramNajiaAssignment[]> = {};
  for (const slug of Object.keys(TRIGRAMS).sort() as TrigramSlug[]) {
    const lines = asObject(ownValue(najiaBranches, slug, "$.najia_branch"), `$.najia_branch.${slug}`);
    validateExactKeys(lines, ["1", "2", "3", "4", "5", "6"], `$.najia_branch.${slug}`);
    najiaByTrigram[`liuyao.trigram.${slug}`] = Array.from({ length: 6 }, (_, offset) => {
      const line = offset + 1;
      const branch = asNonEmptyString(
        ownValue(lines, String(line), `$.najia_branch.${slug}`),
        `$.najia_branch.${slug}.${line}`,
      );
      const elementId = branchElementIds.get(branch);
      if (!elementId) throw new Error(`Unknown branch ${branch} at $.najia_branch.${slug}.${line}`);
      return { stemId: null, branchId: canonical(`common.branch.${branch}`), elementId };
    });
  }

  const relationSlugs = new Set<string>();
  const relationUpstreamValueBySlug = new Map<string, string>();
  const relationRuleBySlug = new Map<string, string>();
  const requiredRelationKeys = Object.keys(REQUIRED_RELATION_RULES);
  const optionalRelationKeys = Object.keys(OPTIONAL_RELATION_RULES);
  const allowedRelationKeys = new Set([...requiredRelationKeys, ...optionalRelationKeys]);
  for (const key of requiredRelationKeys) {
    if (!Object.hasOwn(relativeRules, key)) {
      throw new Error(`Missing required six-relative rule: ${key}`);
    }
  }
  const relativeRuleKeys = ownPropertyNames(relativeRules, "$.six_relative_rule");
  for (const key of relativeRuleKeys) {
    if (!allowedRelationKeys.has(key)) throw new Error(`Unknown six-relative rule key: ${key}`);
    const expectedValue = Object.hasOwn(REQUIRED_RELATION_RULES, key)
      ? REQUIRED_RELATION_RULES[key as keyof typeof REQUIRED_RELATION_RULES]
      : OPTIONAL_RELATION_RULES[key as keyof typeof OPTIONAL_RELATION_RULES];
    if (ownValue(relativeRules, key, "$.six_relative_rule") !== expectedValue) {
      throw new Error(`Expected $.six_relative_rule.${key} to be ${expectedValue}`);
    }
  }
  for (const rule of relativeRuleKeys) {
    const value = ownValue(relativeRules, rule, "$.six_relative_rule");
    const rawSlug = asNonEmptyString(value, `$.six_relative_rule.${rule}`);
    const slug = Object.hasOwn(RELATION_SLUGS, rawSlug) ? RELATION_SLUGS[rawSlug] : undefined;
    if (!slug) throw new Error(`Unknown six-relative marker: ${rawSlug}`);
    relationSlugs.add(slug);
    relationUpstreamValueBySlug.set(slug, rawSlug);
    relationRuleBySlug.set(slug, rule);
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
    const pureHexagram = PURE_HEXAGRAM_BY_TRIGRAM[slug];
    definitions.push(definition(
      `liuyao.trigram.${slug}`,
      "trigram",
      { "zh-Hant": trigram.chinese, en: trigram.english },
      `rules/palace-and-generation.md:KW ${pureHexagram}`,
      "Pinned pure-hexagram row supplies the trigram Chinese and English identity; audit status remains unaudited_draft.",
    ));
    definitions.push(definition(
      `liuyao.palace.${slug}`,
      "palace",
      { "zh-Hant": `${trigram.chinese}宮`, en: `${trigram.english} palace` },
      `rules/palace-and-generation.md:KW ${pureHexagram}`,
      "Normalized the pinned pure-trigram identity by appending Palace and the Traditional Chinese palace suffix; audit status remains unaudited_draft.",
    ));
  }
  for (const slug of [...relationSlugs].sort()) {
    const [chinese, english] = RELATION_LABELS[slug]!;
    const upstreamValue = relationUpstreamValueBySlug.get(slug)!;
    const upstreamRule = relationRuleBySlug.get(slug)!;
    const isRequiredRelation = Object.hasOwn(REQUIRED_RELATION_RULES, upstreamRule);
    const relationLocator = isRequiredRelation
      ? `rules/six-relatives.md:relation ${upstreamValue.replaceAll("_", "-")}`
      : `tables.json#/six_relative_rule/${upstreamRule}`;
    const normalizationNote = !isRequiredRelation
      ? "Normalized an explicitly allowed optional upstream neutral/self marker to its own canonical definition; audit status remains unaudited_draft."
      : slug === "official-ghost"
        ? "Normalized pinned simplified Chinese to Traditional Chinese, title-cased the English label, and normalized officer-ghost to the canonical official-ghost ID; audit status remains unaudited_draft."
        : "Normalized pinned source wording to a Traditional-Chinese and title-case English canonical label; audit status remains unaudited_draft.";
    definitions.push(definition(
      `liuyao.relation.${slug}`,
      "line-relation",
      { "zh-Hant": chinese, en: english },
      relationLocator,
      normalizationNote,
    ));
  }
  definitions.push(
    definition(
      "liuyao.role.response",
      "line-role",
      { "zh-Hant": "應", en: "Response" },
      "rules/palace-and-generation.md:Generation index → shi / ying",
      "Normalized pinned Ying 应 (other) to Response and its Traditional Chinese glyph 應; audit status remains unaudited_draft.",
    ),
    definition(
      "liuyao.role.world",
      "line-role",
      { "zh-Hant": "世", en: "World" },
      "rules/palace-and-generation.md:Generation index → shi / ying",
      "Normalized pinned Shi 世 (self) to World; audit status remains unaudited_draft.",
    ),
  );
  for (let index = 0; index < 8; index += 1) {
    const rawName = ownValue(generationNames, String(index), "$.generation_names") as string;
    definitions.push(definition(
      `liuyao.generation.${rawName.replaceAll("_", "-")}`,
      "generation-state",
      { en: GENERATION_LABELS[rawName]! },
      `tables.json#/generation_names/${index}`,
      "Normalized the pinned snake_case generation identifier to a display label; audit status remains unaudited_draft.",
    ));
  }
  definitions.sort((left, right) => left.id.localeCompare(right.id));

  const result: OmdsLiuyaoStaticData = {
    sourceId: SOURCE_ID,
    revision: REVISION,
    auditStatus: AUDIT_STATUS,
    hexagrams,
    definitions,
    najiaByTrigram,
  };
  validateImportedStaticData(result);
  return result;
}

export function validatePinnedYigramSources(
  sources: PinnedYigramSources,
): ValidatedYigramSources {
  for (const key of Object.keys(PINNED_SOURCE_FILES) as Array<keyof PinnedYigramSources>) {
    const actual = createHash("sha256").update(sources[key]).digest("hex");
    if (actual !== PINNED_SOURCE_HASHES[key]) {
      const displayPath = PINNED_SOURCE_FILES[key].replace(/^standards\/vendor\/liuyao\//, "");
      throw new Error(`Pinned YiGram source hash mismatch for ${displayPath}`);
    }
  }

  const imported = importYigramTables(JSON.parse(sources.tablesJson) as unknown);
  const definitionById = new Map(imported.definitions.map((record) => [record.id, record]));
  const hexagramRows = sources.palaceAndGeneration
    .split("\n")
    .map(markdownCells)
    .filter((cells) => cells.length === 8 && /^\d+$/.test(cells[0]!))
    .map((cells) => {
      const kingWenNumber = Number(cells[0]);
      const binary = cells[1]!.replaceAll("`", "");
      const chinese = cells[2]!;
      const english = cells[3]!;
      const palaceChinese = cells[4]!.split(/\s+/u)[0]!;
      const generationLabel = cells[5]!;
      const worldLine = asLineNumber(Number(cells[6]), `rules/palace-and-generation.md:KW ${kingWenNumber}:Shi`);
      const responseLine = asLineNumber(Number(cells[7]), `rules/palace-and-generation.md:KW ${kingWenNumber}:Ying`);
      const palaceSlug = trigramSlugFromChinese(
        palaceChinese,
        `rules/palace-and-generation.md:KW ${kingWenNumber}:Palace`,
      );
      const generationName = Object.hasOwn(GENERATION_ID_BY_PINNED_LABEL, generationLabel)
        ? GENERATION_ID_BY_PINNED_LABEL[generationLabel]
        : undefined;
      if (generationName === undefined) {
        throw new Error(`Unknown pinned generation label at KW ${kingWenNumber}: ${generationLabel}`);
      }
      return {
        kingWenNumber,
        binary,
        chinese,
        english,
        palaceSlug,
        generationName,
        worldLine,
        responseLine,
      };
    });
  if (hexagramRows.length !== 64) {
    throw new Error(`Expected 64 pinned palace rows, received ${hexagramRows.length}`);
  }

  for (const row of hexagramRows) {
    const fact = imported.hexagrams[row.kingWenNumber - 1];
    if (
      fact?.kingWenNumber !== row.kingWenNumber ||
      fact.binary !== row.binary ||
      fact.palaceId !== `liuyao.palace.${row.palaceSlug}` ||
      fact.generationId !== `liuyao.generation.${row.generationName.replaceAll("_", "-")}` ||
      fact.worldLine !== row.worldLine ||
      fact.responseLine !== row.responseLine
    ) {
      throw new Error(`Pinned palace row disagrees with normalized fact at KW ${row.kingWenNumber}`);
    }
    const definitionRecord = definitionById.get(fact.id);
    if (
      definitionRecord?.labels["zh-Hant"] !== row.chinese ||
      definitionRecord.labels.en !== row.english
    ) {
      throw new Error(`Pinned identity row disagrees with normalized labels at KW ${row.kingWenNumber}`);
    }
  }
  for (const [slug, kingWenNumber] of Object.entries(PURE_HEXAGRAM_BY_TRIGRAM) as Array<[
    TrigramSlug,
    number,
  ]>) {
    const row = hexagramRows[kingWenNumber - 1]!;
    const trigram = TRIGRAMS[slug];
    const trigramDefinition = definitionById.get(canonical(`liuyao.trigram.${slug}`));
    if (
      row.binary !== `${trigram.binary}${trigram.binary}` ||
      row.chinese !== trigram.chinese ||
      row.english !== trigram.english ||
      trigramDefinition?.labels["zh-Hant"] !== row.chinese ||
      trigramDefinition.labels.en !== row.english
    ) {
      throw new Error(`Pinned pure-hexagram row disagrees with trigram identity for ${slug}`);
    }
  }

  const najiaRows = sources.najiaBranches
    .split("\n")
    .map(markdownCells)
    .filter((cells) => cells.length === 7 && cells[0]!.startsWith("**"))
    .map((cells) => {
      const trigramChinese = cells[0]!.replaceAll("**", "").split(/\s+/u)[0]!;
      const trigramSlug = trigramSlugFromChinese(trigramChinese, "rules/najia-branches.md:Najia table");
      const branches = cells.slice(1).map((cell, offset) => {
        const match = cell.match(/^\S+\s+([a-z]+)\s+\(([^)]+)\)$/u);
        if (!match) throw new Error(`Invalid pinned Najia cell for ${trigramSlug} line ${offset + 1}`);
        const branch = match[1]!;
        const pinnedElement = Object.hasOwn(ELEMENT_BY_PINNED_CHINESE, match[2]!)
          ? ELEMENT_BY_PINNED_CHINESE[match[2]!]
          : undefined;
        const assignment = imported.najiaByTrigram[`liuyao.trigram.${trigramSlug}`]?.[offset];
        if (
          pinnedElement === undefined ||
          assignment?.branchId !== `common.branch.${branch}` ||
          assignment.elementId !== `common.element.${pinnedElement}` ||
          assignment.stemId !== null
        ) {
          throw new Error(`Pinned Najia row disagrees with normalized assignment for ${trigramSlug} line ${offset + 1}`);
        }
        return branch;
      });
      return { trigramSlug, branches };
    });
  if (najiaRows.length !== 8) {
    throw new Error(`Expected 8 pinned Najia rows, received ${najiaRows.length}`);
  }

  const tablesRoot = asObject(JSON.parse(sources.tablesJson) as unknown, "tables.json");
  const relativeRules = asObject(tablesRoot.six_relative_rule, "tables.json#/six_relative_rule");
  const relationRows = sources.sixRelations
    .split("\n")
    .map(markdownCells)
    .filter((cells) => cells.length === 3 && Object.keys(RELATION_RULE_BY_PINNED_CHINESE).some(
      (prefix) => cells[0]!.startsWith(prefix),
    ))
    .map((cells) => {
      const pinnedChineseRule = Object.keys(RELATION_RULE_BY_PINNED_CHINESE).find(
        (prefix) => cells[0]!.startsWith(prefix),
      )!;
      const rule = RELATION_RULE_BY_PINNED_CHINESE[pinnedChineseRule]!;
      const labelMatch = cells[2]!.replaceAll("**", "").match(/^(\S+)\s+([a-z-]+)$/u);
      if (!labelMatch) throw new Error(`Invalid pinned six-relative row for ${rule}`);
      const upstreamValue = labelMatch[2]!.replaceAll("-", "_");
      if (relativeRules[rule] !== upstreamValue) {
        throw new Error(`Pinned six-relative row disagrees with tables.json for ${rule}`);
      }
      const normalizedSlug = Object.hasOwn(RELATION_SLUGS, upstreamValue)
        ? RELATION_SLUGS[upstreamValue]
        : undefined;
      const normalizedLabels = normalizedSlug !== undefined && Object.hasOwn(RELATION_LABELS, normalizedSlug)
        ? RELATION_LABELS[normalizedSlug]
        : undefined;
      const normalizedChinese = labelMatch[1]!.replaceAll("孙", "孫").replaceAll("财", "財");
      if (
        normalizedSlug === undefined ||
        normalizedLabels?.[0] !== normalizedChinese ||
        definitionById.get(canonical(`liuyao.relation.${normalizedSlug}`))?.labels.en !== normalizedLabels[1]
      ) {
        throw new Error(`Pinned six-relative labels disagree with normalization for ${rule}`);
      }
      return { rule, upstreamValue };
    });
  if (relationRows.length !== 5) {
    throw new Error(`Expected 5 pinned six-relative rows, received ${relationRows.length}`);
  }

  return { hexagramRows, najiaRows, relationRows };
}

function recursivelySortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(recursivelySortKeys);
  if (typeof value !== "object" || value === null) return value;
  assertNoDangerousKeys(value, "generated artifact");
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
  validateImportedStaticData(data);
  const definitionsOfKind = (...kinds: string[]) =>
    data.definitions.filter((record) => kinds.includes(record.kind));
  const runtimeData = {
    sourceId: data.sourceId,
    revision: data.revision,
    auditStatus: data.auditStatus,
    provenance: [
      sourceRef(
        "tables.json",
        "Pinned unaudited YiGram machine tables for palace, generation, Shi/Ying, branches, elements, and relations; heavenly stems are absent and remain null.",
      ),
      sourceRef(
        "rules/najia-branches.md:Najia branch assignment; Earthly branch → element",
        "Pinned human-reviewable Najia branch and branch-element tables; heavenly stems are not published.",
      ),
      sourceRef(
        "rules/palace-and-generation.md:KW 1-64; Generation index → shi / ying",
        "Pinned supplemental source for all King Wen identities, bottom-up binaries, palace/generation assignments, and Shi/Ying positions.",
      ),
    ],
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
    "  readonly stemId: CanonicalId | null;",
    "  readonly branchId: CanonicalId;",
    "  readonly elementId: CanonicalId;",
    "}",
    "",
    "export interface LiuyaoStaticTables {",
    `  readonly sourceId: "${SOURCE_ID}";`,
    `  readonly revision: "${REVISION}";`,
    `  readonly auditStatus: "${AUDIT_STATUS}";`,
    "  readonly provenance: readonly Readonly<SourceRef>[];",
    "  readonly hexagrams: readonly Readonly<HexagramFact>[];",
    "  readonly najiaByTrigram: Readonly<Record<string, readonly LiuyaoStaticNajiaAssignment[]>>;",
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
    `const generatedLiuyaoStaticTables = ${stableRuntimeJson} as unknown as LiuyaoStaticTables;`,
    "",
    "export const liuyaoStaticTables = deepFreeze(generatedLiuyaoStaticTables);",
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

function loadPinnedSources(rootDir: string): PinnedYigramSources {
  return Object.fromEntries(
    Object.entries(PINNED_SOURCE_FILES).map(([key, filename]) => [
      key,
      readFileSync(join(rootDir, filename), "utf8"),
    ]),
  ) as unknown as PinnedYigramSources;
}

function runCli(args: string[]): void {
  if (args.length !== 1 || (args[0] !== "--write" && args[0] !== "--check")) {
    throw new Error("Usage: tsx scripts/import-yigram-tables.ts --write|--check");
  }
  const rootDir = process.cwd();
  const pinnedSources = loadPinnedSources(rootDir);
  validatePinnedYigramSources(pinnedSources);
  const rendered = renderYigramArtifacts(
    importYigramTables(JSON.parse(pinnedSources.tablesJson) as unknown),
  );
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

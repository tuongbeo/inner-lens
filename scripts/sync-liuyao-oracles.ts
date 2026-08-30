import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { join, resolve } from "node:path";
import { parse as parseYaml } from "yaml";

import { LiuyaoCalculator } from "../src/calculators/liuyao-calculator.js";
import { liuyaoStaticTables } from "../src/calculators/liuyao/generated/static-tables.js";
import type { LiuyaoReading } from "../src/calculators/liuyao/types.js";
import type { LiuyaoLineValue } from "../src/core/contracts.js";

export const YAOMANCY_SOURCE_ID = "yaomancy-liuyao-engine" as const;
export const BOPO_SOURCE_ID = "bopo-najia" as const;

export const ORACLE_PROVENANCE = Object.freeze({
  [YAOMANCY_SOURCE_ID]: Object.freeze({
    sourceId: YAOMANCY_SOURCE_ID,
    revision: "53291663a4c733c4cbdfa174a8d3075475c07fd3",
    generatedAt: "2026-06-29T21:52:01.000Z",
  }),
  [BOPO_SOURCE_ID]: Object.freeze({
    sourceId: BOPO_SOURCE_ID,
    revision: "9cf119169d7eb8e48febc05274aebf3f7106d647",
    generatedAt: "2023-05-07T08:29:08.000Z",
  }),
});

export const ORACLE_DEPENDENCY_PINS = Object.freeze([
  "sxtwl==2.0.7",
  "arrow==1.2.3",
  "click==8.1.3",
  "jinja2==3.1.2",
  "lunar-python==1.3.2",
  "markupsafe==2.1.2",
  "python-dateutil==2.8.2",
  "six==1.16.0",
]);

export type OracleSourceId = keyof typeof ORACLE_PROVENANCE;
export type OracleFactSubset =
  | "primary"
  | "lines"
  | "changed"
  | "ganzhi"
  | "spirits"
  | "strength";

export interface LiuyaoOracleCase {
  readonly caseId: string;
  readonly kind: "static" | "landmark";
  readonly description: string;
  readonly lines: readonly [number, number, number, number, number, number];
  readonly movingPositions: readonly number[];
  readonly castAt?: string;
  readonly timezone?: string;
  readonly coverage: readonly string[];
  readonly oracleFactSubsets: Readonly<Record<OracleSourceId, readonly OracleFactSubset[]>>;
}

interface NormalizedPrimaryFacts {
  binary: string;
  hexagramId: string;
  palaceId: string;
  palaceElementId: string;
  generationId: string;
  worldLine: number;
  responseLine: number;
}

interface NormalizedLineFacts {
  position: number;
  polarityId: string;
  stemId: string;
  branchId: string;
  elementId: string;
  relationId: string;
  roleIds: string[];
  spiritId?: string;
  stateIds?: string[];
}

interface NormalizedChangedLineFacts {
  position: number;
  polarityId: string;
  stemId: string;
  branchId: string;
  elementId: string;
  relationId: string;
}

export interface NormalizedOracleFacts {
  primary: NormalizedPrimaryFacts;
  lines: NormalizedLineFacts[];
  changed?: {
    binary: string;
    hexagramId: string;
    lines: NormalizedChangedLineFacts[];
  };
  ganzhi?: {
    year: { stemId: string; branchId: string };
    month: { stemId: string; branchId: string };
    day: { stemId: string; branchId: string };
    hour: { stemId: string; branchId: string };
    voidBranchIds: [string, string];
  };
}

export interface OracleFixtureEntry {
  sourceId: OracleSourceId;
  revision: string;
  generatedAt: string;
  caseId: string;
  factSubset: OracleFactSubset[];
  factsHash: string;
  facts: NormalizedOracleFacts;
}

const BASE_SUBSETS = Object.freeze(["primary", "lines"] as const);
const MOVING_SUBSETS = Object.freeze(["primary", "lines", "changed"] as const);
const YAOMANCY_TIME_SUBSETS = Object.freeze([
  "primary",
  "lines",
  "ganzhi",
  "spirits",
  "strength",
] as const);
const BOPO_TIME_SUBSETS = Object.freeze([
  "primary",
  "lines",
  "ganzhi",
  "spirits",
] as const);

function compareText(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function valuesForBinary(binary: string): [number, number, number, number, number, number] {
  if (!/^[01]{6}$/u.test(binary)) throw new Error(`Invalid six-line binary: ${binary}`);
  return binary.split("").map((bit) => bit === "1" ? 7 : 8) as [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
}

function movingCase(input: {
  caseId: string;
  position: number;
  binary: string;
  relationCoverage: string;
  dispute?: boolean;
}): LiuyaoOracleCase {
  const lines = valuesForBinary(input.binary);
  lines[input.position - 1] = input.binary[input.position - 1] === "1" ? 9 : 6;
  return {
    caseId: input.caseId,
    kind: "landmark",
    description: `Single moving line at bottom-to-top position ${input.position} covering ${input.relationCoverage}`,
    lines,
    movingPositions: [input.position],
    coverage: [
      "changed-relations",
      `changed-relation-${input.relationCoverage}`,
      `moving-position-${input.position}`,
      ...(input.dispute ? ["changed-relation-dispute"] : []),
    ],
    oracleFactSubsets: {
      [BOPO_SOURCE_ID]: MOVING_SUBSETS,
      [YAOMANCY_SOURCE_ID]: MOVING_SUBSETS,
    },
  };
}

const SPIRIT_DATES = [
  "2026-06-29",
  "2026-06-30",
  "2026-07-01",
  "2026-07-02",
  "2026-07-03",
  "2026-07-04",
  "2026-07-05",
  "2026-07-06",
  "2026-07-07",
  "2026-07-08",
] as const;

const VOID_DATES = [
  ["zi-chou", "2026-02-19"],
  ["yin-mao", "2026-01-30"],
  ["chen-si", "2026-01-20"],
  ["wu-wei", "2026-01-10"],
  ["shen-you", "2026-03-01"],
  ["xu-hai", "2026-02-09"],
] as const;

function timeCase(input: {
  caseId: string;
  description: string;
  date: string;
  binary: string;
  coverage: readonly string[];
}): LiuyaoOracleCase {
  return {
    caseId: input.caseId,
    kind: "landmark",
    description: input.description,
    lines: valuesForBinary(input.binary),
    movingPositions: [],
    castAt: `${input.date}T14:30:00+08:00`,
    timezone: "Asia/Shanghai",
    coverage: [...input.coverage],
    oracleFactSubsets: {
      [BOPO_SOURCE_ID]: BOPO_TIME_SUBSETS,
      [YAOMANCY_SOURCE_ID]: YAOMANCY_TIME_SUBSETS,
    },
  };
}

/** Build the checked-in, deterministic corpus without clocks, randomness, or I/O. */
export function buildExpectedCases(): LiuyaoOracleCase[] {
  const staticCases = Array.from({ length: 64 }, (_, value): LiuyaoOracleCase => {
    const binary = value.toString(2).padStart(6, "0");
    return {
      caseId: `static-${binary}`,
      kind: "static",
      description: `Static bottom-to-top hexagram ${binary}`,
      lines: valuesForBinary(binary),
      movingPositions: [],
      coverage: ["all-64-static", `binary-${binary}`],
      oracleFactSubsets: {
        [BOPO_SOURCE_ID]: BASE_SUBSETS,
        [YAOMANCY_SOURCE_ID]: BASE_SUBSETS,
      },
    };
  });

  const movingCases = [
    movingCase({ caseId: "landmark-moving-1", position: 1, binary: "000000", relationCoverage: "wealth" }),
    movingCase({ caseId: "landmark-moving-2", position: 2, binary: "010100", relationCoverage: "offspring" }),
    movingCase({ caseId: "landmark-moving-3", position: 3, binary: "000110", relationCoverage: "siblings" }),
    movingCase({ caseId: "landmark-moving-4", position: 4, binary: "000101", relationCoverage: "parents" }),
    movingCase({ caseId: "landmark-moving-5", position: 5, binary: "000001", relationCoverage: "official-ghost" }),
    movingCase({ caseId: "landmark-moving-6", position: 6, binary: "100101", relationCoverage: "wealth" }),
    movingCase({
      caseId: "landmark-dispute-qian-moving-2",
      position: 2,
      binary: "111111",
      relationCoverage: "parents",
      dispute: true,
    }),
    movingCase({
      caseId: "landmark-dispute-qian-moving-3",
      position: 3,
      binary: "111111",
      relationCoverage: "parents",
      dispute: true,
    }),
    movingCase({
      caseId: "landmark-dispute-qian-moving-4",
      position: 4,
      binary: "111111",
      relationCoverage: "parents",
      dispute: true,
    }),
    movingCase({
      caseId: "landmark-dispute-qian-moving-6",
      position: 6,
      binary: "111111",
      relationCoverage: "parents",
      dispute: true,
    }),
  ];
  const spiritCases = SPIRIT_DATES.map((date, offset) => timeCase({
    caseId: `landmark-spirit-${String(offset + 1).padStart(2, "0")}`,
    description: `Consecutive-day Ganzhi and Six-Spirit landmark ${offset + 1}`,
    date,
    binary: (offset * 5).toString(2).padStart(6, "0"),
    coverage: ["ganzhi", "six-spirits", "strength-boundaries"],
  }));
  const voidCases = VOID_DATES.map(([pair, date], offset) => timeCase({
    caseId: `landmark-void-${pair}`,
    description: `Jia-day void-pair and strength landmark for ${pair}`,
    date,
    binary: ((offset * 9 + 7) % 64).toString(2).padStart(6, "0"),
    coverage: ["ganzhi", "six-spirits", `void-pair-${pair}`, "strength-boundaries"],
  }));

  return [...staticCases, ...movingCases, ...spiritCases, ...voidCases]
    .sort((left, right) => compareText(left.caseId, right.caseId));
}

type PlainRecord = Record<string, unknown>;

const HEXAGRAM_BY_BINARY = new Map(
  liuyaoStaticTables.hexagrams.map((hexagram) => [hexagram.binary, hexagram] as const),
);

const STEM_IDS: Readonly<Record<string, string>> = Object.freeze({
  甲: "common.stem.jia",
  乙: "common.stem.yi",
  丙: "common.stem.bing",
  丁: "common.stem.ding",
  戊: "common.stem.wu",
  己: "common.stem.ji",
  庚: "common.stem.geng",
  辛: "common.stem.xin",
  壬: "common.stem.ren",
  癸: "common.stem.gui",
});

const BRANCH_IDS: Readonly<Record<string, string>> = Object.freeze({
  子: "common.branch.zi",
  丑: "common.branch.chou",
  寅: "common.branch.yin",
  卯: "common.branch.mao",
  辰: "common.branch.chen",
  巳: "common.branch.si",
  午: "common.branch.wu",
  未: "common.branch.wei",
  申: "common.branch.shen",
  酉: "common.branch.you",
  戌: "common.branch.xu",
  亥: "common.branch.hai",
});

const ELEMENT_IDS: Readonly<Record<string, string>> = Object.freeze({
  木: "common.element.wood",
  火: "common.element.fire",
  土: "common.element.earth",
  金: "common.element.metal",
  水: "common.element.water",
});

const PALACE_IDS: Readonly<Record<string, string>> = Object.freeze({
  乾: "liuyao.palace.qian",
  兑: "liuyao.palace.dui",
  兌: "liuyao.palace.dui",
  离: "liuyao.palace.li",
  離: "liuyao.palace.li",
  震: "liuyao.palace.zhen",
  巽: "liuyao.palace.xun",
  坎: "liuyao.palace.kan",
  艮: "liuyao.palace.gen",
  坤: "liuyao.palace.kun",
});

const GENERATION_IDS: Readonly<Record<string, string>> = Object.freeze({
  本宫: "liuyao.generation.native",
  一世: "liuyao.generation.first-generation",
  二世: "liuyao.generation.second-generation",
  三世: "liuyao.generation.third-generation",
  四世: "liuyao.generation.fourth-generation",
  五世: "liuyao.generation.fifth-generation",
  游魂: "liuyao.generation.wandering-soul",
  归魂: "liuyao.generation.returning-soul",
});

const RELATION_IDS: Readonly<Record<string, string>> = Object.freeze({
  父母: "liuyao.relation.parents",
  兄弟: "liuyao.relation.siblings",
  子孙: "liuyao.relation.offspring",
  子孫: "liuyao.relation.offspring",
  妻财: "liuyao.relation.wealth",
  妻財: "liuyao.relation.wealth",
  官鬼: "liuyao.relation.official-ghost",
});

const SPIRIT_IDS: Readonly<Record<string, string>> = Object.freeze({
  青龙: "liuyao.spirit.qinglong",
  青龍: "liuyao.spirit.qinglong",
  朱雀: "liuyao.spirit.zhuque",
  勾陈: "liuyao.spirit.gouchen",
  勾陳: "liuyao.spirit.gouchen",
  螣蛇: "liuyao.spirit.tengshe",
  腾蛇: "liuyao.spirit.tengshe",
  白虎: "liuyao.spirit.baihu",
  玄武: "liuyao.spirit.xuanwu",
});

const STATE_IDS = Object.freeze({
  monthSupported: "liuyao.state.month-supported",
  monthBroken: "liuyao.state.month-broken",
  daySupported: "liuyao.state.day-supported",
  dayClashed: "liuyao.state.day-clashed",
  void: "liuyao.state.void",
});

function ownRecord(value: unknown, label: string, keys: readonly string[]): PlainRecord {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`${label} must be a plain object`);
  }
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) {
    throw new Error(`${label} must not inherit fields`);
  }
  const ownKeys = Reflect.ownKeys(value);
  if (ownKeys.some((key) => typeof key !== "string")) {
    throw new Error(`${label} must not contain symbol keys`);
  }
  const actual = ownKeys as string[];
  const missing = keys.filter((key) => !actual.includes(key));
  const unknown = actual.filter((key) => !keys.includes(key));
  if (missing.length > 0 || unknown.length > 0) {
    throw new Error(`${label} fields are invalid (missing: ${missing.join(",") || "none"}; unknown: ${unknown.join(",") || "none"})`);
  }
  for (const key of actual) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !("value" in descriptor)) {
      throw new Error(`${label}.${key} must be a data field, not an accessor`);
    }
  }
  return value as PlainRecord;
}

function field(record: PlainRecord, key: string, label: string): unknown {
  const descriptor = Object.getOwnPropertyDescriptor(record, key);
  if (!descriptor || !("value" in descriptor)) {
    throw new Error(`${label}.${key} must be an own data field`);
  }
  return descriptor.value;
}

function strictArray(value: unknown, label: string, length?: number): unknown[] {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) {
    throw new Error(`${label} must be a plain array`);
  }
  if (length !== undefined && value.length !== length) {
    throw new Error(`${label} must contain exactly ${length} entries`);
  }
  const expectedKeys = Array.from({ length: value.length }, (_, index) => String(index));
  const actualKeys = Reflect.ownKeys(value).filter((key) => key !== "length");
  if (actualKeys.some((key) => typeof key !== "string")
    || actualKeys.length !== expectedKeys.length
    || expectedKeys.some((key) => !actualKeys.includes(key))) {
    throw new Error(`${label} must be dense and contain no custom fields`);
  }
  return expectedKeys.map((key) => {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !("value" in descriptor)) {
      throw new Error(`${label}[${key}] must be a data field, not an accessor`);
    }
    return descriptor.value;
  });
}

function stringValue(value: unknown, label: string): string {
  if (typeof value !== "string" || value.length === 0) throw new Error(`${label} must be a non-empty string`);
  return value;
}

function integerValue(value: unknown, label: string, minimum: number, maximum: number): number {
  if (!Number.isInteger(value) || (value as number) < minimum || (value as number) > maximum) {
    throw new Error(`${label} must be an integer from ${minimum} through ${maximum}`);
  }
  return value as number;
}

function nullableString(value: unknown, label: string): string | null {
  return value === null ? null : stringValue(value, label);
}

function mapped(value: unknown, map: Readonly<Record<string, string>>, label: string): string {
  const raw = stringValue(value, label);
  const normalized = map[raw];
  if (!normalized) throw new Error(`${label} has unsupported value ${raw}`);
  return normalized;
}

function stableValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stableValue);
  if (typeof value !== "object" || value === null) return value;
  return Object.fromEntries(
    Object.entries(value as PlainRecord)
      .sort(([left], [right]) => compareText(left, right))
      .map(([key, child]) => [key, stableValue(child)]),
  );
}

export function stableJson(value: unknown): string {
  return `${JSON.stringify(stableValue(value), null, 2)}\n`;
}

function sha256(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(stableValue(value))).digest("hex");
}

function canonicalPillar(value: unknown, label: string): { stemId: string; branchId: string } {
  const raw = stringValue(value, label);
  const characters = Array.from(raw);
  if (characters.length !== 2) throw new Error(`${label} must contain one stem and one branch`);
  return {
    stemId: mapped(characters[0], STEM_IDS, `${label}.stem`),
    branchId: mapped(characters[1], BRANCH_IDS, `${label}.branch`),
  };
}

function normalizePrimaryLine(value: unknown, offset: number, includeSpirit: boolean): NormalizedLineFacts {
  const label = `primary.lines[${offset}]`;
  const raw = ownRecord(value, label, [
    "position",
    "yinYang",
    "gan",
    "zhi",
    "wuxing",
    "liuqin",
    "liushen",
    "shiying",
  ]);
  const position = integerValue(field(raw, "position", label), `${label}.position`, 1, 6);
  if (position !== offset + 1) throw new Error(`${label}.position is not bottom-to-top sorted`);
  const yinYang = stringValue(field(raw, "yinYang", label), `${label}.yinYang`);
  if (yinYang !== "阴" && yinYang !== "阳") throw new Error(`${label}.yinYang is unsupported`);
  const shiying = nullableString(field(raw, "shiying", label), `${label}.shiying`);
  if (shiying !== null && shiying !== "世" && shiying !== "应" && shiying !== "應") {
    throw new Error(`${label}.shiying is unsupported`);
  }
  const roleIds = shiying === null
    ? []
    : [shiying === "世" ? "liuyao.role.world" : "liuyao.role.response"];
  const normalized: NormalizedLineFacts = {
    position,
    polarityId: yinYang === "阳" ? "liuyao.polarity.yang" : "liuyao.polarity.yin",
    stemId: mapped(field(raw, "gan", label), STEM_IDS, `${label}.gan`),
    branchId: mapped(field(raw, "zhi", label), BRANCH_IDS, `${label}.zhi`),
    elementId: mapped(field(raw, "wuxing", label), ELEMENT_IDS, `${label}.wuxing`),
    relationId: mapped(field(raw, "liuqin", label), RELATION_IDS, `${label}.liuqin`),
    roleIds,
  };
  const spiritId = mapped(field(raw, "liushen", label), SPIRIT_IDS, `${label}.liushen`);
  if (includeSpirit) normalized.spiritId = spiritId;
  return normalized;
}

function normalizeChangedLine(value: unknown, offset: number): NormalizedChangedLineFacts {
  const label = `changed.lines[${offset}]`;
  const raw = ownRecord(value, label, ["position", "yinYang", "gan", "zhi", "wuxing", "liuqin"]);
  const position = integerValue(field(raw, "position", label), `${label}.position`, 1, 6);
  if (position !== offset + 1) throw new Error(`${label}.position is not bottom-to-top sorted`);
  const yinYang = stringValue(field(raw, "yinYang", label), `${label}.yinYang`);
  if (yinYang !== "阴" && yinYang !== "阳") throw new Error(`${label}.yinYang is unsupported`);
  return {
    position,
    polarityId: yinYang === "阳" ? "liuyao.polarity.yang" : "liuyao.polarity.yin",
    stemId: mapped(field(raw, "gan", label), STEM_IDS, `${label}.gan`),
    branchId: mapped(field(raw, "zhi", label), BRANCH_IDS, `${label}.zhi`),
    elementId: mapped(field(raw, "wuxing", label), ELEMENT_IDS, `${label}.wuxing`),
    relationId: mapped(field(raw, "liuqin", label), RELATION_IDS, `${label}.liuqin`),
  };
}

function normalizeStrength(value: unknown, lines: NormalizedLineFacts[]): void {
  const rows = strictArray(value, "strength", 6);
  for (const [offset, rowValue] of rows.entries()) {
    const label = `strength[${offset}]`;
    const row = ownRecord(rowValue, label, [
      "position",
      "monthSupported",
      "monthBroken",
      "daySupported",
      "dayClashed",
      "void",
    ]);
    const position = integerValue(field(row, "position", label), `${label}.position`, 1, 6);
    if (position !== offset + 1) throw new Error(`${label}.position is not bottom-to-top sorted`);
    const stateIds: string[] = [];
    for (const [key, stateId] of Object.entries(STATE_IDS)) {
      const flag = field(row, key, label);
      if (typeof flag !== "boolean") throw new Error(`${label}.${key} must be boolean`);
      if (flag) stateIds.push(stateId);
    }
    lines[offset]!.stateIds = stateIds;
  }
}

function normalizeOracleEntry(
  rawValue: unknown,
  testCase: LiuyaoOracleCase,
  sourceId: OracleSourceId,
): OracleFixtureEntry {
  const raw = ownRecord(rawValue, `${sourceId} raw entry`, [
    "caseId",
    "primary",
    "changed",
    "ganzhi",
    "strength",
  ]);
  const caseId = stringValue(field(raw, "caseId", sourceId), `${sourceId}.caseId`);
  if (caseId !== testCase.caseId) throw new Error(`${sourceId} caseId does not match ${testCase.caseId}`);
  const factSubset = [...testCase.oracleFactSubsets[sourceId]];
  const includeSpirit = factSubset.includes("spirits");
  const includeStrength = factSubset.includes("strength");

  const primary = ownRecord(field(raw, "primary", sourceId), `${sourceId}.primary`, [
    "bits",
    "name",
    "palace",
    "palaceWuxing",
    "guaType",
    "worldLine",
    "responseLine",
    "lines",
  ]);
  const binary = stringValue(field(primary, "bits", "primary"), "primary.bits");
  if (!/^[01]{6}$/u.test(binary)) throw new Error("primary.bits must be a six-line binary");
  stringValue(field(primary, "name", "primary"), "primary.name");
  const hexagram = HEXAGRAM_BY_BINARY.get(binary);
  if (!hexagram) throw new Error(`Unknown primary binary ${binary}`);
  const primaryFacts: NormalizedPrimaryFacts = {
    binary,
    hexagramId: hexagram.id,
    palaceId: mapped(field(primary, "palace", "primary"), PALACE_IDS, "primary.palace"),
    palaceElementId: mapped(field(primary, "palaceWuxing", "primary"), ELEMENT_IDS, "primary.palaceWuxing"),
    generationId: mapped(field(primary, "guaType", "primary"), GENERATION_IDS, "primary.guaType"),
    worldLine: integerValue(field(primary, "worldLine", "primary"), "primary.worldLine", 1, 6),
    responseLine: integerValue(field(primary, "responseLine", "primary"), "primary.responseLine", 1, 6),
  };
  const lines = strictArray(field(primary, "lines", "primary"), "primary.lines", 6)
    .map((line, offset) => normalizePrimaryLine(line, offset, includeSpirit));

  const roleWorld = lines.find((line) => line.roleIds.includes("liuyao.role.world"))?.position;
  const roleResponse = lines.find((line) => line.roleIds.includes("liuyao.role.response"))?.position;
  if (roleWorld !== primaryFacts.worldLine || roleResponse !== primaryFacts.responseLine) {
    throw new Error(`${sourceId} primary roles disagree with world/response positions`);
  }

  if (includeStrength) {
    normalizeStrength(field(raw, "strength", sourceId), lines);
  } else if (field(raw, "strength", sourceId) !== null) {
    throw new Error(`${sourceId} supplied strength outside its applicable fact subset`);
  }

  const facts: NormalizedOracleFacts = { primary: primaryFacts, lines };
  const changedValue = field(raw, "changed", sourceId);
  if (factSubset.includes("changed")) {
    const changed = ownRecord(changedValue, `${sourceId}.changed`, ["bits", "name", "lines"]);
    const changedBinary = stringValue(field(changed, "bits", "changed"), "changed.bits");
    if (!/^[01]{6}$/u.test(changedBinary)) throw new Error("changed.bits must be a six-line binary");
    stringValue(field(changed, "name", "changed"), "changed.name");
    const changedHexagram = HEXAGRAM_BY_BINARY.get(changedBinary);
    if (!changedHexagram) throw new Error(`Unknown changed binary ${changedBinary}`);
    const allChangedLines = strictArray(field(changed, "lines", "changed"), "changed.lines", 6)
      .map(normalizeChangedLine);
    facts.changed = {
      binary: changedBinary,
      hexagramId: changedHexagram.id,
      lines: testCase.movingPositions.map((position) => allChangedLines[position - 1]!),
    };
  } else if (changedValue !== null) {
    throw new Error(`${sourceId} supplied changed facts outside its applicable fact subset`);
  }

  const ganzhiValue = field(raw, "ganzhi", sourceId);
  if (factSubset.includes("ganzhi")) {
    const ganzhi = ownRecord(ganzhiValue, `${sourceId}.ganzhi`, [
      "year",
      "month",
      "day",
      "hour",
      "voidBranches",
    ]);
    const voidBranches = strictArray(field(ganzhi, "voidBranches", "ganzhi"), "ganzhi.voidBranches", 2)
      .map((branch, index) => mapped(branch, BRANCH_IDS, `ganzhi.voidBranches[${index}]`));
    facts.ganzhi = {
      year: canonicalPillar(field(ganzhi, "year", "ganzhi"), "ganzhi.year"),
      month: canonicalPillar(field(ganzhi, "month", "ganzhi"), "ganzhi.month"),
      day: canonicalPillar(field(ganzhi, "day", "ganzhi"), "ganzhi.day"),
      hour: canonicalPillar(field(ganzhi, "hour", "ganzhi"), "ganzhi.hour"),
      voidBranchIds: voidBranches as [string, string],
    };
  } else if (ganzhiValue !== null) {
    throw new Error(`${sourceId} supplied Ganzhi outside its applicable fact subset`);
  }

  const expectedBinary = testCase.lines.map((value) => value === 7 || value === 9 ? "1" : "0").join("");
  if (binary !== expectedBinary) throw new Error(`${sourceId} primary binary does not match case input`);

  const provenance = ORACLE_PROVENANCE[sourceId];
  return {
    sourceId,
    revision: provenance.revision,
    generatedAt: provenance.generatedAt,
    caseId,
    factSubset,
    factsHash: sha256(facts),
    facts,
  };
}

/** Normalize one strict Yaomancy extractor record without reading accessors or mutating input. */
export function normalizeYaomancy(raw: unknown, testCase: LiuyaoOracleCase): OracleFixtureEntry {
  return normalizeOracleEntry(raw, validateOracleCase(testCase), YAOMANCY_SOURCE_ID);
}

/** Normalize one strict Bopo extractor record without reading accessors or mutating input. */
export function normalizeBopo(raw: unknown, testCase: LiuyaoOracleCase): OracleFixtureEntry {
  return normalizeOracleEntry(raw, validateOracleCase(testCase), BOPO_SOURCE_ID);
}

export interface OracleFixtureDocument {
  schemaVersion: "inner-lens.liuyao-oracle-fixture.v1";
  sourceId: OracleSourceId;
  revision: string;
  generatedAt: string;
  casesHash: string;
  fixtureHash: string;
  extractor: {
    mode: "detached-pinned-upstream-python";
    python: "3.11";
    dependencyPins: string[];
    entrypoints: string[];
    limitation: string;
  };
  entries: OracleFixtureEntry[];
}

export interface OracleDifference {
  caseId: string;
  field: string;
  innerLens: unknown;
  yaomancy: unknown;
  bopo: unknown;
  sourceNotes: {
    innerLens: string;
    yaomancy: string;
    bopo: string;
  };
  resolutionStatus: "unresolved" | "resolved";
}

export interface StoredOracleDispute extends OracleDifference {
  resolutionRationale: string;
  innerLensTest: string;
}

function strictJsonValue(value: unknown, label: string): unknown {
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (Array.isArray(value)) {
    return strictArray(value, label).map((entry, index) => strictJsonValue(entry, `${label}[${index}]`));
  }
  if (typeof value === "object" && value !== null) {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) throw new Error(`${label} must be plain JSON`);
    const keys = Reflect.ownKeys(value);
    if (keys.some((key) => typeof key !== "string")) throw new Error(`${label} contains a symbol key`);
    const result: PlainRecord = {};
    for (const key of keys as string[]) {
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor || !("value" in descriptor)) throw new Error(`${label}.${key} must not be an accessor`);
      result[key] = strictJsonValue(descriptor.value, `${label}.${key}`);
    }
    return result;
  }
  throw new Error(`${label} is not a JSON value`);
}

export function validateDisputes(value: unknown): StoredOracleDispute[] {
  const rows = strictArray(value, "disputes");
  const disputes = rows.map((rowValue, index): StoredOracleDispute => {
    const label = `disputes[${index}]`;
    const row = ownRecord(rowValue, label, [
      "caseId",
      "field",
      "innerLens",
      "yaomancy",
      "bopo",
      "sourceNotes",
      "resolutionStatus",
      "resolutionRationale",
      "innerLensTest",
    ]);
    const sourceNotesRaw = ownRecord(field(row, "sourceNotes", label), `${label}.sourceNotes`, [
      "innerLens",
      "yaomancy",
      "bopo",
    ]);
    const sourceNotes = {
      innerLens: stringValue(field(sourceNotesRaw, "innerLens", `${label}.sourceNotes`), `${label}.sourceNotes.innerLens`),
      yaomancy: stringValue(field(sourceNotesRaw, "yaomancy", `${label}.sourceNotes`), `${label}.sourceNotes.yaomancy`),
      bopo: stringValue(field(sourceNotesRaw, "bopo", `${label}.sourceNotes`), `${label}.sourceNotes.bopo`),
    };
    const resolutionStatus = stringValue(
      field(row, "resolutionStatus", label),
      `${label}.resolutionStatus`,
    );
    if (resolutionStatus !== "resolved" && resolutionStatus !== "unresolved") {
      throw new Error(`${label}.resolutionStatus must be resolved or unresolved`);
    }
    const resolutionRationale = field(row, "resolutionRationale", label);
    const innerLensTest = field(row, "innerLensTest", label);
    if (resolutionStatus === "resolved"
      && (typeof resolutionRationale !== "string" || resolutionRationale.length === 0
        || typeof innerLensTest !== "string" || !innerLensTest.startsWith("test/")
        || !innerLensTest.includes(":"))) {
      throw new Error(`${label} resolved dispute requires source-backed rationale and an Inner Lens behavior test`);
    }
    return {
      caseId: stringValue(field(row, "caseId", label), `${label}.caseId`),
      field: stringValue(field(row, "field", label), `${label}.field`),
      innerLens: strictJsonValue(field(row, "innerLens", label), `${label}.innerLens`),
      yaomancy: strictJsonValue(field(row, "yaomancy", label), `${label}.yaomancy`),
      bopo: strictJsonValue(field(row, "bopo", label), `${label}.bopo`),
      sourceNotes,
      resolutionStatus,
      resolutionRationale: typeof resolutionRationale === "string" ? resolutionRationale : "",
      innerLensTest: typeof innerLensTest === "string" ? innerLensTest : "",
    };
  });
  const keys = disputes.map((dispute) => `${dispute.caseId}\u0000${dispute.field}`);
  if (new Set(keys).size !== keys.length) throw new Error("Disputes must not contain duplicate case/field records");
  if (JSON.stringify(keys) !== JSON.stringify([...keys].sort())) {
    throw new Error("Disputes must be sorted by caseId and field");
  }
  return disputes;
}

export function assertDisputesResolved(disputes: readonly StoredOracleDispute[]): void {
  const unresolved = disputes.filter((dispute) => dispute.resolutionStatus !== "resolved");
  if (unresolved.length > 0) {
    throw new Error(`Liuyao oracle disputes remain unresolved: ${unresolved.map((entry) => `${entry.caseId}:${entry.field}`).join(", ")}`);
  }
}

function orderedDigest(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

function strictStrings(value: unknown, label: string): string[] {
  return strictArray(value, label).map((entry, index) => stringValue(entry, `${label}[${index}]`));
}

function normalizedPrimary(value: unknown, label: string): NormalizedPrimaryFacts {
  const raw = ownRecord(value, label, [
    "binary",
    "hexagramId",
    "palaceId",
    "palaceElementId",
    "generationId",
    "worldLine",
    "responseLine",
  ]);
  const binary = stringValue(field(raw, "binary", label), `${label}.binary`);
  if (!/^[01]{6}$/u.test(binary)) throw new Error(`${label}.binary must be a six-line binary`);
  return {
    binary,
    hexagramId: stringValue(field(raw, "hexagramId", label), `${label}.hexagramId`),
    palaceId: stringValue(field(raw, "palaceId", label), `${label}.palaceId`),
    palaceElementId: stringValue(field(raw, "palaceElementId", label), `${label}.palaceElementId`),
    generationId: stringValue(field(raw, "generationId", label), `${label}.generationId`),
    worldLine: integerValue(field(raw, "worldLine", label), `${label}.worldLine`, 1, 6),
    responseLine: integerValue(field(raw, "responseLine", label), `${label}.responseLine`, 1, 6),
  };
}

function normalizedLine(
  value: unknown,
  offset: number,
  includeSpirit: boolean,
  includeStrength: boolean,
): NormalizedLineFacts {
  const label = `facts.lines[${offset}]`;
  const keys = [
    "position",
    "polarityId",
    "stemId",
    "branchId",
    "elementId",
    "relationId",
    "roleIds",
  ];
  if (includeSpirit) keys.push("spiritId");
  if (includeStrength) keys.push("stateIds");
  const raw = ownRecord(value, label, keys);
  const position = integerValue(field(raw, "position", label), `${label}.position`, 1, 6);
  if (position !== offset + 1) throw new Error(`${label}.position is not bottom-to-top sorted`);
  const result: NormalizedLineFacts = {
    position,
    polarityId: stringValue(field(raw, "polarityId", label), `${label}.polarityId`),
    stemId: stringValue(field(raw, "stemId", label), `${label}.stemId`),
    branchId: stringValue(field(raw, "branchId", label), `${label}.branchId`),
    elementId: stringValue(field(raw, "elementId", label), `${label}.elementId`),
    relationId: stringValue(field(raw, "relationId", label), `${label}.relationId`),
    roleIds: strictStrings(field(raw, "roleIds", label), `${label}.roleIds`),
  };
  if (includeSpirit) {
    result.spiritId = stringValue(field(raw, "spiritId", label), `${label}.spiritId`);
  }
  if (includeStrength) result.stateIds = strictStrings(field(raw, "stateIds", label), `${label}.stateIds`);
  return result;
}

function normalizedChangedLine(value: unknown, index: number, expectedPosition: number): NormalizedChangedLineFacts {
  const label = `facts.changed.lines[${index}]`;
  const raw = ownRecord(value, label, [
    "position",
    "polarityId",
    "stemId",
    "branchId",
    "elementId",
    "relationId",
  ]);
  const position = integerValue(field(raw, "position", label), `${label}.position`, 1, 6);
  if (position !== expectedPosition) throw new Error(`${label}.position does not match the case moving position`);
  return {
    position,
    polarityId: stringValue(field(raw, "polarityId", label), `${label}.polarityId`),
    stemId: stringValue(field(raw, "stemId", label), `${label}.stemId`),
    branchId: stringValue(field(raw, "branchId", label), `${label}.branchId`),
    elementId: stringValue(field(raw, "elementId", label), `${label}.elementId`),
    relationId: stringValue(field(raw, "relationId", label), `${label}.relationId`),
  };
}

function normalizedPillar(value: unknown, label: string): { stemId: string; branchId: string } {
  const raw = ownRecord(value, label, ["stemId", "branchId"]);
  return {
    stemId: stringValue(field(raw, "stemId", label), `${label}.stemId`),
    branchId: stringValue(field(raw, "branchId", label), `${label}.branchId`),
  };
}

function parseNormalizedFacts(
  value: unknown,
  testCase: LiuyaoOracleCase,
  sourceId: OracleSourceId,
): NormalizedOracleFacts {
  const factSubset = testCase.oracleFactSubsets[sourceId];
  const keys = ["primary", "lines"];
  if (factSubset.includes("changed")) keys.push("changed");
  if (factSubset.includes("ganzhi")) keys.push("ganzhi");
  const raw = ownRecord(value, `${sourceId}.facts`, keys);
  const includeSpirit = factSubset.includes("spirits");
  const includeStrength = factSubset.includes("strength");
  const facts: NormalizedOracleFacts = {
    primary: normalizedPrimary(field(raw, "primary", "facts"), "facts.primary"),
    lines: strictArray(field(raw, "lines", "facts"), "facts.lines", 6)
      .map((line, offset) => normalizedLine(line, offset, includeSpirit, includeStrength)),
  };
  if (factSubset.includes("changed")) {
    const changed = ownRecord(field(raw, "changed", "facts"), "facts.changed", [
      "binary",
      "hexagramId",
      "lines",
    ]);
    const changedBinary = stringValue(field(changed, "binary", "facts.changed"), "facts.changed.binary");
    if (!/^[01]{6}$/u.test(changedBinary)) throw new Error("facts.changed.binary must be a six-line binary");
    facts.changed = {
      binary: changedBinary,
      hexagramId: stringValue(field(changed, "hexagramId", "facts.changed"), "facts.changed.hexagramId"),
      lines: strictArray(
        field(changed, "lines", "facts.changed"),
        "facts.changed.lines",
        testCase.movingPositions.length,
      ).map((line, index) => normalizedChangedLine(line, index, testCase.movingPositions[index]!)),
    };
  }
  if (factSubset.includes("ganzhi")) {
    const ganzhi = ownRecord(field(raw, "ganzhi", "facts"), "facts.ganzhi", [
      "year",
      "month",
      "day",
      "hour",
      "voidBranchIds",
    ]);
    const voidBranchIds = strictStrings(
      field(ganzhi, "voidBranchIds", "facts.ganzhi"),
      "facts.ganzhi.voidBranchIds",
    );
    if (voidBranchIds.length !== 2) throw new Error("facts.ganzhi.voidBranchIds must contain two branches");
    facts.ganzhi = {
      year: normalizedPillar(field(ganzhi, "year", "facts.ganzhi"), "facts.ganzhi.year"),
      month: normalizedPillar(field(ganzhi, "month", "facts.ganzhi"), "facts.ganzhi.month"),
      day: normalizedPillar(field(ganzhi, "day", "facts.ganzhi"), "facts.ganzhi.day"),
      hour: normalizedPillar(field(ganzhi, "hour", "facts.ganzhi"), "facts.ganzhi.hour"),
      voidBranchIds: voidBranchIds as [string, string],
    };
  }
  return facts;
}

function expectedExtractor(sourceId: OracleSourceId): OracleFixtureDocument["extractor"] {
  return sourceId === YAOMANCY_SOURCE_ID
    ? {
        mode: "detached-pinned-upstream-python",
        python: "3.11",
        dependencyPins: [...ORACLE_DEPENDENCY_PINS],
        entrypoints: ["compute_four_pillars", "cast_chart", "build_reading"],
        limitation: "Strength markers use the pinned force_entry and structured build_reading flags; exact solar-term values remain source-specific.",
      }
    : {
        mode: "detached-pinned-upstream-python",
        python: "3.11",
        dependencyPins: [...ORACLE_DEPENDENCY_PINS],
        entrypoints: ["Najia.compile"],
        limitation: "Bopo does not publish per-line strength markers; changed-line relations are emitted from its primary-palace compiler behavior.",
      };
}

function parseFixtureEntry(
  value: unknown,
  testCase: LiuyaoOracleCase,
  sourceId: OracleSourceId,
): OracleFixtureEntry {
  const label = `${sourceId} entry ${testCase.caseId}`;
  const raw = ownRecord(value, label, [
    "sourceId",
    "revision",
    "generatedAt",
    "caseId",
    "factSubset",
    "factsHash",
    "facts",
  ]);
  const provenance = ORACLE_PROVENANCE[sourceId];
  const actualSourceId = stringValue(field(raw, "sourceId", label), `${label}.sourceId`);
  const revision = stringValue(field(raw, "revision", label), `${label}.revision`);
  const generatedAt = stringValue(field(raw, "generatedAt", label), `${label}.generatedAt`);
  const caseId = stringValue(field(raw, "caseId", label), `${label}.caseId`);
  if (actualSourceId !== sourceId || revision !== provenance.revision
    || generatedAt !== provenance.generatedAt || caseId !== testCase.caseId) {
    throw new Error(`${label} provenance or case identity mismatch`);
  }
  const factSubset = strictStrings(field(raw, "factSubset", label), `${label}.factSubset`) as OracleFactSubset[];
  if (JSON.stringify(factSubset) !== JSON.stringify(testCase.oracleFactSubsets[sourceId])) {
    throw new Error(`${label} applicable fact subset mismatch`);
  }
  const facts = parseNormalizedFacts(field(raw, "facts", label), testCase, sourceId);
  const factsHash = stringValue(field(raw, "factsHash", label), `${label}.factsHash`);
  if (factsHash !== sha256(facts)) throw new Error(`${label} facts hash mismatch`);
  return { sourceId, revision, generatedAt, caseId, factSubset, factsHash, facts };
}

export function validateFixtureDocument(
  value: unknown,
  sourceId: OracleSourceId,
  cases: readonly LiuyaoOracleCase[] = buildExpectedCases(),
): OracleFixtureDocument {
  const label = `${sourceId} fixture`;
  const raw = ownRecord(value, label, [
    "schemaVersion",
    "sourceId",
    "revision",
    "generatedAt",
    "casesHash",
    "fixtureHash",
    "extractor",
    "entries",
  ]);
  const provenance = ORACLE_PROVENANCE[sourceId];
  const schemaVersion = stringValue(field(raw, "schemaVersion", label), `${label}.schemaVersion`);
  if (schemaVersion !== "inner-lens.liuyao-oracle-fixture.v1") throw new Error(`${label} schemaVersion mismatch`);
  if (field(raw, "sourceId", label) !== sourceId
    || field(raw, "revision", label) !== provenance.revision
    || field(raw, "generatedAt", label) !== provenance.generatedAt) {
    throw new Error(`${label} metadata does not match exact pinned source`);
  }
  const casesHash = stringValue(field(raw, "casesHash", label), `${label}.casesHash`);
  if (casesHash !== orderedDigest(cases)) throw new Error(`${label} case hash mismatch`);
  const extractorRaw = field(raw, "extractor", label);
  const extractorExpected = expectedExtractor(sourceId);
  const extractor = strictCloneAgainstTemplate(extractorRaw, extractorExpected, `${label}.extractor`);
  if (JSON.stringify(extractor) !== JSON.stringify(extractorExpected)) {
    throw new Error(`${label} extractor metadata mismatch`);
  }
  const entries = strictArray(field(raw, "entries", label), `${label}.entries`, cases.length)
    .map((entry, index) => parseFixtureEntry(entry, cases[index]!, sourceId));
  const fixtureHash = stringValue(field(raw, "fixtureHash", label), `${label}.fixtureHash`);
  if (fixtureHash !== orderedDigest(entries)) throw new Error(`${label} fixture hash mismatch`);
  return {
    schemaVersion: "inner-lens.liuyao-oracle-fixture.v1",
    sourceId,
    revision: provenance.revision,
    generatedAt: provenance.generatedAt,
    casesHash,
    fixtureHash,
    extractor,
    entries,
  };
}

function strictCloneAgainstTemplate<T>(value: unknown, template: T, label: string): T {
  if (Array.isArray(template)) {
    const values = strictArray(value, label, template.length);
    return values.map((entry, index) => strictCloneAgainstTemplate(entry, template[index], `${label}[${index}]`)) as T;
  }
  if (typeof template === "object" && template !== null) {
    const keys = Object.keys(template as PlainRecord);
    const record = ownRecord(value, label, keys);
    return Object.fromEntries(keys.map((key) => [
      key,
      strictCloneAgainstTemplate(
        field(record, key, label),
        (template as PlainRecord)[key],
        `${label}.${key}`,
      ),
    ])) as T;
  }
  if (typeof value !== typeof template || value === null) {
    throw new Error(`${label} has the wrong primitive type`);
  }
  return value as T;
}

export function validateOracleCase(value: unknown): LiuyaoOracleCase {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("Oracle case must be a plain object");
  }
  const descriptor = Object.getOwnPropertyDescriptor(value, "caseId");
  if (!descriptor || !("value" in descriptor) || typeof descriptor.value !== "string") {
    throw new Error("Oracle case caseId must be an own data field");
  }
  const expected = buildExpectedCases().find((testCase) => testCase.caseId === descriptor.value);
  if (!expected) throw new Error(`Unknown oracle case ${descriptor.value}`);
  const parsed = strictCloneAgainstTemplate(value, expected, `oracle case ${expected.caseId}`);
  if (JSON.stringify(parsed) !== JSON.stringify(expected)) {
    throw new Error(`Oracle case ${expected.caseId} differs from the registered deterministic corpus`);
  }
  return parsed;
}

export function validateCaseCorpus(value: unknown): LiuyaoOracleCase[] {
  const expected = buildExpectedCases();
  const cases = strictCloneAgainstTemplate(value, expected, "committed Liuyao cases");
  if (JSON.stringify(cases) !== JSON.stringify(expected)) {
    throw new Error("Committed Liuyao cases differ from the registered deterministic corpus");
  }
  return cases;
}

function projectInnerLens(reading: LiuyaoReading, factSubset: readonly OracleFactSubset[]): NormalizedOracleFacts {
  const includeSpirit = factSubset.includes("spirits");
  const includeStrength = factSubset.includes("strength");
  const facts: NormalizedOracleFacts = {
    primary: {
      binary: reading.primary.binary,
      hexagramId: reading.primary.id,
      palaceId: reading.primary.palaceId,
      palaceElementId: reading.primary.palaceElementId,
      generationId: reading.primary.generationId,
      worldLine: reading.primary.worldLine,
      responseLine: reading.primary.responseLine,
    },
    lines: reading.lines.map((line) => {
      const normalized: NormalizedLineFacts = {
        position: line.position,
        polarityId: line.polarityId,
        stemId: line.stemId,
        branchId: line.branchId,
        elementId: line.elementId,
        relationId: line.relationId,
        roleIds: [...line.roleIds],
      };
      if (includeSpirit) {
        if (line.spiritId === null) throw new Error("Oracle spirit subset requires explicit Inner Lens time facts");
        normalized.spiritId = line.spiritId;
      }
      if (includeStrength) normalized.stateIds = [...line.stateIds];
      return normalized;
    }),
  };
  if (factSubset.includes("changed")) {
    if (!reading.changed) throw new Error("Oracle changed subset requires a changed Inner Lens hexagram");
    facts.changed = {
      binary: reading.changed.binary,
      hexagramId: reading.changed.id,
      lines: reading.lines.filter((line) => line.changing).map((line) => {
        if (!line.changed) throw new Error(`Moving Inner Lens line ${line.position} lacks changed facts`);
        return {
          position: line.position,
          polarityId: line.changed.polarityId,
          stemId: line.changed.stemId,
          branchId: line.changed.branchId,
          elementId: line.changed.elementId,
          relationId: line.changed.relationId,
        };
      }),
    };
  }
  if (factSubset.includes("ganzhi")) {
    if (!reading.ganzhi) throw new Error("Oracle Ganzhi subset requires explicit Inner Lens time facts");
    facts.ganzhi = {
      year: { ...reading.ganzhi.year },
      month: { ...reading.ganzhi.month },
      day: { ...reading.ganzhi.day },
      hour: { ...reading.ganzhi.hour },
      voidBranchIds: [...reading.ganzhi.voidBranchIds],
    };
  }
  return facts;
}

function leafValues(value: unknown, prefix = "facts", output = new Map<string, unknown>()): Map<string, unknown> {
  if (Array.isArray(value)) {
    if (value.every((entry) => typeof entry !== "object" || entry === null)) {
      output.set(prefix, [...value]);
    } else {
      value.forEach((entry, index) => leafValues(entry, `${prefix}[${index}]`, output));
    }
    return output;
  }
  if (typeof value === "object" && value !== null) {
    for (const key of Object.keys(value as PlainRecord).sort()) {
      leafValues((value as PlainRecord)[key], `${prefix}.${key}`, output);
    }
    return output;
  }
  output.set(prefix, value);
  return output;
}

function equalValue(left: unknown, right: unknown): boolean {
  return JSON.stringify(stableValue(left)) === JSON.stringify(stableValue(right));
}

/** Return every observed oracle difference before dispute resolution is applied. */
export async function compareOracleCaseObservations(
  caseValue: unknown,
  fixtureValue: unknown,
): Promise<OracleDifference[]> {
  const testCase = validateOracleCase(caseValue);
  const container = ownRecord(fixtureValue, "oracle fixtures", ["yaomancy", "bopo"]);
  const cases = buildExpectedCases();
  const yaomancy = validateFixtureDocument(
    field(container, "yaomancy", "oracle fixtures"),
    YAOMANCY_SOURCE_ID,
    cases,
  );
  const bopo = validateFixtureDocument(
    field(container, "bopo", "oracle fixtures"),
    BOPO_SOURCE_ID,
    cases,
  );
  const index = cases.findIndex(({ caseId }) => caseId === testCase.caseId);
  if (index < 0) throw new Error(`Missing registered case ${testCase.caseId}`);
  const yaomancyEntry = yaomancy.entries[index]!;
  const bopoEntry = bopo.entries[index]!;
  const lines = [...testCase.lines] as [
    LiuyaoLineValue,
    LiuyaoLineValue,
    LiuyaoLineValue,
    LiuyaoLineValue,
    LiuyaoLineValue,
    LiuyaoLineValue,
  ];
  const liuyao: {
    lines: typeof lines;
    castAt?: string;
    timezone?: string;
  } = { lines };
  if (testCase.castAt !== undefined && testCase.timezone !== undefined) {
    liuyao.castAt = testCase.castAt;
    liuyao.timezone = testCase.timezone;
  }
  const reading = await new LiuyaoCalculator().calculate({ system: "liuyao", liuyao }) as LiuyaoReading;
  const innerBySource = {
    [YAOMANCY_SOURCE_ID]: projectInnerLens(reading, yaomancyEntry.factSubset),
    [BOPO_SOURCE_ID]: projectInnerLens(reading, bopoEntry.factSubset),
  };
  const innerYaomancy = leafValues(innerBySource[YAOMANCY_SOURCE_ID]);
  const innerBopo = leafValues(innerBySource[BOPO_SOURCE_ID]);
  const yaomancyLeaves = leafValues(yaomancyEntry.facts);
  const bopoLeaves = leafValues(bopoEntry.facts);
  const mismatchedFields = new Set<string>();
  for (const [path, oracleValue] of yaomancyLeaves) {
    if (!innerYaomancy.has(path) || !equalValue(innerYaomancy.get(path), oracleValue)) mismatchedFields.add(path);
  }
  for (const [path, oracleValue] of bopoLeaves) {
    if (!innerBopo.has(path) || !equalValue(innerBopo.get(path), oracleValue)) mismatchedFields.add(path);
  }

  return [...mismatchedFields].sort().map((path): OracleDifference => ({
    caseId: testCase.caseId,
    field: path,
    innerLens: innerYaomancy.has(path) ? innerYaomancy.get(path) : innerBopo.get(path) ?? null,
    yaomancy: yaomancyLeaves.has(path) ? yaomancyLeaves.get(path) : null,
    bopo: bopoLeaves.has(path) ? bopoLeaves.get(path) : null,
    sourceNotes: {
      innerLens: "Live LiuyaoCalculator result at the canonical deterministic calculation seam.",
      yaomancy: yaomancyLeaves.has(path)
        ? `Pinned ${ORACLE_PROVENANCE[YAOMANCY_SOURCE_ID].revision} normalized fixture fact.`
        : "Not in this case's Yaomancy fact subset.",
      bopo: bopoLeaves.has(path)
        ? `Pinned ${ORACLE_PROVENANCE[BOPO_SOURCE_ID].revision} normalized fixture fact.`
        : "Not in this case's Bopo fact subset.",
    },
    resolutionStatus: "unresolved",
  }));
}

function sameDisputeObservation(dispute: StoredOracleDispute, difference: OracleDifference): boolean {
  return dispute.caseId === difference.caseId
    && dispute.field === difference.field
    && equalValue(dispute.innerLens, difference.innerLens)
    && equalValue(dispute.yaomancy, difference.yaomancy)
    && equalValue(dispute.bopo, difference.bopo);
}

function parseJsonFile(filename: string): unknown {
  try {
    return JSON.parse(readFileSync(filename, "utf8")) as unknown;
  } catch (error) {
    throw new Error(`Unable to parse ${filename}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function assertStableFile(filename: string, value: unknown): void {
  if (readFileSync(filename, "utf8") !== stableJson(value)) {
    throw new Error(`${filename} is not deterministically key-sorted`);
  }
}

function validateRegisteredOracleSources(rootDir: string): void {
  const filename = join(rootDir, "standards/sources/source-register.yaml");
  const value = parseYaml(readFileSync(filename, "utf8")) as unknown;
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("Source register must be an object");
  }
  const sources = (value as PlainRecord).sources;
  if (!Array.isArray(sources)) throw new Error("Source register must contain a sources array");
  for (const sourceId of [YAOMANCY_SOURCE_ID, BOPO_SOURCE_ID] as const) {
    const matches = sources.filter((source) =>
      typeof source === "object" && source !== null && !Array.isArray(source)
      && (source as PlainRecord).sourceId === sourceId
    );
    if (matches.length !== 1) throw new Error(`Source register must contain exactly one ${sourceId}`);
    if ((matches[0] as PlainRecord).revision !== ORACLE_PROVENANCE[sourceId].revision) {
      throw new Error(`${sourceId} source-register revision does not match the fixture pin`);
    }
  }
}

function assertCoverage(
  cases: readonly LiuyaoOracleCase[],
  yaomancy: OracleFixtureDocument,
  bopo: OracleFixtureDocument,
): void {
  const staticCases = cases.filter((testCase) => testCase.kind === "static");
  const landmarks = cases.filter((testCase) => testCase.kind === "landmark");
  const binaries = new Set(staticCases.map((testCase) =>
    testCase.lines.map((value) => value === 7 ? "1" : "0").join("")
  ));
  if (staticCases.length !== 64 || binaries.size !== 64) {
    throw new Error("Liuyao corpus must contain all 64 unique static hexagrams");
  }
  if (landmarks.length < 16) throw new Error("Liuyao corpus requires at least 16 moving/time landmarks");
  const movingPositions = new Set(landmarks.flatMap((testCase) => testCase.movingPositions));
  if ([1, 2, 3, 4, 5, 6].some((position) => !movingPositions.has(position))) {
    throw new Error("Liuyao landmarks must cover all six moving positions");
  }

  const requiredRelations = new Set([
    "liuyao.relation.parents",
    "liuyao.relation.siblings",
    "liuyao.relation.offspring",
    "liuyao.relation.wealth",
    "liuyao.relation.official-ghost",
  ]);
  const changedRelations = new Set(bopo.entries.flatMap((entry) =>
    entry.facts.changed?.lines.map((line) => line.relationId) ?? []
  ));
  if ([...requiredRelations].some((relationId) => !changedRelations.has(relationId))) {
    throw new Error("Pinned changed-line facts must cover all five Six Relations");
  }

  const timedYaomancy = yaomancy.entries.filter((entry) => entry.facts.ganzhi !== undefined);
  const timedBopo = bopo.entries.filter((entry) => entry.facts.ganzhi !== undefined);
  for (const [sourceId, entries] of [
    [YAOMANCY_SOURCE_ID, timedYaomancy],
    [BOPO_SOURCE_ID, timedBopo],
  ] as const) {
    const dayStems = new Set(entries.map((entry) => entry.facts.ganzhi!.day.stemId));
    if (dayStems.size !== 10) throw new Error(`${sourceId} landmarks must cover all ten day stems`);
    const spirits = new Set(entries.map((entry) => entry.facts.lines[0]?.spiritId));
    if (spirits.size !== 6 || spirits.has(undefined)) {
      throw new Error(`${sourceId} landmarks must cover all six Six-Spirit starts`);
    }
    const voidPairs = new Set(entries.map((entry) => entry.facts.ganzhi!.voidBranchIds.join("+")));
    if (voidPairs.size !== 6) throw new Error(`${sourceId} landmarks must cover all six void pairs`);
  }

  const requiredStates = new Set(Object.values(STATE_IDS));
  const states = new Set(yaomancy.entries.flatMap((entry) =>
    entry.facts.lines.flatMap((line) => line.stateIds ?? [])
  ));
  if ([...requiredStates].some((stateId) => !states.has(stateId))) {
    throw new Error("Yaomancy landmarks must cover every supported Inner Lens strength boundary");
  }
}

export interface OracleCheckSummary {
  caseCount: number;
  staticCaseCount: number;
  landmarkCaseCount: number;
  disputeCount: number;
}

/** Fully offline integrity and live-calculator check for committed oracle artifacts. */
export async function checkOracleFixtures(rootDir: string): Promise<OracleCheckSummary> {
  const root = resolve(rootDir);
  validateRegisteredOracleSources(root);
  const casesFile = join(root, "conformance/liuyao/cases.json");
  const caseValue = parseJsonFile(casesFile);
  const cases = validateCaseCorpus(caseValue);
  assertStableFile(casesFile, cases);

  const yaomancyFile = join(root, "conformance/liuyao/oracles/yaomancy-53291663.json");
  const bopoFile = join(root, "conformance/liuyao/oracles/bopo-9cf11916.json");
  const yaomancyValue = parseJsonFile(yaomancyFile);
  const bopoValue = parseJsonFile(bopoFile);
  const yaomancy = validateFixtureDocument(yaomancyValue, YAOMANCY_SOURCE_ID, cases);
  const bopo = validateFixtureDocument(bopoValue, BOPO_SOURCE_ID, cases);
  assertStableFile(yaomancyFile, yaomancy);
  assertStableFile(bopoFile, bopo);
  assertCoverage(cases, yaomancy, bopo);

  const disputesFile = join(root, "conformance/liuyao/disputes.json");
  const disputes = validateDisputes(parseJsonFile(disputesFile));
  assertStableFile(disputesFile, disputes);
  const fixtureContainer = { yaomancy: yaomancyValue, bopo: bopoValue };
  const observations = (await Promise.all(cases.map((testCase) =>
    compareOracleCaseObservations(testCase, fixtureContainer)
  ))).flat();
  for (const observation of observations) {
    if (!disputes.some((dispute) => sameDisputeObservation(dispute, observation))) {
      throw new Error(`Unrecorded Liuyao oracle difference: ${observation.caseId}:${observation.field}`);
    }
  }
  for (const dispute of disputes) {
    if (!observations.some((observation) => sameDisputeObservation(dispute, observation))) {
      throw new Error(`Stale or tampered Liuyao dispute: ${dispute.caseId}:${dispute.field}`);
    }
  }
  assertDisputesResolved(disputes);

  return {
    caseCount: cases.length,
    staticCaseCount: cases.filter((testCase) => testCase.kind === "static").length,
    landmarkCaseCount: cases.filter((testCase) => testCase.kind === "landmark").length,
    disputeCount: disputes.length,
  };
}

/** Compare one case, retaining observations in disputes.json and blocking anything unresolved. */
export async function compareOracleCase(
  caseValue: unknown,
  fixtureValue: unknown,
  disputeValue?: unknown,
): Promise<OracleDifference[]> {
  const observations = await compareOracleCaseObservations(caseValue, fixtureValue);
  const disputes = validateDisputes(disputeValue ?? JSON.parse(readFileSync(
    resolve(process.cwd(), "conformance/liuyao/disputes.json"),
    "utf8",
  )));
  return observations.filter((difference) => !disputes.some((dispute) =>
    dispute.resolutionStatus === "resolved" && sameDisputeObservation(dispute, difference)
  ));
}

async function runCli(args: string[]): Promise<void> {
  if (args.length !== 1 || (args[0] !== "--write" && args[0] !== "--check")) {
    throw new Error("Usage: tsx scripts/sync-liuyao-oracles.ts --write|--check");
  }
  if (args[0] === "--write") {
    const { writeOracleFixtures } = await import("./liuyao-oracle-writer.js");
    writeOracleFixtures(process.cwd());
    return;
  }
  await checkOracleFixtures(process.cwd());
}

const isMainModule =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isMainModule) {
  runCli(process.argv.slice(2)).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}

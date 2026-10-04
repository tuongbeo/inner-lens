import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { join, resolve } from "node:path";
import { parse as parseYaml } from "yaml";

import { LiuyaoCalculator } from "../src/calculators/liuyao-calculator.js";
import { computeGanzhiContext } from "../src/calculators/liuyao/ganzhi.js";
import { liuyaoStaticTables } from "../src/calculators/liuyao/generated/static-tables.js";
import { deriveRelation } from "../src/calculators/liuyao/relations.js";
import { spiritSequence } from "../src/calculators/liuyao/six-spirits.js";
import { deriveStrengthStates } from "../src/calculators/liuyao/strength.js";
import type { GanzhiContext, LiuyaoReading } from "../src/calculators/liuyao/types.js";
import type { LiuyaoLineValue } from "../src/core/contracts.js";
import { omdsCatalog } from "../src/standards/catalog.js";
import { parseCanonicalId } from "../src/standards/canonical-id.js";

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

const BEFORE_2026_LI_CHUN = Object.freeze({
  month: Object.freeze({ branchId: "common.branch.chou", stemId: "common.stem.ji" }),
  year: Object.freeze({ branchId: "common.branch.si", stemId: "common.stem.yi" }),
});
const AFTER_2026_LI_CHUN = Object.freeze({
  month: Object.freeze({ branchId: "common.branch.yin", stemId: "common.stem.geng" }),
  year: Object.freeze({ branchId: "common.branch.wu", stemId: "common.stem.bing" }),
});
const CALENDAR_BOUNDARY_RESOLUTION = Object.freeze({
  conformanceCases: Object.freeze([
    Object.freeze({
      caseId: "yaomancy-minus-one-second",
      castAt: "2026-02-04T04:01:50+08:00",
      expected: BEFORE_2026_LI_CHUN,
      timezone: "Asia/Shanghai",
    }),
    Object.freeze({
      caseId: "yaomancy-observed-boundary",
      castAt: "2026-02-04T04:01:51+08:00",
      expected: BEFORE_2026_LI_CHUN,
      timezone: "Asia/Shanghai",
    }),
    Object.freeze({
      caseId: "yaomancy-plus-one-second",
      castAt: "2026-02-04T04:01:52+08:00",
      expected: BEFORE_2026_LI_CHUN,
      timezone: "Asia/Shanghai",
    }),
    Object.freeze({
      caseId: "lunar-typescript-minus-one-second",
      castAt: "2026-02-04T04:02:07+08:00",
      expected: BEFORE_2026_LI_CHUN,
      timezone: "Asia/Shanghai",
    }),
    Object.freeze({
      caseId: "lunar-typescript-product-boundary",
      castAt: "2026-02-04T04:02:08+08:00",
      expected: AFTER_2026_LI_CHUN,
      timezone: "Asia/Shanghai",
    }),
    Object.freeze({
      caseId: "lunar-typescript-plus-one-second",
      castAt: "2026-02-04T04:02:09+08:00",
      expected: AFTER_2026_LI_CHUN,
      timezone: "Asia/Shanghai",
    }),
  ]),
  observations: Object.freeze([
    Object.freeze({
      boundary: "2026-02-04T04:01:51+08:00",
      locator: "tests/test_calendar_tz.py:3-5,19-21",
      revision: "53291663a4c733c4cbdfa174a8d3075475c07fd3",
      sourceId: "yaomancy-liuyao-engine",
    }),
    Object.freeze({
      boundary: "2026-02-04T04:02:08+08:00",
      locator: "tag 0f3e95d15e31f1a7c7b93d624542649347328a20 and npm gitHead a376ec2b8fd1b3069e24c92801bab8707fccd49d: src/lib/LunarYear.ts:51-80; src/lib/Lunar.ts:119-125,142-190,193-260; src/lib/ShouXingUtil.ts:588-639",
      package: Object.freeze({
        gitHead: "a376ec2b8fd1b3069e24c92801bab8707fccd49d",
        integrity: "sha512-5Eo4T/cnuXfrgO4k5LCpOGHIUOuz5hCF/IfNv0T29WY2shR36Hiz+ecN9WjnUuxUKhql9gbOkPaQoqLFKtPRNA==",
        name: "lunar-typescript",
        version: "1.8.6",
      }),
      revision: "0f3e95d15e31f1a7c7b93d624542649347328a20",
      sourceId: "lunar-typescript-calendar",
    }),
  ]),
  recordVersion: 2,
  referenceTimezone: "Asia/Shanghai",
  resolution: Object.freeze({
    authority: Object.freeze({
      boundary: "2026-02-04T04:02:08+08:00",
      revision: "0f3e95d15e31f1a7c7b93d624542649347328a20",
      sourceId: "lunar-typescript-calendar",
    }),
    normalizationStatement: "For deterministic Inner Lens product conformance, the pinned lunar-typescript boundary at 2026-02-04T04:02:08+08:00 is authoritative. This is a deterministic product normalization, not a claim of universal or classical truth.",
    resolutionStatus: "resolved",
    upstreamVariance: Object.freeze({
      boundary: "2026-02-04T04:01:51+08:00",
      sourceId: "yaomancy-liuyao-engine",
      statement: "The pinned Yaomancy second-level observation is retained as an upstream variance and does not set the Inner Lens product boundary.",
    }),
  }),
  topic: "2026 Li Chun exact solar-term boundary divergence",
});

export type CalendarBoundaryResolution = typeof CALENDAR_BOUNDARY_RESOLUTION;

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
  | "hidden-lines"
  | "changed"
  | "changed-palace"
  | "changed-structure"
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
  hiddenLine?: NormalizedHiddenLineFacts | null;
  spiritId?: string;
  stateIds?: string[];
}

interface NormalizedHiddenLineFacts {
  sourcePosition: number;
  stemId: string;
  branchId: string;
  elementId: string;
  relationId: string;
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
    palaceId?: string;
    palaceElementId?: string;
    generationId?: string;
    worldLine?: number;
    responseLine?: number;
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

const BASE_SUBSETS = Object.freeze(["primary", "lines", "hidden-lines"] as const);
const YAOMANCY_MOVING_SUBSETS = Object.freeze([
  "primary",
  "lines",
  "hidden-lines",
  "changed",
  "changed-palace",
  "changed-structure",
] as const);
const BOPO_MOVING_SUBSETS = Object.freeze([
  "primary",
  "lines",
  "hidden-lines",
  "changed",
  "changed-palace",
] as const);
const YAOMANCY_TIME_SUBSETS = Object.freeze([
  "primary",
  "lines",
  "hidden-lines",
  "ganzhi",
  "spirits",
  "strength",
] as const);
const BOPO_TIME_SUBSETS = Object.freeze([
  "primary",
  "lines",
  "hidden-lines",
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
      [BOPO_SOURCE_ID]: BOPO_MOVING_SUBSETS,
      [YAOMANCY_SOURCE_ID]: YAOMANCY_MOVING_SUBSETS,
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
  ["zi-chou", "2026-02-09"],
  ["yin-mao", "2026-01-30"],
  ["chen-si", "2026-01-20"],
  ["wu-wei", "2026-01-10"],
  ["shen-you", "2026-03-01"],
  ["xu-hai", "2026-02-19"],
] as const;

function timeCase(input: {
  caseId: string;
  description: string;
  date: string;
  binary: string;
  coverage: readonly string[];
}): LiuyaoOracleCase {
  return exactTimeCase({
    caseId: input.caseId,
    description: input.description,
    castAt: `${input.date}T14:30:00+08:00`,
    timezone: "Asia/Shanghai",
    binary: input.binary,
    coverage: input.coverage,
  });
}

/** Like `timeCase`, but for a boundary landmark pinned to an exact instant, not just a date. */
function exactTimeCase(input: {
  caseId: string;
  description: string;
  castAt: string;
  timezone: string;
  binary: string;
  coverage: readonly string[];
}): LiuyaoOracleCase {
  return {
    caseId: input.caseId,
    kind: "landmark",
    description: input.description,
    lines: valuesForBinary(input.binary),
    movingPositions: [],
    castAt: input.castAt,
    timezone: input.timezone,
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

  // Task 7 boundary landmarks: Liuyao's actual day/hour rollover is pinned to local Zi-hour
  // start (23:00), not civil midnight -- these two exact instants straddle that boundary one
  // second apart, so day AND hour pillars, Six Spirits, and strength states all shift together.
  const dayBoundaryCases = [
    exactTimeCase({
      caseId: "landmark-day-boundary-before-zi",
      description: "One second before the local Zi-hour day/hour-pillar rollover",
      castAt: "2026-06-29T22:59:59+08:00",
      timezone: "Asia/Shanghai",
      binary: "101010",
      coverage: ["ganzhi", "six-spirits", "day-boundary", "strength-boundaries"],
    }),
    exactTimeCase({
      caseId: "landmark-day-boundary-at-zi",
      description: "Exactly at the local Zi-hour day/hour-pillar rollover",
      castAt: "2026-06-29T23:00:00+08:00",
      timezone: "Asia/Shanghai",
      binary: "010101",
      coverage: ["ganzhi", "six-spirits", "day-boundary", "strength-boundaries"],
    }),
  ];

  // Month-pillar boundary independent of the pinned 2026 Li Chun year-boundary dispute: Jing
  // Zhe (惊蛰) 2026 changes only the month pillar, leaving year, day, and hour pillars fixed.
  const monthBoundaryCases = [
    exactTimeCase({
      caseId: "landmark-month-boundary-before-jingzhe",
      description: "One second before the Jing Zhe 2026 month-pillar boundary",
      castAt: "2026-03-05T21:58:59+08:00",
      timezone: "Asia/Shanghai",
      binary: "001100",
      coverage: ["ganzhi", "six-spirits", "month-boundary", "strength-boundaries"],
    }),
    exactTimeCase({
      caseId: "landmark-month-boundary-at-jingzhe",
      description: "Exactly at the Jing Zhe 2026 month-pillar boundary",
      castAt: "2026-03-05T21:59:00+08:00",
      timezone: "Asia/Shanghai",
      binary: "110011",
      coverage: ["ganzhi", "six-spirits", "month-boundary", "strength-boundaries"],
    }),
  ];

  // Civil vs. apparent-solar time-basis selection: the same nominal casting instant resolves to
  // two different exact instants once equation-of-time and longitude correction are applied,
  // here far enough apart to cross the local Zi-hour boundary and shift day, hour, Six Spirits,
  // and strength states together.
  const timeBasisCases = [
    exactTimeCase({
      caseId: "landmark-timebasis-civil",
      description: "Civil-time-basis casting instant before equation-of-time and longitude correction",
      castAt: "2026-11-03T22:44:00+08:00",
      timezone: "Asia/Shanghai",
      binary: "011010",
      coverage: ["ganzhi", "six-spirits", "time-basis-selection", "strength-boundaries"],
    }),
    exactTimeCase({
      caseId: "landmark-timebasis-apparent-solar",
      description: "Apparent-solar-time-basis casting instant after equation-of-time and longitude correction",
      castAt: "2026-11-03T23:32:21+08:00",
      timezone: "Asia/Shanghai",
      binary: "101101",
      coverage: ["ganzhi", "six-spirits", "time-basis-selection", "strength-boundaries"],
    }),
  ];

  return [
    ...staticCases, ...movingCases, ...spiritCases, ...voidCases,
    ...dayBoundaryCases, ...monthBoundaryCases, ...timeBasisCases,
  ].sort((left, right) => compareText(left.caseId, right.caseId));
}

type PlainRecord = Record<string, unknown>;
const DANGEROUS_KEYS = new Set(["__proto__", "prototype", "constructor"]);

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

function domainOf(mapping: Readonly<Record<string, string>>): ReadonlySet<string> {
  return new Set(Object.values(mapping));
}

const HEXAGRAM_ID_DOMAIN = new Set(liuyaoStaticTables.hexagrams.map(({ id }) => id));
const PALACE_ID_DOMAIN = domainOf(PALACE_IDS);
const ELEMENT_ID_DOMAIN = domainOf(ELEMENT_IDS);
const GENERATION_ID_DOMAIN = domainOf(GENERATION_IDS);
const RELATION_ID_DOMAIN = domainOf(RELATION_IDS);
const SPIRIT_ID_DOMAIN = domainOf(SPIRIT_IDS);
const STATE_ID_DOMAIN = domainOf(STATE_IDS);
const STEM_ID_ORDER = [...new Set(Object.values(STEM_IDS))];
const BRANCH_ID_ORDER = [...new Set(Object.values(BRANCH_IDS))];
const STEM_ID_DOMAIN = new Set(STEM_ID_ORDER);
const BRANCH_ID_DOMAIN = new Set(BRANCH_ID_ORDER);
const POLARITY_ID_DOMAIN = new Set(["liuyao.polarity.yin", "liuyao.polarity.yang"]);
const ROLE_ID_DOMAIN = new Set(["liuyao.role.world", "liuyao.role.response"]);

const BRANCH_ELEMENT_BY_ID = new Map<string, string>();
for (const assignments of Object.values(liuyaoStaticTables.najiaByTrigram)) {
  for (const assignment of assignments) {
    const current = BRANCH_ELEMENT_BY_ID.get(assignment.branchId);
    if (current !== undefined && current !== assignment.elementId) {
      throw new Error(`Conflicting branch element for ${assignment.branchId}`);
    }
    BRANCH_ELEMENT_BY_ID.set(assignment.branchId, assignment.elementId);
  }
}
if (BRANCH_ELEMENT_BY_ID.size !== 12) throw new Error("Canonical branch-element domain is incomplete");

function assertCanonicalDomain(value: string, domain: ReadonlySet<string>, label: string): void {
  if (!domain.has(value)) throw new Error(`${label} is not in its closed canonical domain: ${value}`);
  try {
    omdsCatalog.getDefinition(parseCanonicalId(value));
  } catch {
    throw new Error(`${label} does not resolve in OMDS: ${value}`);
  }
}

function assertExactList(actual: readonly string[], expected: readonly string[], label: string): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${label} has invalid order, uniqueness, or values`);
  }
}

function ownRecord(value: unknown, label: string, keys: readonly string[]): PlainRecord {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`${label} must be a plain object`);
  }
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype) {
    throw new Error(`${label} must be a plain object with Object.prototype`);
  }
  const ownKeys = Reflect.ownKeys(value);
  if (ownKeys.some((key) => typeof key !== "string")) {
    throw new Error(`${label} must not contain symbol keys`);
  }
  const actual = ownKeys as string[];
  const dangerous = actual.find((key) => DANGEROUS_KEYS.has(key));
  if (dangerous !== undefined) throw new Error(`${label}.${dangerous} is a dangerous key`);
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
    if (!descriptor.enumerable) {
      throw new Error(`${label}.${key} must be an enumerable own data field`);
    }
  }
  return value as PlainRecord;
}

function field(record: PlainRecord, key: string, label: string): unknown {
  const descriptor = Object.getOwnPropertyDescriptor(record, key);
  if (!descriptor || !("value" in descriptor) || !descriptor.enumerable) {
    throw new Error(`${label}.${key} must be an enumerable own data field`);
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
  const dangerous = actualKeys.find((key) => typeof key === "string" && DANGEROUS_KEYS.has(key));
  if (dangerous !== undefined) throw new Error(`${label}.${String(dangerous)} is a dangerous key`);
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
    if (!descriptor.enumerable) {
      throw new Error(`${label}[${key}] must be an enumerable own data field`);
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

function normalizeHiddenLines(value: unknown, lines: NormalizedLineFacts[]): void {
  for (const line of lines) line.hiddenLine = null;
  const visibleRelations = new Set(lines.map((line) => line.relationId));
  const seenPositions = new Set<number>();
  const seenRelations = new Set<string>();
  const normalized = strictArray(value, "hidden").map((rowValue, index): NormalizedHiddenLineFacts => {
    const label = `hidden[${index}]`;
    const row = ownRecord(rowValue, label, [
      "sourcePosition",
      "gan",
      "zhi",
      "wuxing",
      "liuqin",
    ]);
    const sourcePosition = integerValue(
      field(row, "sourcePosition", label),
      `${label}.sourcePosition`,
      1,
      6,
    );
    const relationId = mapped(field(row, "liuqin", label), RELATION_IDS, `${label}.liuqin`);
    return {
      sourcePosition,
      stemId: mapped(field(row, "gan", label), STEM_IDS, `${label}.gan`),
      branchId: mapped(field(row, "zhi", label), BRANCH_IDS, `${label}.zhi`),
      elementId: mapped(field(row, "wuxing", label), ELEMENT_IDS, `${label}.wuxing`),
      relationId,
    };
  }).sort((left, right) => left.sourcePosition - right.sourcePosition
    || compareText(left.relationId, right.relationId));

  for (const hiddenLine of normalized) {
    if (seenPositions.has(hiddenLine.sourcePosition)) {
      throw new Error("hidden facts must have unique source positions");
    }
    if (visibleRelations.has(hiddenLine.relationId) || seenRelations.has(hiddenLine.relationId)) {
      throw new Error("hidden facts must represent unique relations absent from the visible chart");
    }
    seenPositions.add(hiddenLine.sourcePosition);
    seenRelations.add(hiddenLine.relationId);
    lines[hiddenLine.sourcePosition - 1]!.hiddenLine = hiddenLine;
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
    "hidden",
    "changed",
    "ganzhi",
    "strength",
  ]);
  const caseId = stringValue(field(raw, "caseId", sourceId), `${sourceId}.caseId`);
  if (caseId !== testCase.caseId) throw new Error(`${sourceId} caseId does not match ${testCase.caseId}`);
  const factSubset = [...testCase.oracleFactSubsets[sourceId]];
  const includeSpirit = factSubset.includes("spirits");
  const includeStrength = factSubset.includes("strength");
  const includeHidden = factSubset.includes("hidden-lines");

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

  if (includeHidden) {
    normalizeHiddenLines(field(raw, "hidden", sourceId), lines);
  } else if (strictArray(field(raw, "hidden", sourceId), "hidden").length !== 0) {
    throw new Error(`${sourceId} supplied hidden facts outside its applicable fact subset`);
  }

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
    const changedKeys = sourceId === YAOMANCY_SOURCE_ID
      ? [
          "bits",
          "name",
          "palace",
          "palaceWuxing",
          "guaType",
          "worldLine",
          "responseLine",
          "lines",
        ]
      : ["bits", "name", "palace", "lines"];
    const changed = ownRecord(changedValue, `${sourceId}.changed`, changedKeys);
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
    if (factSubset.includes("changed-palace")) {
      facts.changed.palaceId = mapped(
        field(changed, "palace", "changed"),
        PALACE_IDS,
        "changed.palace",
      );
    }
    if (factSubset.includes("changed-structure")) {
      facts.changed.palaceElementId = mapped(
        field(changed, "palaceWuxing", "changed"),
        ELEMENT_IDS,
        "changed.palaceWuxing",
      );
      facts.changed.generationId = mapped(
        field(changed, "guaType", "changed"),
        GENERATION_IDS,
        "changed.guaType",
      );
      facts.changed.worldLine = integerValue(
        field(changed, "worldLine", "changed"),
        "changed.worldLine",
        1,
        6,
      );
      facts.changed.responseLine = integerValue(
        field(changed, "responseLine", "changed"),
        "changed.responseLine",
        1,
        6,
      );
    }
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

  assertNormalizedFactSemantics(facts, testCase, sourceId);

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
    exclusions: string[];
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
  resolutionRationale: string | null;
  innerLensTest: string | null;
}

const CHANGED_RELATION_RESOLUTION_RATIONALE =
  "Inner Lens intentionally derives changed-line Six Relations against the primary palace. Bopo's pinned primary-gong implementation supports that runtime contract; Yaomancy's differing value remains preserved here as an independent source observation.";
const CHANGED_RELATION_INNER_LENS_TEST =
  "test/liuyao/differential.test.ts:keeps every changed-relation divergence while testing the primary-palace resolution";
const CHANGED_RELATION_SOURCE_NOTES = Object.freeze({
  innerLens: "src/calculators/liuyao/assemble-lines.ts:63-69 derives the changed relation from input.primary.palaceElementId.",
  yaomancy: `git:${ORACLE_PROVENANCE[YAOMANCY_SOURCE_ID].revision}/liuyao/reading.py:89-90; liuyao/hexagram.py:160-183 rebuilds the changed chart under its own palace and derives its line relations from that palace.`,
  bopo: `git:${ORACLE_PROVENANCE[BOPO_SOURCE_ID].revision}/najia/najia.py:153-156,193,215-216 passes the primary gong into _transform for changed qin6.`,
});
const RESOLVED_CHANGED_RELATION_OBSERVATIONS = new Map([
  ["landmark-dispute-qian-moving-2", "liuyao.relation.offspring"],
  ["landmark-dispute-qian-moving-3", "liuyao.relation.siblings"],
  ["landmark-dispute-qian-moving-4", "liuyao.relation.wealth"],
  ["landmark-dispute-qian-moving-6", "liuyao.relation.siblings"],
]);

// Task 7 boundary landmarks fall into two distinct, independently-verified root causes -- do not
// conflate them. The discriminator: does truncating the cast time to the whole hour actually
// change which pillar would be computed for that specific instant?
//
// (1) Genuine hour-TRUNCATION (2 fields, both at landmark-month-boundary-at-jingzhe): Bopo's najia
//     CLI truncates the casting instant to the whole hour (dropping minutes and seconds) before
//     deriving Ganzhi (najia.py:70). The Jing Zhe boundary falls inside the final minute of an
//     hour, so Bopo's "before" and "after" probes both truncate to the identical wall-clock value
//     and it cannot see the transition. This is a fixed mechanical precision limitation.
//
// (2) A late-Zi (子時) day-boundary CONVENTION difference (10 fields, at landmark-day-boundary-at-zi
//     and landmark-timebasis-apparent-solar): landmark-day-boundary-at-zi is cast at exactly
//     23:00:00 -- truncation to the whole hour is a mathematical no-op there -- yet Bopo still
//     reports the prior civil day's pillar while its own recorded hour pillar (丙子) proves it saw
//     the full, untruncated hour. Root cause, verified by reading lunar_python==1.3.2's own source:
//     Bopo's najia CLI calls lunar_python's `Lunar.getBaZi()` through a freshly constructed
//     `EightChar`, and never calls `EightChar.setSect(...)`, so it inherits lunar_python's default
//     `sect=2` ("晚子时日柱算当天" -- late-Zi hours stay on the current civil day). Inner Lens's
//     ganzhi.ts (via lunar-typescript) and Yaomancy both instead roll late-Zi hours to the next day
//     (lunar_python's `sect=1`, "晚子时日柱算明天"). This is a genuine, currently-open two-schools
//     calendar-authority question in classical Bazi/Liuyao practice -- not a tooling or precision
//     defect -- and which sect is authoritative is not decided by this record. Separately: Inner
//     Lens's ganzhi.ts currently applies the sect-1-equivalent rollover unconditionally for every
//     Liuyao cast, independent of the `dayBoundaryConvention` setting exposed elsewhere for
//     Bazi/Ziwei (which defaults to civil-midnight); that ganzhi.ts/dayBoundaryConvention
//     inconsistency is itself a known open question, tracked for a future task, and is not resolved
//     here either.
const HOUR_TRUNCATION_RESOLUTION_RATIONALE =
  "Bopo's najia CLI truncates the casting instant to the whole hour (dropping minutes and seconds) before deriving Ganzhi, so at a transition inside the final minute of an hour it reports the prior month pillar. Inner Lens uses the full-precision instant, matching Yaomancy here; Bopo's coarser value is retained as an independent source observation, not a product boundary.";
const HOUR_TRUNCATION_INNER_LENS_TEST =
  "test/liuyao/differential.test.ts:keeps every Bopo hour-truncation divergence while testing full-precision boundary instants";
const HOUR_TRUNCATION_SOURCE_NOTES = Object.freeze({
  innerLens: "src/calculators/liuyao/ganzhi.ts:236-268 computes month Ganzhi from the full-precision casting instant.",
  yaomancy: `git:${ORACLE_PROVENANCE[YAOMANCY_SOURCE_ID].revision}/liuyao/calendar.py:116-163 projects Ganzhi from the exact supplied minute and second.`,
  bopo: `git:${ORACLE_PROVENANCE[BOPO_SOURCE_ID].revision}/najia/najia.py:70 passes date.hour with minute and second forced to 0 into lunar_python.Solar.fromYmdHms before deriving month Ganzhi.`,
});
const HOUR_TRUNCATION_FIELD = /^facts\.ganzhi\.month\.(stemId|branchId)$/u;
const RESOLVED_HOUR_TRUNCATION_OBSERVATIONS = new Map<string, { innerLens: string; yaomancy: string; bopo: string }>([
  ["landmark-month-boundary-at-jingzhe::facts.ganzhi.month.branchId", { innerLens: "common.branch.mao", yaomancy: "common.branch.mao", bopo: "common.branch.yin" }],
  ["landmark-month-boundary-at-jingzhe::facts.ganzhi.month.stemId", { innerLens: "common.stem.xin", yaomancy: "common.stem.xin", bopo: "common.stem.geng" }],
]);

const LATE_ZI_CONVENTION_RESOLUTION_RATIONALE =
  "This is a late-Zi (子時, 23:00-23:59) day-boundary CONVENTION difference between two recognized Bazi/Liuyao schools, not a truncation or precision artifact: landmark-day-boundary-at-zi is cast at exactly 23:00:00, where truncating to the whole hour is a mathematical no-op, yet Bopo still reports the prior civil day's pillar -- and Bopo's own recorded hour pillar (丙子) proves it saw the full, untruncated hour. Bopo's najia CLI calls lunar_python's Lunar.getBaZi() through a freshly constructed EightChar and never calls setSect, so it inherits lunar_python's default sect=2 (\"晚子时日柱算当天\": late-Zi hours stay on the current civil day). Inner Lens's ganzhi.ts and Yaomancy both instead roll late-Zi hours to the next day (lunar_python's sect=1, \"晚子时日柱算明天\"). Which sect is authoritative for classical Liuyao practice is a genuine, currently open two-schools question and is not decided by this record. Separately, Inner Lens's ganzhi.ts currently applies the sect-1-equivalent rollover unconditionally for every Liuyao cast, independent of the dayBoundaryConvention setting exposed elsewhere for Bazi/Ziwei (which defaults to civil-midnight) -- that inconsistency is itself a known open question, tracked for a future task, and is not resolved here either. Bopo's differing (sect-2) day pillar, and its downstream Six-Spirit rotation, are retained here as an independent source observation.";
const LATE_ZI_CONVENTION_INNER_LENS_TEST =
  "test/liuyao/differential.test.ts:keeps every late-Zi day-boundary convention divergence honestly attributed, not as a truncation artifact";
const LATE_ZI_CONVENTION_SOURCE_NOTES = Object.freeze({
  innerLens: "src/calculators/liuyao/ganzhi.ts:236-268 computes the day pillar via lunar-typescript's exact day-Ganzhi engine, which rolls late-Zi hours (23:00-23:59) to the next traditional day.",
  yaomancy: `git:${ORACLE_PROVENANCE[YAOMANCY_SOURCE_ID].revision}/liuyao/calendar.py:116-163 projects the local-wall day/hour rollover; late-Zi hours roll to the next day, matching Inner Lens.`,
  bopo: `git:${ORACLE_PROVENANCE[BOPO_SOURCE_ID].revision}/najia/najia.py:58-73 calls lunar_python.Lunar.getBaZi() (via a fresh EightChar) without ever calling setSect; pypi:lunar-python==1.3.2/lunar_python/EightChar.py:28,110-114,194-199 and Lunar.py:146-170 default to sect=2 ("晚子时日柱算当天"), keeping late-Zi hours on the current civil day.`,
});
const LATE_ZI_CONVENTION_FIELD = /^facts\.ganzhi\.day\.(stemId|branchId)$|^facts\.lines\[(\d+)\]\.spiritId$/u;
const RESOLVED_LATE_ZI_CONVENTION_OBSERVATIONS = new Map<string, { innerLens: string; yaomancy: string; bopo: string }>([
  ["landmark-day-boundary-at-zi::facts.ganzhi.day.branchId", { innerLens: "common.branch.hai", yaomancy: "common.branch.hai", bopo: "common.branch.xu" }],
  ["landmark-day-boundary-at-zi::facts.ganzhi.day.stemId", { innerLens: "common.stem.yi", yaomancy: "common.stem.yi", bopo: "common.stem.jia" }],
  ["landmark-timebasis-apparent-solar::facts.ganzhi.day.branchId", { innerLens: "common.branch.wu", yaomancy: "common.branch.wu", bopo: "common.branch.si" }],
  ["landmark-timebasis-apparent-solar::facts.ganzhi.day.stemId", { innerLens: "common.stem.ren", yaomancy: "common.stem.ren", bopo: "common.stem.xin" }],
  ["landmark-timebasis-apparent-solar::facts.lines[0].spiritId", { innerLens: "liuyao.spirit.xuanwu", yaomancy: "liuyao.spirit.xuanwu", bopo: "liuyao.spirit.baihu" }],
  ["landmark-timebasis-apparent-solar::facts.lines[1].spiritId", { innerLens: "liuyao.spirit.qinglong", yaomancy: "liuyao.spirit.qinglong", bopo: "liuyao.spirit.xuanwu" }],
  ["landmark-timebasis-apparent-solar::facts.lines[2].spiritId", { innerLens: "liuyao.spirit.zhuque", yaomancy: "liuyao.spirit.zhuque", bopo: "liuyao.spirit.qinglong" }],
  ["landmark-timebasis-apparent-solar::facts.lines[3].spiritId", { innerLens: "liuyao.spirit.gouchen", yaomancy: "liuyao.spirit.gouchen", bopo: "liuyao.spirit.zhuque" }],
  ["landmark-timebasis-apparent-solar::facts.lines[4].spiritId", { innerLens: "liuyao.spirit.tengshe", yaomancy: "liuyao.spirit.tengshe", bopo: "liuyao.spirit.gouchen" }],
  ["landmark-timebasis-apparent-solar::facts.lines[5].spiritId", { innerLens: "liuyao.spirit.baihu", yaomancy: "liuyao.spirit.baihu", bopo: "liuyao.spirit.tengshe" }],
]);

function strictJsonValue(value: unknown, label: string): unknown {
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (Array.isArray(value)) {
    return strictArray(value, label).map((entry, index) => strictJsonValue(entry, `${label}[${index}]`));
  }
  if (typeof value === "object" && value !== null) {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype) throw new Error(`${label} must be a plain object with Object.prototype`);
    const keys = Reflect.ownKeys(value);
    if (keys.some((key) => typeof key !== "string")) throw new Error(`${label} contains a symbol key`);
    const dangerous = (keys as string[]).find((key) => DANGEROUS_KEYS.has(key));
    if (dangerous !== undefined) throw new Error(`${label}.${dangerous} is a dangerous key`);
    const result = Object.create(null) as PlainRecord;
    for (const key of keys as string[]) {
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor || !("value" in descriptor)) throw new Error(`${label}.${key} must not be an accessor`);
      if (!descriptor.enumerable) {
        throw new Error(`${label}.${key} must be an enumerable own data field`);
      }
      Object.defineProperty(result, key, {
        value: strictJsonValue(descriptor.value, `${label}.${key}`),
        enumerable: true,
        writable: true,
        configurable: true,
      });
    }
    return result;
  }
  throw new Error(`${label} is not a JSON value`);
}

/** Validate the sole source-backed Li Chun product normalization and its exact cases. */
export function validateCalendarBoundaryResolution(value: unknown): CalendarBoundaryResolution {
  const normalized = strictJsonValue(value, "calendarBoundaryResolution");
  if (stableJson(normalized) !== stableJson(CALENDAR_BOUNDARY_RESOLUTION)) {
    throw new Error(
      "Calendar boundary resolution must be the exact resolved lunar-typescript product normalization with the retained Yaomancy upstream variance",
    );
  }
  return JSON.parse(JSON.stringify(normalized)) as CalendarBoundaryResolution;
}

export interface CalendarBoundaryCheckSummary {
  caseCount: number;
  disputeCount: 1;
}

/** Load the promoted calendar dispute and execute every pinned second-level product case. */
export function checkCalendarBoundaryResolution(rootDir: string): CalendarBoundaryCheckSummary {
  const filename = join(
    resolve(rootDir),
    "standards/vendor/liuyao/calendar-boundary-dispute.json",
  );
  const record = validateCalendarBoundaryResolution(parseJsonFile(filename));
  assertStableFile(filename, record);

  for (const testCase of record.conformanceCases) {
    const context = computeGanzhiContext(testCase.castAt, testCase.timezone);
    const actual = { month: context.month, year: context.year };
    if (stableJson(actual) !== stableJson(testCase.expected)) {
      throw new Error(`Calendar boundary conformance regressed at ${testCase.caseId}`);
    }
  }
  return { caseCount: record.conformanceCases.length, disputeCount: 1 };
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
    const caseId = stringValue(field(row, "caseId", label), `${label}.caseId`);
    const disputeField = stringValue(field(row, "field", label), `${label}.field`);
    const testCase = buildExpectedCases().find((candidate) => candidate.caseId === caseId);
    if (!testCase) throw new Error(`${label} references an unknown case`);

    const changedRelationMatch = /^facts\.changed\.lines\[(\d+)\]\.relationId$/u.exec(disputeField);
    const changedIndex = changedRelationMatch ? Number(changedRelationMatch[1]) : -1;
    const isChangedRelation = changedRelationMatch !== null && Number.isSafeInteger(changedIndex)
      && changedIndex >= 0 && changedIndex < testCase.movingPositions.length;
    const boundaryKey = `${caseId}::${disputeField}`;
    const isHourTruncation = HOUR_TRUNCATION_FIELD.test(disputeField)
      && RESOLVED_HOUR_TRUNCATION_OBSERVATIONS.has(boundaryKey);
    const isLateZiConvention = LATE_ZI_CONVENTION_FIELD.test(disputeField)
      && RESOLVED_LATE_ZI_CONVENTION_OBSERVATIONS.has(boundaryKey);
    if (!isChangedRelation && !isHourTruncation && !isLateZiConvention) {
      throw new Error(`${label} field is not an allowlisted dispute observation`);
    }

    const innerLens = strictJsonValue(field(row, "innerLens", label), `${label}.innerLens`);
    const yaomancy = strictJsonValue(field(row, "yaomancy", label), `${label}.yaomancy`);
    const bopo = strictJsonValue(field(row, "bopo", label), `${label}.bopo`);
    const observationDomain = isChangedRelation
      ? RELATION_ID_DOMAIN
      : disputeField.startsWith("facts.lines")
        ? SPIRIT_ID_DOMAIN
        : disputeField.endsWith(".stemId") ? STEM_ID_DOMAIN : BRANCH_ID_DOMAIN;
    for (const [source, observation] of [
      ["innerLens", innerLens],
      ["yaomancy", yaomancy],
      ["bopo", bopo],
    ] as const) {
      if (typeof observation !== "string") {
        throw new Error(`${label}.${source} must be a canonical ID`);
      }
      assertCanonicalDomain(observation, observationDomain, `${label}.${source}`);
    }
    const resolutionRationale = field(row, "resolutionRationale", label);
    const innerLensTest = field(row, "innerLensTest", label);
    let normalizedResolutionRationale: string | null;
    let normalizedInnerLensTest: string | null;
    if (resolutionStatus === "resolved") {
      const resolvedRationale = stringValue(
        resolutionRationale,
        `${label}.resolutionRationale`,
      );
      const resolvedInnerLensTest = stringValue(
        innerLensTest,
        `${label}.innerLensTest`,
      );
      const evidenceMatches = isChangedRelation
        ? (() => {
          const expectedYaomancy = RESOLVED_CHANGED_RELATION_OBSERVATIONS.get(caseId);
          return expectedYaomancy !== undefined
            && disputeField === "facts.changed.lines[0].relationId"
            && innerLens === "liuyao.relation.parents"
            && bopo === "liuyao.relation.parents"
            && yaomancy === expectedYaomancy
            && JSON.stringify(sourceNotes) === JSON.stringify(CHANGED_RELATION_SOURCE_NOTES)
            && resolvedRationale === CHANGED_RELATION_RESOLUTION_RATIONALE
            && resolvedInnerLensTest === CHANGED_RELATION_INNER_LENS_TEST;
        })()
        : isHourTruncation
          ? (() => {
            const expected = RESOLVED_HOUR_TRUNCATION_OBSERVATIONS.get(boundaryKey);
            return expected !== undefined
              && innerLens === expected.innerLens
              && yaomancy === expected.yaomancy
              && bopo === expected.bopo
              && JSON.stringify(sourceNotes) === JSON.stringify(HOUR_TRUNCATION_SOURCE_NOTES)
              && resolvedRationale === HOUR_TRUNCATION_RESOLUTION_RATIONALE
              && resolvedInnerLensTest === HOUR_TRUNCATION_INNER_LENS_TEST;
          })()
          : (() => {
            const expected = RESOLVED_LATE_ZI_CONVENTION_OBSERVATIONS.get(boundaryKey);
            return expected !== undefined
              && innerLens === expected.innerLens
              && yaomancy === expected.yaomancy
              && bopo === expected.bopo
              && JSON.stringify(sourceNotes) === JSON.stringify(LATE_ZI_CONVENTION_SOURCE_NOTES)
              && resolvedRationale === LATE_ZI_CONVENTION_RESOLUTION_RATIONALE
              && resolvedInnerLensTest === LATE_ZI_CONVENTION_INNER_LENS_TEST;
          })();
      if (!evidenceMatches) {
        throw new Error(
          `${label} resolved dispute requires source-backed rationale and an allowlisted Inner Lens behavior test`,
        );
      }
      normalizedResolutionRationale = resolvedRationale;
      normalizedInnerLensTest = resolvedInnerLensTest;
    } else {
      if (resolutionRationale !== null || innerLensTest !== null) {
        throw new Error(
          `${label} unresolved dispute requires explicit null resolutionRationale and innerLensTest fields`,
        );
      }
      normalizedResolutionRationale = null;
      normalizedInnerLensTest = null;
    }
    return {
      caseId,
      field: disputeField,
      innerLens,
      yaomancy,
      bopo,
      sourceNotes,
      resolutionStatus,
      resolutionRationale: normalizedResolutionRationale,
      innerLensTest: normalizedInnerLensTest,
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
  includeHidden: boolean,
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
  if (includeHidden) keys.push("hiddenLine");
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
  if (includeHidden) {
    const hiddenValue = field(raw, "hiddenLine", label);
    if (hiddenValue === null) {
      result.hiddenLine = null;
    } else {
      const hidden = ownRecord(hiddenValue, `${label}.hiddenLine`, [
        "sourcePosition",
        "stemId",
        "branchId",
        "elementId",
        "relationId",
      ]);
      const sourcePosition = integerValue(
        field(hidden, "sourcePosition", `${label}.hiddenLine`),
        `${label}.hiddenLine.sourcePosition`,
        1,
        6,
      );
      if (sourcePosition !== position) {
        throw new Error(`${label}.hiddenLine.sourcePosition must match its visible line position`);
      }
      result.hiddenLine = {
        sourcePosition,
        stemId: stringValue(field(hidden, "stemId", `${label}.hiddenLine`), `${label}.hiddenLine.stemId`),
        branchId: stringValue(field(hidden, "branchId", `${label}.hiddenLine`), `${label}.hiddenLine.branchId`),
        elementId: stringValue(field(hidden, "elementId", `${label}.hiddenLine`), `${label}.hiddenLine.elementId`),
        relationId: stringValue(field(hidden, "relationId", `${label}.hiddenLine`), `${label}.hiddenLine.relationId`),
      };
    }
  }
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

function assertPillarDomain(
  pillar: { stemId: string; branchId: string },
  label: string,
): void {
  assertCanonicalDomain(pillar.stemId, STEM_ID_DOMAIN, `${label}.stemId`);
  assertCanonicalDomain(pillar.branchId, BRANCH_ID_DOMAIN, `${label}.branchId`);
  const stemIndex = STEM_ID_ORDER.indexOf(pillar.stemId);
  const branchIndex = BRANCH_ID_ORDER.indexOf(pillar.branchId);
  if (stemIndex % 2 !== branchIndex % 2) {
    throw new Error(`${label} is not a valid sexagenary stem-branch pair`);
  }
}

function expectedVoidBranches(day: { stemId: string; branchId: string }): [string, string] {
  const stemIndex = STEM_ID_ORDER.indexOf(day.stemId);
  const branchIndex = BRANCH_ID_ORDER.indexOf(day.branchId);
  if (stemIndex < 0 || branchIndex < 0) throw new Error("Cannot derive void from unknown day pillar");
  const xunStartBranch = (branchIndex - stemIndex + 12) % 12;
  return [
    BRANCH_ID_ORDER[(xunStartBranch + 10) % 12]!,
    BRANCH_ID_ORDER[(xunStartBranch + 11) % 12]!,
  ];
}

function casePrimaryBinary(testCase: LiuyaoOracleCase): string {
  return testCase.lines.map((value) => value === 7 || value === 9 ? "1" : "0").join("");
}

function caseChangedBinary(testCase: LiuyaoOracleCase): string {
  return testCase.lines.map((value) => {
    if (value === 6 || value === 7) return "1";
    return "0";
  }).join("");
}

function assertHexagramStructure(
  value: NormalizedPrimaryFacts,
  label: string,
): void {
  assertCanonicalDomain(value.hexagramId, HEXAGRAM_ID_DOMAIN, `${label}.hexagramId`);
  assertCanonicalDomain(value.palaceId, PALACE_ID_DOMAIN, `${label}.palaceId`);
  assertCanonicalDomain(value.palaceElementId, ELEMENT_ID_DOMAIN, `${label}.palaceElementId`);
  assertCanonicalDomain(value.generationId, GENERATION_ID_DOMAIN, `${label}.generationId`);
  const expected = HEXAGRAM_BY_BINARY.get(value.binary);
  if (!expected
    || value.hexagramId !== expected.id
    || value.palaceId !== expected.palaceId
    || value.palaceElementId !== expected.palaceElementId
    || value.generationId !== expected.generationId
    || value.worldLine !== expected.worldLine
    || value.responseLine !== expected.responseLine) {
    throw new Error(`${label} does not match the canonical hexagram record for ${value.binary}`);
  }
}

function canonicalGanzhi(facts: NonNullable<NormalizedOracleFacts["ganzhi"]>): GanzhiContext {
  return {
    year: {
      stemId: parseCanonicalId(facts.year.stemId),
      branchId: parseCanonicalId(facts.year.branchId),
    },
    month: {
      stemId: parseCanonicalId(facts.month.stemId),
      branchId: parseCanonicalId(facts.month.branchId),
    },
    day: {
      stemId: parseCanonicalId(facts.day.stemId),
      branchId: parseCanonicalId(facts.day.branchId),
    },
    hour: {
      stemId: parseCanonicalId(facts.hour.stemId),
      branchId: parseCanonicalId(facts.hour.branchId),
    },
    voidBranchIds: facts.voidBranchIds.map(parseCanonicalId) as GanzhiContext["voidBranchIds"],
  };
}

function assertNormalizedFactSemantics(
  facts: NormalizedOracleFacts,
  testCase: LiuyaoOracleCase,
  sourceId: OracleSourceId,
): void {
  const factSubset = testCase.oracleFactSubsets[sourceId];
  assertHexagramStructure(facts.primary, "facts.primary");
  if (facts.primary.binary !== casePrimaryBinary(testCase)) {
    throw new Error("facts.primary.binary does not match the registered case values");
  }

  let ganzhi: GanzhiContext | null = null;
  if (factSubset.includes("ganzhi")) {
    if (!facts.ganzhi) throw new Error("Ganzhi subset requires facts.ganzhi");
    assertPillarDomain(facts.ganzhi.year, "facts.ganzhi.year");
    assertPillarDomain(facts.ganzhi.month, "facts.ganzhi.month");
    assertPillarDomain(facts.ganzhi.day, "facts.ganzhi.day");
    assertPillarDomain(facts.ganzhi.hour, "facts.ganzhi.hour");
    for (const [index, branchId] of facts.ganzhi.voidBranchIds.entries()) {
      assertCanonicalDomain(branchId, BRANCH_ID_DOMAIN, `facts.ganzhi.voidBranchIds[${index}]`);
    }
    assertExactList(
      facts.ganzhi.voidBranchIds,
      expectedVoidBranches(facts.ganzhi.day),
      "facts.ganzhi.voidBranchIds",
    );
    ganzhi = canonicalGanzhi(facts.ganzhi);
  }

  const visibleRelations = new Set(facts.lines.map((line) => line.relationId));
  const hiddenRelations = new Set<string>();
  const expectedSpirits = ganzhi && factSubset.includes("spirits")
    ? spiritSequence(ganzhi.day.stemId)
    : null;
  for (const [offset, line] of facts.lines.entries()) {
    const label = `facts.lines[${offset}]`;
    assertCanonicalDomain(line.polarityId, POLARITY_ID_DOMAIN, `${label}.polarityId`);
    assertCanonicalDomain(line.stemId, STEM_ID_DOMAIN, `${label}.stemId`);
    assertCanonicalDomain(line.branchId, BRANCH_ID_DOMAIN, `${label}.branchId`);
    assertCanonicalDomain(line.elementId, ELEMENT_ID_DOMAIN, `${label}.elementId`);
    assertCanonicalDomain(line.relationId, RELATION_ID_DOMAIN, `${label}.relationId`);
    const expectedPolarity = testCase.lines[offset] === 7 || testCase.lines[offset] === 9
      ? "liuyao.polarity.yang"
      : "liuyao.polarity.yin";
    if (line.polarityId !== expectedPolarity) {
      throw new Error(`${label}.polarityId does not match the registered case value`);
    }
    if (BRANCH_ELEMENT_BY_ID.get(line.branchId) !== line.elementId) {
      throw new Error(`${label}.elementId does not match its branch`);
    }
    const expectedRelation = deriveRelation(
      parseCanonicalId(facts.primary.palaceElementId),
      parseCanonicalId(line.elementId),
    );
    if (line.relationId !== expectedRelation) {
      throw new Error(`${label}.relationId does not match palace and line elements`);
    }
    const expectedRoles: string[] = [];
    if (line.position === facts.primary.worldLine) expectedRoles.push("liuyao.role.world");
    if (line.position === facts.primary.responseLine) expectedRoles.push("liuyao.role.response");
    for (const [index, roleId] of line.roleIds.entries()) {
      assertCanonicalDomain(roleId, ROLE_ID_DOMAIN, `${label}.roleIds[${index}]`);
    }
    assertExactList(line.roleIds, expectedRoles, `${label}.roleIds`);

    if (factSubset.includes("hidden-lines")) {
      if (line.hiddenLine === undefined) throw new Error(`${label}.hiddenLine is required`);
      if (line.hiddenLine !== null) {
        const hiddenLabel = `${label}.hiddenLine`;
        assertCanonicalDomain(line.hiddenLine.stemId, STEM_ID_DOMAIN, `${hiddenLabel}.stemId`);
        assertCanonicalDomain(line.hiddenLine.branchId, BRANCH_ID_DOMAIN, `${hiddenLabel}.branchId`);
        assertCanonicalDomain(line.hiddenLine.elementId, ELEMENT_ID_DOMAIN, `${hiddenLabel}.elementId`);
        assertCanonicalDomain(line.hiddenLine.relationId, RELATION_ID_DOMAIN, `${hiddenLabel}.relationId`);
        if (line.hiddenLine.sourcePosition !== line.position
          || BRANCH_ELEMENT_BY_ID.get(line.hiddenLine.branchId) !== line.hiddenLine.elementId
          || visibleRelations.has(line.hiddenLine.relationId)
          || hiddenRelations.has(line.hiddenLine.relationId)) {
          throw new Error(`${hiddenLabel} violates hidden-line source, element, or missing-relation invariants`);
        }
        const hiddenRelation = deriveRelation(
          parseCanonicalId(facts.primary.palaceElementId),
          parseCanonicalId(line.hiddenLine.elementId),
        );
        if (line.hiddenLine.relationId !== hiddenRelation) {
          throw new Error(`${hiddenLabel}.relationId does not match palace and hidden elements`);
        }
        hiddenRelations.add(line.hiddenLine.relationId);
      }
    }

    if (factSubset.includes("spirits")) {
      if (!line.spiritId || !expectedSpirits) throw new Error(`${label}.spiritId is required`);
      assertCanonicalDomain(line.spiritId, SPIRIT_ID_DOMAIN, `${label}.spiritId`);
      if (line.spiritId !== expectedSpirits[offset]) {
        throw new Error(`${label}.spiritId does not match the day-stem rotation`);
      }
    }
    if (factSubset.includes("strength")) {
      if (!line.stateIds || !ganzhi) throw new Error(`${label}.stateIds requires Ganzhi`);
      for (const [index, stateId] of line.stateIds.entries()) {
        assertCanonicalDomain(stateId, STATE_ID_DOMAIN, `${label}.stateIds[${index}]`);
      }
      const expectedStates = deriveStrengthStates(
        { branchId: parseCanonicalId(line.branchId) },
        ganzhi,
      );
      assertExactList(line.stateIds, expectedStates, `${label}.stateIds`);
    }
  }

  if (factSubset.includes("changed")) {
    if (!facts.changed) throw new Error("Changed subset requires facts.changed");
    const expectedBinary = caseChangedBinary(testCase);
    if (facts.changed.binary !== expectedBinary) {
      throw new Error("facts.changed.binary does not match the registered moving positions");
    }
    const expectedChanged = HEXAGRAM_BY_BINARY.get(expectedBinary);
    if (!expectedChanged) throw new Error(`Unknown canonical changed binary ${expectedBinary}`);
    assertCanonicalDomain(facts.changed.hexagramId, HEXAGRAM_ID_DOMAIN, "facts.changed.hexagramId");
    if (facts.changed.hexagramId !== expectedChanged.id) {
      throw new Error("facts.changed.hexagramId does not match its binary");
    }
    if (factSubset.includes("changed-palace")) {
      if (!facts.changed.palaceId) throw new Error("Changed-palace subset requires palaceId");
      assertCanonicalDomain(facts.changed.palaceId, PALACE_ID_DOMAIN, "facts.changed.palaceId");
      if (facts.changed.palaceId !== expectedChanged.palaceId) {
        throw new Error("facts.changed.palaceId does not match its binary");
      }
    }
    if (factSubset.includes("changed-structure")) {
      if (!facts.changed.palaceElementId || !facts.changed.generationId
        || facts.changed.worldLine === undefined || facts.changed.responseLine === undefined) {
        throw new Error("Changed-structure subset is incomplete");
      }
      assertCanonicalDomain(
        facts.changed.palaceElementId,
        ELEMENT_ID_DOMAIN,
        "facts.changed.palaceElementId",
      );
      assertCanonicalDomain(
        facts.changed.generationId,
        GENERATION_ID_DOMAIN,
        "facts.changed.generationId",
      );
      if (facts.changed.palaceElementId !== expectedChanged.palaceElementId
        || facts.changed.generationId !== expectedChanged.generationId
        || facts.changed.worldLine !== expectedChanged.worldLine
        || facts.changed.responseLine !== expectedChanged.responseLine) {
        throw new Error("facts.changed structure does not match its binary");
      }
    }
    for (const [index, line] of facts.changed.lines.entries()) {
      const label = `facts.changed.lines[${index}]`;
      assertCanonicalDomain(line.polarityId, POLARITY_ID_DOMAIN, `${label}.polarityId`);
      assertCanonicalDomain(line.stemId, STEM_ID_DOMAIN, `${label}.stemId`);
      assertCanonicalDomain(line.branchId, BRANCH_ID_DOMAIN, `${label}.branchId`);
      assertCanonicalDomain(line.elementId, ELEMENT_ID_DOMAIN, `${label}.elementId`);
      assertCanonicalDomain(line.relationId, RELATION_ID_DOMAIN, `${label}.relationId`);
      const expectedPolarity = expectedBinary[line.position - 1] === "1"
        ? "liuyao.polarity.yang"
        : "liuyao.polarity.yin";
      if (line.polarityId !== expectedPolarity) {
        throw new Error(`${label}.polarityId does not match the changed binary`);
      }
      if (BRANCH_ELEMENT_BY_ID.get(line.branchId) !== line.elementId) {
        throw new Error(`${label}.elementId does not match its branch`);
      }
      const sourcePalaceElementId = sourceId === YAOMANCY_SOURCE_ID
        ? expectedChanged.palaceElementId
        : facts.primary.palaceElementId;
      const expectedRelation = deriveRelation(
        parseCanonicalId(sourcePalaceElementId),
        parseCanonicalId(line.elementId),
      );
      if (line.relationId !== expectedRelation) {
        const convention = sourceId === YAOMANCY_SOURCE_ID
          ? "changed palace"
          : "primary palace";
        throw new Error(
          `${label}.relationId does not match the source-specific ${convention} derivation`,
        );
      }
    }
  }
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
  const includeHidden = factSubset.includes("hidden-lines");
  const facts: NormalizedOracleFacts = {
    primary: normalizedPrimary(field(raw, "primary", "facts"), "facts.primary"),
    lines: strictArray(field(raw, "lines", "facts"), "facts.lines", 6)
      .map((line, offset) => normalizedLine(
        line,
        offset,
        includeHidden,
        includeSpirit,
        includeStrength,
      )),
  };
  if (factSubset.includes("changed")) {
    const changedKeys = [
      "binary",
      "hexagramId",
      "lines",
    ];
    if (factSubset.includes("changed-palace")) changedKeys.push("palaceId");
    if (factSubset.includes("changed-structure")) {
      changedKeys.push("palaceElementId", "generationId", "worldLine", "responseLine");
    }
    const changed = ownRecord(field(raw, "changed", "facts"), "facts.changed", changedKeys);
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
    if (factSubset.includes("changed-palace")) {
      facts.changed.palaceId = stringValue(
        field(changed, "palaceId", "facts.changed"),
        "facts.changed.palaceId",
      );
    }
    if (factSubset.includes("changed-structure")) {
      facts.changed.palaceElementId = stringValue(
        field(changed, "palaceElementId", "facts.changed"),
        "facts.changed.palaceElementId",
      );
      facts.changed.generationId = stringValue(
        field(changed, "generationId", "facts.changed"),
        "facts.changed.generationId",
      );
      facts.changed.worldLine = integerValue(
        field(changed, "worldLine", "facts.changed"),
        "facts.changed.worldLine",
        1,
        6,
      );
      facts.changed.responseLine = integerValue(
        field(changed, "responseLine", "facts.changed"),
        "facts.changed.responseLine",
        1,
        6,
      );
    }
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
  assertNormalizedFactSemantics(facts, testCase, sourceId);
  return facts;
}

function expectedExtractor(sourceId: OracleSourceId): OracleFixtureDocument["extractor"] {
  const commonExclusions = [
    "kingWenNumber/lowerTrigramId/upperTrigramId: upstream chart surfaces do not publish these canonical fields",
    "line.value/changing and cast metadata: deterministic case inputs, not independent oracle facts",
    "system/schemaVersion/schoolProfileId/lineOrder/context/display/provenance: Inner Lens transport and presentation fields, not upstream chart facts",
  ];
  return sourceId === YAOMANCY_SOURCE_ID
    ? {
        mode: "detached-pinned-upstream-python",
        python: "3.11",
        dependencyPins: [...ORACLE_DEPENDENCY_PINS],
        entrypoints: ["compute_four_pillars", "cast_chart", "build_reading", "find_fushen"],
        limitation: "Strength markers use the pinned force_entry and structured build_reading flags; exact solar-term values remain source-specific. Hidden lines and complete changed-chart palace structure are included from the pinned chart surface.",
        exclusions: commonExclusions,
      }
    : {
        mode: "detached-pinned-upstream-python",
        python: "3.11",
        dependencyPins: [...ORACLE_DEPENDENCY_PINS],
        entrypoints: ["Najia.compile"],
        limitation: "Bopo does not publish per-line strength markers; hidden lines and changed palace are included from data['hide'] and data['bian'], while changed-line relations retain its primary-palace compiler behavior.",
        exclusions: [
          "changed.palaceElementId/generationId/worldLine/responseLine: data['bian'] does not publish them",
          "line.stateIds: Bopo does not publish per-line strength markers",
          ...commonExclusions,
        ],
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
  if (fixtureHash !== sha256(entries)) throw new Error(`${label} fixture hash mismatch`);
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
  const includeHidden = factSubset.includes("hidden-lines");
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
      if (includeHidden) {
        normalized.hiddenLine = line.hiddenLine === null ? null : { ...line.hiddenLine };
      }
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
    if (factSubset.includes("changed-palace")) {
      facts.changed.palaceId = reading.changed.palaceId;
    }
    if (factSubset.includes("changed-structure")) {
      facts.changed.palaceElementId = reading.changed.palaceElementId;
      facts.changed.generationId = reading.changed.generationId;
      facts.changed.worldLine = reading.changed.worldLine;
      facts.changed.responseLine = reading.changed.responseLine;
    }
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

function assertDisputesDerivedFromValidatedObservations(
  disputes: readonly StoredOracleDispute[],
  observations: readonly OracleDifference[],
): void {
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

  for (const fixture of [yaomancy, bopo]) {
    const staticEntries = fixture.entries.filter((entry) => entry.caseId.startsWith("static-"));
    const hiddenCounts = staticEntries.map((entry) =>
      entry.facts.lines.filter((line) => line.hiddenLine !== null).length
    );
    const affectedCases = hiddenCounts.filter((count) => count > 0).length;
    const hiddenFacts = hiddenCounts.reduce((sum, count) => sum + count, 0);
    if (affectedCases !== 44 || hiddenFacts !== 56
      || hiddenCounts.filter((count) => count === 0).length !== 20
      || hiddenCounts.filter((count) => count === 1).length !== 32
      || hiddenCounts.filter((count) => count === 2).length !== 12) {
      throw new Error(`${fixture.sourceId} hidden-line coverage must be 44 cases and 56 facts`);
    }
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

  const voidPairByName = new Map<string, readonly string[]>([
    ["zi-chou", ["common.branch.zi", "common.branch.chou"]],
    ["yin-mao", ["common.branch.yin", "common.branch.mao"]],
    ["chen-si", ["common.branch.chen", "common.branch.si"]],
    ["wu-wei", ["common.branch.wu", "common.branch.wei"]],
    ["shen-you", ["common.branch.shen", "common.branch.you"]],
    ["xu-hai", ["common.branch.xu", "common.branch.hai"]],
  ]);
  for (const testCase of cases.filter(({ caseId }) => caseId.startsWith("landmark-void-"))) {
    const pairName = testCase.caseId.slice("landmark-void-".length);
    const expectedPair = voidPairByName.get(pairName);
    if (!expectedPair) throw new Error(`Unknown named void landmark ${testCase.caseId}`);
    const coverageLabels = testCase.coverage.filter((label) => label.startsWith("void-pair-"));
    if (coverageLabels.length !== 1 || coverageLabels[0] !== `void-pair-${pairName}`) {
      throw new Error(`${testCase.caseId} coverage label does not match its identity`);
    }
    const index = cases.indexOf(testCase);
    for (const fixture of [yaomancy, bopo]) {
      const actual = fixture.entries[index]?.facts.ganzhi?.voidBranchIds;
      if (JSON.stringify(actual) !== JSON.stringify(expectedPair)) {
        throw new Error(`${fixture.sourceId} ${testCase.caseId} void facts do not match its identity`);
      }
    }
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
  const calendarBoundary = checkCalendarBoundaryResolution(root);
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
  assertDisputesDerivedFromValidatedObservations(disputes, observations);
  assertDisputesResolved(disputes);

  return {
    caseCount: cases.length,
    staticCaseCount: cases.filter((testCase) => testCase.kind === "static").length,
    landmarkCaseCount: cases.filter((testCase) => testCase.kind === "landmark").length,
    disputeCount: disputes.length + calendarBoundary.disputeCount,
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

import type { EightChar } from "lunar-typescript";

import { parseCanonicalId, type CanonicalId } from "../../standards/canonical-id.js";
import type { SourceRef } from "../../standards/types.js";
import { baziStaticTables, type BaziRelationPattern } from "./static-tables.js";
import {
  BAZI_CALCULATION_SCHEMA_VERSION,
  type BaziPillarFact,
  type BaziProfile,
  type BaziRelationFact,
} from "./types.js";

type BaziPillarPosition = BaziPillarFact["position"];

export interface RawBaziLuckPillar {
  readonly step: number;
  readonly ganZhi: string;
  readonly startYear: number;
  readonly endYear: number;
}

export interface BaziAdapterInput {
  readonly eightChar: EightChar;
  readonly luckPillars: readonly RawBaziLuckPillar[];
  readonly assumptions: readonly string[];
  readonly display: Record<string, unknown>;
}

const STEM_IDS = Object.freeze({
  "甲": parseCanonicalId("common.stem.jia"),
  "乙": parseCanonicalId("common.stem.yi"),
  "丙": parseCanonicalId("common.stem.bing"),
  "丁": parseCanonicalId("common.stem.ding"),
  "戊": parseCanonicalId("common.stem.wu"),
  "己": parseCanonicalId("common.stem.ji"),
  "庚": parseCanonicalId("common.stem.geng"),
  "辛": parseCanonicalId("common.stem.xin"),
  "壬": parseCanonicalId("common.stem.ren"),
  "癸": parseCanonicalId("common.stem.gui"),
} satisfies Record<string, CanonicalId>);

const BRANCH_IDS = Object.freeze({
  "子": parseCanonicalId("common.branch.zi"),
  "丑": parseCanonicalId("common.branch.chou"),
  "寅": parseCanonicalId("common.branch.yin"),
  "卯": parseCanonicalId("common.branch.mao"),
  "辰": parseCanonicalId("common.branch.chen"),
  "巳": parseCanonicalId("common.branch.si"),
  "午": parseCanonicalId("common.branch.wu"),
  "未": parseCanonicalId("common.branch.wei"),
  "申": parseCanonicalId("common.branch.shen"),
  "酉": parseCanonicalId("common.branch.you"),
  "戌": parseCanonicalId("common.branch.xu"),
  "亥": parseCanonicalId("common.branch.hai"),
} satisfies Record<string, CanonicalId>);

export const BAZI_TEN_GOD_IDS = Object.freeze({
  "比肩": parseCanonicalId("bazi.ten-god.friend"),
  "劫财": parseCanonicalId("bazi.ten-god.rob-wealth"),
  "食神": parseCanonicalId("bazi.ten-god.eating-god"),
  "伤官": parseCanonicalId("bazi.ten-god.hurting-officer"),
  "偏财": parseCanonicalId("bazi.ten-god.indirect-wealth"),
  "正财": parseCanonicalId("bazi.ten-god.direct-wealth"),
  "七杀": parseCanonicalId("bazi.ten-god.seven-killings"),
  "偏官": parseCanonicalId("bazi.ten-god.seven-killings"),
  "正官": parseCanonicalId("bazi.ten-god.direct-officer"),
  "偏印": parseCanonicalId("bazi.ten-god.indirect-resource"),
  "枭神": parseCanonicalId("bazi.ten-god.indirect-resource"),
  "正印": parseCanonicalId("bazi.ten-god.direct-resource"),
} satisfies Record<string, CanonicalId>);

export const BAZI_RELATION_IDS = Object.freeze({
  combination: parseCanonicalId("bazi.relation.combination"),
  clash: parseCanonicalId("bazi.relation.clash"),
  punishment: parseCanonicalId("bazi.relation.punishment"),
  harm: parseCanonicalId("bazi.relation.harm"),
  destruction: parseCanonicalId("bazi.relation.destruction"),
  "stem-combination": parseCanonicalId("bazi.relation.stem-combination"),
  "branch-trine": parseCanonicalId("bazi.relation.branch-trine"),
} satisfies Record<string, CanonicalId>);

function mappedId(
  mapping: Readonly<Record<string, CanonicalId>>,
  kind: string,
  label: string,
): CanonicalId {
  if (!Object.hasOwn(mapping, label)) throw new Error(`Unknown Bazi ${kind} label: ${label}`);
  return mapping[label]!;
}

export function canonicalStem(label: string): CanonicalId {
  return mappedId(STEM_IDS, "stem", label);
}

export function canonicalBranch(label: string): CanonicalId {
  return mappedId(BRANCH_IDS, "branch", label);
}

export function canonicalTenGod(label: string): CanonicalId {
  return mappedId(BAZI_TEN_GOD_IDS, "ten-god", label);
}

export function canonicalNayin(label: string): CanonicalId {
  return mappedId(baziStaticTables.nayinIdByLabel, "nayin", label);
}

export function canonicalRelation(label: string): CanonicalId {
  return mappedId(BAZI_RELATION_IDS, "relation", label);
}

export const baziCanonicalDomains = Object.freeze({
  stems: Object.freeze(Object.values(STEM_IDS)),
  branches: Object.freeze(Object.values(BRANCH_IDS)),
  tenGods: Object.freeze([...new Set(Object.values(BAZI_TEN_GOD_IDS))]),
  nayins: Object.freeze([...new Set(Object.values(baziStaticTables.nayinIdByLabel))]),
  relations: Object.freeze(Object.values(BAZI_RELATION_IDS)),
});

const STEM_LABEL_BY_ID = new Map<CanonicalId, string>(Object.entries(STEM_IDS).map(([label, id]) => [id, label]));
const BRANCH_LABEL_BY_ID = new Map<CanonicalId, string>(Object.entries(BRANCH_IDS).map(([label, id]) => [id, label]));

/** Reverse of `canonicalStem`: the traditional Chinese display label for a canonical stem ID. */
export function stemLabelForId(stemId: CanonicalId): string {
  const label = STEM_LABEL_BY_ID.get(stemId);
  if (label === undefined) throw new Error(`Unknown canonical stem ID: ${stemId}`);
  return label;
}

/** Reverse of `canonicalBranch`: the traditional Chinese display label for a canonical branch ID. */
export function branchLabelForId(branchId: CanonicalId): string {
  const label = BRANCH_LABEL_BY_ID.get(branchId);
  if (label === undefined) throw new Error(`Unknown canonical branch ID: ${branchId}`);
  return label;
}
const STEM_TRAITS = new Map<CanonicalId, { readonly element: "wood" | "fire" | "earth" | "metal" | "water"; readonly yang: boolean }>([
  [STEM_IDS["甲"], { element: "wood", yang: true }], [STEM_IDS["乙"], { element: "wood", yang: false }],
  [STEM_IDS["丙"], { element: "fire", yang: true }], [STEM_IDS["丁"], { element: "fire", yang: false }],
  [STEM_IDS["戊"], { element: "earth", yang: true }], [STEM_IDS["己"], { element: "earth", yang: false }],
  [STEM_IDS["庚"], { element: "metal", yang: true }], [STEM_IDS["辛"], { element: "metal", yang: false }],
  [STEM_IDS["壬"], { element: "water", yang: true }], [STEM_IDS["癸"], { element: "water", yang: false }],
]);

function generates(left: string, right: string): boolean {
  return (left === "wood" && right === "fire") || (left === "fire" && right === "earth")
    || (left === "earth" && right === "metal") || (left === "metal" && right === "water")
    || (left === "water" && right === "wood");
}

function controls(left: string, right: string): boolean {
  return (left === "wood" && right === "earth") || (left === "fire" && right === "metal")
    || (left === "earth" && right === "water") || (left === "metal" && right === "wood")
    || (left === "water" && right === "fire");
}

/** Source-locked Ten-God derivation shared by the calculator adapter and runtime parser. */
export function canonicalTenGodForStem(dayMasterId: CanonicalId, subjectStemId: CanonicalId): CanonicalId {
  const dayMaster = STEM_TRAITS.get(dayMasterId);
  const subject = STEM_TRAITS.get(subjectStemId);
  if (dayMaster === undefined || subject === undefined) throw new Error("Bazi Ten-God derivation requires canonical stem identities");
  const samePolarity = dayMaster.yang === subject.yang;
  if (dayMaster.element === subject.element) return samePolarity ? BAZI_TEN_GOD_IDS["比肩"] : BAZI_TEN_GOD_IDS["劫财"];
  if (generates(dayMaster.element, subject.element)) return samePolarity ? BAZI_TEN_GOD_IDS["食神"] : BAZI_TEN_GOD_IDS["伤官"];
  if (controls(dayMaster.element, subject.element)) return samePolarity ? BAZI_TEN_GOD_IDS["偏财"] : BAZI_TEN_GOD_IDS["正财"];
  if (controls(subject.element, dayMaster.element)) return samePolarity ? BAZI_TEN_GOD_IDS["七杀"] : BAZI_TEN_GOD_IDS["正官"];
  if (generates(subject.element, dayMaster.element)) return samePolarity ? BAZI_TEN_GOD_IDS["偏印"] : BAZI_TEN_GOD_IDS["正印"];
  throw new Error("Bazi Ten-God derivation requires a complete five-element cycle");
}

/** Exact Nayin identity for a valid sexagenary stem/branch pair. */
export function canonicalNayinForStemBranch(stemId: CanonicalId, branchId: CanonicalId): CanonicalId {
  const stem = STEM_LABEL_BY_ID.get(stemId);
  const branch = BRANCH_LABEL_BY_ID.get(branchId);
  const nayinId = stem === undefined || branch === undefined ? undefined
    : (baziStaticTables.nayinByGanzhi as Readonly<Record<string, CanonicalId>>)[`${stem}${branch}`];
  if (nayinId === undefined) throw new Error("Bazi stem/branch pair is not a valid source-locked sexagenary identity");
  return nayinId;
}

/** Occurrence-aligned exact Ten-God identities for one pillar. */
export function expectedBaziPillarTenGodIds(
  dayMasterId: CanonicalId,
  position: BaziPillarPosition,
  stemId: CanonicalId,
  hiddenStemIds: readonly CanonicalId[],
): CanonicalId[] {
  return [
    ...(position === "day" ? [] : [canonicalTenGodForStem(dayMasterId, stemId)]),
    ...hiddenStemIds.map((hiddenStemId) => canonicalTenGodForStem(dayMasterId, hiddenStemId)),
  ];
}

/** Validates the exact, non-overlapping luck-pillar sequence emitted by the adapter. */
export function assertCanonicalBaziLuckPillars(value: readonly BaziProfile["luckPillars"][number][]): void {
  let previousEndYear: number | undefined;
  value.forEach((luck, index) => {
    if (!Number.isInteger(luck.step) || luck.step !== index + 1
      || !Number.isInteger(luck.startYear) || !Number.isInteger(luck.endYear)
      || luck.startYear > luck.endYear) {
      throw new Error("Bazi luck pillars must have consecutive steps and ordered years.");
    }
    if (previousEndYear !== undefined && luck.startYear <= previousEndYear) {
      throw new Error("Bazi luck pillars must have ordered, non-overlapping chronology.");
    }
    canonicalNayinForStemBranch(luck.stemId, luck.branchId);
    previousEndYear = luck.endYear;
  });
}

function assertEightChar(value: unknown): asserts value is EightChar {
  if (
    typeof value !== "object" || value === null
    || typeof (value as EightChar).getYearGan !== "function"
    || typeof (value as EightChar).getTimeZhi !== "function"
    || typeof (value as EightChar).getDayShiShenZhi !== "function"
  ) {
    throw new Error("Bazi adapter requires a lunar-typescript EightChar instance");
  }
}

function sameIds(left: readonly CanonicalId[], right: readonly CanonicalId[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function adaptPillar(input: {
  readonly position: BaziPillarPosition;
  readonly stemLabel: string;
  readonly branchLabel: string;
  readonly hiddenStemLabels: readonly string[];
  readonly visibleTenGodLabel: string | null;
  readonly hiddenTenGodLabels: readonly string[];
  readonly nayinLabel: string;
}): BaziPillarFact {
  const stemId = canonicalStem(input.stemLabel);
  const branchId = canonicalBranch(input.branchLabel);
  const hiddenStemIds = input.hiddenStemLabels.map(canonicalStem);
  const hiddenStemsByBranch = baziStaticTables.hiddenStemsByBranch as Readonly<
    Record<string, readonly CanonicalId[]>
  >;
  const sourceLockedHiddenStems = hiddenStemsByBranch[branchId];
  if (sourceLockedHiddenStems === undefined || !sameIds(hiddenStemIds, sourceLockedHiddenStems)) {
    throw new Error(`Bazi hidden-stem source mismatch for ${input.branchLabel}`);
  }

  const tenGodLabels = input.visibleTenGodLabel === null
    ? [...input.hiddenTenGodLabels]
    : [input.visibleTenGodLabel, ...input.hiddenTenGodLabels];
  if (input.hiddenTenGodLabels.length !== hiddenStemIds.length) {
    throw new Error(`Bazi hidden-stem/Ten-God count mismatch for ${input.position} pillar`);
  }

  const nayinId = canonicalNayin(input.nayinLabel);
  const sourceLockedNayin = canonicalNayinForStemBranch(stemId, branchId);
  if (sourceLockedNayin !== nayinId) throw new Error(`Bazi Nayin source mismatch for ${input.stemLabel}${input.branchLabel}`);

  return {
    position: input.position,
    stemId,
    branchId,
    hiddenStemIds,
    tenGodIds: tenGodLabels.map(canonicalTenGod),
    nayinId,
  };
}

function selectPatternParticipants(
  pattern: BaziRelationPattern,
  pillars: readonly BaziPillarFact[],
  domain: "stem" | "branch",
): BaziPillarFact[][] {
  const wanted = pattern.participantIds;
  const matches: BaziPillarFact[][] = [];
  const ids = pillars.map((pillar) => domain === "stem" ? pillar.stemId : pillar.branchId);

  function visit(start: number, selected: number[]): void {
    if (selected.length === wanted.length) {
      const available = [...wanted];
      for (const index of selected) {
        const candidate = ids[index]!;
        const wantedIndex = available.indexOf(candidate);
        if (wantedIndex === -1) return;
        available.splice(wantedIndex, 1);
      }
      if (available.length === 0) matches.push(selected.map((index) => pillars[index]!));
      return;
    }

    for (let index = start; index <= pillars.length - (wanted.length - selected.length); index += 1) {
      visit(index + 1, [...selected, index]);
    }
  }

  visit(0, []);
  return matches;
}

function factsForPatterns(
  patterns: readonly BaziRelationPattern[],
  pillars: readonly BaziPillarFact[],
  domain: "stem" | "branch",
): BaziRelationFact[] {
  return patterns.flatMap((pattern) => selectPatternParticipants(pattern, pillars, domain).map((participants) => ({
    relationId: pattern.relationId,
    participantIds: participants.map((pillar) => domain === "stem" ? pillar.stemId : pillar.branchId),
    pillarPositions: participants.map((pillar) => pillar.position),
    // Traditional element associations are metadata, not confirmed transformations.
    transformedElementId: null,
  })));
}

export function deriveBaziRelations(
  pillars: readonly BaziPillarFact[],
): BaziRelationFact[] {
  if (pillars.length !== 4) throw new Error("Bazi relations require exactly four pillars");
  const relationTables = baziStaticTables.relations;
  return [
    ...factsForPatterns(relationTables.branchCombinations, pillars, "branch"),
    ...factsForPatterns(relationTables.branchClashes, pillars, "branch"),
    ...factsForPatterns(relationTables.branchPunishments, pillars, "branch"),
    ...factsForPatterns(relationTables.branchHarms, pillars, "branch"),
    ...factsForPatterns(relationTables.branchDestructions, pillars, "branch"),
    ...factsForPatterns(relationTables.stemCombinations, pillars, "stem"),
    ...factsForPatterns(relationTables.branchTrines, pillars, "branch"),
  ];
}

function adaptLuckPillar(raw: RawBaziLuckPillar): BaziProfile["luckPillars"][number] {
  const labels = Array.from(raw.ganZhi);
  if (labels.length !== 2) throw new Error(`Unknown Bazi luck-pillar label: ${raw.ganZhi}`);
  return {
    step: raw.step,
    stemId: canonicalStem(labels[0]!),
    branchId: canonicalBranch(labels[1]!),
    startYear: raw.startYear,
    endYear: raw.endYear,
  };
}

const UNSAFE_DISPLAY_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function cloneDisplayValue(value: unknown, path: string, ancestors: Set<object>): unknown {
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error(`${path} must contain only finite JSON numbers`);
    return value;
  }
  if (typeof value !== "object") {
    throw new Error(`${path} must contain only JSON-compatible values`);
  }
  if (ancestors.has(value)) throw new Error(`Cycle detected at ${path}`);

  const array = Array.isArray(value);
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== (array ? Array.prototype : Object.prototype)) {
    throw new Error(`Unsafe custom prototype at ${path}`);
  }

  const keys = Reflect.ownKeys(value);
  const descriptors = Object.getOwnPropertyDescriptors(value);
  const dataKeys: string[] = [];
  for (const key of keys) {
    if (typeof key === "symbol") throw new Error(`Unsafe symbol key at ${path}`);
    if (array && key === "length") continue;
    if (UNSAFE_DISPLAY_KEYS.has(key)) throw new Error(`Unsafe key ${key} at ${path}`);
    const descriptor = descriptors[key];
    if (!descriptor || descriptor.get !== undefined || descriptor.set !== undefined || !("value" in descriptor)) {
      throw new Error(`Unsafe accessor at ${path}.${key}`);
    }
    if (!descriptor.enumerable) throw new Error(`Unsafe non-enumerable property at ${path}.${key}`);
    dataKeys.push(key);
  }

  if (array) {
    if (dataKeys.length !== value.length || dataKeys.some((key, index) => key !== String(index))) {
      throw new Error(`Array at ${path} must be dense and contain no custom fields`);
    }
  }

  ancestors.add(value);
  try {
    if (array) {
      return dataKeys.map((key) => cloneDisplayValue(
        (descriptors[key] as PropertyDescriptor & { value: unknown }).value,
        `${path}[${key}]`,
        ancestors,
      ));
    }

    const clone: Record<string, unknown> = {};
    for (const key of dataKeys) {
      clone[key] = cloneDisplayValue(
        (descriptors[key] as PropertyDescriptor & { value: unknown }).value,
        `${path}.${key}`,
        ancestors,
      );
    }
    return clone;
  } finally {
    ancestors.delete(value);
  }
}

function cloneDisplay(display: Record<string, unknown>): Record<string, unknown> {
  return cloneDisplayValue(display, "Bazi display", new Set()) as Record<string, unknown>;
}

export function adaptBaziProfile(
  raw: BaziAdapterInput,
  provenance: readonly SourceRef[],
): BaziProfile {
  assertEightChar(raw?.eightChar);
  if (!Array.isArray(raw.luckPillars) || !Array.isArray(raw.assumptions)) {
    throw new Error("Bazi adapter requires complete luck-pillar and assumption data");
  }
  if (typeof raw.display !== "object" || raw.display === null) {
    throw new Error("Bazi adapter requires a display compatibility object");
  }
  if (provenance.length === 0) throw new Error("Bazi adapter requires source provenance");

  const eightChar = raw.eightChar;
  if (eightChar.getDayShiShenGan() !== "日主") {
    throw new Error(`Unknown Bazi day-master label: ${eightChar.getDayShiShenGan()}`);
  }

  const pillars: BaziProfile["pillars"] = [
    adaptPillar({
      position: "year",
      stemLabel: eightChar.getYearGan(), branchLabel: eightChar.getYearZhi(),
      hiddenStemLabels: eightChar.getYearHideGan(),
      visibleTenGodLabel: eightChar.getYearShiShenGan(),
      hiddenTenGodLabels: eightChar.getYearShiShenZhi(), nayinLabel: eightChar.getYearNaYin(),
    }),
    adaptPillar({
      position: "month",
      stemLabel: eightChar.getMonthGan(), branchLabel: eightChar.getMonthZhi(),
      hiddenStemLabels: eightChar.getMonthHideGan(),
      visibleTenGodLabel: eightChar.getMonthShiShenGan(),
      hiddenTenGodLabels: eightChar.getMonthShiShenZhi(), nayinLabel: eightChar.getMonthNaYin(),
    }),
    adaptPillar({
      position: "day",
      stemLabel: eightChar.getDayGan(), branchLabel: eightChar.getDayZhi(),
      hiddenStemLabels: eightChar.getDayHideGan(), visibleTenGodLabel: null,
      hiddenTenGodLabels: eightChar.getDayShiShenZhi(), nayinLabel: eightChar.getDayNaYin(),
    }),
    adaptPillar({
      position: "hour",
      stemLabel: eightChar.getTimeGan(), branchLabel: eightChar.getTimeZhi(),
      hiddenStemLabels: eightChar.getTimeHideGan(),
      visibleTenGodLabel: eightChar.getTimeShiShenGan(),
      hiddenTenGodLabels: eightChar.getTimeShiShenZhi(), nayinLabel: eightChar.getTimeNaYin(),
    }),
  ];

  for (const pillar of pillars) {
    const expectedTenGodIds = expectedBaziPillarTenGodIds(pillars[2].stemId, pillar.position, pillar.stemId, pillar.hiddenStemIds);
    if (!sameIds(pillar.tenGodIds, expectedTenGodIds)) throw new Error(`Bazi Ten-God source mismatch for ${pillar.position} pillar`);
  }
  const luckPillars = raw.luckPillars.map(adaptLuckPillar);
  assertCanonicalBaziLuckPillars(luckPillars);

  return {
    system: "bazi",
    schemaVersion: BAZI_CALCULATION_SCHEMA_VERSION,
    schoolProfileId: parseCanonicalId("bazi.school.ziping-structure.v1"),
    pillars,
    dayMasterId: pillars[2].stemId,
    relationFacts: deriveBaziRelations(pillars),
    luckPillars,
    assumptions: [...raw.assumptions],
    provenance: provenance.map((source) => ({ ...source })),
    display: cloneDisplay(raw.display),
  };
}

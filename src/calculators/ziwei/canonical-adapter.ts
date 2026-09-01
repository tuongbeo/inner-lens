import { parseCanonicalId, type CanonicalId } from "../../standards/canonical-id.js";
import type { SourceRef } from "../../standards/types.js";
import { ziweiStaticTables, type ZiweiStarIdentityRecord } from "./static-tables.js";
import {
  ZIWEI_CALCULATION_SCHEMA_VERSION,
  type ZiweiPalaceFact,
  type ZiweiProfile,
  type ZiweiStarFact,
} from "./types.js";

type StarCategory = ZiweiStarIdentityRecord["sourceCategory"];

interface RawStar {
  readonly name: string;
  readonly type: string;
  readonly scope: string;
  readonly brightness?: string;
  readonly mutagen?: string;
}

interface RawPalace {
  readonly index: number;
  readonly name: string;
  readonly earthlyBranch: string;
  readonly heavenlyStem: string;
  readonly isBodyPalace: boolean;
  readonly majorStars: readonly RawStar[];
  readonly minorStars: readonly RawStar[];
  readonly adjectiveStars: readonly RawStar[];
  readonly changsheng12?: string;
  readonly decadal?: {
    readonly range?: readonly number[];
    readonly heavenlyStem?: string;
    readonly earthlyBranch?: string;
  };
  readonly ages?: readonly number[];
}

interface RawChart {
  readonly solarDate: string;
  readonly lunarDate: string;
  readonly chineseDate: string;
  readonly earthlyBranchOfSoulPalace: string;
  readonly earthlyBranchOfBodyPalace: string;
  readonly soul: string;
  readonly body: string;
  readonly fiveElementsClass: string;
  readonly palaces: readonly RawPalace[];
}

const STEM_IDS = new Map<string, CanonicalId>([
  ["甲", parseCanonicalId("common.stem.jia")],
  ["乙", parseCanonicalId("common.stem.yi")],
  ["丙", parseCanonicalId("common.stem.bing")],
  ["丁", parseCanonicalId("common.stem.ding")],
  ["戊", parseCanonicalId("common.stem.wu")],
  ["己", parseCanonicalId("common.stem.ji")],
  ["庚", parseCanonicalId("common.stem.geng")],
  ["辛", parseCanonicalId("common.stem.xin")],
  ["壬", parseCanonicalId("common.stem.ren")],
  ["癸", parseCanonicalId("common.stem.gui")],
]);

const BRANCH_IDS = new Map<string, CanonicalId>([
  ["子", parseCanonicalId("common.branch.zi")],
  ["丑", parseCanonicalId("common.branch.chou")],
  ["寅", parseCanonicalId("common.branch.yin")],
  ["卯", parseCanonicalId("common.branch.mao")],
  ["辰", parseCanonicalId("common.branch.chen")],
  ["巳", parseCanonicalId("common.branch.si")],
  ["午", parseCanonicalId("common.branch.wu")],
  ["未", parseCanonicalId("common.branch.wei")],
  ["申", parseCanonicalId("common.branch.shen")],
  ["酉", parseCanonicalId("common.branch.you")],
  ["戌", parseCanonicalId("common.branch.xu")],
  ["亥", parseCanonicalId("common.branch.hai")],
]);

function normalizeLabel(label: string): string {
  return label.normalize("NFC").trim().toLocaleLowerCase("en-US");
}

function identityMap(
  records: readonly { readonly id: CanonicalId; readonly labels: Readonly<Record<string, string>>; readonly aliases: Readonly<Record<string, readonly string[]>> }[],
  kind: string,
): ReadonlyMap<string, CanonicalId> {
  const output = new Map<string, CanonicalId>();
  for (const record of records) {
    const labels = [...Object.values(record.labels), ...Object.values(record.aliases).flat()];
    for (const label of labels) {
      const key = normalizeLabel(label);
      const existing = output.get(key);
      if (existing !== undefined && existing !== record.id) {
        throw new Error(`Ambiguous Ziwei ${kind} alias: ${label}`);
      }
      output.set(key, record.id);
    }
  }
  return output;
}

const PALACE_IDS = identityMap(ziweiStaticTables.palaces, "palace");
const STAR_IDS = identityMap(ziweiStaticTables.stars, "star");
const TRANSFORMATION_IDS = identityMap(ziweiStaticTables.transformations, "transformation");
const BRIGHTNESS_IDS = identityMap(ziweiStaticTables.brightness, "brightness");

const STAR_TYPE_IDS = new Map<string, CanonicalId>([
  ["major:major", parseCanonicalId("ziwei.star-type.major")],
  ["minor:soft", parseCanonicalId("ziwei.star-type.minor-soft")],
  ["minor:tough", parseCanonicalId("ziwei.star-type.minor-tough")],
  ["minor:lucun", parseCanonicalId("ziwei.star-type.minor-lucun")],
  ["minor:tianma", parseCanonicalId("ziwei.star-type.minor-tianma")],
  ["adjective:adjective", parseCanonicalId("ziwei.star-type.adjective-adjective")],
  ["adjective:flower", parseCanonicalId("ziwei.star-type.adjective-flower")],
  ["adjective:helper", parseCanonicalId("ziwei.star-type.adjective-helper")],
]);

const SCOPE_IDS = new Map<string, CanonicalId>([
  ["origin", parseCanonicalId("ziwei.star-scope.natal")],
  ["decadal", parseCanonicalId("ziwei.star-scope.decadal")],
  ["yearly", parseCanonicalId("ziwei.star-scope.yearly")],
  ["monthly", parseCanonicalId("ziwei.star-scope.monthly")],
  ["daily", parseCanonicalId("ziwei.star-scope.daily")],
  ["hourly", parseCanonicalId("ziwei.star-scope.hourly")],
]);

const STAR_RECORD_BY_ID = new Map(ziweiStaticTables.stars.map((record) => [record.id, record] as const));
const STAR_ID_BY_SOURCE_KEY = new Map(ziweiStaticTables.stars.map((record) => [record.sourceKey, record.id] as const));
const BRANCH_BRIGHTNESS_INDEX = new Map<CanonicalId, number>([
  [BRANCH_IDS.get("寅")!, 0], [BRANCH_IDS.get("卯")!, 1], [BRANCH_IDS.get("辰")!, 2], [BRANCH_IDS.get("巳")!, 3],
  [BRANCH_IDS.get("午")!, 4], [BRANCH_IDS.get("未")!, 5], [BRANCH_IDS.get("申")!, 6], [BRANCH_IDS.get("酉")!, 7],
  [BRANCH_IDS.get("戌")!, 8], [BRANCH_IDS.get("亥")!, 9], [BRANCH_IDS.get("子")!, 10], [BRANCH_IDS.get("丑")!, 11],
]);
const ADAPTER_BRANCH_SEQUENCE = Object.freeze([...BRANCH_BRIGHTNESS_INDEX.keys()]);
const PALACE_SEQUENCE_FROM_LIFE = Object.freeze([
  "ziwei.palace.life", "ziwei.palace.parents", "ziwei.palace.fortune", "ziwei.palace.property",
  "ziwei.palace.career", "ziwei.palace.friends", "ziwei.palace.travel", "ziwei.palace.health",
  "ziwei.palace.wealth", "ziwei.palace.children", "ziwei.palace.spouse", "ziwei.palace.siblings",
].map(parseCanonicalId));
const SOURCE_BRIGHTNESS_BY_STAR_KEY = Object.freeze({
  ziweiMaj: ["wang", "wang", "de", "wang", "miao", "miao", "wang", "wang", "de", "wang", "ping", "miao"],
  tianjiMaj: ["de", "wang", "li", "ping", "miao", "xian", "de", "wang", "li", "ping", "miao", "xian"],
  taiyangMaj: ["wang", "miao", "wang", "wang", "wang", "de", "de", "xian", "bu", "xian", "xian", "bu"],
  wuquMaj: ["de", "li", "miao", "ping", "wang", "miao", "de", "li", "miao", "ping", "wang", "miao"],
  tiantongMaj: ["li", "ping", "ping", "miao", "xian", "bu", "wang", "ping", "ping", "miao", "wang", "bu"],
  lianzhenMaj: ["miao", "ping", "li", "xian", "ping", "li", "miao", "ping", "li", "xian", "ping", "li"],
  tianfuMaj: ["miao", "de", "miao", "de", "wang", "miao", "de", "wang", "miao", "de", "miao", "miao"],
  taiyinMaj: ["wang", "xian", "xian", "xian", "bu", "bu", "li", "bu", "wang", "miao", "miao", "miao"],
  tanlangMaj: ["ping", "li", "miao", "xian", "wang", "miao", "ping", "li", "miao", "xian", "wang", "miao"],
  jumenMaj: ["miao", "miao", "xian", "wang", "wang", "bu", "miao", "miao", "xian", "wang", "wang", "bu"],
  tianxiangMaj: ["miao", "xian", "de", "de", "miao", "de", "miao", "xian", "de", "de", "miao", "miao"],
  tianliangMaj: ["miao", "miao", "miao", "xian", "miao", "wang", "xian", "de", "miao", "xian", "miao", "wang"],
  qishaMaj: ["miao", "wang", "miao", "ping", "wang", "miao", "miao", "miao", "miao", "ping", "wang", "miao"],
  pojunMaj: ["de", "xian", "wang", "ping", "miao", "wang", "de", "xian", "wang", "ping", "miao", "wang"],
  wenchangMin: ["xian", "li", "de", "miao", "xian", "li", "de", "miao", "xian", "li", "de", "miao"],
  wenquMin: ["ping", "wang", "de", "miao", "xian", "wang", "de", "miao", "xian", "wang", "de", "miao"],
  huoxingMin: ["miao", "li", "xian", "de", "miao", "li", "xian", "de", "miao", "li", "xian", "de"],
  lingxingMin: ["miao", "li", "xian", "de", "miao", "li", "xian", "de", "miao", "li", "xian", "de"],
  qingyangMin: ["", "xian", "miao", "", "xian", "miao", "", "xian", "miao", "", "xian", "miao"],
  tuoluoMin: ["xian", "", "miao", "xian", "", "miao", "xian", "", "miao", "xian", "", "miao"],
} as const);
const NATAL_TRANSFORMATION_SOURCE_KEYS_BY_STEM = Object.freeze({
  "common.stem.jia": ["lianzhenMaj", "pojunMaj", "wuquMaj", "taiyangMaj"],
  "common.stem.yi": ["tianjiMaj", "tianliangMaj", "ziweiMaj", "taiyinMaj"],
  "common.stem.bing": ["tiantongMaj", "tianjiMaj", "wenchangMin", "lianzhenMaj"],
  "common.stem.ding": ["taiyinMaj", "tiantongMaj", "tianjiMaj", "jumenMaj"],
  "common.stem.wu": ["tanlangMaj", "taiyinMaj", "youbiMin", "tianjiMaj"],
  "common.stem.ji": ["wuquMaj", "tanlangMaj", "tianliangMaj", "wenquMin"],
  "common.stem.geng": ["taiyangMaj", "wuquMaj", "taiyinMaj", "tiantongMaj"],
  "common.stem.xin": ["jumenMaj", "taiyangMaj", "wenquMin", "wenchangMin"],
  "common.stem.ren": ["tianliangMaj", "ziweiMaj", "zuofuMin", "wuquMaj"],
  "common.stem.gui": ["pojunMaj", "jumenMaj", "taiyinMaj", "tanlangMaj"],
} as const);

function mappedId(mapping: ReadonlyMap<string, CanonicalId>, kind: string, label: string): CanonicalId {
  if (typeof label !== "string") throw new Error(`Unknown Ziwei ${kind} label: ${String(label)}`);
  const id = mapping.get(normalizeLabel(label));
  if (id === undefined) throw new Error(`Unknown Ziwei ${kind} label: ${label}`);
  return id;
}

export function canonicalPalace(label: string): CanonicalId {
  return mappedId(PALACE_IDS, "palace", label);
}

export function canonicalStar(label: string): CanonicalId {
  return mappedId(STAR_IDS, "star", label);
}

export function canonicalTransformation(label: string): CanonicalId {
  return mappedId(TRANSFORMATION_IDS, "transformation", label);
}

export function canonicalBrightness(label: string): CanonicalId {
  return mappedId(BRIGHTNESS_IDS, "brightness", label);
}

export function canonicalStarType(category: string, label: string): CanonicalId {
  return mappedId(STAR_TYPE_IDS, "star type", `${category}:${label}`);
}

export function canonicalScope(label: string): CanonicalId {
  return mappedId(SCOPE_IDS, "scope", label);
}

export function canonicalZiweiStem(label: string): CanonicalId {
  return mappedId(STEM_IDS, "stem", label);
}

export function canonicalZiweiBranch(label: string): CanonicalId {
  return mappedId(BRANCH_IDS, "branch", label);
}

function requireString(value: unknown, path: string): string {
  if (typeof value !== "string") throw new Error(`${path} must be a string`);
  return value;
}

function requireBoolean(value: unknown, path: string): boolean {
  if (typeof value !== "boolean") throw new Error(`${path} must be a boolean`);
  return value;
}

function requireFiniteNumber(value: unknown, path: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`${path} must be a finite number`);
  return value;
}

function requireArray(value: unknown, path: string): readonly unknown[] {
  if (!Array.isArray(value)) throw new Error(`${path} must be an array`);
  return value;
}

function assertRawChart(value: unknown): asserts value is RawChart {
  if (typeof value !== "object" || value === null) throw new Error("Ziwei adapter requires an iztro chart object");
  const chart = value as Partial<RawChart>;
  requireString(chart.solarDate, "Ziwei chart solarDate");
  requireString(chart.lunarDate, "Ziwei chart lunarDate");
  requireString(chart.chineseDate, "Ziwei chart chineseDate");
  requireString(chart.earthlyBranchOfSoulPalace, "Ziwei chart life-palace branch");
  requireString(chart.earthlyBranchOfBodyPalace, "Ziwei chart body-palace branch");
  requireString(chart.soul, "Ziwei chart soul star");
  requireString(chart.body, "Ziwei chart body star");
  requireString(chart.fiveElementsClass, "Ziwei chart five-elements class");
  if (!Array.isArray(chart.palaces)) throw new Error("Ziwei adapter requires exactly 12 palaces");
}

function assertRawPalace(value: unknown, position: number): asserts value is RawPalace {
  if (typeof value !== "object" || value === null) {
    throw new Error(`Ziwei palace at chart position ${position} must be an object`);
  }
  const palace = value as Partial<RawPalace>;
  const index = requireFiniteNumber(palace.index, `Ziwei palace index at chart position ${position}`);
  if (!Number.isInteger(index) || index !== position) {
    throw new Error(`Ziwei palace index mismatch at chart position ${position}`);
  }
  requireString(palace.name, `Ziwei palace name at chart position ${position}`);
  requireString(palace.earthlyBranch, `Ziwei palace branch at chart position ${position}`);
  requireString(palace.heavenlyStem, `Ziwei palace stem at chart position ${position}`);
  requireBoolean(palace.isBodyPalace, `Ziwei palace body flag at chart position ${position}`);
  requireArray(palace.majorStars, `Ziwei major stars at chart position ${position}`);
  requireArray(palace.minorStars, `Ziwei minor stars at chart position ${position}`);
  requireArray(palace.adjectiveStars, `Ziwei adjective stars at chart position ${position}`);
}

function assertRawStar(value: unknown, category: StarCategory, path: string): asserts value is RawStar {
  if (typeof value !== "object" || value === null) throw new Error(`${path} must be a star object`);
  const star = value as Partial<RawStar>;
  requireString(star.name, `${path}.name`);
  const type = requireString(star.type, `${path}.type`);
  requireString(star.scope, `${path}.scope`);
  if (star.brightness !== undefined) requireString(star.brightness, `${path}.brightness`);
  if (star.mutagen !== undefined) requireString(star.mutagen, `${path}.mutagen`);
  canonicalStarType(category, type);
}

function adaptStar(raw: RawStar, category: StarCategory, branchId: CanonicalId): ZiweiStarFact {
  const starId = canonicalStar(raw.name);
  const sourceRecord = STAR_RECORD_BY_ID.get(starId);
  if (sourceRecord === undefined || sourceRecord.sourceCategory !== category || sourceRecord.sourceType !== raw.type) {
    throw new Error(`Ziwei star source category mismatch: ${category}:${raw.type}:${raw.name}`);
  }
  const fact = {
    starId,
    typeId: canonicalStarType(category, raw.type),
    scopeId: canonicalScope(raw.scope),
    brightnessId: raw.brightness === undefined || raw.brightness === ""
      ? null
      : canonicalBrightness(raw.brightness),
    transformationId: raw.mutagen === undefined || raw.mutagen === ""
      ? null
      : canonicalTransformation(raw.mutagen),
  };
  if (!isCanonicalZiweiStarFact(fact, branchId)) throw new Error(`Ziwei star tuple source mismatch: ${raw.name}`);
  return fact;
}

/** Validates the identity tuple emitted by the pinned Ziwei adapter tables. */
export function isCanonicalZiweiStarFact(value: unknown, branchId: CanonicalId): value is ZiweiStarFact {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const star = value as Partial<ZiweiStarFact>;
  const sourceRecord = star.starId === undefined ? undefined : STAR_RECORD_BY_ID.get(star.starId);
  if (sourceRecord === undefined || typeof star.typeId !== "string" || typeof star.scopeId !== "string") return false;
  if (star.typeId !== canonicalStarType(sourceRecord.sourceCategory, sourceRecord.sourceType)) return false;
  if (star.scopeId !== canonicalScope("origin")) return false;
  const branchIndex = BRANCH_BRIGHTNESS_INDEX.get(branchId);
  if (branchIndex === undefined) return false;
  const brightnessLabel = SOURCE_BRIGHTNESS_BY_STAR_KEY[sourceRecord.sourceKey as keyof typeof SOURCE_BRIGHTNESS_BY_STAR_KEY]?.[branchIndex];
  const expectedBrightnessId = brightnessLabel === undefined || brightnessLabel === "" ? null : canonicalBrightness(brightnessLabel);
  if (star.brightnessId !== expectedBrightnessId) return false;
  if (star.transformationId !== null && !ziweiStaticTables.transformations.some(({ id }) => id === star.transformationId)) return false;
  return true;
}

/** Exact natal palace topology emitted by the pinned iztro adapter. */
export function assertCanonicalZiweiPalaceTopology(palaces: readonly Pick<ZiweiPalaceFact, "palaceId" | "branchId" | "isLifePalace">[]): void {
  if (palaces.length !== 12 || new Set(palaces.map(({ branchId }) => branchId)).size !== 12) {
    throw new Error("Ziwei palace.branch identities must be unique.");
  }
  if (palaces.some(({ branchId }, index) => branchId !== ADAPTER_BRANCH_SEQUENCE[index])) {
    throw new Error("Ziwei palace.branch identities do not match the adapter-emitted palace/branch mapping.");
  }
  const lifeIndex = palaces.findIndex(({ isLifePalace }) => isLifePalace);
  if (lifeIndex === -1 || PALACE_SEQUENCE_FROM_LIFE.some((palaceId, offset) => palaces[(lifeIndex + offset) % 12]?.palaceId !== palaceId)) {
    throw new Error("Ziwei palace identities do not match the adapter-emitted palace/branch mapping.");
  }
}

/** Validates exact scope, brightness, type, and the source-locked natal-transformation tuple. */
export function assertCanonicalZiweiStarTuples(palaces: readonly Pick<ZiweiPalaceFact, "branchId" | "stars">[]): void {
  if (palaces.some(({ branchId, stars }) => stars.some((star) => !isCanonicalZiweiStarFact(star, branchId)))) {
    throw new Error("Ziwei star identity tuple does not match the calculator-owned adapter invariant.");
  }
  const transformed = palaces.flatMap(({ stars }) => stars.filter(({ transformationId }) => transformationId !== null));
  const transformations = ziweiStaticTables.transformations.map(({ id }) => id);
  const exactStemTuple = Object.values(NATAL_TRANSFORMATION_SOURCE_KEYS_BY_STEM).some((sourceKeys) => sourceKeys.every((sourceKey, index) => {
    const starId = STAR_ID_BY_SOURCE_KEY.get(sourceKey);
    return transformed.some((star) => star.starId === starId && star.transformationId === transformations[index]);
  }));
  if (transformed.length !== 4 || !exactStemTuple) {
    throw new Error("Ziwei natal transformation tuple does not match the calculator-owned adapter invariant.");
  }
}

function displayStar(raw: RawStar): Record<string, unknown> {
  return {
    name: raw.name,
    type: raw.type,
    scope: raw.scope,
    brightness: raw.brightness ?? "",
    ...(raw.mutagen === undefined || raw.mutagen === "" ? {} : { mutagen: raw.mutagen }),
  };
}

function displayPalace(raw: RawPalace, isLifePalace: boolean): Record<string, unknown> {
  const range = raw.decadal?.range;
  return {
    index: raw.index,
    name: raw.name,
    earthlyBranch: raw.earthlyBranch,
    heavenlyStem: raw.heavenlyStem,
    isBodyPalace: raw.isBodyPalace,
    isSoulPalace: isLifePalace,
    majorStars: raw.majorStars.map(displayStar),
    minorStars: raw.minorStars.map(displayStar),
    adjectiveStars: raw.adjectiveStars.map(displayStar),
    changsheng12: raw.changsheng12 ?? "",
    decadal: {
      range: Array.isArray(range)
        ? range.map((value, index) => requireFiniteNumber(value, `Ziwei decadal range ${index}`))
        : [],
      heavenlyStem: raw.decadal?.heavenlyStem ?? "",
      earthlyBranch: raw.decadal?.earthlyBranch ?? "",
    },
    ages: Array.isArray(raw.ages)
      ? raw.ages.map((value, index) => requireFiniteNumber(value, `Ziwei age ${index}`))
      : [],
  };
}

function sameSet(left: ReadonlySet<string>, right: ReadonlySet<string>): boolean {
  return left.size === right.size && [...left].every((value) => right.has(value));
}

function validateStarCorpus(rawPalaces: readonly RawPalace[]): void {
  const categories = {
    major: rawPalaces.flatMap((palace) => palace.majorStars),
    minor: rawPalaces.flatMap((palace) => palace.minorStars),
    adjective: rawPalaces.flatMap((palace) => palace.adjectiveStars),
  };
  if (categories.major.length !== 14 || categories.minor.length !== 14) {
    throw new Error("Ziwei chart must contain all 14 major and 14 minor natal stars");
  }
  const expectedMajor = new Set(ziweiStaticTables.stars
    .filter(({ sourceCategory }) => sourceCategory === "major")
    .map(({ id }) => id));
  const expectedMinor = new Set(ziweiStaticTables.stars
    .filter(({ sourceCategory }) => sourceCategory === "minor")
    .map(({ id }) => id));
  const observedMajor = new Set(categories.major.map(({ name }) => canonicalStar(name)));
  const observedMinor = new Set(categories.minor.map(({ name }) => canonicalStar(name)));
  if (!sameSet(observedMajor, expectedMajor) || !sameSet(observedMinor, expectedMinor)) {
    throw new Error("Ziwei chart contains an incomplete or duplicate major/minor star set");
  }

  const expectedAdjective = new Set(ziweiStaticTables.adjectiveStarCorpora.zhongzhou);
  const observedAdjective = categories.adjective.map(({ name }) => canonicalStar(name));
  if (
    observedAdjective.length !== ziweiStaticTables.adjectiveStarCorpora.zhongzhou.length
    || new Set(observedAdjective).size !== observedAdjective.length
    || !sameSet(new Set(observedAdjective), expectedAdjective)
  ) {
    throw new Error("Ziwei chart must contain the exact unique Zhongzhou adjective-star set");
  }
}

function cloneProvenance(provenance: readonly SourceRef[]): SourceRef[] {
  if (!Array.isArray(provenance) || provenance.length === 0) {
    throw new Error("Ziwei adapter requires source provenance");
  }
  return provenance.map((source, index) => {
    if (
      typeof source !== "object" || source === null
      || typeof source.sourceId !== "string"
      || typeof source.locator !== "string"
      || typeof source.revision !== "string"
      || typeof source.note !== "string"
    ) {
      throw new Error(`Invalid Ziwei provenance entry at index ${index}`);
    }
    return { ...source };
  });
}

export function adaptZiweiProfile(chartValue: unknown, provenanceValue: readonly SourceRef[]): ZiweiProfile {
  assertRawChart(chartValue);
  const chart = chartValue;
  if (chart.palaces.length !== 12) throw new Error("Ziwei adapter requires exactly 12 palaces");
  chart.palaces.forEach(assertRawPalace);

  const palaceIds = chart.palaces.map(({ name }) => canonicalPalace(name));
  if (new Set(palaceIds).size !== 12) throw new Error("Ziwei chart must contain 12 unique palace identities");
  const branchIds = chart.palaces.map(({ earthlyBranch }) => canonicalZiweiBranch(earthlyBranch));
  if (new Set(branchIds).size !== 12) throw new Error("Ziwei chart must contain 12 unique palace branches");

  const lifePositions = chart.palaces.flatMap((palace, index) =>
    palace.earthlyBranch === chart.earthlyBranchOfSoulPalace ? [index] : []);
  if (lifePositions.length !== 1) throw new Error("Ziwei chart must identify exactly one life palace");
  const bodyPositions = chart.palaces.flatMap((palace, index) => palace.isBodyPalace ? [index] : []);
  if (bodyPositions.length !== 1) throw new Error("Ziwei chart must identify exactly one body palace");
  const bodyBranchPositions = chart.palaces.flatMap((palace, index) =>
    palace.earthlyBranch === chart.earthlyBranchOfBodyPalace ? [index] : []);
  if (bodyBranchPositions.length !== 1 || bodyBranchPositions[0] !== bodyPositions[0]) {
    throw new Error("Ziwei body-palace branch does not match the package body flag");
  }

  validateStarCorpus(chart.palaces);
  const palaces = chart.palaces.map((raw, index): ZiweiPalaceFact => {
    const stars: ZiweiStarFact[] = [];
    for (const [category, rawStars] of [
      ["major", raw.majorStars],
      ["minor", raw.minorStars],
      ["adjective", raw.adjectiveStars],
    ] as const) {
      rawStars.forEach((rawStar, starIndex) => {
        assertRawStar(rawStar, category, `Ziwei ${category} star ${starIndex} at chart position ${index}`);
        const fact = adaptStar(rawStar, category, branchIds[index]!);
        stars.push(fact);
      });
    }
    return {
      palaceId: palaceIds[index]!,
      branchId: branchIds[index]!,
      stemId: canonicalZiweiStem(raw.heavenlyStem),
      isBodyPalace: index === bodyPositions[0],
      isLifePalace: index === lifePositions[0],
      stars,
      oppositePalaceId: palaceIds[(index + 6) % 12]!,
      trinePalaceIds: [palaceIds[(index + 4) % 12]!, palaceIds[(index + 8) % 12]!],
    };
  });

  assertCanonicalZiweiPalaceTopology(palaces);
  assertCanonicalZiweiStarTuples(palaces);

  const lifePosition = lifePositions[0]!;
  const bodyPosition = bodyPositions[0]!;
  const yearlyMutagens = chart.palaces.flatMap((palace) =>
    [...palace.majorStars, ...palace.minorStars]
      .filter((raw) => raw.mutagen !== undefined && raw.mutagen !== "" && raw.scope === "origin")
      .map((raw) => ({
        star: raw.name,
        mutagen: raw.mutagen,
        palace: palace.name,
        earthlyBranch: palace.earthlyBranch,
      })));

  return {
    system: "ziwei",
    schemaVersion: ZIWEI_CALCULATION_SCHEMA_VERSION,
    schoolProfileId: parseCanonicalId("ziwei.school.zhongzhou.v1"),
    lifePalaceId: palaceIds[lifePosition]!,
    bodyPalaceId: palaceIds[bodyPosition]!,
    palaces,
    assumptions: [
      "Ziwei facts use exact-pinned iztro 2.5.8 with the Zhongzhou natal calculation algorithm and complete source defaults.",
      "Ziwei uses the supplied civil birth-hour segment; true solar time adjustment is not applied.",
    ],
    provenance: cloneProvenance(provenanceValue),
    display: {
      nonCanonical: true,
      dates: { solar: chart.solarDate, lunar: chart.lunarDate, chinese: chart.chineseDate },
      identity: {
        soulPalaceBranch: chart.earthlyBranchOfSoulPalace,
        bodyPalaceBranch: chart.earthlyBranchOfBodyPalace,
        soulPalaceName: chart.palaces[lifePosition]!.name,
        bodyPalaceName: chart.palaces[bodyPosition]!.name,
        soulMainStar: chart.soul,
        bodyMainStar: chart.body,
        fiveElementsClass: chart.fiveElementsClass,
      },
      yearlyMutagens,
      palaces: chart.palaces.map((raw, index) => displayPalace(raw, index === lifePosition)),
    },
  };
}

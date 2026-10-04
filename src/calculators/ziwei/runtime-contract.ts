import type { ZiweiPalaceFact, ZiweiProfile } from "./types.js";
import {
  assertCanonicalZiweiPalaceTopology,
  assertCanonicalZiweiStarTuples,
} from "./canonical-adapter.js";
import { ziweiStaticTables } from "./static-tables.js";
import { assertJsonSafe } from "../../interpretation/runtime/json-path.js";

const ROOT_KEYS = new Set([
  "system", "schemaVersion", "schoolProfileId", "lifePalaceId", "bodyPalaceId", "palaces", "assumptions", "provenance", "display",
]);
const PALACE_IDS = new Set<string>(ziweiStaticTables.palaces.map(({ id }) => id));
const BRANCH_IDS = new Set(["common.branch.zi", "common.branch.chou", "common.branch.yin", "common.branch.mao", "common.branch.chen", "common.branch.si", "common.branch.wu", "common.branch.wei", "common.branch.shen", "common.branch.you", "common.branch.xu", "common.branch.hai"]);
const STEM_IDS = new Set(["common.stem.jia", "common.stem.yi", "common.stem.bing", "common.stem.ding", "common.stem.wu", "common.stem.ji", "common.stem.geng", "common.stem.xin", "common.stem.ren", "common.stem.gui"]);
const STAR_CATEGORY_BY_ID = new Map(ziweiStaticTables.stars.map(({ id, sourceCategory }) => [id, sourceCategory] as const));
const EXPECTED_STAR_IDS = {
  major: ziweiStaticTables.stars.filter(({ sourceCategory }) => sourceCategory === "major").map(({ id }) => id),
  minor: ziweiStaticTables.stars.filter(({ sourceCategory }) => sourceCategory === "minor").map(({ id }) => id),
  adjective: ziweiStaticTables.adjectiveStarCorpora.zhongzhou,
} as const;

function record(value: unknown, path: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Error(`${path} must be an object.`);
  return value as Record<string, unknown>;
}

function exactKeys(value: Record<string, unknown>, allowed: ReadonlySet<string>, path: string): void {
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) throw new Error(`Ziwei canonical/display hybrid has unexpected ${path}.${key}.`);
  }
}

function sameSet(left: ReadonlySet<string>, right: ReadonlySet<string>): boolean {
  return left.size === right.size && [...left].every((value) => right.has(value));
}

function validateProvenance(value: unknown): void {
  if (!Array.isArray(value) || value.length === 0) throw new Error("Ziwei canonical profile requires provenance.");
  for (const source of value) {
    const recordValue = record(source, "Ziwei provenance");
    exactKeys(recordValue, new Set(["sourceId", "locator", "revision", "note"]), "provenance");
    if (["sourceId", "locator", "revision", "note"].some((key) => typeof recordValue[key] !== "string" || recordValue[key] === "")) {
      throw new Error("Ziwei provenance entries must be complete.");
    }
  }
}

function validatePalace(value: unknown, index: number, palaceIds: readonly string[]): asserts value is ZiweiPalaceFact {
  const palace = record(value, `Ziwei palace ${index}`);
  exactKeys(palace, new Set(["palaceId", "branchId", "stemId", "isBodyPalace", "isLifePalace", "stars", "oppositePalaceId", "trinePalaceIds"]), `palaces[${index}]`);
  if (typeof palace.palaceId !== "string" || !PALACE_IDS.has(palace.palaceId)) throw new Error("Invalid canonical Ziwei palace identity.");
  if (typeof palace.branchId !== "string" || !BRANCH_IDS.has(palace.branchId) || typeof palace.stemId !== "string" || !STEM_IDS.has(palace.stemId)) {
    throw new Error("Invalid canonical Ziwei branch or stem.");
  }
  if (typeof palace.isBodyPalace !== "boolean" || typeof palace.isLifePalace !== "boolean") throw new Error("Ziwei palace flags must be boolean.");
  if (!Array.isArray(palace.stars)) throw new Error("Ziwei palace stars must be an array.");
  if (palace.oppositePalaceId !== palaceIds[(index + 6) % 12]) throw new Error("Ziwei opposite-palace reference mismatch.");
  if (!Array.isArray(palace.trinePalaceIds) || palace.trinePalaceIds.length !== 2
    || palace.trinePalaceIds[0] !== palaceIds[(index + 4) % 12]
    || palace.trinePalaceIds[1] !== palaceIds[(index + 8) % 12]) throw new Error("Ziwei trine-palace reference mismatch.");
}

function assertExactStarOccurrences(
  stars: readonly ZiweiPalaceFact["stars"][number][],
  category: keyof typeof EXPECTED_STAR_IDS,
): void {
  const expected = EXPECTED_STAR_IDS[category];
  const observed = stars.filter(({ starId }) => STAR_CATEGORY_BY_ID.get(starId) === category);
  const occurrenceCounts = new Map<string, number>();
  for (const { starId } of observed) {
    occurrenceCounts.set(starId, (occurrenceCounts.get(starId) ?? 0) + 1);
  }
  if (observed.length !== expected.length
    || expected.some((starId) => occurrenceCounts.get(starId) !== 1)) {
    throw new Error(`Ziwei ${category} star occurrence multiset mismatch.`);
  }
}

/** Strict parser for the exact Ziwei calculator envelope, independent of interpretation. */
export function validateZiweiProfile(value: unknown): ZiweiProfile {
  assertJsonSafe(value);
  const profile = record(value, "Ziwei canonical profile");
  exactKeys(profile, ROOT_KEYS, "root");
  if (profile.system !== "ziwei" || profile.schemaVersion !== "omds.ziwei-profile.v1"
    || profile.schoolProfileId !== "ziwei.school.zhongzhou.v1") {
    throw new Error("Ziwei canonical system, schema, or school profile mismatch.");
  }
  if (!Array.isArray(profile.palaces) || profile.palaces.length !== 12) throw new Error("Ziwei canonical profile requires exactly 12 palaces.");
  const palaceIds = profile.palaces.map((palace) => record(palace, "Ziwei palace").palaceId);
  if (palaceIds.some((id) => typeof id !== "string") || !sameSet(new Set(palaceIds as string[]), PALACE_IDS)) throw new Error("Ziwei canonical profile requires unique palace identities.");
  profile.palaces.forEach((palace, index) => validatePalace(palace, index, palaceIds as string[]));
  const palaces = profile.palaces as ZiweiProfile["palaces"];
  const lifePalaces = palaces.filter(({ isLifePalace }) => isLifePalace);
  const bodyPalaces = palaces.filter(({ isBodyPalace }) => isBodyPalace);
  if (lifePalaces.length !== 1 || profile.lifePalaceId !== lifePalaces[0]!.palaceId) throw new Error("Ziwei life palace header mismatch.");
  if (bodyPalaces.length !== 1 || profile.bodyPalaceId !== bodyPalaces[0]!.palaceId) throw new Error("Ziwei body palace header mismatch.");
  assertCanonicalZiweiPalaceTopology(palaces);
  assertCanonicalZiweiStarTuples(palaces);
  const stars = palaces.flatMap(({ stars }) => stars);
  assertExactStarOccurrences(stars, "major");
  assertExactStarOccurrences(stars, "minor");
  assertExactStarOccurrences(stars, "adjective");
  if (!Array.isArray(profile.assumptions) || profile.assumptions.some((value) => typeof value !== "string")) throw new Error("Ziwei canonical profile requires assumptions.");
  validateProvenance(profile.provenance);
  const display = record(profile.display, "Ziwei display");
  if (display.nonCanonical !== true) throw new Error("Ziwei canonical profile requires the adapter display marker.");
  return profile as ZiweiProfile;
}

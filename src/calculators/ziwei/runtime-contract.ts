import type { ZiweiPalaceFact, ZiweiProfile } from "./types.js";
import { isCanonicalZiweiStarFact } from "./canonical-adapter.js";
import { ziweiStaticTables } from "./static-tables.js";
import { assertJsonSafe } from "../../interpretation/runtime/json-path.js";

const ROOT_KEYS = new Set([
  "system", "schemaVersion", "schoolProfileId", "lifePalaceId", "bodyPalaceId", "palaces", "assumptions", "provenance", "display",
]);
const PALACE_IDS = new Set<string>(ziweiStaticTables.palaces.map(({ id }) => id));
const BRANCH_IDS = new Set(["common.branch.zi", "common.branch.chou", "common.branch.yin", "common.branch.mao", "common.branch.chen", "common.branch.si", "common.branch.wu", "common.branch.wei", "common.branch.shen", "common.branch.you", "common.branch.xu", "common.branch.hai"]);
const STEM_IDS = new Set(["common.stem.jia", "common.stem.yi", "common.stem.bing", "common.stem.ding", "common.stem.wu", "common.stem.ji", "common.stem.geng", "common.stem.xin", "common.stem.ren", "common.stem.gui"]);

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
  if (!Array.isArray(palace.stars) || palace.stars.some((star) => !isCanonicalZiweiStarFact(star))) throw new Error("Invalid canonical Ziwei star identity tuple.");
  if (palace.oppositePalaceId !== palaceIds[(index + 6) % 12]) throw new Error("Ziwei opposite-palace reference mismatch.");
  if (!Array.isArray(palace.trinePalaceIds) || palace.trinePalaceIds.length !== 2
    || palace.trinePalaceIds[0] !== palaceIds[(index + 4) % 12]
    || palace.trinePalaceIds[1] !== palaceIds[(index + 8) % 12]) throw new Error("Ziwei trine-palace reference mismatch.");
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
  const stars = palaces.flatMap(({ stars }) => stars);
  const categories = new Map(ziweiStaticTables.stars.map(({ id, sourceCategory }) => [id, sourceCategory] as const));
  for (const category of ["major", "minor"] as const) {
    const expected = new Set(ziweiStaticTables.stars.filter((star) => star.sourceCategory === category).map(({ id }) => id));
    const observed = new Set(stars.filter((star) => categories.get(star.starId) === category).map(({ starId }) => starId));
    if (!sameSet(observed, expected)) throw new Error("Ziwei major/minor star identities are incomplete or duplicated.");
  }
  const expectedAdjective = new Set(ziweiStaticTables.adjectiveStarCorpora.zhongzhou);
  const observedAdjective = new Set(stars.filter((star) => categories.get(star.starId) === "adjective").map(({ starId }) => starId));
  if (!sameSet(observedAdjective, expectedAdjective)) throw new Error("Ziwei adjective star identities are incomplete or duplicated.");
  const transformations = stars.flatMap(({ transformationId }) => transformationId === null ? [] : [transformationId]);
  const expectedTransformations = new Set(ziweiStaticTables.transformations.map(({ id }) => id));
  if (transformations.length !== 4 || !sameSet(new Set(transformations), expectedTransformations)) throw new Error("Ziwei transformations must be complete and unique.");
  if (!Array.isArray(profile.assumptions) || profile.assumptions.some((value) => typeof value !== "string")) throw new Error("Ziwei canonical profile requires assumptions.");
  validateProvenance(profile.provenance);
  const display = record(profile.display, "Ziwei display");
  if (display.nonCanonical !== true) throw new Error("Ziwei canonical profile requires the adapter display marker.");
  return profile as ZiweiProfile;
}

import type { BaziPillarFact, BaziProfile, BaziRelationFact } from "./types.js";
import {
  assertCanonicalBaziLuckPillars,
  baziCanonicalDomains,
  canonicalNayinForStemBranch,
  deriveBaziRelations,
  expectedBaziPillarTenGodIds,
} from "./canonical-adapter.js";
import { baziStaticTables } from "./static-tables.js";
import { assertJsonSafe } from "../../interpretation/runtime/json-path.js";

const ROOT_KEYS = new Set([
  "system", "schemaVersion", "schoolProfileId", "pillars", "dayMasterId", "relationFacts", "luckPillars", "assumptions", "provenance", "display",
]);
const POSITIONS = ["year", "month", "day", "hour"] as const;
const STEMS = new Set<string>(baziCanonicalDomains.stems);
const BRANCHES = new Set<string>(baziCanonicalDomains.branches);
const TEN_GODS = new Set<string>(baziCanonicalDomains.tenGods);
const NAYINS = new Set<string>(baziCanonicalDomains.nayins);

function record(value: unknown, path: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Error(`${path} must be an object.`);
  return value as Record<string, unknown>;
}

function exactKeys(value: Record<string, unknown>, allowed: ReadonlySet<string>, path: string): void {
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) throw new Error(`Bazi canonical/display hybrid has unexpected ${path}.${key}.`);
  }
}

function stringArray(value: unknown, path: string): string[] {
  if (!Array.isArray(value) || value.some((entry) => typeof entry !== "string")) throw new Error(`${path} must be a string array.`);
  return value;
}

function same(left: readonly unknown[], right: readonly unknown[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function validatePillar(value: unknown, index: number): asserts value is BaziPillarFact {
  const pillar = record(value, `Bazi pillar ${index}`);
  exactKeys(pillar, new Set(["position", "stemId", "branchId", "hiddenStemIds", "tenGodIds", "nayinId"]), `pillars[${index}]`);
  if (pillar.position !== POSITIONS[index]) throw new Error("Bazi pillars must have the ordered year, month, day, hour positions.");
  if (typeof pillar.stemId !== "string" || !STEMS.has(pillar.stemId)) throw new Error("Invalid canonical stem in Bazi pillar.");
  if (typeof pillar.branchId !== "string" || !BRANCHES.has(pillar.branchId)) throw new Error("Invalid canonical branch in Bazi pillar.");
  const hiddenStemIds = stringArray(pillar.hiddenStemIds, `Bazi pillars[${index}].hiddenStemIds`);
  const expectedHidden = (baziStaticTables.hiddenStemsByBranch as Record<string, readonly string[]>)[pillar.branchId];
  if (expectedHidden === undefined) throw new Error("Invalid canonical branch in Bazi pillar.");
  if (!same(hiddenStemIds, expectedHidden)) throw new Error("Bazi hidden stems do not match the pinned branch table.");
  const tenGodIds = stringArray(pillar.tenGodIds, `Bazi pillars[${index}].tenGodIds`);
  if (tenGodIds.some((id) => !TEN_GODS.has(id))) throw new Error("Invalid canonical Ten-God in Bazi pillar.");
  const expectedTenGodCount = hiddenStemIds.length + (index === 2 ? 0 : 1);
  if (tenGodIds.length !== expectedTenGodCount) throw new Error("Bazi hidden-stem/Ten-God cardinality mismatch.");
  if (typeof pillar.nayinId !== "string" || !NAYINS.has(pillar.nayinId)) throw new Error("Invalid canonical Nayin in Bazi pillar.");
  if (pillar.nayinId !== canonicalNayinForStemBranch(pillar.stemId as BaziPillarFact["stemId"], pillar.branchId as BaziPillarFact["branchId"])) {
    throw new Error("Bazi Nayin does not match the pinned stem/branch mapping.");
  }
}

function relationKey(value: BaziRelationFact): string {
  return JSON.stringify([value.relationId, value.participantIds, value.pillarPositions, value.transformedElementId]);
}

function validateProvenance(value: unknown): void {
  if (!Array.isArray(value) || value.length === 0) throw new Error("Bazi canonical profile requires provenance.");
  for (const source of value) {
    const recordValue = record(source, "Bazi provenance");
    exactKeys(recordValue, new Set(["sourceId", "locator", "revision", "note"]), "provenance");
    if (["sourceId", "locator", "revision", "note"].some((key) => typeof recordValue[key] !== "string" || recordValue[key] === "")) {
      throw new Error("Bazi provenance entries must be complete.");
    }
  }
}

/** Strict parser for the exact Bazi calculator envelope, independent of interpretation. */
export function validateBaziProfile(value: unknown): BaziProfile {
  assertJsonSafe(value);
  const profile = record(value, "Bazi canonical profile");
  exactKeys(profile, ROOT_KEYS, "root");
  if (profile.system !== "bazi" || profile.schemaVersion !== "omds.bazi-profile.v1"
    || profile.schoolProfileId !== "bazi.school.ziping-structure.v1") {
    throw new Error("Bazi canonical system, schema, or school profile mismatch.");
  }
  if (!Array.isArray(profile.pillars) || profile.pillars.length !== 4) throw new Error("Bazi canonical profile requires exactly four pillars.");
  profile.pillars.forEach(validatePillar);
  const pillars = profile.pillars as BaziProfile["pillars"];
  if (profile.dayMasterId !== pillars[2].stemId) throw new Error("Bazi day master must equal the day-pillar stem.");
  for (const pillar of pillars) {
    const expectedTenGodIds = expectedBaziPillarTenGodIds(profile.dayMasterId as BaziPillarFact["stemId"], pillar.position, pillar.stemId, pillar.hiddenStemIds);
    if (!same(pillar.tenGodIds, expectedTenGodIds)) throw new Error("Bazi Ten-God IDs must match the day-master/stem derivation.");
  }
  if (!Array.isArray(profile.luckPillars) || profile.luckPillars.length === 0) throw new Error("Bazi canonical profile requires ordered luck pillars.");
  const luckPillars: BaziProfile["luckPillars"] = profile.luckPillars.map((value, index) => {
    const luck = record(value, `Bazi luck pillar ${index}`);
    exactKeys(luck, new Set(["step", "stemId", "branchId", "startYear", "endYear"]), `luckPillars[${index}]`);
    if (typeof luck.step !== "number" || luck.step !== index + 1
      || typeof luck.startYear !== "number" || !Number.isInteger(luck.startYear)
      || typeof luck.endYear !== "number" || !Number.isInteger(luck.endYear)
      || luck.startYear > luck.endYear) {
      throw new Error("Bazi luck pillars must have consecutive steps and ordered years.");
    }
    if (typeof luck.stemId !== "string" || !STEMS.has(luck.stemId) || typeof luck.branchId !== "string" || !BRANCHES.has(luck.branchId)) {
      throw new Error("Bazi luck pillars contain an invalid canonical stem or branch.");
    }
    return luck as BaziProfile["luckPillars"][number];
  });
  assertCanonicalBaziLuckPillars(luckPillars);
  if (!Array.isArray(profile.relationFacts)) throw new Error("Bazi canonical profile requires relation facts.");
  const expectedRelations = deriveBaziRelations(pillars);
  if (profile.relationFacts.length !== expectedRelations.length
    || profile.relationFacts.some((value, index) => relationKey(value as BaziRelationFact) !== relationKey(expectedRelations[index]!))) {
    throw new Error("Bazi relation facts do not match the pinned derivation.");
  }
  if (!Array.isArray(profile.assumptions) || profile.assumptions.some((value) => typeof value !== "string")) throw new Error("Bazi canonical profile requires assumptions.");
  validateProvenance(profile.provenance);
  const display = record(profile.display, "Bazi display");
  if (display.nonCanonical !== true) throw new Error("Bazi canonical profile requires the adapter display marker.");
  return profile as BaziProfile;
}

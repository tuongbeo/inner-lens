import type { InsightSystem } from "../core/contracts.js";
import type { CanonicalId } from "./canonical-id.js";
import { omdsCatalogData } from "./generated/omds-catalog.js";
import type {
  DefinitionRecord,
  MethodCard,
  OmdsCatalogData,
  SchoolProfile,
} from "./types.js";

export interface OmdsCatalog {
  getDefinition(id: CanonicalId): DefinitionRecord;
  getSchoolProfile(id: CanonicalId): SchoolProfile;
  getMethodCard(id: CanonicalId): MethodCard;
  listMethodCards(filter: {
    system: InsightSystem;
    schoolProfileId: CanonicalId;
  }): readonly MethodCard[];
}

function requireRecord<T>(index: ReadonlyMap<CanonicalId, T>, id: CanonicalId, kind: string): T {
  const record = index.get(id);
  if (record === undefined) throw new Error(`Unknown OMDS ${kind}: ${id}`);
  return record;
}

function deepFreeze<T>(value: T, seen: WeakSet<object> = new WeakSet()): T {
  if (typeof value !== "object" || value === null) return value;

  const object = value as object;
  if (seen.has(object)) return value;
  seen.add(object);

  for (const child of Object.values(object)) deepFreeze(child, seen);
  return Object.freeze(value);
}

export function createOmdsCatalog(data: OmdsCatalogData = omdsCatalogData): OmdsCatalog {
  const immutableData = deepFreeze(data);
  const definitions = new Map(
    immutableData.definitions.map((record) => [record.id, record] as const),
  );
  const schools = new Map(immutableData.schools.map((record) => [record.id, record] as const));
  const methodCards = new Map(
    immutableData.methodCards.map((record) => [record.id, record] as const),
  );

  const catalog: OmdsCatalog = {
    getDefinition: (id) => requireRecord(definitions, id, "definition"),
    getSchoolProfile: (id) => requireRecord(schools, id, "school profile"),
    getMethodCard: (id) => requireRecord(methodCards, id, "method card"),
    listMethodCards: ({ system, schoolProfileId }) =>
      Object.freeze(
        [...methodCards.values()].filter(
          (record) => record.system === system && record.schoolProfileId === schoolProfileId,
        ),
      ),
  };

  return Object.freeze(catalog);
}

export const omdsCatalog = createOmdsCatalog();

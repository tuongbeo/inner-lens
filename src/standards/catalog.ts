import type { InsightSystem } from "../core/contracts.js";
import type { CanonicalId } from "./canonical-id.js";
import { omdsCatalogData } from "./generated/omds-catalog.js";
import type {
  DefinitionRecord,
  MethodCard,
  MethodologyDispute,
  MethodSelectionContext,
  OmdsCatalogData,
  SchoolProfile,
  SelectedMethodPack,
} from "./types.js";

export interface OmdsCatalog {
  getDefinition(id: CanonicalId): DefinitionRecord;
  getSchoolProfile(id: CanonicalId): SchoolProfile;
  getMethodCard(id: CanonicalId): MethodCard;
  getDispute(id: CanonicalId): MethodologyDispute;
  listMethodCards(filter: {
    system: InsightSystem;
    schoolProfileId: CanonicalId;
  }): readonly MethodCard[];
  selectMethodPack(context: MethodSelectionContext): SelectedMethodPack;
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

function cloneOmdsCatalogData(data: OmdsCatalogData): OmdsCatalogData {
  return {
    definitions: data.definitions.map((record) => ({
      ...record,
      labels: { ...record.labels },
      aliases: Object.fromEntries(
        Object.entries(record.aliases).map(([locale, aliases]) => [locale, [...aliases]]),
      ),
      sources: record.sources.map((source) => ({ ...source })),
    })),
    schools: data.schools.map((record) => ({
      ...record,
      primaryMethods: [...record.primaryMethods],
      optionalMethods: [...record.optionalMethods],
      prohibitedMixing: [...record.prohibitedMixing],
      disputes: record.disputes.map((dispute) => ({ ...dispute })),
      sources: record.sources.map((source) => ({ ...source })),
    })),
    disputes: data.disputes.map((record) => ({
      ...record,
      positions: record.positions.map((position) => ({
        ...position,
        source: { ...position.source },
      })),
    })),
    methodCards: data.methodCards.map((record) => ({
      ...record,
      requires: [...record.requires],
      workflow: [...record.workflow],
      supportingIndicators: [...record.supportingIndicators],
      counterIndicators: [...record.counterIndicators],
      prohibitedInferences: [...record.prohibitedInferences],
      outputSections: [...record.outputSections],
      sources: record.sources.map((source) => ({ ...source })),
    })),
  };
}

export function createOmdsCatalog(data: OmdsCatalogData = omdsCatalogData): OmdsCatalog {
  const immutableData = deepFreeze(cloneOmdsCatalogData(data));
  const definitions = new Map(
    immutableData.definitions.map((record) => [record.id, record] as const),
  );
  const schools = new Map(immutableData.schools.map((record) => [record.id, record] as const));
  const disputes = new Map(
    immutableData.disputes.map((record) => [record.id, record] as const),
  );
  const methodCards = new Map(
    immutableData.methodCards.map((record) => [record.id, record] as const),
  );

  const listMethodCards = ({
    system,
    schoolProfileId,
  }: {
    system: InsightSystem;
    schoolProfileId: CanonicalId;
  }): readonly MethodCard[] => {
    const school = schools.get(schoolProfileId);
    if (school === undefined || school.system !== system) return Object.freeze([]);

    const orderedCards = school.primaryMethods.map((methodId) => {
      const methodCard = methodCards.get(methodId);
      if (methodCard === undefined) {
        throw new Error(`Unknown OMDS primary method card ${methodId} for ${schoolProfileId}`);
      }
      if (methodCard.system !== system || methodCard.schoolProfileId !== schoolProfileId) {
        throw new Error(
          `OMDS primary method card ${methodId} does not belong to ${schoolProfileId}`,
        );
      }
      return methodCard;
    });
    const matchingCards = [...methodCards.values()].filter(
      (methodCard) =>
        methodCard.system === system && methodCard.schoolProfileId === schoolProfileId,
    );
    const orderedIds = new Set(orderedCards.map(({ id }) => id));
    if (
      matchingCards.length !== orderedCards.length ||
      matchingCards.some(({ id }) => !orderedIds.has(id))
    ) {
      throw new Error(`Inconsistent OMDS method-card order for ${schoolProfileId}`);
    }

    return Object.freeze(orderedCards);
  };

  const catalog: OmdsCatalog = {
    getDefinition: (id) => requireRecord(definitions, id, "definition"),
    getSchoolProfile: (id) => requireRecord(schools, id, "school profile"),
    getMethodCard: (id) => requireRecord(methodCards, id, "method card"),
    getDispute: (id) => requireRecord(disputes, id, "methodology dispute"),
    listMethodCards,
    selectMethodPack: (context) => {
      const calculationConventionSchool = requireRecord(
        schools,
        context.calculationConventionSchoolProfileId,
        "school profile",
      );
      if (calculationConventionSchool.system !== context.system) {
        throw new Error("Calculation convention school profile system mismatch");
      }

      const selectedSchool = requireRecord(
        schools,
        context.selectedMethodSchoolProfileId,
        "school profile",
      );
      if (selectedSchool.system !== context.system) {
        throw new Error("Selected method school profile system mismatch");
      }

      return deepFreeze({
        context: { ...context },
        schoolProfile: selectedSchool,
        methodCards: listMethodCards({
          system: context.system,
          schoolProfileId: context.selectedMethodSchoolProfileId,
        }),
      });
    },
  };

  return Object.freeze(catalog);
}

export const omdsCatalog = createOmdsCatalog();

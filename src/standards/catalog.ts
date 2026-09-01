import type { InsightSystem } from "../core/contracts.js";
import { parseCanonicalId, type CanonicalId } from "./canonical-id.js";
import { omdsCatalogData } from "./generated/omds-catalog.js";
import type {
  DefinitionRecord,
  GeneratedMethodCard,
  MethodologyDispute,
  MethodSelectionRequest,
  OmdsCatalogData,
  SchoolProfile,
  SelectedMethodPack,
} from "./types.js";

export interface OmdsCatalog {
  getDefinition(id: CanonicalId): DefinitionRecord;
  getSchoolProfile(id: CanonicalId): SchoolProfile;
  getMethodCard(id: CanonicalId): GeneratedMethodCard;
  getDispute(id: CanonicalId): MethodologyDispute;
  listMethodCards(filter: {
    system: InsightSystem;
    schoolProfileId: CanonicalId;
    selectedOptionalMethodIds?: readonly CanonicalId[];
  }): readonly GeneratedMethodCard[];
  selectMethodPack(request: MethodSelectionRequest): SelectedMethodPack;
}

const CALCULATION_CONVENTIONS = {
  bazi: {
    schemaVersion: "omds.bazi-profile.v1",
    schoolProfileId: parseCanonicalId("bazi.school.ziping-structure.v1"),
  },
  ziwei: {
    schemaVersion: "omds.ziwei-profile.v1",
    schoolProfileId: parseCanonicalId("ziwei.school.zhongzhou.v1"),
  },
  liuyao: {
    schemaVersion: "omds.liuyao-reading.v1",
    schoolProfileId: parseCanonicalId("liuyao.school.jingfang-zengshan.v1"),
  },
} as const satisfies Record<
  InsightSystem,
  { schemaVersion: string; schoolProfileId: CanonicalId }
>;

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
      safetyPolicy: {
        ...record.safetyPolicy,
        requiredCategories: [...record.safetyPolicy.requiredCategories],
        methodologyActions: record.safetyPolicy.methodologyActions.map((action) => ({ ...action })),
        protectedClaims: record.safetyPolicy.protectedClaims.map((claim) => ({ ...claim })),
        prohibitedPractices: record.safetyPolicy.prohibitedPractices.map((practice) => ({
          ...practice,
          ...(practice.domains === undefined ? {} : { domains: [...practice.domains] }),
        })),
      },
      renderedSafetyPolicy: [...record.renderedSafetyPolicy],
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
    selectedOptionalMethodIds = [],
  }: {
    system: InsightSystem;
    schoolProfileId: CanonicalId;
    selectedOptionalMethodIds?: readonly CanonicalId[];
  }): readonly GeneratedMethodCard[] => {
    const school = schools.get(schoolProfileId);
    if (school === undefined || school.system !== system) return Object.freeze([]);

    const declaredMethodIds = [...school.primaryMethods, ...school.optionalMethods];
    if (new Set(declaredMethodIds).size !== declaredMethodIds.length) {
      throw new Error(`Duplicate OMDS method declaration for ${schoolProfileId}`);
    }

    const resolveCard = (methodId: CanonicalId, role: "primary" | "optional"): GeneratedMethodCard => {
      const methodCard = methodCards.get(methodId);
      if (methodCard === undefined) {
        throw new Error(`Unknown OMDS ${role} method card ${methodId} for ${schoolProfileId}`);
      }
      if (methodCard.system !== system || methodCard.schoolProfileId !== schoolProfileId) {
        throw new Error(
          `OMDS ${role} method card ${methodId} does not belong to ${schoolProfileId}`,
        );
      }
      return methodCard;
    };
    const primaryCards = school.primaryMethods.map((methodId) =>
      resolveCard(methodId, "primary"));
    const optionalCards = school.optionalMethods.map((methodId) =>
      resolveCard(methodId, "optional"));
    const matchingCards = [...methodCards.values()].filter(
      (methodCard) =>
        methodCard.system === system && methodCard.schoolProfileId === schoolProfileId,
    );
    const declaredIdSet = new Set(declaredMethodIds);
    if (
      matchingCards.length !== declaredMethodIds.length ||
      matchingCards.some(({ id }) => !declaredIdSet.has(id))
    ) {
      throw new Error(`Inconsistent OMDS method-card order for ${schoolProfileId}`);
    }

    const selectedOptionalIdSet = new Set<CanonicalId>();
    for (const methodId of selectedOptionalMethodIds) {
      if (selectedOptionalIdSet.has(methodId)) {
        throw new Error(`Duplicate selected optional method ${methodId}`);
      }
      if (!school.optionalMethods.includes(methodId)) {
        throw new Error(`Selected OMDS method ${methodId} is not optional for ${schoolProfileId}`);
      }
      selectedOptionalIdSet.add(methodId);
    }
    const selectedOptionalCards = optionalCards.filter(({ id }) =>
      selectedOptionalIdSet.has(id));

    return Object.freeze([...primaryCards, ...selectedOptionalCards]);
  };

  const catalog: OmdsCatalog = {
    getDefinition: (id) => requireRecord(definitions, id, "definition"),
    getSchoolProfile: (id) => requireRecord(schools, id, "school profile"),
    getMethodCard: (id) => requireRecord(methodCards, id, "method card"),
    getDispute: (id) => requireRecord(disputes, id, "methodology dispute"),
    listMethodCards,
    selectMethodPack: ({
      calculationResult,
      selectedMethodSchoolProfileId,
      selectedOptionalMethodIds = [],
    }) => {
      const convention = CALCULATION_CONVENTIONS[calculationResult.system];
      if (calculationResult.schemaVersion !== convention.schemaVersion) {
        throw new Error(
          `Unsupported OMDS calculation result schema: ${calculationResult.schemaVersion}`,
        );
      }
      if (calculationResult.schoolProfileId !== convention.schoolProfileId) {
        throw new Error(
          `Calculation result school profile ${calculationResult.schoolProfileId} does not match ${calculationResult.schemaVersion}`,
        );
      }

      const calculationConventionSchool = requireRecord(
        schools,
        calculationResult.schoolProfileId,
        "school profile",
      );
      if (calculationConventionSchool.system !== calculationResult.system) {
        throw new Error("Calculation convention school profile system mismatch");
      }

      const selectedSchool = requireRecord(
        schools,
        selectedMethodSchoolProfileId,
        "school profile",
      );
      if (selectedSchool.system !== calculationResult.system) {
        throw new Error("Selected method school profile system mismatch");
      }
      if (selectedSchool.selectionRole === "deferred") {
        throw new Error(
          `Deferred OMDS school profile cannot be selected: ${selectedMethodSchoolProfileId}`,
        );
      }

      const selectedCards = listMethodCards({
        system: calculationResult.system,
        schoolProfileId: selectedMethodSchoolProfileId,
        selectedOptionalMethodIds,
      });
      const normalizedOptionalMethodIds = selectedCards
        .slice(selectedSchool.primaryMethods.length)
        .map(({ id }) => id);

      return deepFreeze({
        context: {
          system: calculationResult.system,
          calculationConventionSchoolProfileId: calculationResult.schoolProfileId,
          selectedMethodSchoolProfileId,
          selectedOptionalMethodIds: normalizedOptionalMethodIds,
        },
        schoolProfile: selectedSchool,
        methodCards: selectedCards,
      });
    },
  };

  return Object.freeze(catalog);
}

export const omdsCatalog = createOmdsCatalog();

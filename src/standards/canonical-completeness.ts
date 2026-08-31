import type { CanonicalCalculationResult, InsightSystem } from "../core/contracts.js";
import { isCanonicalId, type CanonicalId } from "./canonical-id.js";
import type {
  DefinitionRecord, MethodCard, MethodologyDispute, OmdsCatalogInput, SchoolProfile,
} from "./types.js";

function assertTraversableObject(value: object, path: string): void {
  if (Array.isArray(value)) {
    if (Object.getOwnPropertySymbols(value).length > 0) {
      throw new Error(`Cannot collect canonical IDs from symbol-keyed array at ${path}`);
    }
    for (const key of Object.getOwnPropertyNames(value)) {
      if (key === "length") continue;
      if (!/^(?:0|[1-9]\d*)$/.test(key) || Number(key) >= value.length) {
        throw new Error(`Cannot collect canonical IDs from non-index array property at ${path}.${key}`);
      }
    }
    for (let index = 0; index < value.length; index += 1) {
      if (!Object.prototype.hasOwnProperty.call(value, index)) {
        throw new Error(`Cannot collect canonical IDs from sparse array at ${path}`);
      }
    }
    return;
  }
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) {
    throw new Error(`Cannot collect canonical IDs from non-plain object at ${path}`);
  }
  if (Object.getOwnPropertySymbols(value).length > 0) {
    throw new Error(`Cannot collect canonical IDs from symbol-keyed record at ${path}`);
  }
}

/** Collect exact OMDS IDs without invoking accessors or accepting opaque objects. */
export function collectCanonicalIds(value: unknown): CanonicalId[] {
  const collected: CanonicalId[] = [];
  const seenIds = new Set<CanonicalId>();
  const active = new WeakSet<object>();
  const visit = (current: unknown, path: string): void => {
    if (isCanonicalId(current)) {
      if (!seenIds.has(current)) { seenIds.add(current); collected.push(current); }
      return;
    }
    if (typeof current !== "object" || current === null) return;
    if (active.has(current)) throw new Error(`Cannot collect canonical IDs from cycle at ${path}`);
    assertTraversableObject(current, path);
    active.add(current);
    try {
      const keys = Array.isArray(current)
        ? Array.from({ length: current.length }, (_, index) => String(index))
        : Object.keys(current);
      const descriptors = Object.getOwnPropertyDescriptors(current);
      for (const key of keys) {
        const descriptor = descriptors[key];
        if (descriptor === undefined || !("value" in descriptor)) {
          throw new Error(`Cannot collect canonical IDs from accessor at ${path}.${key}`);
        }
        visit(descriptor.value, Array.isArray(current) ? `${path}[${key}]` : `${path}.${key}`);
      }
    } finally { active.delete(current); }
  };
  visit(value, "$input");
  return collected;
}

interface CatalogIndexes {
  definitions: Map<CanonicalId, DefinitionRecord>;
  schools: Map<CanonicalId, SchoolProfile>;
  disputes: Map<CanonicalId, MethodologyDispute>;
  methodCards: Map<CanonicalId, MethodCard>;
  all: Set<CanonicalId>;
}

function catalogIndexes(data: OmdsCatalogInput): CatalogIndexes {
  const indexes: CatalogIndexes = {
    definitions: new Map(), schools: new Map(), disputes: new Map(), methodCards: new Map(), all: new Set(),
  };
  const groups: Array<[readonly { id: CanonicalId }[], Map<CanonicalId, unknown>]> = [
    [data.definitions, indexes.definitions], [data.schools, indexes.schools],
    [data.disputes, indexes.disputes], [data.methodCards, indexes.methodCards],
  ];
  for (const [records, index] of groups) {
    for (const record of records) {
      if (indexes.all.has(record.id)) throw new Error(`Duplicate canonical ID: ${record.id}`);
      indexes.all.add(record.id);
      index.set(record.id, record);
    }
  }
  return indexes;
}

function sameSystem(recordSystem: InsightSystem | "common", system: InsightSystem): boolean {
  return recordSystem === system || recordSystem === "common";
}

function unresolved(indexes: CatalogIndexes, id: CanonicalId): never {
  if (!indexes.all.has(id)) throw new Error(`Unresolved canonical ID: ${id}`);
  throw new Error(`Canonical ID has the wrong artifact type: ${id}`);
}

/** Validate one real canonical calculator envelope against typed first-class OMDS records. */
export function assertCanonicalIdsResolve(
  value: CanonicalCalculationResult,
  data: OmdsCatalogInput,
): void {
  const indexes = catalogIndexes(data);
  const school = indexes.schools.get(value.schoolProfileId);
  if (!school) {
    if (!indexes.all.has(value.schoolProfileId)) unresolved(indexes, value.schoolProfileId);
    throw new Error(
      `Canonical result schoolProfileId ${value.schoolProfileId} must resolve to a same-system school`,
    );
  }
  if (school.system !== value.system) {
    throw new Error(
      `Canonical result schoolProfileId ${value.schoolProfileId} must resolve to a same-system school`,
    );
  }
  for (const id of collectCanonicalIds(value)) {
    if (id === value.schoolProfileId) continue;
    const definition = indexes.definitions.get(id);
    if (!definition) {
      if (!indexes.all.has(id)) unresolved(indexes, id);
      throw new Error(`Canonical result fact ${id} must resolve to a same-system or common definition`);
    }
    if (!sameSystem(definition.system, value.system)) {
      throw new Error(`Canonical result fact ${id} must resolve to a same-system or common definition`);
    }
  }
}

function requireSameSystemSchool(
  indexes: CatalogIndexes, id: CanonicalId, system: InsightSystem, message: string,
): SchoolProfile {
  const school = indexes.schools.get(id);
  if (!school) { if (!indexes.all.has(id)) unresolved(indexes, id); throw new Error(message); }
  if (school.system !== system) throw new Error(message);
  return school;
}

function requireDefinition(
  indexes: CatalogIndexes, id: CanonicalId, system: InsightSystem, message: string,
): DefinitionRecord {
  const definition = indexes.definitions.get(id);
  if (!definition) { if (!indexes.all.has(id)) unresolved(indexes, id); throw new Error(message); }
  if (!sameSystem(definition.system, system)) throw new Error(message);
  return definition;
}

function compareCanonicalIds(left: CanonicalId, right: CanonicalId): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

/** Return a stable topological order while validating every method-card dependency edge. */
export function orderMethodCardsByDependencies(
  methodCards: readonly MethodCard[],
): MethodCard[] {
  const cardsById = new Map<CanonicalId, MethodCard>();
  for (const card of methodCards) {
    if (cardsById.has(card.id)) throw new Error(`Duplicate canonical ID: ${card.id}`);
    cardsById.set(card.id, card);
  }

  const prerequisiteCounts = new Map<CanonicalId, number>();
  const dependents = new Map<CanonicalId, CanonicalId[]>();
  for (const card of methodCards) {
    const cardDependencies = [...new Set(card.requires.filter((id) => cardsById.has(id)))];
    prerequisiteCounts.set(card.id, cardDependencies.length);
    for (const dependencyId of cardDependencies) {
      const dependency = cardsById.get(dependencyId)!;
      if (
        dependency.system !== card.system
        || dependency.schoolProfileId !== card.schoolProfileId
      ) {
        throw new Error(
          `OMDS method-card dependency ${card.id} -> ${dependency.id} must share system and schoolProfileId`,
        );
      }
      const dependencyDependents = dependents.get(dependency.id) ?? [];
      dependencyDependents.push(card.id);
      dependents.set(dependency.id, dependencyDependents);
    }
  }
  for (const ids of dependents.values()) ids.sort(compareCanonicalIds);

  const ready = [...cardsById.keys()]
    .filter((id) => prerequisiteCounts.get(id) === 0)
    .sort(compareCanonicalIds);
  const ordered: MethodCard[] = [];
  while (ready.length > 0) {
    const id = ready.shift()!;
    ordered.push(cardsById.get(id)!);
    for (const dependentId of dependents.get(id) ?? []) {
      const remaining = prerequisiteCounts.get(dependentId)! - 1;
      prerequisiteCounts.set(dependentId, remaining);
      if (remaining === 0) {
        ready.push(dependentId);
        ready.sort(compareCanonicalIds);
      }
    }
  }

  if (ordered.length !== methodCards.length) {
    const cyclicIds = [...cardsById.keys()]
      .filter((id) => (prerequisiteCounts.get(id) ?? 0) > 0)
      .sort(compareCanonicalIds);
    throw new Error(
      `OMDS method-card dependency graph must be acyclic: ${cyclicIds.join(", ")}`,
    );
  }
  return ordered;
}

export function assertCatalogCanonicalCompleteness(data: OmdsCatalogInput): void {
  const indexes = catalogIndexes(data);
  const methodMemberships = new Map<CanonicalId, number>();
  for (const school of data.schools) {
    for (const [role, ids] of [["primary", school.primaryMethods], ["optional", school.optionalMethods]] as const) {
      for (const id of ids) {
        methodMemberships.set(id, (methodMemberships.get(id) ?? 0) + 1);
        const card = indexes.methodCards.get(id);
        if (!card) {
          if (!indexes.all.has(id)) unresolved(indexes, id);
          throw new Error(`OMDS ${role} method card ${id} must belong to ${school.id}`);
        }
        if (card.system !== school.system || card.schoolProfileId !== school.id) {
          throw new Error(`OMDS ${role} method card ${id} must belong to ${school.id}`);
        }
      }
    }
    for (const id of school.prohibitedMixing) {
      if (indexes.schools.has(id)) {
        requireSameSystemSchool(indexes, id, school.system, `OMDS prohibited school ${id} must match ${school.id}`);
        continue;
      }
      const definition = requireDefinition(
        indexes, id, school.system,
        `OMDS prohibited method concept ${id} must match ${school.id}`,
      );
      if (definition.kind !== "method-concept") {
        throw new Error(`OMDS prohibited method concept ${id} must match ${school.id}`);
      }
    }
    for (const reference of school.disputes) {
      const dispute = indexes.disputes.get(reference.topic);
      if (!dispute) {
        if (!indexes.all.has(reference.topic)) unresolved(indexes, reference.topic);
        throw new Error(`OMDS dispute topic ${reference.topic} must resolve to a same-system dispute`);
      }
      if (dispute.system !== school.system) {
        throw new Error(`OMDS dispute topic ${reference.topic} must resolve to a same-system dispute`);
      }
    }
  }

  for (const card of data.methodCards) {
    requireSameSystemSchool(
      indexes, card.schoolProfileId, card.system,
      `OMDS method card ${card.id} schoolProfileId ${card.schoolProfileId} must resolve to a same-system school`,
    );
    if (methodMemberships.get(card.id) !== 1) {
      throw new Error(
        `OMDS method card ${card.id} must appear exactly once in ${card.schoolProfileId}`,
      );
    }
    for (const id of card.requires) {
      if (indexes.schools.has(id)) {
        if (id !== card.schoolProfileId) {
          throw new Error(
            `OMDS school requirement ${id} must equal ${card.schoolProfileId} for ${card.id}`,
          );
        }
      } else if (indexes.methodCards.has(id)) {
        const dependency = indexes.methodCards.get(id)!;
        if (
          dependency.system !== card.system
          || dependency.schoolProfileId !== card.schoolProfileId
        ) {
          throw new Error(
            `OMDS method-card dependency ${card.id} -> ${dependency.id} must share system and schoolProfileId`,
          );
        }
      } else {
        requireDefinition(indexes, id, card.system, `OMDS method requirement ${id} must be a same-system or common definition or school`);
      }
    }
    for (const id of [...card.supportingIndicators, ...card.counterIndicators]) {
      requireDefinition(indexes, id, card.system, `OMDS indicator ${id} must be a same-system or common definition`);
    }
  }
  orderMethodCardsByDependencies(data.methodCards);

  for (const dispute of data.disputes) {
    const positionIds = dispute.positions.map(({ methodId }) => methodId);
    if (new Set(positionIds).size !== positionIds.length) {
      throw new Error(`Duplicate methodology position in ${dispute.id}`);
    }
    for (const position of dispute.positions) {
      const definition = indexes.definitions.get(position.methodId);
      if (!definition) {
        if (!indexes.all.has(position.methodId)) unresolved(indexes, position.methodId);
        throw new Error(`OMDS dispute method concept ${position.methodId} must be a same-system method-concept definition`);
      }
      if (definition.system !== dispute.system || definition.kind !== "method-concept") {
        throw new Error(`OMDS dispute method concept ${position.methodId} must be a same-system method-concept definition`);
      }
      if (position.schoolProfileId !== undefined) {
        requireSameSystemSchool(
          indexes, position.schoolProfileId, dispute.system,
          `OMDS dispute position school ${position.schoolProfileId} must resolve to a same-system school`,
        );
      }
    }
  }
}

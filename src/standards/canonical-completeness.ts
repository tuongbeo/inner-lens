import { isCanonicalId, type CanonicalId } from "./canonical-id.js";
import type { OmdsCatalogData } from "./types.js";

function assertTraversableObject(value: object, path: string): void {
  if (Array.isArray(value)) {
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
      if (!seenIds.has(current)) {
        seenIds.add(current);
        collected.push(current);
      }
      return;
    }
    if (typeof current !== "object" || current === null) return;
    if (active.has(current)) {
      throw new Error(`Cannot collect canonical IDs from cycle at ${path}`);
    }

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
    } finally {
      active.delete(current);
    }
  };

  visit(value, "$input");
  return collected;
}

function firstClassIds(data: OmdsCatalogData): CanonicalId[] {
  return [
    ...data.definitions.map(({ id }) => id),
    ...data.schools.map(({ id }) => id),
    ...data.disputes.map(({ id }) => id),
    ...data.methodCards.map(({ id }) => id),
  ];
}

export function assertCanonicalIdsResolve(value: unknown, data: OmdsCatalogData): void {
  const known = new Set(firstClassIds(data));
  for (const id of collectCanonicalIds(value)) {
    if (!known.has(id)) throw new Error(`Unresolved canonical ID: ${id}`);
  }
}

export function assertCatalogCanonicalCompleteness(data: OmdsCatalogData): void {
  const ids = firstClassIds(data);
  const seen = new Set<CanonicalId>();
  for (const id of ids) {
    if (seen.has(id)) throw new Error(`Duplicate canonical ID: ${id}`);
    seen.add(id);
  }
  assertCanonicalIdsResolve(data, data);
}

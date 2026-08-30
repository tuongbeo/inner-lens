import type { SourceRef } from "../../standards/types.js";

function deepFreeze<T>(value: T, seen: WeakSet<object> = new WeakSet()): T {
  if (typeof value !== "object" || value === null) return value;
  const object = value as object;
  if (seen.has(object)) return value;
  seen.add(object);
  for (const child of Object.values(object)) deepFreeze(child, seen);
  return Object.freeze(value);
}

/** Own and recursively freeze source evidence before exposing a module singleton. */
export function freezeSourceRefs(
  sources: readonly SourceRef[],
): readonly Readonly<SourceRef>[] {
  return deepFreeze(sources.map((source) => ({ ...source })));
}

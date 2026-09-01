export const FACT_PATH = /^(?:[A-Za-z][A-Za-z0-9]*)(?:\.[A-Za-z][A-Za-z0-9]*|\[(?:0|[1-9][0-9]*)\])*$/;

function isPlainRecord(value: object): value is Record<string, unknown> {
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function describePath(path: string): string {
  return path === "" ? "root" : path;
}

/**
 * Rejects values that cannot be traversed as stable JSON without invoking an
 * accessor, following an inherited property, or preserving an object identity.
 */
export function assertJsonSafe(value: unknown, path = "", ancestors = new Set<object>()): void {
  if (value === null || typeof value === "string" || typeof value === "boolean") return;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error(`Non-finite number at ${describePath(path)}`);
    return;
  }
  if (typeof value !== "object") {
    throw new Error(`Non-JSON value at ${describePath(path)}`);
  }
  if (ancestors.has(value)) throw new Error(`Cyclic input at ${describePath(path)}`);
  ancestors.add(value);
  try {
    if (Array.isArray(value)) {
      if (Object.getPrototypeOf(value) !== Array.prototype) {
        throw new Error(`Custom prototype at ${describePath(path)}`);
      }
      for (const key of Reflect.ownKeys(value)) {
        if (key === "length") continue;
        if (typeof key !== "string" || !/^(?:0|[1-9][0-9]*)$/u.test(key)) {
          throw new Error(`Non-index array property at ${describePath(path)}`);
        }
      }
      for (let index = 0; index < value.length; index += 1) {
        if (!Object.hasOwn(value, index)) throw new Error(`Sparse array at ${describePath(path)}`);
        const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
        if (descriptor === undefined || "get" in descriptor || "set" in descriptor) {
          throw new Error(`Accessor at ${describePath(path)}[${index}]`);
        }
        if (!descriptor.enumerable) throw new Error(`Non-enumerable property at ${describePath(path)}[${index}]`);
        assertJsonSafe(descriptor.value, `${path}[${index}]`, ancestors);
      }
      return;
    }

    if (!isPlainRecord(value)) throw new Error(`Custom prototype at ${describePath(path)}`);
    for (const key of Reflect.ownKeys(value)) {
      if (typeof key !== "string") throw new Error(`Symbol key at ${describePath(path)}`);
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (descriptor === undefined || "get" in descriptor || "set" in descriptor) {
        throw new Error(`Accessor at ${path === "" ? key : `${path}.${key}`}`);
      }
      if (!descriptor.enumerable) throw new Error(`Non-enumerable property at ${path === "" ? key : `${path}.${key}`}`);
      assertJsonSafe(descriptor.value, path === "" ? key : `${path}.${key}`, ancestors);
    }
  } finally {
    ancestors.delete(value);
  }
}

function parseSegments(path: string): Array<string | number> {
  if (!FACT_PATH.test(path)) throw new Error(`Invalid fact path: ${path}`);
  return [...path.matchAll(/(?:^|\.)([A-Za-z][A-Za-z0-9]*)|\[(0|[1-9][0-9]*)\]/g)]
    .map((match) => match[1] ?? Number(match[2]));
}

/** Resolves a strict own-property path from a JSON-safe canonical result. */
export function resolveFactPath(root: unknown, path: string): unknown {
  assertJsonSafe(root);
  let current = root;
  for (const segment of parseSegments(path)) {
    if (typeof segment === "number") {
      if (!Array.isArray(current) || !Object.hasOwn(current, segment)) {
        throw new Error(`Unresolved fact path: ${path}`);
      }
      current = current[segment];
      continue;
    }
    if (typeof current !== "object" || current === null || Array.isArray(current)
      || !Object.hasOwn(current, segment)) {
      throw new Error(`Unresolved fact path: ${path}`);
    }
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

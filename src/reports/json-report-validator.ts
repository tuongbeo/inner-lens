import { Ajv2020, type ErrorObject } from "ajv/dist/2020.js";

import { registerInnerLensTargetPeriodKeyword } from "../interpretation/runtime/target-period.js";
import type { ValidationResult } from "./types.js";

interface JsonReportValidationOptions {
  forbiddenProperties: readonly string[];
}

function pointerSegment(value: string): string {
  return value.replaceAll("~", "~0").replaceAll("/", "~1");
}

function childPath(path: string, property: string): string {
  return `${path}/${pointerSegment(property)}`;
}

function isArrayIndex(property: string): boolean {
  if (!/^(?:0|[1-9][0-9]*)$/.test(property)) return false;
  const index = Number(property);
  return Number.isInteger(index) && index >= 0 && index < 4_294_967_295 && String(index) === property;
}

type TraversalFrame =
  | {
    phase: "enter";
    value: unknown;
    path: string;
    parent: SnapshotContainer | null;
    key: string | number | null;
  }
  | { phase: "exit"; value: object };

type SnapshotContainer = unknown[] | Record<string, unknown>;

interface SnapshotResult {
  snapshot: unknown;
  errors: string[];
}

function assignSnapshot(
  parent: SnapshotContainer | null,
  key: string | number | null,
  value: unknown,
  setRoot: (value: unknown) => void,
): void {
  if (parent === null) {
    setRoot(value);
  } else if (Array.isArray(parent)) {
    parent[key as number] = value;
  } else {
    Object.defineProperty(parent, key as string, {
      configurable: true,
      enumerable: true,
      value,
      writable: true,
    });
  }
}

function snapshotReportInput(value: unknown): SnapshotResult {
  const errors: string[] = [];
  const activeAncestors = new WeakSet<object>();
  const snapshots = new WeakMap<object, SnapshotContainer>();
  let snapshot: unknown;
  const setRoot = (value: unknown) => { snapshot = value; };
  const pending: TraversalFrame[] = [{
    phase: "enter",
    value,
    path: "",
    parent: null,
    key: null,
  }];

  while (pending.length > 0) {
    const current = pending.pop()!;
    if (current.phase === "exit") {
      activeAncestors.delete(current.value);
      continue;
    }
    if (current.value === null || typeof current.value === "string" || typeof current.value === "boolean") {
      assignSnapshot(current.parent, current.key, current.value, setRoot);
      continue;
    }
    if (typeof current.value === "number") {
      if (!Number.isFinite(current.value)) {
        errors.push(`${current.path || "/"} [non-json-value] numbers must be finite JSON values`);
        assignSnapshot(current.parent, current.key, null, setRoot);
      } else {
        assignSnapshot(current.parent, current.key, current.value, setRoot);
      }
      continue;
    }
    if (typeof current.value !== "object") {
      errors.push(`${current.path || "/"} [non-json-value] value is not representable in JSON`);
      assignSnapshot(current.parent, current.key, null, setRoot);
      continue;
    }
    if (activeAncestors.has(current.value)) {
      errors.push(`${current.path || "/"} [cyclic-input] cyclic objects are not valid JSON`);
      assignSnapshot(current.parent, current.key, null, setRoot);
      continue;
    }
    const sharedSnapshot = snapshots.get(current.value);
    if (sharedSnapshot) {
      assignSnapshot(current.parent, current.key, sharedSnapshot, setRoot);
      continue;
    }

    const array = Array.isArray(current.value);
    const currentSnapshot: SnapshotContainer = array ? [] : Object.create(null) as Record<string, unknown>;
    snapshots.set(current.value, currentSnapshot);
    assignSnapshot(current.parent, current.key, currentSnapshot, setRoot);
    activeAncestors.add(current.value);
    pending.push({ phase: "exit", value: current.value });

    const keys = Reflect.ownKeys(current.value);
    const children: Array<{ value: unknown; path: string; key: string | number }> = [];

    if (array) {
      const lengthDescriptor = Object.getOwnPropertyDescriptor(current.value, "length");
      const length = lengthDescriptor && "value" in lengthDescriptor && typeof lengthDescriptor.value === "number"
        ? lengthDescriptor.value
        : -1;
      const indexKeys: string[] = [];

      for (const key of keys) {
        if (key === "length") continue;
        if (typeof key === "symbol") {
          errors.push(`${current.path || "/"} [symbol-property] symbol properties are not valid JSON fields`);
          continue;
        }
        const path = childPath(current.path, key);
        if (!isArrayIndex(key)) {
          errors.push(`${path} [extra-array-property] arrays may contain only dense indexed entries`);
          continue;
        }
        indexKeys.push(key);
        const descriptor = Object.getOwnPropertyDescriptor(current.value, key);
        if (!descriptor || !("value" in descriptor)) {
          errors.push(`${path} [accessor-property] accessors are not valid JSON fields`);
          continue;
        }
        if (!descriptor.enumerable) {
          errors.push(`${path} [non-enumerable-property] non-enumerable fields are not valid JSON`);
          continue;
        }
        children.push({ value: descriptor.value, path, key: Number(key) });
      }

      if (length < 0 || indexKeys.length !== length) {
        errors.push(`${current.path || "/"} [sparse-array] arrays must contain every index from zero through length minus one`);
      }
    } else {
      for (const key of keys) {
        if (typeof key === "symbol") {
          errors.push(`${current.path || "/"} [symbol-property] symbol properties are not valid JSON fields`);
          continue;
        }
        const path = childPath(current.path, key);
        const descriptor = Object.getOwnPropertyDescriptor(current.value, key);
        if (!descriptor || !("value" in descriptor)) {
          errors.push(`${path} [accessor-property] accessors are not valid JSON fields`);
          continue;
        }
        if (!descriptor.enumerable) {
          errors.push(`${path} [non-enumerable-property] non-enumerable fields are not valid JSON`);
          continue;
        }
        children.push({ value: descriptor.value, path, key });
      }
    }

    for (let index = children.length - 1; index >= 0; index -= 1) {
      const child = children[index]!;
      pending.push({
        phase: "enter",
        value: child.value,
        path: child.path,
        parent: currentSnapshot,
        key: child.key,
      });
    }
  }

  return { snapshot, errors: errors.sort() };
}

function forbiddenFieldErrors(value: unknown, forbiddenProperties: ReadonlySet<string>): string[] {
  const errors: string[] = [];
  const seen = new WeakSet<object>();
  const pending: Array<{ value: unknown; path: string }> = [{ value, path: "" }];
  const numericConfidenceOrLikelihood = /(?:confidence|likelihood)/i;

  while (pending.length > 0) {
    const current = pending.pop()!;
    if (typeof current.value !== "object" || current.value === null || seen.has(current.value)) continue;
    seen.add(current.value);

    const entries = Object.entries(current.value);
    for (let index = entries.length - 1; index >= 0; index -= 1) {
      const [key, nested] = entries[index]!;
      const path = childPath(current.path, key);
      if (forbiddenProperties.has(key)) {
        errors.push(`${path} [forbidden-property] numeric outcome scoring fields are not allowed`);
      } else if (typeof nested === "number" && numericConfidenceOrLikelihood.test(key)) {
        errors.push(`${path} [numeric-confidence-or-likelihood] confidence and likelihood fields must not be numeric`);
      }
      pending.push({ value: nested, path });
    }
  }

  return errors.sort();
}

function errorPath(error: ErrorObject): string {
  let path = error.instancePath || "/";
  if (error.keyword === "additionalProperties") {
    const property = String(error.params.additionalProperty);
    path = `${error.instancePath}/${pointerSegment(property)}`;
  } else if (error.keyword === "required") {
    const property = String(error.params.missingProperty);
    path = `${error.instancePath}/${pointerSegment(property)}`;
  }
  return path || "/";
}

function schemaErrors(errors: ErrorObject[] | null | undefined): string[] {
  return (errors ?? [])
    .map((error) => `${errorPath(error)} [${error.keyword}] ${error.message ?? "schema validation failed"}`)
    .sort();
}

export function createJsonReportValidator(
  schema: object,
  options: JsonReportValidationOptions,
): (value: unknown) => ValidationResult {
  const ajv = new Ajv2020({ allErrors: true, ownProperties: true, strict: true });
  registerInnerLensTargetPeriodKeyword(ajv);
  const validate = ajv.compile(schema);
  const forbiddenProperties = new Set(options.forbiddenProperties);

  return (value: unknown): ValidationResult => {
    try {
      const prepared = snapshotReportInput(value);
      if (prepared.errors.length > 0) return { valid: false, errors: prepared.errors };
      const forbidden = forbiddenFieldErrors(prepared.snapshot, forbiddenProperties);
      if (forbidden.length > 0) return { valid: false, errors: forbidden };

      const valid = validate(prepared.snapshot);
      return valid
        ? { valid: true, errors: [] }
        : { valid: false, errors: schemaErrors(validate.errors) };
    } catch (error) {
      let message = "validation failed";
      try {
        const candidate = error instanceof Error ? error.message : error;
        message = typeof candidate === "string" ? candidate : String(candidate);
      } catch {
        // Preserve the no-throw boundary even when a thrown proxy cannot be stringified.
      }
      return { valid: false, errors: [`/ [validation-error] ${message}`] };
    }
  };
}

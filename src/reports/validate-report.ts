import { Ajv2020, type ErrorObject } from "ajv/dist/2020.js";
import reportSchema from "../../standards/schemas/interpretation-report.schema.json" with { type: "json" };
import type { ValidationResult } from "./types.js";

const ajv = new Ajv2020({ allErrors: true, ownProperties: true, strict: true });
const validate = ajv.compile(reportSchema);
const forbiddenProperties = new Set([
  "probability",
  "accuracyScore",
  "compatibilityScore",
  "eventLikelihood",
]);
const numericConfidenceOrLikelihood = /(?:confidence|likelihood)/i;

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
  | { phase: "enter"; value: unknown; path: string }
  | { phase: "exit"; value: object };

function preflightErrors(value: unknown): string[] {
  const errors: string[] = [];
  const activeAncestors = new WeakSet<object>();
  const pending: TraversalFrame[] = [{ phase: "enter", value, path: "" }];

  while (pending.length > 0) {
    const current = pending.pop()!;
    if (current.phase === "exit") {
      activeAncestors.delete(current.value);
      continue;
    }
    if (typeof current.value !== "object" || current.value === null) continue;
    if (activeAncestors.has(current.value)) {
      errors.push(`${current.path || "/"} [cyclic-input] cyclic objects are not valid JSON`);
      continue;
    }
    activeAncestors.add(current.value);
    pending.push({ phase: "exit", value: current.value });

    const keys = Reflect.ownKeys(current.value);
    const children: Array<{ value: unknown; path: string }> = [];

    if (Array.isArray(current.value)) {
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
        children.push({ value: descriptor.value, path });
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
        const nested = descriptor.value;
        if (forbiddenProperties.has(key)) {
          errors.push(`${path} [forbidden-property] numeric outcome scoring fields are not allowed`);
        } else if (typeof nested === "number" && numericConfidenceOrLikelihood.test(key)) {
          errors.push(`${path} [numeric-confidence-or-likelihood] confidence and likelihood fields must not be numeric`);
        }
        children.push({ value: nested, path });
      }
    }

    for (let index = children.length - 1; index >= 0; index -= 1) {
      const child = children[index]!;
      pending.push({ phase: "enter", value: child.value, path: child.path });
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

export function validateInterpretationReport(value: unknown): ValidationResult {
  try {
    const preflight = preflightErrors(value);
    if (preflight.length > 0) return { valid: false, errors: preflight };

    const valid = validate(value);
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
}

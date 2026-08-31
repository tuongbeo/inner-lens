import { Ajv2020, type ErrorObject } from "ajv/dist/2020.js";
import reportSchema from "../../standards/schemas/interpretation-report.schema.json" with { type: "json" };
import type { ValidationResult } from "./types.js";

const ajv = new Ajv2020({ allErrors: true, strict: true });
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

function forbiddenFieldErrors(value: unknown): string[] {
  const errors: string[] = [];
  const seen = new WeakSet<object>();
  const pending: Array<{ value: unknown; path: string }> = [{ value, path: "" }];

  while (pending.length > 0) {
    const current = pending.pop()!;
    if (typeof current.value !== "object" || current.value === null) continue;
    if (seen.has(current.value)) {
      errors.push(`${current.path || "/"} [cyclic-input] cyclic objects are not valid JSON`);
      continue;
    }
    seen.add(current.value);

    if (Array.isArray(current.value)) {
      for (let index = current.value.length - 1; index >= 0; index -= 1) {
        pending.push({ value: current.value[index], path: `${current.path}/${index}` });
      }
      continue;
    }

    for (const [key, nested] of Object.entries(current.value).reverse()) {
      const path = `${current.path}/${pointerSegment(key)}`;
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

export function validateInterpretationReport(value: unknown): ValidationResult {
  const forbidden = forbiddenFieldErrors(value);
  if (forbidden.length > 0) return { valid: false, errors: forbidden };

  try {
    const valid = validate(value);
    return valid
      ? { valid: true, errors: [] }
      : { valid: false, errors: schemaErrors(validate.errors) };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { valid: false, errors: [`/ [validation-error] ${message}`] };
  }
}

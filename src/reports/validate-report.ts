import reportSchema from "../../standards/schemas/interpretation-report.schema.json" with { type: "json" };
import { validateJsonAgainstReportSchema } from "./json-report-validator.js";
import type { ValidationResult } from "./types.js";

export function validateInterpretationReport(value: unknown): ValidationResult {
  return validateJsonAgainstReportSchema(value, reportSchema, {
    forbiddenProperties: ["probability", "accuracyScore", "compatibilityScore", "eventLikelihood"],
  });
}

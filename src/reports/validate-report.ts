import reportSchema from "../../standards/schemas/interpretation-report.schema.json" with { type: "json" };
import { createJsonReportValidator } from "./json-report-validator.js";
import type { ValidationResult } from "./types.js";

const validateReport = createJsonReportValidator(reportSchema, {
  forbiddenProperties: ["probability", "accuracyScore", "compatibilityScore", "eventLikelihood"],
});

export function validateInterpretationReport(value: unknown): ValidationResult {
  return validateReport(value);
}

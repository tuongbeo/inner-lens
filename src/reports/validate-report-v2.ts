import reportV2Schema from "../../standards/schemas/interpretation-report-v2.schema.json" with { type: "json" };

import { validateJsonAgainstReportSchema } from "./json-report-validator.js";
import type { ValidationResult } from "./types.js";

/** Shared structural gate used by both legacy callers and runtime binding. */
export function validateInterpretationReportV2(value: unknown): ValidationResult {
  return validateJsonAgainstReportSchema(value, reportV2Schema, {
    forbiddenProperties: ["probability", "accuracyScore", "compatibilityScore", "eventLikelihood"],
  });
}

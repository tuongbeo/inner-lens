import { z } from "zod";

import {
  type InterpretationValidationResultV1,
  readingContractSchema,
  systemTargetPeriodCompatibilityIssue,
} from "../interpretation/runtime/contracts.js";
import { buildFactsOnlyFallback } from "../interpretation/runtime/facts-only-fallback.js";
import { assertJsonSafe } from "../interpretation/runtime/json-path.js";
import { prepareInterpretation } from "../interpretation/runtime/prepare-interpretation.js";
import { validateRuntimeReport } from "../interpretation/runtime/validate-runtime-report.js";

const VALIDATION_UNAVAILABLE = "VALIDATION_UNAVAILABLE: Interpretation report validation is unavailable for this input.";

const validationErrorSchema = z.object({
  code: z.string().min(1),
  path: z.string(),
  methodCardId: z.string().min(1).optional(),
  claimRuleId: z.string().min(1).optional(),
  message: z.string().min(1),
}).strict();

const factsOnlyReportSchema = z.object({
  schemaVersion: z.literal("inner-lens.facts-only-report.v1"),
  subjectLabel: z.string().min(1),
  system: z.enum(["liuyao", "bazi", "ziwei"]),
  calculationSchemaVersion: z.string().min(1),
  calculationDigest: z.string().min(1),
  schoolProfileId: z.string().min(1),
  timeBasis: z.enum(["civil", "local-mean-solar", "apparent-solar"]).nullable(),
  inputConfidence: z.enum(["A", "B", "C", "D"]),
  canonicalFactGroups: z.array(z.object({
    temporalLayer: z.enum(["natal", "long-cycle", "annual", "monthly", "daily", "casting-moment"]),
    facts: z.array(z.object({
      evidenceId: z.string().min(1),
      factPath: z.string().min(1),
      canonicalIds: z.array(z.string().min(1)).min(1),
      provenanceRef: z.string().min(1),
    }).strict()).min(1),
  }).strict()),
  validationLimitations: z.array(z.enum([
    "INTERPRETATION_REPORT_INVALID",
    "TIME_BASIS_NOT_CANONICAL",
  ])).min(1).max(2),
}).strict();

const resultBase = {
  schemaVersion: z.literal("omds.interpretation-validation.v1"),
  calculationDigest: z.string().min(1),
};

export const interpretationValidationResultSchema = z.discriminatedUnion("nextAction", [
  z.object({
    ...resultBase,
    valid: z.literal(true),
    attempt: z.union([z.literal(1), z.literal(2)]),
    errors: z.tuple([]),
    validatedReport: z.record(z.unknown()),
    nextAction: z.literal("render-validated"),
  }).strict(),
  z.object({
    ...resultBase,
    valid: z.literal(false),
    attempt: z.literal(1),
    errors: z.array(validationErrorSchema).min(1),
    nextAction: z.literal("repair-once"),
  }).strict(),
  z.object({
    ...resultBase,
    valid: z.literal(false),
    attempt: z.literal(2),
    errors: z.array(validationErrorSchema).min(1),
    fallback: factsOnlyReportSchema,
    nextAction: z.literal("render-facts-only"),
  }).strict(),
]);

/**
 * MCP's current high-level server validates object output schemas only. The
 * handler validates the stronger discriminated union above before returning.
 */
export const interpretationValidationOutputSchema = z.object({
  ...resultBase,
  valid: z.boolean(),
  attempt: z.union([z.literal(1), z.literal(2)]),
  errors: z.array(validationErrorSchema),
  validatedReport: z.record(z.unknown()).optional(),
  fallback: factsOnlyReportSchema.optional(),
  nextAction: z.enum(["render-validated", "repair-once", "render-facts-only"]),
}).strict();

export const validateInterpretationReportInputSchema = z.object({
  canonicalResult: z.record(z.unknown()),
  readingContract: readingContractSchema,
  preparedContextDigest: z.string().min(1),
  report: z.record(z.unknown()),
  attempt: z.union([z.literal(1), z.literal(2)]),
}).strict();

export function parseValidateInterpretationReportInput(input: unknown): z.output<typeof validateInterpretationReportInputSchema> {
  assertJsonSafe(input);
  const parsed = validateInterpretationReportInputSchema.parse(input);
  const system = parsed.canonicalResult.system;
  if (system !== "liuyao" && system !== "bazi" && system !== "ziwei") throw new Error("Invalid system.");
  if (systemTargetPeriodCompatibilityIssue(system, parsed.readingContract.targetPeriod) !== null) {
    throw new Error("Invalid target.");
  }
  return parsed;
}

export function validationUnavailableToolResult(): {
  isError: true;
  content: [{ type: "text"; text: string }];
} {
  return { isError: true, content: [{ type: "text", text: VALIDATION_UNAVAILABLE }] };
}

function successToolResult(result: InterpretationValidationResultV1) {
  interpretationValidationResultSchema.parse(result);
  return {
    content: [{ type: "text" as const, text: JSON.stringify(result) }],
    structuredContent: result,
  };
}

/** Literal attempts are deterministic; Skills enforce that attempt one is not resent. */
export async function validateInterpretationReportTool(input: unknown) {
  try {
    const parsed = parseValidateInterpretationReportInput(input);
    const validation = await validateRuntimeReport(parsed);
    if (validation.valid && validation.validatedReport !== undefined) {
      return successToolResult({
        ...validation,
        valid: true,
        errors: [],
        validatedReport: validation.validatedReport,
        nextAction: "render-validated",
      });
    }
    if (validation.calculationDigest === "") return validationUnavailableToolResult();
    if (parsed.attempt === 1) {
      return successToolResult({
        ...validation,
        valid: false,
        attempt: 1,
        errors: validation.errors,
        nextAction: "repair-once",
      });
    }

    const system = parsed.canonicalResult.system as "liuyao" | "bazi" | "ziwei";
    const context = await prepareInterpretation({
      system,
      canonicalResult: parsed.canonicalResult,
      readingContract: parsed.readingContract,
    });
    return successToolResult({
      ...validation,
      valid: false,
      attempt: 2,
      errors: validation.errors,
      fallback: buildFactsOnlyFallback(context),
      nextAction: "render-facts-only",
    });
  } catch {
    return validationUnavailableToolResult();
  }
}

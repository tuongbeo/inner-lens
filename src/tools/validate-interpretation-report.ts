import { z } from "zod";

import { buildAttributionDisplays } from "../interpretation/runtime/attribution-display.js";
import {
  attributionDisplaySchema,
  type InterpretationValidationResultV1,
  readingContractSchema,
  systemTargetPeriodCompatibilityIssue,
} from "../interpretation/runtime/contracts.js";
import { buildFactsOnlyFallback } from "../interpretation/runtime/facts-only-fallback.js";
import { prepareInterpretation } from "../interpretation/runtime/prepare-interpretation.js";
import {
  isRuntimeReportV2,
  validateRuntimeReport,
} from "../interpretation/runtime/validate-runtime-report.js";
import {
  attributionCatalogData,
  type AttributionCatalogData,
} from "../standards/generated/attribution-catalog.js";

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
  language: z.enum(["vi", "en"]),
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

const validatedReportV2Schema = z.record(z.unknown()).superRefine((report, context) => {
  if (!isRuntimeReportV2(report)) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: "validatedReport must satisfy report v2" });
  }
});

const interpretationValidationResultUnion = z.discriminatedUnion("nextAction", [
  z.object({
    ...resultBase,
    valid: z.literal(true),
    attempt: z.union([z.literal(1), z.literal(2)]),
    errors: z.tuple([]),
    validatedReport: validatedReportV2Schema,
    attributionDisplays: z.array(attributionDisplaySchema).min(1).optional(),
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

export const interpretationValidationResultSchema = interpretationValidationResultUnion.superRefine((result, context) => {
  if (result.nextAction === "render-validated"
    && result.validatedReport.calculationDigest !== result.calculationDigest) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["validatedReport", "calculationDigest"],
      message: "validated report digest must match validation result digest",
    });
  }
});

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
  attributionDisplays: z.array(attributionDisplaySchema).min(1).optional(),
  fallback: factsOnlyReportSchema.optional(),
  nextAction: z.enum(["render-validated", "repair-once", "render-facts-only"]),
}).strict();

export const validateInterpretationReportInputSchema = z.object({
  canonicalResult: z.record(z.unknown()),
  temporalResult: z.record(z.unknown()).optional(),
  readingContract: readingContractSchema,
  preparedContextDigest: z.string().min(1),
  report: z.record(z.unknown()),
  attempt: z.union([z.literal(1), z.literal(2)]),
}).strict();

function snapshotJsonData(
  value: unknown,
  ancestors = new Set<object>(),
  snapshots = new WeakMap<object, unknown>(),
): unknown {
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("Unsafe JSON number.");
    return value;
  }
  if (typeof value !== "object") throw new Error("Unsafe JSON value.");
  if (ancestors.has(value)) throw new Error("Unsafe cyclic JSON value.");
  const previous = snapshots.get(value);
  if (previous !== undefined) return previous;

  const prototype = Object.getPrototypeOf(value);
  const array = Array.isArray(value);
  if (array ? prototype !== Array.prototype : prototype !== Object.prototype && prototype !== null) {
    throw new Error("Unsafe JSON prototype.");
  }

  ancestors.add(value);
  try {
    if (array) {
      const snapshot: unknown[] = [];
      snapshots.set(value, snapshot);
      const lengthDescriptor = Object.getOwnPropertyDescriptor(value, "length");
      if (lengthDescriptor === undefined || !("value" in lengthDescriptor)
        || typeof lengthDescriptor.value !== "number") throw new Error("Unsafe JSON array length.");
      const length = lengthDescriptor.value;
      const keys = Reflect.ownKeys(value);
      if (keys.some((key) => key !== "length" && (
        typeof key !== "string" || !/^(?:0|[1-9][0-9]*)$/u.test(key) || Number(key) >= length
      ))) throw new Error("Unsafe JSON array property.");
      for (let index = 0; index < length; index += 1) {
        const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
        if (descriptor === undefined || !("value" in descriptor) || !descriptor.enumerable) {
          throw new Error("Unsafe JSON array entry.");
        }
        snapshot.push(snapshotJsonData(descriptor.value, ancestors, snapshots));
      }
      return snapshot;
    }

    const snapshot: Record<string, unknown> = {};
    snapshots.set(value, snapshot);
    for (const key of Reflect.ownKeys(value)) {
      if (typeof key !== "string") throw new Error("Unsafe JSON object property.");
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (descriptor === undefined || !("value" in descriptor) || !descriptor.enumerable) {
        throw new Error("Unsafe JSON object entry.");
      }
      Object.defineProperty(snapshot, key, {
        configurable: true,
        enumerable: true,
        value: snapshotJsonData(descriptor.value, ancestors, snapshots),
        writable: true,
      });
    }
    return snapshot;
  } finally {
    ancestors.delete(value);
  }
}

export function parseValidateInterpretationReportInput(input: unknown): z.output<typeof validateInterpretationReportInputSchema> {
  const snapshot = snapshotJsonData(input);
  // Descriptor traversal above rejects ordinary accessors before cloning can
  // observe them. The platform clone algorithm then rejects Proxy-backed input,
  // whose reflective traps may already have run during that traversal.
  structuredClone(input);
  const parsed = validateInterpretationReportInputSchema.parse(snapshot);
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
type ValidateInterpretationReportToolDependencies = {
  validateRuntimeReport: typeof validateRuntimeReport;
  prepareInterpretation: typeof prepareInterpretation;
  /** Authority for `attributionDisplays`; defaults to the generated catalog. */
  attributionCatalog?: AttributionCatalogData;
};

async function validateInterpretationReportToolWithDependencies(
  input: unknown,
  dependencies: ValidateInterpretationReportToolDependencies,
) {
  try {
    const parsed = parseValidateInterpretationReportInput(input);
    const validation = await dependencies.validateRuntimeReport(parsed);
    if (validation.valid && validation.validatedReport !== undefined) {
      // Built from the catalog and the cited attributionIds only, never from the report's prose.
      const attributionDisplays = buildAttributionDisplays(
        validation.validatedReport as unknown as Parameters<typeof buildAttributionDisplays>[0],
        dependencies.attributionCatalog ?? attributionCatalogData,
      );
      return successToolResult({
        ...validation,
        valid: true,
        errors: [],
        validatedReport: validation.validatedReport,
        ...(attributionDisplays.length === 0 ? {} : { attributionDisplays }),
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
    const context = await dependencies.prepareInterpretation({
      system,
      canonicalResult: parsed.canonicalResult,
      ...(parsed.temporalResult === undefined ? {} : { temporalResult: parsed.temporalResult }),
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

export function validateInterpretationReportTool(input: unknown) {
  return validateInterpretationReportToolWithDependencies(input, {
    validateRuntimeReport,
    prepareInterpretation,
  });
}

/** Test seam for observing transport forwarding; production always uses the authoritative dependencies above. */
export function validateInterpretationReportToolForTest(
  input: unknown,
  dependencies: ValidateInterpretationReportToolDependencies,
) {
  return validateInterpretationReportToolWithDependencies(input, dependencies);
}

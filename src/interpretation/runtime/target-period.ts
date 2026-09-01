import type { Ajv2020 } from "ajv/dist/2020.js";

import type { TargetGranularity, TargetPeriodV2 } from "../../reports/v2-types.js";

export const TARGET_GRANULARITIES = [
  "long-cycle", "annual", "monthly", "daily", "casting-moment",
] as const;

const targetPrecisionPatterns: Record<TargetGranularity, RegExp> = {
  "long-cycle": /^\d{4}$/u,
  annual: /^\d{4}$/u,
  monthly: /^\d{4}-(?:0[1-9]|1[0-2])$/u,
  daily: /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/u,
  "casting-moment": /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/u,
};

export type TargetPeriodSemanticIssue =
  | "granularity does not match target precision"
  | "start must be before or equal to end";

function isCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(value);
  if (!match) return false;
  const [, year, month, day] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  return date.getUTCFullYear() === Number(year)
    && date.getUTCMonth() === Number(month) - 1
    && date.getUTCDate() === Number(day);
}

function hasTargetPeriodShape(value: unknown): value is TargetPeriodV2 {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const { start, end, granularity } = value as Record<string, unknown>;
  return typeof start === "string"
    && typeof end === "string"
    && typeof granularity === "string"
    && (TARGET_GRANULARITIES as readonly string[]).includes(granularity);
}

export function targetPeriodSemanticIssues(target: TargetPeriodV2): TargetPeriodSemanticIssue[] {
  const issues: TargetPeriodSemanticIssue[] = [];
  const pattern = targetPrecisionPatterns[target.granularity];
  const hasExactPrecision = pattern.test(target.start) && pattern.test(target.end)
    && (target.granularity === "daily"
      ? isCalendarDate(target.start) && isCalendarDate(target.end) && target.start === target.end
      : target.granularity === "casting-moment"
        ? isCalendarDate(target.start.split("T")[0]!)
          && isCalendarDate(target.end.split("T")[0]!)
          && target.start === target.end
        : target.granularity === "annual" || target.start === target.end);

  if (!hasExactPrecision) issues.push("granularity does not match target precision");
  if (target.start > target.end) issues.push("start must be before or equal to end");
  return issues;
}

export function isInnerLensTargetPeriod(value: unknown): boolean {
  // Keep this function self-contained: the report resource embeds its runtime
  // source beside the schema-derived browser validator so target semantics do
  // not fork into a second hand-maintained implementation.
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const { start, end, granularity } = value as Record<string, unknown>;
  if (typeof start !== "string" || typeof end !== "string" || typeof granularity !== "string") {
    return false;
  }
  const patterns: Record<string, RegExp> = {
    "long-cycle": /^\d{4}$/u,
    annual: /^\d{4}$/u,
    monthly: /^\d{4}-(?:0[1-9]|1[0-2])$/u,
    daily: /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/u,
    "casting-moment": /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/u,
  };
  const pattern = patterns[granularity];
  if (!pattern || !pattern.test(start) || !pattern.test(end) || start > end) return false;
  const calendarDate = (candidate: string): boolean => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(candidate);
    if (!match) return false;
    const [, year, month, day] = match;
    const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
    return date.getUTCFullYear() === Number(year)
      && date.getUTCMonth() === Number(month) - 1
      && date.getUTCDate() === Number(day);
  };
  if (granularity === "daily") return start === end && calendarDate(start) && calendarDate(end);
  if (granularity === "casting-moment") {
    return start === end && calendarDate(start.split("T")[0]!) && calendarDate(end.split("T")[0]!);
  }
  return granularity === "annual" || start === end;
}

/** Registers the runtime target-period semantics for strict AJV 2020-12 schemas. */
export function registerInnerLensTargetPeriodKeyword(ajv: Ajv2020): void {
  ajv.addKeyword({
    keyword: "x-inner-lens-target-period",
    type: "object",
    schemaType: "object",
    metaSchema: {
      type: "object",
      required: ["version"],
      properties: { version: { const: 1 } },
      additionalProperties: false,
    },
    validate: (_schema: unknown, value: unknown) => isInnerLensTargetPeriod(value),
  });
}

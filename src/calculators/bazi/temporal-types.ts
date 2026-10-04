import { Ajv2020, type ErrorObject, type ValidateFunction } from "ajv/dist/2020.js";
import addFormatsModule from "ajv-formats";

import baziTemporalProfileSchema from "../../../standards/schemas/bazi-temporal-profile.schema.json" with { type: "json" };
import sourceRefSchema from "../../../standards/schemas/source-ref.schema.json" with { type: "json" };

import { registerInnerLensTargetPeriodKeyword } from "../../interpretation/runtime/target-period.js";
import type { TargetPeriodV2 } from "../../reports/v2-types.js";
import type { CanonicalId } from "../../standards/canonical-id.js";
import type { SourceRef } from "../../standards/types.js";
import type { DayBoundaryConvention, TimeBasis } from "../../time/contracts.js";

/**
 * `ajv-formats` ships a CommonJS default export (`module.exports =
 * formatsPlugin` with `.default` also set), but under this project's
 * `moduleResolution: NodeNext`, `tsc` resolves the default import to the
 * whole CJS module-namespace type rather than the callable plugin, making
 * it untyped as callable even though it is callable at runtime (as every
 * other AJV+ajv-formats caller in this codebase relies on). Cast once here
 * instead of `@ts-expect-error`-ing every call site.
 */
const addFormats = addFormatsModule as unknown as (ajv: Ajv2020) => Ajv2020;

/** Canonical schema emitted for Bazi's temporal (long-cycle/annual/monthly/daily) layers. */
export const BAZI_TEMPORAL_PROFILE_SCHEMA_VERSION = "omds.bazi-temporal-profile.v1";

export type BaziTemporalLayer = "natal" | "long-cycle" | "annual" | "monthly" | "daily";
export type BaziTemporalActivationLayer = Exclude<BaziTemporalLayer, "natal">;

/**
 * One exact stem/branch occupancy at one temporal layer, bounded by a
 * half-open `[startInstant, endInstant)` instant range. `natal` occurrences
 * describe the birth pillars themselves and are not bounded by the
 * requested `target` period; every other layer's occurrences must overlap
 * it (see `parseBaziTemporalProfile`).
 */
export interface BaziTemporalOccurrence {
  occurrenceKey: string;
  layer: BaziTemporalLayer;
  stemId: CanonicalId;
  branchId: CanonicalId;
  startInstant: string;
  endInstant: string;
}

/**
 * An occurrence-aware Bazi temporal relation (combination, clash, etc.)
 * between two or more temporal occurrences. This is the exact shape Task 4
 * ("Derive occurrence-aware Bazi temporal relations") relies on — defined
 * here, in the contract module, rather than in the not-yet-written
 * `temporal-relations.ts`, because `BaziTemporalProfileV1` below needs the
 * type to exist before that module does. Task 4's implementer should import
 * this type rather than redefine it.
 */
export interface BaziTemporalRelationFact {
  relationId: CanonicalId;
  occurrenceKeys: string[];
  participantIds: CanonicalId[];
  activationLayer: BaziTemporalActivationLayer;
  associatedElementId: CanonicalId | null;
  transformedElementId: null;
}

export interface BaziTemporalProfileV1 {
  schemaVersion: typeof BAZI_TEMPORAL_PROFILE_SCHEMA_VERSION;
  system: "bazi";
  natalCalculationDigest: string;
  schoolProfileId: CanonicalId;
  target: TargetPeriodV2;
  timeBasis: TimeBasis;
  timezone: string;
  dayBoundaryConvention: DayBoundaryConvention;
  calendarConventionId: CanonicalId;
  occurrences: BaziTemporalOccurrence[];
  relationFacts: BaziTemporalRelationFact[];
  provenance: SourceRef[];
}

type JsonObject = Record<string, unknown>;

const SCHEMA_ID = "https://inner.lens/omds/schemas/bazi-temporal-profile.schema.json";
const SOURCE_REF_SCHEMA_ID = "https://inner.lens/omds/schemas/source-ref.schema.json";

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Compiled once and cached module-wide, mirroring `buildLiuyaoTemporalContext`'s validator cache
// in `liuyao/temporal-context.ts`: `parseBaziTemporalProfile` runs on this codebase's hottest
// temporal-validation path (every `calculate_bazi_temporal_profile` MCP call, plus every
// per-case conformance/differential loop), and both schemas here are static, checked-in files,
// so there is no cross-call state to leak by reusing the compiled function.
let cachedValidate: ValidateFunction | undefined;
function buildValidator(): ValidateFunction {
  if (cachedValidate) return cachedValidate;
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  addFormats(ajv);
  registerInnerLensTargetPeriodKeyword(ajv);
  ajv.addSchema(sourceRefSchema as JsonObject);
  ajv.addSchema(baziTemporalProfileSchema as JsonObject);
  const validate = ajv.getSchema(SCHEMA_ID);
  if (!validate) throw new Error(`Missing Bazi temporal profile schema ${SCHEMA_ID}`);
  cachedValidate = validate;
  return validate;
}

// The configured Worker compatibility date permits eval during startup only.
// Resolve the cached schema now, before the first request invokes this parser.
buildValidator();

function schemaErrorDetails(errors: ErrorObject[] | null | undefined): string {
  return (errors ?? [])
    .map((error) => `${error.instancePath || "/"} ${error.message ?? "is invalid"}`)
    .join("; ") || "schema validation failed";
}

/** Half-open instant-range overlap: `[aStart, aEnd)` intersects `[bStart, bEnd)`. */
function rangesOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

function parseInstant(value: string, occurrenceKey: string, field: "startInstant" | "endInstant"): number {
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) {
    throw new Error(`Bazi temporal occurrence ${occurrenceKey} has an unparseable ${field}: ${value}`);
  }
  return parsed;
}

function assertUniqueOccurrenceKeys(occurrences: readonly BaziTemporalOccurrence[]): void {
  const seen = new Set<string>();
  for (const occurrence of occurrences) {
    if (seen.has(occurrence.occurrenceKey)) {
      throw new Error(`Duplicate Bazi temporal occurrenceKey ${occurrence.occurrenceKey}`);
    }
    seen.add(occurrence.occurrenceKey);
  }
}

function assertHalfOpenBoundaries(occurrences: readonly BaziTemporalOccurrence[]): Map<string, { start: number; end: number }> {
  const bounds = new Map<string, { start: number; end: number }>();
  for (const occurrence of occurrences) {
    const start = parseInstant(occurrence.startInstant, occurrence.occurrenceKey, "startInstant");
    const end = parseInstant(occurrence.endInstant, occurrence.occurrenceKey, "endInstant");
    if (start >= end) {
      throw new Error(
        `Bazi temporal occurrence ${occurrence.occurrenceKey} must have startInstant strictly before endInstant (half-open [startInstant, endInstant) boundary).`,
      );
    }
    bounds.set(occurrence.occurrenceKey, { start, end });
  }
  return bounds;
}

function assertNoSameLayerOverlap(
  occurrences: readonly BaziTemporalOccurrence[],
  bounds: ReadonlyMap<string, { start: number; end: number }>,
): void {
  const byLayer = new Map<BaziTemporalLayer, BaziTemporalOccurrence[]>();
  for (const occurrence of occurrences) {
    const group = byLayer.get(occurrence.layer);
    if (group) group.push(occurrence);
    else byLayer.set(occurrence.layer, [occurrence]);
  }

  for (const group of byLayer.values()) {
    const sorted = [...group].sort((left, right) => bounds.get(left.occurrenceKey)!.start - bounds.get(right.occurrenceKey)!.start);
    for (let index = 1; index < sorted.length; index += 1) {
      const previous = bounds.get(sorted[index - 1]!.occurrenceKey)!;
      const current = bounds.get(sorted[index]!.occurrenceKey)!;
      if (rangesOverlap(previous.start, previous.end, current.start, current.end)) {
        throw new Error(
          `Bazi temporal occurrences ${sorted[index - 1]!.occurrenceKey} and ${sorted[index]!.occurrenceKey} `
            + `overlap within the same "${sorted[index]!.layer}" layer.`,
        );
      }
    }
  }
}

/**
 * Half-open `[lower, upper)` instant bounds implied by a Bazi temporal
 * target period. `annual` is the only granularity whose `start`/`end` may
 * name a genuine multi-year range (see
 * `src/interpretation/runtime/target-period.ts`); every other granularity
 * still resolves to a well-formed range here even though the shared helper
 * requires `start === end` for it.
 */
function targetBounds(target: TargetPeriodV2): { lower: number; upper: number } {
  if (target.granularity === "long-cycle" || target.granularity === "annual") {
    const startYear = Number(target.start);
    const endYear = Number(target.end);
    return { lower: Date.UTC(startYear, 0, 1), upper: Date.UTC(endYear + 1, 0, 1) };
  }
  if (target.granularity === "monthly") {
    const [startYear, startMonth] = target.start.split("-").map(Number) as [number, number];
    const [endYear, endMonth] = target.end.split("-").map(Number) as [number, number];
    return { lower: Date.UTC(startYear, startMonth - 1, 1), upper: Date.UTC(endYear, endMonth, 1) };
  }
  if (target.granularity === "daily") {
    const [startYear, startMonth, startDay] = target.start.split("-").map(Number) as [number, number, number];
    const [endYear, endMonth, endDay] = target.end.split("-").map(Number) as [number, number, number];
    return { lower: Date.UTC(startYear, startMonth - 1, startDay), upper: Date.UTC(endYear, endMonth - 1, endDay + 1) };
  }
  throw new Error(`Bazi temporal profile does not support target granularity ${target.granularity}`);
}

/**
 * Every non-natal occurrence must overlap the requested `target` window at
 * least partially — a long-cycle luck pillar legitimately spans a decade
 * around a single requested year, so this checks overlap, not full
 * containment. `natal` occurrences describe the fixed birth pillars and are
 * exempt: they hold at every target period.
 */
function assertOccurrencesWithinTarget(
  occurrences: readonly BaziTemporalOccurrence[],
  bounds: ReadonlyMap<string, { start: number; end: number }>,
  target: TargetPeriodV2,
): void {
  const { lower, upper } = targetBounds(target);
  for (const occurrence of occurrences) {
    if (occurrence.layer === "natal") continue;
    const range = bounds.get(occurrence.occurrenceKey)!;
    if (!rangesOverlap(range.start, range.end, lower, upper)) {
      throw new Error(
        `Bazi temporal occurrence ${occurrence.occurrenceKey} falls entirely outside the requested target period `
          + `${target.start}..${target.end} (${target.granularity}).`,
      );
    }
  }
}

function assertRelationFactsReferenceRealOccurrences(
  relationFacts: readonly BaziTemporalRelationFact[],
  occurrenceKeys: ReadonlySet<string>,
): void {
  for (const relationFact of relationFacts) {
    for (const occurrenceKey of relationFact.occurrenceKeys) {
      if (!occurrenceKeys.has(occurrenceKey)) {
        throw new Error(
          `Bazi temporal relation ${relationFact.relationId} references unknown occurrenceKey ${occurrenceKey}`,
        );
      }
    }
  }
}

/**
 * Strict parser/validator for `BaziTemporalProfileV1`. Validates the exact
 * JSON Schema shape (canonical stem/branch IDs, half-open instant strings,
 * closed enums, required provenance and natal digest, no unknown temporal
 * layers) and then applies the semantic checks a JSON Schema cannot express
 * on its own: unique occurrence keys, strictly-ordered half-open
 * `[startInstant, endInstant)` boundaries, no same-layer occurrence
 * overlap, every non-natal occurrence overlapping the requested target
 * period, and every relation fact referencing real occurrence keys.
 */
export function parseBaziTemporalProfile(value: unknown): BaziTemporalProfileV1 {
  const validate = buildValidator();
  if (!validate(value)) {
    throw new Error(`Invalid Bazi temporal profile: ${schemaErrorDetails(validate.errors)}`);
  }
  if (!isObject(value)) throw new Error("Invalid Bazi temporal profile: expected an object");

  const occurrences = value.occurrences as BaziTemporalOccurrence[];
  const relationFacts = value.relationFacts as BaziTemporalRelationFact[];
  const target = value.target as TargetPeriodV2;

  assertUniqueOccurrenceKeys(occurrences);
  const bounds = assertHalfOpenBoundaries(occurrences);
  assertNoSameLayerOverlap(occurrences, bounds);
  assertOccurrencesWithinTarget(occurrences, bounds, target);
  assertRelationFactsReferenceRealOccurrences(relationFacts, new Set(occurrences.map((occurrence) => occurrence.occurrenceKey)));

  return value as unknown as BaziTemporalProfileV1;
}

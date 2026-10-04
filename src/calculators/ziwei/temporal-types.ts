import { Ajv2020, type ErrorObject, type ValidateFunction } from "ajv/dist/2020.js";
import addFormatsModule from "ajv-formats";

import sourceRefSchema from "../../../standards/schemas/source-ref.schema.json" with { type: "json" };
import ziweiTemporalProfileSchema from "../../../standards/schemas/ziwei-temporal-profile.schema.json" with { type: "json" };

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
 * instead of `@ts-expect-error`-ing every call site. Mirrors
 * `bazi/temporal-types.ts`.
 */
const addFormats = addFormatsModule as unknown as (ajv: Ajv2020) => Ajv2020;

/** Canonical schema emitted for Ziwei's temporal (long-cycle/annual/monthly/daily) layers. */
export const ZIWEI_TEMPORAL_PROFILE_SCHEMA_VERSION = "omds.ziwei-temporal-profile.v1";

/** Ziwei uses only the Zhongzhou school for its temporal layer (see plan Global Constraints). */
export const ZIWEI_TEMPORAL_SCHOOL_PROFILE_ID = "ziwei.school.zhongzhou.v1";

export type ZiweiTemporalLayer = "natal" | "long-cycle" | "annual" | "monthly" | "daily";
export type ZiweiTemporalActivationLayer = Exclude<ZiweiTemporalLayer, "natal">;

/**
 * One exact palace/star/transformation occupancy at one temporal layer, bounded by a half-open
 * `[startInstant, endInstant)` instant range. `natal` occurrences describe the birth-chart
 * palace layout itself and are not bounded by the requested `target` period; every other layer's
 * occurrences must overlap it (see `parseZiweiTemporalProfile`). `starId` and `transformationId`
 * are optional because a bare palace-occupancy occurrence (e.g. a long-cycle palace window) need
 * not name a specific star or transformation, but when present they must be canonical IDs
 * registered for the selected school -- never a display label such as "Thất Sát".
 */
export interface ZiweiTemporalOccurrence {
  occurrenceKey: string;
  layer: ZiweiTemporalLayer;
  startInstant: string;
  endInstant: string;
  palaceId: CanonicalId;
  starId?: CanonicalId;
  transformationId?: CanonicalId;
  scopeIds: CanonicalId[];
}

/**
 * An occurrence-aware Ziwei temporal relation -- palace co-location, opposition, an approved
 * three-directions/four-rectifications membership, transformation ownership, or a
 * temporal-to-natal activation -- between two or more temporal occurrences. This is the exact
 * shape Task 4 ("Derive occurrence-aware Ziwei temporal relations") relies on -- defined here, in
 * the contract module, rather than in the not-yet-written `temporal-relations.ts`/
 * `temporal-calculator.ts`, because `ZiweiTemporalProfileV1` below needs the type to exist before
 * that module does. Task 4's implementer should import this type rather than redefine it.
 * `transformationId` is nullable: it names the transformation a "transformation ownership" or
 * "temporal-to-natal activation" relation turns on, and is `null` for relations that carry no
 * transformation (palace co-location, opposition, trine/rectification membership).
 */
export interface ZiweiTemporalRelationFact {
  relationId: CanonicalId;
  occurrenceKeys: string[];
  participantIds: CanonicalId[];
  activationLayer: ZiweiTemporalActivationLayer;
  transformationId: CanonicalId | null;
}

export interface ZiweiTemporalProfileV1 {
  schemaVersion: typeof ZIWEI_TEMPORAL_PROFILE_SCHEMA_VERSION;
  system: "ziwei";
  natalCalculationDigest: string;
  schoolProfileId: typeof ZIWEI_TEMPORAL_SCHOOL_PROFILE_ID;
  target: TargetPeriodV2;
  timezone: string;
  timeBasis: TimeBasis;
  dayBoundaryConvention: DayBoundaryConvention;
  ageConventionId: CanonicalId;
  occurrences: ZiweiTemporalOccurrence[];
  relationFacts: ZiweiTemporalRelationFact[];
  provenance: SourceRef[];
}

type JsonObject = Record<string, unknown>;

const SCHEMA_ID = "https://inner.lens/omds/schemas/ziwei-temporal-profile.schema.json";

/**
 * Systems whose canonical IDs a Ziwei temporal profile may legitimately reference: `ziwei` for
 * its own palaces/stars/transformations/relations, and `common` for shared primitives (stem,
 * branch, element, etc.) the natal chart already uses. A `bazi.*` or `liuyao.*` ID here would be
 * a mixed-school import, which `assertZiweiScopedCanonicalIds` below rejects.
 */
const ALLOWED_ID_SYSTEMS: ReadonlySet<string> = new Set(["ziwei", "common"]);

/** Source text of the shared canonical-ID pattern, used to recognize AJV pattern-mismatch errors
 * against it so they can be rendered with an explicit "canonical ID" message (see
 * `schemaErrorDetails`) instead of AJV's generic "must match pattern" text. */
const CANONICAL_ID_PATTERN_SOURCE =
  "^(common|bazi|ziwei|liuyao)\\.[a-z0-9]+(?:-[a-z0-9]+)*(?:\\.[a-z0-9]+(?:-[a-z0-9]+)*)+$";

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Compiled once and cached module-wide, mirroring `parseBaziTemporalProfile`'s validator cache in
// `bazi/temporal-types.ts` and `buildLiuyaoTemporalContext`'s in `liuyao/temporal-context.ts`:
// `parseZiweiTemporalProfile` is meant to run on this codebase's hottest temporal-validation path
// (every `calculate_ziwei_temporal_profile` MCP call, plus every per-case conformance/differential
// loop), and both schemas here are static, checked-in files, so there is no cross-call state to
// leak by reusing the compiled function.
let cachedValidate: ValidateFunction | undefined;
function buildValidator(): ValidateFunction {
  if (cachedValidate) return cachedValidate;
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  addFormats(ajv);
  registerInnerLensTargetPeriodKeyword(ajv);
  ajv.addSchema(sourceRefSchema as JsonObject);
  ajv.addSchema(ziweiTemporalProfileSchema as JsonObject);
  const validate = ajv.getSchema(SCHEMA_ID);
  if (!validate) throw new Error(`Missing Ziwei temporal profile schema ${SCHEMA_ID}`);
  cachedValidate = validate;
  return validate;
}

// The configured Worker compatibility date permits eval during startup only.
// Resolve the cached schema now, before the first request invokes this parser.
buildValidator();

function schemaErrorDetails(errors: ErrorObject[] | null | undefined): string {
  return (errors ?? [])
    .map((error) => {
      const isCanonicalIdPatternMiss = error.keyword === "pattern"
        && (error.params as { pattern?: string } | undefined)?.pattern === CANONICAL_ID_PATTERN_SOURCE;
      const message = isCanonicalIdPatternMiss
        ? "must be a canonical ID, not a display label"
        : error.message ?? "is invalid";
      return `${error.instancePath || "/"} ${message}`;
    })
    .join("; ") || "schema validation failed";
}

/** Half-open instant-range overlap: `[aStart, aEnd)` intersects `[bStart, bEnd)`. */
function rangesOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

function parseInstant(value: string, occurrenceKey: string, field: "startInstant" | "endInstant"): number {
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) {
    throw new Error(`Ziwei temporal occurrence ${occurrenceKey} has an unparseable ${field}: ${value}`);
  }
  return parsed;
}

function assertUniqueOccurrenceKeys(occurrences: readonly ZiweiTemporalOccurrence[]): void {
  const seen = new Set<string>();
  for (const occurrence of occurrences) {
    if (seen.has(occurrence.occurrenceKey)) {
      throw new Error(`Duplicate Ziwei temporal occurrenceKey ${occurrence.occurrenceKey}`);
    }
    seen.add(occurrence.occurrenceKey);
  }
}

function assertHalfOpenBoundaries(
  occurrences: readonly ZiweiTemporalOccurrence[],
): Map<string, { start: number; end: number }> {
  const bounds = new Map<string, { start: number; end: number }>();
  for (const occurrence of occurrences) {
    const start = parseInstant(occurrence.startInstant, occurrence.occurrenceKey, "startInstant");
    const end = parseInstant(occurrence.endInstant, occurrence.occurrenceKey, "endInstant");
    if (start >= end) {
      throw new Error(
        `Ziwei temporal occurrence ${occurrence.occurrenceKey} must have startInstant strictly before endInstant (half-open [startInstant, endInstant) boundary).`,
      );
    }
    bounds.set(occurrence.occurrenceKey, { start, end });
  }
  return bounds;
}

function assertNoSameLayerOverlap(
  occurrences: readonly ZiweiTemporalOccurrence[],
  bounds: ReadonlyMap<string, { start: number; end: number }>,
): void {
  const byLayer = new Map<ZiweiTemporalLayer, ZiweiTemporalOccurrence[]>();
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
          `Ziwei temporal occurrences ${sorted[index - 1]!.occurrenceKey} and ${sorted[index]!.occurrenceKey} `
            + `overlap within the same "${sorted[index]!.layer}" layer.`,
        );
      }
    }
  }
}

/**
 * Half-open `[lower, upper)` instant bounds implied by a Ziwei temporal target period. `annual`
 * is the only granularity whose `start`/`end` may name a genuine multi-year range; every other
 * granularity still resolves to a well-formed range here even though the shared helper requires
 * `start === end` for it. Mirrors `bazi/temporal-types.ts`'s `targetBounds`.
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
  throw new Error(`Ziwei temporal profile does not support target granularity ${target.granularity}`);
}

/**
 * Every non-natal occurrence must overlap the requested `target` window at least partially -- a
 * long-cycle palace window legitimately spans a decade around a single requested year, so this
 * checks overlap, not full containment. `natal` occurrences describe the fixed birth-chart
 * palace layout and are exempt: they hold at every target period.
 */
function assertOccurrencesWithinTarget(
  occurrences: readonly ZiweiTemporalOccurrence[],
  bounds: ReadonlyMap<string, { start: number; end: number }>,
  target: TargetPeriodV2,
): void {
  const { lower, upper } = targetBounds(target);
  for (const occurrence of occurrences) {
    if (occurrence.layer === "natal") continue;
    const range = bounds.get(occurrence.occurrenceKey)!;
    if (!rangesOverlap(range.start, range.end, lower, upper)) {
      throw new Error(
        `Ziwei temporal occurrence ${occurrence.occurrenceKey} falls entirely outside the requested target period `
          + `${target.start}..${target.end} (${target.granularity}).`,
      );
    }
  }
}

function assertRelationFactsReferenceRealOccurrences(
  relationFacts: readonly ZiweiTemporalRelationFact[],
  occurrenceKeys: ReadonlySet<string>,
): void {
  for (const relationFact of relationFacts) {
    for (const occurrenceKey of relationFact.occurrenceKeys) {
      if (!occurrenceKeys.has(occurrenceKey)) {
        throw new Error(
          `Ziwei temporal relation ${relationFact.relationId} references unknown occurrenceKey ${occurrenceKey}`,
        );
      }
    }
  }
}

function idSystem(id: string): string {
  return id.split(".", 1)[0] ?? "";
}

/**
 * Every canonical ID a Ziwei temporal profile references (excluding the fixed `schoolProfileId`
 * const, already schema-pinned to `ziwei.school.zhongzhou.v1`) must belong to `ziwei` or the
 * shared `common` system -- never `bazi.*` or `liuyao.*`. This is the "mixed-school IDs" rejection
 * the plan requires; it is a semantic check because the JSON Schema's `canonicalId` pattern is
 * intentionally shared across all four systems (see `standards/schemas/source-ref.schema.json`)
 * and cannot by itself tell which system a given profile is allowed to draw from.
 */
function assertZiweiScopedCanonicalIds(profile: ZiweiTemporalProfileV1): void {
  const offenders: string[] = [];
  const check = (id: string, field: string): void => {
    if (!ALLOWED_ID_SYSTEMS.has(idSystem(id))) offenders.push(`${field}=${id}`);
  };

  check(profile.ageConventionId, "ageConventionId");
  for (const occurrence of profile.occurrences) {
    check(occurrence.palaceId, `occurrences[${occurrence.occurrenceKey}].palaceId`);
    if (occurrence.starId !== undefined) check(occurrence.starId, `occurrences[${occurrence.occurrenceKey}].starId`);
    if (occurrence.transformationId !== undefined) {
      check(occurrence.transformationId, `occurrences[${occurrence.occurrenceKey}].transformationId`);
    }
    occurrence.scopeIds.forEach((scopeId, index) => {
      check(scopeId, `occurrences[${occurrence.occurrenceKey}].scopeIds[${index}]`);
    });
  }
  for (const relationFact of profile.relationFacts) {
    check(relationFact.relationId, `relationFacts.relationId=${relationFact.relationId}`);
    relationFact.participantIds.forEach((participantId, index) => {
      check(participantId, `relationFacts[${relationFact.relationId}].participantIds[${index}]`);
    });
    if (relationFact.transformationId !== null) {
      check(relationFact.transformationId, `relationFacts[${relationFact.relationId}].transformationId`);
    }
  }

  if (offenders.length > 0) {
    throw new Error(
      `Ziwei temporal profile references mixed-school canonical IDs outside "ziwei"/"common": ${offenders.join(", ")}`,
    );
  }
}

/**
 * Strict parser/validator for `ZiweiTemporalProfileV1`. Validates the exact JSON Schema shape
 * (canonical palace/star/transformation IDs, half-open instant strings, closed enums, the fixed
 * Zhongzhou school ID, required provenance and natal digest, no unknown temporal layers) and then
 * applies the semantic checks a JSON Schema cannot express on its own: unique occurrence keys,
 * strictly-ordered half-open `[startInstant, endInstant)` boundaries, no same-layer occurrence
 * overlap, every non-natal occurrence overlapping the requested target period, every relation
 * fact referencing real occurrence keys, and every canonical ID staying within the `ziwei`/
 * `common` systems (no mixed-school import from `bazi`/`liuyao`).
 */
export function parseZiweiTemporalProfile(value: unknown): ZiweiTemporalProfileV1 {
  const validate = buildValidator();
  if (!validate(value)) {
    throw new Error(`Invalid Ziwei temporal profile: ${schemaErrorDetails(validate.errors)}`);
  }
  if (!isObject(value)) throw new Error("Invalid Ziwei temporal profile: expected an object");

  const profile = value as unknown as ZiweiTemporalProfileV1;
  const occurrences = profile.occurrences;
  const relationFacts = profile.relationFacts;

  assertUniqueOccurrenceKeys(occurrences);
  const bounds = assertHalfOpenBoundaries(occurrences);
  assertNoSameLayerOverlap(occurrences, bounds);
  assertOccurrencesWithinTarget(occurrences, bounds, profile.target);
  assertRelationFactsReferenceRealOccurrences(relationFacts, new Set(occurrences.map((occurrence) => occurrence.occurrenceKey)));
  assertZiweiScopedCanonicalIds(profile);

  return profile;
}

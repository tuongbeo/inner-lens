import { z } from "zod";

import { parseCanonicalId, type CanonicalId } from "../../standards/canonical-id.js";
import type { SourceRef } from "../../standards/types.js";
import { computeGanzhiContext, validateCastingInstantInTimezone } from "./ganzhi.js";
import { liuyaoNajiaStemTables } from "./generated/najia-stems.js";
import { liuyaoStaticTables } from "./generated/static-tables.js";
import { deriveHiddenLines } from "./hidden-lines.js";
import { assignNajia } from "./najia.js";
import { liuyaoReadingProvenance } from "./reading-provenance.js";
import { deriveRelation } from "./relations.js";
import { spiritSequence } from "./six-spirits.js";
import { deriveStrengthStates } from "./strength.js";
import {
  buildLiuyaoTemporalContext,
  LIUYAO_QUESTION_HORIZONS,
  LIUYAO_TEMPORAL_CONTEXT_SCHEMA_VERSION,
} from "./temporal-context.js";
import type {
  HexagramFact,
  LiuyaoHexagramDisplay,
  LiuyaoReading,
} from "./types.js";

export interface LiuyaoToolSuccessResult extends Record<string, unknown> {
  content: [{ type: "text"; text: string }];
  structuredContent: LiuyaoReading;
}

export type LiuyaoToolErrorCode = "LIUYAO_INVALID_INPUT" | "LIUYAO_CALCULATION_FAILED";

export interface LiuyaoToolErrorPayload extends Record<string, unknown> {
  error: {
    code: LiuyaoToolErrorCode;
    message: "The Liuyao request is invalid." | "The Liuyao chart could not be calculated.";
  };
}

export interface LiuyaoToolErrorResult extends Record<string, unknown> {
  content: [{ type: "text"; text: string }];
  structuredContent: LiuyaoToolErrorPayload;
  isError: true;
}

export type LiuyaoToolResult = LiuyaoToolSuccessResult | LiuyaoToolErrorResult;

const lineValueSchema = z.union([z.literal(6), z.literal(7), z.literal(8), z.literal(9)]);
const positionSchema = z.union([
  z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6),
]);
const sixBitBinarySchema = z.string().regex(/^[01]{6}$/u);

function canonicalIdSchema(domain: ReadonlySet<string>, label: string) {
  return z.string().superRefine((value, context) => {
    try {
      parseCanonicalId(value);
    } catch {
      context.addIssue({ code: z.ZodIssueCode.custom, message: `${label} must be a canonical ID` });
      return;
    }
    if (!domain.has(value)) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: `${label} is outside its closed domain` });
    }
  }).transform((value) => value as CanonicalId);
}

function valuesOf<T>(values: Iterable<T>): Set<T> {
  return new Set(values);
}

const hexagramById = new Map(liuyaoStaticTables.hexagrams.map((hexagram) => [hexagram.id, hexagram] as const));
const hexagramIds = valuesOf(liuyaoStaticTables.hexagrams.map((hexagram) => hexagram.id));
const trigramIds = valuesOf(liuyaoStaticTables.hexagrams.flatMap((hexagram) => [hexagram.lowerTrigramId, hexagram.upperTrigramId]));
const palaceIds = valuesOf(liuyaoStaticTables.hexagrams.map((hexagram) => hexagram.palaceId));
const generationIds = valuesOf(liuyaoStaticTables.hexagrams.map((hexagram) => hexagram.generationId));
const branchIds = valuesOf(Object.values(liuyaoStaticTables.najiaByTrigram).flat().map((assignment) => assignment.branchId));
const elementIds = valuesOf(Object.values(liuyaoStaticTables.najiaByTrigram).flat().map((assignment) => assignment.elementId));
const stemIds = valuesOf(Object.values(liuyaoNajiaStemTables.stemIdsByTrigram).flat());
const polarityIds = valuesOf(["liuyao.polarity.yin", "liuyao.polarity.yang"]);
const relationIds = valuesOf([
  "liuyao.relation.siblings",
  "liuyao.relation.parents",
  "liuyao.relation.offspring",
  "liuyao.relation.wealth",
  "liuyao.relation.official-ghost",
]);
const spiritIds = valuesOf([
  "liuyao.spirit.qinglong",
  "liuyao.spirit.zhuque",
  "liuyao.spirit.gouchen",
  "liuyao.spirit.tengshe",
  "liuyao.spirit.baihu",
  "liuyao.spirit.xuanwu",
]);
const roleIds = valuesOf(["liuyao.role.world", "liuyao.role.response"]);
const stateIds = valuesOf([
  "liuyao.state.month-supported",
  "liuyao.state.month-broken",
  "liuyao.state.day-supported",
  "liuyao.state.day-clashed",
  "liuyao.state.void",
]);

const hexagramIdSchema = canonicalIdSchema(hexagramIds, "hexagram ID");
const trigramIdSchema = canonicalIdSchema(trigramIds, "trigram ID");
const palaceIdSchema = canonicalIdSchema(palaceIds, "palace ID");
const generationIdSchema = canonicalIdSchema(generationIds, "generation ID");
const stemIdSchema = canonicalIdSchema(stemIds, "stem ID");
const branchIdSchema = canonicalIdSchema(branchIds, "branch ID");
const elementIdSchema = canonicalIdSchema(elementIds, "element ID");
const polarityIdSchema = canonicalIdSchema(polarityIds, "polarity ID");
const relationIdSchema = canonicalIdSchema(relationIds, "relation ID");
const spiritIdSchema = canonicalIdSchema(spiritIds, "spirit ID");
const roleIdSchema = canonicalIdSchema(roleIds, "role ID");
const stateIdSchema = canonicalIdSchema(stateIds, "state ID");

const sourceRefSchema = z.object({
  sourceId: z.string().min(1),
  locator: z.string().min(1),
  revision: z.string().min(1),
  note: z.string().min(1),
}).strict();

const hexagramFactSchema = z.object({
  id: hexagramIdSchema,
  kingWenNumber: z.number().int().min(1).max(64),
  binary: sixBitBinarySchema,
  lowerTrigramId: trigramIdSchema,
  upperTrigramId: trigramIdSchema,
  palaceId: palaceIdSchema,
  palaceElementId: elementIdSchema,
  generationId: generationIdSchema,
  worldLine: positionSchema,
  responseLine: positionSchema,
}).strict().superRefine((fact, context) => {
  const pinned = hexagramById.get(fact.id);
  if (!pinned) return;
  for (const key of [
    "kingWenNumber", "binary", "lowerTrigramId", "upperTrigramId", "palaceId",
    "palaceElementId", "generationId", "worldLine", "responseLine",
  ] as const) {
    if (fact[key] !== pinned[key]) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: [key], message: `${key} does not match the pinned hexagram table` });
    }
  }
});

const changedLineSchema = z.object({
  polarityId: polarityIdSchema,
  stemId: stemIdSchema,
  branchId: branchIdSchema,
  elementId: elementIdSchema,
  relationId: relationIdSchema,
}).strict();

const hiddenLineSchema = z.object({
  sourcePosition: positionSchema,
  stemId: stemIdSchema,
  branchId: branchIdSchema,
  elementId: elementIdSchema,
  relationId: relationIdSchema,
}).strict();

const uniqueCanonicalIds = <T extends z.ZodTypeAny>(schema: T, maximum: number) => z.array(schema)
  .max(maximum)
  .refine((values) => new Set(values).size === values.length, "Canonical IDs must be unique");

const lineFactSchema = z.object({
  position: positionSchema,
  value: lineValueSchema,
  polarityId: polarityIdSchema,
  changing: z.boolean(),
  stemId: stemIdSchema,
  branchId: branchIdSchema,
  elementId: elementIdSchema,
  relationId: relationIdSchema,
  spiritId: spiritIdSchema.nullable(),
  roleIds: uniqueCanonicalIds(roleIdSchema, 2),
  stateIds: uniqueCanonicalIds(stateIdSchema, 5),
  hiddenLine: hiddenLineSchema.nullable(),
  changed: changedLineSchema.nullable(),
}).strict();

const pillarSchema = z.object({
  stemId: stemIdSchema,
  branchId: branchIdSchema,
}).strict();

const ganzhiSchema = z.object({
  year: pillarSchema,
  month: pillarSchema,
  day: pillarSchema,
  hour: pillarSchema,
  voidBranchIds: z.tuple([branchIdSchema, branchIdSchema])
    .refine((values) => values[0] !== values[1], "Void branch IDs must be distinct"),
}).strict();

const timezoneSchema = z.string().min(1);

const timeBasisSchema = z.enum(["civil", "local-mean-solar", "apparent-solar"]);
const questionHorizonSchema = z.enum(LIUYAO_QUESTION_HORIZONS);
const traditionalDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/u);

const temporalContextSchema = z.object({
  schemaVersion: z.literal(LIUYAO_TEMPORAL_CONTEXT_SCHEMA_VERSION),
  granularity: z.literal("casting-moment"),
  castingInstant: z.string().min(1).nullable(),
  timeBasis: timeBasisSchema.nullable(),
  timezone: timezoneSchema.nullable(),
  effectiveTraditionalDate: traditionalDateSchema.nullable(),
  monthPillar: pillarSchema.nullable(),
  dayPillar: pillarSchema.nullable(),
  sixSpirits: z.array(spiritIdSchema).length(6).nullable(),
  voidBranchIds: z.tuple([branchIdSchema, branchIdSchema]).nullable(),
  strengthStateProvenance: z.array(sourceRefSchema),
  questionHorizon: questionHorizonSchema,
}).strict();

const requestContextSchema = z.object({
  question: z.string().min(1).max(500).optional(),
  subjectName: z.string().min(1).max(120).optional(),
  castAt: z.string().min(1).optional(),
  timezone: timezoneSchema.optional(),
}).strict().superRefine((context, refinement) => {
  if ((context.castAt === undefined) !== (context.timezone === undefined)) {
    refinement.addIssue({ code: z.ZodIssueCode.custom, message: "castAt and timezone must be present together" });
    return;
  }
  if (context.castAt !== undefined && context.timezone !== undefined) {
    try {
      validateCastingInstantInTimezone(context.castAt, context.timezone);
    } catch {
      refinement.addIssue({
        code: z.ZodIssueCode.custom,
        message: "castAt and timezone must identify the same valid casting instant",
      });
    }
  }
});

const lineDisplaySchema = z.object({
  position: positionSchema,
  value: lineValueSchema,
  polarity: z.enum(["yin", "yang"]),
  changing: z.boolean(),
}).strict();

const trigramDisplaySchema = z.object({
  name: z.string().min(1),
  chinese: z.string().min(1),
  element: z.string().min(1),
}).strict();

const hexagramDisplaySchema = z.object({
  kingWenNumber: z.number().int().min(1).max(64),
  name: z.string().min(1),
  binary: sixBitBinarySchema,
  lowerTrigram: trigramDisplaySchema,
  upperTrigram: trigramDisplaySchema,
}).strict();

const transitionalDisplaySchema = z.object({
  lines: z.array(lineDisplaySchema).length(6),
  changingLines: z.array(positionSchema).max(6)
    .refine((values) => new Set(values).size === values.length, "Changing line positions must be unique"),
  primary: hexagramDisplaySchema,
  changed: hexagramDisplaySchema.nullable(),
}).strict();

const assumptionsSchema = z.tuple([
  z.literal("Lines are supplied and returned from bottom to top."),
  z.literal("Values use the three-coin convention: 6 old yin, 7 young yang, 8 young yin, and 9 old yang."),
  z.literal("Hidden lines are derived structurally from the primary palace base and visible primary relations."),
  z.union([
    z.literal("Ganzhi, Six Spirits, and independent strength states use the explicit casting instant and timezone."),
    z.literal("Ganzhi, Six Spirits, and strength states are absent because no explicit casting instant and timezone were supplied."),
  ]),
]);

const metadataSchema = z.object({
  castingMethod: z.literal("three-coins:web-crypto"),
}).strict();

/** Key-order-independent structural stringify, used where a nested value's field order may
 * legitimately differ between a freshly-authored literal and one already round-tripped
 * through a Zod object schema (whose output orders keys by the schema's own shape). */
function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const keys = Object.keys(value as Record<string, unknown>).sort();
    return `{${keys.map((key) => `${JSON.stringify(key)}:${stableStringify((value as Record<string, unknown>)[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

function issue(context: z.RefinementCtx, path: Array<string | number>, message: string): void {
  context.addIssue({ code: z.ZodIssueCode.custom, path, message });
}

function sameSourceRef(left: Readonly<SourceRef>, right: Readonly<SourceRef>): boolean {
  return left.sourceId === right.sourceId
    && left.revision === right.revision
    && left.locator === right.locator
    && left.note === right.note;
}

function sourceRefKey(source: Readonly<SourceRef>): string {
  return JSON.stringify([source.sourceId, source.revision, source.locator, source.note]);
}

function validateProvenanceSet(
  actual: readonly Readonly<SourceRef>[],
  timed: boolean,
  context: z.RefinementCtx,
): void {
  const expected = liuyaoReadingProvenance(timed);
  const actualKeys = actual.map(sourceRefKey);
  if (new Set(actualKeys).size !== actualKeys.length) {
    issue(context, ["provenance"], "Provenance source references must be deduplicated");
  }
  if (
    actual.length !== expected.length
    || actual.some((source) => !expected.some((candidate) => sameSourceRef(source, candidate)))
  ) {
    issue(context, ["provenance"], `Provenance must exactly match the pinned ${timed ? "timed" : "timeless"} source set`);
  }
}

function sameHiddenLine(
  actual: z.infer<typeof hiddenLineSchema> | null,
  expected: z.infer<typeof hiddenLineSchema> | null,
): boolean {
  return actual === null || expected === null
    ? actual === expected
    : actual.sourcePosition === expected.sourcePosition
      && actual.stemId === expected.stemId
      && actual.branchId === expected.branchId
      && actual.elementId === expected.elementId
      && actual.relationId === expected.relationId;
}

function displayMatchesFact(
  display: LiuyaoHexagramDisplay,
  fact: HexagramFact,
  context: z.RefinementCtx,
  path: Array<string | number>,
): void {
  const labels = liuyaoStaticTables.displayByHexagramId[fact.id];
  if (!labels) {
    issue(context, path, `No pinned display data for ${fact.id}`);
    return;
  }
  const sameTrigram = (
    actual: LiuyaoHexagramDisplay["lowerTrigram"],
    expected: typeof labels.lowerTrigram,
  ) => actual.name === expected.name
    && actual.chinese === expected.chinese
    && actual.element === expected.element;
  if (
    display.kingWenNumber !== fact.kingWenNumber
    || display.name !== labels.name
    || display.binary !== fact.binary
    || !sameTrigram(display.lowerTrigram, labels.lowerTrigram)
    || !sameTrigram(display.upperTrigram, labels.upperTrigram)
  ) {
    issue(context, path, "Display does not match the pinned hexagram fact and label table");
  }
}

const readingObjectSchema = z.object({
  system: z.literal("liuyao"),
  schemaVersion: z.literal("omds.liuyao-reading.v1"),
  schoolProfileId: z.literal("liuyao.school.jingfang-zengshan.v1").transform((value) => value as CanonicalId),
  lineOrder: z.literal("bottom-to-top"),
  primary: hexagramFactSchema,
  changed: hexagramFactSchema.nullable(),
  lines: z.array(lineFactSchema).length(6),
  ganzhi: ganzhiSchema.nullable(),
  provenance: z.array(sourceRefSchema).min(1),
  context: requestContextSchema,
  temporalContext: temporalContextSchema,
  display: transitionalDisplaySchema,
  assumptions: assumptionsSchema,
  metadata: metadataSchema.optional(),
}).strict().superRefine((reading, context) => {
  const changingPositions: number[] = [];
  const primaryAssignments = assignNajia(reading.primary);
  const primaryRelations = primaryAssignments.map((assignment) =>
    deriveRelation(reading.primary.palaceElementId, assignment.elementId)
  );
  const changedAssignments = reading.changed === null ? null : assignNajia(reading.changed);
  const expectedHiddenByPosition = new Map(
    deriveHiddenLines(reading.primary, primaryRelations).map((line) => [line.sourcePosition, line] as const),
  );
  for (let index = 0; index < reading.lines.length; index += 1) {
    const line = reading.lines[index]!;
    const position = index + 1;
    if (line.position !== position) issue(context, ["lines", index, "position"], "Line positions must be ordered 1 through 6");
    const changing = line.value === 6 || line.value === 9;
    const polarityId = line.value === 7 || line.value === 9 ? "liuyao.polarity.yang" : "liuyao.polarity.yin";
    if (line.changing !== changing) issue(context, ["lines", index, "changing"], "Changing flag must match the line value");
    if (line.polarityId !== polarityId) issue(context, ["lines", index, "polarityId"], "Polarity ID must match the line value");
    if ((line.changed !== null) !== changing) issue(context, ["lines", index, "changed"], "Changed subfact nullability must match the changing flag");
    if (changing) changingPositions.push(position);

    const primaryAssignment = primaryAssignments[index]!;
    for (const key of ["stemId", "branchId", "elementId"] as const) {
      if (line[key] !== primaryAssignment[key]) {
        issue(context, ["lines", index, key], `Primary ${key} must match the pinned Najia tables`);
      }
    }
    if (line.relationId !== primaryRelations[index]) {
      issue(context, ["lines", index, "relationId"], "Primary relation ID must match the pinned palace-element relation table");
    }

    const expectedHidden = expectedHiddenByPosition.get(position as 1 | 2 | 3 | 4 | 5 | 6) ?? null;
    if (!sameHiddenLine(line.hiddenLine, expectedHidden)) {
      issue(context, ["lines", index, "hiddenLine"], "Hidden line must match structural palace-base derivation");
    }

    if (line.changed !== null && reading.changed !== null && changedAssignments !== null) {
      const changedAssignment = changedAssignments[index]!;
      const expectedChangedPolarity = reading.changed.binary[index] === "1"
        ? "liuyao.polarity.yang"
        : "liuyao.polarity.yin";
      if (line.changed.polarityId !== expectedChangedPolarity) {
        issue(context, ["lines", index, "changed", "polarityId"], "Changed polarity must match the changed hexagram binary");
      }
      for (const key of ["stemId", "branchId", "elementId"] as const) {
        if (line.changed[key] !== changedAssignment[key]) {
          issue(context, ["lines", index, "changed", key], `Changed ${key} must match the pinned Najia tables`);
        }
      }
      const expectedChangedRelation = deriveRelation(
        reading.primary.palaceElementId,
        changedAssignment.elementId,
      );
      if (line.changed.relationId !== expectedChangedRelation) {
        issue(context, ["lines", index, "changed", "relationId"], "Changed relation ID must use the primary palace element");
      }
    }

    const expectedRoles = [
      ...(position === reading.primary.worldLine ? ["liuyao.role.world"] : []),
      ...(position === reading.primary.responseLine ? ["liuyao.role.response"] : []),
    ];
    if (JSON.stringify(line.roleIds) !== JSON.stringify(expectedRoles)) {
      issue(context, ["lines", index, "roleIds"], "Role IDs must match the primary world/response lines");
    }

    const lineDisplay = reading.display.lines[index];
    const polarity = line.value === 7 || line.value === 9 ? "yang" : "yin";
    if (!lineDisplay || lineDisplay.position !== position || lineDisplay.value !== line.value
      || lineDisplay.polarity !== polarity || lineDisplay.changing !== changing) {
      issue(context, ["display", "lines", index], "Display line must mirror the canonical line fact");
    }

    if (reading.ganzhi === null) {
      if (line.spiritId !== null) issue(context, ["lines", index, "spiritId"], "Timeless lines cannot have spirit IDs");
      if (line.stateIds.length !== 0) issue(context, ["lines", index, "stateIds"], "Timeless lines cannot have strength states");
    } else {
      const expectedSpirits = spiritSequence(reading.ganzhi.day.stemId);
      if (line.spiritId !== expectedSpirits[index]) {
        issue(context, ["lines", index, "spiritId"], "Timed spirit ID must match the emitted Ganzhi day stem");
      }
      const expectedStates = deriveStrengthStates({ branchId: line.branchId }, reading.ganzhi);
      if (JSON.stringify(line.stateIds) !== JSON.stringify(expectedStates)) {
        issue(context, ["lines", index, "stateIds"], "Timed strength states must match the emitted Ganzhi context");
      }
    }
  }

  const primaryBinary = reading.lines.map((line) => line.value === 7 || line.value === 9 ? "1" : "0").join("");
  const changedBinary = reading.lines.map((line) => {
    if (line.value === 6) return "1";
    if (line.value === 9) return "0";
    return line.value === 7 ? "1" : "0";
  }).join("");
  if (reading.primary.binary !== primaryBinary) issue(context, ["primary", "binary"], "Primary binary must match the six line values");
  if ((reading.changed !== null) !== (changingPositions.length > 0)) {
    issue(context, ["changed"], "Changed hexagram nullability must match moving lines");
  }
  if (reading.changed && reading.changed.binary !== changedBinary) {
    issue(context, ["changed", "binary"], "Changed binary must match the six line values");
  }
  if (JSON.stringify(reading.display.changingLines) !== JSON.stringify(changingPositions)) {
    issue(context, ["display", "changingLines"], "Changing-line display must match the line facts");
  }
  displayMatchesFact(reading.display.primary, reading.primary, context, ["display", "primary"]);
  if (reading.changed === null || reading.display.changed === null) {
    if (reading.changed !== null || reading.display.changed !== null) {
      issue(context, ["display", "changed"], "Changed display nullability must match the changed fact");
    }
  } else {
    displayMatchesFact(reading.display.changed, reading.changed, context, ["display", "changed"]);
  }

  const timedContext = reading.context.castAt !== undefined && reading.context.timezone !== undefined;
  validateProvenanceSet(reading.provenance, timedContext, context);
  if ((reading.ganzhi !== null) !== timedContext) {
    issue(context, ["ganzhi"], "Ganzhi must be present exactly when an explicit casting instant and timezone are present");
  }
  if (timedContext && reading.ganzhi !== null) {
    try {
      const expectedGanzhi = computeGanzhiContext(reading.context.castAt!, reading.context.timezone!);
      if (JSON.stringify(reading.ganzhi) !== JSON.stringify(expectedGanzhi)) {
        issue(context, ["ganzhi"], "Ganzhi must exactly match the explicit casting instant and timezone");
      }
    } catch {
      issue(context, ["context"], "Casting instant and timezone are invalid or inconsistent");
    }
  }
  const expectedTemporalAssumption = timedContext
    ? "Ganzhi, Six Spirits, and independent strength states use the explicit casting instant and timezone."
    : "Ganzhi, Six Spirits, and strength states are absent because no explicit casting instant and timezone were supplied.";
  if (reading.assumptions[3] !== expectedTemporalAssumption) {
    issue(context, ["assumptions", 3], "Temporal assumption must match explicit input completeness");
  }

  // Rebuild every temporal-context field except questionHorizon (whose free-text source is
  // intentionally never persisted on the reading) from castAt/timezone/ganzhi and compare
  // exactly. The rebuild feeds the already-recorded timeBasis back in as an opaque given fact,
  // so this only checks that everything DERIVED from it (dates, pillars, spirits, void
  // branches, provenance) stays internally consistent with the emitted Ganzhi context.
  const { questionHorizon: _actualQuestionHorizon, ...actualTemporalRest } = reading.temporalContext;
  try {
    const { questionHorizon: _rebuiltQuestionHorizon, ...rebuiltTemporalRest } = buildLiuyaoTemporalContext({
      castAt: reading.context.castAt,
      timezone: reading.context.timezone,
      timeBasis: reading.temporalContext.timeBasis ?? undefined,
      ganzhi: reading.ganzhi,
    });
    if (stableStringify(actualTemporalRest) !== stableStringify(rebuiltTemporalRest)) {
      issue(context, ["temporalContext"], "Temporal context must exactly match the explicit casting instant, timezone, and Ganzhi context");
    }
  } catch {
    issue(context, ["temporalContext"], "Temporal context could not be rebuilt from the casting instant and timezone");
  }
});

function inspectDataTree(value: unknown, path: string, ancestors: Set<object>): void {
  if (value === null || (typeof value !== "object" && typeof value !== "function")) return;
  if (typeof value === "function") throw new Error(`${path} must not contain functions or custom prototypes`);
  if (ancestors.has(value)) throw new Error(`Cycle detected at ${path}`);

  const array = Array.isArray(value);
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== (array ? Array.prototype : Object.prototype)) {
    throw new Error(`Unsafe custom prototype at ${path}`);
  }

  const keys = Reflect.ownKeys(value);
  const descriptors = Object.getOwnPropertyDescriptors(value);
  const dataKeys: string[] = [];
  for (const key of keys) {
    if (typeof key === "symbol") throw new Error(`Unsafe symbol key at ${path}`);
    if (array && key === "length") continue;
    const descriptor = descriptors[key];
    if (!descriptor || descriptor.get !== undefined || descriptor.set !== undefined || !("value" in descriptor)) {
      throw new Error(`Unsafe accessor at ${path}.${key}`);
    }
    if (!descriptor.enumerable) throw new Error(`Unsafe non-enumerable property at ${path}.${key}`);
    dataKeys.push(key);
  }

  if (array) {
    const expectedKeys = Array.from({ length: value.length }, (_, index) => String(index));
    if (dataKeys.length !== expectedKeys.length || expectedKeys.some((key) => !dataKeys.includes(key))) {
      throw new Error(`Array at ${path} must be dense and contain no custom fields`);
    }
  }

  ancestors.add(value);
  try {
    for (const key of dataKeys) {
      inspectDataTree((descriptors[key] as PropertyDescriptor & { value: unknown }).value, `${path}.${key}`, ancestors);
    }
  } finally {
    ancestors.delete(value);
  }
}

function preflight(value: unknown, label: string): unknown {
  inspectDataTree(value, label, new Set());
  return value;
}

export const liuyaoReadingSchema: z.ZodType<LiuyaoReading, z.ZodTypeDef, unknown> = z.preprocess(
  (value) => preflight(value, "LiuyaoReading"),
  readingObjectSchema,
) as z.ZodType<LiuyaoReading, z.ZodTypeDef, unknown>;

const contentItemSchema = z.object({
  type: z.literal("text"),
  text: z.string(),
}).strict();

const toolSuccessResultObjectSchema = z.object({
  content: z.tuple([contentItemSchema]),
  structuredContent: readingObjectSchema,
}).strict().superRefine((result, context) => {
  const expected = JSON.stringify(result.structuredContent);
  if (result.content[0].text !== expected) {
    issue(context, ["content", 0, "text"], "Tool text must equal the known fact-only Liuyao JSON rendering");
  }
});

const errorDetailSchema = z.discriminatedUnion("code", [
  z.object({
    code: z.literal("LIUYAO_INVALID_INPUT"),
    message: z.literal("The Liuyao request is invalid."),
  }).strict(),
  z.object({
    code: z.literal("LIUYAO_CALCULATION_FAILED"),
    message: z.literal("The Liuyao chart could not be calculated."),
  }).strict(),
]);

const errorPayloadSchema = z.object({
  error: errorDetailSchema,
}).strict();

const toolErrorResultObjectSchema = z.object({
  content: z.tuple([contentItemSchema]),
  structuredContent: errorPayloadSchema,
  isError: z.literal(true),
}).strict().superRefine((result, context) => {
  const expected = JSON.stringify(result.structuredContent);
  if (result.content[0].text !== expected) {
    issue(context, ["content", 0, "text"], "Tool text must equal the known Liuyao error rendering");
  }
});

export const liuyaoToolErrorResultSchema: z.ZodType<LiuyaoToolErrorResult, z.ZodTypeDef, unknown> = z.preprocess(
  (value) => preflight(value, "LiuyaoToolErrorResult"),
  toolErrorResultObjectSchema,
) as z.ZodType<LiuyaoToolErrorResult, z.ZodTypeDef, unknown>;

export const liuyaoToolResultSchema: z.ZodType<LiuyaoToolResult, z.ZodTypeDef, unknown> = z.preprocess(
  (value) => preflight(value, "LiuyaoToolResult"),
  z.union([toolSuccessResultObjectSchema, toolErrorResultObjectSchema]),
) as z.ZodType<LiuyaoToolResult, z.ZodTypeDef, unknown>;

export function validateLiuyaoReading(value: unknown): LiuyaoReading {
  return liuyaoReadingSchema.parse(value) as LiuyaoReading;
}

export function validateLiuyaoToolResult(value: unknown): LiuyaoToolResult {
  return liuyaoToolResultSchema.parse(value) as LiuyaoToolResult;
}

export function buildLiuyaoToolResult(reading: LiuyaoReading): LiuyaoToolSuccessResult {
  const validated = validateLiuyaoReading(reading);
  return validateLiuyaoToolResult({
    content: [{ type: "text", text: JSON.stringify(validated) }],
    structuredContent: validated,
  }) as LiuyaoToolSuccessResult;
}

export function buildLiuyaoToolErrorResult(code: LiuyaoToolErrorCode): LiuyaoToolErrorResult {
  const error = code === "LIUYAO_INVALID_INPUT"
    ? { code, message: "The Liuyao request is invalid." as const }
    : { code, message: "The Liuyao chart could not be calculated." as const };
  const structuredContent: LiuyaoToolErrorPayload = { error };
  return liuyaoToolErrorResultSchema.parse({
    content: [{ type: "text", text: JSON.stringify(structuredContent) }],
    structuredContent,
    isError: true,
  });
}

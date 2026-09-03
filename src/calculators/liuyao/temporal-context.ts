import type { CanonicalId } from "../../standards/canonical-id.js";
import type { SourceRef } from "../../standards/types.js";
import type { TimeBasis } from "../../time/contracts.js";
import { spiritSequence } from "./six-spirits.js";
import { strengthSourceRefs } from "./strength.js";
import { validateCastingInstantInTimezone } from "./ganzhi.js";
import type { GanzhiContext, GanzhiPillarFact } from "./types.js";

export const LIUYAO_TEMPORAL_CONTEXT_SCHEMA_VERSION = "omds.liuyao-temporal-context.v1";

/**
 * A normalized, closed-vocabulary bucket describing the confirmed question's stated time
 * horizon. This is a descriptive classification of the QUESTION only -- it never triggers a
 * forward calculation of future month/day pillars. Liuyao stays bound to one confirmed
 * question and its single casting instant; it is never turned into a natal-style timeline.
 */
export const LIUYAO_QUESTION_HORIZONS = [
  "same-day",
  "within-one-week",
  "within-one-month",
  "within-three-months",
  "within-one-year",
  "beyond-one-year",
  "unspecified",
] as const;
export type LiuyaoQuestionHorizon = (typeof LIUYAO_QUESTION_HORIZONS)[number];

export interface LiuyaoTemporalContextV1 {
  schemaVersion: typeof LIUYAO_TEMPORAL_CONTEXT_SCHEMA_VERSION;
  /** Liuyao is always bound to a single casting instant; it never carries a multi-layer natal timeline. */
  granularity: "casting-moment";
  castingInstant: string | null;
  timeBasis: TimeBasis | null;
  timezone: string | null;
  effectiveTraditionalDate: string | null;
  monthPillar: GanzhiPillarFact | null;
  dayPillar: GanzhiPillarFact | null;
  sixSpirits: CanonicalId[] | null;
  voidBranchIds: [CanonicalId, CanonicalId] | null;
  strengthStateProvenance: SourceRef[];
  questionHorizon: LiuyaoQuestionHorizon;
}

const DAY_UNIT = /^(?:day|ngày)/;
const WEEK_UNIT = /^(?:week|tuần)/;
const MONTH_UNIT = /^(?:month|tháng)/;
const YEAR_UNIT = /^(?:year|năm)/;
const NUMERIC_DURATION = /(\d+(?:\.\d+)?)\s*(day|week|month|year|ngày|tuần|tháng|năm)/;

const KEYWORD_HORIZONS: ReadonlyArray<{ pattern: RegExp; horizon: LiuyaoQuestionHorizon }> = [
  { pattern: /\b(today|tonight|hôm nay|tối nay)\b/, horizon: "same-day" },
  { pattern: /\b(this week|next week|trong tuần|tuần này|tuần tới|tuần sau)\b/, horizon: "within-one-week" },
  { pattern: /\b(this month|next month|tháng này|tháng tới|tháng sau)\b/, horizon: "within-one-month" },
  { pattern: /\b(this quarter|next quarter|a few months|few months|vài tháng|quý này|quý tới)\b/, horizon: "within-three-months" },
  { pattern: /\b(this year|next year|năm nay|năm tới|năm sau)\b/, horizon: "within-one-year" },
  { pattern: /\b(long[- ]term|long run|many years|years to come|lâu dài|nhiều năm|dài hạn)\b/, horizon: "beyond-one-year" },
];

function horizonForDuration(amount: number, unit: string): LiuyaoQuestionHorizon | null {
  if (!Number.isFinite(amount) || amount < 0) return null;
  if (DAY_UNIT.test(unit)) {
    if (amount <= 1) return "same-day";
    if (amount <= 7) return "within-one-week";
    if (amount <= 31) return "within-one-month";
    if (amount <= 93) return "within-three-months";
    if (amount <= 366) return "within-one-year";
    return "beyond-one-year";
  }
  if (WEEK_UNIT.test(unit)) {
    if (amount <= 1) return "within-one-week";
    if (amount <= 4) return "within-one-month";
    if (amount <= 13) return "within-three-months";
    if (amount <= 52) return "within-one-year";
    return "beyond-one-year";
  }
  if (MONTH_UNIT.test(unit)) {
    if (amount <= 1) return "within-one-month";
    if (amount <= 3) return "within-three-months";
    if (amount <= 12) return "within-one-year";
    return "beyond-one-year";
  }
  if (YEAR_UNIT.test(unit)) {
    return amount <= 1 ? "within-one-year" : "beyond-one-year";
  }
  return null;
}

/**
 * Normalize a free-text question time horizon into a closed descriptive bucket. This is purely
 * a classification of the stated horizon -- it never computes or projects a future calendar
 * date, month pillar, or day pillar. Unrecognized or absent input normalizes to "unspecified"
 * rather than guessing.
 */
export function normalizeQuestionHorizon(raw: string | undefined): LiuyaoQuestionHorizon {
  if (raw === undefined) return "unspecified";
  const text = raw.trim().toLowerCase();
  if (text.length === 0) return "unspecified";

  for (const { pattern, horizon } of KEYWORD_HORIZONS) {
    if (pattern.test(text)) return horizon;
  }

  const match = text.match(NUMERIC_DURATION);
  if (match) {
    const horizon = horizonForDuration(Number(match[1]), match[2]!);
    if (horizon) return horizon;
  }

  return "unspecified";
}

function isoDate(wall: { year: number; month: number; day: number }): string {
  return `${String(wall.year).padStart(4, "0")}-${String(wall.month).padStart(2, "0")}-${String(wall.day).padStart(2, "0")}`;
}

export interface BuildLiuyaoTemporalContextInput {
  castAt?: string;
  timezone?: string;
  timeBasis?: TimeBasis;
  ganzhi: GanzhiContext | null;
  timeHorizon?: string;
}

/**
 * Assemble the canonical temporal context nested in a Liuyao reading. Every time-dependent
 * field stays null together for a timeless manual chart; nothing here calculates a
 * natal-style future month/day pillar overlay from the question horizon.
 */
export function buildLiuyaoTemporalContext(input: BuildLiuyaoTemporalContextInput): LiuyaoTemporalContextV1 {
  const timed = input.ganzhi !== null && input.castAt !== undefined && input.timezone !== undefined;
  const effectiveTraditionalDate = timed
    ? isoDate(validateCastingInstantInTimezone(input.castAt!, input.timezone!).wallTime)
    : null;

  return {
    schemaVersion: LIUYAO_TEMPORAL_CONTEXT_SCHEMA_VERSION,
    granularity: "casting-moment",
    castingInstant: timed ? input.castAt! : null,
    timeBasis: timed ? input.timeBasis ?? "civil" : null,
    timezone: timed ? input.timezone! : null,
    effectiveTraditionalDate,
    monthPillar: timed ? { ...input.ganzhi!.month } : null,
    dayPillar: timed ? { ...input.ganzhi!.day } : null,
    sixSpirits: timed ? [...spiritSequence(input.ganzhi!.day.stemId)] : null,
    voidBranchIds: timed ? [...input.ganzhi!.voidBranchIds] : null,
    strengthStateProvenance: timed ? strengthSourceRefs.map((source) => ({ ...source })) : [],
    questionHorizon: normalizeQuestionHorizon(input.timeHorizon),
  };
}

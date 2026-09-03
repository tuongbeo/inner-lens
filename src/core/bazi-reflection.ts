import { Temporal } from "@js-temporal/polyfill";

import { branchLabelForId, stemLabelForId } from "../calculators/bazi/canonical-adapter.js";
import { liChunWindow } from "../calculators/bazi/solar-term-boundaries.js";
import type { BaziPillar } from "./contracts.js";

/** These reflection helpers only ever read a pillar's stem and branch. */
type ReflectionPillar = Pick<BaziPillar, "stem" | "branch">;

type BaziProfile = {
  fourPillars: { year: ReflectionPillar; month: ReflectionPillar; day: ReflectionPillar; hour: ReflectionPillar };
  lifeCycles: {
    begins: string;
    daYun: Array<{ step: number; ganZhi: string; startAge: number; endAge: number; startYear: number; endYear: number }>;
  };
};

function asBaziProfile(value: unknown): BaziProfile {
  const candidate = value as Partial<BaziProfile> & { presentation?: unknown; display?: { presentation?: unknown } };
  const profile = (candidate.presentation ?? candidate.display?.presentation ?? candidate) as Partial<BaziProfile>;
  if (!profile?.fourPillars?.day || !profile?.fourPillars?.month || !Array.isArray(profile?.lifeCycles?.daYun)) {
    throw new Error("baziProfile must be the display compatibility object returned by generate_personal_profile for system=bazi.");
  }
  return profile as BaziProfile;
}

/**
 * The annual (year) pillar for `year`, using the exact Li Chun instant boundary
 * (`liChunWindow`, the same adapter `calculateBaziTemporalProfile`'s annual layer uses) rather
 * than a display-string calendar lookup. Probed at June 1 UTC of `year` -- always well inside
 * that year's Li-Chun-to-next-Li-Chun window, so the probe date choice cannot itself cross the
 * boundary it is trying to read.
 */
function yearGanZhi(year: number): string {
  const probe = Temporal.Instant.from(`${year}-06-01T00:00:00Z`);
  const { yearPillar } = liChunWindow(probe);
  return `${stemLabelForId(yearPillar.stemId)}${branchLabelForId(yearPillar.branchId)}`;
}

/**
 * @deprecated Superseded by `calculateBaziTemporalProfile` (see
 * `src/calculators/bazi/temporal-calculator.ts`), which emits the full canonical
 * `BaziTemporalProfileV1` -- exact instant boundaries, canonical stem/branch IDs, provenance,
 * and a natal calculation digest -- at natal/long-cycle/annual/monthly/daily granularity. This
 * function is a deprecated, backward-compatible ANNUAL-granularity projection of that same
 * exact Li-Chun boundary math, kept callable only so existing `get_bazi_life_cycle_context`
 * callers do not break; it does not construct a real `BaziTemporalProfileV1` (no natal digest,
 * no provenance, no relation facts) because this call site only ever receives the natal
 * calculator's non-canonical `display` projection, not the canonical `BaziProfile` the full
 * calculator requires. Its output is deterministic context only, not report evidence: it must
 * never be cited as an `EvidenceRefV2` in an interpretation report.
 */
export function getLifeCycleContext(value: unknown, year: number) {
  const profile = asBaziProfile(value);
  const period = profile.lifeCycles.daYun.find((entry) => entry.startYear <= year && year <= entry.endYear) ?? null;
  return {
    requestedYear: year,
    annualPillar: yearGanZhi(year),
    activeDecade: period,
    nextDecade: period ? profile.lifeCycles.daYun.find((entry) => entry.step === period.step + 1) ?? null : null,
    calculationNotes: [
      "DEPRECATED: superseded by calculateBaziTemporalProfile (BaziTemporalProfileV1, annual granularity); kept callable for backward compatibility only.",
      "Annual pillar switches at the exact Li Chun instant boundary (not a calendar-date approximation); this endpoint reports it at whole-year granularity only.",
      "The active/next decade windows use the natal calculator's integer start/end years, not exact luck-cycle boundary instants; see BaziTemporalProfileV1's long-cycle layer for those.",
      "This is deterministic context only, not report evidence -- do not cite it as an EvidenceRefV2 in an interpretation report.",
    ],
  };
}

type BranchRelation = "六合" | "三合" | "六冲" | "三刑" | "六害" | "无";

const harmonyPairs = ["子丑", "寅亥", "卯戌", "辰酉", "巳申", "午未"];
const clashPairs = ["子午", "丑未", "寅申", "卯酉", "辰戌", "巳亥"];
const harmPairs = ["子未", "丑午", "寅巳", "卯辰", "申亥", "酉戌"];
const punishmentPairs = ["子卯", "寅巳", "巳申", "寅申", "丑未", "未戌", "丑戌"];
const trines = ["申子辰", "亥卯未", "寅午戌", "巳酉丑"];

function pairKey(a: string, b: string) {
  return [a, b].sort().join("");
}

function relation(a: string, b: string): BranchRelation {
  if (a === b) return "无";
  const key = pairKey(a, b);
  if (harmonyPairs.some((pair) => pairKey(pair[0]!, pair[1]!) === key)) return "六合";
  if (trines.some((group) => group.includes(a) && group.includes(b))) return "三合";
  if (clashPairs.some((pair) => pairKey(pair[0]!, pair[1]!) === key)) return "六冲";
  if (punishmentPairs.some((pair) => pairKey(pair[0]!, pair[1]!) === key)) return "三刑";
  if (harmPairs.some((pair) => pairKey(pair[0]!, pair[1]!) === key)) return "六害";
  return "无";
}

/** Ported from Tianji's branch-relationship layer, without a compatibility score. */
export function getCompatibilityContext(a: unknown, b: unknown) {
  const first = asBaziProfile(a);
  const second = asBaziProfile(b);
  const dayBranchA = first.fourPillars.day.branch;
  const dayBranchB = second.fourPillars.day.branch;
  const monthBranchA = first.fourPillars.month.branch;
  const monthBranchB = second.fourPillars.month.branch;
  return {
    dayPillars: [`${first.fourPillars.day.stem}${first.fourPillars.day.branch}`, `${second.fourPillars.day.stem}${second.fourPillars.day.branch}`],
    monthPillars: [`${first.fourPillars.month.stem}${first.fourPillars.month.branch}`, `${second.fourPillars.month.stem}${second.fourPillars.month.branch}`],
    dayBranchRelation: relation(dayBranchA, dayBranchB),
    monthBranchRelation: relation(monthBranchA, monthBranchB),
    calculationNotes: [
      "This is a structural comparison of day and month branches, not a relationship prediction or compatibility score.",
      "Use it as a prompt for reflection; it does not determine the quality or future of a relationship.",
    ],
  };
}

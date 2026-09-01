import { Solar } from "lunar-typescript";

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

function yearGanZhi(year: number) {
  return Solar.fromYmd(year, 6, 1).getLunar().getYearInGanZhiExact();
}

/** Deterministic context only; interpretation belongs to ChatGPT. */
export function getLifeCycleContext(value: unknown, year: number) {
  const profile = asBaziProfile(value);
  const period = profile.lifeCycles.daYun.find((entry) => entry.startYear <= year && year <= entry.endYear) ?? null;
  return {
    requestedYear: year,
    annualPillar: yearGanZhi(year),
    activeDecade: period,
    nextDecade: period ? profile.lifeCycles.daYun.find((entry) => entry.step === period.step + 1) ?? null : null,
    calculationNotes: ["Annual pillar uses the Li Chun boundary convention from the migrated Tianji calculator."],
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

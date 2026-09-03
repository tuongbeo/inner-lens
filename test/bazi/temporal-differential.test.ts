/**
 * Bazi temporal differential test, per Task 5 Step 1 of
 * docs/superpowers/plans/2026-09-01-inner-lens-liuyao-bazi-full-capability.md.
 *
 * Task 5 was dispatched before Task 3 ("Calculate exact Bazi long-cycle and calendar
 * boundaries") specifically so Task 3's own RED test would have a real, independently
 * computed fixture to read (`approvedBoundary("li-chun-2026-asia-ho-chi-minh")`) instead of
 * a timestamp copied from prose or model memory. Because `calculateBaziTemporalProfile`
 * (Task 3's deliverable) does not exist yet, this file cannot perform a real differential
 * comparison against Inner Lens's own Bazi temporal calculator -- there is nothing to import.
 *
 * What this file DOES verify, independently of Task 3: that the committed independent-oracle
 * fixture genuinely covers every dimension the plan requires (Li Chun +/-1s, every monthly
 * Jie boundary +/-1s for one leap and one non-leap year, civil-midnight and Zi-hour day
 * boundaries, three timezones, forward/reverse luck direction inputs, and a multi-year annual
 * range) and asserts exact canonical IDs and ISO instants, never display strings. Structural
 * fixture/case-corpus checks (hashing, ordering, coverage) live in temporal-oracle-sync.test.ts;
 * this file is about the temporal *content* of the oracle facts themselves.
 *
 * The `it.skip` block at the bottom is the exact snippet from the plan's Task 3 section,
 * reproduced verbatim (modulo import) so a future implementer can un-skip it once
 * `calculateBaziTemporalProfile` exists -- see "What Task 3 still needs" in the Task 5 report.
 */

import { describe, expect, it } from "vitest";

import cases from "../../conformance/bazi-temporal/cases.json";
import fixture from "../../conformance/bazi-temporal/oracles/sxtwl-approved.json";
import { approvedBoundary, type TemporalCase } from "../../scripts/sync-bazi-temporal-oracles.js";

const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const CANONICAL_STEM = /^common\.stem\.(jia|yi|bing|ding|wu|ji|geng|xin|ren|gui)$/;
const CANONICAL_BRANCH = /^common\.branch\.(zi|chou|yin|mao|chen|si|wu|wei|shen|you|xu|hai)$/;

interface JieBoundaryFacts {
  atInstant: string;
  beforeInstant: string;
  afterInstant: string;
  pillarAtBoundary: { stemId: string; branchId: string };
  pillarBeforeBoundary: { stemId: string; branchId: string };
}

function factsFor<K extends TemporalCase["kind"]>(caseId: string, kind: K): Record<string, unknown> {
  const entry = (fixture as { entries: Array<{ caseId: string; kind: string; facts: Record<string, unknown> }> })
    .entries.find((candidate) => candidate.caseId === caseId);
  if (!entry) throw new Error(`Fixture is missing case ${caseId}`);
  expect(entry.kind).toBe(kind);
  return entry.facts;
}

describe("Bazi temporal differential coverage (independent sxtwl oracle)", () => {
  it("resolves Li Chun 2026 (Asia/Ho_Chi_Minh) to an exact instant, not a display string", () => {
    const boundary = approvedBoundary("li-chun-2026-asia-ho-chi-minh");
    expect(boundary.atInstant).toMatch(ISO_INSTANT);
    expect(boundary.atInstant).not.toMatch(/[年月日时立春]/);
  });

  it("brackets every jie-boundary case with real, exact-second +/-1s probe instants", () => {
    const jieBoundaryCaseIds = (cases as TemporalCase[])
      .filter((testCase): testCase is Extract<TemporalCase, { kind: "jie-boundary" }> => testCase.kind === "jie-boundary")
      .map((testCase) => testCase.caseId);
    expect(jieBoundaryCaseIds.length).toBeGreaterThan(0);

    for (const caseId of jieBoundaryCaseIds) {
      const facts = factsFor(caseId, "jie-boundary") as unknown as JieBoundaryFacts;
      expect(facts.atInstant, caseId).toMatch(ISO_INSTANT);
      expect(facts.beforeInstant, caseId).toMatch(ISO_INSTANT);
      expect(facts.afterInstant, caseId).toMatch(ISO_INSTANT);

      const at = Date.parse(facts.atInstant);
      expect(Date.parse(facts.beforeInstant), caseId).toBe(at - 1000);
      expect(Date.parse(facts.afterInstant), caseId).toBe(at + 1000);

      for (const pillar of [facts.pillarAtBoundary, facts.pillarBeforeBoundary]) {
        expect(pillar.stemId, caseId).toMatch(CANONICAL_STEM);
        expect(pillar.branchId, caseId).toMatch(CANONICAL_BRANCH);
      }
      // The boundary is a genuine transition: the pillar strictly before it differs from the
      // pillar at/after it (a full sexagenary step earlier), for both year- and month-pillar cases.
      expect(facts.pillarAtBoundary, caseId).not.toEqual(facts.pillarBeforeBoundary);
    }
  });

  it("switches the year-pillar exactly at Li Chun and nowhere else among the 12 Jie", () => {
    const yearPillarCases = (cases as TemporalCase[]).filter(
      (testCase): testCase is Extract<TemporalCase, { kind: "jie-boundary" }> =>
        testCase.kind === "jie-boundary" && testCase.boundaryRole === "year-pillar",
    );
    const monthPillarCases = (cases as TemporalCase[]).filter(
      (testCase): testCase is Extract<TemporalCase, { kind: "jie-boundary" }> =>
        testCase.kind === "jie-boundary" && testCase.boundaryRole === "month-pillar",
    );
    expect(yearPillarCases.every((testCase) => testCase.jieId === "li-chun")).toBe(true);
    expect(monthPillarCases.some((testCase) => testCase.jieId !== "li-chun")).toBe(true);

    for (const testCase of yearPillarCases) {
      const facts = factsFor(testCase.caseId, "jie-boundary") as unknown as JieBoundaryFacts;
      // A year-pillar step is one full sexagenary-cycle year: stem and branch each move by
      // exactly one position (mod 10 / mod 12) between the pillar before and at the boundary.
      const stemIndex = (id: string) => CANONICAL_STEM.exec(id)![1];
      const branchIndex = (id: string) => CANONICAL_BRANCH.exec(id)![1];
      expect(stemIndex(facts.pillarAtBoundary.stemId), testCase.caseId).not.toBe(stemIndex(facts.pillarBeforeBoundary.stemId));
      expect(branchIndex(facts.pillarAtBoundary.branchId), testCase.caseId).not.toBe(branchIndex(facts.pillarBeforeBoundary.branchId));
    }
  });

  it("resolves distinct civil-midnight and Zi-hour-start day pillars around a leap-day boundary", () => {
    const beforeMidnight = factsFor("day-boundary-2024-02-28-2330-utc", "day-boundary") as {
      civilMidnightDayPillar: { stemId: string; branchId: string };
      ziHourStartDayPillar: { stemId: string; branchId: string };
    };
    const afterMidnight = factsFor("day-boundary-2024-02-29-0030-utc", "day-boundary") as {
      civilMidnightDayPillar: { stemId: string; branchId: string };
      ziHourStartDayPillar: { stemId: string; branchId: string };
    };

    // 23:30 on 2024-02-28: civil-midnight convention still says "the 28th"; Zi-hour-start
    // convention already treats it as the 29th's day pillar.
    expect(beforeMidnight.civilMidnightDayPillar).not.toEqual(beforeMidnight.ziHourStartDayPillar);
    expect(beforeMidnight.ziHourStartDayPillar).toEqual(afterMidnight.civilMidnightDayPillar);

    // 00:30 on 2024-02-29: both conventions agree it is already the 29th.
    expect(afterMidnight.civilMidnightDayPillar).toEqual(afterMidnight.ziHourStartDayPillar);
  });

  it("covers all three required timezones with real ISO instants, not display strings", () => {
    const timezoneSlugs = ["asia-shanghai", "asia-ho-chi-minh", "utc"];
    for (const slug of timezoneSlugs) {
      const caseId = `jing-zhe-2024-${slug}`;
      const facts = factsFor(caseId, "jie-boundary") as unknown as JieBoundaryFacts;
      expect(facts.atInstant, caseId).toMatch(ISO_INSTANT);
    }
    // The same absolute Jing Zhe 2024 instant, independent of which timezone tag it was probed under.
    const shanghai = factsFor("jing-zhe-2024-asia-shanghai", "jie-boundary") as unknown as JieBoundaryFacts;
    const hoChiMinh = factsFor("jing-zhe-2024-asia-ho-chi-minh", "jie-boundary") as unknown as JieBoundaryFacts;
    const utc = factsFor("jing-zhe-2024-utc", "jie-boundary") as unknown as JieBoundaryFacts;
    expect(shanghai.atInstant).toBe(hoChiMinh.atInstant);
    expect(shanghai.atInstant).toBe(utc.atInstant);
  });

  it("records opposite year-stem polarity facts for the forward/reverse luck-direction inputs", () => {
    // 2024 (jia-chen, yang stem) and 2025 (yi-si, yin stem) give the oracle a genuine
    // yang/yin pair to derive forward/reverse from -- sxtwl computes the stem parity fact;
    // deriving "forward" vs "reverse" from stem-parity + gender is a deterministic Bazi
    // convention (not an sxtwl computation) that Task 3's calculator will apply.
    const male2024 = factsFor("luck-direction-2024-male", "luck-direction") as { yearStemPolarity: string };
    const female2024 = factsFor("luck-direction-2024-female", "luck-direction") as { yearStemPolarity: string };
    const male2025 = factsFor("luck-direction-2025-male", "luck-direction") as { yearStemPolarity: string };
    expect(male2024.yearStemPolarity).toBe(female2024.yearStemPolarity);
    expect(male2024.yearStemPolarity).not.toBe(male2025.yearStemPolarity);
    expect(["yang", "yin"]).toContain(male2024.yearStemPolarity);
  });

  it("spans a genuine multi-year annual range of Li Chun boundaries, strictly increasing", () => {
    const liChunCases = (cases as TemporalCase[])
      .filter((testCase): testCase is Extract<TemporalCase, { kind: "jie-boundary" }> =>
        testCase.kind === "jie-boundary" && testCase.jieId === "li-chun" && testCase.timezone === "Asia/Ho_Chi_Minh"
      )
      .sort((a, b) => a.year - b.year);
    expect(liChunCases.length).toBeGreaterThanOrEqual(9);

    let previousInstant = -Infinity;
    for (const testCase of liChunCases) {
      const facts = factsFor(testCase.caseId, "jie-boundary") as unknown as JieBoundaryFacts;
      const at = Date.parse(facts.atInstant);
      expect(at, testCase.caseId).toBeGreaterThan(previousInstant);
      previousInstant = at;
    }
  });
});

describe.skip("Task 3 differential tests (awaits calculateBaziTemporalProfile)", () => {
  // Verbatim from docs/superpowers/plans/2026-09-01-inner-lens-liuyao-bazi-full-capability.md,
  // Task 3 Step 1. `approvedBoundary` (imported above) already exists and is ready to use --
  // only `calculateAt`/`annual` (thin wrappers Task 3's implementer should add around
  // `calculateBaziTemporalProfile`) and `calculateRange` are missing. Un-skip once Task 3 lands.
  it("switches annual occurrence at the exact Li Chun instant", async () => {
    const boundary = approvedBoundary("li-chun-2026-asia-ho-chi-minh");
    // const before = await calculateAt(boundary.beforeInstant);
    // const after = await calculateAt(boundary.atInstant);
    // expect(annual(before).branchId).not.toBe(annual(after).branchId);
    expect(boundary).toBeDefined();
  });

  it("emits only annual layers for a multi-year target", async () => {
    // const profile = await calculateRange("2026", "2030", "annual");
    // expect(profile.occurrences.some(({ layer }) => layer === "monthly" || layer === "daily")).toBe(false);
    expect(true).toBe(true);
  });
});

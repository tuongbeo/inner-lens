import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";

import {
  assertNoNarrativeStrings,
  checkApprovedCases,
  checkAnnualCaseForTest,
  checkOracleManifest,
  EXPECTED_COMMAND,
  EXPECTED_SCHOOL_PROFILE_ID,
  KNOWN_DISCREPANCIES,
  runZiweiTemporalDifferentialCheck,
  type DifferentialCaseResult,
} from "../../scripts/check-ziwei-temporal-oracle.js";

const oracleManifest = JSON.parse(
  readFileSync(new URL("../../conformance/ziwei-temporal/oracle-manifest.json", import.meta.url), "utf8"),
);
const approvedCases = JSON.parse(
  readFileSync(new URL("../../conformance/ziwei-temporal/approved-cases.json", import.meta.url), "utf8"),
);

type OracleEntry = { caseId: string; kind: string; facts: Record<string, unknown> };
const entries = approvedCases.entries as OracleEntry[];
const byId = new Map(entries.map((entry) => [entry.caseId, entry]));

describe("Ziwei temporal oracle manifest", () => {
  it("pins an independent oracle and reproducible extraction command", () => {
    expect(oracleManifest.primaryCalculator).not.toMatch(/iztro|inner-lens/i);
    expect(oracleManifest.revision).toMatch(/^[0-9a-f]{40}$/);
    expect(oracleManifest.command).toBe("python3 scripts/oracles/extract-ziwei-temporal.py");
    expect(oracleManifest.schoolProfileId).toBe("ziwei.school.zhongzhou.v1");
  });

  it("matches the constants the checker script exports", () => {
    expect(oracleManifest.command).toBe(EXPECTED_COMMAND);
    expect(oracleManifest.schoolProfileId).toBe(EXPECTED_SCHOOL_PROFILE_ID);
  });

  it("records the rejected iztro-derived and iztro-validated-against candidates", () => {
    const rejected = oracleManifest.algorithmProvenance.rejectedCandidates as Array<{ name: string; reason: string }>;
    const names = rejected.map((candidate) => candidate.name);
    expect(names).toContain("iztro-py");
    expect(names).toContain("py-iztro");
    expect(names).toContain("Wolke/ziwei-doushu (scripts/ziwei_calc.py)");
    for (const candidate of rejected) {
      expect(candidate.reason.length).toBeGreaterThan(20);
    }
  });

  it("pins the reused calendar-substrate dependency independently of the Ziwei algorithm", () => {
    expect(oracleManifest.calendarSubstrate.repository).toBe("https://github.com/yuangu/sxtwl_cpp");
    expect(oracleManifest.calendarSubstrate.revision).toMatch(/^[0-9a-f]{40}$/);
    expect(oracleManifest.calendarSubstrate.package.name).toBe("sxtwl");
  });

  it("pins RedSC1/ziwei_core as a real, reproducible second cross-check (not a one-off)", () => {
    const crossCheck = oracleManifest.secondaryCrossCheck;
    expect(crossCheck.repository).toBe("https://github.com/RedSC1/ziwei_core");
    expect(crossCheck.revision).toMatch(/^[0-9a-f]{40}$/);
    expect(crossCheck.license).toBe("MIT");
    expect(crossCheck.invocation.command.length).toBeGreaterThan(20);
    expect(crossCheck.resultSummary).toMatch(/0 mismatches/);
  });

  it("no longer lists RedSC1/ziwei_core among rejected candidates now that it is adopted as a cross-check", () => {
    const rejected = oracleManifest.algorithmProvenance.rejectedCandidates as Array<{ name: string }>;
    expect(rejected.some((candidate) => candidate.name.includes("ziwei_core"))).toBe(false);
  });

  it("passes the manifest checker used by npm run check:ziwei-temporal-oracle", () => {
    expect(() => checkOracleManifest(oracleManifest)).not.toThrow();
  });
});

describe("Ziwei temporal oracle fixture integrity", () => {
  it("passes the fixture checker used by npm run check:ziwei-temporal-oracle", () => {
    expect(() => checkApprovedCases(approvedCases)).not.toThrow();
  });

  it("has no duplicate case IDs", () => {
    expect(byId.size).toBe(entries.length);
  });

  it("commits no narrative interpretation content (every string is an ISO instant or a short lowercase identifier)", () => {
    expect(() => assertNoNarrativeStrings(entries, "entries")).not.toThrow();
  });

  it("would catch space-free narrative prose, not just spaced text (CJK included)", () => {
    expect(() => assertNoNarrativeStrings({ note: "此人个性开朗热情" }, "probe")).toThrow(/narrative content/);
    expect(() => assertNoNarrativeStrings({ note: "a fairly long free-text sentence describing outcomes" }, "probe")).toThrow(/narrative content/);
  });
});

describe("Ziwei temporal oracle case coverage (Task 5 Step 4)", () => {
  it("covers both long-cycle age-direction branches", () => {
    const forward = byId.get("acceptance-1991-02-01-male-long-cycle")!;
    const backward = byId.get("acceptance-1991-02-01-female-long-cycle")!;
    expect(forward.facts.longCycleDirection).toBe("forward");
    expect(backward.facts.longCycleDirection).toBe("backward");
    // Same birth data/bureau, only gender differs -- direction must actually flip which palace
    // gets which decade, not just relabel the same windows.
    const forwardWindows = forward.facts.windows as Array<{ cycleIndex: number; palaceId: string }>;
    const backwardWindows = backward.facts.windows as Array<{ cycleIndex: number; palaceId: string }>;
    expect(forwardWindows[0]!.palaceId).toBe(backwardWindows[0]!.palaceId); // cycle 0 = Life palace either way
    expect(forwardWindows[1]!.palaceId).not.toBe(backwardWindows[1]!.palaceId); // cycle 1 diverges by direction
  });

  it("covers a long-cycle boundary instant", () => {
    const boundary = byId.get("acceptance-1991-cycle-boundary-age-15")!;
    const facts = boundary.facts as { beforeBoundary: { cycleIndex: number }; atBoundary: { cycleIndex: number }; afterBoundary: { cycleIndex: number } };
    expect(facts.beforeBoundary.cycleIndex).toBe(0);
    expect(facts.atBoundary.cycleIndex).toBe(1);
    expect(facts.afterBoundary.cycleIndex).toBe(1);
  });

  it("covers a civil-age birthday boundary and a nominal-age (虚岁) Lunar New Year boundary", () => {
    const civil = byId.get("acceptance-1991-civil-age-birthday-boundary")!;
    const civilFacts = civil.facts as { before: { civilAge: number }; at: { civilAge: number; instant: string } };
    expect(civilFacts.before.civilAge).toBe(34);
    expect(civilFacts.at.civilAge).toBe(35);
    // "at" is local midnight of the birthday-anniversary date, not the exact birth clock time --
    // civilAge compares (month, day) only, so the transition genuinely occurs at local midnight.
    expect(civilFacts.at.instant).toBe("2026-02-01T00:00:00");

    const nominal = byId.get("acceptance-1991-nominal-age-lunar-new-year-boundary")!;
    const nominalFacts = nominal.facts as { before: { nominalAge: number }; at: { nominalAge: number } };
    expect(nominalFacts.before.nominalAge).toBe(36);
    expect(nominalFacts.at.nominalAge).toBe(37);
  });

  it("covers a leap lunar month birth", () => {
    const leap = byId.get("leap-month-1990-05-10-boundary")!;
    const lunarDate = leap.facts.lunarDate as { isLeapMonth: boolean; month: number; effectiveMonth: number };
    expect(lunarDate.isLeapMonth).toBe(true);
    expect(lunarDate.month).toBe(5);
    expect(lunarDate.effectiveMonth).toBe(6);
  });

  it("covers Gregorian year, Gregorian month, and civil-midnight day boundaries in Asia/Ho_Chi_Minh", () => {
    for (const caseId of [
      "gregorian-year-boundary-asia-ho-chi-minh",
      "gregorian-month-boundary-asia-ho-chi-minh",
      "civil-midnight-day-boundary-within-zi-hour",
    ]) {
      const entry = byId.get(caseId)!;
      const facts = entry.facts as { before: { lunarDate: unknown }; after: { lunarDate: unknown } };
      expect(facts.before.lunarDate).toBeDefined();
      expect(facts.after.lunarDate).toBeDefined();
    }
    // The civil-midnight case is the sharpest one: two instants inside the *same* traditional Zi
    // hour must still land on different lunar days, because this oracle uses civil midnight
    // (not the traditional early/late-Zi split) as the day boundary -- see README.md.
    const zi = byId.get("civil-midnight-day-boundary-within-zi-hour")!;
    const facts = zi.facts as { before: { hourBranchId: string; lunarDate: { day: number } }; after: { hourBranchId: string; lunarDate: { day: number } } };
    expect(facts.before.hourBranchId).toBe("common.branch.zi");
    expect(facts.after.hourBranchId).toBe("common.branch.zi");
    expect(facts.after.lunarDate.day).toBe(facts.before.lunarDate.day + 1);
  });

  it("covers the 1991 acceptance chart's transformation placement, including a Lunar New Year stem boundary", () => {
    const natal = byId.get("acceptance-1991-02-01-male")!;
    const birthYearTransformations = natal.facts.birthYearTransformations as Array<{ starId: string; transformationId: string; palaceId: string }>;
    expect(birthYearTransformations).toEqual([
      { starId: "ziwei.star.tai-yang", transformationId: "ziwei.transformation.lu", palaceId: "ziwei.palace.wealth" },
      { starId: "ziwei.star.wu-qu", transformationId: "ziwei.transformation.quan", palaceId: "ziwei.palace.health" },
      { starId: "ziwei.star.tai-yin", transformationId: "ziwei.transformation.ke", palaceId: "ziwei.palace.life" },
      { starId: "ziwei.star.tian-tong", transformationId: "ziwei.transformation.ji", palaceId: "ziwei.palace.travel" },
    ]);

    const before = byId.get("acceptance-1991-annual-2026-lunar-new-year-boundary-before")!;
    const after = byId.get("acceptance-1991-annual-2026-lunar-new-year-boundary-after")!;
    expect((before.facts as { targetLunarYear: number }).targetLunarYear).toBe(2025);
    expect((after.facts as { targetLunarYear: number }).targetLunarYear).toBe(2026);
    expect((before.facts as { annualLifePalaceId: string }).annualLifePalaceId)
      .not.toBe((after.facts as { annualLifePalaceId: string }).annualLifePalaceId);
  });

  it("reproduces the committed 1991 acceptance fixture's natal facts exactly (independent convergent validation)", () => {
    const fixture = JSON.parse(
      readFileSync(new URL("../fixtures/ziwei/1991-02-01-1945-male-civil.json", import.meta.url), "utf8"),
    );
    const natal = byId.get("acceptance-1991-02-01-male")!.facts as {
      mingGongBranchId: string;
      shenGongPalaceId: string;
      fiveElementBureau: { number: number };
      yearGanzhi: { stemId: string; branchId: string };
    };
    expect(natal.mingGongBranchId).toBe("common.branch.mao"); // 卯, matches fixture.identity.soulPalaceBranch
    expect(fixture.identity.soulPalaceBranch).toBe("卯");
    expect(natal.shenGongPalaceId).toBe("ziwei.palace.wealth"); // matches fixture.identity.bodyPalaceName "财帛"
    expect(fixture.identity.bodyPalaceName).toBe("财帛");
    expect(natal.fiveElementBureau.number).toBe(5); // 土五局
    expect(fixture.identity.fiveElementsClass).toBe("土五局");
    expect(natal.yearGanzhi).toEqual({ stemId: "common.stem.geng", branchId: "common.branch.wu" }); // 庚午
    expect(fixture.dates.chinese.startsWith("庚午")).toBe(true);
  });

  it("regression: places Ziwei correctly when lunar_day < bureau (Critical 1 fix)", () => {
    // An earlier version of ziwei_branch() special-cased this region and returned the wrong
    // palace for every one of these pairs. Expected values are the classical mnemonic's own
    // day-1 answer key ("六五四三二,酉午亥辰丑": bureau 6->酉, 5->午, 4->亥, 3->辰, 2->丑) plus
    // two more day<bureau pairs, all independently confirmed against RedSC1/ziwei_core's
    // ZiweiAndTianfuPlacer.placeZiweiAndTianfu (see README.md).
    const regression = byId.get("ziwei-placement-day-less-than-bureau-regression")!;
    const results = (regression.facts as { results: Array<{ bureau: number; day: number; ziweiBranchId: string }> }).results;
    const byPair = new Map(results.map((r) => [`${r.bureau}:${r.day}`, r.ziweiBranchId]));
    expect(byPair.get("2:1")).toBe("common.branch.chou");
    expect(byPair.get("3:1")).toBe("common.branch.chen");
    expect(byPair.get("4:1")).toBe("common.branch.hai");
    expect(byPair.get("5:1")).toBe("common.branch.wu");
    expect(byPair.get("6:1")).toBe("common.branch.you");
    expect(byPair.get("5:2")).toBe("common.branch.hai");
    expect(byPair.get("6:3")).toBe("common.branch.hai");
  });
});

describe("annual coverage matrix", () => {
  type AnnualFacts = {
    birthLocalDateTime: string;
    gender: string;
    annualWindowStartLocal: string;
    annualWindowEndLocal: string;
    targetLunarYear: number;
    targetLunarYearLeapMonth: number;
    targetYearGanzhi: { stemId: string; branchId: string };
    annualTransformations: Array<{ starId: string; transformationId: string }>;
  };
  const annual = entries.filter((entry) => entry.kind === "annual");
  const facts = (entry: OracleEntry) => entry.facts as unknown as AnnualFacts;

  it("has exactly 46 annual entries with unique ids", () => {
    expect(annual).toHaveLength(46);
    expect(new Set(annual.map((entry) => entry.caseId)).size).toBe(46);
  });

  it("covers all 10 stems and all 12 branches", () => {
    const stems = new Set(annual.map((entry) => facts(entry).targetYearGanzhi.stemId));
    const branches = new Set(annual.map((entry) => facts(entry).targetYearGanzhi.branchId));
    expect(stems).toEqual(
      new Set(["jia", "yi", "bing", "ding", "wu", "ji", "geng", "xin", "ren", "gui"].map((s) => `common.stem.${s}`)),
    );
    expect(branches).toEqual(
      new Set(
        ["zi", "chou", "yin", "mao", "chen", "si", "wu", "wei", "shen", "you", "xu", "hai"].map((b) => `common.branch.${b}`),
      ),
    );
  });

  it("uses at least 3 distinct natal charts and both genders", () => {
    expect(new Set(annual.map((entry) => facts(entry).birthLocalDateTime)).size).toBeGreaterThanOrEqual(3);
    expect(new Set(annual.map((entry) => facts(entry).gender))).toEqual(new Set(["male", "female"]));
  });

  it("has a well-formed annual window for every case", () => {
    for (const entry of annual) {
      const { annualWindowStartLocal: start, annualWindowEndLocal: end } = facts(entry);
      expect(start.endsWith("T00:00:00")).toBe(true);
      expect(end.endsWith("T00:00:00")).toBe(true);
      expect(end > start).toBe(true);
    }
  });

  it("marks leap-month years exactly for lunar years 2023, 2025, 2028, 2031, 2033", () => {
    const leapYears = new Set([2023, 2025, 2028, 2031, 2033]);
    for (const entry of annual) {
      const { targetLunarYear, targetLunarYearLeapMonth } = facts(entry);
      if (leapYears.has(targetLunarYear)) {
        expect(targetLunarYearLeapMonth, entry.caseId).toBeGreaterThan(0);
      } else {
        expect(targetLunarYearLeapMonth, entry.caseId).toBe(0);
      }
    }
  });

  it("chains Lunar New Year boundary before/after pairs", () => {
    for (const year of [2024, 2025, 2033]) {
      const before = byId.get(`annual-boundary-${year}-before`);
      const after = byId.get(`annual-boundary-${year}-after`);
      expect(before, `before ${year}`).toBeDefined();
      expect(after, `after ${year}`).toBeDefined();
      expect(facts(after!).targetLunarYear).toBe(facts(before!).targetLunarYear + 1);
      expect(facts(after!).annualWindowStartLocal).toBe(facts(before!).annualWindowEndLocal);
    }
  });

  it("uses the oracle's independent Geng transformation table", () => {
    const geng = annual.filter((entry) => facts(entry).targetYearGanzhi.stemId === "common.stem.geng");
    expect(geng.length).toBeGreaterThan(0);
    for (const entry of geng) {
      const pairs = facts(entry).annualTransformations.map((t) => [t.starId, t.transformationId]);
      expect(pairs).toEqual([
        ["ziwei.star.tai-yang", "ziwei.transformation.lu"],
        ["ziwei.star.wu-qu", "ziwei.transformation.quan"],
        ["ziwei.star.tai-yin", "ziwei.transformation.ke"],
        ["ziwei.star.tian-tong", "ziwei.transformation.ji"],
      ]);
    }
  });
});

/**
 * Task 5 Step 5: the actual differential comparison between this oracle and the production
 * `calculateZiweiTemporalProfile`/`ZiweiCalculator` engine (Tasks 3/4), deferred until now per
 * this plan's explicit reordering (see README.md's former "What Step 5 (deferred) will still
 * need" section). Every oracle case is reproduced through the production calculator; per the
 * brief, "A mismatch is a release blocker, not a tolerated variance" -- so every case must be
 * either an EXACT match or one of the two pre-registered, already-investigated
 * `KNOWN_DISCREPANCIES` (a real, grounded convention gap between this oracle's assumption and
 * iztro's actual, already-in-production behavior -- never an unexplained failure).
 */
describe("Ziwei temporal oracle differential (Task 5 Step 5): production calculator vs. approved fixtures", () => {
  let results: DifferentialCaseResult[];

  // 46 annual cases each run the production temporal tool (~0.25 s apiece locally), ~25 s in total
  // standalone; CI is ~2x slower and full-suite load slower still, so keep generous headroom.
  beforeAll(async () => {
    results = await runZiweiTemporalDifferentialCheck();
  }, 300_000);

  it("compares every committed oracle case against the production calculator", () => {
    expect(results).toHaveLength(entries.length);
    expect(results.map((result) => result.caseId).sort()).toEqual(entries.map((entry) => entry.caseId).sort());
  });

  it("has NO unexplained mismatch -- every disagreement is a pre-registered, documented known discrepancy", () => {
    const mismatches = results.filter((result) => result.status === "mismatch");
    expect(mismatches.map((result) => ({ caseId: result.caseId, failures: result.failures }))).toEqual([]);
  });

  it("matches every annual case exactly (window, leap month, per-case natal) with no known discrepancy", () => {
    const annualResults = results.filter((result) => result.kind === "annual");
    expect(annualResults).toHaveLength(46);
    expect(annualResults.filter((result) => result.status !== "match").map((result) => result.caseId)).toEqual([]);
  });

  describe("annual mutation tests", () => {
    const mutated = (caseId: string, patch: Record<string, unknown>): OracleEntry => {
      const clone = JSON.parse(JSON.stringify(byId.get(caseId))) as OracleEntry;
      Object.assign(clone.facts, patch);
      return clone;
    };

    it("flags a changed annualWindowEndLocal", async () => {
      const result = await checkAnnualCaseForTest(mutated("annual-a1991m-2027", { annualWindowEndLocal: "2028-02-07T00:00:00" }));
      expect(result.status).toBe("mismatch");
      expect(result.failures.map((failure) => failure.field)).toContain("annualWindowEnd");
    });

    it("flags a leap-month year recorded as having no leap month", async () => {
      const result = await checkAnnualCaseForTest(mutated("annual-a1991m-2025", { targetLunarYearLeapMonth: 0 }));
      expect(result.status).toBe("mismatch");
      expect(result.failures.map((failure) => failure.field)).toContain("targetLunarYearLeapMonth");
    });

    it("flags a changed annual transformation star against production ownership relation facts", async () => {
      const entry = JSON.parse(JSON.stringify(byId.get("annual-a1991m-2027"))) as OracleEntry;
      const list = entry.facts.annualTransformations as Array<{ starId: string }>;
      list[0]!.starId = "ziwei.star.tian-ji";
      const result = await checkAnnualCaseForTest(entry);
      expect(result.status).toBe("mismatch");
      expect(result.failures.map((failure) => failure.field)).toContain("annualOwnershipRelationFacts");
    });

    it("flags a changed annual transformation palace against production ownership relation facts", async () => {
      const entry = JSON.parse(JSON.stringify(byId.get("annual-a1991m-2027"))) as OracleEntry;
      const list = entry.facts.annualTransformations as Array<{ palaceId: string }>;
      list[1]!.palaceId = "ziwei.palace.life";
      const result = await checkAnnualCaseForTest(entry);
      expect(result.status).toBe("mismatch");
      expect(result.failures.map((failure) => failure.field)).toContain("annualOwnershipRelationFacts");
    });

    it("still compares the annual life palace", async () => {
      const result = await checkAnnualCaseForTest(mutated("annual-b1984f-2027", { annualLifePalaceId: "ziwei.palace.wealth" }));
      expect(result.status).toBe("mismatch");
      expect(result.failures.map((failure) => failure.field)).toContain("annualLifePalaceId");
      expect(result.failures.map((failure) => failure.field)).toContain("annualSelfPalaceId");
    });
  });

  it("exact-matches every case except the two already-documented convention discrepancies", () => {
    const nonMatching = results.filter((result) => result.status !== "match").map((result) => result.caseId).sort();
    expect(nonMatching).toEqual(["acceptance-1991-cycle-boundary-age-15", "leap-month-1990-05-10-boundary"].sort());
  });

  it("the long-cycle-boundary-instant discrepancy (documented assumption #3, Task 3) reproduces exactly the fields Task 3 already investigated", () => {
    const result = results.find((candidate) => candidate.caseId === "acceptance-1991-cycle-boundary-age-15")!;
    expect(result.status).toBe("known-discrepancy");
    expect(result.discrepancies.map((note) => note.field).sort()).toEqual(
      ["beforeBoundary.cycleIndex", "atBoundary.instant"].sort(),
    );
    // civilAge is NOT in dispute (school-independent fact) -- must have been checked and matched.
    expect(result.checkedFields).toEqual(expect.arrayContaining(["beforeBoundary.civilAge", "atBoundary.civilAge", "afterBoundary.civilAge"]));
  });

  it(
    "the leap-month discrepancy (documented assumption #2) is a NEW Task 5 finding: iztro's real "
      + "fixLunarMonthIndex splits a leap-month birth at day 15, not \"always next month\" as the oracle assumed",
    () => {
      const result = results.find((candidate) => candidate.caseId === "leap-month-1990-05-10-boundary")!;
      expect(result.status).toBe("known-discrepancy");
      expect(result.discrepancies.map((note) => note.field).sort()).toEqual(
        ["mingGongBranchId", "mingGongStemId", "fiveElementBureau.number", "palaceStars", "birthYearTransformations"].sort(),
      );
      // The raw calendar substrate is NOT affected by this convention -- must match exactly.
      expect(result.checkedFields).toEqual(expect.arrayContaining(["lunarDate", "hourBranchId", "yearGanzhi"]));
      const mismatchedFieldNames = new Set(result.discrepancies.map((note) => note.field));
      expect(mismatchedFieldNames.has("lunarDate")).toBe(false);
      expect(mismatchedFieldNames.has("hourBranchId")).toBe(false);
      expect(mismatchedFieldNames.has("yearGanzhi")).toBe(false);
    },
  );

  it("KNOWN_DISCREPANCIES only names the two investigated cases (no silent third exemption slipped in)", () => {
    expect(KNOWN_DISCREPANCIES.map((entry) => entry.caseId).sort()).toEqual(
      ["acceptance-1991-cycle-boundary-age-15", "leap-month-1990-05-10-boundary"].sort(),
    );
  });

  it.each(entries.filter((entry) => !["acceptance-1991-cycle-boundary-age-15", "leap-month-1990-05-10-boundary"].includes(entry.caseId)))(
    "$caseId ($kind) matches the production calculator exactly",
    (entry) => {
      const result = results.find((candidate) => candidate.caseId === entry.caseId)!;
      expect(result.status).toBe("match");
      expect(result.checkedFields.length).toBeGreaterThan(0);
    },
  );
});

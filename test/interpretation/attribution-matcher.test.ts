import { beforeAll, describe, expect, it } from "vitest";

import { matchAttributions } from "../../src/interpretation/runtime/attribution-matcher.js";
import { buildEvidenceIndex } from "../../src/interpretation/runtime/evidence-index.js";
import type { EvidenceIndexEntry } from "../../src/interpretation/runtime/contracts.js";
import type { CanonicalId } from "../../src/standards/canonical-id.js";
import type { AttributionRecord, AttributionSubject } from "../../src/standards/types.js";
import { buildCareerFixtures } from "../support/career-fixture.js";

const id = (value: string) => value as CanonicalId;

function record(attributionId: string, subject: AttributionSubject, methodCardId = "bazi.method.ziping-structure.v1"): AttributionRecord {
  return {
    id: id(attributionId),
    topic: "career",
    schoolProfileId: id(methodCardId.startsWith("ziwei") ? "ziwei.school.zhongzhou.v1" : "bazi.school.ziping-structure.v1"),
    methodCardId: id(methodCardId),
    claimRuleId: id("bazi.claim-rule.test.v1"),
    subject,
    attributionText: "Test attribution.",
    sources: [
      { sourceId: "source-a", locator: "a", quote: "qa" },
      { sourceId: "source-b", locator: "b", quote: "qb" },
    ],
    concordance: "agree",
    counterChecks: [],
    reviews: [],
  };
}

// Fixture facts (male, 1991-09-01 21:15, Ha Noi), read from the canonical chart:
// year  xin : tenGodIds [direct-officer, direct-wealth, hurting-officer, rob-wealth]  hidden [ji, ding, yi]
// month bing: tenGodIds [eating-god, seven-killings, indirect-resource, indirect-wealth] hidden [geng, ren, wu]
// day   jia : tenGodIds [indirect-wealth, direct-officer, hurting-officer] hidden [wu, xin, ding]
// hour  yi  : tenGodIds [rob-wealth, indirect-resource, friend] hidden [ren, jia]
describe("matchAttributions (natal)", () => {
  let baziCanonical: unknown;
  let baziIndex: EvidenceIndexEntry[];
  let ziweiCanonical: unknown;
  let ziweiIndex: EvidenceIndexEntry[];

  beforeAll(async () => {
    const { bazi, ziwei } = await buildCareerFixtures();
    baziCanonical = bazi;
    ziweiCanonical = ziwei;
    baziIndex = buildEvidenceIndex("bazi", bazi);
    ziweiIndex = buildEvidenceIndex("ziwei", ziwei);
  });

  const bazi = (records: AttributionRecord[]) => matchAttributions({ system: "bazi", canonical: baziCanonical, evidenceIndex: baziIndex, records });
  const ziwei = (records: AttributionRecord[], system: "bazi" | "ziwei" = "ziwei") =>
    matchAttributions({ system, canonical: ziweiCanonical, evidenceIndex: ziweiIndex, records });
  const evidenceFor = (factPath: string, canonicalId: string) =>
    baziIndex.find((entry) => entry.factPath === factPath && entry.canonicalIds[0] === canonicalId)!.evidenceId;

  it("matches a pillar-restricted stem Ten God exactly once, pointing at tenGodIds[0]", () => {
    const matches = bazi([record("bazi.attribution.a.v1", { kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.direct-officer"), pillar: "year", visibility: "stem" })]);
    expect(matches).toHaveLength(1);
    expect(matches[0]!.evidenceIds).toEqual(["bazi:pillars[0].tenGodIds[0]:bazi.ten-god.direct-officer"]);
    expect(matches[0]).toMatchObject({ temporalLayer: "natal", sourceIds: ["source-a", "source-b"], concordance: "agree" });
    expect(matches[0]!.sources).toEqual([{ sourceId: "source-a", citeAs: [] }, { sourceId: "source-b", citeAs: [] }]);
    // Month stem is eating-god, so a month Direct Officer stem subject does not match.
    expect(bazi([record("bazi.attribution.a.v1", { kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.direct-officer"), pillar: "month", visibility: "stem" })])).toEqual([]);
    const eating = bazi([record("bazi.attribution.a.v1", { kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.eating-god"), pillar: "month", visibility: "stem" })]);
    expect(eating[0]!.evidenceIds).toEqual(["bazi:pillars[1].tenGodIds[0]:bazi.ten-god.eating-god"]);
  });

  it("emits one match per occurrence with distinct evidence when no pillar is given (no double counting)", () => {
    const matches = bazi([record("bazi.attribution.b.v1", { kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.indirect-wealth"), visibility: "hidden" })]);
    expect(matches.map((match) => match.evidenceIds)).toEqual([
      [evidenceFor("pillars[1].tenGodIds[3]", "bazi.ten-god.indirect-wealth")],
      [evidenceFor("pillars[2].tenGodIds[0]", "bazi.ten-god.indirect-wealth")],
    ]);
    expect(new Set(matches.flatMap((match) => match.evidenceIds)).size).toBe(2);
    // Direct Officer: year stem and day hidden are separate exposures.
    const stem = bazi([record("bazi.attribution.b.v1", { kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.direct-officer"), visibility: "stem" })]);
    const hidden = bazi([record("bazi.attribution.b.v1", { kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.direct-officer"), visibility: "hidden" })]);
    expect(stem.map((m) => m.evidenceIds)).toEqual([["bazi:pillars[0].tenGodIds[0]:bazi.ten-god.direct-officer"]]);
    expect(hidden.map((m) => m.evidenceIds)).toEqual([["bazi:pillars[2].tenGodIds[1]:bazi.ten-god.direct-officer"]]);
  });

  it("aligns hidden Ten Gods per the ziping card: day tenGodIds[i], other pillars tenGodIds[i+1]; day has no stem Ten God", () => {
    // Year hidden: tenGodIds[1..3]; stem slot tenGodIds[0] (direct-officer) must not count as hidden.
    expect(bazi([record("bazi.attribution.c.v1", { kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.direct-wealth"), pillar: "year", visibility: "hidden" })])
      .map((m) => m.evidenceIds)).toEqual([["bazi:pillars[0].tenGodIds[1]:bazi.ten-god.direct-wealth"]]);
    expect(bazi([record("bazi.attribution.c.v1", { kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.direct-officer"), pillar: "year", visibility: "hidden" })])).toEqual([]);
    // Day hidden starts at tenGodIds[0]; day never has a stem Ten God.
    expect(bazi([record("bazi.attribution.c.v1", { kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.indirect-wealth"), pillar: "day", visibility: "hidden" })])
      .map((m) => m.evidenceIds)).toEqual([["bazi:pillars[2].tenGodIds[0]:bazi.ten-god.indirect-wealth"]]);
    expect(bazi([record("bazi.attribution.c.v1", { kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.indirect-wealth"), pillar: "day", visibility: "stem" })])).toEqual([]);
  });

  describe("subject extensions: any-of Ten Gods and the Yang Blade requirement", () => {
    const resource = [id("bazi.ten-god.direct-resource"), id("bazi.ten-god.indirect-resource")];
    // Month hidden holds indirect-resource at tenGodIds[2]; hour stem is rob-wealth, hour hidden has indirect-resource at tenGodIds[1].
    it("matches any Ten God of a tenGodIds list, one match per occurrence, in fact-path order", () => {
      const matches = bazi([record("bazi.attribution.any.v1", { kind: "ten-god-exposed", tenGodIds: resource, visibility: "hidden" })]);
      expect(matches.map((m) => m.evidenceIds)).toEqual([
        [evidenceFor("pillars[1].tenGodIds[2]", "bazi.ten-god.indirect-resource")],
        [evidenceFor("pillars[3].tenGodIds[1]", "bazi.ten-god.indirect-resource")],
      ]);
      // Neither Ten God of the list is a stem exposure in this chart, so a stem subject matches nothing.
      expect(bazi([record("bazi.attribution.any.v1", { kind: "ten-god-exposed", tenGodIds: resource, visibility: "stem" })])).toEqual([]);
      // A single-id list member behaves like tenGodId for that member.
      expect(bazi([record("bazi.attribution.any.v1", { kind: "ten-god-exposed", tenGodIds: [id("bazi.ten-god.eating-god"), id("bazi.ten-god.friend")], pillar: "month", visibility: "stem" })])
        .map((m) => m.evidenceIds)).toEqual([["bazi:pillars[1].tenGodIds[0]:bazi.ten-god.eating-god"]]);
    });

    function withBladeChart(mutate: (canonical: { pillars: Array<Record<string, unknown>> }) => void) {
      const canonical = structuredClone(baziCanonical) as { pillars: Array<Record<string, unknown>> };
      mutate(canonical);
      return { canonical, index: buildEvidenceIndex("bazi", canonical) };
    }
    const sevenKillings = { kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.seven-killings"), visibility: "hidden", requires: [{ kind: "yang-blade" }] } as const;
    const withoutRequirement = { kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.seven-killings"), visibility: "hidden" } as const;

    it("does not match a Ten God subject that requires a Yang Blade when no pillar branch is the blade branch (fixture day stem jia needs mao)", () => {
      expect(bazi([record("bazi.attribution.blade.v1", withoutRequirement)])).toHaveLength(1);
      expect(bazi([record("bazi.attribution.blade.v1", sevenKillings)])).toEqual([]);
    });

    it("matches when a pillar branch is the day stem's blade branch, citing the Ten God, the day stem and that branch", () => {
      for (const [pillarIndex, label] of [[0, "year"], [1, "month"], [2, "day"], [3, "hour"]] as const) {
        const { canonical, index } = withBladeChart((c) => { c.pillars[pillarIndex]!.branchId = "common.branch.mao"; });
        const matches = matchAttributions({ system: "bazi", canonical, evidenceIndex: index, records: [record("bazi.attribution.blade.v1", sevenKillings)] });
        expect(matches, label).toHaveLength(1);
        const find = (factPath: string) => index.find((entry) => entry.factPath === factPath)!.evidenceId;
        expect(matches[0]!.evidenceIds, label).toEqual([
          find("pillars[1].tenGodIds[1]"),
          find("pillars[2].stemId"),
          find(`pillars[${pillarIndex}].branchId`),
        ]);
      }
    });

    it("cites every pillar branch that is the blade branch, in pillar order, once each", () => {
      const { canonical, index } = withBladeChart((c) => { c.pillars[0]!.branchId = "common.branch.mao"; c.pillars[3]!.branchId = "common.branch.mao"; });
      const [match] = matchAttributions({ system: "bazi", canonical, evidenceIndex: index, records: [record("bazi.attribution.blade.v1", sevenKillings)] });
      const paths = match!.evidenceIds.map((evidenceId) => index.find((entry) => entry.evidenceId === evidenceId)!.factPath);
      expect(paths).toEqual(["pillars[1].tenGodIds[1]", "pillars[2].stemId", "pillars[0].branchId", "pillars[3].branchId"]);
    });

    it("never matches a day master with no blade (yin stem), even if a branch looks like a blade", () => {
      const { canonical, index } = withBladeChart((c) => { c.pillars[2]!.stemId = "common.stem.yi"; c.pillars[3]!.branchId = "common.branch.mao"; });
      expect(matchAttributions({ system: "bazi", canonical, evidenceIndex: index, records: [record("bazi.attribution.blade.v1", sevenKillings)] })).toEqual([]);
    });

    it("uses the day stem's own blade branch (bing needs wu, not mao)", () => {
      const { canonical, index } = withBladeChart((c) => { c.pillars[2]!.stemId = "common.stem.bing"; c.pillars[3]!.branchId = "common.branch.mao"; });
      expect(matchAttributions({ system: "bazi", canonical, evidenceIndex: index, records: [record("bazi.attribution.blade.v1", sevenKillings)] })).toEqual([]);
      const wu = withBladeChart((c) => { c.pillars[2]!.stemId = "common.stem.bing"; c.pillars[3]!.branchId = "common.branch.wu"; });
      expect(matchAttributions({ system: "bazi", canonical: wu.canonical, evidenceIndex: wu.index, records: [record("bazi.attribution.blade.v1", sevenKillings)] })).toHaveLength(1);
    });
  });

  describe("co-presence: visibility any and the ten-god-present requirement", () => {
    const resource = [id("bazi.ten-god.direct-resource"), id("bazi.ten-god.indirect-resource")];
    const present = (tenGodIds: ReturnType<typeof id>[], visibility: "stem" | "any" = "any") => ({ kind: "ten-god-present", tenGodIds, visibility }) as const;
    const absent = (tenGodIds: ReturnType<typeof id>[], visibility: "stem" | "any" = "any") => ({ kind: "ten-god-absent", tenGodIds, visibility }) as const;

    it("visibility any matches a stem or hidden occurrence, one match each, without double counting the stem slot", () => {
      // Direct Officer: year stem (tenGodIds[0]) and day hidden (tenGodIds[1]).
      const matches = bazi([record("bazi.attribution.any-vis.v1", { kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.direct-officer"), visibility: "any" })]);
      expect(matches.map((m) => m.evidenceIds)).toEqual([
        ["bazi:pillars[0].tenGodIds[0]:bazi.ten-god.direct-officer"],
        ["bazi:pillars[2].tenGodIds[1]:bazi.ten-god.direct-officer"],
      ]);
      // Seven Killings is hidden only (month tenGodIds[1]) in this chart.
      expect(bazi([record("bazi.attribution.any-vis.v1", { kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.seven-killings"), visibility: "any" })])
        .map((m) => m.evidenceIds)).toEqual([[evidenceFor("pillars[1].tenGodIds[1]", "bazi.ten-god.seven-killings")]]);
    });

    it("requires every listed condition: the subject plus at least one occurrence of the required Ten Gods, cited in fact-path order", () => {
      const [match] = bazi([record("bazi.attribution.copresence.v1", {
        kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.seven-killings"), visibility: "any", requires: [present(resource)],
      })]);
      expect(match!.evidenceIds).toEqual([
        evidenceFor("pillars[1].tenGodIds[1]", "bazi.ten-god.seven-killings"),
        evidenceFor("pillars[1].tenGodIds[2]", "bazi.ten-god.indirect-resource"),
        evidenceFor("pillars[3].tenGodIds[1]", "bazi.ten-god.indirect-resource"),
      ]);
    });

    it("matches nothing when none of the required Ten Gods is present", () => {
      expect(bazi([record("bazi.attribution.copresence.v1", {
        kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.seven-killings"), visibility: "any", requires: [present([id("bazi.ten-god.direct-resource")])],
      })])).toEqual([]);
    });

    it("counts stem and hidden occurrences of the required Ten God (Rob Wealth: year hidden, hour stem)", () => {
      const [match] = bazi([record("bazi.attribution.copresence.v1", {
        kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.seven-killings"), visibility: "any", requires: [present([id("bazi.ten-god.rob-wealth")])],
      })]);
      expect(match!.evidenceIds).toEqual([
        evidenceFor("pillars[1].tenGodIds[1]", "bazi.ten-god.seven-killings"),
        evidenceFor("pillars[0].tenGodIds[3]", "bazi.ten-god.rob-wealth"),
        evidenceFor("pillars[3].tenGodIds[0]", "bazi.ten-god.rob-wealth"),
      ]);
    });

    it("ten-god-present with visibility stem ignores hidden occurrences (the fixture has Ấn only in hidden stems)", () => {
      const subject = { kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.direct-officer"), visibility: "stem" } as const;
      expect(bazi([record("bazi.attribution.stem-pres.v1", { ...subject, requires: [present(resource, "stem")] })])).toEqual([]);
      // Rob Wealth is a stem occurrence at the hour pillar, so stem visibility sees it (and only that one, not the year hidden one).
      const [match] = bazi([record("bazi.attribution.stem-pres.v1", { ...subject, requires: [present([id("bazi.ten-god.rob-wealth")], "stem")] })]);
      expect(match!.evidenceIds).toEqual([
        "bazi:pillars[0].tenGodIds[0]:bazi.ten-god.direct-officer",
        evidenceFor("pillars[3].tenGodIds[0]", "bazi.ten-god.rob-wealth"),
      ]);
    });

    it("ten-god-absent holds only when none of the listed Ten Gods is present at that visibility, and cites nothing", () => {
      const subject = { kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.direct-officer"), visibility: "stem" } as const;
      const sk = [id("bazi.ten-god.seven-killings")];
      // Seven Killings is hidden only: absent from the stems, present among stems and hidden stems.
      const [match] = bazi([record("bazi.attribution.absent.v1", { ...subject, requires: [absent(sk, "stem")] })]);
      expect(match!.evidenceIds).toEqual(["bazi:pillars[0].tenGodIds[0]:bazi.ten-god.direct-officer"]);
      expect(bazi([record("bazi.attribution.absent.v1", { ...subject, requires: [absent(sk, "any")] })])).toEqual([]);
      // Present on a stem that exists: Eating God is the month stem.
      expect(bazi([record("bazi.attribution.absent.v1", { ...subject, requires: [absent([id("bazi.ten-god.eating-god")], "stem")] })])).toEqual([]);
    });

    it("combines with the Yang Blade requirement: every condition must hold", () => {
      const both = { kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.seven-killings"), visibility: "any", requires: [present(resource), { kind: "yang-blade" }] } as const;
      expect(bazi([record("bazi.attribution.copresence.v1", both)])).toEqual([]);
    });
  });

  describe("day-master-strong requirement", () => {
    const CRITERION = "bazi.criterion.day-master-strong.v1" as const;
    // Test-fixture value only; the real k is the owner's choice and lives in records.
    const FIXTURE_K = 4;
    const indirectWealthOnHourStem = { kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.indirect-wealth"), pillar: "hour", visibility: "stem" } as const;
    const strongRecord = (minSupporters: number) => record("bazi.attribution.strong.v1", {
      ...indirectWealthOnHourStem,
      requires: [{ kind: "day-master-strong", criterionId: CRITERION, minSupporters }],
    });

    /** Fixture chart edited so the month command is Friend and the hour stem is Indirect Wealth: supporters are
     *  year hidden Rob Wealth (pillars[0].tenGodIds[3]), month hidden Indirect Resource (pillars[1].tenGodIds[2]), hour Indirect Resource (pillars[3].tenGodIds[1]) and hour Friend ([2]). */
    function variant(monthCommand: string) {
      const clone = structuredClone(baziCanonical) as { pillars: { tenGodIds: string[] }[] };
      clone.pillars[1]!.tenGodIds[1] = monthCommand;
      clone.pillars[3]!.tenGodIds[0] = "bazi.ten-god.indirect-wealth";
      return { canonical: clone, index: buildEvidenceIndex("bazi", clone) };
    }
    const run = (chart: ReturnType<typeof variant>, records: AttributionRecord[]) =>
      matchAttributions({ system: "bazi", canonical: chart.canonical, evidenceIndex: chart.index, records });
    const ev = (chart: ReturnType<typeof variant>, factPath: string, canonicalId: string) =>
      chart.index.find((entry) => entry.factPath === factPath && entry.canonicalIds[0] === canonicalId)!.evidenceId;

    it("matches when the criterion holds and cites month and supporter paths", () => {
      const chart = variant("bazi.ten-god.friend");
      const [match] = run(chart, [strongRecord(FIXTURE_K)]);
      expect(match!.evidenceIds).toEqual([
        ev(chart, "pillars[3].tenGodIds[0]", "bazi.ten-god.indirect-wealth"),
        ev(chart, "pillars[1].tenGodIds[1]", "bazi.ten-god.friend"),
        ev(chart, "pillars[0].tenGodIds[3]", "bazi.ten-god.rob-wealth"),
        ev(chart, "pillars[1].tenGodIds[2]", "bazi.ten-god.indirect-resource"),
        ev(chart, "pillars[3].tenGodIds[1]", "bazi.ten-god.indirect-resource"),
        ev(chart, "pillars[3].tenGodIds[2]", "bazi.ten-god.friend"),
      ]);
    });

    it("does not match at k-1 supporters", () => {
      expect(run(variant("bazi.ten-god.friend"), [strongRecord(FIXTURE_K + 1)])).toEqual([]);
    });

    it("does not match without month command", () => {
      expect(run(variant("bazi.ten-god.seven-killings"), [strongRecord(FIXTURE_K)])).toEqual([]);
    });

    it("composes with a ten-god-exposed subject on the hour pillar stem", () => {
      const chart = variant("bazi.ten-god.friend");
      const [match] = run(chart, [strongRecord(1)]);
      expect(match!.evidenceIds[0]).toBe(ev(chart, "pillars[3].tenGodIds[0]", "bazi.ten-god.indirect-wealth"));
      // The unmodified fixture has Rob Wealth on the hour stem, so the subject itself does not match.
      expect(bazi([strongRecord(1)])).toEqual([]);
    });

    it("propagates the evaluator's RangeError for an invalid minSupporters", () => {
      expect(() => run(variant("bazi.ten-god.friend"), [strongRecord(0)])).toThrow(RangeError);
    });
  });

  it("matches Quan Loc with Thai Duong + Thai Am and cites the palace and each star entry", () => {
    const matches = ziwei([record("ziwei.attribution.d.v1", {
      kind: "ziwei-palace-stars",
      palaceId: id("ziwei.palace.career"),
      starIds: [id("ziwei.star.tai-yang"), id("ziwei.star.tai-yin")],
    }, "ziwei.method.star-brightness.v1")]);
    expect(matches).toHaveLength(1);
    const palaces = (ziweiCanonical as { palaces: { palaceId: string; stars: { starId: string }[] }[] }).palaces;
    const p = palaces.findIndex((palace) => palace.palaceId === "ziwei.palace.career");
    const s = (starId: string) => palaces[p]!.stars.findIndex((star) => star.starId === starId);
    expect(matches[0]!.evidenceIds).toEqual([
      `ziwei:palaces[${p}].palaceId:ziwei.palace.career`,
      `ziwei:palaces[${p}].stars[${s("ziwei.star.tai-yang")}].starId:ziwei.star.tai-yang`,
      `ziwei:palaces[${p}].stars[${s("ziwei.star.tai-yin")}].starId:ziwei.star.tai-yin`,
    ]);
    const known = new Set(ziweiIndex.map((entry) => entry.evidenceId));
    expect(matches[0]!.evidenceIds.every((evidenceId) => known.has(evidenceId))).toBe(true);
  });

  describe("star-brightness requirement", () => {
    const career = id("ziwei.palace.career");
    const subject = (starId: string, brightnessIds: string[], palaceId = career): AttributionSubject => ({
      kind: "ziwei-palace-stars",
      palaceId,
      starIds: [id(starId)],
      requires: [{ kind: "star-brightness", starId: id(starId), brightnessIds: brightnessIds.map(id) }],
    });
    const brightnessRecord = (subj: AttributionSubject) => record("ziwei.attribution.b.v1", subj, "ziwei.method.star-brightness.v1");
    const palaceIndexOf = (palaceId: string) =>
      (ziweiCanonical as { palaces: { palaceId: string }[] }).palaces.findIndex((palace) => palace.palaceId === palaceId);

    it("matches a star at a listed brightness and cites the brightnessId entry", () => {
      const matches = ziwei([brightnessRecord(subject("ziwei.star.tai-yin", ["ziwei.brightness.miao", "ziwei.brightness.wang"]))]);
      expect(matches).toHaveLength(1);
      const p = palaceIndexOf("ziwei.palace.career");
      const palaces = (ziweiCanonical as { palaces: { stars: { starId: string }[] }[] }).palaces;
      const s = palaces[p]!.stars.findIndex((star) => star.starId === "ziwei.star.tai-yin");
      expect(matches[0]!.evidenceIds).toEqual([
        `ziwei:palaces[${p}].palaceId:ziwei.palace.career`,
        `ziwei:palaces[${p}].stars[${s}].starId:ziwei.star.tai-yin`,
        `ziwei:palaces[${p}].stars[${s}].brightnessId:ziwei.brightness.miao`,
      ]);
      const known = new Set(ziweiIndex.map((entry) => entry.evidenceId));
      expect(matches[0]!.evidenceIds.every((evidenceId) => known.has(evidenceId))).toBe(true);
    });

    it("does not match at an unlisted brightness", () => {
      expect(ziwei([brightnessRecord(subject("ziwei.star.tai-yin", ["ziwei.brightness.xian"]))])).toEqual([]);
    });

    it("does not match when the star is absent", () => {
      expect(ziwei([brightnessRecord(subject("ziwei.star.zi-wei", ["ziwei.brightness.de"]))])).toEqual([]);
    });

    it("requires every listed requirement to hold", () => {
      const both: AttributionSubject = {
        kind: "ziwei-palace-stars",
        palaceId: career,
        starIds: [id("ziwei.star.tai-yang"), id("ziwei.star.tai-yin")],
        requires: [
          { kind: "star-brightness", starId: id("ziwei.star.tai-yang"), brightnessIds: [id("ziwei.brightness.bu")] },
          { kind: "star-brightness", starId: id("ziwei.star.tai-yin"), brightnessIds: [id("ziwei.brightness.miao")] },
        ],
      };
      expect(ziwei([brightnessRecord(both)])[0]!.evidenceIds).toHaveLength(5);
      const failing = { ...both, requires: [both.requires![0]!, { kind: "star-brightness" as const, starId: id("ziwei.star.tai-yin"), brightnessIds: [id("ziwei.brightness.xian")] }] };
      expect(ziwei([brightnessRecord(failing)])).toEqual([]);
    });

    it("ignores the same star in another palace", () => {
      const clone = structuredClone(ziweiCanonical) as { palaces: { palaceId: string; stars: { starId: string; brightnessId: string | null }[] }[] };
      const travel = clone.palaces.find((palace) => palace.palaceId === "ziwei.palace.travel")!;
      // Tai Yang sits at `bu` in the career palace; give the travel palace a Tai Yang at `miao`.
      travel.stars.push({ ...(clone.palaces.find((palace) => palace.palaceId === "ziwei.palace.career")!.stars.find((star) => star.starId === "ziwei.star.tai-yang")!), brightnessId: "ziwei.brightness.miao" });
      const index = buildEvidenceIndex("ziwei", clone);
      const run = (subj: AttributionSubject) => matchAttributions({ system: "ziwei", canonical: clone, evidenceIndex: index, records: [brightnessRecord(subj)] });
      expect(run(subject("ziwei.star.tai-yang", ["ziwei.brightness.miao"]))).toEqual([]);
      expect(run(subject("ziwei.star.tai-yang", ["ziwei.brightness.miao"], id("ziwei.palace.travel")))).toHaveLength(1);
      expect(run(subject("ziwei.star.tai-yang", ["ziwei.brightness.bu"]))).toHaveLength(1);
    });
  });

  it("does not match when one required star is absent from the palace", () => {
    expect(ziwei([record("ziwei.attribution.d.v1", {
      kind: "ziwei-palace-stars",
      palaceId: id("ziwei.palace.career"),
      starIds: [id("ziwei.star.tai-yang"), id("ziwei.star.zi-wei")],
    }, "ziwei.method.star-brightness.v1")])).toEqual([]);
  });

  it("returns [] for empty or non-matching records", () => {
    expect(bazi([])).toEqual([]);
    expect(bazi([record("bazi.attribution.e.v1", { kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.friend"), pillar: "year", visibility: "stem" })])).toEqual([]);
  });

  it("ignores records whose method card belongs to another system", () => {
    const zi = record("ziwei.attribution.g.v1", { kind: "ziwei-palace-stars", palaceId: id("ziwei.palace.career"), starIds: [id("ziwei.star.tai-yang")] }, "ziwei.method.star-brightness.v1");
    expect(ziwei([zi], "bazi")).toEqual([]);
    expect(bazi([zi])).toEqual([]);
  });

  it("sorts by attributionId then first evidenceId, deterministically, without mutating inputs", () => {
    const records = [
      record("bazi.attribution.z.v1", { kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.indirect-wealth"), visibility: "hidden" }),
      record("bazi.attribution.a.v1", { kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.direct-officer"), visibility: "hidden" }),
    ];
    const snapshot = JSON.stringify(records);
    const first = bazi(records);
    expect(bazi(records)).toEqual(first);
    expect(JSON.stringify(records)).toBe(snapshot);
    expect(first.map((match) => match.attributionId)).toEqual(["bazi.attribution.a.v1", "bazi.attribution.z.v1", "bazi.attribution.z.v1"]);
    expect(first[1]!.evidenceIds[0]! < first[2]!.evidenceIds[0]!).toBe(true);
  });

  it("carries the reviewed attributionText, counterChecks and de-duplicated sources with their citeAs names (I1a)", () => {
    const base = record("bazi.attribution.i.v1", { kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.direct-officer"), pillar: "year", visibility: "stem" });
    const enriched: AttributionRecord = {
      ...base,
      attributionText: "Theo 《甲書》, reviewed text.",
      counterChecks: ["Counter check one.", "Counter check two."],
      // Two quotes from one book: one source, not a phantom second side.
      sources: [
        { sourceId: "source-a", locator: "a1", quote: "qa1" },
        { sourceId: "source-a", locator: "a2", quote: "qa2" },
        { sourceId: "source-b", locator: "b", quote: "qb" },
      ],
    };
    const matches = matchAttributions({
      system: "bazi",
      canonical: baziCanonical,
      evidenceIndex: baziIndex,
      records: [enriched],
      sources: { "source-a": { title: "甲書", citeAs: ["甲書", "Giap Thu"], lineageGroup: "a" } },
    });
    expect(matches).toHaveLength(1);
    expect(matches[0]).toMatchObject({
      attributionText: "Theo 《甲書》, reviewed text.",
      counterChecks: ["Counter check one.", "Counter check two."],
      sourceIds: ["source-a", "source-b"],
      sources: [
        { sourceId: "source-a", citeAs: ["甲書", "Giap Thu"] },
        // A source missing from the register carries no name the model could cite.
        { sourceId: "source-b", citeAs: [] },
      ],
    });
    // The match owns copies: mutating it never reaches the record.
    matches[0]!.counterChecks.push("mutated");
    matches[0]!.sources[0]!.citeAs.push("mutated");
    expect(enriched.counterChecks).toEqual(["Counter check one.", "Counter check two."]);
  });

  it("carries attributionDetail when the record has it", () => {
    const detail = {
      searchScope: "Searched scope.",
      machineCondition: "Machine condition.",
      variants: [{ sourceId: "source-a", locator: "a2", quote: "qa2" }],
      limits: ["Limit one."],
    } as AttributionRecord["attributionDetail"] & object;
    const withDetail = { ...record("bazi.attribution.detail.v1", { kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.direct-officer"), pillar: "year", visibility: "stem" }), attributionDetail: detail };
    const matches = bazi([withDetail]);
    expect(matches).toHaveLength(1);
    expect(matches[0]!.attributionDetail).toEqual(detail);
    // The match owns a copy: mutating it never reaches the record.
    matches[0]!.attributionDetail!.limits.push("mutated");
    matches[0]!.attributionDetail!.variants[0]!.quote = "mutated";
    expect(detail.limits).toEqual(["Limit one."]);
    expect(detail.variants[0]!.quote).toBe("qa2");
  });

  it("omits the key when the record has none", () => {
    const matches = bazi([record("bazi.attribution.nodetail.v1", { kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.direct-officer"), pillar: "year", visibility: "stem" })]);
    expect(matches).toHaveLength(1);
    expect(Object.hasOwn(matches[0]!, "attributionDetail")).toBe(false);
  });

  describe("subject-gender requirement", () => {
    const withGender = (canonical: unknown, gender: unknown): unknown => {
      const copy = structuredClone(canonical) as { display: { input?: Record<string, unknown> } };
      if (gender === undefined) delete copy.display.input!.gender;
      else copy.display.input!.gender = gender;
      return copy;
    };
    const baziRecord = (gender?: "M" | "F") => record("bazi.attribution.g.v1", {
      kind: "ten-god-exposed", tenGodId: id("bazi.ten-god.direct-officer"), pillar: "year", visibility: "stem",
      ...(gender === undefined ? {} : { requires: [{ kind: "subject-gender" as const, gender }] }),
    });
    const ziweiRecord = (gender?: "M" | "F") => record("ziwei.attribution.g.v1", {
      kind: "ziwei-palace-stars",
      palaceId: id("ziwei.palace.career"),
      starIds: [id("ziwei.star.tai-yang"), id("ziwei.star.tai-yin")],
      ...(gender === undefined ? {} : { requires: [{ kind: "subject-gender" as const, gender }] }),
    }, "ziwei.method.star-brightness.v1");
    const runBazi = (canonical: unknown, records: AttributionRecord[]) => matchAttributions({ system: "bazi", canonical, evidenceIndex: baziIndex, records });
    const runZiwei = (canonical: unknown, records: AttributionRecord[]) => matchAttributions({ system: "ziwei", canonical, evidenceIndex: ziweiIndex, records });

    it("subject-gender M matches a male Bazi chart and not a female one", () => {
      expect(runBazi(baziCanonical, [baziRecord("M")])).toHaveLength(1);
      expect(runBazi(withGender(baziCanonical, "F"), [baziRecord("M")])).toHaveLength(0);
    });

    it("subject-gender F matches a female Ziwei chart and not a male one", () => {
      expect(runZiwei(withGender(ziweiCanonical, "F"), [ziweiRecord("F")])).toHaveLength(1);
      expect(runZiwei(ziweiCanonical, [ziweiRecord("F")])).toHaveLength(0);
    });

    it("reads M from both fixtures (display.input.gender)", () => {
      expect(runBazi(baziCanonical, [baziRecord("M")])).toHaveLength(1);
      expect(runZiwei(ziweiCanonical, [ziweiRecord("M")])).toHaveLength(1);
    });

    it("adds no evidence for the gender requirement", () => {
      expect(runBazi(baziCanonical, [baziRecord("M")])[0]!.evidenceIds).toEqual(runBazi(baziCanonical, [baziRecord()])[0]!.evidenceIds);
      expect(runZiwei(ziweiCanonical, [ziweiRecord("M")])[0]!.evidenceIds).toEqual(runZiwei(ziweiCanonical, [ziweiRecord()])[0]!.evidenceIds);
    });

    it("a record without subject-gender matches both genders", () => {
      expect(runBazi(baziCanonical, [baziRecord()])).toHaveLength(1);
      expect(runBazi(withGender(baziCanonical, "F"), [baziRecord()])).toHaveLength(1);
      expect(runZiwei(withGender(ziweiCanonical, "F"), [ziweiRecord()])).toHaveLength(1);
    });

    it("a chart without input.gender yields no match for a subject-gender record and does not throw", () => {
      for (const bad of [undefined, "X", 1]) {
        expect(runBazi(withGender(baziCanonical, bad), [baziRecord("M"), baziRecord("F")])).toEqual([]);
      }
      const noDisplay = { ...(baziCanonical as object), display: undefined };
      expect(runBazi(noDisplay, [baziRecord("M")])).toEqual([]);
    });
  });

  it("rejects the annual-transformation kind until it is implemented", () => {
    expect(() => ziwei([record("ziwei.attribution.h.v1", { kind: "ziwei-annual-transformation", transformationId: id("ziwei.transformation.lu"), palaceId: id("ziwei.palace.career") }, "ziwei.method.annual-cycle.v1")]))
      .toThrow("unsupported subject kind: ziwei-annual-transformation");
  });
});

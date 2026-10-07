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

  it("rejects the annual-transformation kind until it is implemented", () => {
    expect(() => ziwei([record("ziwei.attribution.h.v1", { kind: "ziwei-annual-transformation", transformationId: id("ziwei.transformation.lu"), palaceId: id("ziwei.palace.career") }, "ziwei.method.annual-cycle.v1")]))
      .toThrow("unsupported subject kind: ziwei-annual-transformation");
  });
});

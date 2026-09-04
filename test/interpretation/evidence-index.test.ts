import { describe, expect, it } from "vitest";

import { ZiweiCalculator } from "../../src/calculators/ziwei-calculator.js";
import { LiuyaoCalculator } from "../../src/calculators/liuyao-calculator.js";
import { BaziCalculator } from "../../src/calculators/bazi-calculator.js";
import type { BaziProfile } from "../../src/calculators/bazi/types.js";
import { calculateBaziTemporalProfile } from "../../src/calculators/bazi/temporal-calculator.js";
import { calculateZiweiTemporalProfile } from "../../src/calculators/ziwei/temporal-calculator.js";
import type { ZiweiProfile } from "../../src/calculators/ziwei/types.js";
import {
  buildBaziTemporalEvidenceIndex,
  buildEvidenceIndex,
  buildZiweiTemporalEvidenceIndex,
} from "../../src/interpretation/runtime/evidence-index.js";
import { resolveFactPath } from "../../src/interpretation/runtime/json-path.js";
import { resolveBirthCivilDateTime } from "../../src/time/birth-civil-time.js";
import { correctedInstant, normalizeSolarTime } from "../../src/time/solar-time-normalizer.js";

const TEMPORAL_BIRTH = {
  birthDate: "2000-08-01",
  birthTime: "16:54",
  timezone: "Asia/Ho_Chi_Minh",
  gender: "M" as const,
};

async function canonicalBaziTemporalProfile(target = { start: "2026", end: "2030", granularity: "annual" as const }) {
  const natal = (await new BaziCalculator().calculate({ system: "bazi", birth: TEMPORAL_BIRTH })) as BaziProfile;
  return calculateBaziTemporalProfile({
    natal,
    birthInstant: (natal.display as any).input.timeAudit.utcInstant,
    gender: TEMPORAL_BIRTH.gender,
    timezone: TEMPORAL_BIRTH.timezone,
    dayBoundaryConvention: "civil-midnight",
    timeBasis: "civil",
    target,
  });
}

async function canonicalZiweiFixture() {
  return new ZiweiCalculator().calculate({
    system: "ziwei",
    birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
  });
}

/** The plan's 1991 acceptance chart (male, `Asia/Ho_Chi_Minh`; five-element bureau 5, forward) --
 *  shared by `test/ziwei/temporal-calculator.test.ts` and `test/ziwei/long-cycle.test.ts`. */
const ZIWEI_TEMPORAL_BIRTH = {
  birthDate: "1991-02-01",
  birthTime: "19:45",
  timezone: "Asia/Ho_Chi_Minh",
  gender: "M" as const,
};

async function ziweiNatalWithTimezone(): Promise<ZiweiProfile> {
  return (await new ZiweiCalculator().calculate({ system: "ziwei", birth: ZIWEI_TEMPORAL_BIRTH })) as ZiweiProfile;
}

async function canonicalZiweiTemporalProfile(target = { start: "2026", end: "2026", granularity: "annual" as const }) {
  const natal = await ziweiNatalWithTimezone();
  const civil = resolveBirthCivilDateTime(ZIWEI_TEMPORAL_BIRTH);
  const audit = normalizeSolarTime({ civilDateTime: civil, timezone: ZIWEI_TEMPORAL_BIRTH.timezone, timeBasis: "civil" });
  return calculateZiweiTemporalProfile({
    natal,
    birthInstant: correctedInstant(audit, ZIWEI_TEMPORAL_BIRTH.timezone),
    gender: ZIWEI_TEMPORAL_BIRTH.gender,
    timezone: ZIWEI_TEMPORAL_BIRTH.timezone,
    dayBoundaryConvention: "civil-midnight",
    timeBasis: "civil",
    fiveElementBureau: 5,
    longCycleDirection: "forward",
    target,
  });
}

describe("canonical evidence index", () => {
  it("indexes Ziwei star fields using exact array paths and canonical IDs", async () => {
    const profile = await canonicalZiweiFixture();
    const entries = buildEvidenceIndex("ziwei", profile);

    expect(entries).toContainEqual(expect.objectContaining({
      factPath: "palaces[0].stars[0].starId",
      canonicalIds: [profile.palaces[0]!.stars[0]!.starId],
      temporalLayer: "natal",
      provenanceRef: "provenance[0]",
    }));
  });

  it("does not index display.decadal or display.ages", async () => {
    const entries = buildEvidenceIndex("ziwei", await canonicalZiweiFixture());

    expect(entries.some(({ factPath }) => factPath.startsWith("display."))).toBe(false);
  });

  it("rejects injected root or nested fields instead of discovering their IDs", async () => {
    const profile = await canonicalZiweiFixture();
    const rootInjected = { ...profile, injected: "ziwei.star.zi-wei" };
    const nestedInjected = {
      ...profile,
      palaces: profile.palaces.map((palace, index) => index === 0
        ? { ...palace, injected: "ziwei.star.zi-wei" }
        : palace),
    };

    expect(() => buildEvidenceIndex("ziwei", rootInjected)).toThrow(/unknown canonical envelope property/i);
    expect(() => buildEvidenceIndex("ziwei", nestedInjected)).toThrow(/unknown canonical envelope property/i);
  });

  it("ignores known presentation fields but rejects wrong-system canonical IDs", async () => {
    const profile = await canonicalZiweiFixture();
    const presentation = {
      ...profile,
      overview: { arbitrary: "bazi.ten-god.friend" },
      viewModel: { arbitrary: "bazi.ten-god.friend" },
    };
    const wrongSystem = structuredClone(profile);
    wrongSystem.palaces[0]!.stars[0]!.starId = "bazi.ten-god.friend" as never;

    expect(buildEvidenceIndex("ziwei", presentation).some(({ factPath }) => factPath.startsWith("overview."))).toBe(false);
    expect(() => buildEvidenceIndex("ziwei", wrongSystem)).toThrow(/wrong-system canonical ID/i);
  });

  it("binds Bazi facts to their exact multi-source provenance records", async () => {
    const profile = await new BaziCalculator().calculate({
      system: "bazi",
      birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
    });
    const entries = buildEvidenceIndex("bazi", profile);

    expect(entries).toContainEqual(expect.objectContaining({
      factPath: "pillars[0].stemId",
      provenanceRef: "provenance[0]",
    }));
    expect(entries).toContainEqual(expect.objectContaining({
      factPath: "pillars[0].hiddenStemIds[0]",
      provenanceRef: "provenance[1]",
    }));
  });

  it("fails closed when a canonical Bazi fact has no exact source record", async () => {
    const profile = await new BaziCalculator().calculate({
      system: "bazi",
      birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
    });
    const missingStaticSource = { ...profile, provenance: [profile.provenance[0]!] };
    const ambiguousStaticSource = {
      ...profile,
      provenance: [...profile.provenance, structuredClone(profile.provenance[1]!)],
    };

    expect(() => buildEvidenceIndex("bazi", missingStaticSource)).toThrow(/unresolved provenance/i);
    expect(() => buildEvidenceIndex("bazi", ambiguousStaticSource)).toThrow(/unresolved provenance/i);
  });

  it("does not promote a user-supplied Liuyao question into canonical evidence", async () => {
    const reading = await new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: {
        lines: [7, 8, 9, 7, 8, 6],
        question: "ziwei.star.zi-wei",
      },
    });

    expect(buildEvidenceIndex("liuyao", reading).some(({ factPath }) => factPath.startsWith("context."))).toBe(false);
  });

  it("resolves only strict fact paths against dense JSON data", () => {
    const root = { palaces: [{ stars: [{ starId: "ziwei.star.zi-wei" }] }] };

    expect(resolveFactPath(root, "palaces[0].stars[0].starId")).toBe("ziwei.star.zi-wei");
    expect(() => resolveFactPath(root, "palaces[00].stars[0].starId")).toThrow(/invalid fact path/i);
    expect(() => resolveFactPath({ palaces: [,] }, "palaces[0]")).toThrow(/sparse array/i);
  });

  it("fails closed on unsafe input instead of reading presentation extras", () => {
    const accessor = {} as { value?: string };
    Object.defineProperty(accessor, "value", { enumerable: true, get: () => "ziwei.star.zi-wei" });
    const cyclic: Record<string, unknown> = {
      system: "ziwei",
      provenance: [{ sourceId: "fixture", locator: "fixture", revision: "1", note: "fixture" }],
      value: accessor,
    };
    cyclic.self = cyclic;

    expect(() => buildEvidenceIndex("ziwei", cyclic)).toThrow(/accessor|cyclic/i);
  });
});

describe("Bazi temporal evidence index", () => {
  it("indexes non-natal occurrence stem/branch IDs under their exact temporal layer", async () => {
    const temporal = await canonicalBaziTemporalProfile();
    const entries = buildBaziTemporalEvidenceIndex(temporal);

    expect(entries.length).toBeGreaterThan(0);
    expect(entries.every(({ availability }) => availability === "available")).toBe(true);
    expect(new Set(entries.map(({ temporalLayer }) => temporalLayer))).toEqual(new Set(["long-cycle", "annual"]));
    const annualOccurrenceIndex = temporal.occurrences.findIndex(({ layer }) => layer === "annual");
    const annualOccurrence = temporal.occurrences[annualOccurrenceIndex]!;
    expect(entries).toContainEqual(expect.objectContaining({
      factPath: `temporal.occurrences[${annualOccurrenceIndex}].stemId`,
      canonicalIds: [annualOccurrence.stemId],
      temporalLayer: "annual",
    }));
  });

  it("never re-indexes the natal occurrence (already indexed from the canonical natal envelope)", async () => {
    const temporal = await canonicalBaziTemporalProfile();
    const entries = buildBaziTemporalEvidenceIndex(temporal);

    expect(entries.some(({ temporalLayer }) => temporalLayer === "natal")).toBe(false);
    expect(entries.some(({ factPath }) => factPath.includes("natal-day-pillar"))).toBe(false);
  });

  it("indexes relation facts' relationId and participantIds under the relation's activation layer", async () => {
    const temporal = await canonicalBaziTemporalProfile();
    const entries = buildBaziTemporalEvidenceIndex(temporal);
    const relationEntries = entries.filter(({ factPath }) => factPath.includes("relationFacts"));

    if (temporal.relationFacts.length === 0) return;
    const [firstRelation] = temporal.relationFacts;
    expect(relationEntries).toContainEqual(expect.objectContaining({
      factPath: "temporal.relationFacts[0].relationId",
      canonicalIds: [firstRelation!.relationId],
      temporalLayer: firstRelation!.activationLayer,
    }));
  });

  it("produces evidence IDs disjoint from the natal canonical evidence index", async () => {
    const temporal = await canonicalBaziTemporalProfile();
    const natal = (await new BaziCalculator().calculate({ system: "bazi", birth: TEMPORAL_BIRTH })) as BaziProfile;
    const natalEntries = buildEvidenceIndex("bazi", natal);
    const temporalEntries = buildBaziTemporalEvidenceIndex(temporal);

    const natalIds = new Set(natalEntries.map(({ evidenceId }) => evidenceId));
    expect(temporalEntries.every(({ evidenceId }) => !natalIds.has(evidenceId))).toBe(true);
  });

  it("fails closed when the temporal provenance has no exact matching source record", async () => {
    const temporal = await canonicalBaziTemporalProfile();
    const brokenProvenance = { ...temporal, provenance: [] };

    expect(() => buildBaziTemporalEvidenceIndex(brokenProvenance as any)).toThrow(/unresolved provenance/i);
  });
});

describe("Ziwei temporal evidence index", () => {
  it("indexes non-natal occurrence palace/scope IDs under their exact temporal layer", async () => {
    const temporal = await canonicalZiweiTemporalProfile();
    const entries = buildZiweiTemporalEvidenceIndex(temporal);

    expect(entries.length).toBeGreaterThan(0);
    expect(entries.every(({ availability }) => availability === "available")).toBe(true);
    expect(new Set(entries.map(({ temporalLayer }) => temporalLayer))).toEqual(new Set(["long-cycle", "annual"]));
    const annualOccurrenceIndex = temporal.occurrences.findIndex(({ layer }) => layer === "annual");
    const annualOccurrence = temporal.occurrences[annualOccurrenceIndex]!;
    expect(entries).toContainEqual(expect.objectContaining({
      factPath: `temporal.occurrences[${annualOccurrenceIndex}].palaceId`,
      canonicalIds: [annualOccurrence.palaceId],
      temporalLayer: "annual",
    }));
  });

  it("never re-indexes the natal occurrence (already indexed from the canonical natal envelope)", async () => {
    const temporal = await canonicalZiweiTemporalProfile();
    const entries = buildZiweiTemporalEvidenceIndex(temporal);
    const natalOccurrenceIndex = temporal.occurrences.findIndex(({ layer }) => layer === "natal");

    expect(entries.some(({ temporalLayer }) => temporalLayer === "natal")).toBe(false);
    expect(entries.some(({ factPath }) => factPath.startsWith(`temporal.occurrences[${natalOccurrenceIndex}]`))).toBe(false);
  });

  it("indexes relation facts' relationId and participantIds under the relation's activation layer", async () => {
    const temporal = await canonicalZiweiTemporalProfile();
    const entries = buildZiweiTemporalEvidenceIndex(temporal);
    const relationEntries = entries.filter(({ factPath }) => factPath.includes("relationFacts"));

    expect(temporal.relationFacts.length).toBeGreaterThan(0);
    const [firstRelation] = temporal.relationFacts;
    expect(relationEntries).toContainEqual(expect.objectContaining({
      factPath: "temporal.relationFacts[0].relationId",
      canonicalIds: [firstRelation!.relationId],
      temporalLayer: firstRelation!.activationLayer,
    }));
    expect(relationEntries).toContainEqual(expect.objectContaining({
      factPath: "temporal.relationFacts[0].participantIds[0]",
      canonicalIds: [firstRelation!.participantIds[0]],
      temporalLayer: firstRelation!.activationLayer,
    }));
  });

  it("produces evidence IDs disjoint from the natal canonical evidence index", async () => {
    const temporal = await canonicalZiweiTemporalProfile();
    const natal = await ziweiNatalWithTimezone();
    const natalEntries = buildEvidenceIndex("ziwei", natal);
    const temporalEntries = buildZiweiTemporalEvidenceIndex(temporal);

    const natalIds = new Set(natalEntries.map(({ evidenceId }) => evidenceId));
    expect(temporalEntries.every(({ evidenceId }) => !natalIds.has(evidenceId))).toBe(true);
  });

  it("fails closed when the temporal provenance has no exact matching source record", async () => {
    const temporal = await canonicalZiweiTemporalProfile();
    const brokenProvenance = { ...temporal, provenance: [] };

    expect(() => buildZiweiTemporalEvidenceIndex(brokenProvenance as any)).toThrow(/unresolved provenance/i);
  });

  it("fails closed on a non-canonical occurrence fact instead of silently indexing it", async () => {
    const temporal = await canonicalZiweiTemporalProfile();
    const annualOccurrenceIndex = temporal.occurrences.findIndex(({ layer }) => layer === "annual");
    const corrupted = structuredClone(temporal);
    (corrupted.occurrences[annualOccurrenceIndex] as any).palaceId = "not-a-canonical-id";

    expect(() => buildZiweiTemporalEvidenceIndex(corrupted)).toThrow(/invalid canonical fact/i);
  });

  it("fails closed on a wrong-system (Bazi) canonical ID injected into a Ziwei temporal fact", async () => {
    const temporal = await canonicalZiweiTemporalProfile();
    const annualOccurrenceIndex = temporal.occurrences.findIndex(({ layer }) => layer === "annual");
    const corrupted = structuredClone(temporal);
    (corrupted.occurrences[annualOccurrenceIndex] as any).palaceId = "bazi.ten-god.friend";

    expect(() => buildZiweiTemporalEvidenceIndex(corrupted)).toThrow(/wrong-system canonical ID/i);
  });
});

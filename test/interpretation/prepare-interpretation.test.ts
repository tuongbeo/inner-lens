import { describe, expect, it } from "vitest";

import { BaziCalculator } from "../../src/calculators/bazi-calculator.js";
import type { BaziProfile } from "../../src/calculators/bazi/types.js";
import { calculateBaziTemporalProfile } from "../../src/calculators/bazi/temporal-calculator.js";
import { LiuyaoCalculator } from "../../src/calculators/liuyao-calculator.js";
import { ZiweiCalculator } from "../../src/calculators/ziwei-calculator.js";
import { calculateZiweiTemporalProfile } from "../../src/calculators/ziwei/temporal-calculator.js";
import type { ZiweiProfile } from "../../src/calculators/ziwei/types.js";
import { correctedInstant, normalizeSolarTime } from "../../src/time/solar-time-normalizer.js";
import { resolveBirthCivilDateTime } from "../../src/time/birth-civil-time.js";
import { calculationDigest } from "../../src/interpretation/runtime/calculation-digest.js";
import { buildEvidenceIndex } from "../../src/interpretation/runtime/evidence-index.js";
import { prepareInterpretation } from "../../src/interpretation/runtime/prepare-interpretation.js";
import { matchAttributions } from "../../src/interpretation/runtime/attribution-matcher.js";
import { ATTRIBUTION_REVIEW_LIMITATION } from "../../src/interpretation/runtime/report-scaffold.js";
import type { CanonicalId } from "../../src/standards/canonical-id.js";
import { runtimeValidationManifest } from "../../src/standards/generated/runtime-validation-manifest.js";
import { attributionCatalogData } from "../../src/standards/generated/attribution-catalog.js";
import type { AttributionRecord } from "../../src/standards/types.js";
import { buildCareerFixtures } from "../support/career-fixture.js";

function natalContract(schoolProfileId: string, domains = ["career"]) {
  return {
    requestType: "natal" as const,
    domains,
    targetPeriod: null,
    language: "en" as const,
    schoolProfileId,
  };
}

function annualContract(schoolProfileId: string, target = "2026") {
  return {
    ...natalContract(schoolProfileId),
    targetPeriod: { start: target, end: target, granularity: "annual" as const },
  };
}

function castingMomentContract(schoolProfileId: string) {
  return {
    ...natalContract(schoolProfileId),
    targetPeriod: {
      start: "2026-09-01T10:00:00",
      end: "2026-09-01T10:00:00",
      granularity: "casting-moment" as const,
    },
  };
}

async function canonicalBaziProfile() {
  return new BaziCalculator().calculate({
    system: "bazi",
    birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
  });
}

async function canonicalZiweiProfile() {
  return new ZiweiCalculator().calculate({
    system: "ziwei",
    birth: { birthDate: "1991-09-01", birthTime: "21:00", gender: "M" },
  });
}

function duplicateZiweiStar(profile: any, starId: string): void {
  const palace = profile.palaces.find(({ stars }: any) =>
    stars.some((star: any) => star.starId === starId));
  const star = palace?.stars.find((candidate: any) => candidate.starId === starId);
  if (palace === undefined || star === undefined) throw new Error(`Missing fixture star ${starId}`);
  palace.stars.push(structuredClone(star));
}

async function canonicalLiuyaoReading() {
  return new LiuyaoCalculator().calculate({
    system: "liuyao",
    liuyao: { lines: [7, 8, 9, 7, 8, 6] },
  });
}

const TEMPORAL_BIRTH = {
  birthDate: "2000-08-01",
  birthTime: "16:54",
  timezone: "Asia/Ho_Chi_Minh",
  gender: "M" as const,
};

/** A canonical Bazi profile with a confirmed timezone, so its display carries a real time audit. */
async function canonicalBaziProfileWithTimezone(): Promise<BaziProfile> {
  return (await new BaziCalculator().calculate({ system: "bazi", birth: TEMPORAL_BIRTH })) as BaziProfile;
}

async function matchingBaziTemporalResult(
  natal: BaziProfile,
  target = { start: "2026", end: "2026", granularity: "annual" as const },
) {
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

/** The plan's 1991 acceptance chart (male, `Asia/Ho_Chi_Minh`; five-element bureau 5, forward) --
 *  shared by `test/ziwei/temporal-calculator.test.ts` and `test/ziwei/long-cycle.test.ts`. */
const ZIWEI_TEMPORAL_BIRTH = {
  birthDate: "1991-02-01",
  birthTime: "19:45",
  timezone: "Asia/Ho_Chi_Minh",
  gender: "M" as const,
};

/** A canonical Ziwei profile with a confirmed timezone, so its display carries a real time audit. */
async function canonicalZiweiProfileWithTimezone(): Promise<ZiweiProfile> {
  return (await new ZiweiCalculator().calculate({ system: "ziwei", birth: ZIWEI_TEMPORAL_BIRTH })) as ZiweiProfile;
}

async function matchingZiweiTemporalResult(
  natal: ZiweiProfile,
  target = { start: "2026", end: "2026", granularity: "annual" as const },
) {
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

/**
 * I2: natalContract carries no commonDomain, so the relationship-attribution cards are not planned
 * (they appear only for relationship_partnership). Expected plans therefore exclude them.
 */
// Task 9 (wave 2a): the family/property extension card is domain-scoped the same way (planned only for
// family_social and property_mobility), so these unscoped contracts never plan it either.
// Wave 2c whole-branch review I1: the unavailable Bazi family card is scoped to family_social only.
// Wave 2b Task 5: the unavailable Ziwei inner-life card is scoped to inner_life_leisure only.
const notRelationshipCard = ({ id }: { id: string }) =>
  !id.endsWith(".method.relationship-attribution.v1") && id !== "ziwei.method.family-property-domain.v1"
  && id !== "bazi.method.family-structure.v1" && id !== "ziwei.method.inner-life-structure.v1";

describe("deterministic interpretation preparation", () => {
  it("prepares one canonical Ziping calculation under every active Bazi interpretation school", async () => {
    const canonical = await canonicalBaziProfile();
    const snapshot = structuredClone(canonical);
    const profileIds = [
      "bazi.school.ziping-structure.v1",
      "bazi.school.strength-balancing.v1",
      "bazi.school.climate-adjustment.v1",
    ] as const;

    const contexts = await Promise.all(profileIds.map((schoolProfileId) => prepareInterpretation({
      system: "bazi",
      canonicalResult: canonical,
      readingContract: natalContract(schoolProfileId),
    })));

    expect(canonical).toEqual(snapshot);
    expect(new Set(contexts.map(({ calculationDigest }) => calculationDigest))).toHaveLength(1);
    expect(new Set(contexts.map(({ preparedContextDigest }) => preparedContextDigest))).toHaveLength(3);
    for (const [index, schoolProfileId] of profileIds.entries()) {
      const context = contexts[index]!;
      const expectedMethods = runtimeValidationManifest.methods
        .filter((method) => method.system === "bazi" && method.schoolProfileId === schoolProfileId)
        .filter(notRelationshipCard)
        .sort((left, right) => left.order - right.order);
      expect(context.schoolProfile.id).toBe(schoolProfileId);
      expect(context.readingContract.schoolProfileId).toBe(schoolProfileId);
      expect(context.reportScaffold.schoolProfileIds).toEqual([schoolProfileId]);
      expect(context.reportScaffold.readingContract.schoolProfileId).toBe(schoolProfileId);
      expect(context.methodPlan.map(({ methodCardId }) => methodCardId)).toEqual(expectedMethods.map(({ id }) => id));
      expect(context.methodPlan.map(({ status }) => status)).toEqual(expectedMethods.map(({ state }) => state));
      expect(context.reportScaffold).toMatchObject({
        structuralDiagnosis: [],
        domainAnalysis: [],
        timeline: [],
        scenarios: [],
        recommendations: [],
      });
      expect(context.reportScaffold.limitations).toEqual(expect.arrayContaining(
        expectedMethods.filter(({ state }) => state !== "active").map(({ id }) => `Method ${id} is unavailable.`),
      ));
    }
  });

  it("selects the exact requested supported school and preserves manifest method order and classification", async () => {
    const context = await prepareInterpretation({
      system: "bazi",
      canonicalResult: await canonicalBaziProfile(),
      readingContract: natalContract("bazi.school.ziping-structure.v1"),
    });
    const expected = runtimeValidationManifest.methods
      .filter(({ schoolProfileId }) => schoolProfileId === "bazi.school.ziping-structure.v1")
      .filter(notRelationshipCard)
      .sort((left, right) => left.order - right.order);

    expect(context.schoolProfile.id).toBe("bazi.school.ziping-structure.v1");
    expect(context.methodPlan.map(({ methodCardId }) => methodCardId)).toEqual(expected.map(({ id }) => id));
    expect(context.methodPlan.map(({ order }) => order)).toEqual(expected.map(({ order }) => order));
    expect(context.methodPlan.map(({ classification }) => classification))
      .toEqual(expected.map(({ classification }) => classification));
    expect(context.methodPlan.map(({ status }) => status)).toEqual(expected.map(({ state }) => state));
  });

  it("uses only exact canonical evidence and produces a stable context digest", async () => {
    const canonical = await canonicalZiweiProfile();
    const input = {
      system: "ziwei" as const,
      canonicalResult: canonical,
      readingContract: natalContract("ziwei.school.zhongzhou.v1"),
    };

    const [first, second] = await Promise.all([prepareInterpretation(input), prepareInterpretation(input)]);

    expect(first.calculationDigest).toBe(second.calculationDigest);
    expect(first.preparedContextDigest).toBe(second.preparedContextDigest);
    expect(first.reportScaffold.calculationDigest).toBe(first.calculationDigest);
    expect(first.evidenceIndex).toEqual(buildEvidenceIndex("ziwei", canonical));
    expect(first.evidenceIndex.some(({ factPath }) => factPath.startsWith("display."))).toBe(false);
  });

  it("binds domain and target changes to prepared context without changing the calculation digest", async () => {
    const canonicalResult = await canonicalBaziProfile();
    const [career, relationships, annual] = await Promise.all([
      prepareInterpretation({
        system: "bazi",
        canonicalResult,
        readingContract: natalContract("bazi.school.ziping-structure.v1", ["career"]),
      }),
      prepareInterpretation({
        system: "bazi",
        canonicalResult,
        readingContract: natalContract("bazi.school.ziping-structure.v1", ["relationships"]),
      }),
      prepareInterpretation({
        system: "bazi",
        canonicalResult,
        readingContract: annualContract("bazi.school.ziping-structure.v1"),
      }),
    ]);

    expect(new Set([career.calculationDigest, relationships.calculationDigest, annual.calculationDigest]))
      .toHaveLength(1);
    expect(new Set([
      career.preparedContextDigest,
      relationships.preparedContextDigest,
      annual.preparedContextDigest,
    ])).toHaveLength(3);
  });

  it("matches every Liuyao method's exact activation state and still builds a prose-free v2 scaffold", async () => {
    const context = await prepareInterpretation({
      system: "liuyao",
      canonicalResult: await canonicalLiuyaoReading(),
      readingContract: natalContract("liuyao.school.jingfang-zengshan.v1", ["question"]),
    });

    // All 7 Liuyao method cards are active as of Task 1 of the integration-release plan -- but
    // this reads the exact expected state from the same runtime manifest `prepareInterpretation`
    // itself consults, rather than hardcoding "every unavailable" (which broke) or "every active"
    // (which would just as easily break the same way for a future card that isn't yet ready).
    const expectedMethods = runtimeValidationManifest.methods.filter((method) => (
      method.system === "liuyao" && method.schoolProfileId === "liuyao.school.jingfang-zengshan.v1"
    ));
    expect(context.methodPlan.map(({ status }) => status).sort())
      .toEqual(expectedMethods.map(({ state }) => state).sort());
    expect(context.reportScaffold).toMatchObject({
      schemaVersion: "inner-lens.interpretation-report.v2",
      system: "liuyao",
      schoolProfileIds: ["liuyao.school.jingfang-zengshan.v1"],
      structuralDiagnosis: [],
      domainAnalysis: [],
      timeline: [],
      scenarios: [],
      recommendations: [],
    });
    // All 7 Liuyao methods are active, so no `Method ... is unavailable.` limitation line should
    // exist for this school; the scaffold is still prose-free (structuralDiagnosis/domainAnalysis
    // stay empty above -- filled in later by a substantive Skill, never by prepare_interpretation
    // itself) and still carries real limitations from the non-natal temporal layers this natal-only
    // reading contract left unrequested.
    expect(context.reportScaffold.limitations.some((line: string) => line.includes("is unavailable."))).toBe(false);
    expect(context.reportScaffold.limitations.join(" ")).toMatch(/no target period was requested/i);
    expect(JSON.stringify(context.reportScaffold)).not.toMatch(/suggested finding|traditional|source narrative/i);
  });

  it("rejects a stale generic temporal-envelope shape as a Ziwei temporalResult (superseded by the real ZiweiTemporalProfileV1 binding below)", async () => {
    // Before this task, any system's temporalResult other than Bazi's was left completely
    // unvalidated (silently ignored) -- this generic `temporal-envelope.v1` shape was the
    // regression guard for that. Now that `bindZiweiTemporalResult` genuinely validates a
    // supplied Ziwei temporalResult, this stale, non-`ZiweiTemporalProfileV1` shape is rejected on
    // its schema-version mismatch rather than silently ignored.
    await expect(prepareInterpretation({
      system: "ziwei",
      canonicalResult: await canonicalZiweiProfile(),
      temporalResult: {
        schemaVersion: "omds.temporal-envelope.v1",
        system: "ziwei",
        target: { start: "2026", end: "2026", granularity: "annual" },
        calendarConventionId: "common.calendar.gregorian.v1",
        schoolProfileId: "ziwei.school.zhongzhou.v1",
        timeBasis: "civil",
        layers: [{}],
        provenance: [{}],
      },
      readingContract: annualContract("ziwei.school.zhongzhou.v1"),
    })).rejects.toThrow(/schema version.*compatibility manifest/i);
  });

  it("keeps Ziwei timing unavailable for interpretation even when no temporalResult is supplied", async () => {
    const context = await prepareInterpretation({
      system: "ziwei",
      canonicalResult: await canonicalZiweiProfile(),
      readingContract: annualContract("ziwei.school.zhongzhou.v1"),
    });

    expect(context.temporalAvailability["long-cycle"]).toMatchObject({ available: false });
    expect(context.temporalAvailability.annual).toMatchObject({ available: false });
    expect(context.reportScaffold.limitations.join(" ")).toMatch(/canonical temporal layer/i);
  });

  it("rejects system, schema, school, and unsafe canonical envelope mismatches", async () => {
    const bazi = await canonicalBaziProfile();
    const base = {
      system: "bazi" as const,
      canonicalResult: bazi,
      readingContract: natalContract("bazi.school.ziping-structure.v1"),
    };
    const wrongSystem = { ...bazi, system: "ziwei" };
    const wrongSchema = { ...bazi, schemaVersion: "omds.ziwei-profile.v1" };
    const hybrid = { ...bazi, palaces: [] };
    const sparse = structuredClone(bazi) as Record<string, unknown>;
    sparse.pillars = [,];
    const cyclic = structuredClone(bazi) as Record<string, unknown>;
    cyclic.self = cyclic;

    await expect(prepareInterpretation({ ...base, canonicalResult: wrongSystem })).rejects.toThrow(/system mismatch/i);
    await expect(prepareInterpretation({ ...base, canonicalResult: wrongSchema })).rejects.toThrow(/schema|canonical/i);
    await expect(prepareInterpretation({ ...base, canonicalResult: hybrid })).rejects.toThrow(/hybrid/i);
    await expect(prepareInterpretation({ ...base, canonicalResult: sparse })).rejects.toThrow(/sparse/i);
    await expect(prepareInterpretation({ ...base, canonicalResult: cyclic })).rejects.toThrow(/cyclic/i);
  });

  it("enforces the approved system/target combinations before preparing a context", async () => {
    await expect(prepareInterpretation({
      system: "bazi",
      canonicalResult: await canonicalBaziProfile(),
      readingContract: castingMomentContract("bazi.school.ziping-structure.v1"),
    })).rejects.toThrow(/casting-moment.*Liuyao/i);
    await expect(prepareInterpretation({
      system: "ziwei",
      canonicalResult: await canonicalZiweiProfile(),
      readingContract: castingMomentContract("ziwei.school.zhongzhou.v1"),
    })).rejects.toThrow(/casting-moment.*Liuyao/i);
    await expect(prepareInterpretation({
      system: "liuyao",
      canonicalResult: await canonicalLiuyaoReading(),
      readingContract: annualContract("liuyao.school.jingfang-zengshan.v1"),
    })).rejects.toThrow(/Liuyao.*casting-moment/i);
    await expect(prepareInterpretation({
      system: "liuyao",
      canonicalResult: await canonicalLiuyaoReading(),
      readingContract: castingMomentContract("liuyao.school.jingfang-zengshan.v1"),
    })).resolves.toMatchObject({ system: "liuyao" });
  });

  it("rejects the reviewer probes for namespace-valid Bazi and Ziwei hybrid canonical inputs", async () => {
    const bazi = structuredClone(await canonicalBaziProfile());
    bazi.dayMasterId = "common.stem.invented" as never;
    const ziwei = structuredClone(await canonicalZiweiProfile());
    ziwei.palaces[1]!.palaceId = ziwei.palaces[0]!.palaceId;

    await expect(prepareInterpretation({
      system: "bazi",
      canonicalResult: bazi,
      readingContract: natalContract("bazi.school.ziping-structure.v1"),
    })).rejects.toThrow(/canonical|day master/i);
    await expect(prepareInterpretation({
      system: "ziwei",
      canonicalResult: ziwei,
      readingContract: natalContract("ziwei.school.zhongzhou.v1"),
    })).rejects.toThrow(/unique palace/i);
  });

  it("rejects duplicate Ziwei occurrences before returning evidence or digests", async () => {
    const ziwei = structuredClone(await canonicalZiweiProfile());
    duplicateZiweiStar(ziwei, "ziwei.star.tan-lang");

    await expect(prepareInterpretation({
      system: "ziwei",
      canonicalResult: ziwei,
      readingContract: natalContract("ziwei.school.zhongzhou.v1"),
    })).rejects.toThrow(/star occurrence/i);
  });

  describe("binding an exact Bazi temporal result", () => {
    it("indexes matching non-natal occurrences and relation facts under their exact temporal layers", async () => {
      const natal = await canonicalBaziProfileWithTimezone();
      const target = { start: "2026", end: "2030", granularity: "annual" as const };
      const temporalResult = await matchingBaziTemporalResult(natal, target);

      const context = await prepareInterpretation({
        system: "bazi",
        canonicalResult: natal,
        temporalResult,
        readingContract: { ...natalContract("bazi.school.ziping-structure.v1"), targetPeriod: target },
      });

      const temporalEntries = context.evidenceIndex.filter(({ factPath }) => factPath.startsWith("temporal."));
      expect(temporalEntries.length).toBeGreaterThan(0);
      expect(temporalEntries.every(({ temporalLayer }) => temporalLayer !== "natal")).toBe(true);
      expect(temporalEntries.every(({ availability }) => availability === "available")).toBe(true);
      expect(new Set(temporalEntries.map(({ temporalLayer }) => temporalLayer))).toEqual(new Set(["long-cycle", "annual"]));
      // Temporal evidence never activates interpretation: each method's status stays exactly what
      // activation independently set (never derived from indexed temporal facts), and the
      // temporal layers stay marked unavailable for interpretation regardless of indexed facts.
      const expectedMethods = runtimeValidationManifest.methods.filter((method) => (
        method.system === "bazi" && method.schoolProfileId === "bazi.school.ziping-structure.v1" && notRelationshipCard(method)
      ));
      expect(context.methodPlan.map(({ status }) => status).sort())
        .toEqual(expectedMethods.map(({ state }) => state).sort());
      expect(context.temporalAvailability["long-cycle"]).toMatchObject({ available: false });
      expect(context.temporalAvailability.annual).toMatchObject({ available: false });
      expect(context.temporalAvailability.monthly).toMatchObject({ available: false });
      expect(context.temporalAvailability.daily).toMatchObject({ available: false });
    });

    it("requires a reading-contract target period before accepting a temporalResult", async () => {
      const natal = await canonicalBaziProfileWithTimezone();
      const temporalResult = await matchingBaziTemporalResult(natal);

      await expect(prepareInterpretation({
        system: "bazi",
        canonicalResult: natal,
        temporalResult,
        readingContract: natalContract("bazi.school.ziping-structure.v1"),
      })).rejects.toThrow(/target period/i);
    });

    it("accepts a legitimate temporal result under a reading contract for a different active Bazi school (calculation is school-invariant)", async () => {
      // Bazi's calculation convention is always `ziping-structure` (`canonical-adapter.ts` stamps
      // it on every natal profile regardless of the user's selected interpretation school), and
      // `BaziTemporalProfileV1.schoolProfileId` is copied straight from that same natal profile --
      // so a `strength-balancing` (or `climate-adjustment`) reading contract must be able to bind
      // the exact same temporal result a `ziping-structure` contract would, mirroring
      // `assertSchoolMatchesSystemAndCalculationConvention`'s existing Bazi exemption for the
      // natal path.
      const natal = await canonicalBaziProfileWithTimezone();
      const temporalResult = await matchingBaziTemporalResult(natal);

      const context = await prepareInterpretation({
        system: "bazi",
        canonicalResult: natal,
        temporalResult,
        readingContract: annualContract("bazi.school.strength-balancing.v1", "2026"),
      });

      expect(context.schoolProfile.id).toBe("bazi.school.strength-balancing.v1");
      const temporalEntries = context.evidenceIndex.filter(({ factPath }) => factPath.startsWith("temporal."));
      expect(temporalEntries.length).toBeGreaterThan(0);
      expect(temporalEntries.every(({ availability }) => availability === "available")).toBe(true);
    });

    it("rejects a temporal result whose school profile does not match the natal calculation's calculation-convention school", async () => {
      // The real rejection case: a temporal result stamped with a school different from what the
      // natal calculation actually used, regardless of what the reading contract requests. Every
      // real Bazi natal calculation always stamps `ziping-structure`, so any other (even
      // schema-valid) Bazi school string here is a genuine calculation-convention mismatch, not a
      // legitimate cross-school binding.
      const natal = await canonicalBaziProfileWithTimezone();
      const temporalResult = await matchingBaziTemporalResult(natal);
      const foreignSchoolTemporal = { ...temporalResult, schoolProfileId: "bazi.school.strength-balancing.v1" };

      await expect(prepareInterpretation({
        system: "bazi",
        canonicalResult: natal,
        temporalResult: foreignSchoolTemporal,
        readingContract: annualContract("bazi.school.ziping-structure.v1", "2026"),
      })).rejects.toThrow(/calculation-convention school profile/i);
    });

    it("rejects a temporal result whose schema version does not match the oracle-approved compatibility manifest", async () => {
      const natal = await canonicalBaziProfileWithTimezone();
      const temporalResult = await matchingBaziTemporalResult(natal);
      const staleVersion = { ...temporalResult, schemaVersion: "omds.bazi-temporal-profile.v0" };

      await expect(prepareInterpretation({
        system: "bazi",
        canonicalResult: natal,
        temporalResult: staleVersion,
        readingContract: annualContract("bazi.school.ziping-structure.v1", "2026"),
      })).rejects.toThrow(/schema version.*compatibility manifest/i);
    });

    it("rejects a temporal result whose time basis does not match the natal calculation", async () => {
      const natal = await canonicalBaziProfileWithTimezone();
      const mismatched = await calculateBaziTemporalProfile({
        natal,
        birthInstant: (natal.display as any).input.timeAudit.utcInstant,
        gender: TEMPORAL_BIRTH.gender,
        timezone: TEMPORAL_BIRTH.timezone,
        dayBoundaryConvention: "civil-midnight",
        timeBasis: "apparent-solar",
        target: { start: "2026", end: "2026", granularity: "annual" },
      });

      await expect(prepareInterpretation({
        system: "bazi",
        canonicalResult: natal,
        temporalResult: mismatched,
        readingContract: annualContract("bazi.school.ziping-structure.v1", "2026"),
      })).rejects.toThrow(/time basis/i);
    });

    it("rejects a temporal result whose target period does not match the reading contract", async () => {
      const natal = await canonicalBaziProfileWithTimezone();
      const temporalResult = await matchingBaziTemporalResult(natal, { start: "2027", end: "2027", granularity: "annual" });

      await expect(prepareInterpretation({
        system: "bazi",
        canonicalResult: natal,
        temporalResult,
        readingContract: annualContract("bazi.school.ziping-structure.v1", "2026"),
      })).rejects.toThrow(/target period/i);
    });

    it("rejects a temporal result computed against a different natal calculation (digest mismatch)", async () => {
      const natal = await canonicalBaziProfileWithTimezone();
      const otherNatal = (await new BaziCalculator().calculate({
        system: "bazi",
        birth: { ...TEMPORAL_BIRTH, birthDate: "1991-09-01" },
      })) as BaziProfile;
      const temporalFromOtherNatal = await matchingBaziTemporalResult(otherNatal);

      await expect(prepareInterpretation({
        system: "bazi",
        canonicalResult: natal,
        temporalResult: temporalFromOtherNatal,
        readingContract: annualContract("bazi.school.ziping-structure.v1", "2026"),
      })).rejects.toThrow(/natal calculation digest/i);
    });

    it("rejects a malformed temporal result shape instead of silently ignoring it", async () => {
      const natal = await canonicalBaziProfileWithTimezone();

      await expect(prepareInterpretation({
        system: "bazi",
        canonicalResult: natal,
        temporalResult: { schemaVersion: "omds.bazi-temporal-profile.v1" },
        readingContract: annualContract("bazi.school.ziping-structure.v1", "2026"),
      })).rejects.toThrow();
    });

    it("produces a stable, digest-affecting binding: identical temporal input yields identical preparedContextDigest, and differs from omitting it", async () => {
      const natal = await canonicalBaziProfileWithTimezone();
      const target = { start: "2026", end: "2026", granularity: "annual" as const };
      const temporalResult = await matchingBaziTemporalResult(natal, target);
      const contract = annualContract("bazi.school.ziping-structure.v1", "2026");

      const [withTemporalFirst, withTemporalSecond, withoutTemporal] = await Promise.all([
        prepareInterpretation({ system: "bazi", canonicalResult: natal, temporalResult, readingContract: contract }),
        prepareInterpretation({ system: "bazi", canonicalResult: natal, temporalResult, readingContract: contract }),
        prepareInterpretation({ system: "bazi", canonicalResult: natal, readingContract: contract }),
      ]);

      expect(withTemporalFirst.preparedContextDigest).toBe(withTemporalSecond.preparedContextDigest);
      expect(withTemporalFirst.preparedContextDigest).not.toBe(withoutTemporal.preparedContextDigest);
      expect(withTemporalFirst.calculationDigest).toBe(withoutTemporal.calculationDigest);
      expect(withTemporalFirst.calculationDigest).toBe(await calculationDigest(natal));
    });
  });

  describe("binding an exact Ziwei temporal result", () => {
    it("indexes matching non-natal occurrences and relation facts under their exact temporal layers", async () => {
      const natal = await canonicalZiweiProfileWithTimezone();
      const target = { start: "2026", end: "2026", granularity: "annual" as const };
      const temporalResult = await matchingZiweiTemporalResult(natal, target);

      const context = await prepareInterpretation({
        system: "ziwei",
        canonicalResult: natal,
        temporalResult,
        readingContract: annualContract("ziwei.school.zhongzhou.v1", "2026"),
      });

      const temporalEntries = context.evidenceIndex.filter(({ factPath }) => factPath.startsWith("temporal."));
      expect(temporalEntries.length).toBeGreaterThan(0);
      expect(temporalEntries.every(({ temporalLayer }) => temporalLayer !== "natal")).toBe(true);
      expect(temporalEntries.every(({ availability }) => availability === "available")).toBe(true);
      expect(new Set(temporalEntries.map(({ temporalLayer }) => temporalLayer))).toEqual(new Set(["long-cycle", "annual"]));
      // Temporal evidence never activates interpretation: each method's status stays exactly what
      // activation independently set (never derived from indexed temporal facts), and the
      // temporal layers stay marked unavailable for interpretation regardless of indexed facts.
      const expectedMethods = runtimeValidationManifest.methods.filter((method) => (
        method.system === "ziwei" && method.schoolProfileId === "ziwei.school.zhongzhou.v1" && notRelationshipCard(method)
      ));
      expect(context.methodPlan.map(({ status }) => status).sort())
        .toEqual(expectedMethods.map(({ state }) => state).sort());
      // With a bound Ziwei temporal result, an active ziwei.temporal schema and an active card per
      // layer, the decade window and the annual layer open; monthly/daily stay unavailable.
      expect(context.temporalAvailability["long-cycle"]).toMatchObject({ available: true, reason: null });
      expect(context.temporalAvailability.annual).toMatchObject({ available: true, reason: null });
      expect(context.temporalAvailability.monthly).toMatchObject({ available: false });
      expect(context.temporalAvailability.daily).toMatchObject({ available: false });
    });

    it("keeps annual unavailable when the bound temporal result targets a month (no annual occurrence)", async () => {
      const natal = await canonicalZiweiProfileWithTimezone();
      const target = { start: "2026-06", end: "2026-06", granularity: "monthly" as const };
      const temporalResult = await matchingZiweiTemporalResult(natal, target as never);

      const context = await prepareInterpretation({
        system: "ziwei",
        canonicalResult: natal,
        temporalResult,
        readingContract: { ...natalContract("ziwei.school.zhongzhou.v1"), targetPeriod: target },
      });

      expect(context.temporalAvailability["long-cycle"]).toMatchObject({ available: true, reason: null });
      expect(context.temporalAvailability.annual).toMatchObject({ available: false });
      expect(context.temporalAvailability.monthly).toMatchObject({ available: false });
      expect(context.temporalAvailability.daily).toMatchObject({ available: false });
    });

    it("opens neither long-cycle nor annual without a bound temporalResult", async () => {
      const natal = await canonicalZiweiProfileWithTimezone();
      const context = await prepareInterpretation({
        system: "ziwei",
        canonicalResult: natal,
        readingContract: annualContract("ziwei.school.zhongzhou.v1", "2026"),
      });

      expect(context.temporalAvailability["long-cycle"]).toMatchObject({ available: false });
      expect(context.temporalAvailability.annual).toMatchObject({ available: false });
    });

    it("requires a reading-contract target period before accepting a temporalResult", async () => {
      const natal = await canonicalZiweiProfileWithTimezone();
      const temporalResult = await matchingZiweiTemporalResult(natal);

      await expect(prepareInterpretation({
        system: "ziwei",
        canonicalResult: natal,
        temporalResult,
        readingContract: natalContract("ziwei.school.zhongzhou.v1"),
      })).rejects.toThrow(/target period/i);
    });

    it("rejects a temporal result stamped with a foreign school (Ziwei has only one active school, so the schema itself pins it)", async () => {
      // Ziwei has only one active school (`ziwei.school.zhongzhou.v1`), and
      // `ziwei-temporal-profile.schema.json` pins `schoolProfileId` as a JSON Schema `const` on
      // that one value -- so a foreign school string is already rejected by
      // `parseZiweiTemporalProfile`'s shape parse before `bindZiweiTemporalResult`'s own
      // `temporal.schoolProfileId !== contract.schoolProfileId` check ever runs. That check still
      // exists as defense in depth (unlike Bazi, which genuinely needs a calculation-convention
      // exemption here because it has three schools sharing one calculation-convention school),
      // but is unreachable for any *schema-valid* Ziwei temporal result today.
      const natal = await canonicalZiweiProfileWithTimezone();
      const temporalResult = await matchingZiweiTemporalResult(natal);
      const foreignSchoolTemporal = { ...temporalResult, schoolProfileId: "bazi.school.strength-balancing.v1" };

      await expect(prepareInterpretation({
        system: "ziwei",
        canonicalResult: natal,
        temporalResult: foreignSchoolTemporal,
        readingContract: annualContract("ziwei.school.zhongzhou.v1", "2026"),
      })).rejects.toThrow(/school/i);
    });

    it("rejects a temporal result whose schema version does not match the oracle-approved compatibility manifest", async () => {
      const natal = await canonicalZiweiProfileWithTimezone();
      const temporalResult = await matchingZiweiTemporalResult(natal);
      const staleVersion = { ...temporalResult, schemaVersion: "omds.ziwei-temporal-profile.v0" };

      await expect(prepareInterpretation({
        system: "ziwei",
        canonicalResult: natal,
        temporalResult: staleVersion,
        readingContract: annualContract("ziwei.school.zhongzhou.v1", "2026"),
      })).rejects.toThrow(/schema version.*compatibility manifest/i);
    });

    it("rejects a temporal result whose time basis does not match the natal calculation", async () => {
      const natal = await canonicalZiweiProfileWithTimezone();
      const civil = resolveBirthCivilDateTime(ZIWEI_TEMPORAL_BIRTH);
      const audit = normalizeSolarTime({ civilDateTime: civil, timezone: ZIWEI_TEMPORAL_BIRTH.timezone, timeBasis: "civil" });
      const mismatched = await calculateZiweiTemporalProfile({
        natal,
        birthInstant: correctedInstant(audit, ZIWEI_TEMPORAL_BIRTH.timezone),
        gender: ZIWEI_TEMPORAL_BIRTH.gender,
        timezone: ZIWEI_TEMPORAL_BIRTH.timezone,
        dayBoundaryConvention: "civil-midnight",
        timeBasis: "apparent-solar",
        fiveElementBureau: 5,
        longCycleDirection: "forward",
        target: { start: "2026", end: "2026", granularity: "annual" },
      });

      await expect(prepareInterpretation({
        system: "ziwei",
        canonicalResult: natal,
        temporalResult: mismatched,
        readingContract: annualContract("ziwei.school.zhongzhou.v1", "2026"),
      })).rejects.toThrow(/time basis/i);
    });

    it("rejects a temporal result whose target period does not match the reading contract", async () => {
      const natal = await canonicalZiweiProfileWithTimezone();
      const temporalResult = await matchingZiweiTemporalResult(natal, { start: "2027", end: "2027", granularity: "annual" });

      await expect(prepareInterpretation({
        system: "ziwei",
        canonicalResult: natal,
        temporalResult,
        readingContract: annualContract("ziwei.school.zhongzhou.v1", "2026"),
      })).rejects.toThrow(/target period/i);
    });

    it("rejects a temporal result computed against a different natal calculation (digest mismatch)", async () => {
      const natal = await canonicalZiweiProfileWithTimezone();
      const otherNatal = (await new ZiweiCalculator().calculate({
        system: "ziwei",
        birth: { ...ZIWEI_TEMPORAL_BIRTH, birthDate: "1985-05-05" },
      })) as ZiweiProfile;
      const civil = resolveBirthCivilDateTime({ ...ZIWEI_TEMPORAL_BIRTH, birthDate: "1985-05-05" });
      const audit = normalizeSolarTime({ civilDateTime: civil, timezone: ZIWEI_TEMPORAL_BIRTH.timezone, timeBasis: "civil" });
      const temporalFromOtherNatal = await calculateZiweiTemporalProfile({
        natal: otherNatal,
        birthInstant: correctedInstant(audit, ZIWEI_TEMPORAL_BIRTH.timezone),
        gender: ZIWEI_TEMPORAL_BIRTH.gender,
        timezone: ZIWEI_TEMPORAL_BIRTH.timezone,
        dayBoundaryConvention: "civil-midnight",
        timeBasis: "civil",
        fiveElementBureau: 5,
        longCycleDirection: "forward",
        target: { start: "2026", end: "2026", granularity: "annual" },
      });

      await expect(prepareInterpretation({
        system: "ziwei",
        canonicalResult: natal,
        temporalResult: temporalFromOtherNatal,
        readingContract: annualContract("ziwei.school.zhongzhou.v1", "2026"),
      })).rejects.toThrow(/natal calculation digest/i);
    });

    it("rejects a malformed temporal result shape instead of silently ignoring it", async () => {
      const natal = await canonicalZiweiProfileWithTimezone();

      await expect(prepareInterpretation({
        system: "ziwei",
        canonicalResult: natal,
        temporalResult: { schemaVersion: "omds.ziwei-temporal-profile.v1" },
        readingContract: annualContract("ziwei.school.zhongzhou.v1", "2026"),
      })).rejects.toThrow();
    });

    it("produces a stable, digest-affecting binding: identical temporal input yields identical preparedContextDigest, and differs from omitting it", async () => {
      const natal = await canonicalZiweiProfileWithTimezone();
      const target = { start: "2026", end: "2026", granularity: "annual" as const };
      const temporalResult = await matchingZiweiTemporalResult(natal, target);
      const contract = annualContract("ziwei.school.zhongzhou.v1", "2026");

      const [withTemporalFirst, withTemporalSecond, withoutTemporal] = await Promise.all([
        prepareInterpretation({ system: "ziwei", canonicalResult: natal, temporalResult, readingContract: contract }),
        prepareInterpretation({ system: "ziwei", canonicalResult: natal, temporalResult, readingContract: contract }),
        prepareInterpretation({ system: "ziwei", canonicalResult: natal, readingContract: contract }),
      ]);

      expect(withTemporalFirst.preparedContextDigest).toBe(withTemporalSecond.preparedContextDigest);
      expect(withTemporalFirst.preparedContextDigest).not.toBe(withoutTemporal.preparedContextDigest);
      expect(withTemporalFirst.calculationDigest).toBe(withoutTemporal.calculationDigest);
      expect(withTemporalFirst.calculationDigest).toBe(await calculationDigest(natal));
    });
  });
});

describe("attribution matches in the prepared context", () => {
  const id = (value: string) => value as CanonicalId;
  const record = (attributionId: string, methodCardId: string, tenGod: string, pillar: "year" | "month"): AttributionRecord => ({
    id: id(attributionId),
    topic: "career",
    schoolProfileId: id(methodCardId === "bazi.method.strength-balancing.v1"
      ? "bazi.school.strength-balancing.v1"
      : "bazi.school.ziping-structure.v1"),
    methodCardId: id(methodCardId),
    claimRuleId: id("bazi.claim-rule.test.v1"),
    subject: { kind: "ten-god-exposed", tenGodId: id(tenGod), pillar, visibility: "stem" },
    attributionText: "Test attribution.",
    sources: [{ sourceId: "source-a", locator: "a", quote: "qa" }],
    concordance: "agree",
    counterChecks: [],
    reviews: [],
  });
  const activeCardRecords = [record("bazi.attribution.year-officer.v1", "bazi.method.strength-balancing.v1", "bazi.ten-god.direct-officer", "year")];
  // Task 9 activated ziping-structure; climate-adjustment is a Bazi card that is still `unavailable`.
  const inactiveCardRecords = [record("bazi.attribution.year-officer.v1", "bazi.method.climate-adjustment.v1", "bazi.ten-god.direct-officer", "year")];
  const strength = "bazi.school.strength-balancing.v1";
  const prepare = async (attributionRecords?: readonly AttributionRecord[], schoolProfileId = strength) => {
    const { bazi } = await buildCareerFixtures();
    return prepareInterpretation({
      system: "bazi",
      canonicalResult: bazi,
      readingContract: natalContract(schoolProfileId),
      ...(attributionRecords === undefined ? {} : { attributionRecords }),
    });
  };

  // The shipped registry is empty: both single-source records went back to staging after the body-tier blind review
  // (2026-10-08), so no attribution reaches the model from the real catalog.
  it("ships an empty attribution registry", () => {
    expect(attributionCatalogData.records).toEqual([]);
  });

  it("carries no real-catalog match under a school whose plan lacks the owning card", async () => {
    expect((await prepare()).attributionMatches).toEqual([]);
  });

  // bazi.method.career-attribution.v1 stays active in the ziping-structure plan with an empty catalog:
  // no match is carried, yet the AI-review limitation is still added last, exactly once (spec §4.3).
  it("plans the active career-attribution card, carries no real-catalog match and still adds the AI-review limitation", async () => {
    const context = await prepare(undefined, "bazi.school.ziping-structure.v1");
    const career = context.methodPlan.find(({ methodCardId }) => methodCardId === "bazi.method.career-attribution.v1");
    expect(career?.status).toBe("active");
    expect(career?.prerequisites.every(({ satisfied }) => satisfied)).toBe(true);
    expect(context.attributionMatches).toEqual([]);
    expect(context.reportScaffold.limitations.at(-1)).toBe(ATTRIBUTION_REVIEW_LIMITATION.en);
    expect(context.reportScaffold.limitations.filter((line) => line === ATTRIBUTION_REVIEW_LIMITATION.en)).toHaveLength(1);
  });

  // Final review I1a: an injected record on the flagged card yields the full enriched match.
  it("carries the reviewed text, counter checks and named sources of an injected record on the flagged card", async () => {
    const { bazi } = await buildCareerFixtures();
    const injected: AttributionRecord = {
      ...record("bazi.attribution.injected-eating-god.v1", "bazi.method.career-attribution.v1", "bazi.ten-god.eating-god", "month"),
      claimRuleId: id("bazi.claim.career-attribution.v1"),
      attributionText: "Theo 《測書》, injected text.",
      counterChecks: ["Injected counter check."],
      sources: [
        { sourceId: "test-classic", locator: "a", quote: "qa" },
        { sourceId: "test-classic", locator: "b", quote: "qb" },
      ],
    };
    const context = await prepareInterpretation({
      system: "bazi",
      canonicalResult: bazi,
      readingContract: natalContract("bazi.school.ziping-structure.v1"),
      attributionRecords: [injected],
      attributionSources: { "test-classic": { title: "測書", citeAs: ["測書", "Trac Thu"], lineageGroup: "test" } },
    });
    expect(context.attributionMatches).toEqual([{
      attributionId: "bazi.attribution.injected-eating-god.v1",
      methodCardId: "bazi.method.career-attribution.v1",
      claimRuleId: "bazi.claim.career-attribution.v1",
      concordance: "agree",
      temporalLayer: "natal",
      evidenceIds: ["bazi:pillars[1].tenGodIds[0]:bazi.ten-god.eating-god"],
      sourceIds: ["test-classic"],
      sources: [{ sourceId: "test-classic", citeAs: ["測書", "Trac Thu"] }],
      attributionText: "Theo 《測書》, injected text.",
      counterChecks: ["Injected counter check."],
    }]);
  });

  it("keeps only matches whose owning card is active in the computed plan (I6)", async () => {
    const zipingCard = record("bazi.attribution.ziping-officer.v1", "bazi.method.career-attribution.v1", "bazi.ten-god.direct-officer", "year");
    const strengthCard = activeCardRecords[0]!;
    const climateCard = inactiveCardRecords[0]!;
    const records = [zipingCard, strengthCard, climateCard];
    const underStrength = await prepare(records);
    expect(underStrength.attributionMatches.map(({ attributionId }) => attributionId)).toEqual([strengthCard.id]);
    const underZiping = await prepare(records, "bazi.school.ziping-structure.v1");
    expect(underZiping.attributionMatches.map(({ attributionId }) => attributionId)).toEqual([zipingCard.id]);
    // climate-adjustment's card is in its own plan but not active there.
    const underClimate = await prepare(records, "bazi.school.climate-adjustment.v1");
    expect(underClimate.methodPlan.find(({ methodCardId }) => methodCardId === climateCard.methodCardId)?.status).not.toBe("active");
    expect(underClimate.attributionMatches).toEqual([]);
  });

  it("carries exactly what the matcher returns for the injected records", async () => {
    const records = [...activeCardRecords, record("bazi.attribution.month-eating.v1", "bazi.method.strength-balancing.v1", "bazi.ten-god.eating-god", "month")];
    const { bazi } = await buildCareerFixtures();
    const context = await prepare(records);
    const expected = matchAttributions({ system: "bazi", canonical: bazi, evidenceIndex: buildEvidenceIndex("bazi", bazi), records });
    expect(expected).toHaveLength(2);
    expect(context.attributionMatches).toEqual(expected);
  });

  it("never matches records for Liuyao", async () => {
    const context = await prepareInterpretation({
      system: "liuyao",
      canonicalResult: await canonicalLiuyaoReading(),
      readingContract: castingMomentContract("liuyao.school.jingfang-zengshan.v1"),
      attributionRecords: activeCardRecords,
    });
    expect(context.attributionMatches).toEqual([]);
  });

  it("changes preparedContextDigest when the matches change", async () => {
    const [none, one, two] = await Promise.all([
      prepare([]),
      prepare(activeCardRecords),
      prepare([...activeCardRecords, record("bazi.attribution.month-eating.v1", "bazi.method.strength-balancing.v1", "bazi.ten-god.eating-god", "month")]),
    ]);
    expect(new Set([none, one, two].map((context) => context.preparedContextDigest)).size).toBe(3);
    expect((await prepare(activeCardRecords)).preparedContextDigest).toBe(one.preparedContextDigest);
  });

  // Final review I4: the limitation is keyed by the reading language and triggered by an ACTIVE card
  // flagged attributionCatalog in the plan, never by catalog contents (spec §4.3: always present).
  it("adds the language-keyed AI-review limitation last whenever an active flagged card is planned", async () => {
    const ziping = "bazi.school.ziping-structure.v1";
    for (const records of [[], activeCardRecords] as const) {
      const english = await prepare(records, ziping);
      expect(english.reportScaffold.limitations.at(-1)).toBe(ATTRIBUTION_REVIEW_LIMITATION.en);
      expect(english.reportScaffold.limitations.filter((line) => line === ATTRIBUTION_REVIEW_LIMITATION.en)).toHaveLength(1);
      expect(english.reportScaffold.limitations).not.toContain(ATTRIBUTION_REVIEW_LIMITATION.vi);
    }
    const { bazi } = await buildCareerFixtures();
    const vietnamese = await prepareInterpretation({
      system: "bazi",
      canonicalResult: bazi,
      readingContract: { ...natalContract(ziping, ["life"]), language: "vi" },
      attributionRecords: [],
    });
    expect(vietnamese.reportScaffold.limitations.at(-1)).toBe(ATTRIBUTION_REVIEW_LIMITATION.vi);
    expect(vietnamese.reportScaffold.limitations).not.toContain(ATTRIBUTION_REVIEW_LIMITATION.en);

    // No flagged card in the strength-balancing or climate-adjustment plans: no limitation, even
    // when records exist for an active card of that plan.
    expect((await prepare(activeCardRecords)).reportScaffold.limitations).not.toContain(ATTRIBUTION_REVIEW_LIMITATION.en);
    expect((await prepare(inactiveCardRecords, "bazi.school.climate-adjustment.v1")).reportScaffold.limitations)
      .not.toContain(ATTRIBUTION_REVIEW_LIMITATION.en);
  });

  // Decisions D8/D12 (R4): a relationship reading never carries the line for the career card alone.
  it("omits the AI-review limitation for a relationship reading without any attribution match", async () => {
    const ziping = "bazi.school.ziping-structure.v1";
    const { bazi } = await buildCareerFixtures();
    for (const language of ["vi", "en"] as const) {
      const context = await prepareInterpretation({
        system: "bazi",
        canonicalResult: bazi,
        readingContract: { ...natalContract(ziping, ["relationship"]), language, commonDomain: "relationship_partnership" },
        attributionRecords: [],
      });
      expect(context.methodPlan.some(({ methodCardId, status }) => methodCardId === "bazi.method.career-attribution.v1" && status === "active")).toBe(true);
      expect(context.attributionMatches).toEqual([]);
      expect(context.reportScaffold.limitations).not.toContain(ATTRIBUTION_REVIEW_LIMITATION[language]);
      const career = await prepareInterpretation({
        system: "bazi",
        canonicalResult: bazi,
        readingContract: { ...natalContract(ziping, ["career"]), language, commonDomain: "career_authority" },
        attributionRecords: [],
      });
      expect(career.reportScaffold.limitations).toContain(ATTRIBUTION_REVIEW_LIMITATION[language]);
    }
  });

  it("does not add the limitation when the flagged card is planned but not active", async () => {
    const { buildReportScaffold } = await import("../../src/interpretation/runtime/report-scaffold.js");
    const context = await prepare([], "bazi.school.ziping-structure.v1");
    const header = {
      calculationDigest: context.calculationDigest,
      calculationSchemaVersion: context.calculationSchemaVersion,
      system: "bazi" as const,
      schoolProfileId: context.schoolProfile.id,
      inputConfidence: "D" as const,
      readingContract: context.readingContract,
      temporalAvailability: context.temporalAvailability,
    };
    // Relationship attribution Task 7 made bazi.method.relationship-attribution.v1 a second flagged Bazi card.
    const flagged = new Set(["bazi.method.career-attribution.v1", "bazi.method.relationship-attribution.v1"]);
    const disputed = context.methodPlan.map((entry) => (
      flagged.has(entry.methodCardId) ? { ...entry, status: "disputed" as const } : entry
    ));
    expect(buildReportScaffold(header, context.methodPlan).limitations).toContain(ATTRIBUTION_REVIEW_LIMITATION.en);
    expect(buildReportScaffold(header, disputed).limitations).not.toContain(ATTRIBUTION_REVIEW_LIMITATION.en);
  });

  it("adds the mandatory domain limitation to a Ziwei scaffold only when commonDomain is set", async () => {
    const canonicalResult = await canonicalZiweiProfile();
    const base = { ...natalContract("ziwei.school.zhongzhou.v1", ["health"]), language: "vi" as const };
    const plain = await prepareInterpretation({ system: "ziwei", canonicalResult, readingContract: base });
    const health = await prepareInterpretation({
      system: "ziwei",
      canonicalResult,
      readingContract: { ...base, commonDomain: "health_vitality" },
    });
    const healthLine = "Chỉ liệt kê dữ kiện đã tính; không đánh giá sức khỏe, bệnh tật, hồi phục hay thời điểm, và không thay thế ý kiến của bác sĩ.";

    expect(health.reportScaffold.limitations).toContain(healthLine);
    expect(plain.reportScaffold.limitations).not.toContain(healthLine);
    expect(health.reportScaffold.limitations.slice(0, plain.reportScaffold.limitations.length))
      .toEqual(plain.reportScaffold.limitations);
  });
});

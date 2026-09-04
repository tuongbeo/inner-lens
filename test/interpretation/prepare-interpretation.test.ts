import { describe, expect, it } from "vitest";

import { BaziCalculator } from "../../src/calculators/bazi-calculator.js";
import type { BaziProfile } from "../../src/calculators/bazi/types.js";
import { calculateBaziTemporalProfile } from "../../src/calculators/bazi/temporal-calculator.js";
import { LiuyaoCalculator } from "../../src/calculators/liuyao-calculator.js";
import { ZiweiCalculator } from "../../src/calculators/ziwei-calculator.js";
import { calculationDigest } from "../../src/interpretation/runtime/calculation-digest.js";
import { buildEvidenceIndex } from "../../src/interpretation/runtime/evidence-index.js";
import { prepareInterpretation } from "../../src/interpretation/runtime/prepare-interpretation.js";
import { runtimeValidationManifest } from "../../src/standards/generated/runtime-validation-manifest.js";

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
        .sort((left, right) => left.order - right.order);
      expect(context.schoolProfile.id).toBe(schoolProfileId);
      expect(context.readingContract.schoolProfileId).toBe(schoolProfileId);
      expect(context.reportScaffold.schoolProfileIds).toEqual([schoolProfileId]);
      expect(context.reportScaffold.readingContract.schoolProfileId).toBe(schoolProfileId);
      expect(context.methodPlan.map(({ methodCardId }) => methodCardId)).toEqual(expectedMethods.map(({ id }) => id));
      expect(context.methodPlan.every(({ status }) => status === "unavailable")).toBe(true);
      expect(context.reportScaffold).toMatchObject({
        structuralDiagnosis: [],
        domainAnalysis: [],
        timeline: [],
        scenarios: [],
        recommendations: [],
      });
      expect(context.reportScaffold.limitations).toEqual(expect.arrayContaining(
        expectedMethods.map(({ id }) => `Method ${id} is unavailable.`),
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

  it("keeps every current production method unavailable and builds an empty limitations-only v2 scaffold", async () => {
    const context = await prepareInterpretation({
      system: "liuyao",
      canonicalResult: await canonicalLiuyaoReading(),
      readingContract: natalContract("liuyao.school.jingfang-zengshan.v1", ["question"]),
    });

    expect(context.methodPlan.every(({ status }) => status === "unavailable")).toBe(true);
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
    expect(context.reportScaffold.limitations.join(" ")).toMatch(/unavailable/i);
    expect(JSON.stringify(context.reportScaffold)).not.toMatch(/suggested finding|traditional|source narrative/i);
  });

  it("keeps Ziwei timing unavailable even when supplied a shape-valid temporal envelope", async () => {
    const context = await prepareInterpretation({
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
      // Temporal evidence never activates interpretation: methods stay unavailable and the
      // temporal layers stay marked unavailable for interpretation regardless of indexed facts.
      expect(context.methodPlan.every(({ status }) => status === "unavailable")).toBe(true);
      expect(context.temporalAvailability["long-cycle"]).toMatchObject({ available: false });
      expect(context.temporalAvailability.annual).toMatchObject({ available: false });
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
});

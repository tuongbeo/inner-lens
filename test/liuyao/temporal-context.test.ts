import { describe, expect, it } from "vitest";

import { LiuyaoCalculator } from "../../src/calculators/liuyao-calculator.js";
import { validateLiuyaoReading } from "../../src/calculators/liuyao/runtime-contract.js";
import { normalizeQuestionHorizon, parseLiuyaoTemporalContext } from "../../src/calculators/liuyao/temporal-context.js";
import type { LiuyaoReading } from "../../src/calculators/liuyao/types.js";

async function timedLiuyaoFixture(): Promise<LiuyaoReading> {
  return new LiuyaoCalculator().calculate({
    system: "liuyao",
    liuyao: {
      lines: [7, 7, 7, 7, 7, 7],
      question: "Should I take this new job offer?",
      castAt: "2026-06-29T14:30:00+08:00",
      timezone: "Asia/Shanghai",
      timeBasis: "civil",
      timeHorizon: "within 3 months",
    },
  });
}

async function timelessLiuyaoFixture(): Promise<LiuyaoReading> {
  return new LiuyaoCalculator().calculate({
    system: "liuyao",
    liuyao: {
      lines: [7, 7, 7, 7, 7, 7],
      question: "Should I take this new job offer?",
    },
  });
}

describe("Liuyao temporal context", () => {
  it("binds a timed cast to one confirmed question horizon", async () => {
    const result = await timedLiuyaoFixture();
    expect(result.temporalContext).toMatchObject({
      schemaVersion: "omds.liuyao-temporal-context.v1",
      granularity: "casting-moment",
      questionHorizon: "within-three-months",
    });
  });

  it("keeps time-dependent facts absent for a timeless manual chart", async () => {
    expect((await timelessLiuyaoFixture()).temporalContext).toMatchObject({
      castingInstant: null,
      monthPillar: null,
      dayPillar: null,
    });
  });

  it("includes casting instant, time basis, timezone, effective traditional date, canonical pillars, Six Spirits, and void branches for a timed cast", async () => {
    const result = await timedLiuyaoFixture();
    expect(result.temporalContext).toMatchObject({
      castingInstant: "2026-06-29T14:30:00+08:00",
      timeBasis: "civil",
      timezone: "Asia/Shanghai",
      effectiveTraditionalDate: "2026-06-29",
      monthPillar: { stemId: "common.stem.jia", branchId: "common.branch.wu" },
      dayPillar: { stemId: "common.stem.jia", branchId: "common.branch.xu" },
      voidBranchIds: ["common.branch.shen", "common.branch.you"],
    });
    expect(result.temporalContext.sixSpirits).toHaveLength(6);
    expect(result.temporalContext.sixSpirits).toEqual(result.lines.map((line) => line.spiritId));
    expect(result.temporalContext.strengthStateProvenance.length).toBeGreaterThan(0);
  });

  it("keeps time basis, timezone, Six Spirits, void branches, and strength-state provenance null/empty for a timeless chart", async () => {
    const result = await timelessLiuyaoFixture();
    expect(result.temporalContext).toMatchObject({
      timeBasis: null,
      timezone: null,
      effectiveTraditionalDate: null,
      sixSpirits: null,
      voidBranchIds: null,
      questionHorizon: "unspecified",
    });
    expect(result.temporalContext.strengthStateProvenance).toEqual([]);
  });

  it("never emits a future natal-style month/day pillar overlay from the question horizon", async () => {
    const shortHorizon = await new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: {
        lines: [7, 7, 7, 7, 7, 7],
        castAt: "2026-06-29T14:30:00+08:00",
        timezone: "Asia/Shanghai",
        timeHorizon: "this week",
      },
    });
    const longHorizon = await new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: {
        lines: [7, 7, 7, 7, 7, 7],
        castAt: "2026-06-29T14:30:00+08:00",
        timezone: "Asia/Shanghai",
        timeHorizon: "long term",
      },
    });

    // Same single casting instant: canonical pillars, Six Spirits, and void branches must stay
    // identical regardless of the stated horizon. Only the descriptive questionHorizon bucket
    // differs -- Liuyao never projects a forward natal-style pillar sequence from it.
    expect(shortHorizon.temporalContext.monthPillar).toEqual(longHorizon.temporalContext.monthPillar);
    expect(shortHorizon.temporalContext.dayPillar).toEqual(longHorizon.temporalContext.dayPillar);
    expect(shortHorizon.temporalContext.sixSpirits).toEqual(longHorizon.temporalContext.sixSpirits);
    expect(shortHorizon.temporalContext.voidBranchIds).toEqual(longHorizon.temporalContext.voidBranchIds);
    expect(shortHorizon.temporalContext.questionHorizon).toBe("within-one-week");
    expect(longHorizon.temporalContext.questionHorizon).toBe("beyond-one-year");
    expect(shortHorizon.temporalContext).not.toHaveProperty("futureMonthPillar");
    expect(shortHorizon.temporalContext).not.toHaveProperty("futureDayPillar");
    expect(shortHorizon.temporalContext).not.toHaveProperty("horizonProjection");
    expect(Object.keys(shortHorizon.temporalContext).sort()).toEqual(Object.keys(longHorizon.temporalContext).sort());
  });

  it("rolls effectiveTraditionalDate forward with dayPillar for a late-Zi (23:00-23:59) cast", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: {
        lines: [7, 7, 7, 7, 7, 7],
        castAt: "2026-06-29T23:00:00+08:00",
        timezone: "Asia/Shanghai",
      },
    });

    // ganzhi.ts rolls late-Zi hours to the next traditional day when deriving the day pillar, so
    // effectiveTraditionalDate must agree with that -- not with the plain civil calendar date.
    expect(result.temporalContext.dayPillar).toEqual({ stemId: "common.stem.yi", branchId: "common.branch.hai" });
    expect(result.temporalContext.effectiveTraditionalDate).toBe("2026-06-30");
  });

  it("normalizes question-horizon free text into the closed vocabulary deterministically", () => {
    expect(normalizeQuestionHorizon(undefined)).toBe("unspecified");
    expect(normalizeQuestionHorizon("")).toBe("unspecified");
    expect(normalizeQuestionHorizon("   ")).toBe("unspecified");
    expect(normalizeQuestionHorizon("today")).toBe("same-day");
    expect(normalizeQuestionHorizon("trong 1 tuần")).toBe("within-one-week");
    expect(normalizeQuestionHorizon("2 weeks")).toBe("within-one-month");
    expect(normalizeQuestionHorizon("this quarter")).toBe("within-three-months");
    expect(normalizeQuestionHorizon("next year")).toBe("within-one-year");
    expect(normalizeQuestionHorizon("long-term")).toBe("beyond-one-year");
    expect(normalizeQuestionHorizon("purple monkey dishwasher")).toBe("unspecified");
  });

  it("is validated live against standards/schemas/liuyao-temporal-context.schema.json, not an orphaned document", async () => {
    const timed = await timedLiuyaoFixture();
    const timeless = await timelessLiuyaoFixture();

    // The schema is the actual runtime validator (mirroring parseBaziTemporalProfile), so both
    // real shapes it produces must already satisfy it -- proving it is genuinely wired in, not
    // just checked-in documentation.
    expect(parseLiuyaoTemporalContext(timed.temporalContext)).toEqual(timed.temporalContext);
    expect(parseLiuyaoTemporalContext(timeless.temporalContext)).toEqual(timeless.temporalContext);

    expect(() => parseLiuyaoTemporalContext({ ...timed.temporalContext, granularity: "annual" })).toThrow(
      /Invalid Liuyao temporal context/,
    );
    expect(() => parseLiuyaoTemporalContext({ ...timed.temporalContext, extraField: true })).toThrow(
      /Invalid Liuyao temporal context/,
    );
    expect(() => parseLiuyaoTemporalContext({ ...timed.temporalContext, questionHorizon: "next-decade" })).toThrow(
      /Invalid Liuyao temporal context/,
    );
    expect(() => parseLiuyaoTemporalContext({ ...timed.temporalContext, monthPillar: { stemId: "common.stem.jia" } })).toThrow(
      /Invalid Liuyao temporal context/,
    );
    expect(() => parseLiuyaoTemporalContext({ ...timed.temporalContext, sixSpirits: ["liuyao.spirit.qinglong"] })).toThrow(
      /Invalid Liuyao temporal context/,
    );
  });

  it("rejects a temporal context tampered independently of the emitted Ganzhi context", async () => {
    const timed = await timedLiuyaoFixture();
    const mutatedMonth = structuredClone(timed);
    mutatedMonth.temporalContext.monthPillar = { ...mutatedMonth.temporalContext.dayPillar! };
    expect(() => validateLiuyaoReading(mutatedMonth)).toThrow();

    const mutatedVoid = structuredClone(timed);
    mutatedVoid.temporalContext.voidBranchIds = ["common.branch.zi", "common.branch.chou"] as typeof mutatedVoid.temporalContext.voidBranchIds;
    expect(() => validateLiuyaoReading(mutatedVoid)).toThrow();

    const mutatedProvenance = structuredClone(timed);
    mutatedProvenance.temporalContext.strengthStateProvenance = [];
    expect(() => validateLiuyaoReading(mutatedProvenance)).toThrow();

    const mutatedTimeless = structuredClone(await timelessLiuyaoFixture());
    mutatedTimeless.temporalContext.timeBasis = "civil";
    expect(() => validateLiuyaoReading(mutatedTimeless)).toThrow();
  });
});

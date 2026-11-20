import { describe, expect, it } from "vitest";

import { LiuyaoCalculator } from "../src/calculators/liuyao-calculator.js";
import { BaziCalculator } from "../src/calculators/bazi-calculator.js";
import { ZiweiCalculator } from "../src/calculators/ziwei-calculator.js";
import { InsightService } from "../src/core/insight-service.js";
import { buildCastingConfirmationPayload, encodeConfirmationToken, type BirthConfirmationPayload } from "../src/time/confirmation-token.js";
import { castLiuyaoWithRandom, calculateLiuyao } from "../src/tools/liuyao.js";
import { generateProfile } from "../src/tools/profile.js";
import {
  prepareInterpretationInputSchema,
  prepareInterpretationOutputSchema,
  prepareInterpretationTool,
  parsePrepareInterpretationInput,
} from "../src/tools/prepare-interpretation.js";

function questionContract() {
  return {
    requestType: "question" as const,
    domains: ["question"],
    targetPeriod: null,
    language: "en" as const,
    schoolProfileId: "liuyao.school.jingfang-zengshan.v1",
  };
}

async function canonicalLiuyaoResult() {
  return new LiuyaoCalculator().calculate({
    system: "liuyao",
    liuyao: { lines: [7, 8, 9, 7, 8, 6] },
  });
}

async function publicProfile(system: "bazi" | "ziwei") {
  const payload: BirthConfirmationPayload = {
    kind: "birth",
    system,
    birthDate: "1991-09-01",
    birthTime: "21:00",
    calendar: "gregorian",
    isLeapMonth: false,
    gender: "M",
    timezone: "Asia/Ho_Chi_Minh",
    longitude: undefined,
    timeBasis: "civil",
    dayBoundaryConvention: "civil-midnight",
    repeatedTimeDisambiguation: undefined,
    place: undefined,
    subjectName: undefined,
  };
  let canonicalResult: unknown;
  const calculator = {
    async calculate(request: Parameters<BaziCalculator["calculate"]>[0]) {
      canonicalResult = await (system === "bazi" ? new BaziCalculator() : new ZiweiCalculator()).calculate(request);
      return canonicalResult;
    },
  };
  const result = await generateProfile(
    new InsightService(calculator),
    { system, birthDate: payload.birthDate, birthTime: payload.birthTime, timezone: payload.timezone, gender: payload.gender, confirmationToken: encodeConfirmationToken(payload, Date.now()) },
  );
  return { result, canonicalResult };
}

function duplicateZiweiStar(profile: any, starId: string): void {
  const palace = profile.palaces.find(({ stars }: any) =>
    stars.some((star: any) => star.starId === starId));
  const star = palace?.stars.find((candidate: any) => candidate.starId === starId);
  if (palace === undefined || star === undefined) throw new Error(`Missing fixture star ${starId}`);
  palace.stars.push(structuredClone(star));
}

describe("prepare_interpretation tool", () => {
  it("returns the closed-world interpretation context in structuredContent", async () => {
    const result = await prepareInterpretationTool({
      system: "liuyao",
      canonicalResult: await canonicalLiuyaoResult(),
      readingContract: questionContract(),
    });

    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toMatchObject({
      schemaVersion: "omds.interpretation-context.v1",
      system: "liuyao",
    });
    expect(result.content[0]!.text).toContain("omds.interpretation-context.v1");
    expect(prepareInterpretationOutputSchema.safeParse(result.structuredContent).success).toBe(true);
    expect(prepareInterpretationOutputSchema.safeParse({
      ...result.structuredContent,
      unexpectedOutput: true,
    }).success).toBe(false);
  });

  it("accepts only an explicit, strict reading contract and record-shaped results", async () => {
    const canonicalResult = await canonicalLiuyaoResult();
    expect(prepareInterpretationInputSchema.safeParse({
      system: "liuyao",
      canonicalResult,
      readingContract: questionContract(),
    }).success).toBe(true);
    expect(prepareInterpretationInputSchema.safeParse({
      system: "liuyao",
      canonicalResult: [],
      readingContract: questionContract(),
    }).success).toBe(false);
    expect(prepareInterpretationInputSchema.safeParse({
      system: "liuyao",
      canonicalResult,
      readingContract: { ...questionContract(), unexpected: true },
    }).success).toBe(false);
  });

  it("uses the same system/target compatibility rule at the public tool boundary", async () => {
    const bazi = await publicProfile("bazi");
    const liuyao = await canonicalLiuyaoResult();
    const castingMoment = {
      start: "2026-09-01T10:00:00",
      end: "2026-09-01T10:00:00",
      granularity: "casting-moment" as const,
    };

    expect(() => parsePrepareInterpretationInput({
      system: "bazi",
      canonicalResult: bazi.canonicalResult,
      readingContract: { requestType: "natal", domains: ["career"], targetPeriod: castingMoment, language: "en", schoolProfileId: "bazi.school.ziping-structure.v1" },
    })).toThrow(/casting-moment.*Liuyao/i);
    expect(() => parsePrepareInterpretationInput({
      system: "liuyao",
      canonicalResult: liuyao,
      readingContract: { ...questionContract(), targetPeriod: { start: "2026", end: "2026", granularity: "annual" } },
    })).toThrow(/Liuyao.*casting-moment/i);
    await expect(prepareInterpretationTool({
      system: "bazi",
      canonicalResult: bazi.canonicalResult,
      readingContract: { requestType: "natal", domains: ["career"], targetPeriod: castingMoment, language: "en", schoolProfileId: "bazi.school.ziping-structure.v1" },
    })).resolves.toEqual({
      isError: true,
      content: [{ type: "text", text: "PREPARATION_UNAVAILABLE: Interpretation preparation is unavailable for this result." }],
    });
  });

  it("prepareInterpretationTool rejects route situation for a ziwei result", async () => {
    const { canonicalResult } = await publicProfile("ziwei");
    const input = {
      system: "ziwei",
      canonicalResult,
      readingContract: {
        requestType: "question", domains: ["career"], targetPeriod: null, language: "en",
        schoolProfileId: "ziwei.school.zhongzhou.v1", route: "situation",
      },
    };

    expect(() => parsePrepareInterpretationInput(input)).toThrow(/route situation requires liuyao/);
    await expect(prepareInterpretationTool(input)).resolves.toEqual({
      isError: true,
      content: [{ type: "text", text: "PREPARATION_UNAVAILABLE: Interpretation preparation is unavailable for this result." }],
    });
  });

  it("accepts route structure with commonDomain relationship_partnership for a ziwei result", async () => {
    const { canonicalResult } = await publicProfile("ziwei");
    const result = await prepareInterpretationTool({
      system: "ziwei",
      canonicalResult,
      readingContract: {
        requestType: "natal", domains: ["relationship"], targetPeriod: null, language: "en",
        schoolProfileId: "ziwei.school.zhongzhou.v1",
        route: "structure", commonDomain: "relationship_partnership",
      },
    });

    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toMatchObject({
      system: "ziwei",
      readingContract: { route: "structure", commonDomain: "relationship_partnership" },
      reportScaffold: { readingContract: { route: "structure", commonDomain: "relationship_partnership" } },
    });
  });

  it("fails closed with a stable safe preparation error", async () => {
    const canonicalResult = await canonicalLiuyaoResult();
    const result = await prepareInterpretationTool({
      system: "liuyao",
      canonicalResult: { ...canonicalResult, display: { subjectName: "Nguyen Van A" } },
      readingContract: questionContract(),
    });

    expect(result).toEqual({
      isError: true,
      content: [{ type: "text", text: "PREPARATION_UNAVAILABLE: Interpretation preparation is unavailable for this result." }],
    });
    const serialized = JSON.stringify(result);
    for (const forbidden of ["Nguyen Van A", "display", "canonicalResult", "liuyao.hexagram", "token", "secret"]) {
      expect(serialized).not.toContain(forbidden);
    }
  });

  it("fails closed without a context when Ziwei star occurrences are duplicated", async () => {
    const { canonicalResult } = await publicProfile("ziwei");
    duplicateZiweiStar(canonicalResult, "ziwei.star.tan-lang");

    const result = await prepareInterpretationTool({
      system: "ziwei",
      canonicalResult,
      readingContract: {
        requestType: "natal", domains: ["career"], targetPeriod: null, language: "en",
        schoolProfileId: "ziwei.school.zhongzhou.v1",
      },
    });

    expect(result).toEqual({
      isError: true,
      content: [{ type: "text", text: "PREPARATION_UNAVAILABLE: Interpretation preparation is unavailable for this result." }],
    });
    expect(result).not.toHaveProperty("structuredContent");
  });

  it.each(["bazi", "ziwei"] as const)("prepares the exact nested public %s projection, never the enriched result", async (system) => {
    const { result, canonicalResult } = await publicProfile(system);
    const enriched = result.structuredContent as Record<string, unknown>;
    const nested = enriched.canonicalResult;

    expect(nested).toBeDefined();
    expect(nested).toEqual(canonicalResult);
    expect(nested).not.toHaveProperty("overview");
    expect(nested).not.toHaveProperty("viewModel");
    expect(nested).not.toHaveProperty("interpretationPolicy");
    expect(nested).not.toHaveProperty("inputConfidence");
    await expect(prepareInterpretationTool({
      system,
      canonicalResult: nested,
      readingContract: {
        requestType: "natal", domains: ["career"], targetPeriod: null, language: "en",
        schoolProfileId: system === "bazi" ? "bazi.school.ziping-structure.v1" : "ziwei.school.zhongzhou.v1",
      },
    })).resolves.toMatchObject({ structuredContent: { system } });
    await expect(prepareInterpretationTool({
      system,
      canonicalResult: enriched,
      readingContract: {
        requestType: "natal", domains: ["career"], targetPeriod: null, language: "en",
        schoolProfileId: system === "bazi" ? "bazi.school.ziping-structure.v1" : "ziwei.school.zhongzhou.v1",
      },
    })).resolves.toEqual({
      isError: true,
      content: [{ type: "text", text: "PREPARATION_UNAVAILABLE: Interpretation preparation is unavailable for this result." }],
    });
  });

  it("routes all active Bazi schools and fails closed for unknown or cross-system schools", async () => {
    const [{ canonicalResult: bazi }, { canonicalResult: ziwei }, liuyao] = await Promise.all([
      publicProfile("bazi"),
      publicProfile("ziwei"),
      canonicalLiuyaoResult(),
    ]);
    const base = {
      requestType: "natal" as const,
      domains: ["career"],
      targetPeriod: null,
      language: "en" as const,
    };
    for (const schoolProfileId of [
      "bazi.school.ziping-structure.v1",
      "bazi.school.strength-balancing.v1",
      "bazi.school.climate-adjustment.v1",
    ]) {
      const result = await prepareInterpretationTool({
        system: "bazi",
        canonicalResult: bazi,
        readingContract: { ...base, schoolProfileId },
      });
      expect(result).toMatchObject({
        structuredContent: {
          system: "bazi",
          schoolProfile: { id: schoolProfileId },
          reportScaffold: { schoolProfileIds: [schoolProfileId] },
        },
      });
    }

    const unavailable = {
      isError: true,
      content: [{ type: "text" as const, text: "PREPARATION_UNAVAILABLE: Interpretation preparation is unavailable for this result." }],
    };
    for (const input of [
      { system: "bazi", canonicalResult: bazi, readingContract: { ...base, schoolProfileId: "ziwei.school.zhongzhou.v1" } },
      { system: "bazi", canonicalResult: bazi, readingContract: { ...base, schoolProfileId: "bazi.school.invented.v1" } },
      { system: "ziwei", canonicalResult: ziwei, readingContract: { ...base, schoolProfileId: "bazi.school.ziping-structure.v1" } },
      { system: "liuyao", canonicalResult: liuyao, readingContract: { ...base, schoolProfileId: "bazi.school.ziping-structure.v1" } },
    ]) {
      await expect(prepareInterpretationTool(input)).resolves.toEqual(unavailable);
    }
  });

  it("prepares canonical projections from manual and randomized Liuyao results", async () => {
    const manual = await calculateLiuyao({
      lines: [7, 8, 9, 7, 8, 6],
      question: "How should I approach this decision?",
      confirmedQuestion: true,
    });
    const casting = { castAtLocal: "2026-09-01T10:00:00", timezone: "Asia/Ho_Chi_Minh" };
    const randomized = await castLiuyaoWithRandom({
      question: "What should I reflect on?",
      confirmedQuestion: true,
      ...casting,
      confirmationToken: encodeConfirmationToken(buildCastingConfirmationPayload(casting), Date.now()),
    }, { getRandomValues(array) { array.fill(0); return array; } });

    for (const result of [manual, randomized]) {
      const enriched = result.structuredContent as Record<string, unknown>;
      const nested = enriched.canonicalResult;
      expect(nested).toBeDefined();
      expect(nested).not.toHaveProperty("overview");
      expect(nested).not.toHaveProperty("viewModel");
      expect(nested).not.toHaveProperty("interpretationPolicy");
      expect(nested).not.toHaveProperty("inputConfidence");
      expect(nested).not.toHaveProperty("questionQualityWarnings");
      expect(nested).not.toHaveProperty("castingMethod");
      await expect(prepareInterpretationTool({
        system: "liuyao",
        canonicalResult: nested,
        readingContract: questionContract(),
      })).resolves.toMatchObject({ structuredContent: { system: "liuyao" } });
    }
    expect((randomized.structuredContent as Record<string, unknown>).castingMethod).toBe("three-coins:web-crypto");
  });
});

import { describe, expect, it, vi } from "vitest";

import { LiuyaoCalculator } from "../../src/calculators/liuyao-calculator.js";
import type { LiuyaoReading } from "../../src/calculators/liuyao/types.js";
import {
  buildLiuyaoToolResult,
  validateLiuyaoReading,
  validateLiuyaoToolResult,
} from "../../src/calculators/liuyao/runtime-contract.js";
import { calculateLiuyao, castLiuyaoWithRandom } from "../../src/tools/liuyao.js";
import { buildCastingConfirmationPayload, encodeConfirmationToken } from "../../src/time/confirmation-token.js";

function confirmedRandomInput(question = "What facts does this cast contain?") {
  const casting = { castAtLocal: "2026-02-04T10:30:00", timezone: "Asia/Ho_Chi_Minh" } as const;
  return {
    question,
    confirmedQuestion: true,
    ...casting,
    confirmationToken: encodeConfirmationToken(buildCastingConfirmationPayload(casting), Date.now()),
  };
}

const invalidInputPayload = {
  error: {
    code: "LIUYAO_INVALID_INPUT",
    message: "The Liuyao request is invalid.",
  },
} as const;

const calculationFailedPayload = {
  error: {
    code: "LIUYAO_CALCULATION_FAILED",
    message: "The Liuyao chart could not be calculated.",
  },
} as const;

function expectedError(payload: typeof invalidInputPayload | typeof calculationFailedPayload) {
  return {
    content: [{ type: "text", text: JSON.stringify(payload) }],
    structuredContent: payload,
    isError: true,
  };
}

async function reading(timed = false): Promise<LiuyaoReading> {
  return new LiuyaoCalculator().calculate({
    system: "liuyao",
    liuyao: {
      lines: [6, 7, 8, 9, 7, 8],
      question: "What facts does this cast contain?",
      ...(timed ? { castAt: "2026-02-04T10:30:00+07:00", timezone: "Asia/Ho_Chi_Minh" } : {}),
    },
  });
}

async function readingWithHiddenLine(): Promise<LiuyaoReading> {
  return new LiuyaoCalculator().calculate({
    system: "liuyao",
    liuyao: { lines: [7, 8, 8, 8, 8, 8] },
  });
}

function mutate<T>(value: T, change: (draft: T) => void): T {
  const draft = structuredClone(value);
  change(draft);
  return draft;
}

describe("Liuyao runtime result contracts", () => {
  it("accepts complete timeless, timed, and success-tool results", async () => {
    const timeless = await reading();
    const timed = await reading(true);
    expect(validateLiuyaoReading(timeless)).toEqual(timeless);
    expect(validateLiuyaoReading(timed)).toEqual(timed);
    expect(validateLiuyaoToolResult(buildLiuyaoToolResult(timed)).structuredContent).toEqual(timed);
  });

  it("accepts GMT and CET when the declared offset matches the authoritative zone", async () => {
    const cases = [
      { castAt: "2026-02-04T09:30:00Z", timezone: "GMT" },
      { castAt: "2026-02-04T10:30:00+01:00", timezone: "CET" },
      { castAt: "2026-07-15T12:00:00+02:00", timezone: "CET" },
    ];

    for (const temporal of cases) {
      const result = await new LiuyaoCalculator().calculate({
        system: "liuyao",
        liuyao: { lines: [7, 7, 7, 7, 7, 7], ...temporal },
      });
      expect(validateLiuyaoReading(result).context).toMatchObject(temporal);
    }
  });

  it("recomputes timed Ganzhi and rejects stale context or in-domain temporal mutations", async () => {
    const valid = await reading(true);
    const cases: Array<[string, LiuyaoReading]> = [
      ["timezone no longer matches offset", mutate(valid, (draft) => { draft.context.timezone = "GMT"; })],
      ["offset no longer matches timezone", mutate(valid, (draft) => { draft.context.castAt = "2026-02-04T10:30:00+06:00"; })],
      ["stale Ganzhi after date change", mutate(valid, (draft) => { draft.context.castAt = "2026-03-04T10:30:00+07:00"; })],
      ["mutated year pillar", mutate(valid, (draft) => { draft.ganzhi!.year.stemId = "common.stem.jia" as typeof draft.ganzhi.year.stemId; })],
      ["mutated day pillar", mutate(valid, (draft) => { draft.ganzhi!.day.branchId = "common.branch.zi" as typeof draft.ganzhi.day.branchId; })],
      ["mutated void branch", mutate(valid, (draft) => { draft.ganzhi!.voidBranchIds[0] = "common.branch.zi" as typeof draft.ganzhi.voidBranchIds[0]; })],
      ["mutated spirit", mutate(valid, (draft) => { draft.lines[0]!.spiritId = "liuyao.spirit.qinglong" as typeof draft.lines[0]["spiritId"]; })],
      ["mutated strength states", mutate(valid, (draft) => { draft.lines[0]!.stateIds = []; })],
    ];

    for (const [label, candidate] of cases) {
      expect(() => validateLiuyaoReading(candidate), label).toThrow();
    }
  });

  it("rejects wrong-but-domain-valid primary Najia and Six Relative facts", async () => {
    const valid = await reading();
    const cases: Array<[string, LiuyaoReading]> = [
      ["primary stem", mutate(valid, (draft) => {
        draft.lines[0]!.stemId = "common.stem.yi" as typeof draft.lines[0]["stemId"];
      })],
      ["primary branch", mutate(valid, (draft) => {
        draft.lines[0]!.branchId = "common.branch.chou" as typeof draft.lines[0]["branchId"];
      })],
      ["primary element", mutate(valid, (draft) => {
        draft.lines[0]!.elementId = "common.element.earth" as typeof draft.lines[0]["elementId"];
      })],
      ["primary relation", mutate(valid, (draft) => {
        draft.lines[0]!.relationId = "liuyao.relation.parents" as typeof draft.lines[0]["relationId"];
      })],
    ];

    for (const [label, candidate] of cases) {
      expect(() => validateLiuyaoReading(candidate), label).toThrow();
    }
  });

  it("rejects wrong-but-domain-valid moving-line changed facts", async () => {
    const valid = await reading();
    expect(valid.lines[0]!.changed).not.toBeNull();
    const cases: Array<[string, LiuyaoReading]> = [
      ["changed polarity", mutate(valid, (draft) => {
        draft.lines[0]!.changed!.polarityId = "liuyao.polarity.yin" as typeof draft.lines[0]["changed"]["polarityId"];
      })],
      ["changed stem", mutate(valid, (draft) => {
        draft.lines[0]!.changed!.stemId = "common.stem.jia" as typeof draft.lines[0]["changed"]["stemId"];
      })],
      ["changed branch", mutate(valid, (draft) => {
        draft.lines[0]!.changed!.branchId = "common.branch.chou" as typeof draft.lines[0]["changed"]["branchId"];
      })],
      ["changed element", mutate(valid, (draft) => {
        draft.lines[0]!.changed!.elementId = "common.element.metal" as typeof draft.lines[0]["changed"]["elementId"];
      })],
      ["changed relation", mutate(valid, (draft) => {
        draft.lines[0]!.changed!.relationId = "liuyao.relation.parents" as typeof draft.lines[0]["changed"]["relationId"];
      })],
    ];

    for (const [label, candidate] of cases) {
      expect(() => validateLiuyaoReading(candidate), label).toThrow();
    }
  });

  it("rejects wrong-but-domain-valid hidden-line placement and content", async () => {
    const valid = await readingWithHiddenLine();
    expect(valid.lines[1]!.hiddenLine).toEqual({
      sourcePosition: 2,
      stemId: "common.stem.yi",
      branchId: "common.branch.si",
      elementId: "common.element.fire",
      relationId: "liuyao.relation.parents",
    });
    const cases: Array<[string, LiuyaoReading]> = [
      ["missing hidden line", mutate(valid, (draft) => { draft.lines[1]!.hiddenLine = null; })],
      ["hidden line on wrong visible position", mutate(valid, (draft) => {
        draft.lines[0]!.hiddenLine = structuredClone(draft.lines[1]!.hiddenLine);
        draft.lines[1]!.hiddenLine = null;
      })],
      ["hidden source position", mutate(valid, (draft) => { draft.lines[1]!.hiddenLine!.sourcePosition = 3; })],
      ["hidden stem", mutate(valid, (draft) => {
        draft.lines[1]!.hiddenLine!.stemId = "common.stem.jia" as typeof draft.lines[1]["hiddenLine"]["stemId"];
      })],
      ["hidden branch", mutate(valid, (draft) => {
        draft.lines[1]!.hiddenLine!.branchId = "common.branch.chou" as typeof draft.lines[1]["hiddenLine"]["branchId"];
      })],
      ["hidden element", mutate(valid, (draft) => {
        draft.lines[1]!.hiddenLine!.elementId = "common.element.earth" as typeof draft.lines[1]["hiddenLine"]["elementId"];
      })],
      ["hidden relation", mutate(valid, (draft) => {
        draft.lines[1]!.hiddenLine!.relationId = "liuyao.relation.siblings" as typeof draft.lines[1]["hiddenLine"]["relationId"];
      })],
    ];

    for (const [label, candidate] of cases) {
      expect(() => validateLiuyaoReading(candidate), label).toThrow();
    }
  });

  it("requires the exact deduplicated provenance set for timeless and timed readings", async () => {
    const timeless = await reading();
    const timed = await reading(true);
    const lunarSource = timed.provenance.find(({ sourceId }) => sourceId === "lunar-typescript-calendar");
    expect(lunarSource).toBeDefined();
    expect(timeless.provenance.some(({ sourceId }) => sourceId === "lunar-typescript-calendar")).toBe(false);

    const cases: Array<[string, LiuyaoReading]> = [
      ["missing source", mutate(timeless, (draft) => { draft.provenance.pop(); })],
      ["extra source", mutate(timeless, (draft) => {
        draft.provenance.push({
          sourceId: "invented-liuyao-source",
          revision: "valid-looking-revision",
          locator: "valid-looking-locator",
          note: "Valid-looking but unpinned source evidence.",
        });
      })],
      ["duplicate source", mutate(timeless, (draft) => {
        draft.provenance.push(structuredClone(draft.provenance[0]!));
      })],
      ["wrong revision", mutate(timeless, (draft) => { draft.provenance[0]!.revision = "deadbeef"; })],
      ["wrong locator", mutate(timeless, (draft) => { draft.provenance[0]!.locator = "tables-other.json"; })],
      ["wrong note", mutate(timeless, (draft) => { draft.provenance[0]!.note = "Different non-empty note."; })],
      ["timed source on timeless reading", mutate(timeless, (draft) => {
        draft.provenance.push(structuredClone(lunarSource!));
      })],
      ["timeless source set on timed reading", mutate(timed, (draft) => {
        draft.provenance = structuredClone(timeless.provenance);
      })],
    ];

    for (const [label, candidate] of cases) {
      expect(() => validateLiuyaoReading(candidate), label).toThrow();
    }
  });

  it("keeps timeless spirits and strength states null and empty", async () => {
    const valid = await reading(false);
    const spirit = mutate(valid, (draft) => {
      draft.lines[0]!.spiritId = "liuyao.spirit.qinglong" as typeof draft.lines[0]["spiritId"];
    });
    const state = mutate(valid, (draft) => {
      draft.lines[0]!.stateIds = ["liuyao.state.void" as typeof draft.lines[0]["stateIds"][number]];
    });

    expect(() => validateLiuyaoReading(spirit)).toThrow();
    expect(() => validateLiuyaoReading(state)).toThrow();
  });

  it("rejects the exact review bypasses", async () => {
    const valid = await reading(true);
    const cases: Array<[string, unknown]> = [
      ["primary null", mutate(valid, (draft) => { (draft as unknown as { primary: null }).primary = null; })],
      ["position 99", mutate(valid, (draft) => { (draft.lines[0] as unknown as { position: number }).position = 99; })],
      ["directive display label", mutate(valid, (draft) => { draft.display.primary.name = "You will win. Take the job."; })],
      ["generic numeric result", { ...structuredClone(valid), result: 42 }],
    ];

    for (const [label, candidate] of cases) {
      expect(() => validateLiuyaoReading(candidate), label).toThrow();
    }

    const selfCycle = structuredClone(valid) as LiuyaoReading;
    (selfCycle as unknown as { primary: unknown }).primary = selfCycle;
    expect(() => validateLiuyaoReading(selfCycle), "primary self-cycle").toThrow(/cycle/i);

    const tool = buildLiuyaoToolResult(valid);
    const scalarText = mutate(tool, (draft) => { draft.content[0].text = "42"; });
    expect(() => validateLiuyaoToolResult(scalarText), "content text 42").toThrow();
    const numericText = mutate(tool, (draft) => { (draft.content[0] as unknown as { text: number }).text = 42; });
    expect(() => validateLiuyaoToolResult(numericText), "numeric content text 42").toThrow();
  });

  it("rejects wrong scalar types, nullability, extra keys, lengths, and canonical domains", async () => {
    const valid = await reading(true);
    const cases: Array<[string, LiuyaoReading]> = [
      ["wrong boolean", mutate(valid, (draft) => { (draft.lines[0] as unknown as { changing: string }).changing = "false"; })],
      ["wrong number", mutate(valid, (draft) => { (draft.primary as unknown as { kingWenNumber: string }).kingWenNumber = "1"; })],
      ["wrong context nullability", mutate(valid, (draft) => { (draft as unknown as { context: null }).context = null; })],
      ["extra nested key", mutate(valid, (draft) => { (draft.lines[0] as unknown as Record<string, unknown>).prediction = false; })],
      ["five reading lines", mutate(valid, (draft) => { draft.lines.pop(); })],
      ["five display lines", mutate(valid, (draft) => { draft.display.lines.pop(); })],
      ["one void branch", mutate(valid, (draft) => { draft.ganzhi!.voidBranchIds.pop(); })],
      ["unknown stem domain", mutate(valid, (draft) => { draft.lines[0]!.stemId = "common.stem.unknown" as typeof draft.lines[0]["stemId"]; })],
      ["wrong field domain", mutate(valid, (draft) => { draft.lines[0]!.stemId = "common.branch.zi" as typeof draft.lines[0]["stemId"]; })],
      ["invalid line null", mutate(valid, (draft) => { (draft.lines as unknown[])[0] = null; })],
    ];
    for (const [label, candidate] of cases) {
      expect(() => validateLiuyaoReading(candidate), label).toThrow();
    }
  });

  it("binds display facts to the pinned generated hexagram data", async () => {
    const valid = await reading();
    const cases = [
      mutate(valid, (draft) => { draft.display.primary.kingWenNumber = 64; }),
      mutate(valid, (draft) => { draft.display.primary.binary = "000000"; }),
      mutate(valid, (draft) => { draft.display.primary.lowerTrigram.name = "Invented"; }),
      mutate(valid, (draft) => { draft.primary.binary = "000000"; }),
    ];
    for (const candidate of cases) expect(() => validateLiuyaoReading(candidate)).toThrow();
  });

  it("rejects accessors without invocation, symbols, non-enumerables, custom prototypes, and cycles", async () => {
    const valid = await reading();
    const getter = vi.fn(() => "You will win");
    const withAccessor = structuredClone(valid);
    Object.defineProperty(withAccessor.context, "question", { enumerable: true, get: getter });
    expect(() => validateLiuyaoReading(withAccessor)).toThrow(/accessor/i);
    expect(getter).not.toHaveBeenCalled();

    const withSymbol = structuredClone(valid);
    Object.defineProperty(withSymbol, Symbol("advice"), { enumerable: true, value: "take the job" });
    expect(() => validateLiuyaoReading(withSymbol)).toThrow(/symbol/i);

    const withHidden = structuredClone(valid);
    Object.defineProperty(withHidden, "prediction", { enumerable: false, value: false });
    expect(() => validateLiuyaoReading(withHidden)).toThrow(/non-enumerable/i);

    const withPrototype = structuredClone(valid);
    Object.setPrototypeOf(withPrototype.context, { inherited: true });
    expect(() => validateLiuyaoReading(withPrototype)).toThrow(/prototype/i);

    const withCycle = structuredClone(valid);
    (withCycle.context as unknown as { cycle: unknown }).cycle = withCycle.context;
    expect(() => validateLiuyaoReading(withCycle)).toThrow(/cycle/i);
  });

  it("binds tool content to the known fact-only builder contract", async () => {
    const valid = await reading();
    const built = buildLiuyaoToolResult(valid);
    expect(built.content).toEqual([{ type: "text", text: JSON.stringify(built.structuredContent) }]);

    const wrongType = mutate(built, (draft) => { (draft.content[0] as unknown as { type: string }).type = "json"; });
    const wrongText = mutate(built, (draft) => { draft.content[0].text = JSON.stringify({ result: 42 }); });
    const extraContent = mutate(built, (draft) => { draft.content.push({ ...draft.content[0] }); });
    expect(() => validateLiuyaoToolResult(wrongType)).toThrow();
    expect(() => validateLiuyaoToolResult(wrongText)).toThrow();
    expect(() => validateLiuyaoToolResult(extraContent)).toThrow();
  });

  it("validates the actual public tool result before it returns", async () => {
    const result = await calculateLiuyao({ lines: [6, 7, 8, 9, 7, 8] });
    expect("structuredContent" in result).toBe(true);
    if ("structuredContent" in result) expect(validateLiuyaoToolResult(result)).toEqual(result);
  });

  it("returns only strict allowlisted invalid-input envelopes without echoing unsafe input", async () => {
    const unsafeValues = [
      "Mars/Olympus_Mons",
      "Recommendation: quit your job",
      "liuyao.method.timing.v1",
      "not-a-date You will win. Take the job.",
    ];
    const invalidInputs: unknown[] = [
      { lines: [7, 7, 7, 7, 7, 5] },
      { lines: [7, 7, 7, 7, 7, 7], castAt: "2026-02-04T09:30:00Z" },
      { lines: [7, 7, 7, 7, 7, 7], timezone: "GMT" },
      ...unsafeValues.slice(0, 3).map((timezone) => ({
        lines: [7, 7, 7, 7, 7, 7],
        castAt: "2026-02-04T09:30:00Z",
        timezone,
      })),
      {
        lines: [7, 7, 7, 7, 7, 7],
        castAt: unsafeValues[3],
        timezone: "GMT",
      },
    ];

    for (const input of invalidInputs) {
      const result = await calculateLiuyao(input as Parameters<typeof calculateLiuyao>[0]);
      expect(result).toEqual(expectedError(invalidInputPayload));
      expect(validateLiuyaoToolResult(result)).toEqual(result);
      for (const unsafe of unsafeValues) expect(JSON.stringify(result)).not.toContain(unsafe);
    }

    let randomCalls = 0;
    const randomizedInvalid = await castLiuyaoWithRandom({
      question: "What facts does this cast contain?",
      castAt: "2026-02-04T09:30:00Z",
      timezone: "liuyao.method.timing.v1 Recommendation: quit your job",
    }, {
      getRandomValues(array) {
        randomCalls += 1;
        return array;
      },
    });
    expect(randomCalls).toBe(0);
    expect(randomizedInvalid).toEqual(expectedError(invalidInputPayload));
    expect(validateLiuyaoToolResult(randomizedInvalid)).toEqual(randomizedInvalid);
    expect(JSON.stringify(randomizedInvalid)).not.toMatch(/method\.timing|recommendation|quit your job/i);
  });

  it("returns a strict calculation-failure envelope when randomized casting throws", async () => {
    const unsafeFailure = "selected:liuyao.method.timing.v1 You will win. Take the job.";
    const result = await castLiuyaoWithRandom(confirmedRandomInput(), {
      getRandomValues() {
        throw new Error(unsafeFailure);
      },
    });

    expect(result).toEqual(expectedError(calculationFailedPayload));
    expect(validateLiuyaoToolResult(result)).toEqual(result);
    expect(JSON.stringify(result)).not.toContain(unsafeFailure);
  });

  it("rejects malformed or divergent error envelopes", () => {
    const valid = expectedError(invalidInputPayload);
    const candidates = [
      { ...structuredClone(valid), extra: true },
      mutate(valid, (draft) => { draft.content[0].text = "Recommendation: quit your job"; }),
      mutate(valid, (draft) => { (draft.structuredContent.error as { code: string }).code = "LIUYAO_UNKNOWN"; }),
      mutate(valid, (draft) => { (draft.structuredContent.error as Record<string, unknown>).methodId = "liuyao.method.timing.v1"; }),
    ];

    for (const candidate of candidates) expect(() => validateLiuyaoToolResult(candidate)).toThrow();
  });
});
